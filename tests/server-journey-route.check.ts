import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { GET, POST } from '../src/app/api/app/route';
import { demoStore } from '../src/lib/server/demo';
const dir=mkdtempSync(join(tmpdir(),'planet-journey-route-'));process.env.DEMO_DB_PATH=join(dir,'isolated.sqlite');process.env.APP_MODE='demo';process.env.APP_ORIGIN='http://127.0.0.1:39999';
const origin=process.env.APP_ORIGIN;
async function call(action:string,data:Record<string,unknown>={},method='GET',cookie='',override:Record<string,string>={}) {
 const req=new NextRequest(method==='GET'?`${origin}/api/app?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}`:`${origin}/api/app`,{method,headers:{...(cookie?{cookie}:{}),...(method==='POST'?{origin,'content-type':'application/json','x-requested-with':'inspiration-planet'}:{}),...override},body:method==='POST'?JSON.stringify({action,...data}):undefined});
 const res=await (method==='GET'?GET:POST)(req);return {res,data:await res.json()};
}
after(()=>{demoStore.db().close();rmSync(dir,{recursive:true,force:true});});
test('journey route preserves GET/POST separation, rejects cross-origin writes and never issues read identity cookies',async()=>{
 const empty=await call('journey');assert.equal(empty.res.status,200);assert.equal(empty.res.headers.get('set-cookie'),null);assert.equal(empty.data.identityKey,null);assert.match(empty.res.headers.get('cache-control')??'',/private, no-store/);
 for(const action of ['bookmarkSet','bookmarkImport','profileSet','visitCity','keepWish','encounter'])assert.equal((await call(action)).res.status,405);
 assert.equal((await call('journey',{},'POST')).res.status,405);
 assert.equal((await call('profileSet',{patch:{sceneId:'huaian'}},'POST','',{origin:'https://attacker.invalid'})).res.status,403);
 assert.equal((await call('profileSet',{patch:{sceneId:'huaian'}},'POST','',{'x-requested-with':''})).res.status,403);
});
test('journey route derives actor only from server cookie, opaque identity survives subsequent reads, first encounter works without publishing',async()=>{
 const saved=await call('profileSet',{patch:{sceneId:'huaian'},actor:'forged',scope:'forged'},'POST');assert.equal(saved.res.status,200);assert.equal(saved.data.profile.sceneId,'huaian');
 const cookie=saved.res.headers.get('set-cookie')!.split(';')[0];assert.match(saved.res.headers.get('set-cookie')!,/HttpOnly/);assert.equal(saved.data.identityKey.includes(cookie.split('=')[1]),false);
 const reloaded=await call('journey',{},'GET',cookie);assert.deepEqual(reloaded.data,saved.data);assert.equal(reloaded.res.headers.get('set-cookie'),null);
 assert.equal((await call('journey')).data.profile.sceneId,'beijing');assert.equal((await call('journey')).data.identityKey,null);
 const met=await call('encounter',{locale:'zh-CN',excludeIds:[]},'POST');assert.equal(met.res.status,200);assert.ok(met.data.idea);assert.equal(met.data.idea.example,true);assert.equal(met.data.languageMatched,true);assert.equal('owner' in met.data.idea,false);
 const noPublished=await call('mine',{},'GET',met.res.headers.get('set-cookie')!.split(';')[0]);assert.deepEqual(noPublished.data,[]);
});
