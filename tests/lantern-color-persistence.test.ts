import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { LANTERN_COLOR_IDS } from '../src/lib/lantern-colors';
import { publicDTO, validateInput } from '../src/lib/server/common';
import { demoHandle, demoStore } from '../src/lib/server/demo';
import type { Idea, OwnIdea, IdeaInput } from '../src/lib/types';

const dir=mkdtempSync(join(tmpdir(),'planet-lantern-color-'));
process.env.DEMO_DB_PATH=join(dir,'demo.sqlite');
const scope='c'.repeat(64);
const input:IdeaInput={type:'dream',body:'希望每一个愿望都被温柔地看见',tags:[],intent:'希望得到建议',acceptsContact:false,consent:true};
after(()=>rmSync(dir,{recursive:true,force:true}));

test('server color validation only accepts the five paper dyes; legacy values render amber',()=>{
 for(const lanternColor of LANTERN_COLOR_IDS)assert.equal(validateInput({...input,lanternColor}).lanternColor,lanternColor);
 for(const lanternColor of ['red','#ffffff','AMBER','',null,12,{},['rose']])assert.throws(()=>validateInput({...input,lanternColor}),/灯笼颜色/);
 assert.equal(publicDTO({} as Idea).lanternColor,'amber');
});

test('demo publish, retry, edit, public listing and admin all preserve selected colors',()=>{
 const wish=demoHandle(scope,'publish',{input:{...input,lanternColor:'sage'},idempotencyKey:'color-publish-1'}) as OwnIdea;
 assert.equal(wish.lanternColor,'sage');
 const retry=demoHandle(scope,'publish',{input:{...input,lanternColor:'rose'},idempotencyKey:'color-publish-1'}) as OwnIdea;
 assert.equal(retry.id,wish.id);assert.equal(retry.lanternColor,'sage');
 const edited=demoHandle(scope,'edit',{id:wish.id,input:{...input,lanternColor:'mist'}}) as OwnIdea;
 assert.equal(edited.lanternColor,'mist');
 assert.equal((demoHandle(scope,'edit',{id:wish.id,input}) as OwnIdea).lanternColor,'mist','older client edits do not reset color');
 demoHandle(scope,'demoAdmin',{});
 const pending=(demoHandle(scope,'mine',{}) as OwnIdea[]).find(i=>i.id===wish.id)!;
 demoHandle(scope,'moderate',{target:'idea',id:wish.id,decision:'approve',expectedRevision:pending.revision});
 assert.equal((demoHandle(scope,'detail',{id:wish.id}) as Idea).lanternColor,'mist');
 assert.equal((demoHandle(scope,'admin',{}) as {ideas:OwnIdea[]}).ideas.find(i=>i.id===wish.id)?.lanternColor,'mist');
 const child=spawnSync(process.execPath,['--import','tsx','-e',`const {demoHandle}=require('./src/lib/server/demo.ts');console.log(JSON.stringify(demoHandle('${scope}','mine',{})))`],{cwd:process.cwd(),env:process.env,encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);assert.equal(JSON.parse(child.stdout)[0].lanternColor,'mist');
});

test('SQLite upgrade accepts untouched legacy JSON, defaults its DTO and rejects invalid direct writes',()=>{
 const db=demoStore.db();
 const legacy={id:'legacy-lamp',owner:scope,type:'dream',body:input.body,title:input.body,nickname:'一位点灯的人',tags:[],location:null,intent:input.intent,progress:'seeking',status:'approved',publishedAt:new Date().toISOString(),createdAt:new Date().toISOString(),supports:0,sameNeeds:0,dislikes:0,acceptsContact:false,example:false};
 db.prepare('insert into ideas(scope,id,payload) values(?,?,?)').run(scope,legacy.id,JSON.stringify(legacy));
 assert.equal((demoHandle(scope,'detail',{id:legacy.id}) as Idea).lanternColor,'amber');
 const stored=JSON.parse((db.prepare('select payload from ideas where id=?').get(legacy.id) as {payload:string}).payload);
 assert.equal('lanternColor' in stored,false,'read does not rewrite old records');
 const connection=new DatabaseSync(process.env.DEMO_DB_PATH!);
 try {
  for(const lanternColor of ['neon',null,{}])assert.throws(()=>connection.prepare('update ideas set payload=? where scope=? and id=?').run(JSON.stringify({...legacy,lanternColor}),scope,legacy.id),/灯笼颜色/);
 }finally{connection.close();}
});
