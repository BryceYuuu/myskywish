import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// PGlite runs PostgreSQL, including real grants, RLS, PL/pgSQL, constraints and transactions.
// Minimal auth fixture replaces hosted Supabase Auth. This does not claim to test Auth/SMTP/PostgREST.
const db = new PGlite();
const owner = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const admin = '10000000-0000-4000-8000-000000000003';
const input = { type: 'need', body: '每个月整理报销票据都要重复填好多遍，希望有人把这件事做简单。', title: '', nickname: '', tags: ['工作'], intent: '希望得到建议', acceptsContact: false, consent: true };
let ideaId: string;let communityReady=false;
async function mutate(actor: string, action: string, data: any): Promise<any> { if(communityReady&&['moderate','review'].includes(action)&&data.target==='idea'&&data.expectedRevision===undefined){const row=await db.query<{revision:number}>('select revision from private.ideas where id=$1',[data.id]);data={...data,expectedRevision:row.rows[0]?.revision};}const r = await db.query<{ value: any }>('select public.app_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]); return r.rows[0].value; }
async function asRole<T>(role: string, uid: string | null, fn: () => Promise<T>) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid || '']);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
    insert into auth.users values('${owner}',null,null),('${other}','helper@example.invalid',now()),('${admin}','admin@example.invalid',now());`);
  for (const migration of readdirSync('supabase/migrations').filter(name=>name.endsWith('.sql')).sort()) {
    if(migration==='202610100003_automatic_public_fields.sql') {
      await db.query("insert into private.ideas(id,owner_id,type,title,body,nickname,location_id,intent) values($1,$2,'idea','历史标题','这是一条旧版本留下的内容，需要在更新后保留历史昵称和地点。','历史昵称','cn-shanghai','只是分享')",['10000000-0000-4000-8000-000000000004',admin]);
    }
    if(migration==='202610100004_daily_ranking_and_dislikes.sql') {
      await db.query("insert into private.reactions(idea_id,user_id,kind) values($1,$2,'support')",['10000000-0000-4000-8000-000000000004',other]);
    }
    if(migration==='202610110005_wish_body_minimum.sql') {
      await assert.rejects(mutate(admin,'publish',{input:{...input,body:'想去看星星'},idempotencyKey:'before-body-upgrade'}),/ideas_body_check/);
    }
    await db.exec(readFileSync(`supabase/migrations/${migration}`,'utf8'));if(migration.includes('006_'))communityReady=true;
  }
  await db.query('insert into private.admins values($1)',[admin]);
});
after(async () => { await db.close(); });
test('migration executes and visitor cannot read any private table or mutation helper', async () => {
  await asRole('anon',null, async () => {
    for (const table of ['ideas','contact_preferences','contact_requests','reports','reactions','admins','mail_outbox','rate_limits','moderation_actions','submissions']) await assert.rejects(db.exec(`select * from private.${table}`),/permission denied/);
    await assert.rejects(mutate(owner,'publish',{input,idempotencyKey:'forged-key-000'}),/permission denied/);
    await assert.rejects(db.exec('select public.app_claim_mail()'),/permission denied/);
    assert.equal((await db.query('select * from public.public_ideas')).rows.length,0);
  });
});
test('anonymous identity publishes without email or location; pending is private; duplicate submit returns one row', async () => {
  const value = await mutate(owner,'publish',{ input,idempotencyKey:'publish-key-001' }); ideaId=value.id;
  assert.equal(value.status,'pending'); assert.equal(value.location,null); assert.equal(value.acceptsContact,false);
  assert.equal((await mutate(owner,'publish',{input,idempotencyKey:'publish-key-001'})).id,ideaId);
  await asRole('anon',null,async()=>assert.equal((await db.query('select * from public.public_ideas')).rows.length,0));
  await asRole('authenticated',owner,async()=>assert.equal((await db.query('select * from public.my_ideas()')).rows.length,1));
  await asRole('authenticated',other,async()=>{
    assert.equal((await db.query('select * from public.my_ideas()')).rows.length,0);
    await assert.rejects(db.exec('select * from private.ideas'),/permission denied/);
    await assert.rejects(mutate(other,'moderate',{target:'idea',id:ideaId,decision:'approve'}),/permission denied/);
  });
});
test('RLS still isolates owners after accidental read grant; authenticated users cannot write directly', async () => {
  await db.exec('grant usage on schema private to authenticated; grant select on private.ideas to authenticated');
  await asRole('authenticated',other,async()=>{ assert.equal((await db.query('select * from private.ideas')).rows.length,0); await assert.rejects(db.exec("update private.ideas set status='approved'"),/permission denied/); });
  await asRole('authenticated',owner,async()=>assert.equal((await db.query('select * from private.ideas')).rows.length,1));
  await db.exec('revoke usage on schema private from authenticated; revoke select on private.ideas from authenticated');
});
test('service mutation rechecks owner and admin; approval exposes only public DTO', async () => {
  await assert.rejects(mutate(other,'withdraw',{id:ideaId}),/只能管理/);
  await assert.rejects(mutate(owner,'moderate',{target:'idea',id:ideaId,decision:'approve'}),/管理员/);
  await mutate(admin,'moderate',{target:'idea',id:ideaId,decision:'approve'});
  await asRole('anon',null,async()=>{
    const row=(await db.query<{data:any}>('select data from public.public_ideas')).rows[0].data;
    assert.equal(row.id,ideaId); assert.ok(row.publishedAt);
    for(const key of ['owner_id','email','status','rejectionReason','createdAt']) assert.equal(key in row,false);
    assert.equal(JSON.stringify(row).includes('example.invalid'),false);
  });
});
test('reaction uniqueness, independent kinds and cancel are transactional and never negative', async () => {
  await Promise.all(Array.from({length:12},()=>mutate(other,'react',{id:ideaId,kind:'support',active:true})));
  assert.equal((await mutate(other,'react',{id:ideaId,kind:'support',active:true})).supports,1);
  assert.equal((await mutate(other,'react',{id:ideaId,kind:'same_need',active:true})).sameNeeds,1);
  await Promise.all(Array.from({length:12},()=>mutate(other,'react',{id:ideaId,kind:'support',active:false})));
  const result=await mutate(other,'react',{id:ideaId,kind:'support',active:false}); assert.equal(result.supports,0); assert.equal(result.sameNeeds,1);
});
test('type and tag constraints reject category mixing; unverified owner cannot accept contact', async () => {
  await assert.rejects(mutate(owner,'publish',{input:{...input,tags:['dream']},idempotencyKey:'wrong-tag-000'}),/check constraint/);
  await assert.rejects(mutate(owner,'publish',{input:{...input,type:'教育'},idempotencyKey:'wrong-type-00'}),/check constraint/);
  await assert.rejects(mutate(owner,'contactPreference',{id:ideaId,enabled:true}),/渠道已停用/);
  await assert.rejects(mutate(other,'contact',{id:ideaId,message:'我可以提供一些帮助和建议。',consent:true,idempotencyKey:'contact-key-0'}),/渠道已停用/);
});
test('legacy contact remains retired even after both users verify; new notification consent defaults false',async()=>{
 await db.query('update auth.users set email=$1,email_confirmed_at=now() where id=$2',['author@example.invalid',owner]);
 await assert.rejects(mutate(owner,'contactPreference',{id:ideaId,enabled:true}),/渠道已停用/);
 const pref=(await db.query<{value:any}>("select public.app_community_read($1,'notificationPreferences','{}') value",[owner])).rows[0].value;assert.equal(pref.emailNotifications,false);
 await mutate(owner,'notificationPreferencesSet',{enabled:true});
 await mutate(owner,'notificationPreferencesSet',{enabled:false});
});
test('retired worker cannot claim or recheck historical contact deliveries',async()=>{
 assert.equal((await db.query<{value:any}>('select public.app_claim_mail() value')).rows[0].value,null);
 assert.equal((await db.query<{value:boolean}>("select public.app_check_mail(gen_random_uuid(),gen_random_uuid(),'a','b') value")).rows[0].value,false);
 await assert.rejects(mutate(admin,'moderate',{target:'contact',id:ideaId,decision:'approve'}),/渠道已停用/);
});
test('editing removes public content; withdraw also cancels queued contact, reapproval preserves first publication time', async () => {
  const original=(await db.query<{published_at:string}>('select published_at from private.ideas where id=$1',[ideaId])).rows[0].published_at;
  await mutate(owner,'edit',{id:ideaId,input:{...input,body:'修改后的内容需要重新经过审核，再展示给其他人。',acceptsContact:true}});
  assert.equal((await db.query('select * from public.public_ideas')).rows.length,0);
  await asRole('authenticated',other,async()=>{ const contacts=(await db.query<{my_contacts:any}>('select * from public.my_contacts()')).rows; assert.ok(contacts.every(row=>row.my_contacts.ideaTitle==='内容已停止公开')); });
  await mutate(admin,'moderate',{target:'idea',id:ideaId,decision:'approve'});
  assert.equal(String((await db.query<{published_at:string}>('select published_at from private.ideas where id=$1',[ideaId])).rows[0].published_at),String(original));
  await mutate(owner,'withdraw',{id:ideaId});
  assert.equal((await db.query('select * from public.public_ideas')).rows.length,0);

  await assert.rejects(mutate(admin,'moderate',{target:'idea',id:ideaId,decision:'approve'}),/已撤回/);
  await assert.rejects(mutate(other,'react',{id:ideaId,kind:'support',active:true}),/停止公开/);
});
test('persistent rate counters increment beyond threshold instead of rolling back failed attempts', async () => {
  for(let n=1;n<=4;n++) assert.equal((await db.query<{value:number}>('select public.app_rate($1,2,3600) value',['test-rate'])).rows[0].value,n);
});

test('upgrade migration derives new titles, supports optional custom nicknames, and preserves original location', async()=>{
 const value=await mutate(admin,'edit',{id:'10000000-0000-4000-8000-000000000004',input:{...input,body:'修改正文以后，只更新由正文派生的标题，原来的地点和昵称不能改变。',title:'伪造标题',nickname:'林间看灯人',locationId:'cn-beijing'}});
 assert.equal(value.title,Array.from(value.body).slice(0,28).join(''));
 assert.equal(value.nickname,'林间看灯人'); assert.equal(value.location.id,'cn-shanghai');
 const fresh=await mutate(owner,'publish',{input:{...input,title:'伪造标题',nickname:'夜航船'},idempotencyKey:'derived-fields-001'});
 assert.equal(fresh.title,Array.from(input.body).slice(0,28).join('')); assert.equal(fresh.nickname,'夜航船');
 const anon=await mutate(owner,'publish',{input:{...input,title:'伪造标题',nickname:''},idempotencyKey:'derived-fields-002'});
 assert.equal(anon.nickname,'一位点灯的人');
 await mutate(admin,'review',{target:'idea',id:fresh.id,decision:'approve',reason:''});
 const namedReply=await mutate(other,'reply',{ideaId:fresh.id,body:'支持你的夜航船计划！',nickname:'渡口听风',idempotencyKey:'reply-nick-001'});
 assert.equal(namedReply.nickname,'渡口听风');
 const anonReply=await mutate(other,'reply',{ideaId:fresh.id,body:'匿名路过加油！',idempotencyKey:'reply-nick-002'});
 assert.equal(anonReply.nickname,'一位点灯的人');
});

async function isolated(fn:()=>Promise<void>) {
 await db.exec('begin'); try { await fn(); } finally { await db.exec('rollback'); }
}
async function rejectsInTransaction(fn:()=>Promise<unknown>,pattern:RegExp) {
 await db.exec('savepoint expected_failure');
 try { await assert.rejects(fn,pattern); } finally { await db.exec('rollback to savepoint expected_failure'); }
}
async function approvedFixture(id:string,type='need') {
 await db.query("insert into private.ideas(id,owner_id,type,title,body,nickname,intent,status,published_at) values($1,$2,$3,'数据库独立回归','这是一条数据库回归使用的测试内容，结束后回滚，不进入实际应用。','测试身份','只是分享','approved','2026-10-01T00:00:00Z')",[id,owner,type]);
}
async function rankingAt(date:string) {
 return (await db.query<{value:any}>('select private.daily_ranking_at($1::timestamptz) value',[date])).rows[0].value;
}

test('daily migration preserves legacy votes; public ranking has no demo rows or client clock; private helpers stay inaccessible',async()=>{
 const row=(await db.query<{activated_at:unknown}>('select activated_at from private.reactions where idea_id=$1',['10000000-0000-4000-8000-000000000004'])).rows[0];
 assert.equal(row.activated_at,null);
 for(const role of ['anon','authenticated','service_role']) await asRole(role,role==='authenticated'?other:null,async()=>{
  await assert.rejects(db.exec("select private.daily_ranking_at('2026-10-10'::timestamptz)"),/permission denied/);
  await assert.rejects(db.query("select private.mutate_before_daily($1,'react','{}')",[other]),/permission denied/);
  const value=(await db.query<{value:any}>('select public.daily_ranking() value')).rows[0].value;
  assert.deepEqual(value.items,[]);assert.equal(value.hasDemoBaseline,false);assert.equal(value.timeZone,'Asia/Shanghai');
  await assert.rejects(db.exec("select public.daily_ranking('2026-10-10')"),/does not exist/);
 });
 assert.equal((await db.query('select * from auth.users')).rows.length,3,'public ranking creates no identity');
});

test('live reactions enforce support/dislike exclusivity, independent same-need, repeat-safe timestamps and authoritative private state',async()=>isolated(async()=>{
 const id='20000000-0000-4000-8000-000000000001';await approvedFixture(id);
 await mutate(other,'react',{id,kind:'same_need',active:true});
 await mutate(other,'react',{id,kind:'support',active:true});
 await db.query("update private.reactions set activated_at='2026-01-01T00:00:00Z' where idea_id=$1 and kind='support'",[id]);
 for(let n=0;n<8;n++) await mutate(other,'react',{id,kind:'support',active:true});
 const oldDate=(await db.query<{value:string}>("select activated_at::text value from private.reactions where idea_id=$1 and kind='support'",[id])).rows[0].value;
 assert.match(oldDate,/2026-01-01/,'repeated active does not re-date an existing vote');
 let result=await mutate(other,'react',{id,kind:'dislike',active:true});
 assert.deepEqual(result,{supports:0,sameNeeds:1,dislikes:1,reactions:{support:false,same_need:true,dislike:true}});
 for(let n=0;n<8;n++)result=await mutate(other,'react',{id,kind:'dislike',active:true});assert.equal(result.dislikes,1);
 await rejectsInTransaction(()=>db.query("insert into private.reactions(idea_id,user_id,kind) values($1,$2,'support')",[id,other]),/unique constraint/);
 await asRole('authenticated',owner,async()=>assert.deepEqual((await db.query<{value:any}>('select public.my_reactions($1) value',[id])).rows[0].value,{support:false,same_need:false,dislike:false}));
 await asRole('authenticated',other,async()=>assert.deepEqual((await db.query<{value:any}>('select public.my_reactions($1) value',[id])).rows[0].value,result.reactions));
 const publicIdea=(await db.query<{data:any}>('select data from public.public_ideas where id=$1',[id])).rows[0].data;assert.equal(publicIdea.dislikes,1);
 result=await mutate(other,'react',{id,kind:'support',active:true});
 assert.deepEqual(result,{supports:1,sameNeeds:1,dislikes:0,reactions:{support:true,same_need:true,dislike:false}});
 for(let n=0;n<8;n++)await mutate(other,'react',{id,kind:'support',active:false});
 result=await mutate(other,'react',{id,kind:'same_need',active:false});assert.equal(result.supports+result.sameNeeds+result.dislikes,0);
 await rejectsInTransaction(()=>mutate(other,'react',{id,kind:'dislike',active:'true'}),/互动状态/);
 await rejectsInTransaction(()=>mutate(other,'react',{id,kind:'fake',active:true}),/互动类型/);
 await rejectsInTransaction(()=>mutate('20000000-0000-4000-8000-000000000099','react',{id,kind:'dislike',active:true}),/有效身份/);
 const nonNeed='20000000-0000-4000-8000-000000000002';await approvedFixture(nonNeed,'dream');
 await rejectsInTransaction(()=>mutate(other,'react',{id:nonNeed,kind:'same_need',active:true}),/只有需求/);
}));

test('live daily ranking uses Shanghai midnight with half-open bounds, excludes historical totals, and removes nonpublic DTOs',async()=>isolated(async()=>{
 const id='30000000-0000-4000-8000-000000000001',zero='30000000-0000-4000-8000-000000000002';
 await approvedFixture(id);await approvedFixture(zero);
 await db.query(`insert into private.reactions(idea_id,user_id,kind,activated_at) values
  ($1,$3,'support','2026-10-09T15:59:59.999Z'),
  ($1,$3,'same_need','2026-10-09T16:00:00Z'),
  ($1,$4,'support','2026-10-10T15:59:59.999Z'),
  ($1,$5,'dislike','2026-10-10T16:00:00Z'),
  ($2,$3,'support','2026-10-09T16:00:00Z'),
  ($2,$4,'dislike','2026-10-09T16:00:00Z')`,[id,zero,other,admin,owner]);
 const result=await rankingAt('2026-10-10T15:59:59.999Z');assert.equal(result.date,'2026-10-10');
 assert.equal(new Date(result.startsAt).toISOString(),'2026-10-09T16:00:00.000Z');assert.equal(new Date(result.endsAt).toISOString(),'2026-10-10T16:00:00.000Z');
 assert.equal(result.total,1);assert.equal(result.hasDemoBaseline,false);const top=result.items[0];
 assert.equal(top.idea.id,id);assert.equal(top.score,2);assert.equal(top.simulated,false);assert.equal(top.idea.example,false);
 assert.deepEqual(top.daily,{supports:1,sameNeeds:1,dislikes:0});assert.equal(top.idea.supports,2);assert.equal(top.idea.dislikes,1);
 for(const key of ['owner','owner_id','email','status','rejectionReason','createdAt'])assert.equal(key in top.idea,false);
 assert.equal((await rankingAt('2026-10-10T16:00:00Z')).date,'2026-10-11');assert.equal((await rankingAt('2026-10-10T16:00:00Z')).total,0);
 assert.equal((await rankingAt('2026-12-31T16:00:00Z')).date,'2027-01-01');
 for(const status of ['pending','rejected','removed','withdrawn']) {
  await db.query('update private.ideas set status=$1 where id=$2',[status,id]);
  assert.equal((await rankingAt('2026-10-10T00:00:00Z')).total,0);
  await rejectsInTransaction(()=>mutate(other,'react',{id,kind:'dislike',active:true}),/停止公开/);
 }
}));

test('live daily ranking caps at 50 with stable score, positive-count, publication and ID tie ordering',async()=>isolated(async()=>{
 const ids=Array.from({length:60},(_,index)=>`40000000-0000-4000-8000-${String(index).padStart(12,'0')}`);
 for(const id of ids){await approvedFixture(id);await db.query("insert into private.reactions(idea_id,user_id,kind,activated_at) values($1,$2,'support','2026-10-10T00:00:00Z')",[id,other]);}
 // Equal score, more positive interactions wins; then publication date; then ID.
 await db.query("insert into private.reactions(idea_id,user_id,kind,activated_at) values($1,$2,'same_need','2026-10-10T00:00:00Z'),($1,$3,'dislike','2026-10-10T00:00:00Z')",[ids[59],other,admin]);
 await db.query("update private.ideas set published_at='2026-10-09T00:00:00Z' where id=$1",[ids[58]]);
 const result=await rankingAt('2026-10-10T01:00:00Z');assert.equal(result.total,60);assert.equal(result.limit,50);assert.equal(result.items.length,50);
 assert.deepEqual(result.items.slice(0,4).map((item:any)=>item.idea.id),[ids[59],ids[58],ids[0],ids[1]]);
 assert.deepEqual(result.items.map((item:any)=>item.rank),Array.from({length:50},(_,index)=>index+1));
}));

test('wish body upgrade accepts five codepoints for publish/edit, keeps the 1000 cap, and preserves legacy data and unrelated constraints',async()=>isolated(async()=>{
 const legacy=(await db.query<{body:string}>('select body from private.ideas where id=$1',['10000000-0000-4000-8000-000000000004'])).rows[0];
 assert.equal(legacy.body,'修改正文以后，只更新由正文派生的标题，原来的地点和昵称不能改变。');
 for(const [index,body] of ['想去看星星','😀'.repeat(5),'e\u0301e\u0301x','😀'.repeat(1000)].entries()) {
  const value=await mutate(owner,'publish',{input:{...input,body},idempotencyKey:`minimum-five-${index}`});
  assert.equal(value.body,body);assert.equal(value.status,'pending');assert.equal(value.title,Array.from(body).slice(0,28).join(''));
  const edited=await mutate(owner,'edit',{id:value.id,input:{...input,body:'五个字愿望'}});assert.equal(edited.body,'五个字愿望');
  for(const invalid of ['四个字符','😀'.repeat(4),'字'.repeat(1001),'😀'.repeat(1001)])
   await rejectsInTransaction(()=>mutate(owner,'edit',{id:value.id,input:{...input,body:invalid}}),/ideas_body_check/);
  assert.equal((await db.query<{body:string}>('select body from private.ideas where id=$1',[value.id])).rows[0].body,'五个字愿望');
 }
 for(const [index,body] of ['四个字符','😀'.repeat(4),'字'.repeat(1001)].entries())
  await rejectsInTransaction(()=>mutate(owner,'publish',{input:{...input,body},idempotencyKey:`invalid-body-${index}`}),/ideas_body_check/);
 const constraints=(await db.query<{conname:string;definition:string}>("select conname,pg_get_constraintdef(oid) definition from pg_constraint where conname in ('contact_requests_message_check','reports_reason_check')")).rows;
 assert.match(constraints.find(value=>value.conname==='contact_requests_message_check')!.definition,/10.*1000/);
 assert.match(constraints.find(value=>value.conname==='reports_reason_check')!.definition,/5.*500/);
}));
