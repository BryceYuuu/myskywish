import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { LOCATIONS } from '../src/lib/locations';
import {
  daylightFromElevation, placeEnvironment, solarEnvironment,
  type EnvironmentKind, type EnvironmentPlace,
} from '../src/lib/place-environment';

const mapRoot = new URL('../public/assets/map/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, mapRoot), 'utf8'));
const point = (lat: number, lng: number, country = 'ZZ', id = `${lat},${lng}`): EnvironmentPlace => ({ id, country, lat, lng });
const close = (actual: number, expected: number, tolerance: number, message = '') => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} should be within ${tolerance} of ${expected}`);
};
const sun = (lat: number, lng: number, instant: string) => solarEnvironment(point(lat, lng), new Date(instant));

test('all local countries, regions, cities and publication locations have stable finite environments and solar states', context => {
  const countries: EnvironmentPlace[] = read('country-index.json');
  const boundaries: EnvironmentPlace[] = read('countries.geojson').features.map((feature: { properties: EnvironmentPlace }) => feature.properties);
  const regions: EnvironmentPlace[] = readdirSync(new URL('admin1/', mapRoot)).filter(file => file.endsWith('.geojson'))
    .flatMap(file => read(`admin1/${file}`).features.map((feature: { properties: EnvironmentPlace }) => feature.properties));
  const cities: EnvironmentPlace[] = readdirSync(new URL('cities/', mapRoot)).filter(file => file.endsWith('.json'))
    .flatMap(file => read(`cities/${file}`));
  // Guard against an accidentally empty/restricted fixture while including every
  // file dynamically so future catalog additions are covered automatically.
  assert.ok(countries.length >= 239 && regions.length >= 4589 && cities.length >= 7332);
  assert.equal(boundaries.length, countries.length);
  const keysBySeed = new Map<number, string>();
  const kinds = new Set<EnvironmentKind>();
  const instants = [new Date('2026-06-21T00:00:00Z'), new Date('2026-12-21T12:00:00Z')];
  for (const location of [...countries, ...boundaries, ...regions, ...cities, ...LOCATIONS]) {
    const environment = placeEnvironment(location);
    assert.deepEqual(placeEnvironment({ ...location }), environment, location.id);
    assert.ok(Number.isInteger(environment.seed) && environment.seed >= 0 && environment.seed <= 0xffffffff, location.id);
    assert.ok(environment.latitude >= -90 && environment.latitude <= 90, location.id);
    assert.ok(environment.longitude >= -180 && environment.longitude < 180, location.id);
    const prior = keysBySeed.get(environment.seed);
    assert.ok(!prior || prior === environment.key, `Seed collision between ${prior} and ${environment.key}`);
    keysBySeed.set(environment.seed, environment.key);
    kinds.add(environment.kind);
    for (const date of instants) {
      const state = solarEnvironment(location, date);
      assert.ok(Number.isFinite(state.elevation) && Math.abs(state.elevation) <= 90, location.id);
      assert.ok(state.daylight >= 0 && state.daylight <= 1, location.id);
      assert.equal(state.daylight + state.night, 1, location.id);
    }
  }
  assert.equal(kinds.size, 6);
  context.diagnostic(`Covered ${countries.length} countries, ${regions.length} regions, ${cities.length} cities, ${LOCATIONS.length} publication locations; ${keysBySeed.size} unique place seeds.`);
});

test('rendering identity is language-independent and stable for arbitrary OSM points and repeated worlds', () => {
  const location = { ...point(30.2519, 120.1681, 'CN', 'osm:node/杭州:123'), name: '杭州' };
  const first = placeEnvironment(location);
  assert.deepEqual(placeEnvironment({ ...location, name: 'Hangzhou' } as typeof location), first);
  assert.equal(placeEnvironment({ ...location, country: 'cn' }).key, first.key);
  const copiedWorld = placeEnvironment({ ...location, lng: location.lng + 720 });
  assert.equal(copiedWorld.key, first.key);
  assert.equal(copiedWorld.seed, first.seed);
  assert.equal(copiedWorld.kind, first.kind);
  close(copiedWorld.longitude, first.longitude, 1e-10);
  assert.notEqual(placeEnvironment({ ...location, id: 'osm:node/杭州:124' }).seed, first.seed);
  assert.notEqual(placeEnvironment({ ...location, country: 'US' }).key, first.key);
  assert.equal(placeEnvironment({ ...location, lat: location.lat + 0.0001 }).seed, first.seed, 'Coordinate refinements do not change a known place identity');
  assert.notEqual(placeEnvironment(point(0, 0, 'A', 'B:C')).key, placeEnvironment(point(0, 0, 'A:B', 'C')).key);
});

test('art direction spans geographic bands without requiring city-specific artwork or landmarks', () => {
  const examples: Array<[EnvironmentPlace, EnvironmentKind]> = [
    [point(48.85, 2.35, 'FR'), 'temperate'],
    [point(-17.7, 178.1, 'FJ'), 'coast'],
    [point(24.7, 46.7, 'SA'), 'arid'],
    [point(29.65, 91.1, 'CN'), 'alpine'],
    [point(-3.12, -60.02, 'BR'), 'tropical'],
    [point(78.2, 15.6, 'NO'), 'polar'],
    [point(-78.2, 15.6, 'AQ'), 'polar'],
  ];
  for (const [location, kind] of examples) assert.equal(placeEnvironment(location).kind, kind);
});

test('solar elevation agrees with the independent published NREL example within artistic-sky accuracy', () => {
  // NREL/TP-560-34302, Table A5.1: 2003-10-17 12:30:30 MST,
  // 39.742476 N, 105.1786 W, refracted zenith 50.111622 degrees.
  // https://docs.nlr.gov/docs/fy08osti/34302.pdf
  // We calculate geometric elevation: allow 0.05° for refraction/parallax and
  // the simpler NOAA model; this is not a claim of full SPA precision.
  const state = sun(39.742476, -105.1786, '2003-10-17T19:30:30Z');
  close(state.elevation, 90 - 50.111622, 0.05);
  assert.equal(state.daylight, 1);
  assert.equal(state.polar, null);
});

test('equinox noon and midnight are opposite, and southern seasons reverse northern seasons', () => {
  assert.ok(sun(0, 0, '2026-03-20T12:08:00Z').elevation > 89);
  assert.ok(sun(0, 0, '2026-03-20T00:08:00Z').elevation < -89);
  const june = '2026-06-21T12:02:00Z';
  const december = '2026-12-21T11:58:00Z';
  const northSummer = sun(45, 0, june).elevation;
  const northWinter = sun(45, 0, december).elevation;
  const southSummer = sun(-45, 0, december).elevation;
  const southWinter = sun(-45, 0, june).elevation;
  assert.ok(northSummer > 68 && northWinter < 22);
  assert.ok(southSummer > 68 && southWinter < 22);
  close(northSummer, southSummer, 0.1);
  close(northWinter, southWinter, 0.1);
});

test('same-country places use longitude and the same instant, never a national or browser timezone', () => {
  const instant = new Date('2026-03-20T22:00:00Z');
  const east = solarEnvironment(point(30.25, 120.16, 'CN'), instant);
  const west = solarEnvironment(point(43.8, 87.6, 'CN'), instant);
  assert.ok(east.elevation > -3 && west.elevation < -20);
  assert.ok(east.daylight > 0.3 && west.daylight === 0);
  assert.deepEqual(east, solarEnvironment(point(30.25, 120.16, 'US'), instant));
  assert.deepEqual(east, solarEnvironment(point(30.25, 120.16), new Date('2026-03-21T06:00:00+08:00')));
});

test('date-line copies and adjacent sides have the same solar phase', () => {
  const instant = '2026-03-20T00:08:00Z';
  const east = sun(10, 180, instant);
  assert.deepEqual(sun(10, -180, instant), east);
  assert.deepEqual(sun(10, 540, instant), east);
  assert.deepEqual(sun(10, -540, instant), east);
  close(sun(10, 179.99, instant).elevation, sun(10, -179.99, instant).elevation, 0.02);
  assert.ok(east.elevation > 79);
  assert.ok(sun(10, 0, instant).elevation < -79);
});

test('UTC midnight, year boundary and leap day remain continuous', () => {
  for (const boundary of ['2026-01-01T00:00:00Z', '2024-02-29T00:00:00Z', '2024-03-01T00:00:00Z']) {
    const time = new Date(boundary).getTime();
    for (const location of [point(0, 90), point(60, -179.99), point(-60, 179.99)]) {
      const before = solarEnvironment(location, new Date(time - 1000));
      const after = solarEnvironment(location, new Date(time + 1000));
      close(after.elevation, before.elevation, 0.009);
      close(after.daylight, before.daylight, 0.002);
    }
  }
});

test('polar day and night work for both hemispheres including the exact poles, without NaN sunrise angles', () => {
  for (const latitude of [80, 90, -80, -90]) {
    for (let hour = 0; hour < 24; hour += 3) {
      const june = solarEnvironment(point(latitude, 15), new Date(Date.UTC(2026, 5, 21, hour)));
      const december = solarEnvironment(point(latitude, 15), new Date(Date.UTC(2026, 11, 21, hour)));
      const summer = latitude > 0 ? june : december;
      const winter = latitude > 0 ? december : june;
      assert.equal(summer.polar, 'day');
      assert.equal(winter.polar, 'night');
      assert.equal(summer.daylight, 1);
      assert.equal(winter.daylight, 0);
      assert.ok(summer.elevation > 13 && winter.elevation < -13);
    }
  }
});

test('twilight blend is bounded, smooth and monotone rather than an abrupt clock switch', () => {
  assert.equal(daylightFromElevation(-90), 0);
  assert.equal(daylightFromElevation(-6), 0);
  assert.equal(daylightFromElevation(0), 0.5);
  assert.equal(daylightFromElevation(6), 1);
  assert.equal(daylightFromElevation(90), 1);
  let previous = 0;
  for (let angle = -6; angle <= 6; angle += 0.1) {
    const next = daylightFromElevation(angle);
    assert.ok(next >= previous && next - previous < 0.013);
    previous = next;
  }
  assert.ok(daylightFromElevation(-5.999) < 1e-7);
  assert.ok(1 - daylightFromElevation(5.999) < 1e-7);
});

test('explicit day/night changes only the visual blend and preserves physical elevation/polar information', () => {
  const location = point(90, 180);
  const date = new Date('2026-12-21T00:00:00Z');
  const actual = solarEnvironment(location, date);
  const day = solarEnvironment(location, date, 'day');
  const night = solarEnvironment(location, date, 'night');
  assert.equal(day.daylight, 1);
  assert.equal(day.night, 0);
  assert.equal(night.daylight, 0);
  assert.equal(night.night, 1);
  assert.equal(actual.elevation, day.elevation);
  assert.equal(actual.elevation, night.elevation);
  assert.equal(day.polar, 'night');
  assert.equal(day.mode, 'day');
  assert.equal(night.mode, 'night');
});

test('invalid coordinates and invalid instants are rejected instead of silently inventing a location or daylight', () => {
  for (const location of [point(91, 0), point(-91, 0), point(NaN, 0), point(0, Infinity)]) {
    assert.throws(() => placeEnvironment(location), RangeError);
    assert.throws(() => solarEnvironment(location), RangeError);
  }
  assert.throws(() => placeEnvironment(point(0, 0, 'US', '')), TypeError);
  assert.throws(() => solarEnvironment(point(0, 0), new Date(NaN)), RangeError);
  assert.throws(() => daylightFromElevation(NaN), RangeError);
});
