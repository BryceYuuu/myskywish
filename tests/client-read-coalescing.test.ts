import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { api, EmailCooldown, request } from '../src/lib/api';
import { watchSceneWishes } from '../src/app/city-3d/scene-state';
import { OWN_LANTERN_EVENT } from '../src/lib/own-lantern';
import { DEFAULT_FILTERS, type SessionInfo } from '../src/lib/types';

function setup(t: TestContext) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'window', prior);
    else Reflect.deleteProperty(globalThis, 'window');
  });
  function browser() {
    const page = new EventTarget();
    Object.defineProperty(globalThis, 'window', { configurable: true, value: page });
    return page;
  }
  const calls: Array<{ url: string; init: RequestInit; respond: (body: unknown, status?: number, headers?: HeadersInit) => void }> = [];
  t.mock.method(globalThis, 'fetch', (url: string, init: RequestInit) => new Promise<Response>((resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
    calls.push({ url, init, respond: (body, status = 200, headers) => resolve(Response.json(body, { status, headers })) });
  }));
  return { calls, browser };
}

test('one in-flight session read serves the shell, journey and account panel, with separate result objects', async t => {
  const { calls, browser } = setup(t);
  browser();
  const loading = Promise.all([api.session(), api.session(), api.session()]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.cache, 'no-store');
  assert.equal(calls[0].init.credentials, 'same-origin');
  calls[0].respond({ authenticated: false });
  const [a, b, c] = await loading;
  a.authenticated = true;
  assert.equal(b.authenticated, false);
  assert.notEqual(b, c);
  const refreshed = api.session();
  assert.equal(calls.length, 2);
  calls[1].respond({ authenticated: true });
  assert.equal((await refreshed).authenticated, true);
});

test('equivalent list queries share a request, while filters, ranking and admin reads stay isolated', async t => {
  const { calls, browser } = setup(t);
  browser();
  const loading = Promise.all([
    api.list(DEFAULT_FILTERS), api.list({ ...DEFAULT_FILTERS }), api.list({ ...DEFAULT_FILTERS, q: 'city' }),
    api.ranking(), api.ranking(), api.admin(), api.admin(),
  ]);
  assert.equal(calls.length, 5);
  assert.notEqual(calls[0].url, calls[1].url);
  assert.match(calls[2].url, /action=ranking/);
  calls.forEach((call, i) => call.respond({ total: i, items: [{ rank: 1 }] }));
  const [first, repeat, filtered, ranking, sameRanking] = await loading;
  assert.deepEqual(first, repeat);
  assert.equal(filtered.total, 1);
  ranking.items[0].rank = 2;
  assert.equal(sameRanking.items[0].rank, 1);
});

test('reads never cross browser windows or run in a shared server cache', async t => {
  const { calls, browser } = setup(t);
  const server = [api.session(), api.session()];
  browser();
  const a = api.session();
  browser();
  const b = api.session();
  assert.equal(calls.length, 4);
  calls.forEach((call, i) => call.respond({ email: i + '@example.invalid' }));
  const results = await Promise.all([...server, a, b]);
  assert.equal(new Set(results.map(item => item.email)).size, 4);
});

test('reads on either side of a write cannot reuse an earlier identity, including a late response', async t => {
  const { calls, browser } = setup(t);
  browser();
  const old = api.session();
  const login = api.verify('new@example.invalid', '12345678', 'recover');
  const during = api.session();
  assert.equal(calls.length, 3);
  calls[1].respond({});
  await login;
  const fresh = api.session();
  assert.equal(calls.length, 4);
  calls[0].respond({ email: 'old@example.invalid' });
  calls[2].respond({ email: 'old@example.invalid' });
  await new Promise(resolve => setImmediate(resolve));
  const joined = api.session();
  assert.equal(calls.length, 4);
  calls[3].respond({ email: 'new@example.invalid' });
  for (const result of await Promise.all([old, during, fresh, joined])) assert.equal(result.email, 'new@example.invalid');
});

test('identity change invalidates a pending read before listeners refresh; failures cannot poison a retry', async t => {
  const { calls, browser } = setup(t);
  const page = browser();
  const old = api.session();
  page.dispatchEvent(new Event('planet:identity'));
  const fresh = api.session();
  assert.equal(calls.length, 2);
  calls[0].respond({ email: 'prior@example.invalid' });
  calls[1].respond({ error: 'failed' }, 403);
  await Promise.all([assert.rejects(old, /failed/), assert.rejects(fresh, /failed/)]);
  const next = api.session();
  assert.equal(calls.length, 3);
  calls[2].respond({ authenticated: false });
  assert.equal((await next).authenticated, false);
});

test('an account change in another tab broadcasts no data and invalidates the original pending session', async t => {
  const { calls, browser } = setup(t);
  const peers = new Set<Channel>();
  class Channel {
    onmessage?: () => void;
    constructor() { peers.add(this); }
    postMessage(data: unknown) {
      assert.equal(data, null);
      for (const peer of peers) if (peer !== this) peer.onmessage?.();
    }
    close() { peers.delete(this); }
  }
  const first = browser();
  Object.assign(first, { BroadcastChannel: Channel });
  const pending = api.session();
  const second = browser();
  Object.assign(second, { BroadcastChannel: Channel });
  const logout = api.adminLogout();
  calls[1].respond({});
  await logout;
  calls[0].respond({ email: 'previous@example.invalid' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 3);
  calls[2].respond({ authenticated: false });
  assert.deepEqual(await pending, { authenticated: false });
  first.dispatchEvent(new Event('pagehide'));
  second.dispatchEvent(new Event('pagehide'));
  assert.equal(peers.size, 0);
});

test('a caller with a signal aborts independently of simultaneous requests', async t => {
  const { calls, browser } = setup(t);
  browser();
  const controllers = [new AbortController(), new AbortController()];
  const [a, b] = controllers.map(controller => request<SessionInfo>('session', {}, 'GET', false, controller.signal));
  const normal = api.session();
  assert.equal(calls.length, 3);
  controllers[0].abort();
  await assert.rejects(a, { name: 'AbortError' });
  calls[1].respond({ authenticated: true });
  calls[2].respond({ authenticated: true });
  assert.equal((await b).authenticated, true);
  assert.equal((await normal).authenticated, true);
});

test('POSTs stay independent and preserve verification retry timing', async t => {
  const { calls, browser } = setup(t);
  browser();
  const first = api.email('sample@example.invalid', 'link');
  const next = api.email('sample@example.invalid', 'link');
  assert.equal(calls.length, 2);
  calls[0].respond({ error: 'slow down' }, 429, { 'Retry-After': '20' });
  calls[1].respond({ message: 'sent' });
  await assert.rejects(first, EmailCooldown);
  assert.equal((await next).message, 'sent');
});

test('compact globe data recreates point order, shared references and unlocated counts', async t => {
  const { calls, browser } = setup(t);
  browser();
  const loading = api.list(DEFAULT_FILTERS);
  const location = { id:'a', name:'A', lat:1, lng:2 };
  calls[0].respond({mapFormat:1,ideas:[{id:'1',location},{id:'2'},{id:'3',location}]});
  const result = await loading;
  assert.equal(result.total,3);
  assert.equal(result.unlocated,1);
  assert.deepEqual(result.points.map(p=>[p.name,p.count]),[['A',2]]);
  assert.equal(result.points[0].ideas[1],result.ideas[2]);
});

test('city wish reads keep their city when an identity change invalidates a pending response', async t => {
  const { calls, browser } = setup(t);
  const page = browser();
  const pending = api.cityWishes('cn-nanjing', new AbortController().signal);
  page.dispatchEvent(new Event('planet:identity'));
  calls[0].respond({ ideas: [{ id: 'old' }] });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, calls[1].url);
  calls[1].respond({ mapFormat: 1, ideas: [{ id: 'fresh' }] });
  assert.deepEqual(await pending, [{ id: 'fresh' }]);
});

test('switching city aborts stale work, filters legacy responses and refreshes only relevant releases', async t => {
  const { calls, browser } = setup(t);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const page = Object.assign(browser(), { setTimeout, clearTimeout, setInterval, clearInterval });
  const doc = { hidden: false };
  let mine: string | null = null;
  for (const [key, value] of Object.entries({ document: doc, sessionStorage: { getItem: () => mine } })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (prior) Object.defineProperty(globalThis, key, prior); else Reflect.deleteProperty(globalThis, key); });
  }
  const first = { id: 'a', location: { id: 'cn-nanjing', level: 'city' } };
  const second = { id: 'b', location: { id: 'cn-hangzhou', level: 'city' } };
  const shown: string[][] = [];
  let own: string | null = null;
  const visit = (id: string) => watchSceneWishes(id, loc => loc?.level === 'city' && loc.id === id,
    ideas => shown.push(ideas.map(idea => idea.id)), id => { own = id; });
  const release = (wish: typeof first) => {
    mine = JSON.stringify({ ...wish, at: Date.now() });
    page.dispatchEvent(new Event(OWN_LANTERN_EVENT));
  };
  const leaveFirst = visit(first.location.id);
  t.mock.timers.tick(1);
  leaveFirst();
  const leaveSecond = visit(second.location.id);
  t.mock.timers.tick(1);
  assert.deepEqual(calls.map(call => JSON.parse(new URL(call.url, 'https://planet.invalid').searchParams.get('data')!)), [
    { cityId: 'cn-nanjing', mapFormat: 1 }, { cityId: 'cn-hangzhou', mapFormat: 1 },
  ]);
  assert.equal(calls[0].init.signal?.aborted, true);
  t.mock.timers.tick(60_000);
  release(first);
  assert.equal(calls.length, 2);
  release(second);
  assert.equal(own, 'b');
  assert.equal(calls[1].init.signal?.aborted, true);
  calls[2].respond({ ideas: [first, second, { id: 'other', location: null }] });
  calls[0].respond({ ideas: [first] });
  calls[1].respond({ ideas: [] });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(shown, [['b']]);
  doc.hidden = true;
  t.mock.timers.tick(60_000);
  assert.equal(calls.length, 3);
  doc.hidden = false;
  t.mock.timers.tick(60_000);
  leaveSecond();
  assert.equal(calls[3].init.signal?.aborted, true);
  release(second);
  t.mock.timers.tick(60_000);
  assert.equal(calls.length, 4);
});
