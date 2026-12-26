import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { quotaView } from '../src/app/admin/quota-view';

const updatedAt = '2026-12-24T00:00:00Z', now = Date.parse(updatedAt);

test('quota warnings show all four protection bands and omit non-public counters', () => {
  for (const level of [0, 70, 85, 95, 100] as const) {
    const summary = quotaView({ level, updatedAt, resources: { traffic: level, database: 0, emailDaily: -1, emailMonthly: NaN, secret: 500 } }, now);
    assert.equal(summary.status, 'fresh');
    assert.equal(summary.level, level);
    assert.deepEqual(summary.items.map(row => row.percent), [level, 0]);
    assert.ok(summary.missing.includes('每日发信'));
    assert.equal(summary.missing.length, 4);
    assert.doesNotMatch(JSON.stringify(summary), /secret/);
  }
});

test('missing, invalid, future and stale quota samples do not imply healthy usage', () => {
  const source = { level: 0 as const, resources: { traffic: 0 }, updatedAt };
  const stale = quotaView(source, now + 901_000);
  assert.equal(stale.status, 'stale');
  assert.equal(stale.level, null);
  assert.deepEqual(stale.items, []);
  for (const date of [null, '', 'invalid', '2099-01-01']) {
    assert.equal(quotaView({ ...source, updatedAt: date }, now).status, 'missing');
  }
  assert.equal(quotaView({ ...source, resources: {} }, now).status, 'missing');
});

test('quota endpoint enforces the operations gate and never shares a cached response', async () => {
  const require = createRequire(resolve('package.json'));
  const guard = require.resolve('server-only'), previous = require.cache[guard], mode = process.env.APP_MODE;
  const noop = new Module(guard);
  noop.exports = {};
  noop.loaded = true;
  require.cache[guard] = noop;
  try {
    const { GET } = await import('../src/app/api/operations/quota/route');
    const req = new NextRequest('https://test.invalid/api/operations/quota?action=publicScenes');
    process.env.APP_MODE = 'demo';
    const response = await GET(req);
    assert.equal(response.status, 403);
    assert.match(response.headers.get('Cache-Control')!, /private, no-store/);
    assert.equal(response.headers.get('Vary'), 'Cookie');
    assert.deepEqual(Object.keys(await response.json()), ['error']);
  } finally {
    if (previous) require.cache[guard] = previous; else delete require.cache[guard];
    if (mode === undefined) delete process.env.APP_MODE; else process.env.APP_MODE = mode;
  }
});
