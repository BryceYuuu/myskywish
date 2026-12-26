import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demoStore } from '../src/lib/server/demo';
import { demoJourney } from '../src/lib/server/journey-demo';
import { languageMatches, validateJourney } from '../src/lib/server/journey';
import type { EncounterResult, Journey } from '../src/lib/journey-types';
const dir=mkdtempSync(join(tmpdir(),'planet-journey-'));process.env.DEMO_DB_PATH=join(dir,'test.sqlite');
const alice='a'.repeat(64),bob='b'.repeat(64);
const read=(scope=alice)=>demoJourney(scope,'journey',{}) as Journey;
const write=(action:string,data:Record<string,unknown>,scope=alice)=>demoJourney(scope,action,data) as Journey;
const encounter=(locale:string,excludeIds:string[]=[])=>demoJourney(alice,'encounter',{locale,excludeIds}) as EncounterResult;
const sample=()=>demoStore.all(alice).find(i=>i.status==='approved')!;
after(()=>{demoStore.db().close();rmSync(dir,{recursive:true,force:true});});
test('read creates no identity or journey rows, writes isolate scope and never return the session secret',()=>{
 assert.equal(read().identityKey,null);assert.equal(demoStore.signedIn(alice),false);
 const table=demoStore.db().prepare("select name from sqlite_master where type='table' and name='journeys'").get();assert.equal(table,undefined);
 const v=write('profileSet',{patch:{sceneId:'huaian',soundId:'stream'},actor:bob,scope:bob});
 assert.equal(v.profile.sceneId,'huaian');assert.equal(v.profile.soundId,'stream');assert.ok(v.identityKey?.startsWith('demo:'));assert.doesNotMatch(JSON.stringify(v),new RegExp(alice));
 assert.equal(read(bob).profile.sceneId,'beijing');assert.equal(read(bob).identityKey,null);
});
test('partial profiles and city visits are idempotent and validate known curated scenes',()=>{
 const before=read();assert.equal(write('profileSet',{patch:{sceneId:'huaian'}}).revision,before.revision);
 assert.throws(()=>write('profileSet',{patch:{sceneId:'made-up'}}),/未开放/);assert.throws(()=>write('profileSet',{patch:{actor:bob}}),/无效/);
 const v=write('visitCity',{cityId:'cn-huaian'});assert.deepEqual(write('visitCity',{cityId:'cn-huaian'}),v);
 assert.equal(v.visits.length,1);assert.equal(v.keepsakes[0].kind,'city');assert.deepEqual(read(bob).visits,[]);
});
test('bookmarks import only visible wishes, support idempotent unbookmark, revoked records vanish from read without writing',()=>{
 const id=sample().id;const v=write('bookmarkImport',{ids:[id,id,'missing']});assert.deepEqual(v.bookmarkIds,[id]);
 assert.equal(write('bookmarkSet',{id,active:true}).revision,v.revision);assert.throws(()=>write('bookmarkSet',{id:'missing',active:true}),/不存在/);
 const item=sample();demoStore.save(alice,{...item,status:'removed'});
 const before=demoStore.db().prepare('select payload from journeys where scope=?').get(alice);
 assert.deepEqual(read().bookmarkIds,[]);assert.deepEqual(demoStore.db().prepare('select payload from journeys where scope=?').get(alice),before);
 assert.deepEqual(write('bookmarkSet',{id,active:false}).bookmarkIds,[]);assert.deepEqual(read(bob).bookmarkIds,[]);
});
test('only own approved realized wishes can become memories; withdrawn bodies stop appearing',()=>{
 const source=sample();const id='own-realized-test';demoStore.save(alice,{...source,id,owner:alice,status:'approved',progress:'realized',body:'我完成了自己的第一部作品'});
 assert.throws(()=>write('keepWish',{id:source.id}),/只能纪念/);const kept=write('keepWish',{id});assert.equal(kept.keepsakes.filter(k=>k.kind==='wish').length,1);
 assert.deepEqual(write('keepWish',{id}),kept);assert.throws(()=>write('keepWish',{id},bob),/只能纪念/);
 demoStore.save(alice,{...demoStore.lookup(alice,id),status:'withdrawn'});assert.equal(read().keepsakes.some(k=>k.kind==='wish'),false);assert.doesNotMatch(JSON.stringify(read()),/我完成了自己的第一部作品/);
});
test('encounter has honest language fallback and excludes self, hidden, closed, paused and already skipped IDs',()=>{
 const seed=sample();const fixtures=[
  {id:'enc-en',body:'I want to create a reading space for neighbours',owner:'example',status:'approved',progress:'seeking',repliesEnabled:true},
  {id:'enc-private',body:'Private but matching English language content',owner:'example',status:'pending',progress:'seeking',repliesEnabled:true},
  {id:'enc-own',body:'My own approved English wish should never appear',owner:alice,status:'approved',progress:'seeking',repliesEnabled:true},
  {id:'enc-closed',body:'This English wish has closed its replies now',owner:'example',status:'approved',progress:'seeking',repliesEnabled:false},
  {id:'enc-paused',body:'This English wish is currently paused for now',owner:'example',status:'approved',progress:'paused',repliesEnabled:true},
 ];
 for(const f of fixtures)demoStore.save(alice,{...seed,...f} as Parameters<typeof demoStore.save>[1]);
 const first=encounter('en');assert.equal(first.idea?.id,'enc-en');assert.equal(first.languageMatched,true);assert.equal('owner' in first.idea!,false);
 const excluded=demoStore.all(alice).filter(i=>!i.id.startsWith('enc-')).map(i=>i.id);
 assert.deepEqual(encounter('en',[...excluded,'enc-en']),{idea:null,languageMatched:false});
 assert.equal(encounter('ja',excluded).languageMatched,false);
 assert.equal(languageMatches('✨✨✨✨✨','en'),false);assert.equal(languageMatches('日本で夢を見る','ja'),true);
 assert.throws(()=>validateJourney('encounter',{locale:'en',excludeIds:Array(201).fill('test')}),/过长/);
});
test('input validation strips actor override and suspension rejects all journey writes',()=>{
 assert.deepEqual(validateJourney('visitCity',{cityId:'cn-huaian',actor:bob,visitedAt:'1900-01-01'}),{cityId:'cn-huaian'});
 demoStore.db().prepare('insert into operations_suspensions values(?,?,?,?)').run(alice,alice,1,JSON.stringify({suspended:true,until:null}));
 assert.throws(()=>write('visitCity',{cityId:'cn-beijing'}),/账号已停用/);assert.equal(read().profile.sceneId,'huaian');
});

test('JSON scalar options never coerce arrays or objects into a valid preference/language',()=>{
 for(const ornament of [['stars'],{toString:'moon'},true,0,null])assert.throws(()=>validateJourney('profileSet',{patch:{ornament}}),/装饰/);
 for(const locale of [['en'],{toString:'en'},true,0,null])assert.throws(()=>validateJourney('encounter',{locale,excludeIds:[]}),/语言/);
});
