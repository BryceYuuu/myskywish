import test from 'node:test';
import assert from 'node:assert/strict';
import {CITIES_3D} from '../src/lib/city3d';
import {cityInvitations} from '../src/lib/city-invitations';
import {closestCity,journal,nextCity,nextStopHint,opensGlobe,requestArrival} from '../src/lib/city-journey';

test('all model centres lead to their own city with separate local invitations',()=>{
  for(const c of CITIES_3D) assert.equal(closestCity(...c.center)?.id,c.id);
  assert.deepEqual(Object.keys(cityInvitations).sort(),CITIES_3D.map(c=>c.id).sort());
  assert.equal(new Set(Object.values(cityInvitations)).size,CITIES_3D.length);
  assert.ok(Object.values(cityInvitations).every(text=>text.trim() && text.length<25));
});

test('an unmodelled location takes the nearest great-circle route',()=>{
  assert.equal(closestCity(35.44,139.64)?.id,'jp-tokyo'); // Yokohama
  assert.equal(closestCity(-17.8,179.99)?.id,'nz-auckland');
  assert.equal(closestCity(-17.8,-179.99)?.id,'nz-auckland');
  assert.equal(closestCity(NaN,0),undefined);
  assert.equal(closestCity(91,120),undefined);
  assert.equal(closestCity(1,182),undefined);
});

function locate(refresh=false) {
  const stops:string[]=[];
  let accept!:PositionCallback, deny!:PositionErrorCallback, options:PositionOptions|undefined;
  const cancel=requestArrival({geolocation:{getCurrentPosition(ok,fail,settings) {
    accept=ok;
    deny=fail!;
    options=settings;
  }}},refresh,city=>stops.push(city?.id??'fallback'));
  return {
    stops,cancel,options,
    success:()=>accept({coords:{latitude:35.44,longitude:139.64}} as GeolocationPosition),
    reject:()=>deny({} as GeolocationPositionError),
  };
}

test('a 3.1 second location result commits the nearest stop without first loading a fallback',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const request=locate();
  assert.equal(request.options?.maximumAge,180_000);
  t.mock.timers.tick(1800);
  assert.deepEqual(request.stops,[]);
  t.mock.timers.tick(1300);
  request.success();
  t.mock.timers.tick(5000);
  assert.deepEqual(request.stops,['jp-tokyo']);
});

test('timeout, refusal and manual cancellation all ignore late position callbacks',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const waiting=locate(), retry=locate(true), skipped=locate();
  assert.equal(retry.options?.maximumAge,0);
  retry.reject();
  skipped.cancel();
  t.mock.timers.tick(4499);
  assert.deepEqual(waiting.stops,[]);
  assert.deepEqual(retry.stops,['fallback']);
  t.mock.timers.tick(1);
  for(const request of [waiting,retry,skipped])request.success();
  assert.deepEqual(waiting.stops,['fallback']);
  assert.deepEqual(retry.stops,['fallback']);
  assert.deepEqual(skipped.stops,[]);
});

test('missing or inaccessible location falls back immediately',()=>{
  const stops:string[]=[];
  requestArrival({},false,()=>stops.push('missing'));
  requestArrival({get geolocation():never {throw new Error('blocked');}},false,()=>stops.push('blocked'));
  assert.deepEqual(stops,['missing','blocked']);
});

test('idle next-stop hints only warm maps on known fast Wi-Fi or wired connections',()=>{
  const wifi={type:'wifi',effectiveType:'4g',downlink:9};
  for(const connection of [undefined,{}, {...wifi,saveData:true},{...wifi,effectiveType:'3g'},{...wifi,downlink:4.99}]){
    assert.equal(nextStopHint(connection),'none');
  }
  assert.equal(nextStopHint({...wifi,type:'cellular'}),'poster');
  assert.equal(nextStopHint({downlink:10}),'poster');
  assert.equal(nextStopHint({...wifi,downlink:7}),'poster');
  assert.equal(nextStopHint(wifi),'map');
  assert.equal(nextStopHint({...wifi,type:'ethernet'}),'map');
});

test('a full journey never repeats a city until all are visited',()=>{
  assert.deepEqual(journal(['cn-nanjing','not-a-city',false,'cn-nanjing']),['cn-nanjing']);
  assert.deepEqual(journal(null),[]);
  const visited:string[]=[];
  let current=CITIES_3D[0];
  for(let i=0;i<CITIES_3D.length;i++){
    assert.ok(!visited.includes(current.id));
    visited.unshift(current.id);
    current=nextCity(current,visited);
  }
  assert.equal(current.id,CITIES_3D[0].id);
});

test('rapid next taps never bounce between unrendered stops or mutate the journal',()=>{
  for(const start of CITIES_3D){
    const history=[start.id];
    const passing:string[]=[];
    let current=start;
    for(let i=0;i<8;i++){
      const next=nextCity(current,history,passing);
      assert.notEqual(next.id,current.id);
      assert.ok(!passing.includes(next.id));
      passing.unshift(current.id);
      current=next;
    }
    assert.deepEqual(history,[start.id]);
  }
});

test('near the end, a skipped final stop returns to the pool only after recent departures expire',()=>{
  const ids=CITIES_3D.map(city=>city.id);
  assert.equal(nextCity(CITIES_3D[1],ids.slice(1),[ids[0]]).id,ids.at(-1));
  assert.equal(nextCity(CITIES_3D[1],ids.slice(1),[]).id,ids[0]);
  assert.equal(nextCity(CITIES_3D[1],ids,[ids.at(-1)!]).id,ids.at(-2));
});

test('geolocation is bypassed for mapped cities, shared wishes and old globe filters',()=>{
  for(const query of ['view=globe','city=cn-hangzhou','idea=abc','q=art','country=CN','webgl=off']){
    assert.ok(opensGlobe(new URLSearchParams(query)));
  }
  for(const query of ['','stop=gb-london','season=christmas','utm_source=postcard']){
    assert.ok(!opensGlobe(new URLSearchParams(query)));
  }
});
