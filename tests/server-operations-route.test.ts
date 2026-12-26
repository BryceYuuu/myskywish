import {before,after,test}from'node:test';import assert from'node:assert/strict';import Module,{createRequire}from'node:module';import{mkdtempSync,rmSync,existsSync}from'node:fs';import{tmpdir}from'node:os';import{join,resolve}from'node:path';import{NextRequest}from'next/server';import sharp from'sharp';import{demoHandle,demoStore}from'../src/lib/server/demo';
const dir=mkdtempSync(join(tmpdir(),'planet-operations-route-'));process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');process.env.APP_MODE='demo';process.env.APP_ORIGIN='http://127.0.0.1:3002';const scope='3'.repeat(64);const origin=process.env.APP_ORIGIN;
let route:typeof import('../src/app/api/operations/route');let upload:typeof import('../src/app/api/operations/upload/route');let assetRoute:typeof import('../src/app/api/operations/assets/[id]/route');
before(async()=>{const require=createRequire(resolve('package.json')),guard=require.resolve('server-only'),previous=require.cache[guard],noop=new Module(guard);noop.exports={};noop.loaded=true;require.cache[guard]=noop;try{route=await import('../src/app/api/operations/route');upload=await import('../src/app/api/operations/upload/route');assetRoute=await import('../src/app/api/operations/assets/[id]/route');}finally{if(previous)require.cache[guard]=previous;else delete require.cache[guard];}demoHandle(scope,'demoAdmin',{});});
after(()=>{demoStore.db().close();rmSync(dir,{recursive:true,force:true});});
const headers={'Content-Type':'application/json','X-Requested-With':'inspiration-planet',Origin:origin,Cookie:`planet_demo_session=${scope}`};
const get=(action:string,cookie=true)=>route.GET(new NextRequest(`${origin}/api/operations?action=${action}`,{headers:cookie?{Cookie:headers.Cookie}:{}}));
const post=(data:unknown,h:Record<string,string>=headers)=>route.POST(new NextRequest(`${origin}/api/operations`,{method:'POST',headers:h,body:JSON.stringify(data)}));
test('HTTP gate rejects anonymous admin queries, missing/wrong Origin and method; public settings need no identity',async()=>{
 assert.equal((await get('overview',false)).status,403);assert.equal((await get('readiness',false)).status,403);assert.equal((await get('publicScenes',false)).status,200);assert.equal((await get('userStatus')).status,405);
 for(const h of [{...headers,Origin:'https://other.invalid'},{...headers,'X-Requested-With':''}])assert.equal((await post({action:'sceneReset',id:'hangzhou',expectedRevision:0},h)).status,403);
 const body=await(await get('readiness')).text();assert.doesNotMatch(body,new RegExp(scope));assert.equal((await get('overview')).status,200);
});
test('HTTP draft stays private, version conflict is 409, oversized JSON has 413',async()=>{
 const data={action:'sceneDraft',id:'hangzhou',expectedRevision:0,settings:{nightAssetId:null,dayAssetId:null,theme:'cool',motionIntensity:.5,startsAt:null,endsAt:null}};assert.equal((await post(data)).status,200);assert.equal((await(await get('publicScenes')).json()).scenes.length,0);assert.equal((await post({...data,action:'scenePublish',expectedRevision:0})).status,409);assert.equal((await post({...data,action:'scenePublish',expectedRevision:1})).status,200);assert.equal((await post({action:'sceneDraft',padding:'x'.repeat(21000)})).status,413);
});
test('HTTP multipart authenticates and re-encodes; private image proxy rejects cross-scope and unregistered IDs',async()=>{
 const input=await sharp({create:{width:320,height:280,channels:3,background:'#c1d2e3'}}).png().toBuffer();const form=new FormData();form.set('file',new File([input],'city.png',{type:'image/png'}));form.set('label','上传测试');form.set('source','自制测试素材');
 const denied=await upload.POST(new NextRequest(`${origin}/api/operations/upload`,{method:'POST',headers:{Origin:origin,'X-Requested-With':'inspiration-planet'},body:form}));assert.equal(denied.status,403);
 const response=await upload.POST(new NextRequest(`${origin}/api/operations/upload`,{method:'POST',headers:{Origin:origin,'X-Requested-With':'inspiration-planet',Cookie:headers.Cookie},body:form}));assert.equal(response.status,201,await response.clone().text());const asset=await response.json();assert.equal(asset.mime,'image/webp');assert.equal(asset.source,'自制测试素材');
 const request=(cookie:string)=>new NextRequest(origin+asset.src,{headers:{Cookie:cookie}});const params={params:Promise.resolve({id:asset.id})};const own=await assetRoute.GET(request(headers.Cookie),params);assert.equal(own.status,200);assert.equal((await sharp(Buffer.from(await own.arrayBuffer())).metadata()).format,'webp');assert.equal((await assetRoute.GET(request(`planet_demo_session=${'4'.repeat(64)}`),params)).status,404);
 demoStore.db().prepare('UPDATE sessions SET admin=0 WHERE id=?').run(scope);assert.equal((await assetRoute.GET(request(headers.Cookie),params)).status,404);demoStore.db().prepare('UPDATE sessions SET admin=1 WHERE id=?').run(scope);
 const path=join(dir,'operation-assets',scope,asset.id+'.webp');assert.ok(existsSync(path));assert.equal((await post({action:'assetDelete',id:asset.id,expectedRevision:1})).status,200);assert.equal(existsSync(path),false);assert.equal((await assetRoute.GET(request(headers.Cookie),params)).status,404);
});

test('upload validates the declared limit before reading and accepts exactly one file and two metadata fields', async () => {
 const url = origin + '/api/operations/upload';
 const request = new NextRequest(url, {
   method: 'POST', body: 'unused',
   headers: { ...headers, 'Content-Type': 'multipart/form-data; boundary=upload', 'Content-Length': String(5 * 1024 * 1024 + 16_385) },
 });
 assert.equal((await upload.POST(request)).status, 413);
 assert.equal(request.bodyUsed, false);
 const form = new FormData();
 form.set('file', new File(['fixture'], 'scene.png', { type: 'image/png' }));
 form.set('label', '测试');
 form.set('source', '自制');
 form.append('label', '重复');
 const input = new NextRequest(url, { method: 'POST', headers: {
   Origin: origin, 'X-Requested-With': 'inspiration-planet', Cookie: headers.Cookie,
 }, body: form });
 const response = await upload.POST(input);
 assert.equal(response.status, 400);
 assert.equal((await response.json()).error, '请求格式不正确');
});
