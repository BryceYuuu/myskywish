import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CityPoster from '../src/components/city-poster';
import { prepareSceneLighting } from '../src/components/globe/scenery-lighting';
import { DREAM_CITY } from '../src/lib/city-scenes';
import { loadCityFiles } from '../src/lib/city3d-assets';
import { fetchStaticAsset, retryStaticAsset } from '../src/lib/static-asset';

test('the chosen map and terrain start together without requesting a neighbouring scene', async t => {
  const paths: string[] = [];
  const map = Promise.withResolvers<Response>();
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    paths.push(url);
    return url.endsWith('.json') ? map.promise : new Response(new Uint8Array([7, 8]));
  });
  const request = loadCityFiles('cn-beijing', new AbortController().signal);
  assert.deepEqual(paths, ['/assets/city3d/cn-beijing.json', '/assets/city3d/cn-beijing-dem.bin']);
  map.resolve(Response.json({ dem: { src: 'cn-beijing-dem.bin' } }));
  assert.deepEqual(new Uint8Array((await request).dem!), new Uint8Array([7, 8]));
  assert.equal(paths.length, 2);
});

test('a flat map downloads only the manifest', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const { dem } = await loadCityFiles('flat', new AbortController().signal, false);
  assert.equal(dem, undefined);
  assert.equal(fetch.mock.callCount(), 1);
});

test('a transient error retries once at the same cache key, while a missing asset fails immediately', async t => {
  const paths: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    paths.push(url);
    if (url === '/missing') return new Response(null, { status: 404 });
    return paths.length === 1 ? new Response(null, { status: 502 }) : new Response('ok');
  });
  assert.equal(await fetchStaticAsset('/surface?v=10', response => response.text()), 'ok');
  await assert.rejects(fetchStaticAsset('/missing', response => response.text()), /404/);
  assert.deepEqual(paths, ['/surface?v=10', '/surface?v=10', '/missing']);
});

test('a stalled body is timed out and retried, even after HTTP headers arrived', async t => {
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async (_url: string, { signal }: { signal: AbortSignal }) => {
    reads++;
    if (reads > 1) return new Response('complete');
    return new Response(new ReadableStream({
      start(controller) {
        signal.addEventListener('abort', () => controller.error(new DOMException('Interrupted', 'AbortError')));
      },
    }));
  });
  assert.equal(await fetchStaticAsset('/model', response => response.text(), { timeoutMs: 15 }), 'complete');
  assert.equal(reads, 2);
});

test('leaving a scene cancels its pending retry', async () => {
  const request = new AbortController();
  let attempts = 0;
  const load = retryStaticAsset(async () => {
    attempts++;
    throw new TypeError('Network error');
  }, { signal: request.signal });
  await Promise.resolve();
  request.abort();
  await assert.rejects(load, { name: 'AbortError' });
  assert.equal(attempts, 1);
});

test('directory posters are responsive and distant cards emit no image URL', () => {
  const render = (firstRow: boolean) => renderToStaticMarkup(createElement(CityPoster, { id: 'cn-beijing', firstRow }));
  assert.doesNotMatch(render(false), /<img|beijing/);
  const visible = render(true);
  assert.match(visible, /srcSet=.*384w/i);
  assert.match(visible, /loading="lazy"/);
  assert.match(visible, /cn-beijing\.webp/);
});

test('daylight retries only the failed day layer and shares it with the next render', async t => {
  const requests: string[] = [];
  const old = globalThis.Image;
  class TestImage {
    naturalWidth = 1600;
    onerror?: () => void;
    onload?: () => void;
    async decode() {}
    set src(url: string) {
      if (!url) return;
      requests.push(url);
      queueMicrotask(() => requests.length === 1 ? this.onerror?.() : this.onload?.());
    }
  }
  globalThis.Image = TestImage as unknown as typeof Image;
  t.after(() => { globalThis.Image = old; });
  const scene = { ...DREAM_CITY, dayImage: '/city-day.webp' };
  const lighting = await prepareSceneLighting(scene, 1);
  assert.equal(lighting.night, undefined);
  assert.equal((await prepareSceneLighting(scene, 1)).day, lighting.day);
  assert.deepEqual(requests, ['/city-day.webp', '/city-day.webp']);
});
