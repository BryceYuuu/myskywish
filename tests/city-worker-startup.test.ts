import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { cityWorkerBoot } from '../src/lib/city-worker-boot';
import type { CityFile } from '../src/components/city3d/city-data';
import { loadCityGeometryAsync, warmGeometryWorker } from '../src/components/city3d/city-geometry-client';
import { buildCityGeometry, decodeGeometrySource, packCityMap } from '../src/components/city3d/city-geometry-map';
import type { CityGeometryWorkerRequest, CityGeometryWorkerResponse, CityWorkerReady } from '../src/components/city3d/city-geometry.worker';

type Reply = CityGeometryWorkerResponse | CityWorkerReady;
const turn = () => new Promise<void>(resolve => setImmediate(resolve));
const file: CityFile = {
  city: 'Test', radius: 8000, attribution: '', roads: [], labels: [], water: [], rivers: [], green: [],
  buildings: [{ h: 20, p: [0, 0, 100, 0, 100, 100, 0, 100] }, { h: 17, f: 1, p: [250, 0, 300, 0, 300, 100, 250, 100] }],
  dem: { grid: 17, src: 'gb-edinburgh-dem.bin' },
};
const json = JSON.stringify(file);
const heights = Uint16Array.from({ length: 17 * 17 }, (_, i) => i * 5).buffer;

test('a packed worker acknowledges before decoding only when requested', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'self');
  const replies: Reply[] = [];
  const scope = {
    onmessage: undefined as unknown as (e: { data: CityGeometryWorkerRequest }) => Promise<void>,
    postMessage(message: Reply) { replies.push(message); },
  };
  Object.defineProperty(globalThis, 'self', { configurable: true, value: scope });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'self', original);
    else Reflect.deleteProperty(globalThis, 'self');
  });
  await import('../src/components/city3d/city-geometry.worker');
  const job = { id: 1, cityId: 'gb-edinburgh', bytes: { json: new Blob([json]), terrain: heights } };
  const pending = scope.onmessage({ data: { ...job, notifyReady: true } });
  assert.deepEqual(replies, [{ id: 1, ready: true }]);
  await pending;
  assert.ok('map' in replies[1] && 'real' in replies[2]);
  replies.length = 0;
  await scope.onmessage({ data: job });
  assert.equal(replies.length, 2);
  assert.ok('map' in replies[0] && 'real' in replies[1]);
});

test('the cold worker clock is separate from download and computation', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const version = process.env.NEXT_PUBLIC_CITY_WORKER_VERSION;
  const workers: Script[] = [];
  class Script extends EventTarget {
    jobs: CityGeometryWorkerRequest[] = [];
    terminated = false;
    onmessage!: (event: { data: Reply }) => void;
    onerror!: (event: Event) => void;
    constructor() { super(); workers.push(this); }
    terminate() { this.terminated = true; }
    postMessage(job: CityGeometryWorkerRequest) { this.jobs.push(job); }
    reply(data: Reply) { this.onmessage({ data }); }
  }
  process.env.NEXT_PUBLIC_CITY_WORKER_VERSION = '1234567890abcdef';
  const page = Object.assign(new EventTarget(), { Worker: Script });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: page });
  Object.defineProperty(globalThis, 'Worker', { configurable: true, value: Script });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'Worker', original);
    else Reflect.deleteProperty(globalThis, 'Worker');
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
    if (version === undefined) delete process.env.NEXT_PUBLIC_CITY_WORKER_VERSION;
    else process.env.NEXT_PUBLIC_CITY_WORKER_VERSION = version;
  });
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const tick = (ms: number) => t.mock.timers.tick(ms);
  const dem = Promise.withResolvers<Response>();
  let delayed = true;
  const requests = t.mock.method(globalThis, 'fetch', async (url: string) =>
    url.includes('-dem.bin') ? delayed ? dem.promise : new Response(heights) : new Response(json));
  const visit = (controller = new AbortController()) => loadCityGeometryAsync('gb-edinburgh', true, controller.signal);

  runInNewContext(cityWorkerBoot(process.env.NEXT_PUBLIC_CITY_WORKER_VERSION), {
    window: page, Worker: Script, setTimeout, clearTimeout,
    addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page),
  });
  assert.equal(workers.length, 1);
  const cold = visit();
  const first = workers[0];
  assert.equal(warmGeometryWorker(), first, 'reuse the matching script created before hydration');
  assert.equal('__cityGeometryBoot' in page, false);
  page.dispatchEvent(new Event('pagehide'));
  tick(6000);
  assert.equal(first.terminated, false);
  assert.equal(first.jobs.length, 0);
  delayed = false;
  dem.resolve(new Response(heights));
  await turn();
  assert.ok(first.jobs[0].notifyReady);
  tick(2999);
  assert.equal(first.terminated, false);
  tick(1);
  assert.equal(first.terminated, true);
  const result = await cold;
  const source = await decodeGeometrySource('gb-edinburgh', { json: new Blob([json]), terrain: heights });
  assert.deepEqual(result.prebuilt, buildCityGeometry(source.file, source.terrain, 'gb-edinburgh'));
  assert.deepEqual(result.terrain.elevation, source.terrain.elevation);
  assert.equal(requests.mock.callCount(), 2, 'reuse the original map and DEM');
  assert.equal(warmGeometryWorker(), null);
  assert.equal(workers.length, 1, 'warmups respect the cooldown');
  tick(15000);

  const abandon = new AbortController();
  const cancelled = visit(abandon);
  await turn();
  const old = workers[1];
  abandon.abort();
  await assert.rejects(cancelled, { name: 'AbortError' });
  assert.equal(old.terminated, true);
  const next = visit();
  await turn();
  old.reply({ id: old.jobs[0].id, ready: true });
  tick(3000);
  assert.equal(workers[2].terminated, true, 'a late ack cannot bless a different script');
  await next;
  tick(15000);

  const a = new AbortController(), b = new AbortController();
  const one = visit(a), two = visit(b);
  await turn();
  const shared = workers[3];
  tick(3200);
  assert.equal(shared.terminated, false, 'do not stop another waiting city');
  a.abort();
  await assert.rejects(one, { name: 'AbortError' });
  assert.equal(shared.terminated, false);
  shared.reply({ id: shared.jobs[1].id, ready: true });
  tick(14999);
  assert.equal(shared.terminated, false, 'keep the full computation budget after startup');
  b.abort();
  await assert.rejects(two, { name: 'AbortError' });

  const c = new AbortController();
  const noAck = visit(c);
  await turn();
  const active = workers[4];
  active.reply({ id: active.jobs[0].id, map: packCityMap(file) });
  tick(3200);
  assert.equal(active.terminated, false, 'a valid response also acknowledges readiness');
  const d = new AbortController();
  const reused = visit(d);
  await turn();
  assert.equal(active.jobs[1].notifyReady, undefined);
  c.abort();
  await assert.rejects(noAck, { name: 'AbortError' });
  tick(3100);
  assert.equal(active.terminated, false);
  d.abort();
  await assert.rejects(reused, { name: 'AbortError' });

  warmGeometryWorker();
  workers[5].onerror(new Event('error'));
  assert.equal(warmGeometryWorker(), null);
  tick(15000);
  assert.ok(warmGeometryWorker(), 'a transient download error does not disable all later visits');
});

test('home warms one shared worker during location, skips the globe and disposes unclaimed workers', async t => {
  const key = 'NEXT_PUBLIC_CITY_WORKER_VERSION';
  const version = process.env[key];
  process.env[key] = '0123456789abcdef';
  t.after(() => {
    if (version === undefined) delete process.env[key];
    else process.env[key] = version;
  });
  assert.equal(cityWorkerBoot('0123456789abcdef/other'), '');
  const { arrivalHints } = await import('../src/lib/arrival-hints');
  const urls: string[] = [];
  let stopped = 0;
  class MockWorker extends EventTarget {
    constructor(url: string) { super(); urls.push(url); }
    terminate() { stopped++; }
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const page = Object.assign(new EventTarget(), { Worker: MockWorker });
  const open = (search: string) => runInNewContext(arrivalHints.slice(8,-9), {
    window: page, Worker: MockWorker, setTimeout, clearTimeout,
    addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page),
    URLSearchParams, location: { search }, navigator: { geolocation: {} },
    matchMedia: () => ({ matches: false }),
    document: { querySelector: () => null, createElement: () => ({}), head: { appendChild() {} } },
  });
  open('?view=globe');
  assert.deepEqual(urls, []);
  open('');
  assert.deepEqual(urls, ['/assets/city3d/packed/geometry-0123456789abcdef.js']);
  open('?stop=not-a-city');
  open('?stop=kr-seoul');
  open('?stop=kr-seoul');
  assert.deepEqual(urls, ['/assets/city3d/packed/geometry-0123456789abcdef.js']);
  page.dispatchEvent(new Event('pagehide'));
  t.mock.timers.tick(60001);
  assert.equal(stopped, 1);
  assert.ok(!('__cityGeometryBoot' in page));
});
