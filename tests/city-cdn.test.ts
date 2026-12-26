import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const edge = 'https://cdn.example.invalid';
const map = '/assets/city3d/packed/cn-nanjing.bin?v=0123456789abcdef';
const stop = new AbortController().signal;
const base = '/assets/city3d/';
const stamp = '0123456789abcdef';

// Like an enabled build, with only local mock responses. Test files are isolated.
process.env.NEXT_PUBLIC_CITY_CDN = edge;
process.env.NEXT_PUBLIC_CITY_PACK_VERSION = stamp;
process.env.NEXT_PUBLIC_CITY_PACKED_TERRAIN = stamp;
process.env.NEXT_PUBLIC_CITY_DETAIL_VERSION = stamp;
process.env.NEXT_PUBLIC_CITY_TEXTURES = JSON.stringify({ 'surfaces/cn-nanjing.bin': stamp });

test('only versioned public city binaries use the fixed CDN', async () => {
  const {cityDeliveryUrl} = await import('../src/lib/city-cdn');
  for (const name of ['packed/cn-nanjing','packed/terrain/cn-nanjing','packed/surfaces/cn-nanjing','lanes/cn-hangzhou','packed/landmark-grain']) {
    const url = base + name + '.bin?v=' + stamp;
    assert.equal(cityDeliveryUrl(url), edge + url);
  }
  for (const url of ['/api/app','/admin',edge+map,map+'#extra',map+'&key=1',map.split('?')[0],
    base+'packed/../user.bin?v='+stamp,base+'packed/geometry-'+stamp+'.js',base+'cn-nanjing.json']) {
    assert.equal(cityDeliveryUrl(url),url);
  }
});

test('arrival hints, final map, terrain and surface requests agree; location does not guess', async () => {
  const {arrivalHints} = await import('../src/lib/arrival-hints');
  const {cityMapUrl,cityTerrainUrl,cityTextureUrl} = await import('../src/lib/city-map-url');
  const {cityDeliveryUrl} = await import('../src/lib/city-cdn');
  const id='cn-nanjing';
  for (const search of ['','?stop='+id,'?view=globe']) {
    const requests: string[] = [];
    runInNewContext(arrivalHints.slice(8,-9), {
      URLSearchParams,location:{search},navigator:{geolocation:{}},matchMedia:()=>({matches:true}),
      document:{querySelector:()=>null,createElement:()=>({}),head:{appendChild:(l:HTMLLinkElement)=>{
        if (l.as==='fetch') { assert.equal(l.crossOrigin,'anonymous'); requests.push(l.href); }
        else assert.ok(l.href.startsWith(base));
      }}},
    });
    assert.deepEqual(requests, search.includes('stop') ? [
      cityMapUrl(id),cityTerrainUrl(id),cityTextureUrl(base+'surfaces/'+id+'.bin')
    ].map(cityDeliveryUrl) : []);
  }
});

test('a missing, truncated or non-binary edge response restarts the versioned file at origin', async t => {
  const {cityDownload}=await import('../src/lib/city3d-assets');
  const bad=[
    new Response(null,{status:404}), new Response(null,{status:503}),
    new Response('<html></html>',{headers:{'content-type':'text/html'}}),
    new Response(new Uint8Array([1,2]),{headers:{'content-length':'5','accept-ranges':'bytes','etag':'"edge"'}}),
    new Response(new Uint8Array([1,2]),{status:206,headers:{'content-range':'bytes 0-1/3'}}),
    new Response(null)
  ];
  const paths:string[]=[];
  t.mock.method(globalThis,'fetch',async(url:string,opts:RequestInit)=>{
    paths.push(url);
    if (url===edge+map) {
      assert.equal(opts.redirect,'error');
      return bad.shift()!;
    }
    assert.equal(opts.headers,undefined);
    return new Response(new Uint8Array([7,8,9]));
  });
  const cases=bad.length;
  for(let i=0;i<cases;i++) {
    const blob=await cityDownload(map,stop);
    assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())],[7,8,9]);
  }
  assert.deepEqual(paths,Array.from({length:cases},()=>[edge+map,map]).flat());
});

test('leaving a city cancels a stalled CDN request without starting an origin download',async t=>{
  const {cityDownload}=await import('../src/lib/city3d-assets');
  const controller=new AbortController();
  const f=t.mock.method(globalThis,'fetch',async (_:string,{signal}:{signal:AbortSignal})=>
    new Promise<Response>((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true})));
  const promise=cityDownload(map,controller.signal);
  controller.abort();
  await assert.rejects(promise,{name:'AbortError'});
  assert.equal(f.mock.callCount(),1);
});

test('idle edge times out once and the next selection avoids this edge for a minute',async t=>{
  const {cityDownload}=await import('../src/lib/city3d-assets');
  const {cityDeliveryUrl}=await import('../src/lib/city-cdn');
  Object.defineProperty(globalThis,'window',{value:{},configurable:true});
  t.after(()=>{Reflect.deleteProperty(globalThis,'window')});
  t.mock.timers.enable({apis:['setTimeout','Date'],now:1});
  const paths:string[]=[];
  t.mock.method(globalThis,'fetch',async(url:string,{signal}:{signal:AbortSignal})=>{
    paths.push(url);
    if(url===map)return new Response(new Uint8Array([5]));
    return new Promise<Response>((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
  });
  const request=cityDownload(map,stop);
  t.mock.timers.tick(3500);
  assert.equal((await request).size,1);
  assert.deepEqual(paths,[edge+map,map]);
  assert.equal(cityDeliveryUrl(map),map);
  t.mock.timers.tick(60_001);
  assert.equal(cityDeliveryUrl(map),edge+map);
});
