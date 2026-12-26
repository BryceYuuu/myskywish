import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import type { IdeaInput, OwnIdea, PublicResult } from '../src/lib/types';
import { demoHandle as rawDemoHandle, demoSession, demoRate } from '../src/lib/server/demo';
import { charCount, validateInput } from '../src/lib/server/common';
import { SEED_IDEAS } from '../src/lib/seed';
import { DatabaseSync } from 'node:sqlite';
const dir=mkdtempSync(join(tmpdir(),'planet-demo-test-'));
process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');
const alice='a'.repeat(64), bob='b'.repeat(64);
const input:IdeaInput={type:'dream',body:'我想把家乡正在消失的方言录下来，留给以后的小孩听。',tags:['教育'],intent:'只是分享',acceptsContact:false,consent:true};
let idea: OwnIdea;
after(()=>rmSync(dir,{recursive:true,force:true}));
test('ordinary browsing does not establish an identity; example data is labeled',()=>{
  assert.equal(demoSession(alice).authenticated,false);
  const values=demoHandle(alice,'list',{}) as PublicResult;
  assert.equal(values.ideas.length,SEED_IDEAS.length); assert.ok(values.ideas.every(v=>v.example));
  assert.equal(demoSession(alice).authenticated,false);
  assert.equal(values.points.reduce((n,p)=>n+p.count,0)+values.unlocated,values.total);
});
test('no-email/location publication persists once and remains private until review',()=>{
  idea=demoHandle(alice,'publish',{input,idempotencyKey:'demo-submit-1'}) as OwnIdea;
  assert.equal(idea.status,'pending'); assert.equal(idea.location,null); assert.equal(idea.example,false);
  assert.equal((demoHandle(alice,'publish',{input,idempotencyKey:'demo-submit-1'}) as OwnIdea).id,idea.id);
  assert.equal((demoHandle(alice,'mine',{}) as OwnIdea[]).length,1);
  assert.equal((demoHandle(bob,'mine',{}) as OwnIdea[]).length,0);
  assert.throws(()=>demoHandle(alice,'detail',{id:idea.id}),/不存在|停止公开/);
  assert.throws(()=>demoHandle(bob,'detail',{id:idea.id}),/不存在|停止公开/);
  assert.throws(()=>demoHandle(bob,'withdraw',{id:idea.id}),/不存在|自己的灯/);
});
test('SQLite survives process restart and private rows do not become a public DTO',()=>{
  const code=`const {demoHandle}=require('./src/lib/server/demo.ts');console.log(JSON.stringify(demoHandle('${alice}','mine',{})));`;
  const child=spawnSync(process.execPath,['--import','tsx','-e',code],{cwd:process.cwd(),env:process.env,encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  assert.equal(JSON.parse(child.stdout)[0].id,idea.id);
  assert.equal('owner' in JSON.parse(child.stdout)[0],false);
});
test('moderation checks admin, exposes approved content only in its isolated demonstration session',()=>{
  assert.throws(()=>demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:''}),/管理员/);
  demoHandle(alice,'demoAdmin',{});
  demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:''});
  const value=demoHandle(alice,'detail',{id:idea.id}) as Record<string,unknown>;
  assert.equal(value.id,idea.id);
  for(const key of ['owner','status','createdAt','rejectionReason','email']) assert.equal(key in value,false);
  assert.throws(()=>demoHandle(bob,'detail',{id:idea.id}),/不存在/);
});
test('reactions are repeat-safe, cancel independently and cannot become negative',()=>{
  for(let i=0;i<12;i++) demoHandle(alice,'react',{id:idea.id,kind:'support',active:true});
  assert.equal((demoHandle(alice,'detail',{id:idea.id}) as OwnIdea).supports,1);
  assert.throws(()=>demoHandle(alice,'react',{id:idea.id,kind:'same_need',active:true}),/只有需求/);
  for(let i=0;i<12;i++) demoHandle(alice,'react',{id:idea.id,kind:'support',active:false});
  assert.equal((demoHandle(alice,'detail',{id:idea.id}) as OwnIdea).supports,0);
});
test('edit unpublishes until review, rejected/removed/withdrawn are excluded from public aggregation',()=>{
  demoHandle(alice,'edit',{id:idea.id,input:{...input,body:'这是修改后等待重新审核的方言记录计划。'}});
  assert.throws(()=>demoHandle(alice,'detail',{id:idea.id}),/停止公开/);
  demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'reject',reason:'请补充清晰说明'});
  assert.equal((demoHandle(alice,'mine',{}) as OwnIdea[])[0].rejectionReason,'请补充清晰说明');
  assert.equal((demoHandle(alice,'list',{}) as PublicResult).total,SEED_IDEAS.length);
  demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:''});
  demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'remove',reason:'内容已不适合公开'});
  assert.equal((demoHandle(alice,'list',{}) as PublicResult).total,SEED_IDEAS.length);
  demoHandle(alice,'withdraw',{id:idea.id});
  assert.throws(()=>demoHandle(alice,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:''}),/已撤回/);
});
test('fields have codepoint limits, type and tags stay distinct, mail fails honestly, durable limiter works',()=>{
  assert.equal(charCount('灯😀'),2);
  assert.throws(()=>validateInput({...input,type:'教育'}),/内容类型/);
  assert.throws(()=>validateInput({...input,tags:['dream']}),/有效领域/);
  assert.equal(validateInput({...input,nickname:''}).nickname,'一位点灯的人');
  assert.equal(validateInput({...input,nickname:'  看灯旅人  '}).nickname,'看灯旅人');
  assert.throws(()=>validateInput({...input,nickname:'名'.repeat(25)}),/24/);
  assert.throws(()=>demoHandle(alice,'email',{email:'example@example.invalid',purpose:'link'}),/不会发送邮件/);
  assert.throws(()=>demoHandle(alice,'contactPreference',{id:idea.id,enabled:true}),/渠道已停用/);
  demoRate('test-durable-rate',1); assert.throws(()=>demoRate('test-durable-rate',1),/频繁/);
});

test('demo wish creation/edit accept five codepoints and SQLite enforces 5–1000 without changing existing rows',()=>{
  const scope='short-body-demo', body='想去看星星';
  const before=(demoHandle(alice,'mine',{}) as OwnIdea[]).map(value=>({id:value.id,body:value.body,status:value.status}));
  const short=demoHandle(scope,'publish',{input:{...input,body:`  ${body}\n`},idempotencyKey:'five-char-wish'}) as OwnIdea;
  assert.equal(short.body,body);assert.equal(short.title,body);assert.equal(short.status,'pending');
  assert.throws(()=>demoHandle(scope,'publish',{input:{...input,body:'😀'.repeat(4)},idempotencyKey:'four-char-wish'}),/5–1000/);
  const edit=demoHandle(scope,'edit',{id:short.id,input:{...input,body:'😀'.repeat(5)}}) as OwnIdea;
  assert.equal(charCount(edit.body),5);assert.equal(edit.status,'pending');
  assert.throws(()=>demoHandle(scope,'edit',{id:short.id,input:{...input,body:'字'.repeat(1001)}}),/5–1000/);
  assert.equal((demoHandle(scope,'mine',{}) as OwnIdea[])[0].body,edit.body);
  const max=demoHandle(scope,'edit',{id:short.id,input:{...input,body:'😀'.repeat(1000)}}) as OwnIdea;
  assert.equal(charCount(max.body),1000);
  const connection=new DatabaseSync(process.env.DEMO_DB_PATH!);
  try {
    for(const value of ['四个字符','😀'.repeat(1001),null,123]) {
      const payload=JSON.stringify({...max,body:value});
      assert.throws(()=>connection.prepare('INSERT INTO ideas(scope,id,payload) VALUES(?,?,?)').run(scope,'invalid-body',payload),/5–1000/);
      assert.throws(()=>connection.prepare('UPDATE ideas SET payload=? WHERE scope=? AND id=?').run(payload,scope,short.id),/5–1000/);
    }
  } finally { connection.close(); }
  assert.deepEqual((demoHandle(alice,'mine',{}) as OwnIdea[]).map(value=>({id:value.id,body:value.body,status:value.status})),before);
});

test('city scene examples have stable IDs, honest zero new reactions, and public details',()=>{
  assert.equal(SEED_IDEAS.length,80);
  assert.equal(new Set(SEED_IDEAS.map(v=>v.id)).size,80);
  const totals=Object.fromEntries(['cn-hangzhou','cn-shanghai','jp-tokyo','fr-paris'].map(id=>[id,SEED_IDEAS.filter(v=>v.location?.id===id).length]));
  assert.deepEqual(totals,{'cn-hangzhou':36,'cn-shanghai':8,'jp-tokyo':8,'fr-paris':8});
  for(const example of SEED_IDEAS){
    const detail=demoHandle(bob,'detail',{id:example.id}) as OwnIdea;
    assert.equal(detail.id,example.id);assert.equal(detail.body,example.body);assert.equal(detail.example,true);assert.equal(detail.acceptsContact,false);
    if(!/^demo-\d{2}$/.test(example.id)){assert.equal(detail.supports,0);assert.equal(detail.sameNeeds,0);}
  }
  assert.equal(SEED_IDEAS.find(v=>v.id==='demo-01')?.title,'给消失中的方言，留一份声音');
  assert.equal(SEED_IDEAS.find(v=>v.id==='demo-hz-lakeside-reading')?.location?.id,'cn-hangzhou');
  assert.equal(SEED_IDEAS.find(v=>v.id==='demo-pa-small-museum')?.location?.id,'fr-paris');
});

test('expanded examples compose with persisted user data and moderation without rewriting SQLite',()=>{
  const scope='seed-upgrade-existing-session';
  demoHandle(scope,'demoAdmin',{});
  const own=demoHandle(scope,'publish',{input,idempotencyKey:'seed-upgrade-preserve'}) as OwnIdea;
  demoHandle(scope,'moderate',{target:'idea',id:'demo-01',decision:'remove',reason:'保留既有演示审核结果'});
  demoHandle(scope,'react',{id:'demo-02',kind:'support',active:true});
  const connection=new DatabaseSync(process.env.DEMO_DB_PATH!,{readOnly:true});
  const snapshot=()=>['sessions','ideas','reactions','submissions','reports','audits','rates'].map(table=>connection.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
  const before=snapshot();
  const result=demoHandle(scope,'list',{}) as PublicResult;
  assert.equal(result.total,79);assert.equal(result.ideas.some(v=>v.id==='demo-01'),false);
  assert.ok(result.ideas.some(v=>v.id==='demo-hz-lakeside-reading'));
  assert.equal((demoHandle(scope,'mine',{}) as OwnIdea[])[0].id,own.id);
  assert.equal((demoHandle(scope,'detail',{id:'demo-02'}) as OwnIdea).supports,20);
  assert.deepEqual(snapshot(),before);connection.close();
  const code=`const {demoHandle,demoSession}=require('./src/lib/server/demo.ts');console.log(JSON.stringify({session:demoSession('${scope}'),mine:demoHandle('${scope}','mine',{}),list:demoHandle('${scope}','list',{}),detail:demoHandle('${scope}','detail',{id:'demo-hz-lakeside-reading'})}));`;
  const child=spawnSync(process.execPath,['--import','tsx','-e',code],{cwd:process.cwd(),env:process.env,encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);const reopened=JSON.parse(child.stdout);
  assert.equal(reopened.session.authenticated,true);assert.equal(reopened.session.admin,true);
  assert.equal(reopened.mine[0].id,own.id);assert.equal(reopened.list.total,79);assert.equal(reopened.detail.example,true);
});

test('seed script refuses live and unconfigured production without creating a demo database',()=>{
  for(const settings of [{APP_MODE:'live',NODE_ENV:'development'},{APP_MODE:'',NODE_ENV:'production'}] as const){
    const target=join(dir,`forbidden-${settings.NODE_ENV}.sqlite`);
    const child=spawnSync(process.execPath,['--import','tsx','scripts/seed-demo.ts'],{cwd:process.cwd(),env:{...process.env,...settings,DEMO_DB_PATH:target},encoding:'utf8'});
    assert.notEqual(child.status,0);assert.match(child.stderr,/示例脚本只能用于演示模式/);assert.equal(existsSync(target),false);
  }
});

function demoHandle(scope:string,action:string,data:Record<string,unknown>,request?:Request):unknown {if(action==='moderate'&&data.target==='idea'&&data.expectedRevision===undefined){try{const queue=rawDemoHandle(scope,'admin',{}) as {ideas:OwnIdea[]};data={...data,expectedRevision:queue.ideas.find(v=>v.id===data.id)?.revision};}catch{}}return rawDemoHandle(scope,action,data,request);}
