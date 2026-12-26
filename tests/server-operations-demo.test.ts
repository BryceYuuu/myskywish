import { after,test } from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';
import{demoHandle,demoStore}from'../src/lib/server/demo';import{demoCommunity}from'../src/lib/server/community-demo';
import{demoOperations,demoAssetAccess,registerDemoAsset,demoUserId}from'../src/lib/server/operations-demo';import{assertDemoActorActive}from'../src/lib/server/operations-guard';
import type{OperationsAsset,OperationsScene,OperationsUser,OperationsPage,OperationsOverview}from'../src/lib/operations-types';
const dir=mkdtempSync(join(tmpdir(),'planet-operations-'));process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');const a='1'.repeat(64),b='2'.repeat(64);const op=(scope:string,action:string,d:Record<string,unknown>={})=>demoOperations(scope,action,d) as any;
const settings={nightAssetId:null,dayAssetId:null,theme:'warm',motionIntensity:.4,startsAt:null,endsAt:null};const asset:OperationsAsset={id:'12345678-1234-4000-8000-123456789abc',label:'只读测试天空',source:'自制测试',src:'/api/operations/assets/12345678-1234-4000-8000-123456789abc',width:800,height:600,bytes:1500,mime:'image/webp',builtin:false,active:true,references:[],createdAt:new Date().toISOString(),revision:1};
after(()=>{demoStore.db().close();rmSync(dir,{recursive:true,force:true});});
test('admin authorization, scope isolation, truthful sample counters, no session bearer or email in users/audits',()=>{
 assert.throws(()=>op(a,'overview'),/管理员/);demoHandle(a,'demoAdmin',{});demoHandle(b,'demoAdmin',{});const v=op(a,'overview')as OperationsOverview;assert.equal(v.counts.sampleIdeas,80);assert.equal(v.counts.ideas,0);assert.equal(v.counts.users,1);assert.equal(v.days.length,7);assert.equal('views'in v.counts,false);
 const users=op(a,'users')as OperationsPage<OperationsUser>;assert.ok(users.items.some(u=>u.isSelf));assert.ok(users.items.some(u=>u.example));assert.ok(!JSON.stringify(users).includes(a));assert.ok(!JSON.stringify(users).includes(b));assert.equal(op(a,'publicScenes').scenes.length,0);
});
test('cannot suspend admin/self; durable scoped example suspension and stale guard; actual writes blocked for a suspended actor',()=>{
 assert.throws(()=>op(a,'userStatus',{id:demoUserId(a),suspended:true,until:null,expectedRevision:0}),/自己及管理员/);
 const u=op(a,'userStatus',{id:demoUserId('example'),suspended:true,until:null,reason:'',expectedRevision:0});assert.equal(u.suspended,true);assert.throws(()=>assertDemoActorActive(a,'example'),/停用/);assert.doesNotThrow(()=>assertDemoActorActive(b,'example'));assert.throws(()=>op(a,'userStatus',{id:u.id,suspended:false,until:null,expectedRevision:0}),/更新/);
 // Separate ordinary actor fixture: restriction must operate in both adapters, not only in UI.
 demoStore.db().prepare('INSERT INTO operations_suspensions VALUES(?,?,?,?)').run(b,b,1,JSON.stringify({suspended:true,until:null}));assert.throws(()=>demoHandle(b,'demoAdmin',{}),/停用/);assert.throws(()=>demoHandle(b,'react',{id:'demo-01',kind:'support',active:true}),/停用/);assert.throws(()=>demoCommunity(b,'reply',{ideaId:'demo-01',body:'真实边界检查',idempotencyKey:'suspended-reply'}),/停用/);
 demoStore.db().prepare('UPDATE operations_suspensions SET payload=? WHERE scope=? AND user_id=?').run(JSON.stringify({suspended:true,until:new Date(Date.now()-1000).toISOString()}),b,b);assert.doesNotThrow(()=>assertDemoActorActive(b));
});
test('scene private drafts persist, explicit publish and version conflicts, window not active before start, reset clears override',()=>{
 let s=op(a,'sceneDraft',{id:'hangzhou',settings,expectedRevision:0})as OperationsScene;assert.equal(s.revision,1);assert.ok(s.defaults.dayAssetId?.startsWith('builtin:'));assert.equal(op(a,'publicScenes').scenes.length,0);assert.equal(op(b,'scenes').find((s:OperationsScene)=>s.id==='hangzhou').revision,0);
 assert.throws(()=>op(a,'scenePublish',{id:s.id,expectedRevision:0}),/更新/);s=op(a,'scenePublish',{id:s.id,expectedRevision:1});assert.equal(op(a,'publicScenes').scenes[0].motionIntensity,.4);
 const future=new Date(Date.now()+3600000).toISOString();s=op(a,'sceneDraft',{id:s.id,settings:{...settings,startsAt:future},expectedRevision:2});op(a,'scenePublish',{id:s.id,expectedRevision:3});assert.equal(op(a,'publicScenes').scenes.length,0);assert.equal(op(a,'publicScenes').nextChangeAt,future);op(a,'sceneReset',{id:s.id,expectedRevision:4});assert.equal(op(a,'publicScenes').nextChangeAt,null);
});
test('registered assets isolate scopes, reject missing refs and protect draft/published assets against deactivate/delete',()=>{
 registerDemoAsset(a,asset);assert.equal(demoAssetAccess(b,asset.id),null);assert.ok(demoAssetAccess(a,asset.id));assert.throws(()=>op(a,'sceneDraft',{id:'hangzhou',settings:{...settings,nightAssetId:'11111111-1111-4111-8111-111111111111'},expectedRevision:5}),/不存在/);
 op(a,'sceneDraft',{id:'hangzhou',settings:{...settings,nightAssetId:asset.id},expectedRevision:5});for(const action of ['assetStatus','assetDelete'])assert.throws(()=>op(a,action,{id:asset.id,active:false,expectedRevision:1}),/引用/);
 op(a,'scenePublish',{id:'hangzhou',expectedRevision:6});assert.equal(op(a,'publicScenes').scenes[0].nightSrc,asset.src);op(a,'sceneReset',{id:'hangzhou',expectedRevision:7});op(a,'assetStatus',{id:asset.id,active:false,expectedRevision:1});assert.equal(demoAssetAccess(a,asset.id),null);op(a,'assetDelete',{id:asset.id,expectedRevision:2});assert.ok(!op(a,'assets').items.some((v:OperationsAsset)=>v.id===asset.id));assert.ok(!JSON.stringify(op(a,'audits')).includes(a));
});
test('settings reject NaN, unsafe URLs, invalid windows and unreasonable values before saving',()=>{
 for(const patch of [{motionIntensity:NaN},{motionIntensity:1.1},{nightAssetId:'https://evil.invalid/pic'},{theme:'unknown'},{startsAt:'2030-01-02T00:00:00Z',endsAt:'2030-01-01T00:00:00Z'}])assert.throws(()=>op(a,'sceneDraft',{id:'hangzhou',settings:{...settings,...patch},expectedRevision:8}));
});
