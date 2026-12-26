import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { GET, POST } from '../../src/app/api/app/route';

// Exercise real HTTP Request/Response validation without starting a server or
// touching the preview database. The parent gives this process an isolated SQLite path.
const origin='http://127.0.0.1:3002';
let cookie='';
async function request(action:string,data:Record<string,unknown>={},write=false) {
 const headers:Record<string,string>={...(cookie?{Cookie:cookie}:{}),...(write?{'Content-Type':'application/json',Origin:origin,'X-Requested-With':'inspiration-planet'}:{})};
 const url=write?`${origin}/api/app`:`${origin}/api/app?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}`;
 const req=new NextRequest(url,{method:write?'POST':'GET',headers,body:write?JSON.stringify({action,...data}):undefined});
 const response=await (write?POST(req):GET(req));
 const issued=response.headers.get('set-cookie');if(issued)cookie=issued.split(';')[0];
 return {status:response.status,body:await response.json()};
}
async function run() {
 assert.equal((await request('session')).body.mode,'demo');
 const input={type:'dream',tags:[],intent:'只是分享',acceptsContact:false,consent:true};
 const ids:string[]=[];
 for(const [index,body] of ['四个字符','😀'.repeat(4),'字'.repeat(1001),'😀'.repeat(1001)].entries()) {
  const result=await request('publish',{input:{...input,body},idempotencyKey:`http-invalid-${index}`},true);
  assert.equal(result.status,400);assert.equal(result.body.error,'正文请填写 5–1000 个字符');
 }
 assert.equal((await request('mine')).body.length,0);
 for(const [index,body] of ['想去看星星','😀'.repeat(5),'😀'.repeat(1000)].entries()) {
  const result=await request('publish',{input:{...input,body:` \n${body}\t `},idempotencyKey:`http-valid-${index}`},true);
  assert.equal(result.status,200);assert.equal(result.body.body,body);assert.equal(result.body.title,Array.from(body).slice(0,28).join(''));assert.equal(result.body.status,'pending');
  ids.push(result.body.id);
  const edited=await request('edit',{id:result.body.id,input:{...input,body:'五个字愿望'}},true);
  assert.equal(edited.status,200);assert.equal(edited.body.body,'五个字愿望');
  const invalid=await request('edit',{id:result.body.id,input:{...input,body:'四个字符'}},true);
  assert.equal(invalid.status,400);assert.match(invalid.body.error,/5–1000/);
 }
 const own=(await request('mine')).body;assert.equal(own.length,3);assert.ok(own.every((idea:{body:string})=>idea.body==='五个字愿望'));
 const list=(await request('list')).body;assert.ok(list.ideas.every((idea:{id:string})=>!ids.includes(idea.id)));
 console.log('PASS: real route Request/Response checks trim, Unicode 4/5/1000/1001, publish/edit, unchanged failed edits and pending privacy in temporary SQLite.');
}
void run();
