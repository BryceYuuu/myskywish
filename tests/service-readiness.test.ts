import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { before, test } from 'node:test';

let evaluate: typeof import('../src/lib/server/service-readiness')['evaluateServiceReadiness'];
let discover: typeof import('../src/lib/server/service-readiness')['expectedMigrationFiles'];
let readiness: typeof import('../src/lib/server/service-readiness')['getServiceReadiness'];
before(async () => {
  const require = createRequire(resolve('package.json')), guard = require.resolve('server-only'), prior = require.cache[guard];
  const stub = new Module(guard); stub.exports = {}; stub.loaded = true; require.cache[guard] = stub;
  try { const module = await import('../src/lib/server/service-readiness'); evaluate = module.evaluateServiceReadiness; discover = module.expectedMigrationFiles; readiness = module.getServiceReadiness; }
  finally { if (prior) require.cache[guard] = prior; else delete require.cache[guard]; }
});
const migrations = ['202610130008_operations.sql'];
const env = () => ({ APP_MODE: 'live', APP_ORIGIN: 'https://planet.unit-test.org', SUPABASE_URL: 'https://readiness.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'public-unit-key', SUPABASE_SECRET_KEY: 'private-unit-database-key', RATE_LIMIT_SECRET: 'rate-unit-secret-'.repeat(3), AUTH_EMAIL_ENABLED: 'true', NEXT_PUBLIC_TURNSTILE_SITE_KEY: 'public-widget-unit-key', TURNSTILE_SECRET_KEY: 'private-widget-unit-key', RESEND_API_KEY: 'private-mail-unit-key', MAIL_FROM: 'Planet <private-mailbox@unit-test.org>', MAIL_WORKER_SECRET: 'mail-unit-secret-'.repeat(3), MODERATION_PROVIDER: 'openai', MODERATION_MODE: 'enforce', OPENAI_API_KEY: 'private-model-unit-key' });

test('missing credentials stay explicitly unavailable and the configuration check makes no network call', () => {
  const prior = globalThis.fetch; let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('No network allowed'); };
  try {
    const result = evaluate({}, migrations, 'demo', new Date('2026-10-13T00:00:00Z'));
    assert.equal(calls, 0); assert.equal(result.configured, false); assert.equal(result.mode, 'demo');
    assert.equal(result.checkedAt, '2026-10-13T00:00:00.000Z');
    assert.equal(result.services.length, 10);
    for (const service of result.services) { assert.equal(service.status, 'missing'); assert.equal(service.connectivity, 'unverified'); }
  } finally { globalThis.fetch = prior; }
});

test('filled configuration is never labelled connected, migrated, scheduled or successfully delivered', () => {
  const configured = env(), result = evaluate(configured, migrations, 'live');
  assert.equal(result.configured, true);
  for (const service of result.services.slice(0, 7)) assert.equal(service.status, 'configured', service.id);
  for (const service of result.services.slice(7)) assert.equal(service.status, 'unverified', service.id);
  for (const service of result.services) assert.equal(service.connectivity, 'unverified');
  for (const id of ['auth-email', 'notifications']) assert.equal(result.services.find(service => service.id === id)?.delivery, 'unverified');
  const serialized = JSON.stringify(result);
  for (const [name, value] of Object.entries(configured)) {
    if (name.endsWith('KEY') || name.endsWith('SECRET') || ['MAIL_FROM', 'SUPABASE_URL', 'APP_ORIGIN'].includes(name)) assert.ok(!serialized.includes(value), name);
  }
  assert.ok(!serialized.includes('private-mailbox'));
});

test('invalid URLs, short signing keys and invalid switches fail closed without echoing input', () => {
  const configured = { ...env(), APP_ORIGIN: 'https://private-name:private-password@planet.unit-test.org/path?secret=hidden', SUPABASE_URL: 'http://127.0.0.1:54321', MAIL_FROM: 'private-invalid-email', RATE_LIMIT_SECRET: 'short-rate', MAIL_WORKER_SECRET: 'short-worker', AUTH_EMAIL_ENABLED: 'false', MODERATION_MODE: 'unexpected-mode' };
  const result = evaluate(configured, migrations, 'live');
  assert.equal(result.configured, false);
  for (const id of ['site', 'supabase', 'notifications', 'rate-limit', 'auth-email', 'moderation']) assert.equal(result.services.find(service => service.id === id)?.status, 'missing', id);
  for (const secret of ['private-name', 'private-password', 'private-invalid-email', 'short-rate', 'short-worker', 'unexpected-mode']) assert.ok(!JSON.stringify(result).includes(secret));
});

test('a model key alone does not enable AI and an unsupported model remains unavailable', () => {
  for (const extra of [{ MODERATION_PROVIDER: 'off' }, { OPENAI_MODERATION_MODEL: 'other-model-private-value' }]) {
    const result = evaluate({ ...env(), ...extra }, migrations, 'live');
    assert.equal(result.services.find(service => service.id === 'moderation')?.status, 'missing');
    assert.equal(result.configured, false);
  }
  assert.equal(evaluate({ ...env(), MODERATION_MODE: 'shadow' }, migrations, 'live').services.find(service => service.id === 'moderation')?.status, 'configured');
});

test('DeepSeek checks use only that provider’s settings and never expose credentials or quota paths', () => {
  const base = {
    ...env(), MODERATION_PROVIDER: 'deepseek', OPENAI_API_KEY: '', OPENAI_MODERATION_MODEL: 'unused',
    DEEPSEEK_API_KEY: 'sk-' + 'a'.repeat(32), MYSKYWISH_QUOTA_DIR: '/var/lib/private-example',
    DEEPSEEK_DAILY_LIMIT: '10000', DEEPSEEK_MONTHLY_LIMIT: '100000',
  };
  const check = (extra: Record<string, string> = {}) => {
    const result = evaluate({ ...base, ...extra }, migrations, 'live');
    const serialized = JSON.stringify(result);
    for (const value of [base.DEEPSEEK_API_KEY, base.MYSKYWISH_QUOTA_DIR, 'invalid-private-value']) {
      assert.ok(!serialized.includes(value));
    }
    const item = result.services.find(service => service.id === 'moderation')!;
    assert.equal(item.connectivity, 'unverified');
    return item;
  };
  assert.equal(check().status, 'configured');
  assert.equal(check({ MODERATION_MODE: 'shadow', DEEPSEEK_MODERATION_MODEL: 'deepseek-flash' }).status, 'configured');
  for (const name of ['DEEPSEEK_API_KEY', 'MYSKYWISH_QUOTA_DIR', 'DEEPSEEK_DAILY_LIMIT', 'DEEPSEEK_MONTHLY_LIMIT']) {
    const item = check({ [name]: '' });
    assert.equal(item.status, 'missing');
    assert.deepEqual(item.missing, [name]);
  }
  for (const [name, value] of [
    ['DEEPSEEK_API_KEY', 'invalid-private-value'], ['DEEPSEEK_MODERATION_MODEL', 'invalid-private-value'],
    ['MYSKYWISH_QUOTA_DIR', 'invalid-private-value'],
    ['DEEPSEEK_DAILY_LIMIT', '10001'], ['DEEPSEEK_DAILY_LIMIT', '0'], ['DEEPSEEK_MONTHLY_LIMIT', '1.5'],
    ['DEEPSEEK_MONTHLY_LIMIT', '100001'], ['MODERATION_PROVIDER', 'off'], ['MODERATION_MODE', 'invalid-private-value'],
  ]) {
    const item = check({ [name]: value });
    assert.equal(item.status, 'missing', name);
    assert.ok(item.issues.length, name);
  }
  const off = evaluate({}, migrations, 'demo').services.find(service => service.id === 'moderation')!;
  assert.ok(off.missing.includes('DEEPSEEK_API_KEY'));
  assert.ok(!off.missing.includes('OPENAI_API_KEY'));
});

test('DeepSeek readiness reflects missing and exhausted ledgers without issuing or reserving requests', () => {
  const directory = mkdtempSync(join(tmpdir(), 'planet-review-quota-'));
  const previous = process.env;
  try {
    process.env = { ...env(), NODE_ENV: 'test', MODERATION_PROVIDER: 'deepseek', DEEPSEEK_API_KEY: 'sk-' + 'a'.repeat(32),
      MYSKYWISH_QUOTA_DIR: directory, DEEPSEEK_DAILY_LIMIT: '4', DEEPSEEK_MONTHLY_LIMIT: '10' };
    const check = (ready: boolean, message: RegExp) => {
      const result = readiness();
      const service = result.services.find(item => item.id === 'moderation')!;
      assert.equal(result.configured, ready);
      assert.equal(result.moderation?.configured, ready);
      assert.equal(service.status, ready ? 'configured' : 'missing');
      assert.match(result.moderation!.message, message);
      if (!ready) assert.deepEqual(service.issues, [result.moderation!.message]);
      assert.ok(!JSON.stringify(result).includes(directory));
      assert.ok(!JSON.stringify(result).includes(process.env.DEEPSEEK_API_KEY!));
    };
    const update = (day: number, month: number) => writeFileSync(join(directory, 'deepseek.json'), JSON.stringify({ date: new Date().toISOString().slice(0,10), day, month }));
    check(false, /用量记录不可用/);
    update(3, 9); check(true, /3\/4/); check(true, /9\/10/);
    update(4, 9); check(false, /已达上限/);
    update(3, 10); check(false, /已达上限/);
  } finally {
    process.env = previous;
    rmSync(directory, { recursive: true, force: true });
  }
});

test('migration discovery includes future migrations and never exposes arbitrary filenames or assumes application', () => {
  const directory = mkdtempSync(join(tmpdir(), 'planet-migrations-'));
  try {
    for (const name of ['202610130008_operations.sql', '202610140009_future.sql', '.env', 'private-person@example.org.sql']) writeFileSync(join(directory, name), '');
    mkdirSync(join(directory, '202610150010_directory.sql'));
    assert.deepEqual(discover(directory), ['202610130008_operations.sql', '202610140009_future.sql']);
    assert.deepEqual(discover(join(directory, 'absent')), []);
    const result = evaluate(env(), [], 'live');
    assert.equal(result.services.find(service => service.id === 'migrations')?.status, 'missing');
    assert.ok(!JSON.stringify(evaluate(env(), ['private-person@example.org.sql'], 'live')).includes('private-person'));
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test('template CLI ignores inherited credentials, prints only safe JSON and reports incomplete setup', () => {
  const result = spawnSync(process.execPath, ['--conditions=react-server', '--import', 'tsx', 'scripts/check-services.ts', '--template', '--json'], { cwd: process.cwd(), encoding: 'utf8', env: { ...process.env, ...env() } });
  assert.equal(result.status, 1, result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.equal(summary.mode, 'demo'); assert.equal(summary.configured, false);
  assert.ok(summary.services.find((service: { id: string; missing: string[] }) => service.id === 'supabase').missing.includes('SUPABASE_SECRET_KEY'));
  for (const value of Object.values(env()).filter(value => value.includes('unit-'))) assert.ok(!result.stdout.includes(value));
});

test('current service checklist discovers journey migration but still cannot claim it has been applied remotely',()=>{
 const files=discover();assert.ok(files.includes('202610150013_journey.sql'));
 const result=evaluate(env(),files,'live');assert.ok(result.expectedMigrations.includes('202610150013_journey.sql'));
 assert.equal(result.services.find(service=>service.id==='migrations')?.status,'unverified');
 const cli=spawnSync(process.execPath,['--conditions=react-server','--import','tsx','scripts/check-services.ts','--migrations'],{cwd:process.cwd(),encoding:'utf8'});
 assert.equal(cli.status,0,cli.stderr);assert.deepEqual(cli.stdout.trim().split('\n'),files);
});
