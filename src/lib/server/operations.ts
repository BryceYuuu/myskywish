import 'server-only';
import { PublicSceneCache } from './public-scene-cache';
import { readAction } from './request-input';
import { rm } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import type { NextRequest } from 'next/server';
import { mode } from './config';
import { AppError, assert } from './common';
import { demoRate, demoStore } from './demo';
import { admin, userClient, serviceClient, liveRate } from './live';
import { demoOperations } from './operations-demo';
import { getServiceReadiness } from './service-readiness';
import { OP_READS, OP_WRITES, validateOperation } from './operations-common';
const published = new PublicSceneCache();
export const operationsHeaders={'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie','X-Content-Type-Options':'nosniff'};
export { checkWriteOrigin as checkOperationsOrigin, readBoundedBody as operationsBody } from './request-input';
export type OperationsActor={mode:'demo'|'live';id:string|null;admin:boolean};
export async function operationsActor(req:NextRequest,required=true):Promise<OperationsActor>{
 const current=mode();assert(current!=='maintenance','正式运营服务尚未配置完成',503);
 if(current==='demo'){const supplied=req.cookies.get('planet_demo_session')?.value;const id=supplied&&/^[a-f0-9]{64}$/.test(supplied)?supplied:null;const isAdmin=!!id&&demoStore.admin(id);if(required)assert(isAdmin,'需要管理员身份',403);return {mode:'demo',id,admin:isAdmin};}
 const client=await userClient();const {data:{user}}=await client.auth.getUser();const isAdmin=!!user&&await admin(user,client);if(required)assert(isAdmin,'需要管理员身份',403);return {mode:'live',id:isAdmin?user.id:null,admin:isAdmin};
}
export function operationsError(error:unknown){if(error instanceof AppError)return {status:error.status,message:error.message};return {status:500,message:'运营服务暂时无法完成此操作，请稍后重试'};}
export async function operationsRPC(name:string,actor:string|null,action:string,data:Record<string,unknown>={}){
 const {data:result,error}=await serviceClient().rpc(name,{p_actor:actor,p_action:action,p_data:data});if(error){const messages=['需要管理员身份','账号已停用，暂时不能执行写入操作','配置已更新，请重新加载','不能停用或修改自己及管理员的状态','用户不存在','场景不存在','请先保存草稿','素材不存在或已停用','素材不存在或为不可修改的内置素材','素材仍被草稿或已发布场景引用，不能停用或删除','停用截止时间必须在将来','最多保存 200 个上传素材','场景设置格式不正确','主题或动效强度无效','启用时间格式无效','结束时间必须晚于开始时间','素材登记格式不正确','分页标识无效'];const message=messages.find(m=>error.message.includes(m));throw new AppError(message??'运营数据库不可用，请确认迁移已完成',message?.includes('更新')||message?.includes('引用')?409:message?.includes('身份')||message?.includes('管理员')||message?.includes('停用，')?403:message?400:503);}return result;
}
export async function operationsRequest(req:NextRequest){
 const {data,action}=await readAction(req);
 let d=data;
 assert((req.method==='POST'?OP_WRITES:OP_READS).has(action),'不支持此操作',405);
 // The publicScenes RPC reads published scenes alone; admin previews and
 // private asset access still resolve the verified actor on their own paths.
 if(action==='publicScenes' && mode()==='live'){
  validateOperation(action,d);
  return published.read(() => operationsRPC('app_operations_read', null, 'publicScenes'));
 }
 const actor=await operationsActor(req,action!=='publicScenes');d=validateOperation(action,d);
 if(action==='readiness')return getServiceReadiness();
 if(req.method==='POST'){if(actor.mode==='demo')demoRate(`operations:${actor.id}`,200);else await liveRate(`operations:${actor.id}`,200);}
 const result=actor.mode==='demo'?demoOperations(actor.id??'public-no-session',action,d):await operationsRPC(req.method==='POST'?'app_operations_mutate':'app_operations_read',actor.id,action,d);
 if(actor.mode==='live' && ['scenePublish','sceneReset','assetStatus','assetDelete'].includes(action)) published.clear();
 // Authorization and reference checks have committed before removing bytes. A failed
 // storage cleanup cannot make a deleted asset public again; the immutable audit remains.
 if(action==='assetDelete'){
  if(actor.mode==='demo')await rm(join(dirname(process.env.DEMO_DB_PATH||join(process.cwd(),'.data','demo.sqlite')),'operation-assets',actor.id!,`${String(d.id)}.webp`),{force:true}).catch(()=>{});
  else await serviceClient().storage.from('planet-scene-assets').remove([`${String(d.id)}.webp`]).catch(()=>{});
 }
 return result;
}
