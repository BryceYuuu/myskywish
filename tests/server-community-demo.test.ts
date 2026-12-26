import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {demoHandle,demoStore} from '../src/lib/server/demo';
import {demoCommunity,demoSubmission} from '../src/lib/server/community-demo';
import type {OwnIdea} from '../src/lib/types';
import type {AdminReview,NotificationPage,Reply,ReplyPage} from '../src/lib/community-types';
const dir=mkdtempSync(join(tmpdir(),'planet-community-demo-'));process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');
const alice='c'.repeat(64),bob='d'.repeat(64);
const input={type:'dream',body:'我想把社区的故事收集成一本小书。',tags:['生活'],intent:'希望得到建议',acceptsContact:false,consent:true};
let idea:OwnIdea,reply:Reply;
const c=(scope:string,action:string,data:Record<string,unknown>={})=>demoCommunity(scope,action,data) as any;
function review(target:string,id:string,decision='approve',reason='人工审核确认'){const queue=c(alice,'adminReview') as AdminReview;const item=target==='idea'?queue.ideas.find(r=>r.id===id):queue.replies.find(r=>r.id===id);return c(alice,'review',{target,id,decision,reason,expectedRevision:item?.revision});}
after(()=>{demoStore.db().close();rmSync(dir,{recursive:true,force:true});});
test('new demo data uses existing durable isolated store; anonymous reply stays pending and public list excludes body',()=>{
 idea=demoHandle(alice,'publish',{input,idempotencyKey:'community-demo-wish'}) as OwnIdea;demoHandle(alice,'demoAdmin',{});review('idea',idea.id);
 reply=c(alice,'reply',{ideaId:idea.id,body:'我可以从采访一位邻居开始。',idempotencyKey:'community-demo-own'});
 assert.equal(reply.status,'pending');assert.equal(reply.isMine,true);assert.equal(reply.example,false);assert.deepEqual(c(alice,'replies',{ideaId:idea.id}).items,[]);assert.equal(c(alice,'myReplies')[0].id,reply.id);assert.deepEqual(c(bob,'myReplies'),[]);
 assert.throws(()=>c(bob,'replies',{ideaId:idea.id}),/不存在/);assert.equal((demoSubmission(alice,'reply','community-demo-own') as Reply).id,reply.id);
 review('reply',reply.id);assert.equal(c(alice,'notifications').unreadCount,0);
});
test('explicit simulated other reply is labeled pending, owner-only and development-only; approval produces exactly one notification',()=>{
 assert.throws(()=>c(bob,'demoReply',{ideaId:'demo-01',idempotencyKey:'not-my-demo-wish'}),/自己的公开愿望/);
 const simulated=c(alice,'demoReply',{ideaId:idea.id,idempotencyKey:'community-simulation'});assert.equal(simulated.example,true);assert.equal(simulated.isMine,false);assert.equal(simulated.status,'pending');
 assert.equal(c(alice,'notifications').unreadCount,0);review('reply',simulated.id);review('reply',simulated.id);assert.equal(c(alice,'notifications').unreadCount,1);
 const original=process.env.NODE_ENV;Object.assign(process.env,{NODE_ENV:'production'});try{assert.throws(()=>c(alice,'demoReply',{ideaId:idea.id,idempotencyKey:'production-simulation'}),/生产环境/);assert.throws(()=>c(alice,'demoReply',{ideaId:idea.id,idempotencyKey:'community-simulation'}),/生产环境/);}finally{if(original===undefined)Reflect.deleteProperty(process.env,'NODE_ENV');else Object.assign(process.env,{NODE_ENV:original});}
 const notice=c(alice,'notifications').items[0];assert.equal('body' in notice,false);assert.equal('email' in notice,false);assert.equal(notice.available,true);
 c(alice,'helpfulReply',{id:simulated.id,active:true});assert.equal(c(alice,'replies',{ideaId:idea.id}).items.find((r:Reply)=>r.id===simulated.id).helpful,true);
 review('reply',simulated.id,'remove','示例已停止公开');const hidden=c(alice,'notifications').items[0];assert.equal(hidden.available,false);assert.equal(hidden.ideaId,null);assert.equal(hidden.replyId,null);
});
test('close/reopen, own withdrawal, reports and appeals preserve boundaries and audit context',()=>{
 c(alice,'replySettings',{ideaId:idea.id,enabled:false});assert.throws(()=>c(alice,'reply',{ideaId:idea.id,body:'关闭后不能新增',idempotencyKey:'closed-community-reply'}),/关闭回应/);c(alice,'replySettings',{ideaId:idea.id,enabled:true});
 c(alice,'reportReply',{id:reply.id,reason:'需要进一步核实这条内容。',idempotencyKey:'community-report'});review('reply',reply.id,'reject','请补充清楚的说明');
 const appeal=c(alice,'appeal',{target:'reply',id:reply.id,reason:'这条内容来自我的真实想法。',idempotencyKey:'community-appeal'});assert.equal(c(alice,'appeal',{target:'reply',id:reply.id,reason:'再次说明相同申诉',idempotencyKey:'community-appeal-new'}).id,appeal.id);
 const queue=c(alice,'adminReview');assert.equal(queue.appeals[0].context.body,reply.body);assert.equal(queue.reports[0].context.status,'rejected');review('appeal',appeal.id,'resolve','已说明审核结果');assert.equal(c(alice,'myAppeals')[0].status,'resolved');
 c(alice,'withdrawReply',{id:reply.id});assert.throws(()=>review('reply',reply.id),/已撤回/);
});
test('manual expected revision rejects stale body review; legacy email transfer is permanently disabled and notification opt-in is honest',()=>{
 const before=demoHandle(alice,'mine',{}) as OwnIdea[];const current=before.find(v=>v.id===idea.id)!;
 demoHandle(alice,'edit',{id:idea.id,input:{...input,body:'这是编辑后的新正文，旧页面不能直接通过它。'}});
 assert.throws(()=>c(alice,'review',{target:'idea',id:idea.id,decision:'approve',reason:'人工审核确认',expectedRevision:current.revision}),/内容已更新/);
 assert.throws(()=>demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:'人工审核确认',expectedRevision:current.revision}),/内容已更新/);
 review('idea',idea.id);
 assert.throws(()=>demoHandle(alice,'contact',{id:idea.id}),/渠道已停用/);assert.throws(()=>demoHandle(alice,'contactPreference',{id:idea.id,enabled:true}),/渠道已停用/);assert.throws(()=>c(alice,'notificationPreferencesSet',{enabled:true}),/演示模式/);assert.deepEqual(c(alice,'notificationPreferences'),{emailNotifications:false,emailAvailable:false,emailVerified:false});
});
test('bounded public and private paging, focus by ID and notification keyset pagination do not leak other scoped bodies',()=>{
 for(let n=0;n<105;n++){
  const r:Reply&{owner:string}={...reply,revision:1,id:`fixture-reply-${n}`,body:`受控测试回应${n}`,owner:alice,status:'approved',isMine:true,example:false};
  demoStore.db().prepare('INSERT INTO community_objects(scope,kind,id,payload) VALUES(?,?,?,?)').run(alice,'reply',r.id,JSON.stringify(r));
  if(n<25)demoStore.db().prepare('INSERT INTO community_objects(scope,kind,id,payload) VALUES(?,?,?,?)').run(alice,'notification',`fixture-notice-${n}`,JSON.stringify({id:`fixture-notice-${n}`,owner:alice,replyId:r.id,kind:'reply',read:false,createdAt:new Date().toISOString()}));
 }
 const first=c(alice,'replies',{ideaId:idea.id}) as ReplyPage;assert.equal(first.items.length,20);assert.ok(first.nextCursor);const second=c(alice,'replies',{ideaId:idea.id,cursor:first.nextCursor}) as ReplyPage;assert.ok(second.items.every(r=>!first.items.some(a=>a.id===r.id)));
 assert.equal(c(alice,'myReplies').length,100);assert.ok(c(alice,'myReplies',{cursor:'100'}).length>0);
 const focused=c(alice,'replies',{ideaId:idea.id,focusId:'fixture-reply-102'});assert.equal(focused.items[0].id,'fixture-reply-102');assert.deepEqual(c(alice,'replies',{ideaId:'demo-01',focusId:'fixture-reply-102'}).items,[]);
 const notices=c(alice,'notifications') as NotificationPage;assert.equal(notices.items.length,20);assert.ok(notices.nextCursor);assert.ok(c(alice,'notifications',{cursor:notices.nextCursor}).items.length>0);assert.deepEqual(c(bob,'notifications').items,[]);
 demoHandle(alice,'withdraw',{id:idea.id});assert.ok(c(alice,'notifications').items.every((n:any)=>!n.available&&n.ideaId===null));assert.throws(()=>c(alice,'replies',{ideaId:idea.id}),/停止公开/);
});

test('SQLite accepts optional 0–500 character review reasons for all decisions and legacy moderation without inventing reasons',()=>{
 const v=demoHandle(alice,'publish',{input,idempotencyKey:'demo-review-reason'}) as OwnIdea;
 for(const legacy of [false,true]){
  const act=(decision:string,reason?:string)=>{const row=(demoHandle(alice,'mine',{}) as OwnIdea[]).find(i=>i.id===v.id)!;return legacy?demoHandle(alice,'moderate',{target:'idea',id:v.id,decision,reason,expectedRevision:row.revision}):c(alice,'review',{target:'idea',id:v.id,decision,reason,expectedRevision:row.revision});};
  act('reject','');assert.equal((demoHandle(alice,'mine',{}) as OwnIdea[]).find(i=>i.id===v.id)!.rejectionReason,undefined);
  act('approve','好');act('remove');assert.equal((demoHandle(alice,'mine',{}) as OwnIdea[]).find(i=>i.id===v.id)!.rejectionReason,undefined);
  act('approve','  ');assert.throws(()=>act('reject','文'.repeat(501)),/审核原因请填写 0–500/);assert.equal((demoHandle(alice,'detail',{id:v.id}) as OwnIdea).id,v.id);
 }
 const r=c(alice,'reply',{ideaId:v.id,body:'人工处理回复无需填写说明。',idempotencyKey:'optional-demo-reply'});review('reply',r.id,'reject','');assert.equal(c(alice,'myReplies').find((a:Reply)=>a.id===r.id).reason,undefined);
 const appeal=c(alice,'appeal',{target:'reply',id:r.id,reason:'希望重新查看这条回应。',idempotencyKey:'optional-demo-appeal'});review('appeal',appeal.id,'resolve','');assert.equal(c(alice,'myAppeals').find((a:any)=>a.id===appeal.id).resolution,'');
 review('reply',r.id,'approve','好');review('reply',r.id,'remove','');assert.equal(c(alice,'myReplies').find((a:Reply)=>a.id===r.id).reason,undefined);
 const report=c(alice,'adminReview').reports[0];assert.ok(report);c(alice,'review',{target:'report',id:report.id,decision:'resolve',reason:''});
});
