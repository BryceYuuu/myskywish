import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { beginCityVisit, noteCityRetry, type CityPerformanceSample } from '../src/lib/city-performance';
import { usageBatch, usageRegion } from '../src/lib/server/usage';
import { track, trackCityPerformance } from '../src/lib/usage';
import { cityTimingTotals } from '../src/lib/usage-events';

function stubGlobal(t: TestContext, name: string, value: unknown) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, value });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, name, prior);
    else Reflect.deleteProperty(globalThis, name);
  });
}

test('a committed initial navigation counts from zero, later mounts start fresh and each reports once', async t => {
  stubGlobal(t, 'window', { location: { pathname: '/city-3d/cn-jinan' } });
  t.mock.method(performance, 'getEntriesByType', () => [{ name: 'https://example.org/city-3d/cn-jinan?season=christmas' }]);
  let now = 500;
  t.mock.method(performance, 'now', () => now);
  const samples: CityPerformanceSample[] = [];
  const collect = (s: CityPerformanceSample) => { samples.push(s); };
  // Strict Mode mounts and immediately cleans up the first attempt.
  beginCityVisit('entry', 0, collect).end();
  const first = beginCityVisit('entry', 0, collect);
  await Promise.resolve();
  noteCityRetry(); noteCityRetry();
  now = 2300;
  first.ready(); first.ready(); first.fail('context-lost');
  now = 602300;
  const again = beginCityVisit('entry', 0, collect);
  noteCityRetry(AbortSignal.abort());
  now += 1700;
  again.ready();
  beginCityVisit('switch', now, collect).fail('timeout');
  assert.deepEqual(samples, [
    { kind: 'entry', retried: true, readyMs: 2300 },
    { kind: 'switch', retried: false, readyMs: 1700 },
    { kind: 'switch', retried: false, failure: 'timeout' },
  ]);
});

test('hidden, interrupted and abandoned visits do not skew first-frame counts', t => {
  const doc = Object.assign(new EventTarget(), { hidden: true });
  stubGlobal(t, 'document', doc);
  const samples: CityPerformanceSample[] = [];
  const begin = () => beginCityVisit('switch', 0, sample => samples.push(sample));
  begin().ready();
  doc.hidden = false;
  const suspended = begin();
  doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); doc.hidden = false;
  suspended.fail('timeout');
  const stale = begin();
  begin().end();
  stale.fail('render');
  assert.deepEqual(samples, []);
  assert.doesNotThrow(() => beginCityVisit('switch', 0, () => { throw new Error('offline'); }).ready());
});

test('only bounded categories travel in one existing cookie-free batch', t => {
  const events = new EventTarget();
  const sent: RequestInit[] = [];
  stubGlobal(t, 'window', {});
  stubGlobal(t, 'document', Object.assign(new EventTarget(), { hidden: false }));
  stubGlobal(t, 'navigator', { webdriver: false });
  stubGlobal(t, 'addEventListener', events.addEventListener.bind(events));
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, '/api/usage');
    sent.push(options);
    return new Response(null, { status: 204 });
  });
  track('city3d-ready', 'cn-jinan');
  for (const readyMs of [3000,3001,5000,5001,10000,10001]) trackCityPerformance({kind:'entry', retried:false, readyMs});
  trackCityPerformance({kind:'switch', retried:true, failure:'render'});
  assert.equal(sent.length, 0);
  events.dispatchEvent(new Event('pagehide'));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].credentials, 'omit');
  assert.deepEqual(JSON.parse(String(sent[0].body)).events, [
    ['city3d-ready','cn-jinan'],...['3s','5s','5s','10s','10s','over'].map(b => ['city3d-timing','entry-'+b]),
    ['city3d-timing','switch-render-retry'],
  ]);
});

test('only trusted coarse regions and whitelisted timing keys enter existing counters', () => {
  const cf = { TRUST_PROXY: 'true', GEOIP_PROVIDER: 'cloudflare' };
  const req = (cc:string) => new Request('https://example.org/api/usage', {headers:{'cf-ipcountry':cc}});
  for (const env of [{}, {TRUST_PROXY:'true'}, {GEOIP_PROVIDER:'cloudflare'}]) assert.equal(usageRegion(req('JP'), env), 'unknown');
  for (const [cc,region] of Object.entries({ JP:'jp', SG:'sg', CN:'cn', US:'us', FR:'eu', DE:'eu', CA:'other', XX:'unknown', T1:'unknown','CN,SG':'unknown' })) {
    assert.equal(usageRegion(req(cc), cf), region);
  }
  assert.deepEqual(usageBatch(['jp-entry-5s','entry-5482','switch-cn-jinan','entry-render-guest','entry-over-retry','switch-timeout'].map(key=>['city3d-timing',key])),[
    ['city3d-timing','unknown-entry-over-retry'], ['city3d-timing','unknown-switch-timeout'],
  ]);
});

test('the admin summary separates switches from page entries, retries do not double-count attempts', () => {
  const rows = cityTimingTotals(new Map([
    ['cn-entry-3s',1], ['cn-entry-5s-retry',2], ['cn-entry-10s',1], ['cn-entry-over',2],
    ['cn-entry-timeout-retry',1], ['cn-entry-context-lost',1], ['cn-switch-load',2], ['other-entry-bad',100],
  ]));
  assert.deepEqual(rows, [
    {region:'cn',kind:'entry',visits:8,within3:1,within5:3,over10:2,failed:2,timeout:1,retried:3},
    {region:'cn',kind:'switch',visits:2,within3:0,within5:0,over10:0,failed:2,timeout:0,retried:0},
  ]);
});
