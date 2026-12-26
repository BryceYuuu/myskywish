import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demoStore } from '../src/lib/server/demo';
import { readUsage, recordUsage, usageBatch, usageBudget } from '../src/lib/server/usage';
import { usagePage, validUsage } from '../src/lib/usage-events';

const dir = mkdtempSync(join(tmpdir(), 'planet-usage-')); process.env.DEMO_DB_PATH = join(dir, 'test.sqlite'); process.env.APP_MODE = 'demo';
after(() => { demoStore.db().close(); rmSync(dir, { recursive: true, force: true }); });

test('pages map to a fixed list; admin and unknown paths are not counted', () => {
  assert.equal(usagePage('/'), 'home'); assert.equal(usagePage('/city-3d'), 'city3d-index');
  assert.equal(usagePage('/city-3d/cn-nanjing'), 'city3d'); assert.equal(usagePage('/city-3d/country/jp'), 'country3d');
  assert.equal(usagePage('/idea/abc'), 'idea'); assert.equal(usagePage('/admin'), null); assert.equal(usagePage('/design-preview'), null);
});

test('only listed events with a known page or place are accepted', () => {
  assert.deepEqual(validUsage('view', 'home'), ['view', 'home']); assert.equal(validUsage('view', 'secret-page'), null);
  assert.deepEqual(validUsage('visit', ''), ['visit', '']); assert.equal(validUsage('visit', 'someone@example.com'), null);
  assert.deepEqual(validUsage('city3d-open', 'cn-nanjing'), ['city3d-open', 'cn-nanjing']); assert.deepEqual(validUsage('city3d-ready', 'country-jp'), ['city3d-ready', 'country-jp']);
  assert.equal(validUsage('scene', 'not-a-city'), null); assert.equal(validUsage('scene', 'country-CN'), null); assert.equal(validUsage('login', ''), null); assert.equal(validUsage(1, {}), null);
});

test('a batch drops what is not ours and refuses oversized or malformed input', () => {
  assert.deepEqual(usageBatch([['view', 'home'], ['nope', ''], 'x', ['visit'], ['scene', 'free text here']]), [['view', 'home'], ['visit', '']]);
  assert.throws(() => usageBatch(Array.from({ length: 21 }, () => ['visit', ''])), /统计格式不正确/); assert.throws(() => usageBatch({ events: 1 }), /统计格式不正确/);
});

test('the per-minute ceiling resets with the minute', () => {
  const start = 60000 * 1000;
  assert.equal(usageBudget(start, 2), true); assert.equal(usageBudget(start + 1, 2), true); assert.equal(usageBudget(start + 2, 2), false); assert.equal(usageBudget(start + 60000, 2), true);
});

test('demo storage keeps one count per day, event and key, and nothing else', async () => {
  await recordUsage([['visit', ''], ['view', 'home'], ['view', 'home'], ['city3d-open', 'cn-nanjing']]); await recordUsage([['view', 'home']]);
  const report = await readUsage(null, 14);
  assert.equal(report.days.length, 14); const today = report.days.at(-1);
  assert.deepEqual(report.rows, [{ day: today, event: 'city3d-open', key: 'cn-nanjing', count: 1 }, { day: today, event: 'view', key: 'home', count: 3 }, { day: today, event: 'visit', key: '', count: 1 }]);
  const columns = (demoStore.db().prepare('PRAGMA table_info(usage_daily)').all() as { name: string }[]).map(column => column.name);
  assert.deepEqual(columns, ['day', 'event', 'key', 'count']);
});

test('share card text wraps within the width, keeps Latin words whole and marks a cut', async () => {
  const { wrapLines } = await import('../src/lib/share-card');
  const measure = (text: string) => Array.from(text).reduce((sum, char) => sum + (char.charCodeAt(0) > 255 ? 2 : 1), 0);
  assert.deepEqual(wrapLines(measure, '想在老城区开一家深夜书店', 10, 5), ['想在老城区', '开一家深夜', '书店']);
  assert.deepEqual(wrapLines(measure, 'open a late night bookshop', 12, 5), ['open a late', 'night', 'bookshop']);
  assert.deepEqual(wrapLines(measure, '第一段\n\n第二段', 10, 5), ['第一段', '第二段']);
  const cut = wrapLines(measure, '一二三四五六七八九十一二三四五六七八九十', 10, 2);
  assert.equal(cut.length, 2); assert.ok(cut[1].endsWith('…')); assert.ok(measure(cut[1]) <= 10);
  assert.deepEqual(wrapLines(measure, 'abcdefghijklmnop', 6, 5), ['abcdef', 'ghijkl', 'mnop']);
});
