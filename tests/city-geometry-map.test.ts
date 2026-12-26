import { test } from 'node:test';
import { Worker as NodeWorker } from 'node:worker_threads';
import { cityWorkerBytes } from '../scripts/pack-city-worker';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeCity, makeTerrain, type CityFile } from '../src/components/city3d/city-data';
import { levelQuays } from '../src/components/city3d/nanjing/river';
import { buildCityGeometry, decodeGeometrySource, packCityMap, unpackCityMap } from '../src/components/city3d/city-geometry-map';
import { loadCityGeometryAsync, type CityGeometry } from '../src/components/city3d/city-geometry-client';
import type { CityGeometryWorkerRequest, CityGeometryWorkerResponse } from '../src/components/city3d/city-geometry.worker';

test('transferred map preserves every original path, height, label and attribute', () => {
  // A fractional or unusually large height still reaches the normal geometry safeguards.
  for (const id of ['cn-shanghai', 'th-bangkok', 'sg-singapore']) {
    const file = decodeCity(JSON.parse(readFileSync('public/assets/city3d/' + id + '.json', 'utf8')));
    const map = packCityMap(file);
    const received = structuredClone(map, { transfer: [map.paths.buffer, map.dimensions.buffer] });
    assert.equal(map.paths.byteLength, 0);
    assert.equal(map.dimensions.byteLength, 0);
    assert.deepEqual(unpackCityMap(received), file, id);
  }
});

function sample(cityId: string) {
  const raw: CityFile = {
    city: 'Test', radius: 8000, attribution: '', delta: 1, unit: 'metre',
    dem: { grid: 17, src: cityId + '-dem.bin', sea: 1 },
    buildings: [
      { p: [5, 5, 10, 0, 0, 10, -10, 0], r: 1, h: 19.5 },
      { p: [60, 60, 10, 0, 0, 10, -10, 0], f: 1, h: 25 },
    ],
    roads: [{ p: [0, 0, 5, -3], w: 8 }], rivers: [{ p: [45, 20, 8, -4], w: 21 }],
    water: [[[20, 20, 20, 0, 0, 20, -20, 0], [21, 21, 1, 0, 0, 1, -1, 0]]],
    green: [{ f: 1, r: [[50, 50, 10, 0, 0, 10, -10, 0]] }], labels: [],
  };
  const heights = Uint16Array.from({ length: 17 * 17 }, (_, i) => i * 5);
  return { raw, heights };
}

test('terrain decoding retains sea cells and the leveled Qinhuai quays', async () => {
  const { raw, heights } = sample('cn-nanjing');
  const { file, terrain } = await decodeGeometrySource('cn-nanjing', {
    json: new Blob([JSON.stringify(raw)]), terrain: heights.buffer,
  });
  const expected = makeTerrain(heights.buffer, 17, 800, 2.2, true);
  assert.ok(expected.at(100, 600) > 0);
  levelQuays(expected.elevation);
  assert.equal(terrain.at(100, 600), 0);
  assert.deepEqual(file, decodeCity(raw));
  assert.deepEqual(terrain.elevation, expected.elevation);
  assert.deepEqual(terrain.sea, expected.sea);
});

test('an active visit repairs a corrupt packed map once using JSON and the existing DEM', async t => {
  const id = 'test-corrupt';
  const { raw, heights } = sample(id);
  const requests: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    requests.push(url);
    return new Response(JSON.stringify(raw));
  });
  const bytes = {
    json: new Blob(['C3D1'], { type: 'application/x-city3d' }),
    terrain: heights.buffer,
  };
  await assert.rejects(decodeGeometrySource(id, bytes));
  const cancelled = new AbortController();
  cancelled.abort();
  await assert.rejects(decodeGeometrySource(id, bytes, cancelled.signal), { name: 'AbortError' });
  assert.deepEqual(requests, []);
  const recovered = await decodeGeometrySource(id, bytes, new AbortController().signal);
  assert.deepEqual(requests, ['/assets/city3d/' + id + '.json']);
  assert.deepEqual(recovered.file, decodeCity(raw));
  assert.ok(recovered.terrain.elevation);
});

test('the worker accepts binary inputs and returns paths before the matching geometry', async t => {
  const cityId = 'test-map';
  const { raw, heights } = sample(cityId);
  const json = JSON.stringify(raw);
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('/packed/') ? new Response(null, { status: 404 })
      : new Response(url.split('?')[0].endsWith('-dem.bin') ? heights.buffer : json));
  const signal = new AbortController().signal;
  const original = { self: Object.getOwnPropertyDescriptor(globalThis, 'self'),
    Worker: Object.getOwnPropertyDescriptor(globalThis, 'Worker') };
  t.after(() => {
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  const sent: CityGeometryWorkerRequest[] = [];
  const replies: string[] = [];
  // Simulate posted messages waiting in the browser event queue. Transfer
  // ownership immediately, even if the visit is cancelled before delivery.
  let queue: { messages: (() => void)[]; ready: () => void } | undefined;
  let host: Worker;
  const scope = {
    onmessage: undefined as unknown as (e: { data: CityGeometryWorkerRequest }) => Promise<void>,
    postMessage(data: CityGeometryWorkerResponse, transfer: Transferable[] = []) {
      replies.push('map' in data ? 'paths' : !data.ok ? data.error
        : 'infill' in data ? 'infill' : data.partial ? 'core' : 'geometry');
      const recipient = host;
      const event = new MessageEvent('message', { data: structuredClone(data, { transfer }) });
      const deliver = () => recipient.onmessage?.(event);
      if (queue) queue.messages.push(deliver);
      else deliver();
    },
  };
  class LocalWorker {
    postMessage(data: CityGeometryWorkerRequest) {
      host = this as unknown as Worker;
      sent.push(data);
      void scope.onmessage({ data: structuredClone(data) }).then(queue?.ready);
    }
    terminate() {}
  }
  Object.defineProperty(globalThis, 'self', { configurable: true, value: scope });
  await import('../src/components/city3d/city-geometry.worker');
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: undefined });
  const baseline = await loadCityGeometryAsync(cityId, true, signal);
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: LocalWorker });
  const built = await loadCityGeometryAsync(cityId, true, signal);
  assert.equal(sent.length, 1);
  assert.ok('bytes' in sent[0] && sent[0].bytes.json instanceof Blob && !('file' in sent[0]));
  assert.deepEqual(replies, ['paths', 'geometry']);
  assert.deepEqual(built.file, baseline.file);
  assert.deepEqual(built.terrain.elevation, baseline.terrain.elevation);
  assert.deepEqual(built.terrain.sea, baseline.terrain.sea);
  assert.equal(built.terrain.at(50, 17), baseline.terrain.at(50, 17));
  assert.deepEqual(built.prebuilt, baseline.prebuilt);

  async function stagedVisit(controller = new AbortController()) {
    const { promise, resolve } = Promise.withResolvers<void>();
    const messages: (() => void)[] = [];
    queue = { messages, ready: resolve };
    replies.length = 0;
    const cores: CityGeometry[] = [];
    const request = loadCityGeometryAsync(cityId, true, controller.signal, false, core => cores.push(core));
    await Promise.race([promise, request]);
    queue = undefined;
    const input = sent.at(-1)!;
    assert.ok('bytes' in input && input.progressive);
    assert.deepEqual(replies, ['paths', 'core', 'infill']);
    const [paths, core, infill] = messages;
    return { request, cores, paths, core, infill };
  }

  await t.test('the fifth callback exposes the core first and the final buffers match the single-pass build', async () => {
    const visit = await stagedVisit();
    visit.paths();
    assert.equal(visit.cores.length, 0);
    visit.core();
    assert.equal(visit.cores.length, 1);
    const [core] = visit.cores;
    assert.equal(core.prebuilt.filler, null);
    assert.deepEqual(core.prebuilt.real, baseline.prebuilt.real);
    assert.deepEqual(core.prebuilt.analysis, baseline.prebuilt.analysis);
    assert.deepEqual(core.terrain.elevation, baseline.terrain.elevation);
    assert.deepEqual(core.terrain.sea, baseline.terrain.sea);
    visit.infill();
    const final = await visit.request;
    assert.equal(visit.cores.length, 1);
    assert.equal(final.file, core.file);
    assert.equal(final.terrain, core.terrain);
    assert.equal(final.prebuilt.real, core.prebuilt.real);
    assert.ok(final.prebuilt.filler?.pos.length);
    assert.deepEqual(final.prebuilt, baseline.prebuilt);
    assert.deepEqual(final.file, baseline.file);
    assert.equal(core.prebuilt.filler, null);
  });

  for (const stage of ['paths', 'core']) {
    await t.test('cancelling after ' + stage + ' ignores queued worker replies during a new visit', async () => {
      const controller = new AbortController();
      const old = await stagedVisit(controller);
      old.paths();
      if (stage === 'core') old.core();
      controller.abort();
      await assert.rejects(old.request, { name: 'AbortError' });
      const next = await stagedVisit();
      next.paths();
      if (stage === 'paths') old.core();
      old.infill();
      assert.equal(old.cores.length, stage === 'core' ? 1 : 0);
      assert.equal(next.cores.length, 0);
      next.core();
      next.infill();
      assert.deepEqual((await next.request).prebuilt, baseline.prebuilt);
      assert.equal(next.cores.length, 1);
    });
  }
});

test('the single-file production worker produces the same real and infill buffers', { timeout: 15000 }, async t => {
  const source = new TextDecoder().decode(await cityWorkerBytes());
  const worker = new NodeWorker(`
    const {parentPort} = require('node:worker_threads');
    globalThis.self = {postMessage:(message,transfer)=>parentPort.postMessage(message,transfer)};
    ${source}
    parentPort.on('message', data => self.onmessage({data}));
  `, { eval: true });
  t.after(async () => { await worker.terminate(); });
  const cityId = 'cn-nanjing';
  const {raw, heights} = sample(cityId);
  const bytes = { json: new Blob([JSON.stringify(raw)]), terrain: heights.buffer };
  const {file, terrain} = await decodeGeometrySource(cityId, bytes);
  const expected = buildCityGeometry(file, terrain, cityId);
  const replies: CityGeometryWorkerResponse[] = [];
  await new Promise<void>((resolve, reject) => {
    worker.once('error', reject);
    worker.on('message', (msg: CityGeometryWorkerResponse) => {
      replies.push(msg);
      if ('map' in msg) return;
      if (!msg.ok) return reject(new Error(msg.error));
      if ('infill' in msg || !msg.partial) resolve();
    });
    worker.postMessage({id:1, cityId, bytes, progressive:true} satisfies CityGeometryWorkerRequest);
  });
  const [paths, core, rest] = replies;
  assert.ok('map' in paths && 'real' in core && core.partial && 'infill' in rest);
  assert.deepEqual(unpackCityMap(paths.map), file);
  assert.deepEqual(core.real, expected.real);
  assert.deepEqual(core.analysis.tiers, expected.analysis.tiers);
  assert.deepEqual(rest.infill, expected.filler);
});
