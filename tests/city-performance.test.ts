import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beginCityVisit, sampleCityFrame } from '../src/lib/city-performance';

const measures = () => performance.getEntriesByType('measure')
  .filter((m): m is PerformanceMeasure => m.name.startsWith('city3d:'));

test('only visible post-ready samples count, with finite storage and no event per frame', t => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const visit = beginCityVisit('entry', 0);
  sampleCityFrame(.25);
  visit.ready();
  now += 50;
  visit.ready();
  for (const dt of [0, -1, NaN, Infinity, 1, 20]) sampleCityFrame(dt);
  for (let i = 0; i < 59; i++) sampleCityFrame(.02);
  assert.equal(measures().at(-1)?.detail.frames, 0);
  sampleCityFrame(.1);
  const record = measures().at(-1)!;
  assert.equal(record.duration, 1000);
  assert.equal(record.detail.readyMs, 1000);
  assert.equal(record.detail.frames, 60);
  assert.equal(record.detail.worstMs, 100);
  assert.equal(record.detail.over50ms, 1);
  assert.equal(record.detail.fps, 47);
  for (let i = 0; i < 500; i++) sampleCityFrame(.02);
  visit.end();
  assert.equal(measures().at(-1)?.detail.frames, 240);
});

test('a newer visit flushes partial metrics, and stale handlers cannot affect the new one', t => {
  let now = 1200;
  t.mock.method(performance, 'now', () => now);
  const stale = beginCityVisit('switch');
  now += 230;
  stale.ready();
  sampleCityFrame(.075);
  const next = beginCityVisit('switch');
  stale.fail('render');
  stale.end();
  now += 289;
  next.fail('timeout');
  next.ready();
  const [first, second] = measures().slice(-2);
  assert.equal(first.detail.readyMs, 230);
  assert.equal(first.detail.over50ms, 1);
  assert.equal(first.detail.failure, null);
  assert.equal(second.detail.readyMs, null);
  assert.equal(second.detail.failure, 'timeout');
  assert.equal(second.duration, 289);
});

test('keeps eight recent results, excludes free text, and ignores unsupported timing APIs', t => {
  const interrupted = beginCityVisit('entry');
  interrupted.end();
  for (let i = 0; i < 12; i++) beginCityVisit('switch').fail('raw network error' as 'render');
  const rows = measures();
  assert.equal(rows.length, 8);
  for (const m of rows) assert.equal(m.detail.failure, 'render');
  t.mock.method(performance, 'measure', () => { throw new Error('unsupported'); });
  const last = beginCityVisit('entry');
  assert.doesNotThrow(() => last.ready());
  assert.doesNotThrow(() => last.fail('context-lost'));
});
