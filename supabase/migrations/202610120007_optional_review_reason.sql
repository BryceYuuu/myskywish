-- Preserve applied 006 and every existing record. Only manual-review reason handling changes.
-- Machine routing, reply visibility, notifications and account preferences retain 006 behavior.
alter function public.app_mutate(uuid,text,jsonb) set schema private;
alter function private.app_mutate(uuid,text,jsonb) rename to mutate_before_optional_reason;
revoke all on function private.mutate_before_optional_reason(uuid,text,jsonb) from public,anon,authenticated,service_role;

create function public.app_mutate(p_actor uuid,p_action text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare i private.ideas; r private.replies; tid uuid; target text; decision text; reason text;
begin
 if p_action not in ('review','moderate') then return private.mutate_before_optional_reason(p_actor,p_action,p_data); end if;
 if not public.app_is_admin(p_actor) then raise exception '需要管理员身份'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
 target:=p_data->>'target';decision:=p_data->>'decision';tid:=(p_data->>'id')::uuid;
 if target='contact' then raise exception '邮箱转交渠道已停用，请使用站内回应'; end if;
 if p_data->'reason' is not null and jsonb_typeof(p_data->'reason') not in ('string','null') then raise exception '审核原因格式不正确'; end if;
 reason:=btrim(coalesce(p_data->>'reason',''));
 if char_length(reason)>500 then raise exception '审核原因请填写 0–500 个字符'; end if;
 if target='idea' then
  select * into i from private.ideas where id=tid for update;
  if not found then raise exception '内容不存在或已停止公开'; end if;
  if jsonb_typeof(p_data->'expectedRevision') is distinct from 'number' or (p_data->>'expectedRevision')::integer is distinct from i.revision then raise exception '内容已更新，请重新加载审核队列'; end if;
  if i.status='withdrawn' then raise exception '内容不存在或已撤回'; end if;
  if decision is null or decision not in ('approve','reject','remove') then raise exception '审核操作无效'; end if;
  update private.ideas set status=case decision when 'approve' then 'approved' when 'reject' then 'rejected' else 'removed' end,
   published_at=case when decision='approve' then coalesce(published_at,now()) else published_at end,rejection_reason=nullif(reason,'') where id=tid;
  if decision<>'approve' then update private.contact_requests set status='rejected',reason='内容已停止公开，申请已取消' where idea_id=tid and status in ('pending','queued','failed'); end if;
 elsif target='reply' then
  select * into r from private.replies where id=tid for update;
  if not found then raise exception '回应不存在或已停止公开'; end if;
  if jsonb_typeof(p_data->'expectedRevision') is distinct from 'number' or (p_data->>'expectedRevision')::integer is distinct from r.revision then raise exception '内容已更新，请重新加载审核队列'; end if;
  if r.status='withdrawn' then raise exception '回应不存在或已撤回'; end if;
  if decision is null or decision not in ('approve','reject','remove') then raise exception '审核操作无效'; end if;
  if decision='approve' and (not exists(select 1 from private.ideas where id=r.idea_id and status='approved') or r.parent_id is not null and not exists(select 1 from private.replies where id=r.parent_id and status='approved')) then raise exception '父内容已停止公开'; end if;
  update private.replies set status=case decision when 'approve' then 'approved' when 'reject' then 'rejected' else 'removed' end,
   reason=nullif(reason,''),helpful=case when decision='approve' then helpful else false end where id=tid;
  if decision='approve' then perform private.notify_reply(tid); end if;
 elsif target='report' and decision='resolve' then
  update private.community_reports set status='resolved' where id=tid;
  if not found then update private.reports set status='resolved' where id=tid; if not found then raise exception '举报不存在'; end if; end if;
 elsif target='appeal' and decision='resolve' then
  update private.appeals set status='resolved',resolution=nullif(reason,'') where id=tid;
  if not found then raise exception '申诉不存在'; end if;
 else raise exception '审核操作无效'; end if;
 -- Empty reason is stored as empty audit data, never replaced with an invented accusation.
 insert into private.moderation_actions(admin_id,target,target_id,decision,reason) values(p_actor,target,tid,decision,reason);
 return '{}'::jsonb;
end $$;
revoke all on function public.app_mutate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.app_mutate(uuid,text,jsonb) to service_role;
