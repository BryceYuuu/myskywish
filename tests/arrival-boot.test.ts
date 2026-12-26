import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {arrivalHints} from '../src/lib/arrival-hints';
import {closestCity} from '../src/lib/city-journey';
import {cityMapUrl} from '../src/lib/city-map-url';

type Receive=(id?:string)=>void;
function enter(state: PermissionState, cache:string[]=[], search='') {
  const window=new EventTarget() as EventTarget & {__cityArrival?: {
    claim:(receive: Receive)=>(()=>void)|undefined;preview:()=>string;
  }};
  const links:{href:string;as:string}[]=[];
  const timers=new Map<number,()=>void>();
  let requests=0,position:((data:{coords:{latitude:number;longitude:number}})=>void)|undefined;
  const preview={style:{},dataset:{} as Record<string,string>};
  runInNewContext(arrivalHints.slice(8,-9),{
    window,location:{search},URLSearchParams,
    navigator:{permissions:{query:()=>Promise.resolve({state})},
      geolocation:{getCurrentPosition(success:typeof position){position=success;requests++;}}},
    sessionStorage:{getItem:()=> 'christmas'},
    localStorage:{getItem:(key:string)=>key==='planet:city-packs:v1'?JSON.stringify(cache.map(path=>[path,100])):
      key==='planet:visited-cities:v1'?'["cn-hangzhou"]':null},
    document:{querySelector:()=>preview,createElement:()=>({}),head:{appendChild:(link:typeof links[number])=>links.push(link)}},
    matchMedia:()=>({matches:true}),setTimeout:(fn:()=>void,ms:number)=>{timers.set(ms,fn);return ms;},
    clearTimeout:(id:number)=>timers.delete(id),
  });
  return {window,preview,timers,links,requests:()=>requests,locate:(latitude:number,longitude:number)=>position?.({coords:{latitude,longitude}}),
    data:()=>links.filter(l=>l.as==='fetch').map(l=>l.href)};
}

test('authorized location downloads only the chosen map and hands the same city to the app',async()=>{
  for(const [lat,lng] of [[22.54,114.05],[32.06,118.78],[-17,-179.9]]){
    const page=enter('granted');
    await Promise.resolve();
    assert.deepEqual(page.data(),[]);
    page.locate(lat,lng);
    const id=closestCity(lat,lng)!.id;
    assert.equal(page.requests(),1);
    assert.equal(page.data()[0],cityMapUrl(id));
    assert.ok(page.data().every(path=>path.includes(id)));
    assert.equal(page.window.__cityArrival?.preview(),id);
    const received:(string|undefined)[]=[];
    page.window.__cityArrival?.claim(city=>received.push(city));
    page.locate(31,120);
    assert.deepEqual(received,[id]);
    assert.equal(page.window.__cityArrival,undefined);
    assert.equal(page.timers.size,0);
  }
});

test('prompt and deep link do not start a background permission request',async()=>{
  const waiting=enter('prompt'),manual=enter('granted',[],'?stop=cn-nanjing');
  await Promise.resolve();
  assert.equal(waiting.requests()+manual.requests(),0);
  assert.deepEqual(waiting.data(),[]);
  assert.equal(waiting.window.__cityArrival,undefined);
  assert.equal(manual.data()[0],cityMapUrl('cn-nanjing'));
});

test('denial, timeout, navigation and handoff reject stale results and avoid redundant preloads',async()=>{
  const denied=enter('denied',[cityMapUrl('cn-hangzhou')]), timeout=enter('granted'),left=enter('granted'),claimed=enter('granted');
  await Promise.resolve();
  assert.equal(denied.requests(),0);
  assert.ok(!denied.data().includes(cityMapUrl('cn-hangzhou')));
  assert.ok(denied.data().some(url=>url.includes('cn-hangzhou')));
  timeout.timers.get(4500)!();
  timeout.locate(22.54,114.05);
  assert.equal(timeout.data()[0],cityMapUrl('cn-hangzhou'));
  left.window.dispatchEvent(new Event('popstate'));
  left.locate(22.54,114.05);
  assert.deepEqual(left.data(),[]);
  const received:(string|undefined)[]=[];
  claimed.window.__cityArrival?.claim(city=>received.push(city));
  claimed.window.dispatchEvent(new Event('pagehide'));
  claimed.window.dispatchEvent(new Event('pageshow'));
  claimed.locate(22.54,114.05);
  assert.deepEqual(received,['cn-shenzhen']);
  assert.deepEqual(claimed.data(),[]);
});

test('an already claimed request keeps its deadline through history restoration',async()=>{
  const page=enter('granted');
  await Promise.resolve();
  const received:(string|undefined)[]=[];
  page.window.__cityArrival?.claim(city=>received.push(city));
  page.window.dispatchEvent(new Event('popstate'));
  page.timers.get(4500)!();
  page.locate(22.54,114.05);
  assert.deepEqual(received,[undefined]);
});
