import assert from 'node:assert/strict';
const base=process.env.APP_TEST_URL;
if(!base) throw new Error('设置 APP_TEST_URL 为已经启动的本项目演示服务器，例如 http://127.0.0.1:3002');
const origin=new URL(base).origin;
let cookie='';
async function request(action:string,data:Record<string,unknown>={},write=false,override:Record<string,string>={}) {
 if(write&&action==='moderate'&&['idea','reply'].includes(String(data.target))&&data.expectedRevision===undefined){
  const queue=await request('adminReview');
  const item=queue.body[data.target==='idea'?'ideas':'replies']?.find((item:{id:string})=>item.id===data.id);
  if(item)data={...data,expectedRevision:item.revision};
 }
 const response=await fetch(write?`${base}/api/app`:`${base}/api/app?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}`,{method:write?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),...(write?{'Content-Type':'application/json',Origin:origin,'X-Requested-With':'inspiration-planet'}:{}),...override},body:write?JSON.stringify({action,...data}):undefined});
 const setCookie=response.headers.get('set-cookie');if(setCookie)cookie=setCookie.split(';')[0];
 const body=await response.json(); return {response,body};
}
async function run(){
 const placement=await request('placement',{},false,{'x-vercel-forwarded-for':'8.8.8.8','x-vercel-ip-country':'CN','x-vercel-ip-latitude':'39.93','x-vercel-ip-longitude':'116.39'});
 assert.equal(placement.body.location,null,'本地服务器不能相信伪造地理头'); assert.equal(placement.body.source,'unavailable'); assert.equal(placement.response.headers.get('set-cookie'),null); assert.equal(cookie,'');
 const initialRanking=await request('ranking'); assert.equal(initialRanking.response.status,200);assert.equal(initialRanking.response.headers.get('set-cookie'),null);assert.equal(cookie,'');
 assert.equal(initialRanking.body.timeZone,'Asia/Shanghai');assert.equal(initialRanking.body.limit,50);assert.equal(initialRanking.body.hasDemoBaseline,true);
 assert.ok(initialRanking.body.items.every((item:any)=>item.idea.example&&item.simulated&&item.score>0));
 const session=await request('session'); assert.equal(session.body.mode,'demo','只能对明确标记为demo的服务器执行这个测试'); assert.ok(cookie); assert.equal(session.body.authenticated,false);
 assert.match(session.response.headers.get('cache-control')||'',/private, no-store/); assert.match(session.response.headers.get('set-cookie')||'',/HttpOnly/);
 const invalidOrigin=await request('publish',{},true,{Origin:'https://attacker.invalid'}); assert.equal(invalidOrigin.response.status,403);
 const missingHeader=await request('publish',{},true,{'X-Requested-With':''}); assert.equal(missingHeader.response.status,403);
 const getWrite=await request('demoAdmin'); assert.equal(getWrite.response.status,405);
 assert.equal((await request('ranking',{},true)).response.status,405);
 const denied=await request('admin'); assert.equal(denied.response.status,403);
 const input={type:'need',body:'这是一条用于实际接口验证的私密内容，在审核前不能公开出现。',title:'伪造标题',nickname:'伪造昵称',locationId:'cn-beijing',tags:['工作'],intent:'希望得到建议',acceptsContact:false,consent:true};
 const submissions=await Promise.all(Array.from({length:8},()=>request('publish',{input,idempotencyKey:'http-concurrent-001'},true)));
 assert.ok(submissions.every(r=>r.response.ok)); const id=submissions[0].body.id; assert.ok(submissions.every(r=>r.body.id===id));
 assert.equal(submissions[0].body.location,null); assert.equal(submissions[0].body.nickname,'一位点灯的人'); assert.equal(submissions[0].body.title,Array.from(input.body).slice(0,28).join(''));
 assert.equal((await request('mine')).body.length,1); assert.equal((await request('detail',{id})).response.status,404);
 assert.ok(!(await request('list')).body.ideas.some((i:{id:string})=>i.id===id));
 assert.ok(!(await request('ranking')).body.items.some((item:any)=>item.idea.id===id));
 const forgedAdmin=await request('moderate',{target:'idea',id,decision:'approve',reason:'',admin:true},true); assert.equal(forgedAdmin.response.status,403);
 const elevated=await request('demoAdmin',{},true);
 if(elevated.response.status===403) { console.log('Production demo correctly refuses administrator simulation; remaining moderation checks require npm run dev.'); return; }
 assert.equal(elevated.response.status,200);
 assert.equal((await request('moderate',{target:'idea',id,decision:'approve',reason:''},true)).response.status,200);
 const publicBody=(await request('detail',{id})).body;
 for(const field of ['owner','owner_id','email','status','rejectionReason'])assert.equal(field in publicBody,false);
 const reactions=await Promise.all(Array.from({length:8},()=>request('react',{id,kind:'support',active:true},true)));
 assert.ok(reactions.every(r=>r.body.supports===1));
 assert.equal((await request('ranking')).body.items.find((item:any)=>item.idea.id===id).score,1);
 assert.equal((await request('react',{id,kind:'dislike',active:true},true,{Origin:'https://attacker.invalid'})).response.status,403);
 await request('react',{id,kind:'same_need',active:true},true);
 const dislikes=await Promise.all(Array.from({length:8},()=>request('react',{id,kind:'dislike',active:true},true)));
 assert.ok(dislikes.every(r=>r.response.ok&&r.body.dislikes===1&&r.body.supports===0&&r.body.sameNeeds===1&&r.body.reactions.dislike&&!r.body.reactions.support));
 assert.ok(!(await request('ranking')).body.items.some((item:any)=>item.idea.id===id),'zero score is not ranked');
 const switching=await Promise.all(Array.from({length:8},(_,index)=>request('react',{id,kind:index%2?'support':'dislike',active:true},true)));
 assert.ok(switching.every(r=>r.response.ok&&r.body.supports+r.body.dislikes===1&&r.body.sameNeeds===1&&r.body.reactions.support!==r.body.reactions.dislike));
 const state=(await request('reactions',{id})).body, afterSwitch=(await request('detail',{id})).body;
 assert.equal(afterSwitch.supports,Number(state.support));assert.equal(afterSwitch.dislikes,Number(state.dislike));assert.equal(state.same_need,true);
 const authoritative=await request('react',{id,kind:'support',active:true},true);
 assert.deepEqual(authoritative.body,{supports:1,sameNeeds:1,dislikes:0,reactions:{support:true,same_need:true,dislike:false}});
 const ranked=(await request('ranking')).body.items.find((item:any)=>item.idea.id===id);
 assert.equal(ranked.score,2);assert.equal(ranked.simulated,false);assert.equal(ranked.idea.example,false);assert.deepEqual(ranked.daily,{supports:1,sameNeeds:1,dislikes:0});
 for(const field of ['owner','owner_id','email','status','rejectionReason'])assert.equal(field in ranked.idea,false);
 await request('react',{id,kind:'support',active:false},true);await request('react',{id,kind:'same_need',active:false},true);
 assert.ok(!(await request('ranking')).body.items.some((item:any)=>item.idea.id===id));
 await request('react',{id,kind:'dislike',active:true},true);
 const cancelled=await Promise.all(Array.from({length:4},()=>request('react',{id,kind:'dislike',active:false},true)));
 assert.ok(cancelled.every(r=>r.body.dislikes===0&&r.body.supports===0&&r.body.sameNeeds===0));
 await request('withdraw',{id},true); assert.equal((await request('detail',{id})).response.status,404);
 assert.equal((await request('react',{id,kind:'dislike',active:true},true)).response.status,404);
 assert.ok(!(await request('ranking')).body.items.some((item:any)=>item.idea.id===id));
 assert.equal((await request('contact',{id,message:'测试帮助说明，服务未配置时不得发送。',consent:true,idempotencyKey:'http-contact-001'},true)).response.status,410);
 const otherCookie=cookie; cookie=''; assert.equal((await request('mine')).body.length,0); assert.equal((await request('detail',{id})).response.status,404); cookie=otherCookie;
 console.log('PASS: placement/ranking without identity cookie, explicit simulated daily baseline, forged geography ignored, derived public fields, HTTP CSRF, method separation, private cache, delayed identity, concurrent publish/reaction idempotency, support/dislike mutual exclusion and cancellation, independent same-need, authoritative states, positive daily score, moderation/DTO privacy, withdrawal, honest mail failure, cross-session isolation.');
}
void run();
