-- Add activation dates without inventing a date for existing reactions.
-- Legacy NULL dates still count in lifetime totals, but never in today's ranking.
alter table private.reactions drop constraint reactions_kind_check;
alter table private.reactions add constraint reactions_kind_check check(kind in ('support','same_need','dislike'));
alter table private.reactions add column activated_at timestamptz;
alter table private.reactions alter column activated_at set default clock_timestamp();
create unique index reactions_opinion_unique on private.reactions(idea_id,user_id) where kind in ('support','dislike');
create index reactions_daily_active on private.reactions(activated_at,idea_id) where activated_at is not null;

create or replace function private.idea_dto(i private.ideas, own boolean default false) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
  'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
  'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,
  'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
  'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
  'dislikes',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='dislike'),
  'acceptsContact',coalesce((select p.enabled and u.email_confirmed_at is not null and u.email is not null from private.contact_preferences p join auth.users u on u.id=i.owner_id where p.idea_id=i.id),false)
 ) || case when own then jsonb_build_object('status',i.status,'createdAt',i.created_at,'rejectionReason',i.rejection_reason) else '{}'::jsonb end
$$;

-- Preserve the public view's explicit field whitelist; do not grant clients private DTO helpers.
create or replace view public.public_ideas with (security_barrier=true) as
select i.id, jsonb_build_object(
 'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
 'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
 'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,
 'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
 'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
 'dislikes',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='dislike'),
 'acceptsContact',coalesce((select p.enabled and u.email_confirmed_at is not null and u.email is not null from private.contact_preferences p join auth.users u on u.id=i.owner_id where p.idea_id=i.id),false)
 ) as data from private.ideas i where i.status='approved';

create or replace function public.my_reactions(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'support',exists(select 1 from private.reactions where idea_id=p_id and user_id=auth.uid() and kind='support'),
  'same_need',exists(select 1 from private.reactions where idea_id=p_id and user_id=auth.uid() and kind='same_need'),
  'dislike',exists(select 1 from private.reactions where idea_id=p_id and user_id=auth.uid() and kind='dislike'))
 where exists(select 1 from private.ideas where id=p_id and status='approved')
$$;

-- Keep previous non-reaction behavior unchanged, behind a non-client-callable helper.
alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_daily;
revoke all on function private.mutate_before_daily(uuid,text,jsonb) from public,anon,authenticated,service_role;

create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i private.ideas; reaction_kind text; active boolean;
begin
 if p_action is distinct from 'react' then return private.mutate_before_daily(p_actor,p_action,p_data); end if;
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise exception '需要有效身份'; end if;
 reaction_kind:=p_data->>'kind';
 if reaction_kind is null or reaction_kind not in ('support','same_need','dislike') then raise exception '无效的互动类型'; end if;
 if jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception '互动状态格式不正确'; end if;
 active:=(p_data->>'active')::boolean;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 select * into i from private.ideas where id=(p_data->>'id')::uuid for update;
 if not found or i.status<>'approved' then raise exception '内容不存在或已停止公开'; end if;
 if reaction_kind='same_need' and i.type<>'need' then raise exception '只有需求内容支持「我也有这个需求」'; end if;
 if active then
  if reaction_kind in ('support','dislike') then
   delete from private.reactions where idea_id=i.id and user_id=p_actor and kind=case reaction_kind when 'support' then 'dislike' else 'support' end;
  end if;
  -- Repeating active=true is idempotent: it must not re-date an old vote into today.
  insert into private.reactions(idea_id,user_id,kind,activated_at) values(i.id,p_actor,reaction_kind,clock_timestamp()) on conflict do nothing;
 else
  delete from private.reactions where idea_id=i.id and user_id=p_actor and kind=reaction_kind;
 end if;
 return jsonb_build_object(
  'supports',(select count(*) from private.reactions where idea_id=i.id and kind='support'),
  'sameNeeds',(select count(*) from private.reactions where idea_id=i.id and kind='same_need'),
  'dislikes',(select count(*) from private.reactions where idea_id=i.id and kind='dislike'),
  'reactions',jsonb_build_object(
   'support',exists(select 1 from private.reactions where idea_id=i.id and user_id=p_actor and kind='support'),
   'same_need',exists(select 1 from private.reactions where idea_id=i.id and user_id=p_actor and kind='same_need'),
   'dislike',exists(select 1 from private.reactions where idea_id=i.id and user_id=p_actor and kind='dislike')));
end $$;
revoke all on function public.app_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_mutate(uuid,text,jsonb) to service_role;

-- The timestamp parameter is private and exists for deterministic civil-day testing.
-- Public callers cannot request arbitrary dates or inject a client clock.
create function private.daily_ranking_at(p_now timestamptz) returns jsonb
language sql stable security definer set search_path='' as $$
 with civil_day as (
  select (p_now at time zone 'Asia/Shanghai')::date as day
 ), bounds as (
  select day, day::timestamp at time zone 'Asia/Shanghai' as starts_at,
   (day+1)::timestamp at time zone 'Asia/Shanghai' as ends_at from civil_day
 ), totals as (
  select r.idea_id,
   count(*) filter(where r.kind='support') as supports,
   count(*) filter(where r.kind='same_need') as same_needs,
   count(*) filter(where r.kind='dislike') as dislikes
  from private.reactions r join private.ideas i on i.id=r.idea_id and i.status='approved' cross join bounds b
  where r.activated_at>=b.starts_at and r.activated_at<b.ends_at
  group by r.idea_id
 ), positive as (
  select t.*,t.supports+t.same_needs-t.dislikes as score,i.published_at
  from totals t join private.ideas i on i.id=t.idea_id where t.supports+t.same_needs-t.dislikes>0
 ), leaders as (
  select p.*,row_number() over(order by score desc,supports+same_needs desc,published_at desc,idea_id asc) as rank
  from positive p order by score desc,supports+same_needs desc,published_at desc,idea_id asc limit 50
 )
 select jsonb_build_object('date',b.day::text,'timeZone','Asia/Shanghai','startsAt',b.starts_at,'endsAt',b.ends_at,'limit',50,
  'total',(select count(*) from positive),'hasDemoBaseline',false,
  'items',coalesce((select jsonb_agg(jsonb_build_object('rank',l.rank,'idea',private.idea_dto(i,false),'score',l.score,
   'daily',jsonb_build_object('supports',l.supports,'sameNeeds',l.same_needs,'dislikes',l.dislikes),'simulated',false) order by l.rank)
   from leaders l join private.ideas i on i.id=l.idea_id),'[]'::jsonb)) from bounds b
$$;
revoke all on function private.daily_ranking_at(timestamptz) from public,anon,authenticated,service_role;
create function public.daily_ranking() returns jsonb language sql stable security definer set search_path='' as $$
 select private.daily_ranking_at(statement_timestamp())
$$;
revoke all on function public.daily_ranking() from public;
grant execute on function public.daily_ranking() to anon,authenticated,service_role;
