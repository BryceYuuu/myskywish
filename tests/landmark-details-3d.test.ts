import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate, setTimeout as delay } from 'node:timers/promises';
import { DataTexture, Vector3, RepeatWrapping, LinearMipmapLinearFilter } from 'three';
import { districtCloseUp, districts, districtOpening } from '../src/components/city3d/districts';
import { hangzhouView } from '../src/components/city3d/hangzhou-views';
import { flatTerrain } from '../src/components/city3d/city-data';
import { makeUniforms } from '../src/components/city3d/city-shaders';
import { generateLandmarkGrain } from '../src/lib/landmark-grain';
import { loadGrain } from '../src/components/city3d/landmarks/finishes';
import { districtMaterial } from '../src/components/city3d/landmarks/district-material';

test('close-ups respect the site transform, controls and orientation in all featured cities', () => {
  const ids = [...Object.keys(districts), 'cn-hangzhou'];
  assert.equal(ids.length,234);
  for (const id of ids) {
    const ranges = [];
    for (const aspect of [390/844, 1, 16/9]) {
      const shot = id === 'cn-hangzhou' ? hangzhouView(0,flatTerrain,aspect)
        : districtCloseUp(id,flatTerrain.at,aspect);
      assert.ok(shot,id);
      const camera = new Vector3(...shot.position), target = new Vector3(...shot.target);
      const distance = camera.distanceTo(target);
      assert.ok(distance >= 5 && camera.y > target.y && target.y <= 46,id);
      ranges.push(distance);
      if (districts[id]) {
        const opening = districtOpening(districts[id]!,aspect);
        assert.notDeepEqual(shot.position,opening.position);
        if (districts[id]!.code >= 5) {
          const lifted = districtCloseUp(id,()=>12,aspect)!;
          assert.ok(Math.abs(lifted.position[1]-camera.y-12)<1e-5);
          assert.ok(Math.abs(lifted.target[1]-target.y-12)<1e-5);
        }
      }
    }
    assert.ok(ranges[0] >= ranges[2],id);
  }
  assert.equal(districtCloseUp('xx-unknown',flatTerrain.at,1),undefined);
});

const bytes = Uint8Array.from(readFileSync('public/assets/city3d/landmark-grain.bin'));
test('the offline bake and interruptible client bake both reproduce every original channel', async () => {
  assert.deepEqual(await generateLandmarkGrain(), bytes);
  assert.deepEqual(await generateLandmarkGrain(new AbortController().signal), bytes);
  const abort = new AbortController();
  const pending = generateLandmarkGrain(abort.signal);
  abort.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('one local detail texture serves the entire site and is released when leaving', async t => {
  assert.equal(bytes.byteLength,256*256*4);
  const u = makeUniforms(), relief = new DataTexture();
  const material = districtMaterial(u,relief,64);
  const fetcher = t.mock.method(globalThis,'fetch', async () => new Response(bytes));
  loadGrain(u)(); // Navigation cancels the first slice without falling back to the network.
  const dispose = loadGrain(u);
  const deadline = performance.now() + 3000;
  while (!u.uGrainReady.value && performance.now() < deadline) await delay(5);
  assert.equal(fetcher.mock.callCount(), 0);
  const grain = u.uGrain.value;
  assert.ok(grain instanceof DataTexture);
  assert.deepEqual(grain.image.data, bytes);
  assert.equal(material.uniforms.uGrain.value,grain);
  assert.equal(grain.wrapS,RepeatWrapping);
  assert.equal(grain.wrapT,RepeatWrapping);
  assert.equal(grain.minFilter,LinearMipmapLinearFilter);
  assert.equal(u.uGrainReady.value,1);
  let released = false;
  grain.addEventListener('dispose',()=>{ released = true; });
  dispose();
  assert.ok(released);
  assert.equal(u.uGrainReady.value,0);
  assert.equal(u.uGrain.value,null);
  const second = loadGrain(u);
  await setImmediate();
  const next = u.uGrain.value as DataTexture | null;
  assert.ok(next && next !== grain);
  assert.equal(next.image.data, grain.image.data);
  assert.equal(fetcher.mock.callCount(), 0);
  second();
  material.dispose();
  relief.dispose();
});

const unavailable = async () => { throw new Error('local generation unavailable'); };
test('a failed bake can recover the full baked file', async t => {
  const u = makeUniforms();
  const fetcher = t.mock.method(globalThis,'fetch',async () => new Response(bytes));
  const release = loadGrain(u, unavailable);
  await setImmediate();
  assert.equal(fetcher.mock.callCount(), 1);
  assert.equal(u.uGrainReady.value, 1);
  assert.deepEqual(u.uGrain.value?.image.data, bytes);
  release();
});

test('failed, truncated and late texture responses leave the fallback material intact', async t => {
  const u = makeUniforms();
  const fetcher = t.mock.method(globalThis,'fetch',async () => new Response('missing',{status:404}));
  const release = loadGrain(u, unavailable);
  await setImmediate();
  assert.equal(u.uGrainReady.value,0);
  release();
  fetcher.mock.mockImplementation(async () => new Response(bytes.slice(0,800)));
  const stop = loadGrain(u, unavailable);
  await setImmediate();
  assert.equal(u.uGrain.value,null);
  stop();
  const late = Promise.withResolvers<Response>();
  fetcher.mock.mockImplementation(() => late.promise);
  const cancel = loadGrain(u, unavailable);
  await setImmediate();
  assert.equal(fetcher.mock.callCount(), 3);
  cancel();
  late.resolve(new Response(bytes));
  await setImmediate();
  assert.equal(u.uGrain.value,null);
  assert.equal(u.uGrainReady.value,0);
});
