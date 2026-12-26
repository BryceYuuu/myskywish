import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CityFile } from '../src/components/city3d/city-data';

const id = 'kr-seoul';
const version = '0123456789abcdef';
const root = '/assets/city3d/';
const raw = root + id + '-dem.bin';
const packed = root + 'packed/terrain/' + id + '.bin?v=' + version;
const map = root + id + '.json';
const heights = Uint16Array.from({ length: 17 * 17 }, (_, i) => i * 3).buffer;
const json = JSON.stringify({
  city: 'Test', radius: 8000, attribution: '', dem: { src: id + '-dem.bin', grid: 17 },
  buildings: [], roads: [], rivers: [], labels: [], water: [], green: [],
} satisfies CityFile);

test('production height packs have independent recovery and cache keys', async t => {
  const settings = {
    NEXT_PUBLIC_CITY_PACKED_TERRAIN: version,
    NEXT_PUBLIC_CITY_TERRAIN_VERSION: '',
    NEXT_PUBLIC_CITY_PACK_VERSION: '',
  };
  const old = { ...process.env };
  Object.assign(process.env, settings);
  t.after(() => {
    for (const key of Object.keys(settings)) {
      if (old[key] === undefined) delete process.env[key];
      else process.env[key] = old[key];
    }
  });
  const { cityTerrainUrl } = await import('../src/lib/city-map-url');
  const { loadCityBytes } = await import('../src/lib/city3d-assets');
  const { decodeGeometrySource } = await import('../src/components/city3d/city-geometry-map');
  assert.equal(cityTerrainUrl(id), packed);
  const paths: string[] = [];
  const signal = new AbortController().signal;
  let response = () => new Response(null, { status: 404 });
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    paths.push(url);
    assert.equal(options.priority, 'high');
    if (url === map) return new Response(json);
    if (url === raw) return new Response(heights);
    assert.equal(url, packed);
    return response();
  });
  const missing = await loadCityBytes(id, signal, true);
  assert.deepEqual(paths, [map, packed, raw]);
  assert.equal(missing.packedTerrain, false);
  const expected = await decodeGeometrySource(id, missing, signal);

  paths.length = 0;
  response = () => new Response('corrupt terrain');
  const corrupt = await loadCityBytes(id, signal, true);
  assert.equal(corrupt.packedTerrain, true);
  await assert.rejects(decodeGeometrySource(id, corrupt), /DEM1/);
  assert.deepEqual(paths, [map, packed], 'worker must not make a recovery request');
  const repaired = await decodeGeometrySource(id, corrupt, signal);
  assert.deepEqual(paths, [map, packed, raw], 'only the corrupt layer is replaced');
  assert.deepEqual(repaired.terrain.elevation, expected.terrain.elevation);

  paths.length = 0;
  response = () => new Response(null, { status: 429, headers: { 'Retry-After': '60' } });
  await assert.rejects(loadCityBytes(id, signal, true), /429/);
  assert.deepEqual(paths, [map, packed]);
});
