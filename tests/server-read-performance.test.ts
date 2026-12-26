import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { before, beforeEach, test, type TestContext } from 'node:test';
import { NextRequest } from 'next/server';
import type { DailyRankingResult, PublicResult } from '../src/lib/types';

const origin = 'https://planet.invalid';
const id = '00000000-0000-4000-8000-000000000001';
const req = new Request(origin + '/api/app');
let live: typeof import('../src/lib/server/live');
let operations: typeof import('../src/lib/server/operations');
let actor: string | null;
let userChecks: number;
const jar = new Map<string, string>();
const factor = { id: 'test-device', factor_type: 'totp', status: 'verified' };
const reviewer = { id: 'reviewer', email_confirmed_at: '2026-01-01T00:00:00Z', factors: [factor] };
let verified = false;

// Stub only the request identity. Queries use Supabase's real REST builder,
// with all transport intercepted in this process, including unexpected calls.
before(async () => {
  Object.assign(process.env, {
    APP_MODE: 'live', APP_ORIGIN: origin, SUPABASE_URL: 'https://db.invalid',
    SUPABASE_SECRET_KEY: 'test-service', SUPABASE_PUBLISHABLE_KEY: 'test-public',
    RATE_LIMIT_SECRET: 'x'.repeat(32), AUTH_EMAIL_ENABLED: 'true', RESEND_API_KEY: '',
  });
  const require = createRequire(resolve('package.json'));
  const stubs = {
    'server-only': {},
    'next/headers': { cookies: async () => ({
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      set: (name: string, value: string) => jar.set(name, value),
    }) },
    '@supabase/ssr': { createServerClient: () => ({ auth: {
      async getUser() {
        userChecks++;
        if (actor === reviewer.id) return { data: { user: reviewer } };
        return { data: { user: actor ? { id: actor, is_anonymous: true } : null } };
      },
      async signInWithPassword() {
        actor = reviewer.id;
        return { data: { user: reviewer, session: { access_token: 'mock-password-grant' } } };
      },
      getClaims: async () => ({ data: { claims: {
        sub: actor, session_id: 'review-session', aal: verified ? 'aal2' : 'aal1',
      } } }),
      mfa: {
        listFactors: async () => ({ data: { all: [factor], totp: [factor] } }),
        async challengeAndVerify({ factorId }: { factorId: string }) {
          assert.equal(factorId, factor.id);
          verified = true;
          return { data: { access_token: 'mock-mfa-grant' } };
        },
      },
      signInWithOtp: async () => ({ error: null }),
    } }) },
  };
  const saved = new Map<string, NodeModule | undefined>();
  for (const [name, value] of Object.entries(stubs)) {
    const path = require.resolve(name);
    saved.set(path, require.cache[path]);
    const stub = new Module(path);
    stub.loaded = true;
    stub.exports = value;
    require.cache[path] = stub;
  }
  try {
    live = await import('../src/lib/server/live');
    operations = await import('../src/lib/server/operations');
  } finally {
    for (const [path, entry] of saved) {
      if (entry) require.cache[path] = entry;
      else delete require.cache[path];
    }
  }
});

beforeEach(() => {
  live.invalidatePublicIdeasCache();
  jar.clear();
  verified = false;
  actor = null;
  userChecks = 0;
});

function database(t: TestContext, respond: (url: URL, data: Record<string, unknown>) => Response | Promise<Response>) {
  const calls: URL[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.origin, 'https://db.invalid');
    calls.push(url);
    if (url.pathname.endsWith('/app_rate')) return Response.json(1);
    if (url.pathname.endsWith('/app_actor_active')) return Response.json(true);
    return respond(url, request.body ? await request.json() : {});
  });
  return calls;
}

const row = { id, data: { id, body: 'wish', tags: [], owner_id: 'private', type: 'idea' } };
const list = (filters = {}) => live.liveHandle(req, 'list', { filters }) as Promise<PublicResult>;
const ranking = () => live.liveHandle(req, 'ranking', {}) as Promise<DailyRankingResult>;
const board = (endsAt: number, visible = true) => Response.json({
  endsAt: new Date(endsAt).toISOString(), total: Number(visible),
  items: visible ? [{ rank: 1, score: 1, idea: row.data }] : [],
});

test('overlapping lists share keyset pages, apply independent filters and group locations in order', async t => {
  const first = Array.from({ length: 500 }, (_, i) => ({
    id: String(i).padStart(3, '0'),
    data: { ...row.data, id: String(i), location: { id: i % 2 ? 'a' : 'b' } },
  }));
  const calls = database(t, url => Response.json(url.searchParams.has('id') ? [row] : first));
  const [all, none] = await Promise.all([list(), list({ type: 'dream' })]);
  assert.equal(none.total, 0);
  assert.equal(all.total, 501);
  assert.equal(all.unlocated, 1);
  const compact = await live.liveHandle(req, 'list', {filters:{}, mapFormat:1});
  assert.deepEqual(compact, {mapFormat:1, ideas:all.ideas});
  assert.ok(JSON.stringify(compact).length < JSON.stringify(all).length * 0.55);

  assert.deepEqual(all.points.map(p => [p.id, p.count]), [['b', 250], ['a', 250]]);
  assert.ok(!('owner_id' in all.ideas[0]));
  await list();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].searchParams.get('id'), 'gt.499');
  assert.equal(calls[1].searchParams.get('order'), 'id.asc');
  assert.equal(calls[1].searchParams.has('offset'), false);
  assert.equal(userChecks, 0);
});

test('city reads share the public snapshot, keep matching city-level wishes only and leave global results intact', async t => {
  const city = (id: string) => ({ id, country: 'CN', level: 'city' });
  const nanjing = city('cn-nanjing'), hangzhou = city('cn-hangzhou');
  const rows = [nanjing, hangzhou, { ...nanjing, level: 'region' }, null, nanjing].map((location, i) => ({
    id: String(i), data: { ...row.data, id: String(i), location, publishedAt: '2026-01-0' + (i + 1) },
  }));
  const calls = database(t, () => Response.json(rows));
  const read = (cityId: unknown, filters = {}) => live.liveHandle(req, 'list', { cityId, mapFormat: 1, filters }) as Promise<PublicResult>;
  for (const invalid of ['', null, {}, 'country-CN', 'cn-unknown']) await assert.rejects(read(invalid), { status: 400 });
  assert.equal(calls.length, 0);
  const [one, two, global] = await Promise.all([read(nanjing.id), read(hangzhou.id), list()]);
  assert.deepEqual(one.ideas.map(idea => idea.id), ['4', '0']);
  assert.deepEqual(two.ideas.map(idea => idea.id), ['1']);
  assert.deepEqual(Object.keys(one).sort(), ['ideas', 'mapFormat']);
  assert.ok(!('owner_id' in one.ideas[0]));
  assert.equal((await read(nanjing.id, { type: 'dream' })).ideas.length, 0);
  assert.equal((await read('cn-shanghai')).ideas.length, 0);
  assert.equal(global.total, rows.length);
  assert.equal(global.unlocated, 1);
  assert.equal(calls.length, 1);
});

test('ranking expires after ten seconds or at the SQL day boundary, whichever comes first', async t => {
  let now = Date.parse('2026-12-01T15:59:45Z');
  t.mock.method(Date, 'now', () => now);
  const midnight = now + 15_000;
  const calls = database(t, () => board(now < midnight ? midnight : midnight + 86_400_000));
  const [top] = await Promise.all([ranking(), ranking()]);
  assert.ok(!('owner_id' in top.items[0].idea));
  now += 9_999;
  await ranking();
  assert.equal(calls.length, 1);
  now++;
  await ranking();
  assert.equal(calls.length, 2);
  now = midnight;
  assert.notEqual((await ranking()).endsAt, top.endsAt);
  assert.equal(calls.length, 3);
});

test('a ranking response crossing midnight is replaced before it is returned', async t => {
  const calls = database(t, () => board(Date.now() + (calls.length === 1 ? -1 : 60_000)));
  assert.ok(Date.parse((await ranking()).endsAt) > Date.now());
  assert.equal(calls.length, 2);
});

test('moderation and withdrawal discard stale reads, including all in-flight detail requests', async t => {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  let visible = true;
  const calls = database(t, async (url, data) => {
    if (url.pathname.endsWith('/app_is_admin')) return Response.json(data.p_actor === reviewer.id);
    if (url.pathname.endsWith('/app_mutate')) {
      assert.equal(data.p_actor, data.p_action === 'review' ? reviewer.id : 'owner');
      visible = !visible;
      return Response.json({});
    }
    const old = visible;
    if (old) await wait;
    if (url.pathname.endsWith('/daily_ranking')) return board(Date.now() + 60_000, old);
    return Response.json(old ? [row] : []);
  });
  const old = Promise.all([list(), ranking(), live.getPublicIdea(id), live.getPublicIdea(id)]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 3);
  // Exercise the real proof issuance and allowlist before moderating in-flight reads.
  await live.liveHandle(req, 'adminLogin', {
    email: 'reviewer@example.invalid', password: 'mock-password', captchaToken: 'mock',
  });
  await live.liveHandle(req, 'adminMfa', { code: '000000' });
  await live.liveHandle(req, 'review', { id, target: 'idea', decision: 'remove' });
  assert.equal((await list()).total, 0);
  release();
  const [ideas, ranked, one, two] = await old;
  assert.equal(ideas.total, 0);
  assert.equal(ranked.total, 0);
  assert.equal(one, null);
  assert.equal(two, null);
  await live.liveHandle(req, 'review', { id, target: 'idea', decision: 'approve' });
  assert.equal((await list()).total, 1);
  assert.equal((await ranking()).total, 1);
  actor = 'owner';
  await live.liveHandle(req, 'withdraw', { id });
  assert.equal((await list()).total, 0);
  assert.equal((await ranking()).total, 0);
});

test('failed reads do not reuse stale public text or poison the next request', async t => {
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  let fail = false;
  database(t, () => fail ? Response.json({ message: 'test' }, { status: 400 }) : Response.json([row]));
  await list();
  fail = true;
  await assert.rejects(live.getPublicIdea(id), { status: 503 });
  now += 30_001;
  await assert.rejects(list(), { status: 503 });
  fail = false;
  assert.equal((await list()).total, 1);
});

test('empty guest reads avoid RPCs while anonymous owners and public replies still reach the database', async t => {
  const calls = database(t, (_, data) => Response.json({ owner: data.p_actor }));
  const read = (action: string) => live.liveHandle(req, action, {});
  assert.deepEqual(await read('myReplies'), []);
  assert.deepEqual(await read('myAppeals'), []);
  assert.deepEqual(await read('notificationPreferences'), { emailNotifications: false, emailVerified: false, emailAvailable: false });
  assert.deepEqual(await read('notifications'), { items: [], nextCursor: null, unreadCount: 0 });
  assert.deepEqual(await read('journey'), {
    identityKey: null, revision: 0, profile: { sceneId: 'beijing', soundId: 'silent', ornament: 'stars' },
    bookmarkIds: [], visits: [], keepsakes: [],
  });
  assert.equal(calls.length, 0);
  await read('replies');
  assert.equal(calls.length, 1);
  for (actor of ['one', 'two']) {
    assert.deepEqual(await read('journey'), { owner: actor });
    assert.deepEqual(await read('notifications'), { owner: actor });
  }
  assert.equal(calls.length, 5);
});

test('public scenes and email recovery do not load the current owner, admin reads still verify access', async t => {
  actor = 'anonymous';
  const calls = database(t, (_, data) => Response.json({ owner: data.p_actor, action: data.p_action }));
  const op = (action: string) => operations.operationsRequest(new NextRequest(origin + '/api/operations?action=' + action));
  assert.deepEqual(await op('publicScenes'), { owner: null, action: 'publicScenes' });
  assert.equal(calls.length, 1);
  await live.liveHandle(req, 'email', { purpose: 'recover', email: 'test@example.invalid', captchaToken: 'mock' });
  assert.equal(userChecks, 0);
  await assert.rejects(op('users'), { status: 403 });
  assert.equal(userChecks, 1);
});
