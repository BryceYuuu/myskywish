import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { packCity } from '../scripts/pack-city-maps';
import type { CityFile } from '../src/components/city3d/city-data';
import { decodePackedCity, isPackedCity } from '../src/lib/city-map-codec';

const sample: CityFile = {
  city: '测试', attribution: '© OpenStreetMap contributors', radius: 8000,
  delta: 1, unit: 'metre', labels: [], dem: { src: 'test.bin', grid: 64, relief: 0 },
  buildings: [
    { h: 0, p: [-16385, 16384, 12, 4, 15, -19, -11, -7], f: 1 },
    { h: 39506172512355880, p: [200, -72, 0, 64, 15, 0, 0, -64], r: 1 },
    { h: 12, p: [20, -34, 24, 0, -24, 3] },
  ],
  roads: [{ w: 8, p: [-2, 3, 4, -5] }],
  rivers: [{ w: 24, p: [18, -31, 0, -1] }],
  water: [[[0, 10, -50, 21, 0, 90], [-10, 15, 3, 5, 0, 2]]],
  green: [{ r: [[-2, -2, 0, 1, -1, 0]], f: 1 }, { r: [] }],
};

test('C3D1 preserves all rings, edge residuals, flags, heights and original map units', async () => {
  const original = structuredClone(sample);
  const packed = packCity(sample);
  assert.deepEqual(sample, original);
  assert.ok(isPackedCity(packed));
  assert.deepEqual(await decodePackedCity(new Blob([packed])), original);
  const empty = { ...sample, buildings: [], roads: [], rivers: [], green: [], water: [] };
  assert.deepEqual(await decodePackedCity(new Blob([packCity(empty)])), empty);
});

test('JSON, truncated streams and invalid magic cannot become partial city files', async () => {
  const packed = packCity(sample);
  const json = new TextEncoder().encode(JSON.stringify(sample));
  for (const bytes of [json, packed.subarray(0, 2), packed.subarray(0, -12), packed.subarray(1)]) {
    await assert.rejects(decodePackedCity(new Blob([bytes])));
  }
  assert.equal(isPackedCity(json), false);
});

test('large real cities keep every coordinate and beat the compressed JSON by at least 25%', async () => {
  for (const id of ['cn-shanghai', 'sg-singapore']) {
    const source = readFileSync('public/assets/city3d/' + id + '.json');
    const city = JSON.parse(source.toString('utf8'));
    const packed = packCity(city);
    assert.deepEqual(await decodePackedCity(new Blob([packed])), city, id);
    assert.ok(packed.length <= gzipSync(source).length * .75, id);
  }
});
