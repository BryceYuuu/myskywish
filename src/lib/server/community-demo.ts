import { assertDemoActorActive } from './operations-guard';
import { demoHandle, demoRate, demoStore as store } from './demo';
import { AppError, assert, makeId, ownDTO } from './common';
import { automaticallyApproved, COMMUNITY_READS, validateCommunity } from './community';
import type { Appeal, CommunityNotification, CommunityReport, MachineReview, Reply, ReviewContext } from '../community-types';

type StoredReply = Reply & { owner: string; machineReview?: MachineReview };
type StoredNotification = { id: string; owner: string; replyId: string; kind: 'reply'|'followup'; read: boolean; createdAt: string };
function init() { store.db().exec(`CREATE TABLE IF NOT EXISTS community_objects(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,kind TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(scope,kind,id)); CREATE INDEX IF NOT EXISTS community_scope_page ON community_objects(scope,kind,seq);`); }
function rows<T>(scope: string,kind: string): (T & {seq: number})[] { return (store.db().prepare('SELECT seq,payload FROM community_objects WHERE scope=? AND kind=? ORDER BY seq').all(scope,kind) as {seq:number;payload:string}[]).map(r=>({...JSON.parse(r.payload),seq:r.seq})); }
function put<T extends {id:string}>(scope:string,kind:string,v:T) { store.db().prepare('INSERT INTO community_objects(scope,kind,id,payload) VALUES(?,?,?,?) ON CONFLICT(scope,kind,id) DO UPDATE SET payload=excluded.payload').run(scope,kind,v.id,JSON.stringify(v)); }
function get<T>(scope:string,kind:string,id:unknown): T { assert(typeof id==='string','内容编号无效');const r=store.db().prepare('SELECT payload FROM community_objects WHERE scope=? AND kind=? AND id=?').get(scope,kind,id) as {payload:string}|undefined;assert(r,'回应或记录不存在',404);return JSON.parse(r.payload); }
function visible(scope:string,r:StoredReply) { const idea=store.lookup(scope,r.ideaId);return idea.status==='approved' && r.status==='approved' && (!r.parentId || get<StoredReply>(scope,'reply',r.parentId).status==='approved'); }
function dto(scope:string,r:StoredReply):Reply { return {revision:r.revision??1,id:r.id,ideaId:r.ideaId,parentId:r.parentId,body:r.body,nickname:r.nickname,isAuthor:store.lookup(scope,r.ideaId).owner===r.owner,isMine:r.owner===scope,helpful:r.helpful,status:r.status,...(r.owner===scope&&r.reason?{reason:r.reason}:{}),createdAt:r.createdAt,example:r.example}; }
function context(scope:string,target:string,id:string):ReviewContext { if(target==='idea'){const i=store.lookup(scope,id);return {revision:i.revision??1,body:i.body,ideaId:i.id,status:i.status};}const r=get<StoredReply>(scope,'reply',id),i=store.lookup(scope,r.ideaId);return {revision:r.revision??1,body:r.body,ideaId:i.id,ideaBody:i.body,status:r.status,...(r.parentId?{parentBody:get<StoredReply>(scope,'reply',r.parentId).body}:{})}; }
function notify(scope:string,r:StoredReply) {
 if(!visible(scope,r))return;
 const recipients=new Set([store.lookup(scope,r.ideaId).owner,...(r.parentId?[get<StoredReply>(scope,'reply',r.parentId).owner]:[])]);
 for(const owner of recipients){if(owner===r.owner||owner!==scope)continue;const id=`notice-${r.id}`;if(rows<StoredNotification>(scope,'notification').some(n=>n.id===id))continue;put(scope,'notification',{id,owner,replyId:r.id,kind:r.parentId&&get<StoredReply>(scope,'reply',r.parentId).owner===owner?'followup':'reply',read:false,createdAt:new Date().toISOString()} as StoredNotification);}
}
export function demoSubmission(scope:string,action:string,key:unknown) {init();if(typeof key!=='string')return null;const found=store.db().prepare('SELECT target FROM submissions WHERE scope=? AND action=? AND key=?').get(scope,action,key) as {target:string}|undefined;if(!found)return null;if(action==='publish')return ownDTO(store.lookup(scope,found.target));if(action==='reply'||action==='demoReply')return dto(scope,get<StoredReply>(scope,'reply',found.target));if(action==='appeal')return get<Appeal>(scope,'appeal',found.target);return {};}
export function demoCommunity(scope:string,action:string,input:Record<string,unknown>,machineReview?:MachineReview):unknown {
 init();const d=validateCommunity(action,input);
 if(action==='demoReply') assert(process.env.NODE_ENV!=='production','生产环境不提供模拟回应',403);
 if(action==='replies') {const i=store.lookup(scope,d.ideaId);assert(i.status==='approved','内容不存在或已停止公开',404);const visibleRows=rows<StoredReply>(scope,'reply').filter(r=>r.ideaId===i.id&&visible(scope,r));const focus=d.focusId?visibleRows.find(r=>r.id===d.focusId):null;const page=d.focusId?visibleRows.filter(r=>r.id===focus?.id||r.id===focus?.parentId):visibleRows.filter(r=>r.seq>Number(d.cursor||0));return {items:page.slice(0,20).map(r=>dto(scope,r)),nextCursor:page.length>20?String(page[19].seq):null,repliesEnabled:i.repliesEnabled!==false,canManage:i.owner===scope};}
 if(action==='myReplies')return rows<StoredReply>(scope,'reply').filter(r=>r.owner===scope).reverse().slice(Number(d.cursor||0),Number(d.cursor||0)+100).map(r=>dto(scope,r));
 if(action==='myAppeals')return rows<Appeal>(scope,'appeal').reverse().slice(Number(d.cursor||0),Number(d.cursor||0)+100).map(({seq,...a})=>a);
 if(action==='notificationPreferences')return {emailNotifications:false,emailAvailable:false,emailVerified:false};
 if(action==='notifications'){const all=rows<StoredNotification>(scope,'notification').filter(n=>n.owner===scope).reverse(),page=all.filter(n=>!d.cursor||n.seq<Number(d.cursor));return {items:page.slice(0,20).map(n=>{const r=get<StoredReply>(scope,'reply',n.replyId),available=visible(scope,r);return {id:n.id,ideaId:available?r.ideaId:null,replyId:available?r.id:null,kind:n.kind,read:n.read,available,createdAt:n.createdAt} satisfies CommunityNotification;}),nextCursor:page.length>20?String(page[19].seq):null,unreadCount:all.filter(n=>!n.read).length};}
 if(action==='adminReview'){assert(store.admin(scope),'需要管理员身份',403);const offset=Number(d.cursor||0);const counts=[store.all(scope).length,rows(scope,'reply').length,rows(scope,'report').length+Number((store.db().prepare('SELECT count(*) AS n FROM reports WHERE scope=?').get(scope) as {n:number}).n),rows(scope,'appeal').length,Number((store.db().prepare('SELECT count(*) AS n FROM audits WHERE scope=?').get(scope) as {n:number}).n)];return {nextCursor:Math.max(...counts)>offset+100?String(offset+100):null,... {ideas:store.all(scope).slice().sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending')||b.createdAt.localeCompare(a.createdAt)).slice(offset,offset+100).map(i=>({...ownDTO(i),machineReview:i.machineReview})),replies:rows<StoredReply>(scope,'reply').reverse().slice(offset,offset+100).map(r=>({...dto(scope,r),reason:r.reason,machineReview:r.machineReview,context:context(scope,'reply',r.id)})),reports:[...rows<CommunityReport>(scope,'report').map(({seq,...r})=>({...r,context:context(scope,r.target,r.targetId)})),...(store.db().prepare('SELECT payload FROM reports WHERE scope=?').all(scope) as {payload:string}[]).map(r=>{const v=JSON.parse(r.payload);return{id:v.id,target:'idea',targetId:v.ideaId,reason:v.reason,status:v.status,createdAt:v.createdAt,context:context(scope,'idea',v.ideaId)};})].slice(offset,offset+100),appeals:rows<Appeal>(scope,'appeal').reverse().slice(offset,offset+100).map(({seq,...a})=>({...a,context:context(scope,a.target,a.targetId)})),audits:(store.db().prepare('SELECT id,payload FROM audits WHERE scope=? ORDER BY rowid DESC LIMIT 100 OFFSET ?').all(scope,offset) as {id:string;payload:string}[]).map(row=>{const a=JSON.parse(row.payload);return{id:row.id,target:a.target,targetId:a.id,decision:a.decision,reason:a.reason,createdAt:a.createdAt};})}};}
 assert(!COMMUNITY_READS.includes(action),'未知操作');
 assertDemoActorActive(scope);
 if(action==='demoReply')assertDemoActorActive(scope,'example-responder');
 demoRate(`${scope}:${action}`,action==='reply'?20:action==='demoReply'?5:action==='reportReply'||action==='appeal'?15:180);
 const previous=demoSubmission(scope,action,d.idempotencyKey);if(previous)return previous;
 if(action==='demoReply') {assert(process.env.NODE_ENV!=='production','生产环境不提供模拟回应',403);const i=store.lookup(scope,d.ideaId);assert(i.owner===scope&&i.status==='approved','只能为自己的公开愿望生成示例回应',403);}
 if(action==='notificationPreferencesSet'&&d.enabled)throw new AppError('演示模式不发送邮件通知',503);
 store.identify(scope);
 return store.atomic(()=>{
  const repeated=demoSubmission(scope,action,d.idempotencyKey);if(repeated)return repeated;
  const remember=(id:string)=>store.db().prepare('INSERT INTO submissions VALUES(?,?,?,?)').run(scope,action,String(d.idempotencyKey),id);
  if(action==='reply'||action==='demoReply'){
   const i=store.lookup(scope,d.ideaId);assert(i.status==='approved','内容不存在或已停止公开',404);assert(i.repliesEnabled!==false,'作者已关闭回应');
   const parent=d.parentId?get<StoredReply>(scope,'reply',d.parentId):null;if(parent)assert(parent.ideaId===i.id&&visible(scope,parent)&&!parent.parentId,'被回应内容不可用，请回应主留言');
   const simulated=action==='demoReply';const r:StoredReply={revision:1,id:makeId(),ideaId:i.id,parentId:parent?.id??null,owner:simulated?'example-responder':scope,body:simulated?'【示例回应】可以先把目标拆成一个周末能完成的小步骤，记录第一次尝试，再慢慢完善。':String(d.body),nickname:simulated?'示例回应者':String(d.nickname||'一位点灯的人'),isAuthor:!simulated&&i.owner===scope,isMine:!simulated,helpful:false,status:!simulated&&automaticallyApproved(machineReview)?'approved':'pending',createdAt:new Date().toISOString(),example:simulated,machineReview};
   put(scope,'reply',r);remember(r.id);notify(scope,r);return dto(scope,r);
  }
  if(action==='notificationPreferencesSet')return{emailNotifications:false,emailAvailable:false,emailVerified:false};
  if(action==='readNotifications'){for(const n of rows<StoredNotification>(scope,'notification'))if(n.owner===scope&&(!d.ids||(d.ids as string[]).includes(n.id)))put(scope,'notification',{...n,read:true});return{};}
  if(action==='replySettings'){const i=store.lookup(scope,d.ideaId);assert(i.owner===scope,'只能管理自己的灯',403);i.repliesEnabled=d.enabled as boolean;store.save(scope,i);return{};}
  if(['withdrawReply','helpfulReply','reportReply'].includes(action)){
   const r=get<StoredReply>(scope,'reply',d.id);
   if(action==='withdrawReply'){assert(r.owner===scope,'只能撤回自己的回应',403);r.revision=(r.revision??1)+1;r.status='withdrawn';r.helpful=false;put(scope,'reply',r);return{};}
   assert(visible(scope,r),'回应不存在或已停止公开',404);
   if(action==='helpfulReply'){assert(store.lookup(scope,r.ideaId).owner===scope&&r.owner!==scope,'仅愿望作者可以标记他人的回应',403);r.helpful=d.active as boolean;put(scope,'reply',r);return{};}
   const report:CommunityReport={id:makeId(),target:'reply',targetId:r.id,reason:String(d.reason),status:'pending',createdAt:new Date().toISOString()};put(scope,'report',report);remember(report.id);return{};
  }
  if(action==='appeal'){
   const v=d.target==='idea'?store.lookup(scope,d.id):get<StoredReply>(scope,'reply',d.id);assert(v.owner===scope&&['rejected','removed'].includes(v.status),'只能申诉自己的未通过或已下架内容',403);
   const prior=rows<Appeal>(scope,'appeal').find(a=>a.target===d.target&&a.targetId===d.id&&a.status==='pending');const a:Appeal=prior||{id:makeId(),target:d.target as 'idea'|'reply',targetId:String(d.id),reason:String(d.reason),status:'pending',createdAt:new Date().toISOString()};put(scope,'appeal',a);remember(a.id);return a;
  }
  if(action==='review'){
   assert(store.admin(scope),'需要管理员身份',403);
   if(d.target==='idea') {const i=store.lookup(scope,d.id);assert(d.expectedRevision===(i.revision??1),'内容已更新，请重新加载审核队列',409);assert(i.status!=='withdrawn','内容不存在或已撤回');assert(['approve','reject','remove'].includes(String(d.decision)),'审核操作无效');i.status=d.decision==='approve'?'approved':d.decision==='reject'?'rejected':'removed';i.rejectionReason=String(d.reason||'')||undefined;if(i.status==='approved')i.publishedAt ||=new Date().toISOString();store.save(scope,i);}
   else if(d.target==='reply'){const r=get<StoredReply>(scope,'reply',d.id);assert(d.expectedRevision===(r.revision??1),'内容已更新，请重新加载审核队列',409);r.revision=(r.revision??1)+1;assert(r.status!=='withdrawn','回应不存在或已撤回');assert(['approve','reject','remove'].includes(String(d.decision)),'审核操作无效');if(d.decision==='approve')assert(store.lookup(scope,r.ideaId).status==='approved'&&(!r.parentId||get<StoredReply>(scope,'reply',r.parentId).status==='approved'),'父内容已停止公开');r.status=d.decision==='approve'?'approved':d.decision==='reject'?'rejected':'removed';r.reason=String(d.reason||'')||undefined;if(r.status!=='approved')r.helpful=false;put(scope,'reply',r);notify(scope,r);}
   else if(d.target==='appeal'){assert(d.decision==='resolve','申诉请由人工处理并填写结论');const a=get<Appeal>(scope,'appeal',d.id);a.status='resolved';a.resolution=String(d.reason);put(scope,'appeal',a);}
   else {assert(d.decision==='resolve','举报只支持标记已处理');const own=rows<CommunityReport>(scope,'report').find(r=>r.id===d.id);if(own)put(scope,'report',{...own,status:'resolved'});else{const row=store.db().prepare('SELECT payload FROM reports WHERE scope=? AND id=?').get(scope,String(d.id)) as {payload:string}|undefined;assert(row,'举报不存在');const report={...JSON.parse(row.payload),status:'resolved'};store.db().prepare('UPDATE reports SET payload=? WHERE scope=? AND id=?').run(JSON.stringify(report),scope,String(d.id));}}
   store.db().prepare('INSERT INTO audits VALUES(?,?,?)').run(makeId(),scope,JSON.stringify({...d,createdAt:new Date().toISOString()}));return{};
  }
  throw new AppError('未知操作',404);
 });
}
