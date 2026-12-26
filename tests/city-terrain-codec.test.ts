import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { packCityTerrain } from '../scripts/pack-city-terrain';
import { readDem } from '../src/components/city3d/city-data';
import { cities } from '../src/lib/city3d-catalog.json';
import { decodePackedTerrain, isPackedTerrain, packedTerrainMagic } from '../src/lib/city-terrain-codec';

test('DEM1 returns every original decimetre in Edinburgh, Seoul and two other grids', async () => {
  for (const id of ['gb-edinburgh', 'kr-seoul', 'cn-jinan', 'us-boston']) {
    const grid = cities.find(city => city.id === id)!.demGrid;
    const legacy = Uint8Array.from(readFileSync('public/assets/city3d/' + id + '-dem.bin'));
    assert.equal(isPackedTerrain(legacy), false);
    const raw = await readDem(legacy.buffer, grid);
    const binary = Uint8Array.from(packCityTerrain(raw, grid));
    assert.ok(isPackedTerrain(binary));
    assert.ok(binary.length < legacy.length * 0.85, id);
    assert.deepEqual(await decodePackedTerrain(binary.buffer, grid), raw, id);
    assert.deepEqual(await decodePackedTerrain(binary.buffer), raw, id);
  }
});

test('DEM1 preserves extreme slopes, shoreline zeroes and the first cell without a second inflate', async () => {
  // The first raw height even looks like a gzip header on little-endian devices.
  const raw = new Uint16Array([0x8b1f, 65535, 0, 65535, 0, 1, 0, 32768, 65535]);
  const copy = raw.slice();
  const binary = Uint8Array.from(packCityTerrain(raw.buffer, 3));
  assert.deepEqual(raw, copy);
  assert.deepEqual(await decodePackedTerrain(binary.buffer, 3), copy.buffer);
  const cell = new Uint16Array([65535]);
  assert.deepEqual(await decodePackedTerrain(Uint8Array.from(packCityTerrain(cell.buffer, 1)).buffer, 1), cell.buffer);
});

test('DEM1 rejects a wrong magic, malformed stream, predictor or grid before using heights', async () => {
  const binary = Uint8Array.from(packCityTerrain(new Uint16Array([0, 1, 2, 3]).buffer, 2));
  assert.throws(() => packCityTerrain(new ArrayBuffer(6), 2));
  await assert.rejects(decodePackedTerrain(binary.buffer, 3));
  await assert.rejects(decodePackedTerrain(binary.slice(1).buffer));
  await assert.rejects(decodePackedTerrain(binary.slice(0, -7).buffer));
  for (const source of [[2, 0, 0], [1, 0, 0, 1, 1], [0], [0, 0]]) {
    const bad = Buffer.concat([packedTerrainMagic, gzipSync(Uint8Array.from(source))]);
    await assert.rejects(decodePackedTerrain(Uint8Array.from(bad).buffer));
  }
});

test('older browsers can unpack the same elevation samples without DecompressionStream', async t => {
  const raw = new Uint16Array([65535, 101, 4, 2000]);
  const binary = Uint8Array.from(packCityTerrain(raw.buffer, 2));
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'DecompressionStream');
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'DecompressionStream', descriptor);
    else Reflect.deleteProperty(globalThis, 'DecompressionStream');
  });
  Object.defineProperty(globalThis, 'DecompressionStream', { configurable: true, value: undefined });
  assert.deepEqual(await decodePackedTerrain(binary.buffer, 2), raw.buffer);
});
