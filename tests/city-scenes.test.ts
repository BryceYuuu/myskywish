import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CITY_SCENES, DREAM_CITY, REGION_SCENES, URBAN_SCENES, resolveCityScene } from '../src/lib/city-scenes';
import { LOCATIONS } from '../src/lib/locations';
import { catalogPlace, type MapPlace } from '../src/lib/map-geography';
import { placeEnvironment, type EnvironmentKind } from '../src/lib/place-environment';
import { SEED_IDEAS } from '../src/lib/seed';

const mapRoot = new URL('../public/assets/map/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, mapRoot), 'utf8'));
const atLevel = (place: MapPlace, level: MapPlace['level']): MapPlace => ({ ...place, nameEn: place.nameEn || place.name, level });
const kinds: EnvironmentKind[] = ['temperate', 'coast', 'arid', 'alpine', 'tropical', 'polar'];

test('every mapped country, region, city and publication location resolves to both day and night artwork', context => {
  const countries: MapPlace[] = read('country-index.json').map((place: MapPlace) => atLevel(place, 'country'));
  const boundaryPlaces: MapPlace[] = read('countries.geojson').features.map((feature: { properties: MapPlace }) => atLevel(feature.properties, 'country'));
  const regions: MapPlace[] = readdirSync(new URL('admin1/', mapRoot)).filter(file => file.endsWith('.geojson'))
    .flatMap(file => read(`admin1/${file}`).features.map((feature: { properties: MapPlace }) => atLevel(feature.properties, 'region')));
  const cities: MapPlace[] = readdirSync(new URL('cities/', mapRoot)).filter(file => file.endsWith('.json'))
    .flatMap(file => read(`cities/${file}`).map((place: MapPlace) => atLevel(place, 'city')));
  const publicationPlaces = LOCATIONS.map(place => ({ ...place, nameEn: place.name }));
  assert.ok(countries.length >= 239 && regions.length >= 4589 && cities.length >= 7332);
  assert.equal(boundaryPlaces.length, countries.length);
  const regionalKinds = new Set<EnvironmentKind>();
  for (const place of [...countries, ...boundaryPlaces, ...regions, ...cities, ...publicationPlaces]) {
    const result = resolveCityScene(place);
    assert.match(result.image, /^\/assets\/cities\/[a-z-]+\.webp$/, place.id);
    assert.match(result.dayImage, /^\/assets\/cities\/[a-z-]+-day\.webp$/, place.id);
    assert.notEqual(result.dayImage, result.image, place.id);
    assert.notEqual(result, DREAM_CITY, `Coordinates for ${place.id} must not collapse to the global dream fallback`);
    if (place.level === 'city') {
      assert.equal(result.presentation, 'floating-city', `${place.id} keeps the same floating-city interaction`);
      assert.equal(result.floatingProfile?.id, result.id, `${place.id} must use its own artwork calibration`);
      assert.ok(result.floatingProfile?.landmarks.length, `${place.id} has reachable detail views`);
      if (CITY_SCENES[place.id]) assert.equal(result, CITY_SCENES[place.id]);
      else {
        assert.ok(Object.values(URBAN_SCENES).includes(result), `${place.id} must retain an urban setting`);
        assert.equal(result.specific, false, place.id);
      }
    } else {
      const kind = placeEnvironment(place).kind;
      assert.equal(result, REGION_SCENES[kind], place.id);
      assert.equal(result.specific, false, place.id);
      assert.equal(result.environmentKind, kind, place.id);
      regionalKinds.add(kind);
    }
  }
  assert.equal(regionalKinds.size, 6);
  context.diagnostic(`Resolved day/night URLs for ${countries.length} countries, ${regions.length} regions, ${cities.length} cities and ${publicationPlaces.length} publication locations.`);
});

test('dedicated cities and their actual Natural Earth/OSM location aliases keep their own artwork', () => {
  const expected = ['cn-dongguan', 'cn-yichang', 'cn-zunyi', 'cn-taian', 'tw-miaoli', 'cn-luzhou', 'us-orlando', 'us-kansas-city', 'us-charlotte', 'us-indianapolis', 'cn-shijiazhuang', 'cn-weihai', 'cn-qinhuangdao', 'cn-beihai', 'cn-zhangye', 'cn-jiujiang', 'cn-turpan', 'cn-jilin', 'tw-taoyuan', 'tw-yilan', 'tw-nantou', 'id-bali', 'us-phoenix', 'us-salt-lake-city', 'us-cleveland', 'us-san-jose', 'us-sacramento', 'us-anchorage', 'us-tampa', 'us-milwaukee', 'cn-nanning', 'cn-taiyuan', 'cn-xining', 'cn-zhengzhou', 'cn-sanya', 'cn-yantai', 'cn-wenzhou', 'cn-shantou', 'cn-jiayuguan', 'cn-zhenjiang', 'tw-hualien', 'tw-taitung', 'gb-leeds', 'us-houston', 'us-atlanta', 'us-dallas', 'us-portland', 'us-minneapolis', 'us-baltimore', 'us-memphis', 'cn-hefei', 'cn-hohhot', 'cn-urumqi', 'cn-yinchuan', 'cn-dunhuang', 'cn-zhuhai', 'cn-foshan', 'cn-yueyang', 'tw-hsinchu', 'tw-chiayi', 'kh-siem-reap', 'mv-male', 'ru-moscow', 'ru-saint-petersburg', 'gb-bristol', 'gb-newcastle', 'gb-cardiff', 'gb-york', 'us-honolulu', 'us-san-diego', 'us-denver', 'us-austin', 'us-nashville', 'us-detroit', 'cn-luoyang', 'cn-jingdezhen', 'cn-kashgar', 'cn-chengde', 'tw-keelung', 'kh-phnom-penh', 'mm-yangon', 'mn-ulaanbaatar', 'kz-almaty', 'ae-abu-dhabi', 'de-munich', 'de-hamburg', 'fr-nice', 'it-naples', 'pl-krakow', 'gb-bath', 'gb-belfast', 'us-san-antonio', 'us-st-louis', 'us-pittsburgh', 'be-brussels', 'lk-colombo', 'ng-lagos', 'es-seville', 'us-philadelphia', 'uz-samarkand', 'cu-havana', 'is-reykjavik', 'ca-montreal', 'au-perth', 'ch-zurich', 'es-madrid', 'co-bogota', 'gh-accra', 'pe-lima', 'it-milan', 'ie-dublin', 'us-new-orleans', 'cn-guiyang', 'cl-santiago', 'it-florence', 'ca-vancouver', 'ke-nairobi', 'qa-doha', 'nz-wellington', 'it-venice', 'br-rio-de-janeiro', 'ma-marrakesh', 'np-kathmandu', 'au-melbourne', 'cn-dali', 'cn-lijiang', 'cn-wuxi', 'cn-nanchang', 'cn-lanzhou', 'cn-haikou', 'cn-kaifeng', 'cn-datong', 'kr-jeju', 'in-new-delhi', 'cn-shaoxing', 'cn-quanzhou', 'tw-taichung', 'jp-nagoya', 'jp-hiroshima', 'jp-naha', 'th-phuket', 'tw-tainan', 'cn-yangzhou', 'cn-kunming', 'cn-jinan', 'cn-ningbo', 'cn-qingdao', 'cn-guilin', 'jp-fukuoka', 'vn-ho-chi-minh-city', 'cn-xiamen', 'cn-lhasa', 'mo-macau', 'tw-kaohsiung', 'hk-hong-kong', 'vn-da-nang', 'jp-sapporo', 'th-chiang-mai', 'jp-osaka', 'kr-busan', 'cn-dalian', 'cn-fuzhou', 'cn-changchun', 'cn-changsha', 'gb-birmingham', 'my-johor-bahru', 'gb-cambridge', 'gb-glasgow', 'my-penang', 'my-malacca', 'gb-liverpool', 'gb-oxford', 'cn-wuhan', 'cn-tianjin', 'se-stockholm', 'no-oslo', 'hu-budapest', 'dk-copenhagen', 'cz-prague', 'at-vienna', 'us-washington', 'us-miami', 'us-las-vegas', 'cn-chongqing', 'cn-xian', 'us-seattle', 'cn-shanghai', 'cn-hangzhou', 'cn-beijing', 'cn-chengdu', 'cn-guangzhou', 'cn-shenzhen', 'jp-tokyo', 'jp-kyoto', 'fr-paris', 'us-new-york', 'gb-london', 'sg-singapore', 'au-sydney', 'us-san-francisco', 'ca-toronto', 'ar-buenos-aires', 'br-sao-paulo', 'mx-mexico-city', 'eg-cairo', 'za-cape-town', 'ae-dubai', 'in-mumbai', 'it-rome', 'es-barcelona', 'de-berlin', 'nl-amsterdam', 'tr-istanbul', 'fi-helsinki', 'kr-seoul', 'th-bangkok', 'tw-taipei', 'my-kuala-lumpur', 'vn-hanoi', 'id-jakarta', 'ph-manila', "cn-nanjing", "cn-suzhou", "cn-shenyang", "cn-harbin", "gb-edinburgh", "gb-manchester", "us-los-angeles", "us-chicago", "us-boston", "pt-lisbon", "gr-athens", "nz-auckland", "cn-huaian"];
  const newAliases: Record<string,string> = {
    'ca-toronto':'ne-1159151557', 'ar-buenos-aires':'ne-1159151559', 'br-sao-paulo':'ne-1159151621', 'mx-mexico-city':'ne-1159151587',
    'eg-cairo':'ne-1159151603', 'za-cape-town':'ne-1159151583', 'ae-dubai':'ne-1159151497', 'in-mumbai':'ne-1159151611',
    'it-rome':'ne-1159151593', 'es-barcelona':'ne-1159151261', 'de-berlin':'ne-1159151529', 'nl-amsterdam':'ne-1159151519',
    'tr-istanbul':'ne-1159151579', 'fi-helsinki':'ne-1159151419', 'kr-seoul':'ne-1159151523', 'th-bangkok':'ne-1159151509',
    'tw-taipei':'ne-1159151567', 'my-kuala-lumpur':'ne-1159151317', 'vn-hanoi':'ne-1159151251', 'id-jakarta':'ne-1159151599', 'ph-manila':'ne-1159151525',
    "cn-nanjing":"ne-1159151385", "cn-suzhou":"ne-1159149145", "cn-shenyang":"ne-1159151377", "cn-harbin":"ne-1159151397", "gb-edinburgh":"ne-1159146365", "gb-manchester":"ne-1159149119", "us-los-angeles":"ne-1159151569", "us-chicago":"ne-1159151491", "us-boston":"ne-1159151239", "pt-lisbon":"ne-1159151273", "gr-athens":"ne-1159151545", "nz-auckland":"ne-1159151703", "cn-huaian":"ne-1159149921",
  };
  assert.deepEqual(Object.keys(CITY_SCENES).sort(), [...expected].sort());
  assert.equal(new Set(expected.map(id=>LOCATIONS.find(place=>place.id===id)?.country)).size,62,'dedicated artwork reaches 62 country/region catalog entries');
  const chineseCities: MapPlace[] = read('cities/CN.json');
  const huaian = chineseCities.find(city => city.id === 'ne-1159149921')!;
  assert.equal(huaian.nameEn, 'Huaiyin', 'retain the source catalog alias without borrowing a neighbouring city');
  assert.equal(catalogPlace(huaian)?.id, 'cn-huaian');
  for (const id of ['ne-1159150823', 'ne-1159146889']) {
    assert.notEqual(catalogPlace(chineseCities.find(city => city.id === id)!)?.id, 'cn-huaian', 'Huainan and Huaibei must remain separate');
  }
  for (const id of expected) {
    const location = LOCATIONS.find(place => place.id === id)!;
    assert.ok(location);
    const place: MapPlace = { ...location, nameEn: location.name };
    const dedicated = CITY_SCENES[id];
    assert.equal(resolveCityScene(id), dedicated);
    assert.equal(resolveCityScene(place), dedicated);
    assert.equal(resolveCityScene({ ...place, id: `ne-alias:${id}`, locationId: id }), dedicated);
    assert.equal(resolveCityScene({ ...place, id: `osm:node/${id}`, locationId: id, source: 'openstreetmap' }), dedicated);
    const rawCities: MapPlace[] = read(`cities/${location.country}.json`);
    const raw = rawCities.find(city => catalogPlace(city)?.id === id);
    assert.ok(raw, `${id} must have a real Natural Earth alias`);
    if(newAliases[id])assert.equal(raw.id,newAliases[id],`${id}: verified map entry must resolve to the dedicated city`);
    assert.equal(resolveCityScene({ ...raw, level: 'city', locationId: catalogPlace(raw)?.id }), dedicated);
    assert.equal(dedicated.specific, true);
    assert.equal(dedicated.dayImage, dedicated.image.replace('.webp', '-day.webp'));
    // A larger administrative region is not falsely labelled as its city's art.
    assert.equal(resolveCityScene({ ...place, level: 'region' }).specific, false);
  }
});

test('every overseas demo city gets its own landmark or neutral urban scenery, never a rural fallback', () => {
  const places = [...new Map(SEED_IDEAS.filter(idea => idea.location?.level === 'city' && idea.location.country !== 'CN')
    .map(idea => [idea.location!.id, idea.location!])).values()];
  assert.equal(places.length, 17);
  for (const place of places) {
    const result = resolveCityScene({ ...place, nameEn: place.name });
    assert.ok(result.specific || Object.values(URBAN_SCENES).includes(result), place.id);
    assert.ok(!Object.values(REGION_SCENES).includes(result), place.id);
    assert.equal(resolveCityScene(place.id), result, `String destination ${place.id} must use the same scene`);
  }
  for (const id of ['gb-london', 'sg-singapore', 'au-sydney', 'us-san-francisco']) assert.equal(resolveCityScene(id).specific, true, id);
});

test('unknown cities use neutral urban art by country code without borrowing names or nearby landmarks', () => {
  const city = (country: string, lat = 48.86, lng = 2.33): MapPlace => ({ id: 'osm:unknown/1', country, lat, lng, level: 'city', name: 'Paris', nameEn: 'Paris' });
  for (const country of ['DE', 'NL', 'FR', 'IT', 'GB', 'SE', 'PL']) {
    assert.equal(resolveCityScene(city(country)), URBAN_SCENES.historic, country);
  }
  for (const country of ['KR', 'CA', 'BR', 'KE', 'NZ', 'AE', 'CN', 'XX']) {
    assert.equal(resolveCityScene(city(country)), URBAN_SCENES.modern, country);
  }
  assert.equal(resolveCityScene(city(' de ')), URBAN_SCENES.historic);
  assert.equal(resolveCityScene(city('US', 37.77, -122.42)), URBAN_SCENES.modern, 'A city near San Francisco must not borrow its bridge');
  for (const scene of Object.values(URBAN_SCENES)) {
    assert.equal(scene.specific, false);
    assert.equal(scene.environmentKind, undefined);
  }
});

test('all six environment families have distinct day/night sources and declare themselves artistic regional scenes', () => {
  assert.deepEqual(Object.keys(REGION_SCENES).sort(), [...kinds].sort());
  const urls = new Set<string>();
  for (const kind of kinds) {
    const scene = REGION_SCENES[kind];
    assert.equal(scene.id, `region-${kind}`);
    assert.equal(scene.environmentKind, kind);
    assert.equal(scene.specific, false);
    assert.equal(scene.image, `/assets/cities/region-${kind}.webp`);
    assert.equal(scene.dayImage, `/assets/cities/region-${kind}-day.webp`);
    urls.add(scene.image); urls.add(scene.dayImage);
  }
  assert.equal(urls.size, 12);
});

test('display language and place names never change image selection or overwrite dedicated city identity', () => {
  const places: MapPlace[] = [
    { id: 'osm:unknown-node/123', name: '陌生城市', nameEn: 'Unknown city', country: 'BR', level: 'city', lat: -3.12, lng: -60.02 },
    { id: 'osm:known-node/456', locationId: 'cn-hangzhou', name: '杭州市', nameEn: 'Hangzhou', country: 'CN', level: 'city', lat: 30.25, lng: 120.16 },
  ];
  for (const place of places) {
    const original = resolveCityScene(place);
    for (const name of ['杭州', 'Hangzhou', '杭州市', '杭州の街', '']) {
      const translated = resolveCityScene({ ...place, name, nameEn: name, names: { 'zh-CN': name, 'zh-TW': name, en: name, ja: name } });
      assert.equal(translated.image, original.image);
      assert.equal(translated.dayImage, original.dayImage);
      assert.equal(translated.specific, original.specific);
    }
  }
});

test('absent locations and unmapped strings retain the honest global fallback rather than inventing coordinates', () => {
  for (const input of [undefined, '', 'unknown-city', 'country-CN', 'region-temperate']) assert.equal(resolveCityScene(input), DREAM_CITY);
  assert.equal(DREAM_CITY.specific, false);
  assert.equal(DREAM_CITY.dayImage, '/assets/cities/dream-city-day.webp');
  assert.equal(DREAM_CITY.image, '/assets/cities/dream-city.webp');
});

test('every dedicated, regional and fallback day/night URL has a complete local WebP asset', () => {
  const sources = new Set([...Object.values(CITY_SCENES), ...Object.values(REGION_SCENES), ...Object.values(URBAN_SCENES), DREAM_CITY]
    .flatMap(scene => [scene.image, scene.dayImage]));
  assert.equal(sources.size, 486);
  const publicRoot = new URL('../public/', import.meta.url);
  for (const source of sources) {
    assert.match(source, /^\/assets\/cities\/[a-z-]+\.webp$/);
    const bytes = readFileSync(new URL(source.slice(1), publicRoot));
    assert.ok(bytes.length > 20, `${source} is empty or truncated`);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', source);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', source);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, `${source} RIFF length is incomplete`);
  }
});

test('floating scenes preserve a complete opposite panorama for operations artwork overrides', () => {
  const scenes = [...Object.values(CITY_SCENES), ...Object.values(URBAN_SCENES), DREAM_CITY];
  assert.equal(scenes.length, 237);
  for (const scene of scenes) {
    assert.equal(scene.presentation, 'floating-city', scene.id);
    for (const source of [scene.panoramaImage, scene.panoramaDayImage]) {
      assert.ok(source, scene.id);
      const bytes = readFileSync(new URL(`../public${source}`, import.meta.url));
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', source);
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, source);
    }
  }
});
