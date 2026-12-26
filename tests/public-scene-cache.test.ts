import test from 'node:test';
import assert from 'node:assert/strict';
import { PublicSceneCache } from '../src/lib/server/public-scene-cache';
import type { PublicSceneSettings } from '../src/lib/operations-types';

const initial: PublicSceneSettings = { mode:'live', scenes:[], asOf: '2026-01-01T00:00:00Z', nextChangeAt: null };

test('concurrent city opens share one RPC, memoized for at most 20 seconds', async t => {
  const cache = new PublicSceneCache();
  let now = 12345, calls = 0;
  t.mock.method(Date,'now',()=>now);
  const get = async () => { calls++; return initial; };
  await Promise.all(Array.from({length:50},()=>cache.read(get)));
  assert.equal(calls,1);
  now += 19_999; await cache.read(get); assert.equal(calls,1);
  now++; await cache.read(get); assert.equal(calls,2);
});

test('publishing or resetting a scene prevents a stale result overwriting the new one', async () => {
  const cache = new PublicSceneCache();
  const fresh = {...initial, asOf:'2026-01-02T00:00:00Z'};
  const slow = Promise.withResolvers<PublicSceneSettings>();
  const first = cache.read(()=>slow.promise);
  cache.clear();
  await cache.read(async()=>fresh);
  slow.resolve(initial);
  assert.equal(await first,fresh);
  assert.equal(await cache.read(async()=>initial),fresh);
});

test('retry past a scheduled change in flight and never cache an RPC failure',async t=>{
  const cache = new PublicSceneCache();
  let now = 10000, calls = 0;
  t.mock.method(Date,'now',()=>now);
  await assert.rejects(cache.read(async()=>{ throw new Error('offline'); }),/offline/);
  const result = await cache.read(async()=>{
    if(++calls===1) {now+=600;return {...initial,nextChangeAt:'2026-01-01T00:00:00.500Z'};}
    return initial;
  });
  assert.equal(calls,2);
  assert.equal(result,initial);
});
