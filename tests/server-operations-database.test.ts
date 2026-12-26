import { before,after,test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { SCENE_CATALOG, BUILTIN_ASSETS } from '../src/lib/server/operations-common';
import { findLocation } from '../src/lib/locations';
const db=new PGlite();
const admin='00000000-0000-4000-8000-000000000001',alice='00000000-0000-4000-8000-000000000002',otherAdmin='00000000-0000-4000-8000-000000000003';
async function value(sql:string,args:any[]=[]){return(await db.query<{value:any}>(sql,args)).rows[0]?.value;}
const read=(actor:string|null,action:string,data:any={})=>value('select public.app_operations_read($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
const write=(actor:string,action:string,data:any={})=>value('select public.app_operations_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
const mutate=(actor:string,action:string,data:any={})=>value('select public.app_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
const settings={nightAssetId:null,dayAssetId:null,theme:'warm',motionIntensity:.6,startsAt:null,endsAt:null};
const assetId='00000000-0000-4000-8000-000000000090';
before(async()=>{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,created_at timestamptz default now());create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 await db.exec(`create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id text primary key,bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated;grant select,insert,update,delete on storage.objects to anon,authenticated;create policy existing_broad_policy on storage.objects for all to anon,authenticated using(true) with check(true);`);
 for(const id of [admin,alice,otherAdmin])await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[id,`${id}@example.invalid`]);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 await db.query('insert into private.admins values($1),($2)',[admin,otherAdmin]);
});
after(()=>db.close());
test('operations private tables and actor RPCs reject ordinary roles; all DTOs redact email',async()=>{
 for(const role of ['anon','authenticated']){await db.exec(`set role ${role}`);try{await assert.rejects(read(admin,'overview'),/permission denied/);await assert.rejects(write(admin,'userStatus',{}),/permission denied/);for(const table of ['operations_suspensions','operations_assets','operations_scenes','operations_audits'])await assert.rejects(db.exec(`select * from private.${table}`),/permission denied/);await assert.rejects(db.exec(`select private.mutate_before_operations('${alice}','react','{}')`),/permission denied/);}finally{await db.exec('reset role');}}
 await assert.rejects(read(alice,'users'),/管理员/);const users=await read(admin,'users');assert.equal(users.items.length,3);assert.doesNotMatch(JSON.stringify(users),/@example.invalid|email"/);assert.equal(users.items.find((u:any)=>u.id===admin).isSelf,true);
});
test('suspension blocks direct app RPC, cannot suspend self/admin, expires and restores, rejects stale revision',async()=>{
 for(const id of [admin,otherAdmin])await assert.rejects(write(admin,'userStatus',{id,suspended:true,until:null,reason:'',expectedRevision:0}),/自己及管理员/);
 let u=await write(admin,'userStatus',{id:alice,suspended:true,until:null,reason:'复核期间暂停',expectedRevision:0});assert.equal(u.suspended,true);assert.equal(u.revision,1);
 await assert.rejects(mutate(alice,'publish',{}),/账号已停用/);await assert.rejects(mutate(alice,'readNotifications',{}),/账号已停用/);await assert.rejects(write(admin,'userStatus',{id:alice,suspended:false,until:null,expectedRevision:0}),/配置已更新/);
 await db.query("update private.operations_suspensions set until_at=now()-interval '1 second' where user_id=$1",[alice]);assert.equal(await value('select public.app_actor_active($1) value',[alice]),true);assert.equal((await read(admin,'users')).items.find((x:any)=>x.id===alice).suspended,false);
 u=await write(admin,'userStatus',{id:alice,suspended:false,until:null,expectedRevision:1});assert.equal(u.suspended,false);assert.equal(u.revision,2);
});
test('overview counts actual persisted records, 7 Shanghai dates, no fabricated views or samples',async()=>{
 const v=await read(admin,'overview');assert.equal(v.counts.users,3);assert.equal(v.counts.sampleIdeas,0);assert.equal(v.counts.ideas,0);assert.equal(v.days.length,7);assert.equal(v.days.reduce((n:number,d:any)=>n+d.users,0),3);assert.equal('views' in v.counts,false);
});
test('draft remains private, publish CAS and scheduled window gate public settings, reset returns defaults',async()=>{
 const initial=await read(admin,'scenes');assert.ok(initial.length>=20);assert.ok(initial.find((s:any)=>s.id==='hangzhou').defaults.dayAssetId.startsWith('builtin:'));
 await write(admin,'sceneDraft',{id:'hangzhou',settings,expectedRevision:0});assert.equal((await read(null,'publicScenes')).scenes.length,0);
 await assert.rejects(write(admin,'scenePublish',{id:'hangzhou',expectedRevision:0}),/配置已更新/);
 await write(admin,'scenePublish',{id:'hangzhou',expectedRevision:1});assert.equal((await read(null,'publicScenes')).scenes[0].theme,'warm');
 const future=new Date(Date.now()+3600000).toISOString();await write(admin,'sceneDraft',{id:'hangzhou',settings:{...settings,startsAt:future},expectedRevision:2});await write(admin,'scenePublish',{id:'hangzhou',expectedRevision:3});const p=await read(null,'publicScenes');assert.equal(p.scenes.length,0);assert.ok(p.nextChangeAt);
 await write(admin,'sceneReset',{id:'hangzhou',expectedRevision:4});assert.equal((await read(null,'publicScenes')).nextChangeAt,null);
 await assert.rejects(write(admin,'sceneDraft',{id:'hangzhou',settings:{...settings,motionIntensity:2},expectedRevision:5}),/强度/);
});
test('uploads must be registered, drafts/public references protect assets, hidden bytes remain inaccessible',async()=>{
 const a=await write(admin,'assetRegister',{id:assetId,label:'独立测试素材',source:'自制测试夹具',src:`/api/operations/assets/${assetId}`,mime:'image/webp',width:800,height:600,bytes:1000});assert.equal(a.builtin,false);
 assert.equal(await read(null,'assetAccess',{id:assetId}),null);assert.ok(await read(admin,'assetAccess',{id:assetId}));
 await write(admin,'sceneDraft',{id:'hangzhou',settings:{...settings,nightAssetId:assetId},expectedRevision:5});await assert.rejects(write(admin,'assetStatus',{id:assetId,active:false,expectedRevision:1}),/引用/);assert.equal(await read(alice,'assetAccess',{id:assetId}),null);
 await write(admin,'scenePublish',{id:'hangzhou',expectedRevision:6});assert.ok(await read(null,'assetAccess',{id:assetId}));await assert.rejects(write(admin,'assetDelete',{id:assetId,expectedRevision:1}),/引用/);
 await write(admin,'sceneReset',{id:'hangzhou',expectedRevision:7});await write(admin,'assetStatus',{id:assetId,active:false,expectedRevision:1});assert.equal(await read(admin,'assetAccess',{id:assetId}),null);
 await write(admin,'assetDelete',{id:assetId,expectedRevision:2});assert.equal((await read(admin,'assets')).items.some((a:any)=>a.id===assetId),false);assert.ok((await read(admin,'audits')).items.some((a:any)=>a.action==='assetDelete'));
});

test('private Storage bucket remains inaccessible under an existing broad client policy; service role RPC still works',async()=>{
 const bucket=await value("select public value from storage.buckets where id='planet-scene-assets'");assert.equal(bucket,false);await db.exec("insert into storage.objects values('private-image','planet-scene-assets'),('other-image','other-bucket')");
 for(const role of ['anon','authenticated']){await db.exec(`set role ${role}`);try{const rows=(await db.query('select id from storage.objects')).rows;assert.deepEqual(rows,[{id:'other-image'}]);await assert.rejects(db.exec("insert into storage.objects values('forged','planet-scene-assets')"),/row-level security/);await assert.rejects(db.exec("update storage.objects set bucket_id='planet-scene-assets' where id='other-image'"),/row-level security/);}finally{await db.exec('reset role');}}
 await db.exec('set role service_role');try{assert.equal((await read(admin,'overview')).mode,'live');await assert.rejects(db.exec('select * from private.operations_suspensions'),/permission denied/);}finally{await db.exec('reset role');}
});

test('world city extension registers all new scenes and paginated assets without changing saved publications',async()=>{
 const cityIds=['abu-dhabi','vancouver','xiamen','toronto','buenos-aires','sao-paulo','mexico-city','cairo','cape-town','dubai','mumbai','rome','barcelona','berlin','amsterdam','istanbul','helsinki','seoul','bangkok','taipei','kuala-lumpur','hanoi','jakarta','manila',"nanjing","suzhou","shenyang","harbin","edinburgh","manchester","los-angeles","chicago","boston","lisbon","athens","auckland","huaian"];
 const scenes=await read(admin,'scenes');assert.equal(scenes.length,SCENE_CATALOG.length);
 assert.deepEqual(scenes.map((s:any)=>s.id).sort(),SCENE_CATALOG.map(s=>s.id).sort(),'hosted registry must match the application catalog');
 const assets:any[]=[];let cursor:string|null=null;
 do{const page=await read(admin,'assets',cursor?{cursor}:{});assets.push(...page.items);cursor=page.nextCursor;}while(cursor);
 const builtins=assets.filter(a=>a.builtin);assert.equal(builtins.length,BUILTIN_ASSETS.length);assert.equal(new Set(builtins.map(a=>a.id)).size,BUILTIN_ASSETS.length);
 assert.deepEqual(builtins.map(a=>({id:a.id,label:a.label,src:a.src})).sort((a,b)=>a.id.localeCompare(b.id)),BUILTIN_ASSETS.map(a=>({id:a.id,label:a.label,src:a.src})).sort((a,b)=>a.id.localeCompare(b.id)),'hosted built-in records must match demo IDs, labels and paths');
 for(const id of cityIds){
  const scene=scenes.find((s:any)=>s.id===id);assert.ok(scene,id);assert.equal(scene.defaults.nightAssetId,`builtin:${id}.webp`);assert.equal(scene.defaults.dayAssetId,`builtin:${id}-day.webp`);
  const choice={...settings,nightAssetId:scene.defaults.nightAssetId,dayAssetId:scene.defaults.dayAssetId};
  for(const assetId of [choice.nightAssetId,choice.dayAssetId])assert.ok(builtins.some(a=>a.id===assetId&&a.active),assetId);
  await write(admin,'sceneDraft',{id,settings:choice,expectedRevision:0});await write(admin,'scenePublish',{id,expectedRevision:1});
  const live=(await read(null,'publicScenes')).scenes.find((s:any)=>s.id===id);assert.equal(live.nightSrc,`/assets/cities/${id}.webp`);assert.equal(live.daySrc,`/assets/cities/${id}-day.webp`);
 }
 const preserved=await read(admin,'scenes'),published=await read(null,'publicScenes');
 for(const path of ['202610140009_world_city_operations.sql','202610150010_taipei_southeast_asia_operations.sql','202610150011_expansion_47_operations.sql','202610150012_huaian_operations.sql','202612190018_city_registry.sql']) { const migration=readFileSync(`supabase/migrations/${path}`,'utf8');await db.exec(migration);await db.exec(migration); }
 assert.deepEqual(await read(admin,'scenes'),preserved,'rerunning extension cannot erase settings, schedules, defaults or revision');
 assert.deepEqual((await read(null,'publicScenes')).scenes,published.scenes);
 assert.equal(await value('select count(*)::int value from private.operations_assets where builtin'),BUILTIN_ASSETS.length);
 for(const id of cityIds){await write(admin,'sceneReset',{id,expectedRevision:2});const scene=(await read(admin,'scenes')).find((s:any)=>s.id===id);assert.equal(scene.published,null);assert.equal(scene.draft,null);assert.equal(scene.defaults.nightAssetId,`builtin:${id}.webp`);}
});

test('new canonical city locations support hosted publication and preserve saved placement across migration replay',async()=>{
 const ids=['gb-edinburgh','gb-manchester','gr-athens','cn-huaian'];
 const published=[];
 for(const id of ids){
  const location=findLocation(id)!;assert.ok(location,id);
  const row=await value("select jsonb_build_object('id',id,'name',name,'country',country,'countryName',country_name,'lat',latitude,'lng',longitude,'level',level) value from private.locations where id=$1",[id]);
  assert.deepEqual(row,location,`${id}: hosted placement must match the application catalog`);
  const idea=await mutate(alice,'publish',{input:{type:'dream',body:'希望在这座城市遇见新的朋友',tags:['生活'],intent:'只是分享',consent:true,acceptsContact:false,locationId:id},idempotencyKey:`expansion-location-${id}`});
  assert.deepEqual(idea.location,location,`${id}: publish must pass its location foreign key and return the actual city`);
  published.push(idea.id);
 }
 const before=(await db.query('select id,location_id from private.ideas where id=any($1::uuid[]) order by id',[published])).rows;
 const locationsBefore=(await db.query('select * from private.locations order by id')).rows;
 for(const file of ['202610150011_expansion_47_operations.sql','202610150012_huaian_operations.sql','202612190018_city_registry.sql'])await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 assert.deepEqual((await db.query('select id,location_id from private.ideas where id=any($1::uuid[]) order by id',[published])).rows,before);
 assert.deepEqual((await db.query('select * from private.locations order by id')).rows,locationsBefore,'additive city migrations must preserve every existing location row');
});
