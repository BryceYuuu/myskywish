import { randomUUID,createHash } from 'node:crypto';
import { demoStore as store } from './demo';
import { assert } from './common';
import { ensureSuspensions } from './operations-guard';
import { BUILTIN_ASSETS, defaultScenes, lastSevenDays, localDate, OP_WRITES, publicScenes, references, validateOperation } from './operations-common';
import type { OperationsAsset, OperationsAudit, OperationsOverview, OperationsScene, OperationsUser, SceneSettings } from '../operations-types';
function init(){const db=store.db();ensureSuspensions(db);db.exec(`CREATE TABLE IF NOT EXISTS operations_objects(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,kind TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,UNIQUE(scope,kind,id));CREATE INDEX IF NOT EXISTS operations_scope ON operations_objects(scope,kind,seq);`);}
function rows<T>(scope:string,kind:string):T[]{return(store.db().prepare('SELECT payload FROM operations_objects WHERE scope=? AND kind=? ORDER BY seq DESC').all(scope,kind) as {payload:string}[]).map(r=>JSON.parse(r.payload));}
function put(scope:string,kind:string,id:string,value:unknown){store.db().prepare('INSERT INTO operations_objects(scope,kind,id,payload) VALUES(?,?,?,?) ON CONFLICT(scope,kind,id) DO UPDATE SET payload=excluded.payload').run(scope,kind,id,JSON.stringify(value));}
function objects(scope:string,kind:string):Record<string,any>[]{const exists=store.db().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='community_objects'").get();return exists?(store.db().prepare('SELECT payload FROM community_objects WHERE scope=? AND kind=?').all(scope,kind) as {payload:string}[]).map(r=>JSON.parse(r.payload)):[];}
function scenes(scope:string){const saved=rows<OperationsScene>(scope,'scene');return defaultScenes().map(s=>saved.find(v=>v.id===s.id)??s);}
function assets(scope:string){const values=[...BUILTIN_ASSETS,...rows<OperationsAsset>(scope,'asset')];const settings=scenes(scope);return values.map(a=>({...a,references:references(a.id,settings)}));}
export const demoUserId=(id:string)=>'demo-user-'+createHash('sha256').update(id).digest('hex').slice(0,24);
function audit(scope:string,action:string,targetId:string,reason=''){const v:OperationsAudit={id:randomUUID(),actorId:demoUserId(scope),action,targetId,reason,createdAt:new Date().toISOString()};put(scope,'audit',v.id,v);}
function users(scope:string):OperationsUser[]{const ideas=store.all(scope),replies=objects(scope,'reply'),ids=[...new Set([...(store.signedIn(scope)?[scope]:[]),...ideas.map(i=>i.owner),...replies.map(r=>r.owner as string)])];return ids.sort().map(id=>{const row=store.db().prepare('SELECT revision,payload FROM operations_suspensions WHERE scope=? AND user_id=?').get(scope,id) as {revision:number;payload:string}|undefined;const status=row?JSON.parse(row.payload):{};const session=id===scope?store.db().prepare('SELECT created_at FROM sessions WHERE id=?').get(scope) as {created_at:string}|undefined:undefined;return {id:demoUserId(id),emailVerified:false,admin:id===scope&&store.admin(scope),isSelf:id===scope,example:id!==scope,createdAt:session?.created_at??null,ideas:ideas.filter(i=>i.owner===id).length,replies:replies.filter(r=>r.owner===id).length,suspended:!!status.suspended&&(!status.until||Date.parse(status.until)>Date.now()),suspendedUntil:status.until??null,reason:status.reason??'',revision:row?.revision??0};});}
const page=<T>(items:T[],cursor:unknown)=>{const n=Number(cursor??0);return {items:items.slice(n,n+50),nextCursor:items.length>n+50?String(n+50):null};};
export function demoOperations(scope:string,action:string,input:Record<string,unknown>={}):unknown{
 init();const d=validateOperation(action,input);if(action==='publicScenes')return publicScenes('demo',scenes(scope),assets(scope));assert(store.admin(scope),'需要管理员身份',403);
 if(action==='scenes')return scenes(scope);if(action==='assets')return page(assets(scope),d.cursor);if(action==='users')return page(users(scope),d.cursor);if(action==='audits')return page(rows<OperationsAudit>(scope,'audit'),d.cursor);
 if(action==='overview'){
  const all=store.all(scope),ideas=all.filter(i=>!i.example),replies=objects(scope,'reply').filter(r=>!r.example),reports=objects(scope,'report'),appeals=objects(scope,'appeal'),people=users(scope).filter(u=>!u.example);const oldReports=(store.db().prepare('SELECT payload FROM reports WHERE scope=?').all(scope) as {payload:string}[]).map(r=>JSON.parse(r.payload));
  return {mode:'demo',asOf:new Date().toISOString(),timeZone:'Asia/Shanghai',scopeNote:'仅统计当前浏览器演示空间的实际保存记录；示例单独计数，不是全站访问量。',counts:{users:people.length,suspendedUsers:people.filter(u=>u.suspended).length,ideas:ideas.length,publishedIdeas:ideas.filter(i=>i.status==='approved').length,pendingIdeas:ideas.filter(i=>i.status==='pending').length,replies:replies.length,pendingReplies:replies.filter(r=>r.status==='pending').length,pendingReports:[...reports,...oldReports].filter(r=>r.status==='pending').length,pendingAppeals:appeals.filter(r=>r.status==='pending').length,unreadNotifications:objects(scope,'notification').filter(n=>!n.read).length,assets:rows(scope,'asset').length,sampleIdeas:all.filter(i=>i.example).length},days:lastSevenDays().map(date=>({date,ideas:ideas.filter(i=>localDate(i.createdAt)===date).length,replies:replies.filter(r=>localDate(r.createdAt)===date).length,users:people.filter(u=>u.createdAt&&localDate(u.createdAt)===date).length}))} satisfies OperationsOverview;
 }
 assert(OP_WRITES.has(action),'未知运营操作',405);
 return store.atomic(()=>{
  if(action==='userStatus'){
   const user=users(scope).find(u=>u.id===d.id);assert(user,'用户不存在',404);assert(!user.isSelf&&!user.admin,'不能停用或修改自己及管理员的状态',403);assert(user.revision===d.expectedRevision,'配置已更新，请重新加载',409);
   const targetOwner=[scope,...store.all(scope).map(i=>i.owner),...objects(scope,'reply').map(r=>String(r.owner))].find(id=>demoUserId(id)===user.id)!;
   const payload={suspended:d.suspended,until:d.suspended?d.until:null,reason:d.reason};store.db().prepare('INSERT INTO operations_suspensions VALUES(?,?,?,?) ON CONFLICT(scope,user_id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload').run(scope,targetOwner,user.revision+1,JSON.stringify(payload));audit(scope,d.suspended?'userSuspend':'userRestore',user.id,String(d.reason));return users(scope).find(u=>u.id===user.id);
  }
  if(action.startsWith('scene')){
   const scene=scenes(scope).find(s=>s.id===d.id)!;assert(scene.revision===d.expectedRevision,'配置已更新，请重新加载',409);
   if(action==='sceneDraft'){const v=d.settings as SceneSettings;for(const id of [v.nightAssetId,v.dayAssetId])assert(id===null||assets(scope).some(a=>a.id===id&&a.active),'素材不存在或已停用');scene.draft=v;}
   if(action==='scenePublish'){assert(scene.draft,'请先保存草稿');for(const id of [scene.draft.nightAssetId,scene.draft.dayAssetId])assert(id===null||assets(scope).some(a=>a.id===id&&a.active),'素材不存在或已停用');scene.published={...scene.draft};scene.publishedAt=new Date().toISOString();}
   if(action==='sceneReset'){scene.draft=null;scene.published=null;scene.publishedAt=null;}
   scene.revision++;put(scope,'scene',scene.id,scene);audit(scope,action,scene.id);return scene;
  }
  const asset=assets(scope).find(a=>a.id===d.id);assert(asset&&!asset.builtin,'素材不存在或为不可修改的内置素材',404);assert(asset.revision===d.expectedRevision,'配置已更新，请重新加载',409);assert(!asset.references.length,'素材仍被草稿或已发布场景引用，不能停用或删除',409);
  if(action==='assetDelete'){store.db().prepare('DELETE FROM operations_objects WHERE scope=? AND kind=? AND id=?').run(scope,'asset',asset.id);audit(scope,action,asset.id);return {};}
  asset.active=Boolean(d.active);asset.revision++;put(scope,'asset',asset.id,asset);audit(scope,action,asset.id);return asset;
 });
}
export function registerDemoAsset(scope:string,asset:OperationsAsset){init();assert(store.admin(scope),'需要管理员身份',403);return store.atomic(()=>{assert(rows(scope,'asset').length<200,'演示空间最多保存 200 个上传素材',413);put(scope,'asset',asset.id,asset);audit(scope,'assetUpload',asset.id);return asset;});}
export function demoAssetAccess(scope:string,id:string):OperationsAsset|null{init();const asset=assets(scope).find(a=>a.id===id&&!a.builtin&&a.active);if(!asset)return null;return store.admin(scope)||publicScenes('demo',scenes(scope),assets(scope)).scenes.some(s=>s.daySrc===asset.src||s.nightSrc===asset.src)?asset:null;}
