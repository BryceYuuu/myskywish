-- Incremental operations console. No existing wishes, users or moderation history are reset.
create table private.operations_suspensions(user_id uuid primary key references auth.users(id), suspended boolean not null default false, until_at timestamptz, reason text not null default '' check(char_length(reason)<=500), revision integer not null default 0, updated_at timestamptz not null default now());
create table private.operations_assets(id text primary key, label text not null check(char_length(label) between 1 and 80), source text not null check(char_length(source) between 1 and 500), src text not null, storage_path text, width integer, height integer, bytes bigint not null default 0, mime text not null default 'image/webp', builtin boolean not null default false, active boolean not null default true, deleted boolean not null default false, revision integer not null default 0, created_at timestamptz not null default now());
create table private.operations_scenes(id text primary key, label text not null, defaults jsonb not null, draft jsonb, published jsonb, revision integer not null default 0, published_at timestamptz);
create table private.operations_audits(seq bigint generated always as identity primary key, id uuid not null default gen_random_uuid(), actor_id uuid not null references auth.users(id), action text not null, target_id text not null, reason text not null default '', created_at timestamptz not null default now());
alter table private.operations_suspensions enable row level security;
alter table private.operations_assets enable row level security;
alter table private.operations_scenes enable row level security;
alter table private.operations_audits enable row level security;
revoke all on private.operations_suspensions,private.operations_assets,private.operations_scenes,private.operations_audits from public,anon,authenticated;
-- Even service_role must use the narrow security-definer functions for operational mutations.
revoke all on private.operations_suspensions,private.operations_assets,private.operations_scenes,private.operations_audits from service_role;

create function private.operations_assert_active(p_actor uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from private.operations_suspensions where user_id=p_actor and suspended and (until_at is null or until_at>now())) then raise exception '账号已停用，暂时不能执行写入操作';end if;
end $$;
create function public.app_actor_active(p_actor uuid) returns boolean language plpgsql security definer set search_path='' as $$begin perform private.operations_assert_active(p_actor);return true;end$$;
-- Enforce the restriction even if a caller bypasses Next.js and invokes the existing RPC directly.
alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_operations;
revoke all on function private.mutate_before_operations(uuid,text,jsonb) from public,anon,authenticated,service_role;
create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));perform private.operations_assert_active(p_actor);
 return private.mutate_before_operations(p_actor,p_action,p_data);
end$$;
create function private.operations_references(p_id text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(id order by id),'[]'::jsonb) from private.operations_scenes where draft->>'nightAssetId'=p_id or draft->>'dayAssetId'=p_id or published->>'nightAssetId'=p_id or published->>'dayAssetId'=p_id
$$;
create function private.operations_asset_dto(a private.operations_assets) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',a.id,'label',a.label,'source',a.source,'src',a.src,'width',a.width,'height',a.height,'bytes',a.bytes,'mime',a.mime,'builtin',a.builtin,'active',a.active,'references',private.operations_references(a.id),'createdAt',case when a.builtin then null else a.created_at end,'revision',a.revision)
$$;
create function private.operations_scene_dto(s private.operations_scenes) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',s.id,'label',s.label,'defaults',s.defaults,'draft',s.draft,'published',s.published,'revision',s.revision,'publishedAt',s.published_at)
$$;
create function private.operations_user_dto(p_id uuid,p_actor uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',u.id,'emailVerified',u.email_confirmed_at is not null,'admin',exists(select 1 from private.admins where user_id=u.id),'isSelf',u.id=p_actor,'example',false,'createdAt',to_jsonb(u)->>'created_at','ideas',(select count(*) from private.ideas where owner_id=u.id),'replies',(select count(*) from private.replies where owner_id=u.id),'suspended',coalesce(s.suspended and(s.until_at is null or s.until_at>now()),false),'suspendedUntil',s.until_at,'reason',coalesce(s.reason,''),'revision',coalesce(s.revision,0)) from auth.users u left join private.operations_suspensions s on s.user_id=u.id where u.id=p_id
$$;
create function private.operations_validate_settings(v jsonb) returns void language plpgsql security definer set search_path='' as $$
declare asset_id text;start_time timestamptz;end_time timestamptz;
begin
 if jsonb_typeof(v) is distinct from 'object' or not(v ?& array['nightAssetId','dayAssetId','theme','motionIntensity','startsAt','endsAt']) or (v-array['nightAssetId','dayAssetId','theme','motionIntensity','startsAt','endsAt'])<>'{}'::jsonb then raise exception '场景设置格式不正确';end if;
 if v->>'theme' not in ('original','warm','cool') or jsonb_typeof(v->'theme') is distinct from 'string' or jsonb_typeof(v->'motionIntensity') is distinct from 'number' or (v->>'motionIntensity')::numeric not between 0 and 1 then raise exception '主题或动效强度无效';end if;
 foreach asset_id in array array[v->>'nightAssetId',v->>'dayAssetId'] loop
  if asset_id is not null and not exists(select 1 from private.operations_assets where id=asset_id and active and not deleted) then raise exception '素材不存在或已停用';end if;
 end loop;
 if jsonb_typeof(v->'startsAt') not in ('string','null') or jsonb_typeof(v->'endsAt') not in ('string','null') then raise exception '启用时间格式无效';end if;
 start_time:=(v->>'startsAt')::timestamptz;end_time:=(v->>'endsAt')::timestamptz;
 if start_time is not null and end_time is not null and end_time<=start_time then raise exception '结束时间必须晚于开始时间';end if;
end$$;
create function public.app_operations_read(p_actor uuid,p_action text,p_data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare offset_n integer:=0;items jsonb;total integer;result jsonb;asset private.operations_assets;
begin
 if p_action='publicScenes' then
  select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'revision',s.revision,'nightSrc',(select src from private.operations_assets where id=s.published->>'nightAssetId' and active and not deleted),'daySrc',(select src from private.operations_assets where id=s.published->>'dayAssetId' and active and not deleted),'theme',s.published->>'theme','motionIntensity',s.published->'motionIntensity') order by s.id),'[]') into items from private.operations_scenes s where published is not null and (published->>'startsAt' is null or (published->>'startsAt')::timestamptz<=now()) and(published->>'endsAt' is null or(published->>'endsAt')::timestamptz>now());
  return jsonb_build_object('mode','live','asOf',now(),'scenes',items,'nextChangeAt',(select min(v::timestamptz) from private.operations_scenes cross join lateral jsonb_array_elements_text(jsonb_build_array(published->'startsAt',published->'endsAt')) v where published is not null and v::timestamptz>now()));
 end if;
 if p_action='assetAccess' then
  select * into asset from private.operations_assets where id=p_data->>'id' and not builtin and active and not deleted;
  if not found then return null;end if;
  if not public.app_is_admin(p_actor) and not exists(select 1 from private.operations_scenes where published is not null and (published->>'nightAssetId'=asset.id or published->>'dayAssetId'=asset.id) and(published->>'startsAt' is null or(published->>'startsAt')::timestamptz<=now()) and(published->>'endsAt' is null or(published->>'endsAt')::timestamptz>now())) then return null;end if;
  return private.operations_asset_dto(asset);
 end if;
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份';end if;
 if p_data ? 'cursor' and (p_data->>'cursor')!~'^\d{1,9}$' then raise exception '分页标识无效';end if;offset_n:=coalesce((p_data->>'cursor')::integer,0);
 if p_action='scenes' then return(select coalesce(jsonb_agg(private.operations_scene_dto(s) order by s.id),'[]') from private.operations_scenes s);end if;
 if p_action='users' then
  select count(*) into total from auth.users;
  select coalesce(jsonb_agg(private.operations_user_dto(u.id,p_actor) order by u.id),'[]') into items from(select id from auth.users order by id offset offset_n limit 50)u;
 elsif p_action='assets' then
  select count(*) into total from private.operations_assets where not deleted;
  select coalesce(jsonb_agg(private.operations_asset_dto(a) order by a.builtin desc,a.id),'[]') into items from(select * from private.operations_assets where not deleted order by builtin desc,id offset offset_n limit 50)a;
 elsif p_action='audits' then
  select count(*) into total from private.operations_audits;
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'actorId',a.actor_id,'action',a.action,'targetId',a.target_id,'reason',a.reason,'createdAt',a.created_at) order by a.seq desc),'[]') into items from(select * from private.operations_audits order by seq desc offset offset_n limit 50)a;
 elsif p_action='overview' then
  return jsonb_build_object('mode','live','asOf',now(),'timeZone','Asia/Shanghai','scopeNote','数据库内的实际账户、内容及提醒数量；不包含页面访问量。','counts',jsonb_build_object('users',(select count(*) from auth.users),'suspendedUsers',(select count(*) from private.operations_suspensions where suspended and(until_at is null or until_at>now())),'ideas',(select count(*) from private.ideas),'publishedIdeas',(select count(*) from private.ideas where status='approved'),'pendingIdeas',(select count(*) from private.ideas where status='pending'),'replies',(select count(*) from private.replies),'pendingReplies',(select count(*) from private.replies where status='pending'),'pendingReports',(select count(*) from private.reports where status='pending')+(select count(*) from private.community_reports where status='pending'),'pendingAppeals',(select count(*) from private.appeals where status='pending'),'unreadNotifications',(select count(*) from private.notifications where read_at is null),'assets',(select count(*) from private.operations_assets where not builtin and not deleted),'sampleIdeas',0),'days',(select jsonb_agg(jsonb_build_object('date',d::date::text,'ideas',(select count(*) from private.ideas where(created_at at time zone 'Asia/Shanghai')::date=d::date),'replies',(select count(*) from private.replies where(created_at at time zone 'Asia/Shanghai')::date=d::date),'users',(select count(*) from auth.users u where((to_jsonb(u)->>'created_at')::timestamptz at time zone 'Asia/Shanghai')::date=d::date)) order by d) from generate_series((now() at time zone 'Asia/Shanghai')::date-6,(now() at time zone 'Asia/Shanghai')::date,interval '1 day')d));
 else raise exception '未知运营操作';end if;
 return jsonb_build_object('items',items,'nextCursor',case when total>offset_n+50 then(offset_n+50)::text else null end);
end$$;
create function public.app_operations_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare target text:=p_data->>'id';expected integer;current_revision integer;reason text:=coalesce(p_data->>'reason','');scene private.operations_scenes;asset private.operations_assets;value jsonb;result jsonb;
begin
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份';end if;perform private.operations_assert_active(p_actor);
 if p_action not in('userStatus','sceneDraft','scenePublish','sceneReset','assetStatus','assetDelete','assetRegister') then raise exception '未知运营操作';end if;
 perform pg_advisory_xact_lock(482017008);
 if char_length(reason)>500 then raise exception '停用说明请填写 0–500 个字符';end if;
 if p_action<>'assetRegister' then
  if jsonb_typeof(p_data->'expectedRevision') is distinct from 'number' or (p_data->>'expectedRevision')!~'^\d+$' then raise exception '配置已更新，请重新加载';end if;expected:=(p_data->>'expectedRevision')::integer;
 end if;
 if p_action='userStatus' then
  if not exists(select 1 from auth.users where id=target::uuid) then raise exception '用户不存在';end if;
  if target::uuid=p_actor or exists(select 1 from private.admins where user_id=target::uuid) then raise exception '不能停用或修改自己及管理员的状态';end if;
  perform pg_advisory_xact_lock(hashtextextended(target,0));
  if jsonb_typeof(p_data->'suspended') is distinct from 'boolean' then raise exception '用户状态无效';end if;
  if p_data->>'until' is not null and(p_data->>'until')::timestamptz<=now() then raise exception '停用截止时间必须在将来';end if;
  select coalesce((select revision from private.operations_suspensions where user_id=target::uuid),0) into current_revision;
  if current_revision<>expected then raise exception '配置已更新，请重新加载';end if;
  insert into private.operations_suspensions(user_id,suspended,until_at,reason,revision)values(target::uuid,(p_data->>'suspended')::boolean,case when(p_data->>'suspended')::boolean then(p_data->>'until')::timestamptz end,reason,expected+1)on conflict(user_id)do update set suspended=excluded.suspended,until_at=excluded.until_at,reason=excluded.reason,revision=excluded.revision,updated_at=now();
  result:=private.operations_user_dto(target::uuid,p_actor);
 elsif p_action in('sceneDraft','scenePublish','sceneReset') then
  select * into scene from private.operations_scenes where id=target; if not found then raise exception '场景不存在';end if;
  if scene.revision<>expected then raise exception '配置已更新，请重新加载';end if;
  if p_action='sceneDraft' then value:=p_data->'settings';perform private.operations_validate_settings(value);scene.draft:=value;end if;
  if p_action='scenePublish' then if scene.draft is null then raise exception '请先保存草稿';end if;perform private.operations_validate_settings(scene.draft);scene.published:=scene.draft;scene.published_at:=now();end if;
  if p_action='sceneReset' then scene.draft:=null;scene.published:=null;scene.published_at:=null;end if;
  update private.operations_scenes set draft=scene.draft,published=scene.published,published_at=scene.published_at,revision=revision+1 where id=target returning * into scene;
  result:=private.operations_scene_dto(scene);
 elsif p_action='assetRegister' then
  if not(p_data ?& array['id','label','source','src','mime','bytes','width','height']) or jsonb_typeof(p_data->'label') is distinct from 'string' or jsonb_typeof(p_data->'source') is distinct from 'string' or jsonb_typeof(p_data->'bytes') is distinct from 'number' or jsonb_typeof(p_data->'width') is distinct from 'number' or jsonb_typeof(p_data->'height') is distinct from 'number' or target is null or target!~'^[a-f0-9-]{36}$' or p_data->>'src'<>'/api/operations/assets/'||target or p_data->>'mime'<>'image/webp' or char_length(btrim(coalesce(p_data->>'label',''))) not between 1 and 80 or char_length(btrim(coalesce(p_data->>'source',''))) not between 1 and 500 or (p_data->>'bytes')::bigint not between 1 and 5242880 or(p_data->>'width')::integer not between 256 and 4096 or(p_data->>'height')::integer not between 256 and 4096 then raise exception '素材登记格式不正确';end if;
  if(select count(*) from private.operations_assets where not builtin and not deleted)>=200 then raise exception '最多保存 200 个上传素材';end if;
  insert into private.operations_assets(id,label,source,src,storage_path,width,height,bytes,revision)values(target,p_data->>'label',p_data->>'source','/api/operations/assets/'||target,target||'.webp',(p_data->>'width')::integer,(p_data->>'height')::integer,(p_data->>'bytes')::bigint,1)returning * into asset;result:=private.operations_asset_dto(asset);
 else
  select * into asset from private.operations_assets where id=target and not builtin and not deleted;if not found then raise exception '素材不存在或为不可修改的内置素材';end if;
  if asset.revision<>expected then raise exception '配置已更新，请重新加载';end if;
  if jsonb_array_length(private.operations_references(target))>0 then raise exception '素材仍被草稿或已发布场景引用，不能停用或删除';end if;
  if p_action='assetStatus' and jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception '素材状态无效';end if;
  update private.operations_assets set active=case when p_action='assetDelete' then false else(p_data->>'active')::boolean end,deleted=p_action='assetDelete',revision=revision+1 where id=target returning * into asset;result:=case when p_action='assetDelete' then '{}'::jsonb else private.operations_asset_dto(asset)end;
 end if;
 insert into private.operations_audits(actor_id,action,target_id,reason)values(p_actor,p_action,target,reason);return result;
end$$;
revoke all on function private.operations_assert_active(uuid),private.operations_references(text),private.operations_asset_dto(private.operations_assets),private.operations_scene_dto(private.operations_scenes),private.operations_user_dto(uuid,uuid),private.operations_validate_settings(jsonb) from public,anon,authenticated,service_role;
revoke all on function public.app_actor_active(uuid),public.app_mutate(uuid,text,jsonb),public.app_operations_read(uuid,text,jsonb),public.app_operations_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_actor_active(uuid),public.app_mutate(uuid,text,jsonb),public.app_operations_read(uuid,text,jsonb),public.app_operations_mutate(uuid,text,jsonb) to service_role;
-- Storage is present on Supabase. PGlite verifies all application SQL but cannot run the storage service.
-- Private bucket: clients receive no signed URLs or direct upload policy; only the server uses Storage API.
do $$begin if to_regclass('storage.buckets') is not null then
 insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)values('planet-scene-assets','planet-scene-assets',false,5242880,array['image/webp'])on conflict(id)do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/webp'];
 end if;
 if to_regclass('storage.objects') is not null then
 execute 'create policy planet_operations_storage_private on storage.objects as restrictive for all to anon,authenticated using(bucket_id <> ''planet-scene-assets'') with check(bucket_id <> ''planet-scene-assets'')';
 end if;end$$;

-- Immutable bundled artwork catalogue; no example wishes or fake users are inserted.
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:shanghai.webp','上海 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/shanghai.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:shanghai-day.webp','上海 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/shanghai-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:hangzhou.webp','杭州 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/hangzhou.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:hangzhou-day.webp','杭州 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/hangzhou-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:beijing.webp','北京 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/beijing.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:beijing-day.webp','北京 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/beijing-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:chengdu.webp','成都 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/chengdu.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:chengdu-day.webp','成都 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/chengdu-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:guangzhou.webp','广州 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/guangzhou.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:guangzhou-day.webp','广州 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/guangzhou-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:shenzhen.webp','深圳 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/shenzhen.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:shenzhen-day.webp','深圳 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/shenzhen-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:tokyo.webp','东京 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/tokyo.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:tokyo-day.webp','东京 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/tokyo-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:kyoto.webp','京都 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/kyoto.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:kyoto-day.webp','京都 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/kyoto-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:paris.webp','巴黎 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/paris.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:paris-day.webp','巴黎 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/paris-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:new-york.webp','纽约 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/new-york.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:new-york-day.webp','纽约 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/new-york-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:london.webp','伦敦 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/london.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:london-day.webp','伦敦 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/london-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:singapore.webp','新加坡 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/singapore.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:singapore-day.webp','新加坡 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/singapore-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:sydney.webp','悉尼 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/sydney.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:sydney-day.webp','悉尼 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/sydney-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:san-francisco.webp','旧金山 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/san-francisco.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:san-francisco-day.webp','旧金山 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/san-francisco-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:dream-city.webp','梦中的城市 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/dream-city.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:dream-city-day.webp','梦中的城市 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/dream-city-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-temperate.webp','temperate · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-temperate.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-temperate-day.webp','temperate · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-temperate-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-coast.webp','coast · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-coast.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-coast-day.webp','coast · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-coast-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-arid.webp','arid · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-arid.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-arid-day.webp','arid · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-arid-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-alpine.webp','alpine · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-alpine.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-alpine-day.webp','alpine · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-alpine-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-tropical.webp','tropical · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-tropical.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-tropical-day.webp','tropical · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-tropical-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-polar.webp','polar · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-polar.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:region-polar-day.webp','polar · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/region-polar-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:urban-modern.webp','城市意境 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/urban-modern.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:urban-modern-day.webp','城市意境 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/urban-modern-day.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:urban-historic.webp','城市意境 · 夜晚','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/urban-historic.webp',true);
insert into private.operations_assets(id,label,source,src,builtin)values('builtin:urban-historic-day.webp','城市意境 · 白天','项目内置艺术素材，来源记录见 docs/assets.md','/assets/cities/urban-historic-day.webp',true);
insert into private.operations_scenes(id,label,defaults)values('shanghai','上海','{"nightAssetId":"builtin:shanghai.webp","dayAssetId":"builtin:shanghai-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('hangzhou','杭州','{"nightAssetId":"builtin:hangzhou.webp","dayAssetId":"builtin:hangzhou-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('beijing','北京','{"nightAssetId":"builtin:beijing.webp","dayAssetId":"builtin:beijing-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('chengdu','成都','{"nightAssetId":"builtin:chengdu.webp","dayAssetId":"builtin:chengdu-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('guangzhou','广州','{"nightAssetId":"builtin:guangzhou.webp","dayAssetId":"builtin:guangzhou-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('shenzhen','深圳','{"nightAssetId":"builtin:shenzhen.webp","dayAssetId":"builtin:shenzhen-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('tokyo','东京','{"nightAssetId":"builtin:tokyo.webp","dayAssetId":"builtin:tokyo-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('kyoto','京都','{"nightAssetId":"builtin:kyoto.webp","dayAssetId":"builtin:kyoto-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('paris','巴黎','{"nightAssetId":"builtin:paris.webp","dayAssetId":"builtin:paris-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('new-york','纽约','{"nightAssetId":"builtin:new-york.webp","dayAssetId":"builtin:new-york-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('london','伦敦','{"nightAssetId":"builtin:london.webp","dayAssetId":"builtin:london-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('singapore','新加坡','{"nightAssetId":"builtin:singapore.webp","dayAssetId":"builtin:singapore-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('sydney','悉尼','{"nightAssetId":"builtin:sydney.webp","dayAssetId":"builtin:sydney-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('san-francisco','旧金山','{"nightAssetId":"builtin:san-francisco.webp","dayAssetId":"builtin:san-francisco-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('dream-city','梦中的城市','{"nightAssetId":"builtin:dream-city.webp","dayAssetId":"builtin:dream-city-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-temperate','temperate','{"nightAssetId":"builtin:region-temperate.webp","dayAssetId":"builtin:region-temperate-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-coast','coast','{"nightAssetId":"builtin:region-coast.webp","dayAssetId":"builtin:region-coast-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-arid','arid','{"nightAssetId":"builtin:region-arid.webp","dayAssetId":"builtin:region-arid-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-alpine','alpine','{"nightAssetId":"builtin:region-alpine.webp","dayAssetId":"builtin:region-alpine-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-tropical','tropical','{"nightAssetId":"builtin:region-tropical.webp","dayAssetId":"builtin:region-tropical-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('region-polar','polar','{"nightAssetId":"builtin:region-polar.webp","dayAssetId":"builtin:region-polar-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('urban-modern','城市意境','{"nightAssetId":"builtin:urban-modern.webp","dayAssetId":"builtin:urban-modern-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
insert into private.operations_scenes(id,label,defaults)values('urban-historic','城市意境','{"nightAssetId":"builtin:urban-historic.webp","dayAssetId":"builtin:urban-historic-day.webp","theme":"original","motionIntensity":1,"startsAt":null,"endsAt":null}'::jsonb);
