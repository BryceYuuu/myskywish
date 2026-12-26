-- Anonymous usage counters: one row per Shanghai day, event and key (a page or a city), holding only a count.
-- No visitor, session, address or timestamp is stored, so there is nothing here to link to a person.
-- Additive: no existing wishes, users or operations data are touched.
create table private.usage_daily(day date not null, event text not null check(event ~ '^[a-z0-9-]{1,24}$'), key text not null default '' check(key ~ '^[a-z0-9-]{0,48}$'), count bigint not null default 0, primary key(day,event,key));
alter table private.usage_daily enable row level security;
revoke all on private.usage_daily from public,anon,authenticated,service_role;

-- The server validates event names and keys against its own list before calling this; the pattern here is a second fence.
create function public.app_usage_record(p_events jsonb) returns void language plpgsql security definer set search_path='' as $$
declare today date := (now() at time zone 'Asia/Shanghai')::date;
begin
 if jsonb_typeof(p_events) is distinct from 'array' or jsonb_array_length(p_events) > 20 then raise exception '统计格式不正确'; end if;
 insert into private.usage_daily(day,event,key,count)
  select today, e->>0, coalesce(e->>1,''), count(*) from jsonb_array_elements(p_events) e
  where jsonb_typeof(e)='array' and (e->>0) ~ '^[a-z0-9-]{1,24}$' and coalesce(e->>1,'') ~ '^[a-z0-9-]{0,48}$'
  group by 1,2,3
 on conflict(day,event,key) do update set count = private.usage_daily.count + excluded.count;
end$$;

create function public.app_usage_read(p_actor uuid,p_days integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date := (now() at time zone 'Asia/Shanghai')::date;
begin
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('day',u.day,'event',u.event,'key',u.key,'count',u.count) order by u.day,u.event,u.key) from private.usage_daily u where u.day > today - least(greatest(coalesce(p_days,14),1),90)),'[]'::jsonb);
end$$;

revoke all on function public.app_usage_record(jsonb),public.app_usage_read(uuid,integer) from public,anon,authenticated;
grant execute on function public.app_usage_record(jsonb),public.app_usage_read(uuid,integer) to service_role;
