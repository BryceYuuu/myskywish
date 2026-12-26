-- Private personal islands, synchronized bookmarks and voluntarily collected memories.
-- Service-role RPCs are called only after the route resolves the authenticated actor.
create table if not exists private.journey_cities(city_id text primary key,scene_id text not null unique);
insert into private.journey_cities(city_id,scene_id) values
('cn-shanghai','shanghai'),
('cn-hangzhou','hangzhou'),
('cn-beijing','beijing'),
('cn-chengdu','chengdu'),
('cn-guangzhou','guangzhou'),
('cn-shenzhen','shenzhen'),
('jp-tokyo','tokyo'),
('jp-kyoto','kyoto'),
('fr-paris','paris'),
('us-new-york','new-york'),
('gb-london','london'),
('sg-singapore','singapore'),
('au-sydney','sydney'),
('us-san-francisco','san-francisco'),
('ca-toronto','toronto'),
('ar-buenos-aires','buenos-aires'),
('br-sao-paulo','sao-paulo'),
('mx-mexico-city','mexico-city'),
('eg-cairo','cairo'),
('za-cape-town','cape-town'),
('ae-dubai','dubai'),
('in-mumbai','mumbai'),
('it-rome','rome'),
('es-barcelona','barcelona'),
('de-berlin','berlin'),
('nl-amsterdam','amsterdam'),
('tr-istanbul','istanbul'),
('fi-helsinki','helsinki'),
('kr-seoul','seoul'),
('th-bangkok','bangkok'),
('tw-taipei','taipei'),
('my-kuala-lumpur','kuala-lumpur'),
('vn-hanoi','hanoi'),
('id-jakarta','jakarta'),
('ph-manila','manila'),
('cn-nanjing','nanjing'),
('cn-suzhou','suzhou'),
('cn-huaian','huaian'),
('cn-shenyang','shenyang'),
('cn-harbin','harbin'),
('gb-edinburgh','edinburgh'),
('gb-manchester','manchester'),
('us-los-angeles','los-angeles'),
('us-chicago','chicago'),
('us-boston','boston'),
('pt-lisbon','lisbon'),
('gr-athens','athens'),
('nz-auckland','auckland')
on conflict do nothing;
create table if not exists private.journey_accounts(
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 0,
 profile jsonb not null default '{"sceneId":"beijing","soundId":"silent","ornament":"stars"}'::jsonb
);
create table if not exists private.journey_bookmarks(
 user_id uuid not null references auth.users(id) on delete cascade,
 idea_id uuid not null references private.ideas(id) on delete cascade,
 created_at timestamptz not null default now(),primary key(user_id,idea_id)
);
create table if not exists private.journey_visits(
 user_id uuid not null references auth.users(id) on delete cascade,
 city_id text not null references private.journey_cities(city_id),
 visited_at timestamptz not null default now(),primary key(user_id,city_id)
);
create table if not exists private.journey_keepsakes(
 user_id uuid not null references auth.users(id) on delete cascade,
 idea_id uuid not null references private.ideas(id) on delete cascade,
 created_at timestamptz not null default now(),primary key(user_id,idea_id)
);
create table if not exists private.journey_exposures(
 user_id uuid not null references auth.users(id) on delete cascade,
 idea_id uuid not null references private.ideas(id) on delete cascade,
 seen integer not null default 1 check(seen between 1 and 1000000),primary key(user_id,idea_id)
);
create index if not exists journey_exposure_idea on private.journey_exposures(idea_id);
alter table private.journey_cities enable row level security;
alter table private.journey_accounts enable row level security;
alter table private.journey_bookmarks enable row level security;
alter table private.journey_visits enable row level security;
alter table private.journey_keepsakes enable row level security;
alter table private.journey_exposures enable row level security;
revoke all on private.journey_cities,private.journey_accounts,private.journey_bookmarks,private.journey_visits,private.journey_keepsakes,private.journey_exposures from public,anon,authenticated,service_role;

create or replace function public.app_journey_read(p_actor uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'identityKey',p_actor,'revision',coalesce((select revision from private.journey_accounts where user_id=p_actor),0),
 'profile',coalesce((select profile from private.journey_accounts where user_id=p_actor),'{"sceneId":"beijing","soundId":"silent","ornament":"stars"}'::jsonb),
 'bookmarkIds',coalesce((select jsonb_agg(b.idea_id order by b.created_at,b.idea_id) from private.journey_bookmarks b join private.ideas i on i.id=b.idea_id where b.user_id=p_actor and i.status='approved'),'[]'::jsonb),
 'visits',coalesce((select jsonb_agg(jsonb_build_object('cityId',v.city_id,'visitedAt',v.visited_at) order by v.visited_at,v.city_id) from private.journey_visits v where v.user_id=p_actor),'[]'::jsonb),
 'keepsakes',coalesce((select jsonb_agg(k.data order by k.created_at desc) from (
 select v.visited_at created_at,jsonb_build_object('kind','city','id','city:'||v.city_id,'cityId',v.city_id,'createdAt',v.visited_at) data from private.journey_visits v where v.user_id=p_actor
 union all select k.created_at,jsonb_build_object('kind','wish','id','wish:'||i.id::text,'ideaId',i.id,'body',i.body,'cityId',i.location_id,'createdAt',k.created_at) from private.journey_keepsakes k join private.ideas i on i.id=k.idea_id where k.user_id=p_actor and i.owner_id=p_actor and i.status='approved' and i.progress='realized'
 ) k),'[]'::jsonb))
$$;
create or replace function private.journey_language_match(p_body text,p_locale text) returns boolean language sql immutable set search_path='' as $$
 select case when p_locale='ja' then p_body ~ '[ぁ-ヿ]' when p_locale in ('zh-CN','zh-TW') then p_body ~ '[㐀-鿿]' and p_body !~ '[ぁ-ヿ]' else p_body ~ '[A-Za-z]' and p_body !~ '[㐀-鿿ぁ-ヿ]' end
$$;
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
   if patch ? 'soundId' and coalesce(patch->>'soundId','') not in ('silent','rain','ocean','stream','forest','wind','night','fire','thunder') then raise exception '声音选项无效';end if;
   if patch ? 'ornament' and coalesce(patch->>'ornament','') not in ('none','stars','moon') then raise exception '装饰选项无效';end if;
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
   -- A row lock makes selection and its visible DTO one atomic interaction with moderation.
   select * into selected from private.ideas where id=selected.id and status='approved' and replies_enabled and owner_id<>p_actor and progress not in ('paused','realized') for share;
   if selected.id is null then return jsonb_build_object('idea',null,'languageMatched',false);end if;
   insert into private.journey_exposures(user_id,idea_id) values(p_actor,selected.id) on conflict(user_id,idea_id) do update set seen=least(private.journey_exposures.seen+1,1000000);
   matched:=private.journey_language_match(selected.body,p_data->>'locale');
   return jsonb_build_object('idea',private.idea_dto(selected,false),'languageMatched',matched);
 end if;
 insert into private.journey_accounts(user_id) values(p_actor) on conflict do nothing;
 perform 1 from private.journey_accounts where user_id=p_actor for update;
 -- Revoked bookmarks disappear from reads immediately, and are pruned on the next explicit write.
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
revoke all on function private.journey_language_match(text,text) from public,anon,authenticated,service_role;
revoke all on function public.app_journey_read(uuid),public.app_journey_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_journey_read(uuid),public.app_journey_mutate(uuid,text,jsonb) to service_role;
