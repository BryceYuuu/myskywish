import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const alice='a1000000-0000-4000-8000-000000000001',bob='b1000000-0000-4000-8000-000000000001',carol='c1000000-0000-4000-8000-000000000001',admin='d1000000-0000-4000-8000-000000000001';
const input={type:'idea',body:'社区测试的公开愿望，欢迎分享具体建议。',tags:['生活'],intent:'希望得到建议',acceptsContact:false,consent:true};
const shadow={engine:'openai',mode:'shadow',decision:'approve',reason:'低风险仅供人工参考',categories:[],checkedAt:new Date().toISOString()};
const automatic={...shadow,mode:'enforce'};
let idea:string,reply:string,legacyContact:string,legacyIdea:string;let upgraded=false;let beforeOptionalReasonId:string;
async function value(sql:string,args:any[]=[]){return(await db.query<{value:any}>(sql,args)).rows[0]?.value;}
const mutate=async(actor:string,action:string,data:any={})=>{if(upgraded&&['review','moderate'].includes(action)&&['idea','reply'].includes(data.target)&&data.expectedRevision===undefined){const revision=await value(`select revision value from private.${data.target==='idea'?'ideas':'replies'} where id=$1`,[data.id]);data={...data,expectedRevision:revision};}return value('select public.app_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);};
const read=(actor:string|null,action:string,data:any={})=>value('select public.app_community_read($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
const review=(target:string,id:string,decision='approve',reason='人工审核确认')=>mutate(admin,'review',{target,id,decision,reason});
async function role(name:string,fn:()=>Promise<void>){await db.exec(`set role ${name}`);try{await fn();}finally{await db.exec('reset role');}}
before(async()=>{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 for(const [id,email] of [[alice,'alice@example.invalid'],[bob,'bob@example.invalid'],[carol,null],[admin,'admin@example.invalid']])await db.query('insert into auth.users values($1,$2::text,case when $2::text is null then null else now() end)',[id,email]);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()){
  if(file.includes('006_')){
   await db.query('insert into private.admins values($1)',[admin]);
   const v=await mutate(alice,'publish',{input:{...input,acceptsContact:true},idempotencyKey:'legacy-contact-wish'});legacyIdea=v.id;await mutate(admin,'moderate',{target:'idea',id:v.id,decision:'approve'});
   const c=await mutate(bob,'contact',{id:v.id,message:'这是升级前保存的历史联系说明。',consent:true,idempotencyKey:'legacy-contact-request'});legacyContact=c.id;
   await mutate(admin,'moderate',{target:'contact',id:c.id,decision:'approve'});
  }
  if(file.includes('007_')){
   const before=await mutate(alice,'publish',{input:{...input,body:'这条愿望在006已应用时创建，007不能重置它。'},idempotencyKey:'before-optional-reason'});beforeOptionalReasonId=before.id;
   await assert.rejects(mutate(admin,'review',{target:'idea',id:before.id,decision:'approve',reason:''}),/审核原因请填写 2–500/);
  }
  await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));if(file.includes('006_'))upgraded=true;
 }
});
after(()=>db.close());
test('upgrade retains history but retires all old contact delivery and consent; public DTOs contain no email',async()=>{
 assert.equal(await value('select public.app_claim_mail() value'),null);
 assert.equal(await value("select public.app_check_mail($1,gen_random_uuid(),'x','y') value",[legacyContact]),false);
 assert.equal(await value('select completed_at is not null value from private.mail_outbox where id=$1',[legacyContact]),true);
 assert.equal(await value('select status value from private.contact_requests where id=$1',[legacyContact]),'rejected');
 for(const action of ['contact','contactPreference'])await assert.rejects(mutate(alice,action,{id:legacyIdea,enabled:true}),/渠道已停用/);
 await assert.rejects(mutate(admin,'moderate',{target:'contact',id:legacyContact,decision:'approve'}),/渠道已停用/);
 assert.equal((await read(alice,'notificationPreferences')).emailNotifications,false);
 const dto=await value('select data value from public.public_ideas where id=$1',[legacyIdea]);assert.equal(dto.acceptsContact,false);assert.doesNotMatch(JSON.stringify(dto),/example.invalid|owner_id/);
 assert.deepEqual((await value('select public.app_admin($1) value',[admin])).contacts,[]);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[bob]);assert.equal((await db.query('select * from public.my_contacts()')).rows.length,1);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[alice]);assert.equal((await db.query('select * from public.my_contacts()')).rows.length,0);
});
test('anon and ordinary Auth cannot call actor-accepting RPCs or read private community data even with accidental table grants',async()=>{
 for(const name of ['anon','authenticated'])await role(name,async()=>{
  for(const table of ['replies','notifications','notification_preferences','community_reports','appeals','notification_outbox'])await assert.rejects(db.exec(`select * from private.${table}`),/permission denied/);
  await assert.rejects(read(admin,'adminReview'),/permission denied/);await assert.rejects(mutate(admin,'review',{}),/permission denied/);
  await assert.rejects(db.exec('select public.app_claim_notification_mail()'),/permission denied/);
  await assert.rejects(db.query("select private.review_context('idea',$1)",[legacyIdea]),/permission denied/);await assert.rejects(db.query("select private.mutate_before_optional_reason($1,'review','{}')",[admin]),/permission denied/);
 });
 await db.exec('grant usage on schema private to authenticated;grant select on private.replies,private.notifications to authenticated');
 await role('authenticated',async()=>{assert.equal((await db.query('select * from private.replies')).rows.length,0);assert.equal((await db.query('select * from private.notifications')).rows.length,0);});
 await db.exec('revoke usage on schema private from authenticated;revoke select on private.replies,private.notifications from authenticated');
});
test('machine shadow never approves; low-risk enforce can approve only trusted server result; repeated publish does not re-review current content',async()=>{
 const a=await mutate(alice,'publish',{input,idempotencyKey:'new-community-wish',machineReview:shadow});idea=a.id;assert.equal(a.status,'pending');
 const again=await mutate(alice,'publish',{input:{...input,body:'试图通过重放修改已有内容。'},idempotencyKey:'new-community-wish',machineReview:automatic});assert.equal(again.id,a.id);assert.equal(again.status,'pending');assert.equal(again.body,input.body);
 await review('idea',idea);
 await mutate(alice,'edit',{id:idea,input:{...input,body:'新版本正文必须重新审核，不能沿用旧版本结论。'},machineReview:{...automatic,engine:'unavailable',decision:'review'}});
 assert.equal(await value('select status value from private.ideas where id=$1',[idea]),'pending');
 await review('idea',idea);
 const fast=await mutate(bob,'publish',{input,idempotencyKey:'enforce-community-wish',machineReview:automatic});assert.equal(fast.status,'approved');
});
test('pending replies are private even to their author on public endpoint; approval notifies author once, never self',async()=>{
 const r=await mutate(bob,'reply',{ideaId:idea,body:'可以先试一个周末，再根据反馈逐步调整。',parentId:null,idempotencyKey:'community-reply-one',machineReview:shadow});reply=r.id;
 assert.equal(r.status,'pending');assert.equal(r.isMine,true);assert.deepEqual((await read(bob,'replies',{ideaId:idea})).items,[]);assert.equal((await read(bob,'myReplies'))[0].id,r.id);assert.deepEqual(await read(alice,'myReplies'),[]);
 assert.equal((await read(alice,'notifications')).unreadCount,0);
 assert.equal((await mutate(bob,'reply',{ideaId:idea,body:'重复不生成新条目',idempotencyKey:'community-reply-one'})).id,r.id);
 await review('reply',r.id);await review('reply',r.id);assert.equal((await read(alice,'notifications')).unreadCount,1);assert.equal((await read(bob,'notifications')).unreadCount,0);
 const publicReply=(await read(null,'replies',{ideaId:idea})).items[0];assert.equal(publicReply.isMine,false);assert.equal(publicReply.example,false);assert.doesNotMatch(JSON.stringify(publicReply),/example.invalid|owner|machineReview/);
 const self=await mutate(alice,'reply',{ideaId:idea,body:'我会先尝试一下，谢谢大家。',idempotencyKey:'community-self-reply',machineReview:automatic});assert.equal(self.isAuthor,true);assert.equal((await read(alice,'notifications')).unreadCount,1);
});
test('author followup notifies the replied-to person, one level only; anonymous Auth can reply without email',async()=>{
 const follow=await mutate(alice,'reply',{ideaId:idea,parentId:reply,body:'感谢这个建议，我已经开始第一步。',idempotencyKey:'community-followup',machineReview:automatic});assert.equal(follow.parentId,reply);assert.equal((await read(bob,'notifications')).unreadCount,1);
 await assert.rejects(mutate(carol,'reply',{ideaId:idea,parentId:follow.id,body:'不能无限嵌套',idempotencyKey:'too-deep-reply'}),/回应主留言/);
 const anon=await mutate(carol,'reply',{ideaId:idea,body:'不用邮箱也能留下站内建议。',idempotencyKey:'anonymous-reply'});assert.equal(anon.status,'pending');
 await assert.rejects(mutate(carol,'notificationPreferencesSet',{enabled:true}),/验证邮箱/);
});
test('closed replies block new submissions; helpful is author-only, withdrawal is reply-owner-only and parent removal hides descendants/notification links',async()=>{
 await assert.rejects(mutate(bob,'replySettings',{ideaId:idea,enabled:false}),/自己的灯/);
 await mutate(alice,'replySettings',{ideaId:idea,enabled:false});await assert.rejects(mutate(bob,'reply',{ideaId:idea,body:'已关闭后的新回应',idempotencyKey:'reply-closed-new'}),/关闭回应/);await mutate(alice,'replySettings',{ideaId:idea,enabled:true});
 await assert.rejects(mutate(bob,'helpfulReply',{id:reply,active:true}),/仅愿望作者/);await mutate(alice,'helpfulReply',{id:reply,active:true});assert.equal((await read(null,'replies',{ideaId:idea})).items.find((r:any)=>r.id===reply).helpful,true);
 await assert.rejects(mutate(alice,'withdrawReply',{id:reply}),/自己的回应/);
 await review('reply',reply,'remove','包含尚待确认的信息，请重新说明');
 assert.ok(!(await read(null,'replies',{ideaId:idea})).items.some((r:any)=>r.id===reply||r.parentId===reply));
 const n=(await read(alice,'notifications')).items[0];assert.equal(n.available,false);assert.equal(n.ideaId,null);assert.equal(n.replyId,null);assert.equal('body' in n,false);
 await review('reply',reply);
});
test('report/appeal ownership and idempotency, manual resolution audit and independent target context',async()=>{
 await mutate(carol,'reportReply',{id:reply,reason:'这条建议可能包含误导，请复核。',idempotencyKey:'reply-report-one'});await mutate(carol,'reportReply',{id:reply,reason:'这条建议可能包含误导，请复核。',idempotencyKey:'reply-report-one'});
 await review('reply',reply,'reject','说明不够清楚，请补充');
 await assert.rejects(mutate(carol,'appeal',{target:'reply',id:reply,reason:'我不是作者不可以申诉。',idempotencyKey:'bad-appeal-key'}),/自己的/);
 const a=await mutate(bob,'appeal',{target:'reply',id:reply,reason:'建议来自我的实际经验，希望重新查看。',idempotencyKey:'reply-appeal-one'});
 assert.equal((await mutate(bob,'appeal',{target:'reply',id:reply,reason:'重复申诉同一内容',idempotencyKey:'reply-appeal-two'})).id,a.id);
 await assert.rejects(read(bob,'adminReview'),/管理员/);const queue=await read(admin,'adminReview');assert.equal(queue.reports.length,1);assert.equal(queue.reports[0].context.body,'可以先试一个周末，再根据反馈逐步调整。');assert.equal(queue.appeals[0].context.status,'rejected');
 await review('appeal',a.id,'resolve','已重新检查并恢复该回应');await review('reply',reply);assert.equal((await read(bob,'myAppeals'))[0].status,'resolved');assert.ok((await read(admin,'adminReview')).audits.length>0);
});
test('reply keyset pagination is bounded and deterministic; admin cursor reaches older pending items',async()=>{
 for(let n=0;n<105;n++)await db.query("insert into private.replies(idea_id,owner_id,body,status) values($1,$2,$3,'approved')",[idea,bob,`分页测试回应第${n}条，仅保存在隔离数据库。`]);
 let cursor: string|undefined,ids:string[]=[];do{const page=await read(null,'replies',{ideaId:idea,cursor});assert.ok(page.items.length<=20);ids.push(...page.items.map((r:any)=>r.id));cursor=page.nextCursor||undefined;}while(cursor);assert.equal(new Set(ids).size,ids.length);assert.ok(ids.length>=106);
 const first=await read(admin,'adminReview');assert.equal(first.replies.length,100);assert.equal(first.nextCursor,'100');const second=await read(admin,'adminReview',{cursor:first.nextCursor});assert.ok(second.replies.length>0);assert.ok(second.replies.every((r:any)=>!first.replies.some((p:any)=>p.id===r.id)));
});
test('email is opt-in, only notification IDs/links are queued; lease/retry/current consent/current verification are enforced',async()=>{
 await mutate(alice,'notificationPreferencesSet',{enabled:true});
 const r=await mutate(bob,'reply',{ideaId:idea,body:'这是已审核的新建议，邮件不能携带这段正文。',idempotencyKey:'notification-mail-one',machineReview:automatic});
 const job=await value('select public.app_claim_notification_mail() value');assert.equal(job.to,'alice@example.invalid');assert.deepEqual(Object.keys(job).sort(),['id','ideaId','lease','to']);assert.equal(await value('select public.app_claim_notification_mail() value'),null);
 const check=()=>value('select public.app_check_notification_mail($1,$2,$3) value',[job.id,job.lease,job.to]);assert.equal(await check(),true);
 await mutate(alice,'notificationPreferencesSet',{enabled:false});assert.equal(await check(),false);await mutate(alice,'notificationPreferencesSet',{enabled:true});
 await db.query('update auth.users set email_confirmed_at=null where id=$1',[alice]);assert.equal(await check(),false);await db.query('update auth.users set email_confirmed_at=now() where id=$1',[alice]);
 await value('select public.app_finish_notification_mail($1,$2,false) value',[job.id,job.lease]);await db.query("update private.notification_outbox set available_at=now()-interval '1 second' where id=$1",[job.id]);const retry=await value('select public.app_claim_notification_mail() value');assert.equal(retry.id,job.id);assert.notEqual(retry.lease,job.lease);
 await review('reply',r.id,'remove','复核后暂时停止公开');assert.equal(await value('select public.app_check_notification_mail($1,$2,$3) value',[retry.id,retry.lease,retry.to]),false);
 await review('reply',r.id);await value('select public.app_finish_notification_mail($1,$2,true) value',[retry.id,retry.lease]);assert.equal(await value('select public.app_claim_notification_mail() value'),null);
});
test('read state is recipient-only; withdrawing wish hides all replies and notifications without destroying private history',async()=>{
 const notice=(await read(alice,'notifications')).items.find((n:any)=>!n.read);await mutate(bob,'readNotifications',{ids:[notice.id]});assert.equal((await read(alice,'notifications')).items.find((n:any)=>n.id===notice.id).read,false);
 await mutate(alice,'readNotifications',{});assert.equal((await read(alice,'notifications')).unreadCount,0);
 await mutate(alice,'withdraw',{id:idea});await assert.rejects(read(null,'replies',{ideaId:idea}),/停止公开/);assert.ok((await read(alice,'notifications')).items.every((n:any)=>!n.available&&n.ideaId===null&&n.replyId===null));assert.ok((await read(bob,'myReplies')).length>0);
 await assert.rejects(review('reply',reply),/父内容/);
});

test('old manual review cannot approve edited unseen wish or override withdrawn reply; focus cannot cross wish or reveal pending text',async()=>{
 const v=await mutate(alice,'publish',{input,idempotencyKey:'stale-review-wish'});const old=v.revision;
 await mutate(alice,'edit',{id:v.id,input:{...input,body:'这是作者后来修改的新版本，旧审核页面不应该批准。'}});
 await assert.rejects(mutate(admin,'review',{target:'idea',id:v.id,decision:'approve',reason:'人工审核确认',expectedRevision:old}),/内容已更新/);
 await assert.rejects(mutate(admin,'moderate',{target:'idea',id:v.id,decision:'approve',reason:'人工审核确认',expectedRevision:old}),/内容已更新/);
 assert.equal(await value('select status value from private.ideas where id=$1',[v.id]),'pending');await review('idea',v.id);
 const r=await mutate(bob,'reply',{ideaId:v.id,body:'等待审核不可公开的文字',idempotencyKey:'focus-pending-reply'});
 assert.deepEqual((await read(bob,'replies',{ideaId:v.id,focusId:r.id})).items,[]);await review('reply',r.id);
 assert.equal((await read(null,'replies',{ideaId:v.id,focusId:r.id})).items[0].id,r.id);
 assert.deepEqual((await read(null,'replies',{ideaId:legacyIdea,focusId:r.id})).items,[]);
 const version=await value('select revision value from private.replies where id=$1',[r.id]);await mutate(bob,'withdrawReply',{id:r.id});
 await assert.rejects(mutate(admin,'review',{target:'reply',id:r.id,decision:'approve',reason:'人工审核确认',expectedRevision:version}),/内容已更新/);
});

test('notification pagination exceeds 20 without duplicate IDs; read/unsubscribe/withdraw invalidate queued email and subscription is atomic with publish',async()=>{
 const newWish=await mutate(alice,'publish',{input:{...input,emailNotifications:true},idempotencyKey:'mail-pagination-wish',machineReview:automatic});
 assert.equal((await read(alice,'notificationPreferences')).emailNotifications,true);
 await assert.rejects(mutate(carol,'publish',{input:{...input,emailNotifications:true},idempotencyKey:'unverified-subscription-wish'}),/验证邮箱/);
 assert.equal(await value("select count(*)::integer value from private.submissions where user_id=$1 and key='unverified-subscription-wish'",[carol]),0);
 for(let n=0;n<23;n++)await mutate(bob,'reply',{ideaId:newWish.id,body:`通知分页的第${n}条正式测试回应。`,idempotencyKey:`notification-page-${n}`,machineReview:automatic});
 const first=await read(alice,'notifications'),second=await read(alice,'notifications',{cursor:first.nextCursor});assert.equal(first.items.length,20);assert.ok(second.items.length>0);assert.ok(second.items.every((n:any)=>!first.items.some((a:any)=>a.id===n.id)));
 const job=await value('select public.app_claim_notification_mail() value');const check=()=>value('select public.app_check_notification_mail($1,$2,$3) value',[job.id,job.lease,job.to]);assert.equal(await check(),true);
 await mutate(bob,'readNotifications',{ids:[job.id]});assert.equal(await check(),true);
 await mutate(alice,'readNotifications',{ids:[job.id]});assert.equal(await check(),false);
 const next=await value('select public.app_claim_notification_mail() value');assert.ok(next);await mutate(alice,'withdraw',{id:newWish.id});assert.equal(await value('select public.app_check_notification_mail($1,$2,$3) value',[next.id,next.lease,next.to]),false);
 await mutate(alice,'notificationPreferencesSet',{enabled:false});
});

test('007 preserves applied 006 data and allows blank or single-character manual reasons through new and legacy RPCs, capped at 500',async()=>{
 const id=beforeOptionalReasonId;assert.equal(await value('select body value from private.ideas where id=$1',[id]),'这条愿望在006已应用时创建，007不能重置它。');
 for(const action of ['review','moderate']){
  await mutate(admin,action,{target:'idea',id,decision:'reject',reason:''});assert.equal(await value('select rejection_reason value from private.ideas where id=$1',[id]),null);
  await mutate(admin,action,{target:'idea',id,decision:'approve',reason:'好'});assert.equal(await value('select status value from private.ideas where id=$1',[id]),'approved');
  await mutate(admin,action,{target:'idea',id,decision:'remove'});assert.equal(await value('select rejection_reason value from private.ideas where id=$1',[id]),null);
  await mutate(admin,action,{target:'idea',id,decision:'approve',reason:'  '});
  await assert.rejects(mutate(admin,action,{target:'idea',id,decision:'reject',reason:'文'.repeat(501)}),/审核原因请填写 0–500/);
  assert.equal(await value('select status value from private.ideas where id=$1',[id]),'approved');
 }
 const r=await mutate(bob,'reply',{ideaId:id,body:'回复的驳回原因也可以留空。',idempotencyKey:'optional-reply-review'});
 await review('reply',r.id,'reject','');assert.equal(await value('select reason value from private.replies where id=$1',[r.id]),null);
 const appeal=await mutate(bob,'appeal',{target:'reply',id:r.id,reason:'希望重新核实这条回应。',idempotencyKey:'optional-appeal-review'});
 await review('appeal',appeal.id,'resolve','');assert.equal(await value('select resolution value from private.appeals where id=$1',[appeal.id]),null);
 await review('reply',r.id,'approve','好');await review('reply',r.id,'remove','');assert.equal(await value('select reason value from private.replies where id=$1',[r.id]),null);
 const report=(await read(admin,'adminReview')).reports[0];assert.ok(report);await review('report',report.id,'resolve','');
 await mutate(admin,'moderate',{target:'report',id:report.id,decision:'resolve',reason:'好'});
 const audits=(await db.query<{reason:string}>('select reason from private.moderation_actions where target_id=$1',[id])).rows;assert.ok(audits.some(a=>a.reason===''));assert.ok(audits.every(a=>a.reason===''||a.reason==='好'));
});
