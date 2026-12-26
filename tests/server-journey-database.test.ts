import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { journeyCities } from '../src/lib/server/journey';
const db = new PGlite();
const alice='71000000-0000-4000-8000-000000000001',bob='71000000-0000-4000-8000-000000000002';
const chinese='72000000-0000-4000-8000-000000000001', english='72000000-0000-4000-8000-000000000002', pending='72000000-0000-4000-8000-000000000003', closed='72000000-0000-4000-8000-000000000004', realized='72000000-0000-4000-8000-000000000005';
const value=async(sql:string,args:unknown[]=[]) => (await db.query<{value:any}>(sql,args)).rows[0]?.value;
const read=(actor:string|null) => value('select public.app_journey_read($1) value',[actor]);
const write=(actor:string|null,action:string,data:unknown={}) => value('select public.app_journey_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
before(async()=>{
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,created_at timestamptz default now());
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 for(const id of [alice,bob]) await db.query('insert into auth.users(id,email) values($1,$2)',[id,`${id}@private.invalid`]);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 for(const [id,owner,body,status,enabled,progress] of [
  [chinese,bob,'我想给社区里的一位老人读书','approved',true,'seeking'],
  [english,bob,'I want to build a reading corner for our neighbourhood','approved',true,'seeking'],
  [pending,bob,'这一条还没有审核不能公开','pending',true,'seeking'],
  [closed,bob,'这个愿望已经关闭了回应','approved',false,'seeking'],
  [realized,alice,'我已经完成自己的第一本书','approved',true,'realized'],
 ]) await db.query('insert into private.ideas(id,owner_id,type,body,status,replies_enabled,progress,intent,published_at,location_id) values($1,$2,\'dream\',$3,$4,$5,$6,\'希望得到建议\',now(),\'cn-huaian\')',[id,owner,body,status,enabled,progress]);
});
after(()=>db.close());
test('read-only default never creates rows; city registry matches actual dedicated scenes',async()=>{
 const initial=await read(null);assert.equal(initial.identityKey,null);assert.deepEqual(initial.bookmarkIds,[]);assert.deepEqual(initial.visits,[]);
 await read(alice);assert.equal(await value('select count(*)::int value from private.journey_accounts'),0);
 const rows=(await db.query('select city_id "cityId",scene_id "sceneId" from private.journey_cities order by city_id')).rows;
 assert.deepEqual(rows,[...journeyCities].sort((a,b)=>a.cityId.localeCompare(b.cityId)));
});
test('client roles cannot forge an actor, access helpers or read any private journey table',async()=>{
 for(const role of ['anon','authenticated']) { await db.exec(`set role ${role}`);try {
  await assert.rejects(read(alice),/permission denied/);await assert.rejects(write(alice,'visitCity',{cityId:'cn-huaian'}),/permission denied/);
  for(const table of ['journey_cities','journey_accounts','journey_bookmarks','journey_visits','journey_keepsakes','journey_exposures']) await assert.rejects(db.exec(`select * from private.${table}`),/permission denied/);
 }finally{await db.exec('reset role');}}
 await assert.rejects(write(null,'visitCity',{cityId:'cn-huaian'}),/身份/);
});
test('bookmark imports accept only approved records, duplicate writes are idempotent, no cross-account state or emails leak',async()=>{
 const state=await write(alice,'bookmarkImport',{ids:[chinese,chinese,pending,'demo-01','ffffffff-ffff-ffff-ffff-ffffffffffff']});
 assert.deepEqual(state.bookmarkIds,[chinese]);assert.equal(state.revision,1);assert.equal(state.identityKey,alice);
 assert.equal((await write(alice,'bookmarkSet',{id:chinese,active:true})).revision,1);
 assert.deepEqual((await read(bob)).bookmarkIds,[]);assert.doesNotMatch(JSON.stringify(state),/private.invalid|owner_id|email/);
 await assert.rejects(write(alice,'bookmarkSet',{id:pending,active:true}),/停止公开/);
 await assert.rejects(write(alice,'bookmarkSet',{id:chinese,active:'yes'}),/格式/);
});
test('profile patches merge only known options; first city visit and memory are stable on retries',async()=>{
 await write(alice,'profileSet',{patch:{sceneId:'huaian'}});const first=await write(alice,'profileSet',{patch:{soundId:'stream',ornament:'moon'}});
 assert.deepEqual(first.profile,{sceneId:'huaian',soundId:'stream',ornament:'moon'});
 assert.equal((await write(alice,'profileSet',{patch:{soundId:'stream'}})).revision,first.revision);
 for(const patch of [{owner_id:bob},{sceneId:'missing'},{soundId:'url'},{ornament:null},{sceneId:{id:'huaian'}}])await assert.rejects(write(alice,'profileSet',{patch}),/无效|暂未开放/);
 const visit=await write(alice,'visitCity',{cityId:'cn-huaian'});const repeat=await write(alice,'visitCity',{cityId:'cn-huaian'});
 assert.deepEqual(repeat,visit);assert.equal(visit.visits.length,1);assert.equal(visit.keepsakes[0].kind,'city');
 await assert.rejects(write(alice,'visitCity',{cityId:'cn-unreleased'}),/暂未开放/);assert.equal((await read(bob)).visits.length,0);
});
test('cloud-island profiles persist only registered Christmas tracks and survive migration replay',async()=>{
 const before=await read(alice);
 await db.exec('set role service_role');
 try {
  for(const soundId of ['christmas','christmas-sleigh','christmas-snow']){
   const saved=await write(alice,'profileSet',{patch:{soundId}});
   assert.deepEqual(saved.profile,{...before.profile,soundId});
   assert.deepEqual((await read(alice)).profile,saved.profile);
   assert.equal((await write(alice,'profileSet',{patch:{soundId}})).revision,saved.revision);
  }
  await assert.rejects(write(alice,'profileSet',{patch:{soundId:'christmas-unknown'}}),/声音选项无效/);
 } finally { await db.exec('reset role'); }
 const saved=await read(alice);
 await db.exec(readFileSync('supabase/migrations/202612240019_christmas_music.sql','utf8'));
 assert.deepEqual(await read(alice),saved);
});
test('wish keepsakes require own approved realized wishes; retracted/private bodies immediately vanish even on read',async()=>{
 await assert.rejects(write(bob,'keepWish',{id:realized}),/自己已公开/);await assert.rejects(write(alice,'keepWish',{id:chinese}),/自己已公开/);
 const kept=await write(alice,'keepWish',{id:realized});assert.ok(kept.keepsakes.some((k:any)=>k.ideaId===realized));assert.deepEqual(await write(alice,'keepWish',{id:realized}),kept);
 await db.query("update private.ideas set status='withdrawn' where id=any($1::uuid[])",[[chinese,realized]]);
 const hidden=await read(alice);assert.deepEqual(hidden.bookmarkIds,[]);assert.equal(hidden.keepsakes.some((k:any)=>k.kind==='wish'),false);assert.doesNotMatch(JSON.stringify(hidden),/我已经完成自己的第一本书/);
 assert.equal(await value('select count(*)::int value from private.journey_bookmarks'),1,'read filters without deleting rows');
 await write(alice,'bookmarkSet',{id:chinese,active:false});assert.equal(await value('select count(*)::int value from private.journey_bookmarks'),0);
 await db.query("update private.ideas set status='approved' where id=$1",[chinese]);
});
test('encounter selects readable public open content, never self/hidden, avoids repeats and respects exclusions',async()=>{
 const first=await write(alice,'encounter',{locale:'zh-CN',excludeIds:[]});assert.equal(first.idea.id,chinese);assert.equal(first.languageMatched,true);assert.equal('owner_id' in first.idea,false);
 const en=await write(alice,'encounter',{locale:'en',excludeIds:[]});assert.equal(en.idea.id,english);assert.equal(en.languageMatched,true);
 const fallback=await write(alice,'encounter',{locale:'ja',excludeIds:[english]});assert.equal(fallback.idea.id,chinese);assert.equal(fallback.languageMatched,false);
 assert.deepEqual(await write(alice,'encounter',{locale:'en',excludeIds:[chinese,english]}),{idea:null,languageMatched:false});
 assert.deepEqual(await write(bob,'encounter',{locale:'en',excludeIds:[]}),{idea:null,languageMatched:false});
 assert.equal(await value('select count(*)::int value from private.journey_exposures where user_id=$1',[bob]),0);
 await assert.rejects(write(alice,'encounter',{locale:'invalid',excludeIds:[]}),/语言/);
 await assert.rejects(write(alice,'encounter',{locale:'en',excludeIds:Array(201).fill(chinese)}),/过长/);
});
test('encounter gives unseen unanswered content a turn; suspension blocks writes but preserves private reads',async()=>{
 const fresh='72000000-0000-4000-8000-000000000006';await db.query("insert into private.ideas(id,owner_id,type,body,status,replies_enabled,progress,intent,published_at) values($1,$2,'dream','我想让没有人回应的愿望被看到','approved',true,'seeking','希望得到建议',now())",[fresh,bob]);
 assert.equal((await write(alice,'encounter',{locale:'zh-CN',excludeIds:[]})).idea.id,fresh);
 await db.query('insert into private.operations_suspensions(user_id,suspended) values($1,true)',[alice]);
 await assert.rejects(write(alice,'bookmarkSet',{id:fresh,active:true}),/账号已停用/);assert.equal((await read(alice)).profile.sceneId,'huaian');
 await db.query('delete from private.operations_suspensions where user_id=$1',[alice]);
 const before=await read(alice);await db.exec(readFileSync('supabase/migrations/202610150013_journey.sql','utf8'));assert.deepEqual(await read(alice),before,'additive migration replay preserves user data');
});

test('private journey RLS still hides all rows after accidental client table grants, and no malformed RPC creates an account',async()=>{
 await assert.rejects(value('select public.app_journey_mutate($1,null,\'{}\'::jsonb) value',[bob]),/未知/);
 await assert.rejects(value('select public.app_journey_mutate($1,\'visitCity\',null) value',[bob]),/格式/);
 assert.equal(await value('select count(*)::int value from private.journey_accounts where user_id=$1',[bob]),0);
 await db.exec('grant usage on schema private to authenticated;grant select,insert,update,delete on private.journey_bookmarks,private.journey_accounts,private.journey_visits,private.journey_keepsakes,private.journey_exposures to authenticated;set role authenticated');
 try {
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[alice]);
  for(const table of ['journey_bookmarks','journey_accounts','journey_visits','journey_keepsakes','journey_exposures'])assert.deepEqual((await db.query(`select * from private.${table}`)).rows,[]);
  await assert.rejects(db.query('insert into private.journey_visits(user_id,city_id) values($1,\'cn-beijing\')',[bob]),/row-level security/);
  assert.deepEqual((await db.query("update private.journey_accounts set profile='{}' returning user_id")).rows,[]);
 }finally{await db.exec('reset role;revoke usage on schema private from authenticated;revoke select,insert,update,delete on private.journey_bookmarks,private.journey_accounts,private.journey_visits,private.journey_keepsakes,private.journey_exposures from authenticated');}
 assert.equal((await read(alice)).profile.sceneId,'huaian');
});

test('bounded imports cannot exceed 500 bookmarks or evict previous choices, and repeated saves at capacity remain harmless',async()=>{
 const ids=Array.from({length:501},(_,n)=>`73000000-0000-4000-8000-${String(n).padStart(12,'0')}`);
 for(const id of ids)await db.query("insert into private.ideas(id,owner_id,type,body,status,intent,published_at) values($1,$2,'dream','用于容量边界的独立测试愿望','approved','只是分享',now())",[id,alice]);
 for(let i=0;i<ids.length;i+=200)await write(bob,'bookmarkImport',{ids:ids.slice(i,i+200)});
 const full=await read(bob);assert.equal(full.bookmarkIds.length,500);assert.ok(ids.slice(0,400).every(id=>full.bookmarkIds.includes(id)));
 const overflow=ids.find(id=>!full.bookmarkIds.includes(id))!;
 await assert.rejects(write(bob,'bookmarkSet',{id:overflow,active:true}),/500/);
 assert.deepEqual(await write(bob,'bookmarkSet',{id:full.bookmarkIds[0],active:true}),full);
 assert.deepEqual(await read(bob),full);
});
