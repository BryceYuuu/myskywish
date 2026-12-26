import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import catalog from '../src/lib/city3d-catalog.json';
import { decodeCity, flatTerrain, type CityFile } from '../src/components/city3d/city-data';
import { analyzeCityScene, resolveCityPalette } from '../src/components/city3d/city-theme';
import { getSculptExclude, SCULPTED_CITY_IDS } from '../src/components/city3d/landmarks/registry';

test('all 234 catalogued 3D cities resolve to a valid regional architectural palette', () => {
  const seenThemes = new Set<string>();
  for (const city of catalog.cities) {
    const palette = resolveCityPalette(city.id);
    seenThemes.add(palette.id);
    assert.equal(palette.walls.length, 4);
    assert.equal(palette.roofs.length, 4);
    assert.equal(palette.trees.length, 4);
    assert.match(palette.landmarkWarm, /^#[0-9a-f]{6}$/i);
    assert.match(palette.landmarkCool, /^#[0-9a-f]{6}$/i);
  }
  assert.equal(seenThemes.size, 7);
});

test('landmark detection and sculpted exclude sites validate cleanly across global and sculpted cities', () => {
  const sampleIds = [...new Set([...SCULPTED_CITY_IDS, 'fr-paris', 'it-rome', 'us-new-york', 'jp-tokyo'])];
  assert.ok(SCULPTED_CITY_IDS.length >= 11, `expected at least 11 sculpted cities, got ${SCULPTED_CITY_IDS.length}`);
  for (const id of sampleIds) {
    const raw = JSON.parse(readFileSync(join(process.cwd(), 'public/assets/city3d', `${id}.json`), 'utf8')) as CityFile;
    const file = decodeCity(raw);
    const exclude = getSculptExclude(id);
    const analysis = analyzeCityScene(file, flatTerrain, exclude);
    assert.equal(analysis.tiers.length, file.buildings.length);
    const heroCount = analysis.tiers.filter(t => t === 4).length;
    assert.ok(heroCount >= 5, `${id} should promote at least 5 hero landmarks, got ${heroCount}`);
    assert.ok(analysis.crowns.length >= 3, `${id} should emit landmark crowns, got ${analysis.crowns.length}`);
    const R = file.radius / 10;
    assert.ok(Math.hypot(analysis.skylineCenter[0], analysis.skylineCenter[1]) <= R * 0.4, `${id} skylineCenter out of safe radius`);
  }
});
