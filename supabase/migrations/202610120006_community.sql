-- Incremental community upgrade. Existing wishes, identities and contact history remain intact.
alter table private.ideas add column replies_enabled boolean not null default true;
alter table private.ideas add column machine_review jsonb;
alter table private.ideas add column revision integer not null default 1;
create table private.replies (
 id uuid primary key default gen_random_uuid(), seq bigint generated always as identity unique,
 idea_id uuid not null references private.ideas(id), parent_id uuid references private.replies(id),
 owner_id uuid not null references auth.users(id), body text not null check(char_length(btrim(body)) between 2 and 1000),
 status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn','removed')),
 revision integer not null default 1, helpful boolean not null default false, reason text, machine_review jsonb, created_at timestamptz not null default now()
);
create index replies_page on private.replies(idea_id,seq);
create index replies_owner on private.replies(owner_id,seq desc);
create table private.notification_preferences(user_id uuid primary key references auth.users(id), email_notifications boolean not null default false);
create table private.notifications(
 id uuid primary key default gen_random_uuid(), seq bigint generated always as identity unique,
 user_id uuid not null references auth.users(id), reply_id uuid not null references private.replies(id),
 kind text not null check(kind in ('reply','followup')), read_at timestamptz, created_at timestamptz not null default now(), unique(user_id,reply_id)
);
create index notifications_inbox on private.notifications(user_id,seq desc);
create table private.community_reports(
 id uuid primary key default gen_random_uuid(), reply_id uuid not null references private.replies(id), reporter_id uuid not null references auth.users(id),
 reason text not null check(char_length(btrim(reason)) between 5 and 500), status text not null default 'pending' check(status in ('pending','resolved')), created_at timestamptz not null default now()
);
create table private.appeals(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), target text not null check(target in ('idea','reply')), target_id uuid not null,
 reason text not null check(char_length(btrim(reason)) between 5 and 500), status text not null default 'pending' check(status in ('pending','resolved')), resolution text, created_at timestamptz not null default now()
);
create unique index one_pending_appeal on private.appeals(user_id,target,target_id) where status='pending';
create table private.notification_outbox(
 id uuid primary key references private.notifications(id), attempts integer not null default 0, available_at timestamptz not null default now(),
 lease_token uuid, leased_until timestamptz, first_attempt_at timestamptz, completed_at timestamptz, last_error text
);
alter table private.replies enable row level security;
alter table private.notification_preferences enable row level security;
alter table private.notifications enable row level security;
alter table private.community_reports enable row level security;
alter table private.appeals enable row level security;
alter table private.notification_outbox enable row level security;
revoke all on private.replies,private.notification_preferences,private.notifications,private.community_reports,private.appeals,private.notification_outbox from public,anon,authenticated;

create function private.bump_content_revision() returns trigger language plpgsql set search_path='' as $$
begin
 if new.body is distinct from old.body or new.status is distinct from old.status then new.revision:=old.revision+1;else new.revision:=old.revision;end if;return new;
end $$;
create trigger idea_revision before update on private.ideas for each row execute function private.bump_content_revision();
create trigger reply_revision before update on private.replies for each row execute function private.bump_content_revision();
revoke all on function private.bump_content_revision() from public,anon,authenticated,service_role;

-- Retire every legacy transfer path, including an already configured old worker.
update private.contact_requests set status='rejected',reason='邮箱转交渠道已停用，历史记录仅本人可见' where status in ('pending','queued','failed');
update private.mail_outbox set completed_at=coalesce(completed_at,now()),last_error='retired-contact-channel',lease_token=null,leased_until=null;
create or replace function public.app_claim_mail() returns jsonb language sql security definer set search_path='' as $$select null::jsonb$$;
create or replace function public.app_check_mail(p_id uuid,p_lease uuid,p_to text,p_reply text) returns boolean language sql security definer set search_path='' as $$select false$$;
-- Keep the historical storage; never expose its old enabled flag as a new consent.
alter function private.idea_dto(private.ideas,boolean) rename to idea_dto_before_community;
create function private.idea_dto(i private.ideas, own boolean default false) returns jsonb language sql stable security definer set search_path='' as $$
 select private.idea_dto_before_community(i,own) || jsonb_build_object('acceptsContact',false) || case when own then jsonb_build_object('revision',i.revision) else '{}'::jsonb end
$$;
create or replace view public.public_ideas with (security_barrier=true) as
select i.id, jsonb_build_object(
 'id',i.id,'type',i.type,'title',i.title,'body',i.body,'nickname',i.nickname,'tags',i.tags,
 'location',(select jsonb_build_object('id',l.id,'name',l.name,'country',l.country,'countryName',l.country_name,'lat',l.latitude,'lng',l.longitude,'level',l.level) from private.locations l where l.id=i.location_id),
 'intent',i.intent,'progress',i.progress,'publishedAt',i.published_at,'example',false,
 'supports',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='support'),
 'sameNeeds',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='same_need'),
 'dislikes',(select count(*) from private.reactions r where r.idea_id=i.id and r.kind='dislike'),
 'acceptsContact',false
 ) as data from private.ideas i where i.status='approved';



create function private.reply_visible(r private.replies) returns boolean language sql stable security definer set search_path='' as $$
 select r.status='approved' and exists(select 1 from private.ideas i where i.id=r.idea_id and i.status='approved')
 and (r.parent_id is null or exists(select 1 from private.replies p where p.id=r.parent_id and p.status='approved'))
$$;
create function private.reply_dto(r private.replies,p_actor uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('revision',r.revision,'id',r.id,'ideaId',r.idea_id,'parentId',r.parent_id,'body',r.body,'nickname','一位点灯的人',
 'isAuthor',r.owner_id=(select owner_id from private.ideas where id=r.idea_id),'isMine',coalesce(r.owner_id=p_actor,false),'helpful',r.helpful,
 'status',r.status,'createdAt',r.created_at,'example',false) || case when r.owner_id=p_actor then jsonb_build_object('reason',r.reason) else '{}'::jsonb end
$$;
create function private.appeal_dto(a private.appeals) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',a.id,'target',a.target,'targetId',a.target_id,'reason',a.reason,'status',a.status,'resolution',a.resolution,'createdAt',a.created_at)
$$;
create function private.notify_reply(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare r private.replies; recipient uuid; nid uuid;
begin
 select * into r from private.replies where id=p_id;
 if not private.reply_visible(r) then return; end if;
 for recipient in select owner_id from private.ideas where id=r.idea_id union select owner_id from private.replies where id=r.parent_id loop
  if recipient=r.owner_id then continue; end if;
  nid:=null;
  insert into private.notifications(user_id,reply_id,kind) values(recipient,r.id,case when exists(select 1 from private.replies where id=r.parent_id and owner_id=recipient) then 'followup' else 'reply' end)
   on conflict(user_id,reply_id) do nothing returning id into nid;
  if nid is not null and exists(select 1 from private.notification_preferences where user_id=recipient and email_notifications) then
   insert into private.notification_outbox(id) values(nid) on conflict do nothing;
  end if;
 end loop;
end $$;

create function private.review_context(p_target text,p_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select case when p_target='idea' then(select jsonb_build_object('revision',revision,'body',body,'ideaId',id,'status',status) from private.ideas where id=p_id)
 else(select jsonb_build_object('revision',r.revision,'body',r.body,'ideaId',r.idea_id,'ideaBody',i.body,'parentBody',(select body from private.replies where id=r.parent_id),'status',r.status) from private.replies r join private.ideas i on i.id=r.idea_id where r.id=p_id) end
$$;
revoke all on function private.review_context(text,uuid) from public,anon,authenticated,service_role;

-- Every caller supplies an actor obtained from verified server-side Auth. No browser grant exists.
create function public.app_community_read(p_actor uuid,p_action text,p_data jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
#variable_conflict use_column
declare i private.ideas; r private.replies; a private.appeals; tid uuid; items jsonb; next_cursor text; cursor_n bigint:=0; total bigint;
begin
 if p_data->>'cursor' is not null then
  if p_data->>'cursor' !~ '^[0-9]{1,18}$' then raise exception '分页标识无效'; end if;
  cursor_n:=(p_data->>'cursor')::bigint;
 end if;
 if p_action='submission' then
  select target_id into tid from private.submissions where user_id=p_actor and action=p_data->>'action' and key=p_data->>'idempotencyKey';
  if not found then return null; end if;
  if p_data->>'action'='publish' then select * into i from private.ideas where id=tid;return private.idea_dto(i,true); end if;
  if p_data->>'action'='reply' then select * into r from private.replies where id=tid;return private.reply_dto(r,p_actor); end if;
  if p_data->>'action'='appeal' then select * into a from private.appeals where id=tid;return private.appeal_dto(a); end if;
  return '{}'::jsonb;
 elsif p_action='preflight' then
  if p_data->>'action'='edit' then
   if not exists(select 1 from private.ideas where id=(p_data->>'id')::uuid and owner_id=p_actor) then raise exception '只能管理自己的灯'; end if;
  else
   select * into i from private.ideas where id=(p_data->>'ideaId')::uuid;
   if not found or i.status<>'approved' then raise exception '内容不存在或已停止公开'; end if;
   if not i.replies_enabled then raise exception '作者已关闭回应'; end if;
   if nullif(p_data->>'parentId','') is not null and not exists(select 1 from private.replies where id=(p_data->>'parentId')::uuid and idea_id=i.id and status='approved' and parent_id is null) then raise exception '被回应内容不可用，请回应主留言'; end if;
  end if;
  return '{}'::jsonb;
 elsif p_action='replies' then
  select * into i from private.ideas where id=(p_data->>'ideaId')::uuid;
  if not found or i.status<>'approved' then raise exception '内容不存在或已停止公开'; end if;
  if p_data->>'focusId' is not null then
   select * into r from private.replies where id=(p_data->>'focusId')::uuid and idea_id=i.id;
   if not found or not private.reply_visible(r) then items:='[]'::jsonb;
   else select jsonb_agg(private.reply_dto(x,p_actor) order by x.seq) into items from private.replies x where x.id=r.id or x.id=r.parent_id;end if;
   return jsonb_build_object('items',items,'nextCursor',null,'repliesEnabled',i.replies_enabled,'canManage',coalesce(i.owner_id=p_actor,false));
  end if;
  with page as (select r.* from private.replies r where r.idea_id=i.id and r.seq>cursor_n and (private.reply_visible(r) ) order by r.seq limit 21), shown as (select * from page order by seq limit 20)
  select coalesce((select jsonb_agg(private.reply_dto(shown,p_actor) order by seq) from shown),'[]'::jsonb),case when (select count(*) from page)>20 then (select max(seq)::text from shown) else null end into items,next_cursor;
  return jsonb_build_object('items',items,'nextCursor',next_cursor,'repliesEnabled',i.replies_enabled,'canManage',coalesce(i.owner_id=p_actor,false));
 elsif p_action='myReplies' then
  return coalesce((select jsonb_agg(private.reply_dto(r,p_actor) order by r.seq desc) from (select * from private.replies where owner_id=p_actor order by seq desc offset cursor_n limit 100) r),'[]'::jsonb);
 elsif p_action='notificationPreferences' then
  return jsonb_build_object('emailNotifications',coalesce((select email_notifications from private.notification_preferences where user_id=p_actor),false),'emailVerified',exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null));
 elsif p_action='myAppeals' then
  return coalesce((select jsonb_agg(private.appeal_dto(a) order by a.created_at desc) from (select * from private.appeals where user_id=p_actor order by created_at desc,id desc offset cursor_n limit 100) a),'[]'::jsonb);
 elsif p_action='notifications' then
  with page as (select n.* from private.notifications n where n.user_id=p_actor and (cursor_n=0 or n.seq<cursor_n) order by n.seq desc limit 21), shown as(select * from page order by seq desc limit 20)
  select coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'ideaId',case when private.reply_visible(r) then r.idea_id else null end,'replyId',case when private.reply_visible(r) then r.id else null end,'kind',n.kind,'read',n.read_at is not null,'available',private.reply_visible(r),'createdAt',n.created_at) order by n.seq desc) from shown n join private.replies r on r.id=n.reply_id),'[]'::jsonb),case when(select count(*) from page)>20 then(select min(seq)::text from shown) else null end into items,next_cursor;
  select count(*) into total from private.notifications where user_id=p_actor and read_at is null;
  return jsonb_build_object('items',items,'nextCursor',next_cursor,'unreadCount',total);
 elsif p_action='adminReview' then
  if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
  return jsonb_build_object('nextCursor',case when greatest((select count(*) from private.ideas),(select count(*) from private.replies),(select count(*) from private.reports)+(select count(*) from private.community_reports),(select count(*) from private.appeals),(select count(*) from private.moderation_actions))>cursor_n+100 then (cursor_n+100)::text else null end,
   'ideas',coalesce((select jsonb_agg(private.idea_dto(i,true)||jsonb_build_object('machineReview',i.machine_review)) from(select * from private.ideas order by (status='pending') desc,created_at desc,id desc offset cursor_n limit 100)i),'[]'::jsonb),
   'replies',coalesce((select jsonb_agg(private.reply_dto(r,p_actor)||jsonb_build_object('reason',r.reason,'machineReview',r.machine_review,'context',private.review_context('reply',r.id))) from(select * from private.replies order by (status='pending') desc,seq desc offset cursor_n limit 100)r),'[]'::jsonb),
   'reports',coalesce((select jsonb_agg(to_jsonb(x)||jsonb_build_object('context',private.review_context(x.target,x."targetId"))) from(select id,'reply' as target,reply_id as "targetId",reason,status,created_at as "createdAt" from private.community_reports union all select id,'idea',idea_id,reason,status,created_at from private.reports order by "createdAt" desc,id desc offset cursor_n limit 100)x),'[]'::jsonb),
   'appeals',coalesce((select jsonb_agg(private.appeal_dto(a)||jsonb_build_object('context',private.review_context(a.target,a.target_id))) from(select * from private.appeals order by(status='pending') desc,created_at desc,id desc offset cursor_n limit 100)a),'[]'::jsonb),
   'audits',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'target',a.target,'targetId',a.target_id,'decision',a.decision,'reason',a.reason,'createdAt',a.created_at)) from(select * from private.moderation_actions order by created_at desc,id desc offset cursor_n limit 100)a),'[]'::jsonb));
 end if;
 raise exception '未知操作';
end $$;

alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_community;
revoke all on function private.mutate_before_community(uuid,text,jsonb) from public,anon,authenticated,service_role;
create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare i private.ideas; r private.replies; parent private.replies; a private.appeals; result jsonb; tid uuid; k text; target text; decision text; reason text; was_existing boolean:=false; enabled boolean;
begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor) then raise exception '需要有效身份'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 if p_action='contact' or p_action='contactPreference' and p_data->>'enabled' is distinct from 'false' or p_action='moderate' and p_data->>'target'='contact' then raise exception '邮箱转交渠道已停用，请使用站内回应'; end if;
 if p_action in ('review','moderate') and p_data->>'target' in ('idea','reply') then
  if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
  if p_data->>'target'='idea' then
   select * into i from private.ideas where id=(p_data->>'id')::uuid for update;
   if not found then raise exception '内容不存在或已停止公开';end if;
   if jsonb_typeof(p_data->'expectedRevision') is distinct from 'number' or (p_data->>'expectedRevision')::integer is distinct from i.revision then raise exception '内容已更新，请重新加载审核队列';end if;
  else
   select * into r from private.replies where id=(p_data->>'id')::uuid for update;
   if not found then raise exception '回应不存在或已停止公开';end if;
   if jsonb_typeof(p_data->'expectedRevision') is distinct from 'number' or (p_data->>'expectedRevision')::integer is distinct from r.revision then raise exception '内容已更新，请重新加载审核队列';end if;
  end if;
 end if;
 if p_action in ('publish','edit') then
  if p_action='publish' then select exists(select 1 from private.submissions where user_id=p_actor and action='publish' and key=p_data->>'idempotencyKey') into was_existing; end if;
  p_data:=jsonb_set(p_data,'{input,acceptsContact}','false'::jsonb);
  if not was_existing and p_data->'input' ? 'emailNotifications' then
   if jsonb_typeof(p_data->'input'->'emailNotifications') is distinct from 'boolean' then raise exception '通知偏好格式不正确'; end if;
   enabled:=(p_data->'input'->>'emailNotifications')::boolean;
   if enabled and not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and email is not null) then raise exception '开启邮件通知需要先验证邮箱'; end if;
   insert into private.notification_preferences values(p_actor,enabled) on conflict(user_id) do update set email_notifications=excluded.email_notifications;
  end if;
  result:=private.mutate_before_community(p_actor,p_action,p_data);
  if not was_existing then
   update private.ideas set machine_review=p_data->'machineReview',status=case when p_data->'machineReview'->>'mode'='enforce' and p_data->'machineReview'->>'engine'='openai' and p_data->'machineReview'->>'decision'='approve' then 'approved' else 'pending' end,
    published_at=case when p_data->'machineReview'->>'mode'='enforce' and p_data->'machineReview'->>'engine'='openai' and p_data->'machineReview'->>'decision'='approve' then coalesce(published_at,now()) else published_at end where id=(result->>'id')::uuid returning * into i;
   result:=private.idea_dto(i,true);
  end if;
  return result;
 end if;
 if p_action='notificationPreferencesSet' then
  if jsonb_typeof(p_data->'enabled') is distinct from 'boolean' then raise exception '通知偏好格式不正确'; end if;
  enabled:=(p_data->>'enabled')::boolean;
  if enabled and not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and email is not null) then raise exception '开启邮件通知需要先验证邮箱'; end if;
  insert into private.notification_preferences values(p_actor,enabled) on conflict(user_id) do update set email_notifications=excluded.email_notifications;
  return public.app_community_read(p_actor,'notificationPreferences','{}');
 elsif p_action='readNotifications' then
  if p_data->'ids' is not null and jsonb_typeof(p_data->'ids')<>'array' then raise exception '通知编号格式不正确'; end if;
  update private.notifications set read_at=coalesce(read_at,now()) where user_id=p_actor and (not(p_data ? 'ids') or id::text in(select jsonb_array_elements_text(p_data->'ids')));
  return '{}'::jsonb;
 end if;
 if p_action in ('reply','reportReply','appeal') then
  k:=p_data->>'idempotencyKey'; if k is null or k !~ '^[a-zA-Z0-9_-]{8,100}$' then raise exception '提交标识无效'; end if;
  select target_id into tid from private.submissions where user_id=p_actor and action=p_action and key=k;
  if found then
   if p_action='reply' then select * into r from private.replies where id=tid; return private.reply_dto(r,p_actor); end if;
   if p_action='appeal' then select * into a from private.appeals where id=tid; return private.appeal_dto(a); end if;
   return '{}'::jsonb;
  end if;
 end if;
 if p_action in ('reply','replySettings') then
  select * into i from private.ideas where id=(p_data->>'ideaId')::uuid for update;
  if not found then raise exception '内容不存在或已停止公开'; end if;
  if p_action='replySettings' then
   if i.owner_id<>p_actor then raise exception '只能管理自己的灯'; end if;
   if jsonb_typeof(p_data->'enabled') is distinct from 'boolean' then raise exception '回应设置格式不正确'; end if;
   update private.ideas set replies_enabled=(p_data->>'enabled')::boolean where id=i.id; return '{}'::jsonb;
  end if;
  if i.status<>'approved' then raise exception '内容不存在或已停止公开'; end if;
  if not i.replies_enabled then raise exception '作者已关闭回应'; end if;
  if nullif(p_data->>'parentId','') is not null then
   select * into parent from private.replies where id=(p_data->>'parentId')::uuid;
   if not found or parent.idea_id<>i.id or not private.reply_visible(parent) or parent.parent_id is not null then raise exception '被回应内容不可用，请回应主留言'; end if;
  end if;
  insert into private.replies(idea_id,parent_id,owner_id,body,machine_review,status) values(i.id,parent.id,p_actor,btrim(p_data->>'body'),p_data->'machineReview',case when p_data->'machineReview'->>'mode'='enforce' and p_data->'machineReview'->>'engine'='openai' and p_data->'machineReview'->>'decision'='approve' then 'approved' else 'pending' end) returning * into r;
  insert into private.submissions values(p_actor,p_action,k,r.id);
  perform private.notify_reply(r.id); return private.reply_dto(r,p_actor);
 elsif p_action in ('withdrawReply','helpfulReply','reportReply') then
  select * into r from private.replies where id=(p_data->>'id')::uuid for update;
  if not found then raise exception '回应不存在或已停止公开'; end if;
  if p_action='withdrawReply' then
   if r.owner_id<>p_actor then raise exception '只能撤回自己的回应'; end if;
   update private.replies set status='withdrawn',helpful=false where id=r.id; return '{}'::jsonb;
  end if;
  if not private.reply_visible(r) then raise exception '回应不存在或已停止公开'; end if;
  if p_action='helpfulReply' then
   if not exists(select 1 from private.ideas where id=r.idea_id and owner_id=p_actor) or r.owner_id=p_actor then raise exception '仅愿望作者可以标记他人的回应'; end if;
   if jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception '回应设置格式不正确'; end if;
   update private.replies set helpful=(p_data->>'active')::boolean where id=r.id;
  else
   insert into private.community_reports(reply_id,reporter_id,reason) values(r.id,p_actor,btrim(p_data->>'reason')) returning id into tid;
   insert into private.submissions values(p_actor,p_action,k,tid);
  end if;
  return '{}'::jsonb;
 elsif p_action='appeal' then
  target:=p_data->>'target';tid:=(p_data->>'id')::uuid;
  if target='idea' then
   if not exists(select 1 from private.ideas where id=tid and owner_id=p_actor and status in ('rejected','removed')) then raise exception '只能申诉自己的未通过或已下架内容'; end if;
  elsif target='reply' then
   if not exists(select 1 from private.replies where id=tid and owner_id=p_actor and status in ('rejected','removed')) then raise exception '只能申诉自己的未通过或已下架内容'; end if;
  else raise exception '申诉类型无效'; end if;
  select * into a from private.appeals where user_id=p_actor and appeals.target=p_data->>'target' and target_id=tid and status='pending';
  if not found then insert into private.appeals(user_id,target,target_id,reason) values(p_actor,target,tid,btrim(p_data->>'reason')) returning * into a; end if;
  insert into private.submissions values(p_actor,p_action,k,a.id);return private.appeal_dto(a);
 elsif p_action='review' then
  if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
  target:=p_data->>'target';decision:=p_data->>'decision';tid:=(p_data->>'id')::uuid;reason:=btrim(coalesce(p_data->>'reason',''));
  if jsonb_typeof(p_data->'reason') is distinct from 'string' or char_length(reason) not between 2 and 500 then raise exception '审核原因请填写 2–500 个字符'; end if;
  if target='idea' then return private.mutate_before_community(p_actor,'moderate',p_data); end if;
  if target='reply' then
   select * into r from private.replies where id=tid for update;
   if not found or r.status='withdrawn' then raise exception '回应不存在或已撤回'; end if;
   if decision not in ('approve','reject','remove') then raise exception '审核操作无效'; end if;
   if decision='approve' and (not exists(select 1 from private.ideas where id=r.idea_id and status='approved') or r.parent_id is not null and not exists(select 1 from private.replies where id=r.parent_id and status='approved')) then raise exception '父内容已停止公开'; end if;
   update private.replies set status=case decision when 'approve' then 'approved' when 'reject' then 'rejected' else 'removed' end,reason=nullif(reason,''),helpful=case when decision='approve' then helpful else false end where id=tid;
   if decision='approve' then perform private.notify_reply(tid); end if;
  elsif target='report' and decision='resolve' then
   update private.community_reports set status='resolved' where id=tid;
   if not found then return private.mutate_before_community(p_actor,'moderate',p_data); end if;
  elsif target='appeal' and decision='resolve' then
   update private.appeals set status='resolved',resolution=reason where id=tid;
   if not found then raise exception '申诉不存在'; end if;
  else raise exception '审核操作无效'; end if;
  insert into private.moderation_actions(admin_id,target,target_id,decision,reason) values(p_actor,target,tid,decision,reason);
  return '{}'::jsonb;
 end if;
 return private.mutate_before_community(p_actor,p_action,p_data);
end $$;

-- New notification jobs contain no reply text or other user's address.
create function public.app_claim_notification_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare job private.notification_outbox; n private.notifications; r private.replies; recipient text; lease uuid;
begin
 for job in select * from private.notification_outbox where completed_at is null and attempts<5 and available_at<=now() and (leased_until is null or leased_until<now()) order by available_at for update skip locked limit 20 loop
  select * into n from private.notifications where id=job.id;
  select * into r from private.replies where id=n.reply_id;
  select email into recipient from auth.users where id=n.user_id and email_confirmed_at is not null;
  if not private.reply_visible(r) or n.read_at is not null or recipient is null or not exists(select 1 from private.notification_preferences where user_id=n.user_id and email_notifications) or job.first_attempt_at<now()-interval '23 hours' then
   update private.notification_outbox set completed_at=now(),last_error='cancelled' where id=job.id;continue;
  end if;
  lease:=gen_random_uuid();
  update private.notification_outbox set lease_token=lease,leased_until=now()+interval '2 minutes',attempts=attempts+1,first_attempt_at=coalesce(first_attempt_at,now()) where id=job.id;
  return jsonb_build_object('id',job.id,'lease',lease,'to',recipient,'ideaId',r.idea_id);
 end loop;
 return null;
end $$;
create function public.app_check_notification_mail(p_id uuid,p_lease uuid,p_to text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.notification_outbox o join private.notifications n on n.id=o.id join private.replies r on r.id=n.reply_id join private.notification_preferences p on p.user_id=n.user_id join auth.users u on u.id=n.user_id where o.id=p_id and o.lease_token=p_lease and o.completed_at is null and o.leased_until>now() and n.read_at is null and private.reply_visible(r) and p.email_notifications and u.email_confirmed_at is not null and u.email=p_to)
$$;
create function public.app_finish_notification_mail(p_id uuid,p_lease uuid,p_success boolean) returns void language sql security definer set search_path='' as $$
 update private.notification_outbox set completed_at=case when p_success or attempts>=5 then now() else null end,last_error=case when p_success then null else 'provider-failed' end,available_at=now()+interval '1 minute'*power(2,attempts),leased_until=null,lease_token=null where id=p_id and lease_token=p_lease and completed_at is null
$$;
revoke all on function private.idea_dto(private.ideas,boolean),private.idea_dto_before_community(private.ideas,boolean),private.reply_visible(private.replies),private.reply_dto(private.replies,uuid),private.appeal_dto(private.appeals),private.notify_reply(uuid) from public,anon,authenticated,service_role;
revoke all on function public.app_community_read(uuid,text,jsonb),public.app_mutate(uuid,text,jsonb),public.app_claim_notification_mail(),public.app_check_notification_mail(uuid,uuid,text),public.app_finish_notification_mail(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.app_community_read(uuid,text,jsonb),public.app_mutate(uuid,text,jsonb),public.app_claim_notification_mail(),public.app_check_notification_mail(uuid,uuid,text),public.app_finish_notification_mail(uuid,uuid,boolean) to service_role;

-- Legacy admin clients may still read wish/report queues, but contact history is sender-only.
create or replace function public.app_admin(p_actor uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
 return jsonb_build_object('ideas',coalesce((select jsonb_agg(private.idea_dto(i,true)) from private.ideas i),'[]'::jsonb),'contacts','[]'::jsonb,
 'reports',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'ideaId',r.idea_id,'ideaTitle',i.title,'reason',r.reason,'status',r.status,'createdAt',r.created_at)) from private.reports r join private.ideas i on i.id=r.idea_id),'[]'::jsonb));
end $$;
