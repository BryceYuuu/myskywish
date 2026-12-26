import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const db=new PGlite();
const alice='81000000-0000-4000-8000-000000000001',bob='81000000-0000-4000-8000-000000000002',admin='81000000-0000-4000-8000-000000000003';
const input={type:'dream',body:'愿每一个安静的想法都能被温柔看见',tags:['生活'],intent:'希望得到建议',acceptsContact:false,consent:true};
const machineReview={engine:'openai',mode:'enforce',decision:'approve',categories:[],checkedAt:new Date().toISOString()};
let legacy:string;
async function value(sql:string,args:unknown[]=[]){return(await db.query<{value:any}>(sql,args)).rows[0]?.value;}
const mutate=(actor:string,action:string,data:any)=>value('select public.app_mutate($1,$2,$3::jsonb) value',[actor,action,JSON.stringify(data)]);
before(async()=>{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 insert into auth.users values('${alice}','alice@example.invalid',now()),('${bob}',null,null),('${admin}','admin@example.invalid',now());`);
 for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort()){
  if(file.includes('014_'))legacy=(await mutate(alice,'publish',{input,idempotencyKey:'legacy-color-wish',machineReview})).id;
  await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 }
 await db.query('insert into private.admins values($1)',[admin]);
});
after(()=>db.close());

test('upgrade preserves legacy body/status and adds amber to public, own and administrator DTOs',async()=>{
 const visible=await value('select data value from public.public_ideas where id=$1',[legacy]);
 assert.equal(visible.body,input.body);assert.equal(visible.lanternColor,'amber');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[alice]);
 const own=(await db.query<{my_ideas:any}>('select * from public.my_ideas()')).rows[0].my_ideas;
 assert.equal(own.lanternColor,'amber');assert.equal(own.status,'approved');
 const review=await value("select public.app_community_read($1,'adminReview','{}') value",[admin]);
 assert.equal(review.ideas.find((i:any)=>i.id===legacy).lanternColor,'amber');
 assert.doesNotMatch(JSON.stringify(visible),/owner_id|example.invalid|machine_review/);
});

test('all palette colors survive publish and public reads; retry cannot recolor an existing submission',async()=>{
 for(const lanternColor of ['amber','rose','sage','mist','lilac','christmas']){
  const created=await mutate(alice,'publish',{input:{...input,lanternColor},idempotencyKey:`color-${lanternColor}`,machineReview});
  assert.equal(created.lanternColor,lanternColor);
  assert.equal((await value('select data value from public.public_ideas where id=$1',[created.id])).lanternColor,lanternColor);
  const retry=await mutate(alice,'publish',{input:{...input,lanternColor:lanternColor==='rose'?'amber':'rose'},idempotencyKey:`color-${lanternColor}`,machineReview});
  assert.equal(retry.id,created.id);assert.equal(retry.lanternColor,lanternColor);
 }
});

test('edits persist paper color, preserve it for older clients and keep ownership/review restrictions',async()=>{
 const created=await mutate(alice,'publish',{input:{...input,lanternColor:'rose'},idempotencyKey:'editable-color-wish',machineReview});
 const edited=await mutate(alice,'edit',{id:created.id,input:{...input,lanternColor:'lilac'}});
 assert.equal(edited.lanternColor,'lilac');assert.equal(edited.status,'pending');
 assert.equal(await value('select data value from public.public_ideas where id=$1',[created.id]),undefined);
 assert.equal((await mutate(alice,'edit',{id:created.id,input})).lanternColor,'lilac');
 await assert.rejects(mutate(bob,'edit',{id:created.id,input:{...input,lanternColor:'sage'}}),/自己的灯/);
 assert.equal(await value('select lantern_color value from private.ideas where id=$1',[created.id]),'lilac');
});

test('SQL enforces the exact palette even when bypassing application validation',async()=>{
 for(const lanternColor of ['red','#ffffff','',null,4,{},['amber']])await assert.rejects(mutate(alice,'publish',{input:{...input,lanternColor},idempotencyKey:'bad-color-value'}),/灯笼颜色/);
 await assert.rejects(db.query("update private.ideas set lantern_color='neon' where id=$1",[legacy]),/ideas_lantern_color_check/);
 await assert.rejects(db.query('update private.ideas set lantern_color=null where id=$1',[legacy]),/null/);
 assert.equal(await value('select lantern_color value from private.ideas where id=$1',[legacy]),'amber');
});

test('actor accepting mutation and private helper remain inaccessible to browser roles',async()=>{
 for(const role of ['anon','authenticated']){
  await db.exec(`set role ${role}`);
  try {
   await assert.rejects(mutate(alice,'publish',{input,idempotencyKey:'forged-color-wish'}),/permission denied/);
   await assert.rejects(value("select private.mutate_before_lantern_color($1,'publish','{}') value",[alice]),/permission denied/);
   await assert.rejects(db.query('select lantern_color from private.ideas'),/permission denied/);
   assert.equal((await value('select data value from public.public_ideas where id=$1',[legacy])).lanternColor,'amber');
  }finally{await db.exec('reset role');}
 }
 await db.query('insert into private.operations_suspensions(user_id,suspended) values($1,true)',[bob]);
 await assert.rejects(mutate(bob,'publish',{input:{...input,lanternColor:'mist'},idempotencyKey:'suspended-color-wish'}),/账号已停用/);
});
