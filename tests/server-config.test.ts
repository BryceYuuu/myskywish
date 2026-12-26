import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mode, mailAvailable } from '../src/lib/server/config';
import { filteredResult, validateInput } from '../src/lib/server/common';
import { SEED_IDEAS } from '../src/lib/seed';

test('production missing configuration never falls back to simulated submission',()=>{
 const original={...process.env};
 try {
  Object.assign(process.env,{NODE_ENV:'production'}); delete process.env.APP_MODE;
  assert.equal(mode(),'maintenance');
  process.env.APP_MODE='live'; delete process.env.SUPABASE_SECRET_KEY; assert.equal(mode(),'maintenance');
  Object.assign(process.env,{SUPABASE_URL:'https://example.invalid',SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SECRET_KEY:'secret',RATE_LIMIT_SECRET:'short',APP_ORIGIN:'https://app.example.invalid'}); assert.equal(mode(),'maintenance');
  process.env.RATE_LIMIT_SECRET='a'.repeat(64); assert.equal(mode(),'live');
  delete process.env.RESEND_API_KEY; assert.equal(mailAvailable(),false);
  process.env.APP_MODE='demo'; assert.equal(mode(),'demo'); assert.equal(mailAvailable(),false);
 } finally { for(const key of Object.keys(process.env)) if(!(key in original)) delete process.env[key]; Object.assign(process.env,original); }
});
test('waiting filter returns seeking only and aggregates exactly all matching located entries',()=>{
 const result=filteredResult(SEED_IDEAS,{sort:'waiting'});
 assert.ok(result.ideas.every(v=>v.progress==='seeking'));
 assert.equal(result.total,result.ideas.length);
 assert.equal(result.total,result.unlocated+result.points.reduce((n,p)=>n+p.count,0));
 for(let n=1;n<result.ideas.length;n++) assert.ok(result.ideas[n-1].supports+result.ideas[n-1].sameNeeds<=result.ideas[n].supports+result.ideas[n].sameNeeds);
});
test('codepoint body limits preserve combining characters as entered and ignore forged location',()=>{
 const body='e\u0301'.repeat(5);
 const v={type:'dream',body,tags:[],intent:'只是分享',acceptsContact:false,consent:true};
 assert.equal(validateInput(v).body,body);
 assert.equal(validateInput({...v,locationId:'invented-precise-home'}).locationId,undefined);
});

test('wish body accepts 5–1000 trimmed Unicode codepoints and rejects adjacent boundaries',()=>{
 const input={type:'dream',body:'',tags:[],intent:'只是分享',acceptsContact:false,consent:true};
 for(const body of ['想去看星星','😀'.repeat(5),'e\u0301e\u0301x','字'.repeat(1000),'😀'.repeat(1000)]) {
  const result=validateInput({...input,body:` \n${body}\t `});
  assert.equal(result.body,body);assert.equal(result.title,Array.from(body).slice(0,28).join(''));
 }
 for(const body of ['', ' \n\t ', '四个字符', '😀'.repeat(4), 'e\u0301'.repeat(2), '字'.repeat(1001), '😀'.repeat(1001)])
  assert.throws(()=>validateInput({...input,body}),/正文请填写 5–1000 个字符/);
});
