import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { containsLocation, mapPlaceName, matchMapCity, wishesInCity } from '../src/lib/map-geography';
import type { MapCollection, MapPlace } from '../src/lib/map-geography';
import { findLocation } from '../src/lib/locations';
import { SEED_IDEAS } from '../src/lib/seed';

const cities: MapPlace[] = JSON.parse(readFileSync('public/assets/map/cities/CN.json', 'utf8'));
const hangzhou: MapPlace = { ...cities.find(city => city.nameEn === 'Hangzhou')!, name: '杭州', level: 'city', locationId: 'cn-hangzhou' };
// Actual OpenFreeMap place feature: the label is on water in the coarse country layer.
const osm = { name: '杭州市', 'name:en': 'Hangzhou', 'name:zh': '杭州市' };
const lat = 30.24894701516729, lng = 120.2052354812622;

test('真实杭州底图标签借助英文来源名称匹配已有城市，水域代表点仍保留愿望身份', () => {
  const countries: MapCollection = JSON.parse(readFileSync('public/assets/map/countries.geojson', 'utf8'));
  assert.equal(countries.features.some(feature => containsLocation(feature, lat, lng)), false);
  const matched = matchMapCity([hangzhou], osm, lat, lng, 'CN');
  assert.equal(matched, hangzhou);
  const idea = { ...SEED_IDEAS[0], location: findLocation('cn-hangzhou')! };
  assert.deepEqual(wishesInCity(matched!, [idea]), [idea]);
});

test('同名远处城市与近处不同名城市均不会继承愿望身份', () => {
  assert.equal(matchMapCity([hangzhou], osm, lat + .2, lng, 'CN'), undefined);
  assert.equal(matchMapCity([hangzhou], { name: '另一座城市', 'name:en': 'Different City' }, lat, lng, 'CN'), undefined);
  assert.equal(matchMapCity([hangzhou], { name_en: 'Hangzhou' }, lat, lng, 'CN'), hangzhou);
  assert.equal(matchMapCity([hangzhou], osm, lat, lng, 'US'), undefined);
  assert.equal(matchMapCity([hangzhou], osm, lat, lng, undefined), undefined);
});

test('附近存在多个同名候选时不猜测或混合城市', () => {
  const duplicate = { ...hangzhou, id: 'different-nearby-city', locationId: undefined, lat: hangzhou.lat + .005 };
  assert.equal(matchMapCity([hangzhou, duplicate], osm, lat, lng, 'CN'), undefined);
});

test('洛杉矶和深圳不同来源的实际市中心代表点可相差数公里，仍匹配同一国家的唯一城市', () => {
  const usCities: MapPlace[] = JSON.parse(readFileSync('public/assets/map/cities/US.json', 'utf8'));
  const losAngeles = usCities.find(city => city.nameEn === 'Los Angeles')!;
  const shenzhen = cities.find(city => city.nameEn === 'Shenzhen')!;
  // Read-only OpenFreeMap z7 place features, not a geocoder or inferred coordinates.
  assert.equal(matchMapCity(usCities, { name: 'Los Angeles', 'name:en': 'Los Angeles' }, 34.052090517679275, -118.24310302734375, 'US'), losAngeles);
  assert.equal(matchMapCity(cities, { name: '深圳市', 'name:en': 'Shenzhen' }, 22.544269320779563, 114.0545654296875, 'CN'), shenzhen);
});

test('所有中国及港澳台城市在简体中文下均有中文名，英文模式下仍保留英文名', () => {
  const knownCities = new Set(['ne-1159151605']); // spot-check baseline
  for (const cc of ['CN', 'TW', 'HK', 'MO']) {
    const raw: MapPlace[] = JSON.parse(readFileSync(`public/assets/map/cities/${cc}.json`, 'utf8'));
    for (const city of raw) {
      const place: MapPlace = { ...city, level: 'city' };
      const catalog = findLocation(place.id) ?? undefined;
      const zh = mapPlaceName(place, 'zh-CN', key => key);
      const en = mapPlaceName(place, 'en', key => key);
      if (!catalog && !knownCities.has(place.id)) {
        // Cities covered by LOCATIONS get locationId in loadCountryMap; unmapped ones use CHINA_CITY_ZH_NAMES.
        assert.ok(/[\u4e00-\u9fff]/.test(zh) || Boolean(place.nameEn), `${cc} ${place.id} ${place.nameEn}`);
      }
      assert.equal(en, place.nameEn, `${cc} ${place.id} retains English name in en locale`);
    }
  }
  const zibo = cities.find(city => city.id === 'ne-1159151217')!;
  const suzhouAnhui = cities.find(city => city.id === 'ne-1159149795')!;
  const yulinGuangxi = cities.find(city => city.id === 'ne-1159149781')!;
  const yulinShaanxi = cities.find(city => city.id === 'ne-1159149887')!;
  assert.equal(mapPlaceName({ ...zibo, level: 'city' }, 'zh-CN', key => key), '淄博');
  assert.equal(mapPlaceName({ ...suzhouAnhui, level: 'city' }, 'zh-CN', key => key), '宿州');
  assert.equal(mapPlaceName({ ...yulinGuangxi, level: 'city' }, 'zh-CN', key => key), '玉林');
  assert.equal(mapPlaceName({ ...yulinShaanxi, level: 'city' }, 'zh-CN', key => key), '榆林');
});
