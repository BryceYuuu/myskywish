import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityTexture, cityDownload, cityLanes, loadCityBytes } from '../src/lib/city3d-assets';
import { cityMapUrl } from '../src/lib/city-map-url';

const turn = () => new Promise<void>(resolve => setImmediate(resolve));

test('a progressing city transfer can outlive the idle budget without downloading bytes twice', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(stream.readable));
  const request = cityDownload('/assets/city3d/example', new AbortController().signal, 1000);
  for (const i of [1,2,3]) {
    t.mock.timers.tick(700);
    await writer.write(new Uint8Array([i]));
    await turn();
  }
  await writer.close();
  assert.deepEqual([...new Uint8Array(await (await request).arrayBuffer())], [1,2,3]);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal((fetch.mock.calls[0].arguments[1] as RequestInit).signal?.aborted, false);
});

test('a stalled city response retries once and keeps its exact cache key', async t => {
  const paths: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    paths.push(url);
    if (paths.length > 1) return new Response('complete');
    return new Response(new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array([5]));
        init.signal!.addEventListener('abort', () => c.error(new DOMException('stalled', 'AbortError')));
      },
    }));
  });
  const path = '/assets/city3d/packed/cn-jinan.bin?v=same';
  assert.equal(await (await cityDownload(path, new AbortController().signal, 30)).text(), 'complete');
  assert.deepEqual(paths, [path, path]);
});

test('queued lanes still arrive after the previous 2.4 second cutoff', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const data = Promise.withResolvers<Response>();
  const fetch = t.mock.method(globalThis, 'fetch', () => data.promise);
  const response = cityLanes('cn-jinan', new AbortController().signal);
  t.mock.timers.tick(4100);
  assert.equal((fetch.mock.calls[0].arguments[1] as RequestInit).signal?.aborted, false);
  data.resolve(new Response(new Uint8Array(8)));
  assert.equal((await response)?.length, 8);
});

test('leaving a city cancels its waiting lanes without restarting the visit', async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) =>
    new Promise<Response>((_, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason))));
  const lanes = cityLanes('cn-jinan', controller.signal);
  controller.abort();
  assert.equal(await lanes, undefined);
  assert.equal(fetch.mock.callCount(), 1);
});

test('a city starts only the selected map and DEM and falls back without fetching the DEM again', async t => {
  const paths: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    paths.push(url);
    if (url.includes('/packed/')) return new Response(null, { status: 404 });
    return new Response(url.endsWith('.json') ? '{}' : 'heights');
  });
  const request = loadCityBytes('cn-jinan', new AbortController().signal, true);
  const url = cityMapUrl('cn-jinan');
  assert.deepEqual(paths, [url, '/assets/city3d/cn-jinan-dem.bin']);
  const result = await request;
  assert.equal(await result.json.text(), '{}');
  assert.equal(new TextDecoder().decode(result.terrain), 'heights');
  assert.equal(paths.filter(p => p.endsWith('-dem.bin')).length, 1);
  assert.equal(paths.filter(p => p.endsWith('.json')).length, 1);
});

test('a progressing detail transfer remains a single low priority download after 15 seconds', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(stream.readable));
  const job = cityTexture('/assets/city3d/landmark-grain.bin', new AbortController().signal);
  for (const i of [1, 2, 3]) {
    t.mock.timers.tick(9000);
    await writer.write(Uint8Array.of(i));
    await turn();
  }
  await writer.close();
  assert.deepEqual([...await job], [1, 2, 3]);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal((fetch.mock.calls[0].arguments[1] as RequestInit).priority, 'low');
});

test('a trickle of optional detail bytes cannot outlive the total download deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  const fetch = t.mock.method(globalThis, 'fetch', async (_: string, init: RequestInit) =>
    new Response(new ReadableStream<Uint8Array>({ start(c) {
      stream = c;
      init.signal!.addEventListener('abort', () => c.error(init.signal!.reason));
    } })));
  const job = cityTexture('/assets/city3d/landmark-grain.bin', new AbortController().signal);
  await turn();
  for (let i = 0; i < 5; i++) {
    t.mock.timers.tick(10_000);
    stream.enqueue(Uint8Array.of(i));
    await turn();
  }
  t.mock.timers.tick(10_000);
  await assert.rejects(job, { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 1);
});
