import assert from 'node:assert/strict';
import {test, type TestContext} from 'node:test';
import {AmbientAudio} from '../src/lib/ambient-audio';

function globals(t: TestContext, values: Record<string,unknown>) {
  for (const [key,value] of Object.entries(values)) {
    const before = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>{
      if(before) Object.defineProperty(globalThis,key,before);
      else Reflect.deleteProperty(globalThis,key);
    });
  }
}

const turn = () => new Promise<void>(resolve=>setImmediate(resolve));

test('known versioned map and elevation in device cache suppress preloads while a missing texture still warms',async t=>{
  const stamp='0123456789abcdef';
  const keys=['NEXT_PUBLIC_CITY_PACK_VERSION','NEXT_PUBLIC_CITY_PACKED_TERRAIN','NEXT_PUBLIC_CITY_TEXTURES','NEXT_PUBLIC_CITY_CDN'];
  const old=keys.map(k=>process.env[k]);
  t.after(()=>keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]}));
  process.env[keys[0]]=stamp;
  process.env[keys[1]]=stamp;
  process.env[keys[2]]=JSON.stringify({'surfaces/cn-nanjing.bin':stamp});
  process.env[keys[3]]='https://cdn.example.invalid';
  const {cityIntent}=await import('../src/lib/city-intent');
  const cache=['cn-nanjing','terrain/cn-nanjing'].map(name=>['/assets/city3d/packed/'+name+'.bin?v='+stamp,512]);
  const links:string[]=[];
  t.mock.timers.enable({apis:['setTimeout']});
  globals(t,{
    window:{caches:{},localStorage:{getItem:()=>JSON.stringify(cache)}},
    document:{querySelector:()=>null,createElement:()=>({}),head:{appendChild:(l:HTMLLinkElement)=>links.push(l.href)}},
  });
  cityIntent.request('cn-nanjing',true);
  assert.deepEqual(links,['https://cdn.example.invalid/assets/city3d/packed/surfaces/cn-nanjing.bin?v='+stamp]);
});

test('district hints respect data saver, low memory and missing connection information',async()=>{
  const {allowDistrictHint}=await import('../src/lib/city-intent');
  const wifi={connection:{type:'wifi',downlink:10}};
  assert.ok(allowDistrictHint(wifi,'next'));
  assert.ok(allowDistrictHint({},'search'));
  assert.equal(allowDistrictHint({},'next'),false);
  for(const browser of [{connection:{saveData:true}},{connection:{type:'cellular',downlink:9}},
    {connection:{effectiveType:'3g'}},{...wifi,deviceMemory:2},{...wifi,hardwareConcurrency:2}]){
    for(const why of ['search','next'] as const)assert.equal(allowDistrictHint(browser,why),false);
  }
});

test('only the latest stable search warms; dismissed sheets and background visits skip imports',async t=>{
  const {createDistrictHints}=await import('../src/lib/city-intent');
  const doc={hidden:false};
  const idle=new Map<number,()=>void>();
  globals(t,{document:doc,navigator:{connection:{type:'wifi',downlink:10}},
    window:{requestIdleCallback:(cb:()=>void)=>{idle.set(1,cb);return 1;},cancelIdleCallback:(k:number)=>idle.delete(k)}});
  t.mock.timers.enable({apis:['setTimeout']});
  const {district}=createDistrictHints();
  const loads:string[]=[];
  const load=async(id:string)=>loads.push(id);
  const first=district('cn-jinan','next',load);
  t.mock.timers.tick(250);
  assert.equal(idle.size,1);
  const stop=district('cn-yangzhou','search',load);
  assert.equal(idle.size,0);
  first?.();
  t.mock.timers.tick(349);
  assert.equal(idle.size,0);
  t.mock.timers.tick(1);
  assert.equal(idle.size,1);
  stop?.();
  assert.equal(idle.size,0);
  district('cn-shanghai','search',load);
  t.mock.timers.tick(350);
  doc.hidden=true;
  idle.get(1)!();
  assert.deepEqual(loads,[]);
  doc.hidden=false;
  district('cn-nanjing','search',load);
  t.mock.timers.tick(350);
  idle.get(1)!();
  assert.deepEqual(loads,['cn-nanjing']);
});

test('district warming has only two unused module slots and one import in flight',async t=>{
  const {createDistrictHints}=await import('../src/lib/city-intent');
  globals(t,{window:{},document:{hidden:false},navigator:{}});
  t.mock.timers.enable({apis:['setTimeout']});
  const {district,confirm}=createDistrictHints();
  const loads:string[]=[];
  const ready=Promise.withResolvers<void>();
  const queue=(id:string)=>{
    district(id,'search',async(place)=>{loads.push(place);await ready.promise;});
    t.mock.timers.tick(350);
  };
  queue('cn-nanjing');queue('cn-yangzhou');
  assert.deepEqual(loads,['cn-nanjing']);
  ready.resolve();await turn();
  queue('cn-nanjing');queue('cn-yangzhou');await turn();
  queue('cn-hangzhou');
  assert.deepEqual(loads,['cn-nanjing','cn-yangzhou']);
  confirm('cn-nanjing');
  queue('cn-hangzhou');
  assert.deepEqual(loads,['cn-nanjing','cn-yangzhou','cn-hangzhou']);
});

function player(t:TestContext){
  const priorities:RequestPriority[]=[];
  const page=new EventTarget();
  const scene={busy:true};
  const gain={cancelAndHoldAtTime(){},linearRampToValueAtTime(){}};
  class Context {
    state='running';
    resume(){return Promise.resolve()}
    suspend(){return Promise.resolve()}
    close(){return Promise.resolve()}
    createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}}}
    createGain(){return {gain,connect(){},disconnect(){}}}
    decodeAudioData(){return Promise.resolve({})}
  }
  t.mock.timers.enable({apis:['setTimeout']});
  globals(t,{window:Object.assign(page,{AudioContext:Context}),navigator:{},document:{
    querySelector:(s:string)=>s.includes('.journey-sheet')?scene.busy:true,
  }});
  t.mock.method(globalThis,'fetch',async (_:string,options:RequestInit)=>{
    priorities.push(options.priority!);
    return new Response(new Uint8Array([1,2]));
  });
  const music=new AmbientAudio();
  t.after(()=>music.dispose());
  return {priorities,page,music,scene};
}

test('automatic audio gives city changes a quiet interval and downloads at low priority',async t=>{
  const {priorities,page,music,scene}=player(t);
  const track=music.play('rain',true);
  await turn();
  t.mock.timers.tick(1500);
  scene.busy=false;
  page.dispatchEvent(new Event('planet:city-frame'));
  t.mock.timers.tick(499);
  assert.deepEqual(priorities,[]);
  t.mock.timers.tick(1);
  await track;
  assert.deepEqual(priorities,['low']);
  assert.ok(music.getSnapshot().playing);
});

test('user playback bypasses the wait and promotes the same pending welcome without a duplicate fetch',async t=>{
  const {music,priorities}=player(t);
  const track=music.play('rain',true);
  await turn();
  assert.equal(track,music.play('rain'));
  await track;
  assert.deepEqual(priorities,['high']);
});

test('pausing before the city settles cancels automatic audio without a later download',async t=>{
  const {music,priorities}=player(t);
  const track=music.play('rain',true);
  await turn();
  music.pause();
  t.mock.timers.tick(12000);
  await track;
  assert.deepEqual(priorities,[]);
  assert.equal(music.getSnapshot().status,'paused');
});
