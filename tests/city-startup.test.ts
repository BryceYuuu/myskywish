import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { cityStartup, hasCityFrame, initialStartup } from '../src/components/city3d/city-startup';
import { districts } from '../src/components/city3d/districts';
import { buildCityGeometryAsync } from '../src/components/city3d/city-geometry-client';
import { flatTerrain, type CityFile, districtSurface, readDistrictSurface } from '../src/components/city3d/city-data';

const drawing = cityStartup(initialStartup, { type: 'loaded' });
const frame = { type: 'frame', lightweight: false } as const;
const failure = { type: 'render-error', lightweight: false } as const;

test('only a painted frame reveals the canvas, not the module or geometry download', () => {
  assert.equal(cityStartup(initialStartup, frame).phase, 'loading');
  assert.equal(drawing.phase, 'drawing');
  const visible=cityStartup(drawing, frame);
  assert.equal(visible.phase, 'visible');
  assert.equal(cityStartup(visible,{type:'loaded'}),visible,'a late module cannot cover the painted city');
  const failed = cityStartup(initialStartup, {type: 'load-error'});
  assert.ok(failed.reason);
  assert.equal(cityStartup(failed, {type:'loaded'}).phase, 'failed');
});

test('requires a real draw and a live drawing buffer without relying on screen readback', () => {
  const context = {
    drawingBufferWidth: 1080, drawingBufferHeight: 660, isContextLost: () => false,
    readPixels() { throw new Error('Pixel readback unavailable'); },
  };
  const painted = (draws:number) => hasCityFrame(context as unknown as WebGLRenderingContext, draws);
  assert.equal(painted(0), false);
  assert.equal(painted(1), true);
  context.drawingBufferWidth = 0;
  assert.equal(painted(2), false);
  context.drawingBufferWidth = 1080;
  context.isContextLost = () => true;
  assert.equal(painted(3), false);
});

test('context loss retries once and rejects any late signals from the first canvas', () => {
  const visible = cityStartup(drawing, frame);
  for (const start of [drawing,visible]) {
    const next = cityStartup(start,failure);
    assert.deepEqual(next,{phase:'drawing', lightweight:true});
    assert.equal(cityStartup(next,frame),next);
    assert.equal(cityStartup(next,failure),next);
    assert.equal(cityStartup(next,{...frame,lightweight:true}).phase,'visible');
    const failed = cityStartup(next,{...failure,lightweight:true});
    assert.equal(failed.phase,'failed');
    assert.ok(failed.reason);
  }
});

test('both poster orientations ship for every focused city', () => {
  for (const id of [...Object.keys(districts),'cn-hangzhou']) {
    for (const suffix of ['','-portrait']) assert.ok(existsSync('public/assets/city3d/posters/'+id+suffix+'.webp'));
  }
});

test('a stalled geometry worker falls back, but an abandoned visit does not rebuild', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis,'Worker');
  let terminated = 0;
  class Stalled {
    postMessage() {}
    terminate() { terminated++; }
  }
  Object.defineProperty(globalThis,'Worker',{configurable:true,value:Stalled});
  t.after(() => {
    if (original) Object.defineProperty(globalThis,'Worker',original);
    else Reflect.deleteProperty(globalThis,'Worker');
  });
  t.mock.timers.enable({apis:['setTimeout']});
  const cancel = new AbortController();
  const abandoned = buildCityGeometryAsync({} as CityFile,flatTerrain,'cn-shanghai',cancel.signal);
  cancel.abort();
  await assert.rejects(abandoned,{name:'AbortError'});
  assert.equal(terminated,1,'the last abandoned request releases its worker immediately');
  const file:CityFile = { city:'上海',radius:8000,attribution:'',buildings:[{h:20,p:[0,0,100,0,100,100,0,100]}],roads:[],labels:[],water:[],rivers:[],green:[] };
  const work = buildCityGeometryAsync(file,flatTerrain,'cn-shanghai');
  const alsoCancelled=new AbortController();
  const second=buildCityGeometryAsync(file,flatTerrain,'cn-hangzhou',alsoCancelled.signal);
  alsoCancelled.abort();
  await assert.rejects(second,{name:'AbortError'});
  assert.equal(terminated,1,'a different city is still waiting on this worker');
  t.mock.timers.tick(15001);
  const result = await work;
  assert.equal(terminated,2,'the stalled replacement worker is also released');
  assert.ok(result.real.pos.length);
});

test('each district uses one packed texture with a water mask, vegetation and street lights', async () => {
  for (const id of Object.keys(districts)) {
    const bytes=Uint8Array.from(readFileSync('public/assets/city3d/surfaces/'+id+'.bin'));
    const data=await readDistrictSurface(bytes.buffer);
    assert.equal(data.length,4*1024*1024);
    const maxima=[0,0,0,0];
    for (let i=0;i<data.length;i++) maxima[i%4]=Math.max(maxima[i%4],data[i]);
    assert.ok(maxima.every(v=>v>0),id);
    // Local contact shadows, unlit ground, asphalt and kerbs survive the packed upload.
    const tones = new Set<number>();
    for (let i=3;i<data.length && tones.size<17;i+=4) tones.add(data[i]);
    assert.ok(tones.has(128) && Math.min(...tones)<100,id);
    if(id==='it-venice'){
      // The Grand Canal has no car roads in this tile. Check the water mask instead.
      assert.equal(maxima[3],128);
      assert.equal(maxima[0],255);
    }else assert.ok(tones.has(176) && maxima[3]>=224,id);
    const maps=districtSurface(data);
    assert.equal(maps.day,maps.night);
    assert.equal(maps.night,maps.water);
    assert.equal(maps.water.image.data,data);
    maps.day.dispose();
  }
});
