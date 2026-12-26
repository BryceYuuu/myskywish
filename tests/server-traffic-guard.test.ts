import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { NextRequest } from 'next/server';
import { TrafficGuard, TrafficLimit, networkKey } from '../src/lib/server/traffic-guard';

function request(address = '192.0.2.11', method = 'POST') {
  return new Request('https://planet.invalid/api/app', {method, headers: {'x-forwarded-for':address}});
}
const quotaLimit = {status: 429};

test('trusted single IPs are normalized and untrusted forwarding chains cannot select another network', () => {
  process.env.TRUST_PROXY = 'false';
  assert.equal(networkKey(request()),networkKey(request('192.0.2.10')));
  process.env.TRUST_PROXY = 'true';
  assert.notEqual(networkKey(request()),networkKey(request('192.0.2.10')));
  assert.equal(networkKey(request('2001:db8::1')),networkKey(request('2001:0db8::01')));
  assert.equal(networkKey(request('192.0.2.11, 203.0.113.1')),networkKey(request('invalid')));
  assert.notEqual(networkKey(request('192.0.2.11, 203.0.113.1')),networkKey(request()));
});

test('per-network bursts refill and link spam cannot block recovery, verification, or browsing', t => {
  process.env.TRUST_PROXY = 'true';
  const guard = new TrafficGuard();
  const clock = t.mock.method(Date,'now',()=>1000);
  const send = (ip?:string) => guard.request(request(ip),'email',{purpose:'link'},{});
  for(let i=0;i<5;i++) send();
  assert.throws(send, (e: unknown) => e instanceof TrafficLimit && e.retryAfter === 8);
  send('192.0.2.12');
  guard.request(request(),'email',{purpose:'recover'},{});
  guard.request(request(),'verify',{},{});
  guard.request(request(undefined,'GET'),'list',{},{});
  clock.mock.mockImplementation(()=>9000);
  send();
});

test('global cap still applies when individual IPs rotate or proxy trust is disabled', t => {
  t.mock.method(Date, 'now', () => 1000);
  for(const trust of ['true','false']) {
    process.env.TRUST_PROXY = trust;
    const guard = new TrafficGuard();
    for(let i=1;i<=30;i++) guard.request(request('192.0.2.'+i),'reply',{},{});
    assert.throws(() => guard.request(request('192.0.2.31'),'publish',{},{}),TrafficLimit);
    guard.request(request(),'adminLogout',{},{});
  }
});

test('email quota reserves capacity for recovery and does not invalidate existing codes or block publishing', () => {
  const guard = new TrafficGuard();
  const send = (purpose:string, percent:number) => guard.request(request(),'email',{purpose},{emailDaily:percent});
  send('link',84);
  assert.throws(() => send('link',85),quotaLimit);
  send('recover',99);
  assert.throws(() => send('recover',100),quotaLimit);
  assert.throws(() => guard.request(request(),'email',{purpose:'link'},{emailMonthly:85}),quotaLimit);
  for(const action of ['verify','publish','adminLogin','adminLogout']) {
    guard.request(request(),action,{},{emailMonthly:100});
  }
});

test('only new identities pause on active user pressure; read access and account controls survive storage pressure', () => {
  const guard = new TrafficGuard();
  guard.newIdentity(request(),{activeUsers:94});
  assert.throws(() => guard.newIdentity(request(),{activeUsers:95}),quotaLimit);
  guard.request(request(),'publish',{},{activeUsers:99});
  guard.request(request(),'publish',{},{database:94});
  for(const key of ['database','traffic','egress']) {
    assert.throws(() => guard.request(request(),'publish',{},{[key]:95}),quotaLimit);
    assert.throws(() => guard.newIdentity(request(),{[key]:95}),quotaLimit);
  }
  const high={database:100,activeUsers:100,traffic:100};
  for(const action of ['withdraw','review','report','readNotifications','adminLogout','notificationPreferencesSet']) {
    guard.request(request(),action,{enabled:false},high);
  }
  guard.request(request(),'email',{purpose:'recover'},high);
  guard.request(request(),'bookmarkSet',{active:false},high);
  guard.request(request(undefined,'GET'),'ranking',{},high);
  assert.throws(() => guard.request(request(),'bookmarkSet',{active:true},high),quotaLimit);
});

test('submission guard suppresses concurrent and immediate duplicate reviews, isolated by actor and reply target', async t => {
  const guard = new TrafficGuard();
  let now=0;
  t.mock.method(Date,'now',()=>now);
  let reviews=0;
  const send=(owner:string,ideaId:string,key:string) => guard.submission(owner,'reply',{ideaId,body:'good idea',idempotencyKey:key},async()=>++reviews);
  const first=send('a','1','same');
  await assert.rejects(send('a','1','new'),{status:409});
  assert.equal(await first,1);
  await assert.rejects(send('a','1','again'),{status:409});
  assert.equal(await send('b','1','same'),2);
  assert.equal(await send('a','2','same'),3);
  now+=16_000;
  assert.equal(await send('a','1','next'),4);
});

test('a failed submission never prevents an immediate retry', async () => {
  const guard=new TrafficGuard();
  const data={input:{body:'one wish'}};
  await assert.rejects(guard.submission('a','publish',data,async()=>{ throw new Error('offline'); }),/offline/);
  assert.equal(await guard.submission('a','publish',data,async()=>1),1);
});

test('live route stops new identities and mail before provider calls while preserving reads and code verification', async t => {
  const origin = 'https://planet.invalid';
  Object.assign(process.env, {
    APP_MODE:'live',APP_ORIGIN:origin,TRUST_PROXY:'true',RATE_LIMIT_SECRET:'a'.repeat(32),
    SUPABASE_URL:'https://db.invalid',SUPABASE_PUBLISHABLE_KEY:'test-public',
    SUPABASE_SECRET_KEY:'test-service',AUTH_EMAIL_ENABLED:'true',
  });
  let resources: Record<string,number> = {activeUsers:95};
  const attempts:string[]=[];
  const calls:string[]=[];
  const require = createRequire(resolve('package.json'));
  const stubs = {
    'server-only':{},
    'next/headers':{cookies:async()=>({getAll:()=>[]})},
    '@supabase/ssr':{createServerClient:()=>({auth:{
      getUser:async()=>({data:{user:null}}),
      signInAnonymously:async()=>{calls.push('signup');return {data:{user:{id:'guest',is_anonymous:true}}};},
      updateUser:async()=>{calls.push('update');return {error:null};},
      signInWithOtp:async()=>{calls.push('send');return {error:null};},
      verifyOtp:async()=>{calls.push('verify');return {data:{user:{id:'owner'}}};},
    }})},
    './src/lib/server/quota-state.ts':{
      getQuotaState:()=>({resources}),
      recordEmailAttempt:(purpose:string)=>{attempts.push(purpose);return false;},
    },
  };
  const saved = new Map<string,NodeModule|undefined>();
  for(const [name,value] of Object.entries(stubs)) {
    const id=require.resolve(name);
    saved.set(id,require.cache[id]);
    const stub=new Module(id);
    stub.loaded=true;
    stub.exports=value;
    require.cache[id]=stub;
  }
  t.after(()=>{for(const [id,value] of saved) {if(value)require.cache[id]=value;else delete require.cache[id];}});
  t.mock.method(globalThis,'fetch',async (input:RequestInfo|URL,init?:RequestInit)=>{
    const url=new URL(new Request(input,init).url);
    calls.push(url.pathname);
    assert.equal(url.origin,'https://db.invalid');
    assert.equal(url.pathname,'/rest/v1/rpc/app_rate');
    return Response.json(1);
  });
  const route=await import('../src/app/api/app/route');
  const post=(data:Record<string,unknown>)=>route.POST(new NextRequest(origin+'/api/app',{
    method:'POST',headers:{origin,'x-forwarded-for':'192.0.2.8','content-type':'application/json','x-requested-with':'inspiration-planet'},
    body:JSON.stringify({email:'sample@example.invalid',...data}),
  }));
  assert.equal((await post({action:'email',purpose:'link'})).status,403);
  assert.equal(calls.length,0);
  assert.equal((await post({action:'email',purpose:'link',captchaToken:'test'})).status,429);
  assert.equal((await post({action:'react',kind:'support',active:true,captchaToken:'test'})).status,429);
  assert.equal(attempts.length,0);
  assert.ok(!calls.includes('signup'));
  resources={database:95};
  assert.equal((await post({action:'email',purpose:'recover',captchaToken:'test'})).status,429);
  assert.deepEqual(attempts,['recover']);
  assert.ok(!calls.includes('send'));
  const previous=calls.length;
  assert.equal((await post({action:'publish'})).status,429);
  assert.equal((await route.GET(new NextRequest(origin+'/api/app?action=session'))).status,200);
  assert.equal((await route.GET(new NextRequest(origin+'/api/app?action=publish',{method:'HEAD'}))).status,405);
  assert.equal(calls.length,previous);
  resources={emailDaily:100};
  assert.equal((await post({action:'verify',purpose:'recover',token:'12345678'})).status,200);
  assert.ok(calls.includes('verify'));
  assert.deepEqual(attempts,['recover']);
});

test('85% pressure reduces creation bursts while keeping existing access available', () => {
  const previous = process.env.TRUST_PROXY;
  process.env.TRUST_PROXY='true';
  try {
    const guard=new TrafficGuard();
    for(let i=0;i<3;i++)guard.request(request(),'publish',{}, {database:85});
    assert.throws(()=>guard.request(request(),'publish',{}, {database:85}),TrafficLimit);
    guard.request(request(),'verify',{purpose:'recover'},{database:85});
    guard.request(request(undefined,'GET'),'list',{},{database:85});
  } finally {
    if(previous===undefined)delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY=previous;
  }
});

test('IPv6 subnet budget applies to costly traffic without blocking reads or unrelated networks',t=>{
  process.env.TRUST_PROXY = 'true';
  const guard = new TrafficGuard();
  t.mock.method(Date, 'now', () => 10000);
  assert.equal(networkKey(request('::ffff:192.0.2.11')), networkKey(request('192.0.2.11')));
  for(let i=1;i<=8;i++)guard.request(request('2001:db8::'+i),'adminLogin',{},{});
  assert.throws(()=>guard.request(request('2001:db8:0:0:1::7'),'adminLogin',{},{}),TrafficLimit);
  guard.request(request('2001:db8::18','GET'),'list',{},{});
  guard.request(request('2001:db8:0:1::17'),'adminLogin',{},{});
});
