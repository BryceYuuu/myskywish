-- Fresh-project migration. Application tables live outside PostgREST's exposed schema.
-- All mutations require the server's service_role, then recheck ownership and business rules.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table private.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.locations (
  id text primary key, name text not null, country text not null, country_name text not null,
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  level text not null check(level in ('country','region','city'))
);
create table private.ideas (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
  type text not null check(type in ('dream','idea','need')),
  title text not null check(char_length(title) between 1 and 40),
  body text not null check(char_length(body) between 10 and 1000),
  nickname text not null check(char_length(nickname) between 1 and 40),
  tags text[] not null default '{}' check(cardinality(tags) <= 3 and tags <@ array['生活','工作','教育','科技','艺术','旅行','公益','其他']),
  location_id text references private.locations(id),
  intent text not null check(intent in ('只是分享','希望得到建议','寻找合作者','需要资源帮助')),
  progress text not null default 'seeking' check(progress in ('seeking','building','realized','paused')),
  status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn','removed')),
  created_at timestamptz not null default now(), published_at timestamptz, rejection_reason text,
  check(status <> 'approved' or published_at is not null)
);
create index ideas_public on private.ideas(published_at desc) where status='approved';
create index ideas_owner on private.ideas(owner_id,created_at desc);
create table private.contact_preferences (
  idea_id uuid primary key references private.ideas(id) on delete cascade,
  enabled boolean not null default false
);
-- Verified email remains in Supabase Auth; no duplicate public contact table is needed.
create table private.reactions (
  idea_id uuid not null references private.ideas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('support','same_need')),
  primary key(idea_id,user_id,kind)
);
create table private.contact_requests (
  id uuid primary key default gen_random_uuid(), idea_id uuid not null references private.ideas(id),
  sender_id uuid not null references auth.users(id),
  message text not null check(char_length(message) between 10 and 1000),
  email_share_consent boolean not null check(email_share_consent),
  status text not null default 'pending' check(status in ('pending','rejected','queued','sent','failed')),
  reason text, created_at timestamptz not null default now(), sent_at timestamptz
);
create table private.reports (
  id uuid primary key default gen_random_uuid(), idea_id uuid not null references private.ideas(id),
  reporter_id uuid not null references auth.users(id), reason text not null check(char_length(reason) between 5 and 500),
  status text not null default 'pending' check(status in ('pending','resolved')), created_at timestamptz not null default now()
);
create table private.moderation_actions (
  id uuid primary key default gen_random_uuid(), admin_id uuid not null references auth.users(id),
  target text not null, target_id uuid not null, decision text not null, reason text not null default '', created_at timestamptz not null default now()
);
create table private.submissions (
  user_id uuid not null references auth.users(id), action text not null, key text not null,
  target_id uuid not null, primary key(user_id,action,key)
);
create table private.rate_limits (key text not null, bucket bigint not null, count integer not null, primary key(key,bucket));
create table private.mail_outbox (
  id uuid primary key references private.contact_requests(id), attempts integer not null default 0,
  available_at timestamptz not null default now(), leased_until timestamptz,
  lease_token uuid, completed_at timestamptz, last_error text, provider_id text,
  first_attempt_at timestamptz
);

-- RLS is defense in depth even when grants are accidentally broadened in a future migration.
alter table private.admins enable row level security;
alter table private.locations enable row level security;
alter table private.ideas enable row level security;
alter table private.contact_preferences enable row level security;
alter table private.reactions enable row level security;
alter table private.contact_requests enable row level security;
alter table private.reports enable row level security;
alter table private.moderation_actions enable row level security;
alter table private.submissions enable row level security;
alter table private.rate_limits enable row level security;
alter table private.mail_outbox enable row level security;
create policy own_ideas on private.ideas for select to authenticated using(owner_id=auth.uid());
create policy own_reactions on private.reactions for select to authenticated using(user_id=auth.uid());
create policy own_contacts on private.contact_requests for select to authenticated using(sender_id=auth.uid());
create policy own_reports on private.reports for select to authenticated using(reporter_id=auth.uid());
revoke all on all tables in schema private from public,anon,authenticated;
grant all on all tables in schema private to service_role;

create function private.idea_dto(i private.ideas, own boolean default false) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
    'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
    'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,
    'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
    'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
    'acceptsContact',coalesce((select p.enabled and u.email_confirmed_at is not null and u.email is not null from private.contact_preferences p join auth.users u on u.id=i.owner_id where p.idea_id=i.id),false)
  ) || case when own then jsonb_build_object('status',i.status,'createdAt',i.created_at,'rejectionReason',i.rejection_reason) else '{}'::jsonb end
$$;
create function private.contact_dto(c private.contact_requests) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',c.id,'ideaId',c.idea_id,'ideaTitle',coalesce((select title from private.ideas where id=c.idea_id and status='approved'),'内容已停止公开'),'message',c.message,'status',c.status,'createdAt',c.created_at,'reason',c.reason)
$$;
create view public.public_ideas with (security_barrier=true) as
select i.id, jsonb_build_object(
 'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
 'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
 'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,
 'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
 'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
 'acceptsContact',coalesce((select p.enabled and u.email_confirmed_at is not null and u.email is not null from private.contact_preferences p join auth.users u on u.id=i.owner_id where p.idea_id=i.id),false)
 ) as data from private.ideas i where i.status='approved';
revoke all on public.public_ideas from public,anon,authenticated;
grant select on public.public_ideas to anon,authenticated,service_role;

create function public.my_ideas() returns setof jsonb language sql stable security definer set search_path='' as $$
 select private.idea_dto(i,true) from private.ideas i where i.owner_id=auth.uid() order by i.created_at desc
$$;
create function public.my_contacts() returns setof jsonb language sql stable security definer set search_path='' as $$
 select private.contact_dto(c) from private.contact_requests c where c.sender_id=auth.uid() order by c.created_at desc
$$;
create function public.my_reactions(p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('support',exists(select 1 from private.reactions where idea_id=p_id and user_id=auth.uid() and kind='support'),'same_need',exists(select 1 from private.reactions where idea_id=p_id and user_id=auth.uid() and kind='same_need'))
 where exists(select 1 from private.ideas where id=p_id and status='approved')
$$;

create function public.app_rate(p_key text,p_limit integer,p_seconds integer default 3600) returns integer
language plpgsql security definer set search_path='' as $$
declare n integer; b bigint;
begin
 b:=floor(extract(epoch from clock_timestamp())/p_seconds);
 insert into private.rate_limits(key,bucket,count) values(p_key,b,1)
 on conflict(key,bucket) do update set count=private.rate_limits.count+1 returning count into n;
 -- Return count instead of raising here: rollback on exception would discard failed attempts.
 return n;
end $$;

create function public.app_is_admin(p_actor uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.admins a join auth.users u on u.id=a.user_id where a.user_id=p_actor and u.email_confirmed_at is not null)
$$;
create function public.app_admin(p_actor uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
 return jsonb_build_object(
 'ideas',coalesce((select jsonb_agg(private.idea_dto(i,true) order by i.created_at desc) from private.ideas i),'[]'::jsonb),
 'contacts',coalesce((select jsonb_agg(private.contact_dto(c) order by c.created_at desc) from private.contact_requests c),'[]'::jsonb),
 'reports',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'ideaId',r.idea_id,'ideaTitle',i.title,'reason',r.reason,'status',r.status,'createdAt',r.created_at) order by r.created_at desc) from private.reports r join private.ideas i on i.id=r.idea_id),'[]'::jsonb));
end $$;

create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i private.ideas; c private.contact_requests; v jsonb; tid uuid; k text; reason text; n integer;
begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise exception '需要有效身份'; end if;
 -- Serialize writes for one identity. Unique constraints remain the final concurrency defense.
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 if p_action in ('publish','contact') then
  k:=p_data->>'idempotencyKey';
  if k is null or k !~ '^[a-zA-Z0-9_-]{8,100}$' then raise exception '提交标识无效'; end if;
  select target_id into tid from private.submissions where user_id=p_actor and action=p_action and key=k;
  if found then
   if p_action='publish' then select * into i from private.ideas where id=tid; return private.idea_dto(i,true); end if;
   select * into c from private.contact_requests where id=tid; return private.contact_dto(c);
  end if;
 end if;
 if p_action in ('publish','edit') then
  v:=p_data->'input';
  if v->>'consent' is distinct from 'true' then raise exception '请同意公开发布授权'; end if;
  if coalesce(v->>'acceptsContact','false')='true' and not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and email is not null) then raise exception '开启联系需要先验证邮箱'; end if;
  if p_action='publish' then
   insert into private.ideas(owner_id,type,title,body,nickname,tags,location_id,intent)
   values(p_actor,v->>'type',coalesce(nullif(v->>'title',''),left(v->>'body',28)),v->>'body',coalesce(nullif(v->>'nickname',''),'一位点灯的人'),array(select jsonb_array_elements_text(v->'tags')),nullif(v->>'locationId',''),v->>'intent') returning * into i;
   insert into private.submissions values(p_actor,p_action,k,i.id);
  else
   select * into i from private.ideas where id=(p_data->>'id')::uuid for update;
   if not found or i.owner_id<>p_actor then raise exception '只能管理自己的灯'; end if;
   update private.ideas set type=v->>'type',title=coalesce(nullif(v->>'title',''),left(v->>'body',28)),body=v->>'body',nickname=coalesce(nullif(v->>'nickname',''),'一位点灯的人'),tags=array(select jsonb_array_elements_text(v->'tags')),location_id=nullif(v->>'locationId',''),intent=v->>'intent',status='pending',rejection_reason=null where id=i.id returning * into i;
   update private.contact_requests set status='rejected',reason='内容已修改并重新审核，申请已取消' where idea_id=i.id and status in ('pending','queued','failed');
  end if;
  insert into private.contact_preferences values(i.id,coalesce((v->>'acceptsContact')::boolean,false)) on conflict(idea_id) do update set enabled=excluded.enabled;
  return private.idea_dto(i,true);
 end if;
 if p_action in ('withdraw','progress','contactPreference','react','report','contact') then
  select * into i from private.ideas where id=(p_data->>'id')::uuid for update;
  if not found then raise exception '内容不存在或已停止公开'; end if;
 end if;
 if p_action in ('withdraw','progress','contactPreference') then
  if i.owner_id<>p_actor then raise exception '只能管理自己的灯'; end if;
  if p_action='withdraw' then update private.ideas set status='withdrawn' where id=i.id; update private.contact_preferences set enabled=false where idea_id=i.id; end if;
  if p_action='progress' then update private.ideas set progress=p_data->>'progress' where id=i.id; end if;
  if p_action='contactPreference' then
   if (p_data->>'enabled')::boolean and not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and email is not null) then raise exception '开启联系需要先验证邮箱'; end if;
   update private.contact_preferences set enabled=(p_data->>'enabled')::boolean where idea_id=i.id;
  end if;
  if p_action='withdraw' or (p_action='contactPreference' and p_data->>'enabled'='false') then
   update private.contact_requests set status='rejected',reason='作者已停止接收联系，申请已取消' where idea_id=i.id and status in ('pending','queued','failed');
  end if;
  return '{}'::jsonb;
 end if;
 if p_action in ('react','report','contact') then
  if i.status<>'approved' then raise exception '内容已停止公开'; end if;
  if p_action='react' then
   if p_data->>'kind' not in ('support','same_need') or (p_data->>'kind'='same_need' and i.type<>'need') then raise exception '互动类型无效'; end if;
   if (p_data->>'active')::boolean then insert into private.reactions values(i.id,p_actor,p_data->>'kind') on conflict do nothing;
   else delete from private.reactions where idea_id=i.id and user_id=p_actor and kind=p_data->>'kind'; end if;
   return jsonb_build_object('supports',(select count(*) from private.reactions where idea_id=i.id and kind='support'),'sameNeeds',(select count(*) from private.reactions where idea_id=i.id and kind='same_need'));
  end if;
  if p_action='report' then insert into private.reports(idea_id,reporter_id,reason) values(i.id,p_actor,p_data->>'reason'); return '{}'::jsonb; end if;
  if i.owner_id=p_actor then raise exception '不能向自己的灯申请联系'; end if;
  if not exists(select 1 from private.contact_preferences where idea_id=i.id and enabled) or not exists(select 1 from auth.users where id=i.owner_id and email_confirmed_at is not null and email is not null) then raise exception '作者暂不接收联系'; end if;
  if not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and email is not null) then raise exception '请先验证你的联系邮箱'; end if;
  insert into private.contact_requests(idea_id,sender_id,message,email_share_consent) values(i.id,p_actor,p_data->>'message',(p_data->>'consent')::boolean) returning * into c;
  insert into private.submissions values(p_actor,p_action,k,c.id);
  return private.contact_dto(c);
 end if;
 if p_action='moderate' then
  if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
  tid:=(p_data->>'id')::uuid; reason:=coalesce(p_data->>'reason','');
  if char_length(reason)>500 then raise exception '审核原因过长'; end if;
  if p_data->>'decision' in ('reject','remove') and char_length(reason)=0 then raise exception '请填写审核原因'; end if;
  if p_data->>'target'='idea' then
   select * into i from private.ideas where id=tid for update;
   if not found or i.status='withdrawn' then raise exception '内容不存在或已撤回'; end if;
   if p_data->>'decision' not in ('approve','reject','remove') then raise exception '审核操作无效'; end if;
   update private.ideas set status=case p_data->>'decision' when 'approve' then 'approved' when 'reject' then 'rejected' else 'removed' end,
    published_at=case when p_data->>'decision'='approve' then coalesce(published_at,now()) else published_at end,rejection_reason=nullif(reason,'') where id=tid;
   if p_data->>'decision'<>'approve' then update private.contact_requests set status='rejected',reason='内容已停止公开，申请已取消' where idea_id=tid and status in ('pending','queued','failed'); end if;
  elsif p_data->>'target'='contact' then
   select * into c from private.contact_requests where id=tid for update;
   if not found or c.status<>'pending' then raise exception '申请已处理或不存在'; end if;
   if p_data->>'decision' not in ('approve','reject') then raise exception '审核操作无效'; end if;
   if p_data->>'decision'='approve' then
    if not exists(select 1 from private.ideas ii join private.contact_preferences pp on pp.idea_id=ii.id where ii.id=c.idea_id and ii.status='approved' and pp.enabled) then raise exception '内容已停止公开或不再接收联系'; end if;
    update private.contact_requests set status='queued',reason=null where id=tid;
    insert into private.mail_outbox(id) values(tid) on conflict do nothing;
   else update private.contact_requests set status='rejected',reason=reason where id=tid; end if;
  elsif p_data->>'target'='report' and p_data->>'decision'='resolve' then
   update private.reports set status='resolved' where id=tid; if not found then raise exception '举报不存在'; end if;
  else raise exception '审核操作无效'; end if;
  insert into private.moderation_actions(admin_id,target,target_id,decision,reason) values(p_actor,p_data->>'target',tid,p_data->>'decision',reason);
  return '{}'::jsonb;
 end if;
 raise exception '未知操作';
end $$;

-- A lease and provider idempotency key prevent parallel workers from duplicating a delivery.
create function public.app_claim_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare job private.mail_outbox; c private.contact_requests; i private.ideas; sender text; recipient text; lease uuid;
begin
 select o.* into job from private.mail_outbox o join private.contact_requests r on r.id=o.id
 where o.completed_at is null and o.available_at<=now() and (o.leased_until is null or o.leased_until<now()) and o.attempts<5 and r.status in ('queued','failed')
 order by o.available_at for update of o skip locked limit 1;
 if not found then return null; end if;
 select * into c from private.contact_requests where id=job.id;
 select * into i from private.ideas where id=c.idea_id;
 select email into recipient from auth.users where id=i.owner_id and email_confirmed_at is not null;
 select email into sender from auth.users where id=c.sender_id and email_confirmed_at is not null;
 if i.status<>'approved' or not exists(select 1 from private.contact_preferences where idea_id=i.id and enabled) or recipient is null or sender is null or not c.email_share_consent then
  update private.contact_requests set status='rejected',reason='内容或联系授权已失效，申请已取消' where id=c.id;
  update private.mail_outbox set completed_at=now() where id=c.id;
  return null;
 end if;
 -- Resend retains idempotency for 24 hours. Stop uncertain deliveries before that boundary.
 if job.first_attempt_at is not null and job.first_attempt_at<now()-interval '23 hours' then
  update private.contact_requests set status='failed',reason='投递结果无法确认，请由运营检查邮件服务记录；系统已停止自动重试' where id=c.id;
  update private.mail_outbox set completed_at=now(),last_error='idempotency-window-expired' where id=c.id;
  return null;
 end if;
 lease:=gen_random_uuid();
 update private.mail_outbox set attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()),leased_until=now()+interval '2 minutes',lease_token=lease where id=job.id;
 return jsonb_build_object('id',c.id,'lease',lease,'to',recipient,'replyTo',sender,'message',c.message,'title',i.title);
end $$;
create function public.app_check_mail(p_id uuid,p_lease uuid,p_to text,p_reply text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.mail_outbox o join private.contact_requests c on c.id=o.id join private.ideas i on i.id=c.idea_id join private.contact_preferences p on p.idea_id=i.id join auth.users recipient on recipient.id=i.owner_id join auth.users sender on sender.id=c.sender_id where o.id=p_id and o.lease_token=p_lease and o.leased_until>now() and c.status in ('queued','failed') and i.status='approved' and p.enabled and c.email_share_consent and recipient.email_confirmed_at is not null and sender.email_confirmed_at is not null and recipient.email=p_to and sender.email=p_reply)
$$;
create function public.app_finish_mail(p_id uuid,p_lease uuid,p_success boolean,p_provider text default null) returns void language plpgsql security definer set search_path='' as $$
declare job private.mail_outbox;
begin
 select * into job from private.mail_outbox where id=p_id and lease_token=p_lease for update;
 if not found then return; end if;
 update private.mail_outbox set completed_at=case when p_success then now() else null end,provider_id=case when p_success then p_provider else provider_id end,leased_until=null,lease_token=null,available_at=now()+make_interval(secs=>least(3600,30*power(2,job.attempts)::integer)),last_error=case when p_success then null else '邮件服务暂未确认接收' end where id=p_id;
 update private.contact_requests set status=case when p_success then 'sent' else 'failed' end,sent_at=case when p_success then now() else null end,reason=case when p_success then null else '发送失败，系统会在重试上限内自动重试' end where id=p_id and status in ('queued','failed');
end $$;

-- Explicit grants: no client-callable mutation RPCs, including their helper functions.
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on all functions in schema private to service_role;
revoke all on function public.my_ideas(),public.my_contacts(),public.my_reactions(uuid),public.app_rate(text,integer,integer),public.app_is_admin(uuid),public.app_admin(uuid),public.app_mutate(uuid,text,jsonb),public.app_claim_mail(),public.app_check_mail(uuid,uuid,text,text),public.app_finish_mail(uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.my_ideas(),public.my_contacts(),public.my_reactions(uuid) to authenticated,service_role;
grant execute on function public.app_rate(text,integer,integer),public.app_is_admin(uuid),public.app_admin(uuid),public.app_mutate(uuid,text,jsonb),public.app_claim_mail(),public.app_check_mail(uuid,uuid,text,text),public.app_finish_mail(uuid,uuid,boolean,text) to service_role;
