import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCity, type CityFile } from '../src/components/city3d/city-data';

const file = (unit: 'metre' | 'decimetre', p: number[]) => ({ city: 'x', radius: 8000, attribution: '', delta: 1, unit,
  buildings: [{ h: 30, p: [...p] }], roads: [{ w: 10, p: [...p] }], rivers: [], water: [[[...p]]], green: [{ r: [[...p]] }], labels: [] }) as unknown as CityFile;

test('city files in whole metres decode to the same decimetre geometry as the older files', () => {
  const metres = decodeCity(file('metre', [10, 20, 5, 0, 0, 5]));
  const decimetres = decodeCity(file('decimetre', [100, 200, 50, 0, 0, 50]));
  for (const decoded of [metres, decimetres]) {
    assert.deepEqual(decoded.buildings[0].p, [100, 200, 150, 200, 150, 250]);
    assert.deepEqual(decoded.roads[0].p, [100, 200, 150, 200, 150, 250]);
    assert.deepEqual(decoded.water[0][0], [100, 200, 150, 200, 150, 250]);
    assert.deepEqual(decoded.green[0].r[0], [100, 200, 150, 200, 150, 250]);
  }
});
