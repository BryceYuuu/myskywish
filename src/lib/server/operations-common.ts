import { CITY_SCENES, DREAM_CITY, REGION_SCENES, URBAN_SCENES } from '../city-scenes';
import type { OperationsAsset, OperationsScene, SceneSettings, PublicSceneSettings } from '../operations-types';
import { assert, textInput } from './common';
export const OP_READS=new Set(['overview','users','scenes','assets','audits','readiness','publicScenes']);
export const OP_WRITES=new Set(['userStatus','sceneDraft','scenePublish','sceneReset','assetStatus','assetDelete']);
export const SCENE_CATALOG=[...new Map([...Object.values(CITY_SCENES),DREAM_CITY,...Object.values(REGION_SCENES),...Object.values(URBAN_SCENES)].map(s=>[s.id,s])).values()];
export const BUILTIN_ASSETS:OperationsAsset[]=SCENE_CATALOG.flatMap(s=>[s.image,s.dayImage].map((src,index)=>({id:`builtin:${src.split('/').pop()}`,label:`${s.city} · ${index?'白天':'夜晚'}`,source:'项目内置艺术素材，来源记录见 docs/assets.md',src,width:null,height:null,bytes:0,mime:'image/webp' as const,builtin:true,active:true,references:[],createdAt:null,revision:0})));
export const defaultSettings=():SceneSettings=>({nightAssetId:null,dayAssetId:null,theme:'original',motionIntensity:1,startsAt:null,endsAt:null});
export const defaultScenes=():OperationsScene[]=>SCENE_CATALOG.map(s=>({id:s.id,label:s.city,revision:0,defaults:{...defaultSettings(),nightAssetId:`builtin:${s.image.split('/').pop()}`,dayAssetId:`builtin:${s.dayImage.split('/').pop()}`},draft:null,published:null,publishedAt:null}));
export function settingsInput(value:unknown):SceneSettings {
 assert(value&&typeof value==='object'&&!Array.isArray(value),'场景设置格式不正确');const v=value as Record<string,unknown>;
 const asset=(x:unknown)=>{assert(x===null||typeof x==='string'&&/^(builtin:[a-z0-9-]+\.webp|[a-f0-9-]{36})$/.test(x),'素材编号无效');return x as string|null;};
 assert(['original','warm','cool'].includes(String(v.theme)),'主题无效');assert(typeof v.motionIntensity==='number'&&Number.isFinite(v.motionIntensity)&&v.motionIntensity>=0&&v.motionIntensity<=1,'动效强度应为 0–1');
 const time=(x:unknown)=>{if(x===null)return null;assert(typeof x==='string'&&/^\d{4}-\d\d-\d\dT/.test(x)&&Number.isFinite(Date.parse(x)),'启用时间格式无效');return new Date(x).toISOString();};
 const startsAt=time(v.startsAt),endsAt=time(v.endsAt);assert(!startsAt||!endsAt||endsAt>startsAt,'结束时间必须晚于开始时间');
 return {nightAssetId:asset(v.nightAssetId),dayAssetId:asset(v.dayAssetId),theme:v.theme as SceneSettings['theme'],motionIntensity:v.motionIntensity,startsAt,endsAt};
}
export function validateOperation(action:string,input:Record<string,unknown>) {
 const d={...input};if(d.cursor!==undefined)assert(typeof d.cursor==='string'&&/^\d{1,9}$/.test(d.cursor),'分页标识无效');
 if(OP_WRITES.has(action)){assert(typeof d.id==='string'&&d.id.length>0&&d.id.length<=128,'目标编号无效');assert(Number.isSafeInteger(d.expectedRevision)&&Number(d.expectedRevision)>=0,'请重新加载最新版本',409);}
 if(action.startsWith('scene')){if(action!=='scenes')assert(SCENE_CATALOG.some(s=>s.id===d.id),'场景不存在',404);if(action==='sceneDraft')d.settings=settingsInput(d.settings);}
 if(action==='userStatus'){assert(typeof d.suspended==='boolean','用户状态无效');d.reason=textInput(d.reason??'',0,500,'停用说明');if(d.until!==null){assert(typeof d.until==='string'&&Number.isFinite(Date.parse(d.until))&&Date.parse(d.until)>Date.now(),'停用截止时间必须在将来');d.until=new Date(d.until).toISOString();}}
 if(action==='assetStatus')assert(typeof d.active==='boolean','素材状态无效');return d;
}
export function references(id:string,scenes:OperationsScene[]) {return scenes.filter(s=>[s.draft,s.published].some(v=>v&&(v.dayAssetId===id||v.nightAssetId===id))).map(s=>s.id);}
export function publicScenes(mode:'demo'|'live',scenes:OperationsScene[],assets:OperationsAsset[],now=new Date()):PublicSceneSettings{
 const at=now.toISOString(),future=scenes.flatMap(s=>s.published?[s.published.startsAt,s.published.endsAt]:[]).filter((t):t is string=>!!t&&t>at).sort();
 const find=(id:string|null)=>id===null?null:assets.find(a=>a.id===id&&a.active)?.src??null;
 return {mode,asOf:at,nextChangeAt:future[0]??null,scenes:scenes.filter(s=>s.published&&(!s.published.startsAt||s.published.startsAt<=at)&&(!s.published.endsAt||s.published.endsAt>at)).map(s=>({id:s.id,revision:s.revision,nightSrc:find(s.published!.nightAssetId),daySrc:find(s.published!.dayAssetId),theme:s.published!.theme,motionIntensity:s.published!.motionIntensity}))};
}
export function lastSevenDays(now=new Date()){const local=new Date(now.getTime()+8*3600000);return Array.from({length:7},(_,i)=>new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()-6+i)).toISOString().slice(0,10));}
export const localDate=(s:string)=>new Date(Date.parse(s)+8*3600000).toISOString().slice(0,10);
