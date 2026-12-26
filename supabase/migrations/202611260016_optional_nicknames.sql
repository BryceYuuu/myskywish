-- Optional custom nicknames for wishes and replies (blank defaults to "一位点灯的人").
-- Preserves existing records, original lamp locations on edit, and the full moderation/idempotency pipeline.
alter table private.replies add column if not exists nickname text not null default '一位点灯的人'
 constraint replies_nickname_check check(char_length(btrim(nickname)) between 1 and 40);

create or replace function private.normalize_idea_fields() returns trigger
language plpgsql set search_path='' as $$
begin
  new.title := left(new.body, 28);
  new.nickname := coalesce(nullif(btrim(new.nickname), ''), '一位点灯的人');
  if tg_op = 'UPDATE' then
    -- Moving networks while editing must not silently relocate an existing lamp.
    new.location_id := old.location_id;
  end if;
  return new;
end $$;

create or replace function private.reply_dto(r private.replies, p_actor uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('revision',r.revision,'id',r.id,'ideaId',r.idea_id,'parentId',r.parent_id,'body',r.body,
 'nickname',coalesce(nullif(btrim(r.nickname),''),'一位点灯的人'),
 'isAuthor',r.owner_id=(select owner_id from private.ideas where id=r.idea_id),'isMine',coalesce(r.owner_id=p_actor,false),'helpful',r.helpful,
 'status',r.status,'createdAt',r.created_at,'example',false) || case when r.owner_id=p_actor then jsonb_build_object('reason',r.reason) else '{}'::jsonb end
$$;

alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_optional_nickname;
revoke all on function private.mutate_before_optional_nickname(uuid,text,jsonb) from public,anon,authenticated,service_role;

create function public.app_mutate(p_actor uuid, p_action text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare result jsonb; r private.replies; nick text; was_existing boolean:=false;
begin
 if p_action <> 'reply' then
  return private.mutate_before_optional_nickname(p_actor, p_action, p_data);
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 if p_data ? 'nickname' and p_data->'nickname' is not null then
  if jsonb_typeof(p_data->'nickname') is distinct from 'string' then raise exception '昵称格式不正确'; end if;
  nick := nullif(btrim(p_data->>'nickname'), '');
  if nick is not null and char_length(nick) > 24 then raise exception '昵称最多填写 24 个字符'; end if;
 end if;
 select exists(select 1 from private.submissions where user_id=p_actor and action='reply' and key=p_data->>'idempotencyKey') into was_existing;
 result := private.mutate_before_optional_nickname(p_actor, p_action, p_data);
 if not was_existing and nick is not null then
  update private.replies set nickname=nick where id=(result->>'id')::uuid and owner_id=p_actor returning * into r;
  if found then result := private.reply_dto(r, p_actor); end if;
 end if;
 return result;
end $$;

revoke all on function private.reply_dto(private.replies,uuid) from public,anon,authenticated,service_role;
revoke all on function public.app_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_mutate(uuid,text,jsonb) to service_role;
