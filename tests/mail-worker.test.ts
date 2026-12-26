import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { afterEach, before, beforeEach, test, type TestContext } from 'node:test';
import { NextRequest } from 'next/server';

let POST: typeof import('../src/app/api/mail-worker/route')['POST'];
before(async () => {
  const require = createRequire(resolve('package.json'));
  const guard = require.resolve('server-only'), previous = require.cache[guard];
  const stub = new Module(guard);
  stub.exports = {}; stub.loaded = true; require.cache[guard] = stub;
  try { ({ POST } = await import('../src/app/api/mail-worker/route')); }
  finally { if (previous) require.cache[guard] = previous; else delete require.cache[guard]; }
});

const originalEnv = process.env;
const secret = 'test-worker-secret'.repeat(2);
const origin = 'https://planet.example.invalid';
const db = 'https://db.example.invalid';
const job = { id: 'notice-1', lease: 'lease-1', to: 'subscriber@example.invalid', ideaId: 'private-target' };
beforeEach(() => {
  process.env = {
    NODE_ENV: 'test', APP_MODE: 'live', APP_ORIGIN: origin, RATE_LIMIT_SECRET: 'r'.repeat(32),
    SUPABASE_URL: db, SUPABASE_PUBLISHABLE_KEY: 'fake-public', SUPABASE_SECRET_KEY: 'fake-db',
    MAIL_WORKER_SECRET: secret, MAIL_FROM: 'hello@mail.example.invalid', RESEND_API_KEY: 'fake-email',
  };
});
afterEach(() => { process.env = originalEnv; });

// Intercept both PostgREST and Resend. Never issue a network request, even for unexpected URLs.
function intercept(t: TestContext, options: { check?: boolean | 'error'; send?: () => Response; finishError?: boolean } = {}) {
  const requests: Request[] = [];
  let claimed = false;
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = new Request(input, init);
    requests.push(req);
    const error = () => Response.json({ message: 'private-provider-error' }, { status: 400 });
    switch (req.url) {
      case db + '/rest/v1/rpc/app_claim_notification_mail':
        if (claimed) return Response.json(null);
        claimed = true;
        return Response.json(job);
      case db + '/rest/v1/rpc/app_check_notification_mail':
        return options.check === 'error' ? error() : Response.json(options.check ?? true);
      case db + '/rest/v1/rpc/app_finish_notification_mail':
        return options.finishError ? error() : new Response(null, { status: 204 });
      case 'https://api.resend.com/emails':
        return options.send ? options.send() : Response.json({ id: 'accepted' });
      default: throw new Error('Unexpected fetch');
    }
  });
  return requests;
}

function run(authorization = 'Bearer ' + secret) {
  return POST(new NextRequest('https://untrusted.example.invalid/api/mail-worker', {
    method: 'POST', headers: { authorization },
  }));
}

test('worker requires a Bearer secret and configured sender before claiming a job', async t => {
  const requests = intercept(t);
  for (const header of ['', secret, 'Bearer ' + 'x'.repeat(secret.length)]) {
    const res = await run(header);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
  delete process.env.RESEND_API_KEY;
  assert.equal((await run()).status, 503);
  assert.equal(requests.length, 0);
});

test('worker rechecks the lease and recipient, sends a content-free notice and records acceptance', async t => {
  const requests = intercept(t);
  const res = await run();
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.sent, 1);
  assert.equal(body.failed, 0);
  assert.doesNotMatch(JSON.stringify(body), /subscriber|fake-email|notice-1/);
  assert.equal(requests.length, 5);
  const [, check, email, finish] = requests;
  assert.deepEqual(await check.json(), { p_id: job.id, p_lease: job.lease, p_to: job.to });
  assert.equal(email.url, 'https://api.resend.com/emails');
  assert.equal(email.method, 'POST');
  assert.equal(email.headers.get('authorization'), 'Bearer fake-email');
  assert.equal(email.headers.get('idempotency-key'), 'planet-notification-' + job.id);
  const message = await email.json();
  assert.deepEqual(message.to, [job.to]);
  assert.equal(message.from, process.env.MAIL_FROM);
  assert.ok(message.text.includes(origin + '/my?view=responses'));
  assert.match(message.text, /账号设置.*新回应邮件提醒/);
  assert.doesNotMatch(message.text, /untrusted|subscriber|lease-1|notice-1|private-target/);
  assert.deepEqual(await finish.json(), { p_id: job.id, p_lease: job.lease, p_success: true });
});

for (const check of [false, 'error'] as const) {
  test('a ' + (check ? 'failed' : 'revoked') + ' eligibility check prevents sending', async t => {
    const requests = intercept(t, { check });
    const res = await run();
    assert.equal(res.status, check ? 503 : 200);
    assert.equal(requests.length, check ? 2 : 3);
    assert.ok(requests.every(r => r.url.startsWith(db + '/rest/v1/rpc/')));
    assert.doesNotMatch(await res.text(), /private-provider-error|subscriber/);
  });
}

for (const [cause, send] of Object.entries({
  'rate limit': () => Response.json({ message: 'private-provider-error' }, { status: 429 }),
  'missing receipt': () => Response.json({ id: '' }),
  'network failure': () => { throw new Error('private-provider-error'); },
})) {
  test(cause + ' marks the lease for retry without leaking provider data', async t => {
    const requests = intercept(t, { send });
    const res = await run();
    assert.equal(res.status, 503);
    assert.equal(requests.length, 4);
    assert.deepEqual(await requests[3].json(), { p_id: job.id, p_lease: job.lease, p_success: false });
    assert.doesNotMatch(await res.text(), /private-provider-error|subscriber/);
  });
}

test('an unavailable completion RPC is surfaced after one provider request', async t => {
  const requests = intercept(t, { finishError: true });
  const res = await run();
  assert.equal(res.status, 503);
  assert.equal(requests.length, 4);
  assert.doesNotMatch(await res.text(), /private-provider-error|subscriber/);
});
