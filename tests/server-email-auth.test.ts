import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { before, test, type TestContext } from 'node:test';
import { NextRequest } from 'next/server';

// Exercise the real Next route and the installed Supabase SSR SDK. Network calls
// terminate at the in-memory mock, and the cookie jar is local to this test file.
const origin = 'https://planet.invalid';
const email = 'lantern@example.invalid';
const jar = new Map<string, string>();
let route: typeof import('../src/app/api/app/route');

before(async () => {
  Object.assign(process.env, {
    APP_ORIGIN: origin, APP_MODE: 'live', AUTH_EMAIL_ENABLED: 'true',
    SUPABASE_URL: 'https://auth.invalid', SUPABASE_SECRET_KEY: 'test-service',
    SUPABASE_PUBLISHABLE_KEY: 'test-public', RATE_LIMIT_SECRET: 'x'.repeat(32),
    TURNSTILE_SECRET_KEY: 'test-challenge', RESEND_API_KEY: '',
  });
  const require = createRequire(resolve('package.json'));
  const guard = require.resolve('server-only'), headers = require.resolve('next/headers');
  const saved = [guard, headers].map(id => require.cache[id]);
  const nextCookies = {
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    set(name: string, value: string, options: { httpOnly: boolean; secure: boolean }) {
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
  try { route = await import('../src/app/api/app/route'); }
  finally {
    [guard, headers].forEach((id, i) => {
      if (saved[i]) require.cache[id] = saved[i];
      else delete require.cache[id];
    });
  }
});

function setup(t: TestContext, emailCount = 1) {
  jar.clear();
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  const anonymous = { id: 'same-owner', is_anonymous: true };
  const owner = { ...anonymous, is_anonymous: false, email, email_confirmed_at: '2026-01-01T00:00:00Z' };
  const session = (user: typeof anonymous) => Response.json({
    access_token: user.is_anonymous ? 'guest-token' : 'confirmed-token', refresh_token: 'example-token',
    token_type: 'bearer', expires_in: 3600, user,
  });
  const unexpected: string[] = [];
  t.after(() => assert.deepEqual(unexpected, []));
  t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(url, init);
    const { hostname, pathname } = new URL(request.url);
    if (hostname === 'challenges.cloudflare.com' && pathname === '/turnstile/v0/siteverify') {
      const success = new URLSearchParams(await request.text()).get('response') === 'test-only';
      return Response.json({ success, hostname: 'planet.invalid' });
    }
    if (hostname !== 'auth.invalid') {
      unexpected.push(hostname);
      return new Response(null, { status: 403 });
    }
    const body = request.body ? await request.json() : {};
    calls.push({ path: pathname, body });
    switch (pathname) {
      case '/rest/v1/rpc/app_rate': return Response.json(String(body.p_key).startsWith('email:') ? emailCount : 1);
      case '/rest/v1/rpc/app_is_admin': return Response.json(false);
      case '/auth/v1/signup': return session(anonymous);
      case '/auth/v1/user':
        if (body.email === 'existing@example.invalid') return Response.json({ msg: 'Email already in use' }, { status: 422 });
        if (request.method === 'PUT') return Response.json({ ...anonymous, new_email: body.email });
        return Response.json(request.headers.get('authorization') === 'Bearer guest-token' ? anonymous : owner);
      case '/auth/v1/otp':
        if (body.email !== email) return Response.json({ msg: 'Signups not allowed for otp' }, { status: 422 });
        return Response.json({});
      case '/auth/v1/verify':
        if (body.token === '000000') return Response.json({ msg: 'Token has expired or is invalid' }, { status: 403 });
        return session(owner);
      default:
        unexpected.push(pathname);
        return new Response(null, { status: 404 });
    }
  });
  return (path: string) => calls.filter(call => call.path === path).map(call => call.body);
}

function post(action: 'email' | 'verify', purpose: 'link' | 'recover', data: Record<string, unknown> = {}) {
  return route.POST(new NextRequest(origin + '/api/app', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', 'x-requested-with': 'inspiration-planet' },
    body: JSON.stringify({ action, purpose, email, ...data }),
  }));
}
async function currentSession() {
  const response = await route.GET(new NextRequest(origin + '/api/app?action=session'));
  assert.equal(response.status, 200);
  return response.json();
}

test('throttle returns the next hourly boundary and does not send or register', async t => {
  const requests = setup(t, 6);
  const start = Math.floor(Date.now() / 1000);
  const response = await post('email', 'recover', { captchaToken: 'test-only' });
  const end = Math.floor(Date.now() / 1000);
  assert.equal(response.status, 429);
  const wait = Number(response.headers.get('Retry-After'));
  assert.ok(wait > 0 && wait <= 3600);
  assert.ok(Math.ceil((start + wait) / 3600) * 3600 <= end + wait);
  assert.equal(requests('/auth/v1/otp').length, 0);
  assert.equal(requests('/auth/v1/signup').length, 0);
});

test('binding preserves the anonymous session, charging only one send for the challenge and retry', async t => {
  const requests = setup(t);
  const challenge = await post('email', 'link');
  assert.equal(challenge.status, 403);
  assert.equal((await challenge.json()).code, 'CAPTCHA_REQUIRED');
  assert.equal((await post('email', 'link', { captchaToken: 'test-only' })).status, 200);
  assert.equal(requests('/auth/v1/signup').length, 1);
  assert.equal(requests('/auth/v1/signup')[0].email, undefined);
  assert.equal(requests('/auth/v1/user')[0].email, email);
  assert.equal((await currentSession()).emailVerified, false);
  assert.equal((await post('verify', 'link', { token: '01234567' })).status, 200);
  assert.equal(requests('/auth/v1/verify')[0].type, 'email_change');
  assert.equal(requests('/auth/v1/verify')[0].token, '01234567');
  assert.equal((await currentSession()).email, email);
  assert.equal(requests('/rest/v1/rpc/app_rate').filter(r => String(r.p_key).startsWith('email:') && r.p_limit === 5).length, 1);
});

test('an existing email and a failed challenge leave the original guest intact for a retry', async t => {
  const requests = setup(t);
  const duplicate = await post('email', 'link', { captchaToken: 'test-only', email: 'existing@example.invalid' });
  assert.equal(duplicate.status, 409);
  const guest = await currentSession();
  assert.equal(guest.authenticated, true);
  assert.equal(guest.emailVerified, false);
  assert.equal(guest.email, undefined);
  assert.equal((await post('email', 'link', { captchaToken: 'invalid' })).status, 403);
  assert.equal((await post('email', 'link', { captchaToken: 'test-only' })).status, 200);
  assert.equal(requests('/auth/v1/signup').length, 1);
  assert.deepEqual(requests('/auth/v1/user').filter(c => c.email).map(c => c.email), ['existing@example.invalid', email]);
  assert.equal((await post('verify', 'link', { token: '012345' })).status, 200);
  assert.equal((await currentSession()).email, email);
});

test('recovery uses email OTP and never registers or discloses an unknown account', async t => {
  const requests = setup(t);
  const unknown = await post('email', 'recover', { email: 'unknown@example.invalid', captchaToken: 'test-only' });
  const known = await post('email', 'recover', { captchaToken: 'test-only' });
  assert.equal(known.status, 200);
  assert.equal(unknown.status, known.status);
  assert.deepEqual(await unknown.json(), await known.json());
  assert.deepEqual(requests('/auth/v1/otp').map(o => o.create_user), [false, false]);
  assert.equal(requests('/auth/v1/signup').length, 0);
  assert.equal((await post('verify', 'recover', { token: '000000' })).status, 400);
  assert.equal((await currentSession()).authenticated, false);
  assert.equal((await post('verify', 'recover', { token: '012345' })).status, 200);
  assert.equal(requests('/auth/v1/verify')[1].type, 'email');
  assert.equal((await currentSession()).email, email);
});

test('link confirmation without the original anonymous session is rejected before redeeming a code', async t => {
  const requests = setup(t);
  assert.equal((await post('verify', 'link', { token: '012345' })).status, 401);
  assert.equal(requests('/auth/v1/verify').length, 0);
});

test('verification template gives a single code without a sign-in link or message contents', () => {
  const template = readFileSync('supabase/templates/identity-otp.html', 'utf8');
  assert.deepEqual(template.match(/{{.*?}}/g), ['{{ .Token }}']);
  assert.doesNotMatch(template, /href=|联系授权/);
});
