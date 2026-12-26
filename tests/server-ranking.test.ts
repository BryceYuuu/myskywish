import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { SEED_IDEAS } from '../src/lib/seed';
import { dailyRanking, shanghaiDay } from '../src/lib/server/ranking';
import { demoHandle as rawDemoHandle, demoSession } from '../src/lib/server/demo';
import type { DailyRankingResult, Idea, OwnIdea, ReactionCounts, ReactionResult } from '../src/lib/types';

const dir=mkdtempSync(join(tmpdir(),'planet-ranking-'));
process.env.DEMO_DB_PATH=join(dir,'upgrade.sqlite'); process.env.APP_MODE='demo';
const legacyId='legacy-content-preserved', legacyScope='legacy-session-preserved';
const legacy={...SEED_IDEAS[2],id:legacyId,owner:legacyScope,status:'approved',createdAt:'2026-01-01T00:00:00Z',publishedAt:'2026-01-01T00:00:00Z',example:false,supports:0,sameNeeds:0};
const old=new DatabaseSync(process.env.DEMO_DB_PATH);
old.exec(`CREATE TABLE sessions(id TEXT PRIMARY KEY,admin INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
 CREATE TABLE ideas(scope TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(scope,id));
 CREATE TABLE reactions(scope TEXT NOT NULL,idea TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('support','same_need')),PRIMARY KEY(scope,idea,kind));`);
old.prepare('INSERT INTO sessions VALUES(?,0,?)').run(legacyScope,'2026-01-01T00:00:00Z');
old.prepare('INSERT INTO ideas VALUES(?,?,?)').run(legacyScope,legacyId,JSON.stringify(legacy));
old.prepare('INSERT INTO reactions VALUES(?,?,?)').run(legacyScope,legacyId,'support');
old.prepare('INSERT INTO reactions VALUES(?,?,?)').run(legacyScope,legacyId,'same_need');old.close();
after(()=>rmSync(dir,{recursive:true,force:true}));
const input={type:'need',body:'希望能找到一种更简单的方式，和附近的人一起整理社区图书。',tags:['公益'],intent:'希望得到建议',acceptsContact:false,consent:true};
function publish(scope:string,key:string) {
 demoHandle(scope,'demoAdmin',{}); const idea=demoHandle(scope,'publish',{input,idempotencyKey:key}) as OwnIdea;
 demoHandle(scope,'moderate',{target:'idea',id:idea.id,decision:'approve',reason:''}); return idea.id;
}
const ranking=(scope:string)=>demoHandle(scope,'ranking',{}) as DailyRankingResult;
const react=(scope:string,id:string,kind:string,active:boolean)=>demoHandle(scope,'react',{id,kind,active}) as ReactionResult;

test('Shanghai natural days use half-open midnight bounds, including month and year changes',()=>{
 assert.deepEqual(shanghaiDay(new Date('2026-10-10T15:59:59.999Z')),{date:'2026-10-10',timeZone:'Asia/Shanghai',startsAt:'2026-10-09T16:00:00.000Z',endsAt:'2026-10-10T16:00:00.000Z'});
 assert.equal(shanghaiDay(new Date('2026-10-10T16:00:00Z')).date,'2026-10-11');
 assert.equal(shanghaiDay(new Date('2026-12-31T16:00:00Z')).date,'2027-01-01');
});

test('ranking uses only positive daily scores, deterministic ties and top 50; non-examples never receive demo baseline',()=>{
 const ideas=Array.from({length:60},(_,index)=>({...SEED_IDEAS[0],id:`rank-${String(59-index).padStart(2,'0')}`,example:false}));
 const counts:Record<string,ReactionCounts>=Object.fromEntries(ideas.map(idea=>[idea.id,{supports:1,sameNeeds:0,dislikes:0}]));
 const result=dailyRanking(ideas,counts,new Date('2026-10-10T16:00:00Z'),{'rank-59':{supports:100,sameNeeds:0,dislikes:0}});
 assert.equal(result.total,60);assert.equal(result.items.length,50);assert.equal(result.items[0].idea.id,'rank-00');assert.equal(result.items[49].rank,50);assert.equal(result.hasDemoBaseline,false);
 assert.equal(dailyRanking(ideas,{},new Date(),{'rank-59':{supports:100,sameNeeds:0,dislikes:0}}).items.length,0);
 counts['rank-00']={supports:1,sameNeeds:0,dislikes:1};counts['rank-01']={supports:0,sameNeeds:0,dislikes:1};
 assert.equal(dailyRanking(ideas,counts).total,58);
});

test('SQLite upgrades preserve unknown-age votes, authored rows and sessions without promoting them into today',()=>{
 assert.equal(demoSession(legacyScope).authenticated,true);
 const detail=demoHandle(legacyScope,'detail',{id:legacyId}) as Idea;
 assert.equal(detail.supports,1);assert.equal(detail.sameNeeds,1);assert.equal(detail.dislikes,0);assert.equal(detail.body,legacy.body);
 assert.ok(!ranking(legacyScope).items.some(item=>item.idea.id===legacyId));
 const connection=new DatabaseSync(process.env.DEMO_DB_PATH!,{readOnly:true});
 assert.deepEqual(connection.prepare('SELECT activated_at FROM reactions WHERE scope=?').all(legacyScope).map(row=>row.activated_at),[null,null]);connection.close();
 const code=`const {demoHandle,demoSession}=require('./src/lib/server/demo.ts');console.log(JSON.stringify({session:demoSession('${legacyScope}'),idea:demoHandle('${legacyScope}','detail',{id:'${legacyId}'}),ranking:demoHandle('${legacyScope}','ranking',{})}));`;
 const child=spawnSync(process.execPath,['--import','tsx','-e',code],{cwd:process.cwd(),env:process.env,encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);const result=JSON.parse(child.stdout);assert.equal(result.session.authenticated,true);assert.equal(result.idea.supports,1);assert.ok(!result.ranking.items.some((item:any)=>item.idea.id===legacyId));
});

test('demo support and dislike are mutually exclusive, repeat-safe, independently preserve same-need and return authoritative state',()=>{
 const scope='mutual-demo',id=publish(scope,'mutual-demo-submit');
 react(scope,id,'same_need',true);react(scope,id,'support',true);
 let result=react(scope,id,'dislike',true);
 assert.deepEqual(result,{supports:0,sameNeeds:1,dislikes:1,reactions:{support:false,same_need:true,dislike:true}});
 for(let count=0;count<6;count++)result=react(scope,id,'dislike',true);
 assert.equal(result.dislikes,1);assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 result=react(scope,id,'support',true);
 assert.deepEqual(result,{supports:1,sameNeeds:1,dislikes:0,reactions:{support:true,same_need:true,dislike:false}});
 assert.equal(ranking(scope).items.find(item=>item.idea.id===id)?.score,2);
 assert.equal(ranking(scope).items.find(item=>item.idea.id===id)?.simulated,false);
 assert.ok(!ranking('another-demo-session').items.some(item=>item.idea.id===id));
 for(let count=0;count<6;count++)react(scope,id,'support',false);
 result=react(scope,id,'same_need',false);assert.equal(result.supports,0);assert.equal(result.sameNeeds,0);assert.equal(result.dislikes,0);
 assert.equal(demoSession('another-demo-session').authenticated,false);
 assert.throws(()=>react(scope,id,'fake',true),/互动类型/);
});

test('demo midnight excludes yesterday; repeated active does not refresh old votes, cancel/re-add counts today',context=>{
 context.mock.timers.enable({apis:['Date'],now:new Date('2026-10-10T15:59:59.900Z')});
 const scope='day-demo',id=publish(scope,'day-demo-submit');react(scope,id,'support',true);
 assert.equal(ranking(scope).items.find(item=>item.idea.id===id)?.score,1);
 context.mock.timers.setTime(new Date('2026-10-10T16:00:00Z').getTime());
 assert.equal(ranking(scope).date,'2026-10-11');assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 react(scope,id,'support',true);assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 react(scope,id,'same_need',true);assert.deepEqual(ranking(scope).items.find(item=>item.idea.id===id)?.daily,{supports:0,sameNeeds:1,dislikes:0});
 react(scope,id,'dislike',true);assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 react(scope,id,'dislike',false);react(scope,id,'support',true);
 assert.deepEqual(ranking(scope).items.find(item=>item.idea.id===id)?.daily,{supports:1,sameNeeds:1,dislikes:0});
 context.mock.timers.setTime(new Date('2026-10-11T16:00:00Z').getTime());assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 assert.equal((demoHandle(scope,'detail',{id}) as Idea).supports,1);
});

test('demo ranking excludes pending, edited, removed and withdrawn content; sample baselines stay explicitly simulated',()=>{
 const scope='moderation-ranking',id=publish(scope,'moderation-ranking-submit');react(scope,id,'support',true);
 assert.ok(ranking(scope).items.some(item=>item.idea.id===id));
 demoHandle(scope,'edit',{id,input:{...input,body:'修改后的愿望必须重新审核，不能继续出现在今日榜单里。'}});
 assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));assert.throws(()=>react(scope,id,'dislike',true),/停止公开/);
 demoHandle(scope,'moderate',{target:'idea',id,decision:'approve',reason:''});
 demoHandle(scope,'withdraw',{id});assert.ok(!ranking(scope).items.some(item=>item.idea.id===id));
 demoHandle(scope,'moderate',{target:'idea',id:'demo-01',decision:'remove',reason:'检查示例下架后榜单同步'});
 const result=ranking(scope);assert.equal(result.hasDemoBaseline,true);assert.ok(!result.items.some(item=>item.idea.id==='demo-01'));
 assert.ok(result.items.every(item=>item.idea.example&&item.simulated));
 for(const item of result.items) for(const key of ['owner','owner_id','email','status','rejectionReason']) assert.equal(key in item.idea,false);
});

function demoHandle(scope:string,action:string,data:Record<string,unknown>,request?:Request):unknown {if(action==='moderate'&&data.target==='idea'&&data.expectedRevision===undefined){try{const queue=rawDemoHandle(scope,'admin',{}) as {ideas:{id:string;revision?:number}[]};data={...data,expectedRevision:queue.ideas.find(v=>v.id===data.id)?.revision};}catch{}}return rawDemoHandle(scope,action,data,request);}
