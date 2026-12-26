import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { before, test, type TestContext } from 'node:test';
import { NextRequest } from 'next/server';

// Exercise the real Next route and the installed Supabase SSR SDK. Network calls
// terminate at the in-memory mock, and the cookie jar is local to this test file.
const origin = 'https://planet.invalid';
const email = 'lantern@example.invalid';
const jar = new Map<string, string>();
let operations: typeof import('../src/lib/server/operations');
let route: typeof import('../src/app/api/app/route');

before(async () => {
  Object.assign(process.env, {
    TRUST_PROXY: 'false', APP_ORIGIN: origin, APP_MODE: 'live', AUTH_EMAIL_ENABLED: 'true',
    SUPABASE_URL: 'https://auth.invalid', SUPABASE_SECRET_KEY: 'test-service',
    SUPABASE_PUBLISHABLE_KEY: 'test-public', RATE_LIMIT_SECRET: 'x'.repeat(32),
    TURNSTILE_SECRET_KEY: 'test-challenge', RESEND_API_KEY: '',
  });
  const require = createRequire(resolve('package.json'));
  const guard = require.resolve('server-only'), headers = require.resolve('next/headers');
  const saved = [guard, headers].map(id => require.cache[id]);
  const nextCookies = {
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set(name: string, value: string, options: { httpOnly: boolean; secure: boolean; sameSite: string; path: string; maxAge: number }) {
      if (name === proofName) {
        assert.equal(options.sameSite, 'strict');
        assert.equal(options.path, '/');
        assert.equal(options.maxAge, value.startsWith('pending.') ? 300 : value ? 1800 : 0);
      }
      assert.ok(options.httpOnly && options.secure);
      if (value) jar.set(name, value);
      else jar.delete(name);
    },
  };
  for (const id of [guard, headers]) {
    const stub = new Module(id);
    stub.loaded = true;
    stub.exports = id === guard ? {} : { cookies: async () => nextCookies };
    require.cache[id] = stub;
  }
  try {
    route = await import('../src/app/api/app/route');
    operations = await import('../src/lib/server/operations');
  }
  finally {
    [guard, headers].forEach((id, i) => {
      if (saved[i]) require.cache[id] = saved[i];
      else delete require.cache[id];
    });
  }
});

const proofName = '__Host-planet-admin';
const credential = { email, password: 'mock-password', captchaToken: 'mock-challenge' };
const post = (action: string, input: Record<string, unknown> = {}) => route.POST(new NextRequest(origin + '/api/app', {
  method: 'POST', headers: { origin, 'content-type': 'application/json', 'x-requested-with': 'inspiration-planet' },
  body: JSON.stringify({ action, ...input }),
}));
const get = (action: string) => route.GET(new NextRequest(origin + '/api/app?action=' + action));
const actor = (required = false) => operations.operationsActor(new NextRequest(origin + '/api/operations'), required);

function mockAuth(t: TestContext) {
  jar.clear();
  const state = { listed: true, verified: false, enrollments: 0, challenges: 0, blocked: false, session: 'password-session', aal: 'aal2' };
  const user = () => ({
    id: 'member', email, email_confirmed_at: '2026-01-01T00:00:00Z',
    factors: state.verified ? [{ id: 'device', factor_type: 'totp', status: 'verified' }] : [],
  });
  // The SDK validates this fixture with the mock Auth server at /user.
  const grant = (aal: string) => {
    const token = [{ alg: 'HS256' }, { sub: 'member', exp: Math.floor(Date.now() / 1000) + 3600, session_id: state.session, aal }]
      .map(value => Buffer.from(JSON.stringify(value)).toString('base64url')).join('.') + '.bW9jaw';
    return Response.json({ user: user(), token_type: 'bearer', access_token: token, refresh_token: 'mock-refresh', expires_in: 3600 });
  };
  const unexpected: string[] = [];
  t.after(() => assert.deepEqual(unexpected, []));
  t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(url, init);
    const { hostname, pathname } = new URL(req.url);
    assert.equal(hostname, 'auth.invalid');
    const body = req.body ? await req.json() : {};
    switch (pathname) {
      case '/rest/v1/rpc/app_rate': return Response.json(state.blocked && body.p_key.startsWith('adminMfa:') ? 6 : 1);
      case '/rest/v1/rpc/app_is_admin': return Response.json(state.listed);
      case '/auth/v1/token':
        assert.equal(body.gotrue_meta_security.captcha_token, credential.captchaToken);
        return grant('aal1');
      case '/auth/v1/user': return Response.json(user());
      case '/auth/v1/logout': return new Response(null, { status: 204 });
      case '/auth/v1/factors':
        state.enrollments++;
        return Response.json({ id: 'device', type: 'totp', totp: { qr_code: '<svg/>', secret: 'mock-secret' } });
      case '/auth/v1/factors/device/challenge':
        state.challenges++;
        return Response.json({ id: 'server-choice', type: 'totp' });
      case '/auth/v1/factors/device/verify':
        if (body.code !== '000000') return Response.json({ msg: 'invalid' }, { status: 422 });
        state.verified = true;
        return grant(state.aal);
      default: unexpected.push(pathname); return new Response(null, { status: 404 });
    }
  });
  return state;
}

test('login requires Turnstile and an authorized account before any enrollment', async t => {
  const state = mockAuth(t);
  state.listed = false;
  assert.equal((await (await post('adminLogin', { ...credential, captchaToken: '' })).json()).code, 'CAPTCHA_REQUIRED');
  assert.equal((await post('adminLogin', credential)).status, 401);
  assert.equal(state.enrollments, 0);
  assert.equal(jar.get(proofName), undefined);
});

test('first enrollment protects both review actions and private assets; only a verified current session unlocks them', async t => {
  const state = mockAuth(t);
  const warnings = t.mock.method(console, 'warn', () => {});
  const result = await post('adminLogin', credential);
  assert.equal(result.status, 200);
  assert.match(result.headers.get('cache-control')!, /no-store/);
  assert.deepEqual(await result.json(), { step: 'totp', qrCode: 'data:image/svg+xml;base64,PHN2Zy8+' });
  assert.equal(state.enrollments, 1);
  assert.equal((await (await get('session')).json()).admin, false);
  for (const action of ['admin', 'adminReview']) assert.equal((await get(action)).status, 403);
  for (const action of ['moderate', 'review']) assert.equal((await post(action, { target: 'idea', decision: 'approve' })).status, 403);
  assert.equal((await actor()).id, null);
  await assert.rejects(actor(true), /需要管理员身份/);
  assert.equal((await post('adminMfa', { code: '111111' })).status, 401);
  assert.equal((await actor()).admin, false);
  state.blocked = true;
  assert.equal((await post('adminMfa', { code: '000000' })).status, 429);
  state.blocked = false;
  assert.equal((await post('adminMfa', { code: '000000', factorId: 'ignored' })).status, 200);
  assert.equal(state.challenges, 2);
  assert.deepEqual(warnings.mock.calls.map(call => call.arguments), [
    ['[security] admin-mfa-enroll'], ['[security] admin-login-failed'],
    ['[security] admin-login-failed'], ['[security] admin-login-ok'],
  ]);
  assert.equal((await actor(true)).id, 'member');
  assert.equal((await (await get('session')).json()).admin, true);
  const active = jar.get(proofName)!;
  jar.delete(proofName);
  assert.equal((await actor()).admin, false);
  jar.set(proofName, active + 'x');
  assert.equal((await actor()).admin, false);
  jar.set(proofName, active);
  state.listed = false;
  assert.equal((await actor()).admin, false);
  state.listed = true; state.verified = false;
  assert.equal((await actor()).admin, false);
  state.verified = true;
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 1801_000);
  assert.equal((await actor()).admin, false);
  assert.equal((await post('adminLogout')).status, 200);
  assert.equal(jar.has(proofName), false);
});

test('existing factor cannot be replaced or completed from another session, an expired proof, or AAL1', async t => {
  const state = mockAuth(t);
  state.verified = true;
  assert.deepEqual(await (await post('adminLogin', credential)).json(), { step: 'totp' });
  assert.equal(state.enrollments, 0);
  const pending = jar.get(proofName)!;
  state.session = 'other-session';
  await post('adminLogin', credential);
  jar.set(proofName, pending);
  assert.equal((await post('adminMfa', { code: '000000' })).status, 401);
  const now = Date.now();
  const clock = t.mock.method(Date, 'now', () => now + 301_000);
  await post('adminLogin', credential);
  clock.mock.mockImplementation(() => now + 602_000);
  assert.equal((await post('adminMfa', { code: '000000' })).status, 401);
  assert.equal(state.challenges, 0);
  await post('adminLogin', credential);
  state.aal = 'aal1';
  assert.equal((await post('adminMfa', { code: '000000' })).status, 401);
  assert.equal(state.challenges, 1);
  assert.equal((await actor()).admin, false);
});
