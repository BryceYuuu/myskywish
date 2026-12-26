import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { cachedCityDownload, hasCachedCityAsset } from '../src/lib/city-cache';

const url = (city = 'nanjing', stamp = '1234567890abcdef') =>
  '/assets/city3d/packed/cn-' + city + '.bin?v=' + stamp;
const signal = new AbortController().signal;
const data = new Blob(['C3D1', 'example map content'], { type: 'application/x-city3d' });
const miss = async () => assert.fail('unexpected network request');

function storage(t: TestContext) {
  const files = new Map<string, Response>();
  let index = '';
  const cache = {
    async keys() { return Array.from(files.keys(), path => new Request('https://example.invalid' + path)); },
    async delete(req: Request | string) {
      return files.delete(typeof req === 'string' ? req : req.url.slice('https://example.invalid'.length));
    },
    async match(path: string) { return files.get(path)?.clone(); },
    async put(path: string, response: Response) { files.set(path, response); },
  };
  const value = {
    localStorage: {
      getItem: () => index,
      setItem(key: string, value: string) { assert.equal(key, 'planet:city-packs:v1'); index = value; },
    },
    caches: { async open() { return cache; } },
  };
  Object.defineProperty(globalThis, 'window', { value, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  return { files, cache, value };
}

async function saved(path: string) {
  for (let i = 0; i < 100 && !hasCachedCityAsset(path); i++) await delay(2);
  assert.equal(hasCachedCityAsset(path), true);
}

async function save(path: string, body = data) {
  await cachedCityDownload(path, signal, async () => body);
  await saved(path);
}

test('a cold miss starts immediately, hits preserve the packed type, and versions never mix', async t => {
  const { files } = storage(t);
  let started = false;
  const cold = cachedCityDownload(url(), signal, async () => { started = true; return data; });
  assert(started);
  await cold;
  await saved(url());
  const hit = await cachedCityDownload(url(), signal, miss);
  assert.equal(hit.type, data.type);
  assert.equal(await hit.text(), await data.text());
  const update = url('nanjing', 'aaaaaaaaaaaaaaaa');
  assert(!hasCachedCityAsset(update));
  await save(update);
  assert(!files.has(url()));
  assert.deepEqual([...files.keys()], [update]);
});

test('revisiting a city protects it when the seventh city arrives', async t => {
  const { files } = storage(t);
  for (let i = 0; i < 6; i++) await save(url(String(i)));
  await cachedCityDownload(url('0'), signal, miss);
  await save(url('6'));
  assert.equal(files.size, 6);
  assert(hasCachedCityAsset(url('0')));
  assert(!files.has(url('1')));
});

test('the 24 MiB limit counts terrain and surface layers, and cached terrain keeps its bytes', async t => {
  const { value } = storage(t);
  // Model six large existing layers using index sizes, without allocating 24 MiB.
  const items = [0, 1, 2].flatMap(id => [url(String(id)), url(String(id)).replace('packed/', 'packed/surfaces/')])
    .map(path => [path, 4 * 1024 * 1024]);
  value.localStorage.setItem('planet:city-packs:v1', JSON.stringify(items));
  const path = url().replace('packed/', 'packed/terrain/');
  const heights = new Blob(['DEM1', 'terrain example']);
  await save(path, heights);
  assert(!hasCachedCityAsset(String(items.at(-1)![0])));
  const bytes = JSON.parse(value.localStorage.getItem()) as [string, number][];
  assert(bytes.reduce((sum, [, size]) => sum + size, 0) <= 24 * 1024 * 1024);
  assert.equal(await (await cachedCityDownload(path, signal, miss)).text(), await heights.text());
});

test('only validated versioned public packs are persisted, never user URLs or failed responses', async t => {
  const { files } = storage(t);
  for (const path of ['/api/app', url() + '&id=user', 'https://example.com' + url(), url().split('?')[0]]) {
    await cachedCityDownload(path, signal, async () => data);
  }
  await cachedCityDownload(url(), signal, async () => new Blob(['<html>error</html>']));
  await assert.rejects(cachedCityDownload(url(), signal, async () => { throw Error('offline'); }), /offline/);
  const hash = createHash('sha256').update(await data.text()).digest('hex').slice(0, 16);
  const surface = url('shenzhen', hash).replace('packed/', 'packed/surfaces/');
  await cachedCityDownload(surface, signal, async () => new Blob(['mismatched surface data']));
  await save(url('yangzhou'));
  assert.deepEqual([...files.keys()], [url('yangzhou')]);
  await save(surface);
  assert.equal(await (await cachedCityDownload(surface, signal, miss)).text(), await data.text());
});

test('disabled storage, quota errors, and an evicted cache never block downloads', async t => {
  const { value, cache, files } = storage(t);
  await save(url());
  files.clear();
  cache.put = async () => { throw new DOMException('full', 'QuotaExceededError'); };
  assert.equal(await cachedCityDownload(url(), signal, async () => data), data);
  await delay(5);
  assert.equal(files.size, 0);
  assert(!hasCachedCityAsset(url()));
  Object.defineProperty(value, 'caches', { get() { throw new Error('private'); } });
  assert(!hasCachedCityAsset(url()));
  assert.equal(await cachedCityDownload(url(), signal, async () => data), data);
});

test('cold browser storage may need more than 100 ms without triggering a duplicate download', async t => {
  const { cache } = storage(t);
  await save(url());
  const match=cache.match;
  cache.match=async path=>{await delay(140);return match(path);};
  assert.equal((await cachedCityDownload(url(), signal, miss)).size,data.size);
});

test('a stalled read is bounded and a cancelled navigation does not restart network work', async t => {
  const { cache } = storage(t);
  await save(url());
  cache.match = () => new Promise(() => {});
  const controller = new AbortController();
  const read = cachedCityDownload(url(), controller.signal, miss);
  controller.abort();
  await assert.rejects(read, { name: 'AbortError' });
  assert.equal(await cachedCityDownload(url(), signal, async () => data), data);
  await saved(url());
});
