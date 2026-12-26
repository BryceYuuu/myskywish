import assert from 'node:assert/strict';
import test from 'node:test';
import { CITIES_3D, cityPosterUrl } from '../src/lib/city3d';
import { nightPoster } from '../src/lib/city-continents';
import { journeyUrl, readCitySeason, rememberCitySeason, resolveCitySeason, seasonalPoster } from '../src/lib/city-season';

test('the home edition starts and ends at Beijing midnight, independently of local weather', () => {
  const start = Date.parse('2026-12-01T00:00:00+08:00');
  const end = Date.parse('2027-01-01T00:00:00+08:00');
  const auto = (now: number) => resolveCitySeason(null, null, undefined, now);
  assert.equal(auto(start - 1), 'classic');
  assert.equal(auto(start), 'christmas');
  assert.equal(auto(end - 1), 'christmas');
  assert.equal(auto(end), 'classic');
  assert.equal(resolveCitySeason('unknown', 'true', undefined, end), 'classic');
});

test('explicit tour links, tab choices and standalone defaults have separate priorities', () => {
  assert.equal(resolveCitySeason('christmas', 'classic', 'cn-nanjing'), 'christmas');
  assert.equal(resolveCitySeason('classic', 'christmas', 'cn-yangzhou'), 'classic');
  assert.equal(resolveCitySeason(null, 'classic', 'cn-yangzhou'), 'classic');
  assert.equal(resolveCitySeason(null, 'christmas', 'cn-nanjing'), 'christmas');
  assert.equal(resolveCitySeason(null, null, 'cn-nanjing'), 'classic');
  assert.equal(resolveCitySeason(null, null, 'cn-yangzhou'), 'christmas');
});

test('manual theme changes survive refresh, city changes, relocation and history traversal', () => {
  const values = new Map<string, string>([['planet-snowfall', 'false']]);
  let url = new URL('https://example.test/?stop=cn-yangzhou&view=street&utm_source=greeting#entry');
  const replaceState = (_data: unknown, _title: string, href: string) => { url = new URL(href, url); };
  const descriptors = Object.getOwnPropertyDescriptors(globalThis);
  const keys = ['window','sessionStorage','location'] as const;
  try {
    Object.defineProperties(globalThis, {
      window: {configurable: true, value: {history: {replaceState}}},
      location: {configurable: true, get: () => url},
      sessionStorage: {configurable: true, value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      }},
    });
    rememberCitySeason('classic');
    const first = url;
    assert.equal(first.search, '?stop=cn-yangzhou&utm_source=greeting&season=classic');
    assert.equal(first.hash, '#entry');
    url = new URL(journeyUrl(readCitySeason(),'cn-nanjing'),url);
    assert.equal(readCitySeason(), 'classic');
    rememberCitySeason('christmas');
    assert.equal(readCitySeason(), 'christmas');
    url = new URL(journeyUrl(readCitySeason()),url);
    assert.equal(url.search, '?season=christmas');
    url = first;
    assert.equal(readCitySeason(), 'classic');
    url = new URL('/',url);
    assert.equal(readCitySeason(), 'christmas');
    assert.equal(values.get('planet-snowfall'), 'false');
    Object.defineProperty(globalThis,'sessionStorage',{configurable:true,get(){throw Error('disabled');}});
    rememberCitySeason('classic');
    assert.equal(readCitySeason(), 'classic');
  } finally {
    for (const key of keys) {
      if (descriptors[key]) Object.defineProperty(globalThis, key, descriptors[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});

test('landscape, portrait and next-stop images use the active city edition', () => {
  for (const {id} of CITIES_3D) for (const portrait of [false, true]) {
    assert.equal(seasonalPoster(id, 'christmas', portrait), nightPoster(id, portrait));
    assert.equal(seasonalPoster(id, 'classic', portrait), cityPosterUrl(id, portrait));
  }
});
