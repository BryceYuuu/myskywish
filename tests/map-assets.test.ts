import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { containsLocation } from '../src/lib/map-geography';
import type { MapCollection, MapPlace } from '../src/lib/map-geography';
import { findLocation } from '../src/lib/locations';

const directory = join(process.cwd(), 'public/assets/map');
const read = <T>(name: string): T => JSON.parse(readFileSync(join(directory, name), 'utf8'));
const index = read<MapPlace[]>('country-index.json');
const countries = read<MapCollection>('countries.geojson');
const manifest = read<{ counts: { countries: number; admin1: number; cities: number }; commit: string; files: Record<string, {bytes: number; sha256: string}>; sourceFiles: Record<string, {url: string; sha256: string}> }>('sources.json');

test('独立地图资产可追溯，国家层小于1MB、全包小于5MB', () => {
  assert.match(manifest.commit, /^[a-f0-9]{40}$/);
  let total = statSync(join(directory, 'sources.json')).size;
  for (const [path, expected] of Object.entries(manifest.files)) {
    const bytes = readFileSync(join(directory, path));
    assert.equal(bytes.length, expected.bytes, path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected.sha256, path);
    total += bytes.length;
  }
  for (const source of Object.values(manifest.sourceFiles)) {
    assert.ok(source.url.includes(`/${manifest.commit}/geojson/`));
    assert.match(source.sha256, /^[a-f0-9]{64}$/);
  }
  assert.ok(statSync(join(directory, 'countries.geojson')).size < 1_000_000);
  assert.ok(total < 5_000_000);
});

test('零愿望地理目录仍有国家、省级和城市，并具有稳定唯一ID', () => {
  assert.equal(index.length, manifest.counts.countries);
  assert.equal(countries.features.length, index.length);
  assert.equal(new Set(index.map(item => item.id)).size, index.length);
  let regions = 0, cities = 0;
  for (const country of index) {
    assert.equal(country.id, `country-${country.country}`);
    const subregions = read<MapCollection>(`admin1/${country.country}.geojson`);
    const towns = read<MapPlace[]>(`cities/${country.country}.json`);
    assert.equal(new Set(subregions.features.map(item => item.properties.id)).size, subregions.features.length);
    assert.equal(new Set(towns.map(item => item.id)).size, towns.length);
    for (const feature of subregions.features) {
      assert.equal(feature.properties.country, country.country);
      assert.equal(feature.id, feature.properties.id);
      assert.ok(['Polygon', 'MultiPolygon'].includes(feature.geometry.type));
    }
    for (const city of towns) {
      assert.equal(city.country, country.country);
      assert.match(city.id, /^ne-\d+$/);
      assert.ok(city.lat >= -90 && city.lat <= 90 && city.lng >= -180 && city.lng <= 180);
      assert.equal(city.regionId, undefined, 'simple数据源没有adm1代码，不编造关联');
    }
    regions += subregions.features.length; cities += towns.length;
  }
  assert.equal(regions, manifest.counts.admin1);
  assert.equal(cities, manifest.counts.cities);
});

test('日界线国家使用最短经度包络，斐济不被展开成360度世界', () => {
  for (const country of index) {
    const [west, south, east, north] = country.bounds!;
    assert.ok(west <= east && east - west <= 360 && south <= north);
  }
  const fiji = index.find(country => country.country === 'FJ')!;
  assert.ok(fiji.bounds![2] > 180);
  assert.ok(fiji.bounds![2] - fiji.bounds![0] < 15);
  const fijiShape = countries.features.find(feature => feature.properties.country === 'FJ')!;
  assert.equal(containsLocation(fijiShape, -18.14, 178.44), true);
  assert.equal(containsLocation(fijiShape, 0, 0), false);
});

test('现有愿望城市的代表坐标与地图来源一致，杭州确实位于浙江边界中', () => {
  const hangzhou = findLocation('cn-hangzhou')!;
  const city = read<MapPlace[]>('cities/CN.json').find(item => item.nameEn === 'Hangzhou')!;
  assert.ok(Math.abs(city.lat - hangzhou.lat) < .001 && Math.abs(city.lng - hangzhou.lng) < .001);
  const zhejiang = read<MapCollection>('admin1/CN.geojson').features.find(feature => feature.properties.nameEn === 'Zhejiang')!;
  assert.ok(zhejiang);
  assert.equal(containsLocation(zhejiang, city.lat, city.lng), true);
});
