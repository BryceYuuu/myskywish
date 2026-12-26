import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isPublicNetworkAddress, resolvePlacement } from '../src/lib/server/placement';
import { publicationInput, validateInput } from '../src/lib/server/common';
import { demoHandle as rawDemoHandle, demoSession } from '../src/lib/server/demo';
import type { OwnIdea } from '../src/lib/types';
const configured={GEOIP_PROVIDER:'vercel',VERCEL:'1',VERCEL_ENV:'production'};
const geoHeaders={'x-vercel-forwarded-for':'8.8.8.8','x-vercel-ip-country':'CN','x-vercel-ip-latitude':'31.23','x-vercel-ip-longitude':'121.47'};
const input={type:'dream',body:'我想把家乡正在消失的方言录下来，留给以后的小孩听。',tags:[],intent:'只是分享',acceptsContact:false,consent:true,title:'不能使用的自选标题',nickname:'不能使用的自选昵称',locationId:'cn-beijing'};
const req=(headers:Record<string,string>=geoHeaders,url='https://planet.example.test/api/app')=>new Request(url,{headers});
const dir=mkdtempSync(join(tmpdir(),'planet-placement-'));
process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');
after(()=>rmSync(dir,{recursive:true,force:true}));
function withConfig<T>(fn:()=>T){const original={...process.env};Object.assign(process.env,configured);try{return fn();}finally{for(const key of Object.keys(process.env))if(!(key in original))delete process.env[key];Object.assign(process.env,original);}}
test('forged geo headers are ignored without explicit provider and real deployment configuration',()=>{
 for(const env of [{},{GEOIP_PROVIDER:'vercel'},{...configured,VERCEL:'0'},{...configured,VERCEL_ENV:'development'}])assert.equal(resolvePlacement(req(),env).location,null);
 const arbitrary=req({'x-forwarded-for':'8.8.8.8','cf-ipcountry':'CN','x-vercel-ip-country':'CN'});
 assert.equal(resolvePlacement(arbitrary,configured).source,'unavailable');
});
test('private, loopback, link-local, documentation and multicast addresses never produce placement',()=>{
 for(const ip of ['127.0.0.1','10.1.2.3','172.31.0.1','192.168.0.1','169.254.1.1','100.64.0.1','192.0.2.1','203.0.113.7','224.0.0.1','::1','fc00::1','fe80::1','2001:db8::1','::ffff:127.0.0.1','::ffff:7f00:1','8.8.8.8, 127.0.0.1']){
  assert.equal(isPublicNetworkAddress(ip),false,ip);
  assert.equal(resolvePlacement(req({...geoHeaders,'x-vercel-forwarded-for':ip}),configured).location,null,ip);
 }
 assert.equal(resolvePlacement(req(geoHeaders,'http://127.0.0.1:3000/api/app'),configured).location,null);
 assert.equal(resolvePlacement(req(geoHeaders,'http://localhost:3000/api/app'),configured).location,null);
 assert.equal(isPublicNetworkAddress('2606:4700:4700::1111'),true);
});
test('trusted provider resolves maintained regional representatives and never returns raw IP or edge coordinates',()=>{
 const resolved=resolvePlacement(req(),configured);
 assert.equal(resolved.source,'ip'); assert.equal(resolved.location?.id,'cn-shanghai');
 assert.notEqual(resolved.location?.lat,31.23);assert.notEqual(resolved.location?.lng,121.47);
 assert.equal(JSON.stringify(resolved).includes('8.8.8.8'),false);
 assert.equal(resolvePlacement(req({...geoHeaders,'x-vercel-ip-latitude':'NaN'}),configured).location?.id,'country-CN');
 assert.equal(resolvePlacement(req({...geoHeaders,'x-vercel-ip-latitude':'0','x-vercel-ip-longitude':'0'}),configured).location?.id,'country-CN');
 assert.equal(resolvePlacement(req({...geoHeaders,'x-vercel-ip-country':'XX'}),configured).location,null);
});
test('placement preview does not create identity, client title cannot control publication, and optional nickname is accepted',()=>withConfig(()=>{
 const scope='c'.repeat(64);assert.equal(demoSession(scope).authenticated,false);
 resolvePlacement(req());assert.equal(demoSession(scope).authenticated,false);
 const {locationId:_chosen,...unplaced}=input;
 const normalized=publicationInput(unplaced,req());
 assert.equal(normalized.locationId,'cn-shanghai');assert.equal(normalized.title,Array.from(input.body).slice(0,28).join(''));assert.equal(normalized.nickname,input.nickname);
 assert.equal(publicationInput({...unplaced,nickname:''},req()).nickname,'一位点灯的人');
 const created=demoHandle(scope,'publish',{input:unplaced,idempotencyKey:'placement-publish-01'},req()) as OwnIdea;
 assert.equal(created.location?.id,'cn-shanghai');assert.notEqual(created.title,input.title);assert.equal(created.nickname,input.nickname);
 const edited=demoHandle(scope,'edit',{id:created.id,input:{...input,body:'编辑后仍然保留原来的地区，即便作者已经换了网络出口。',locationId:'jp-tokyo',nickname:'新署名'}},req({...geoHeaders,'x-vercel-ip-country':'JP'})) as OwnIdea;
 assert.equal(edited.location?.id,'cn-shanghai'); assert.equal(edited.nickname,'新署名');
 assert.equal(edited.title,Array.from(edited.body).slice(0,28).join(''));
}));
test('unrecognized placement does not block publication',()=>{
 const {locationId:_chosen,...unplaced}=input;
 const created=demoHandle('d'.repeat(64),'publish',{input:unplaced,idempotencyKey:'unavailable-publish-1'},req()) as OwnIdea;
 assert.equal(created.location,null);assert.equal(created.status,'pending');
 assert.equal(publicationInput(unplaced).locationId,undefined);
});
test('an author may name a city from the fixed list; nothing finer or invented is accepted',()=>withConfig(()=>{
 assert.equal(publicationInput(input,req()).locationId,'cn-beijing'); // the choice wins over network placement
 assert.equal(publicationInput({...input,locationId:''},req()).locationId,'cn-shanghai');
 for(const locationId of ['invented-precise-home','country-CN',42,{lat:31.2,lng:121.5}])assert.throws(()=>publicationInput({...input,locationId},req()),/请选择有效的城市/);
 const created=demoHandle('e'.repeat(64),'publish',{input:{...input,locationId:'cn-nanjing'},idempotencyKey:'chosen-city-publish-1'},req()) as OwnIdea;
 assert.equal(created.location?.id,'cn-nanjing');
 const edited=demoHandle('e'.repeat(64),'edit',{id:created.id,input:{...input,body:'编辑以后，灯笼仍然留在作者当初选择的城市里。',locationId:'cn-beijing'}},req()) as OwnIdea;
 assert.equal(edited.location?.id,'cn-nanjing'); // editing never moves a lantern
}));
test('tags fall back to shared inference while explicit valid selections are preserved',()=>{
 assert.deepEqual(validateInput(input).tags,['艺术']);
 assert.deepEqual(validateInput({...input,tags:undefined}).tags,['艺术']);
 assert.deepEqual(validateInput({...input,tags:['教育']}).tags,['教育']);
});

function demoHandle(scope:string,action:string,data:Record<string,unknown>,request?:Request):unknown {if(action==='moderate'&&data.target==='idea'&&data.expectedRevision===undefined){try{const queue=rawDemoHandle(scope,'admin',{}) as {ideas:{id:string;revision?:number}[]};data={...data,expectedRevision:queue.ideas.find(v=>v.id===data.id)?.revision};}catch{}}return rawDemoHandle(scope,action,data,request);}
