import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareCityScene } from '../src/lib/city-transition';
import { CITY_SCENES, DREAM_CITY, type CityScene } from '../src/lib/city-scenes';
const original = globalThis.Image;
const requested: TestImage[] = [];
class TestImage {
  onload: (()=>void)|null = null;
  onerror: (()=>void)|null = null;
  decoding = '';
  src = '';
  complete = true;
  naturalWidth = 1672;
  private finishDecode: ()=>void = ()=>{};
  private decoded = new Promise<void>(resolve=>{this.finishDecode=resolve;});
  constructor() { requested.push(this); }
  decode() { return this.decoded; }
  finish() { this.finishDecode(); }
}
globalThis.Image = TestImage as unknown as typeof Image;
after(()=>{globalThis.Image=original;});
const scene = (id:string):CityScene=>({...DREAM_CITY,id,image:`/test-city-${id}.webp`,dayImage:`/test-city-${id}-day.webp`});

test('preparing and painting share one image, and readiness waits for decoding', async()=>{
  const input=scene('decode'),a=prepareCityScene(input),b=prepareCityScene(input);
  assert.equal(a,b); const image=requested.at(-1)!;
  let ready=false;void a.then(()=>{ready=true;});
  image.onload?.();await Promise.resolve();assert.equal(ready,false);
  image.finish();assert.equal(await a,image);
  assert.equal(prepareCityScene(input),a);
});
test('a failed city image rejects and can be retried instead of caching a failed transition', async()=>{
  const input=scene('retry'),first=prepareCityScene(input),failed=requested.at(-1)!;
  const error=assert.rejects(first,/could not be loaded/);failed.onerror?.();await error;
  const retry=prepareCityScene(input),next=requested.at(-1)!;assert.notEqual(next,failed);
  next.onload?.();next.finish();assert.equal(await retry,next);
});
test('an unmapped city prepares the explicitly generic city artwork',async()=>{
  const ready=prepareCityScene('city-without-custom-art'),image=requested.at(-1)!;
  assert.equal(image.src,DREAM_CITY.image);image.onload?.();image.finish();await ready;
});
test('a stalled decode times out, clears handlers, and permits a fresh retry',async context=>{
  context.mock.timers.enable({apis:['setTimeout']});
  const input=scene('timeout'),first=prepareCityScene(input),stalled=requested.at(-1)!;
  const rejected=assert.rejects(first,/timed out/);
  stalled.onload?.();
  context.mock.timers.tick(10_000);await rejected;
  assert.equal(stalled.onload,null);assert.equal(stalled.onerror,null);assert.equal(stalled.src,'');
  stalled.finish();await Promise.resolve();
  const retry=prepareCityScene(input),next=requested.at(-1)!;
  assert.notEqual(next,stalled);next.onload?.();next.finish();assert.equal(await retry,next);
});

test('day and night decode independently, with same-URL callers sharing only the matching pending image', async()=>{
  const input=scene('variants');
  const night=prepareCityScene(input),nightImage=requested.at(-1)!;
  const day=prepareCityScene(input,'day'),dayImage=requested.at(-1)!;
  assert.notEqual(day,night);assert.notEqual(dayImage,nightImage);
  assert.equal(nightImage.src,input.image);assert.equal(dayImage.src,input.dayImage);
  assert.equal(prepareCityScene(input,'night'),night);assert.equal(prepareCityScene(input,'day'),day);
  assert.equal(prepareCityScene({...input,id:'same-images-other-identity'},'day'),day);
  let nightReady=false;void night.then(()=>{nightReady=true;});
  dayImage.onload?.();dayImage.finish();assert.equal(await day,dayImage);
  assert.equal(nightReady,false,'Day decode must not mark the night image ready');
  nightImage.onload?.();nightImage.finish();assert.equal(await night,nightImage);
});

test('a failed daytime image leaves the cached night intact and retries the daytime URL',async()=>{
  const input=scene('day-retry');
  const night=prepareCityScene(input),nightImage=requested.at(-1)!;
  nightImage.onload?.();nightImage.finish();await night;
  const day=prepareCityScene(input,'day'),failed=requested.at(-1)!;
  const rejected=assert.rejects(day,/could not be loaded/);failed.onerror?.();await rejected;
  assert.equal(failed.src,'');assert.equal(failed.onload,null);assert.equal(failed.onerror,null);
  assert.equal(prepareCityScene(input),night);
  const retry=prepareCityScene(input,'day'),next=requested.at(-1)!;
  assert.notEqual(next,failed);assert.notEqual(retry,day);assert.equal(next.src,input.dayImage);
  next.onload?.();next.finish();assert.equal(await retry,next);
});

test('the four-image LRU counts day/night URLs separately and refreshes recency on a cache hit',async()=>{
  const first=scene('lru-a'),second=scene('lru-b'),third=scene('lru-c');
  const loaded=async(input:CityScene,variant:'night'|'day')=>{
    const promise=prepareCityScene(input,variant),image=requested.at(-1)!;
    image.onload?.();image.finish();await promise;return {promise,image};
  };
  const firstNight=await loaded(first,'night'),firstDay=await loaded(first,'day');
  const secondNight=await loaded(second,'night'),secondDay=await loaded(second,'day');
  assert.equal(prepareCityScene(first,'night'),firstNight.promise); // A-day is now the oldest URL.
  await loaded(third,'night');
  const before=requested.length;
  assert.equal(prepareCityScene(first,'night'),firstNight.promise);
  assert.equal(prepareCityScene(second,'night'),secondNight.promise);
  assert.equal(prepareCityScene(second,'day'),secondDay.promise);
  assert.equal(requested.length,before,'The three recently used URLs must still be decoded');
  const reloadedDay=prepareCityScene(first,'day'),replacement=requested.at(-1)!;
  assert.equal(requested.length,before+1,'Only the evicted day URL requires a new image');
  assert.notEqual(reloadedDay,firstDay.promise);assert.notEqual(replacement,firstDay.image);
  assert.equal(replacement.src,first.dayImage);
  replacement.onload?.();replacement.finish();await reloadedDay;
});

test('string and missing-city preparation choose the selected day variant including the honest fallback',async()=>{
  for(const [input,expected] of [['cn-hangzhou',CITY_SCENES['cn-hangzhou'].dayImage],['not-a-mapped-city',DREAM_CITY.dayImage]] as const){
    const ready=prepareCityScene(input,'day'),image=requested.at(-1)!;
    assert.equal(image.src,expected);image.onload?.();image.finish();assert.equal(await ready,image);
  }
  assert.equal(prepareCityScene(undefined,'day'),prepareCityScene('not-a-mapped-city','day'));
});
