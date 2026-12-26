-- Add a small, fixed paper-dye palette. Existing wishes retain their warm amber appearance.
-- Do not place arbitrary CSS, URLs, RGB values or private account fields in public wish data.
alter table private.ideas add column lantern_color text not null default 'amber'
 constraint ideas_lantern_color_check check(lantern_color in ('amber','rose','sage','mist','lilac'));

create or replace function private.idea_dto(i private.ideas, own boolean default false) returns jsonb
language sql stable security definer set search_path='' as $$
 select private.idea_dto_before_community(i,own) || jsonb_build_object('acceptsContact',false,'lanternColor',i.lantern_color)
 || case when own then jsonb_build_object('revision',i.revision) else '{}'::jsonb end
$$;
create or replace view public.public_ideas with (security_barrier=true) as
select i.id, jsonb_build_object(
 'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
 'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
 'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,'lanternColor',i.lantern_color,
 'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
 'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
 'dislikes',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='dislike'),
 'acceptsContact',false
 ) as data from private.ideas i where i.status='approved';

-- Keep the complete authorization, suspension, moderation and idempotency pipeline.
alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_lantern_color;
revoke all on function private.mutate_before_lantern_color(uuid,text,jsonb) from public,anon,authenticated,service_role;
create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare result jsonb; i private.ideas; color text; was_existing boolean:=false;
begin
 if p_action not in ('publish','edit') then return private.mutate_before_lantern_color(p_actor,p_action,p_data); end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 if p_data->'input' ? 'lanternColor' then
  if jsonb_typeof(p_data->'input'->'lanternColor') is distinct from 'string'
    or p_data->'input'->>'lanternColor' not in ('amber','rose','sage','mist','lilac') then
   raise exception '请选择有效的灯笼颜色';
  end if;
  color:=p_data->'input'->>'lanternColor';
 end if;
 if p_action='publish' then
  select exists(select 1 from private.submissions where user_id=p_actor and action='publish' and key=p_data->>'idempotencyKey') into was_existing;
 end if;
 result:=private.mutate_before_lantern_color(p_actor,p_action,p_data);
 if not was_existing then
  -- Missing fields from older editing clients preserve an already selected color.
  update private.ideas set lantern_color=coalesce(color,lantern_color)
   where id=(result->>'id')::uuid and owner_id=p_actor returning * into i;
  if not found then raise exception '只能管理自己的灯'; end if;
  result:=private.idea_dto(i,true);
 end if;
 return result;
end $$;
revoke all on function private.idea_dto(private.ideas,boolean) from public,anon,authenticated,service_role;
revoke all on function public.app_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_mutate(uuid,text,jsonb) to service_role;
