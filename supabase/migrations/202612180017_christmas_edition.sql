-- Christmas limited edition lantern colour ('christmas') and winter snowfall cloud-island ornament ('snow').
-- Preserves existing records, permissions, and the full moderation / idempotency pipeline.

alter table private.ideas drop constraint if exists ideas_lantern_color_check;
alter table private.ideas add constraint ideas_lantern_color_check
  check(lantern_color in ('amber','rose','sage','mist','lilac','christmas'));

create or replace function private.mutate_before_optional_nickname(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare result jsonb; i private.ideas; color text; was_existing boolean:=false;
begin
 if p_action not in ('publish','edit') then return private.mutate_before_lantern_color(p_actor,p_action,p_data); end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 if p_data->'input' ? 'lanternColor' then
  if jsonb_typeof(p_data->'input'->'lanternColor') is distinct from 'string'
    or p_data->'input'->>'lanternColor' not in ('amber','rose','sage','mist','lilac','christmas') then
   raise exception '请选择有效的灯笼颜色';
  end if;
  color:=p_data->'input'->>'lanternColor';
 end if;
 if p_action='publish' then
  select exists(select 1 from private.submissions where user_id=p_actor and action='publish' and key=p_data->>'idempotencyKey') into was_existing;
 end if;
 result:=private.mutate_before_lantern_color(p_actor,p_action,p_data);
 if not was_existing then
  update private.ideas set lantern_color=coalesce(color,lantern_color)
   where id=(result->>'id')::uuid and owner_id=p_actor returning * into i;
  if not found then raise exception '只能管理自己的灯'; end if;
  result:=private.idea_dto(i,true);
 end if;
 return result;
end $$;
revoke all on function private.mutate_before_optional_nickname(uuid,text,jsonb) from public,anon,authenticated,service_role;

create or replace function public.app_journey_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare patch jsonb; tid uuid; affected integer; changed boolean:=false; item text; selected private.ideas; matched boolean;
begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise exception '请先建立或恢复身份';end if;
 perform private.operations_assert_active(p_actor);
 if p_action is null or p_action not in ('bookmarkSet','bookmarkImport','profileSet','visitCity','keepWish','encounter') then raise exception '未知操作';end if;
 if jsonb_typeof(p_data) is distinct from 'object' then raise exception '请求格式不正确';end if;
 if p_action in ('bookmarkSet','keepWish') then
   if coalesce(p_data->>'id','') !~ '^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$' then raise exception '内容编号无效';end if;
   tid:=(p_data->>'id')::uuid;
 end if;
 if p_action='bookmarkSet' and jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception '收藏状态格式不正确';end if;
 if p_action in ('bookmarkImport','encounter') then
   patch:=case when p_action='bookmarkImport' then p_data->'ids' else p_data->'excludeIds' end;
   if jsonb_typeof(patch) is distinct from 'array' then raise exception '内容列表无效或过长';end if;
   if jsonb_array_length(patch)>200 or exists(select 1 from jsonb_array_elements(patch) e where jsonb_typeof(e)<>'string' or char_length(e#>>'{}')>128) then raise exception '内容列表无效或过长';end if;
 end if;
 if p_action='profileSet' then
   patch:=p_data->'patch';
   if jsonb_typeof(patch) is distinct from 'object' or patch='{}'::jsonb then raise exception '云岛设置无效';end if;
   if exists(select 1 from jsonb_object_keys(patch) k where k not in ('sceneId','soundId','ornament')) then raise exception '云岛设置无效';end if;
   if patch ? 'sceneId' and not exists(select 1 from private.journey_cities where scene_id=patch->>'sceneId') then raise exception '城市暂未开放';end if;
   if patch ? 'soundId' and coalesce(patch->>'soundId','') not in ('silent','christmas','rain','ocean','stream','forest','wind','night','fire','thunder') then raise exception '声音选项无效';end if;
   if patch ? 'ornament' and coalesce(patch->>'ornament','') not in ('none','stars','moon','snow') then raise exception '装饰选项无效';end if;
 end if;
 if p_action='visitCity' and not exists(select 1 from private.journey_cities where city_id=p_data->>'cityId') then raise exception '城市暂未开放';end if;
 if p_action='encounter' then
   if coalesce(p_data->>'locale','') not in ('zh-CN','zh-TW','en','ja') then raise exception '语言选项无效';end if;
   select i.* into selected from private.ideas i
   left join private.journey_exposures own_seen on own_seen.idea_id=i.id and own_seen.user_id=p_actor
   where i.status='approved' and i.owner_id<>p_actor and i.replies_enabled and i.progress not in ('paused','realized')
   and not exists(select 1 from jsonb_array_elements_text(p_data->'excludeIds') e where e=i.id::text)
   order by private.journey_language_match(i.body,p_data->>'locale') desc,(own_seen.idea_id is not null),
   (select count(*) from private.replies r where r.idea_id=i.id and private.reply_visible(r)),
   coalesce((select sum(e.seen) from private.journey_exposures e where e.idea_id=i.id),0),i.published_at desc nulls last,i.id
   limit 1;
   if selected.id is null then return jsonb_build_object('idea',null,'languageMatched',false);end if;
   select * into selected from private.ideas where id=selected.id and status='approved' and replies_enabled and owner_id<>p_actor and progress not in ('paused','realized') for share;
   if selected.id is null then return jsonb_build_object('idea',null,'languageMatched',false);end if;
   insert into private.journey_exposures(user_id,idea_id) values(p_actor,selected.id) on conflict(user_id,idea_id) do update set seen=least(private.journey_exposures.seen+1,1000000);
   matched:=private.journey_language_match(selected.body,p_data->>'locale');
   return jsonb_build_object('idea',private.idea_dto(selected,false),'languageMatched',matched);
 end if;
 insert into private.journey_accounts(user_id) values(p_actor) on conflict do nothing;
 perform 1 from private.journey_accounts where user_id=p_actor for update;
 delete from private.journey_bookmarks b using private.ideas i where b.user_id=p_actor and b.idea_id=i.id and i.status<>'approved';
 get diagnostics affected=row_count;changed:=affected>0;
 if p_action='bookmarkSet' then
   if (p_data->>'active')::boolean then
     perform 1 from private.ideas where id=tid and status='approved' for share;
     if not found then raise exception '内容不存在或已停止公开';end if;
     if not exists(select 1 from private.journey_bookmarks where user_id=p_actor and idea_id=tid) and (select count(*) from private.journey_bookmarks where user_id=p_actor)>=500 then raise exception '收藏已达到 500 盏，请先整理';end if;
     insert into private.journey_bookmarks(user_id,idea_id) values(p_actor,tid) on conflict do nothing;
   else delete from private.journey_bookmarks where user_id=p_actor and idea_id=tid;end if;
   get diagnostics affected=row_count;changed:=changed or affected>0;
 elsif p_action='bookmarkImport' then
   for item in select distinct jsonb_array_elements_text(p_data->'ids') loop
     if item !~ '^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$' then continue;end if;
     exit when (select count(*) from private.journey_bookmarks where user_id=p_actor)>=500;
     insert into private.journey_bookmarks(user_id,idea_id) select p_actor,id from private.ideas where id=item::uuid and status='approved' on conflict do nothing;
     get diagnostics affected=row_count;changed:=changed or affected>0;
   end loop;
 elsif p_action='profileSet' then
   update private.journey_accounts set profile=profile||patch where user_id=p_actor and profile is distinct from profile||patch;
   get diagnostics affected=row_count;changed:=changed or affected>0;
 elsif p_action='visitCity' then
   insert into private.journey_visits(user_id,city_id) values(p_actor,p_data->>'cityId') on conflict do nothing;
   get diagnostics affected=row_count;changed:=changed or affected>0;
 elsif p_action='keepWish' then
   perform 1 from private.ideas where id=tid and owner_id=p_actor and status='approved' and progress='realized' for share;
   if not found then raise exception '只能纪念自己已公开且已实现的愿望';end if;
   insert into private.journey_keepsakes(user_id,idea_id) values(p_actor,tid) on conflict do nothing;
   get diagnostics affected=row_count;changed:=changed or affected>0;
 end if;
 if changed then update private.journey_accounts set revision=revision+1 where user_id=p_actor;end if;
 return public.app_journey_read(p_actor);
end $$;
revoke all on function public.app_journey_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_journey_mutate(uuid,text,jsonb) to service_role;
