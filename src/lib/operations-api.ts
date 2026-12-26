'use client';
import type { ServiceReadiness } from './service-readiness';
import type { UsageReport } from './usage-events';
import type { OperationsAsset, OperationsAudit, OperationsOverview, OperationsPage, OperationsScene, OperationsUser, PublicSceneSettings, SceneSettings } from './operations-types';
async function request<T>(action:string,data:Record<string,unknown>={},write=false):Promise<T>{
 const response=await fetch(write?'/api/operations':`/api/operations?${new URLSearchParams({action,data:JSON.stringify(data)})}`,{method:write?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:write?{'Content-Type':'application/json','X-Requested-With':'inspiration-planet'}:undefined,body:write?JSON.stringify({action,...data}):undefined});
 const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'运营服务暂时不可用'),{status:response.status});return result;
}
export const operationsApi={
 readiness:()=>request<ServiceReadiness>('readiness'),
 overview:()=>request<OperationsOverview>('overview'),
 users:(cursor?:string)=>request<OperationsPage<OperationsUser>>('users',{cursor}),
 setUserStatus:(id:string,suspended:boolean,until:string|null,reason:string,expectedRevision:number)=>request<OperationsUser>('userStatus',{id,suspended,until,reason,expectedRevision},true),
 scenes:()=>request<OperationsScene[]>('scenes'),
 saveDraft:(id:string,settings:SceneSettings,expectedRevision:number)=>request<OperationsScene>('sceneDraft',{id,settings,expectedRevision},true),
 publishScene:(id:string,expectedRevision:number)=>request<OperationsScene>('scenePublish',{id,expectedRevision},true),
 resetScene:(id:string,expectedRevision:number)=>request<OperationsScene>('sceneReset',{id,expectedRevision},true),
 assets:(cursor?:string)=>request<OperationsPage<OperationsAsset>>('assets',{cursor}),
 setAssetStatus:(id:string,active:boolean,expectedRevision:number)=>request<OperationsAsset>('assetStatus',{id,active,expectedRevision},true),
 deleteAsset:(id:string,expectedRevision:number)=>request<void>('assetDelete',{id,expectedRevision},true),
 async uploadAsset(file:File,label:string,source:string):Promise<OperationsAsset>{const data=new FormData();data.append('file',file);data.append('label',label);data.append('source',source);const response=await fetch('/api/operations/upload',{method:'POST',credentials:'same-origin',headers:{'X-Requested-With':'inspiration-planet'},body:data});const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'上传失败'),{status:response.status});return result;},
 audits:(cursor?:string)=>request<OperationsPage<OperationsAudit>>('audits',{cursor}),
 publicScenes:()=>request<PublicSceneSettings>('publicScenes'),
 async usage():Promise<UsageReport>{const response=await fetch('/api/usage?days=14',{credentials:'same-origin',cache:'no-store'});const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'访问统计暂时不可用'),{status:response.status});return result;},
};
