import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CITY_SCENES, DREAM_CITY, URBAN_SCENES } from '../src/lib/city-scenes';
import { applySceneOverride } from '../src/lib/scene-presentation';
import type { PublicSceneOverride } from '../src/lib/operations-types';

const base = CITY_SCENES['cn-hangzhou'];
const setting = (changes: Partial<PublicSceneOverride> = {}): PublicSceneOverride => ({
  id: base.id, nightSrc: null, daySrc: null, theme: 'original', motionIntensity: 1, revision: 7, ...changes,
});

test('missing and unrelated configuration keeps the original scene object', () => {
  assert.equal(applySceneOverride(base), base);
  assert.equal(applySceneOverride(base, setting({ id: 'london' })), base);
});

test('theme-only publication retains measured artwork and its safe water region', () => {
  const scene = applySceneOverride(base, setting({ theme: 'warm', motionIntensity: .4 }));
  assert.equal(scene.image, base.image); assert.equal(scene.dayImage, base.dayImage);
  assert.equal(scene.specific, base.specific); assert.equal(scene.customArtwork, false);
  assert.equal(scene.waterline, base.waterline); assert.equal(scene.motionIntensity, .4);
  assert.equal(scene.configurationRevision, 7); assert.equal(scene.theme, 'warm');
  assert.equal(base.theme, undefined);
});

test('changed artwork disables original landmark assumptions and water distortion', () => {
  const scene = applySceneOverride(base, setting({ daySrc: '/api/operations/assets/8e6a92b6-asset', nightSrc: '/assets/cities/london.webp' }));
  assert.equal(scene.customArtwork, true); assert.equal(scene.specific, false);
  assert.equal(scene.waterline, 1); assert.equal(scene.id, base.id); assert.equal(scene.focus, base.focus);
  assert.equal(scene.dayImage, '/api/operations/assets/8e6a92b6-asset');
});

test('external, executable, traversal and unregistered path forms cannot become image sources', () => {
  for (const source of ['https://example.com/a.webp', '//example.com/a.webp', 'javascript:alert(1)', '/assets/cities/../secret.webp', '/api/operations/assets/id?url=https://example.com', '/api/app?action=session']) {
    const scene = applySceneOverride(base, setting({ daySrc: source, nightSrc: source }));
    assert.equal(scene.image, base.image); assert.equal(scene.dayImage, base.dayImage);
    assert.equal(scene.customArtwork, false);
  }
});

test('zero motion survives defaulting and bad intensity cannot poison animation time', () => {
  for (const [input, expected] of [[0,0],[-10,0],[100,1],[NaN,1],[Infinity,1]]) {
    assert.equal(applySceneOverride(base, setting({ motionIntensity: input })).motionIntensity, expected);
  }
  assert.equal(applySceneOverride(base, setting({ theme: '__proto__' as 'original' })).theme, 'original');
});

test('every floating city keeps its calibration for themes and a full opposite panorama for partial artwork overrides', () => {
  for (const base of [...Object.values(CITY_SCENES), ...Object.values(URBAN_SCENES), DREAM_CITY]) {
  const styled = applySceneOverride(base, setting({ id: base.id, theme: 'warm' }));
  assert.equal(styled.presentation, 'floating-city'); assert.equal(styled.customArtwork, false);
  assert.equal(styled.floatingProfile, base.floatingProfile);
  for (const period of ['day', 'night']) {
    const changed = applySceneOverride(base, setting({ id: base.id,
      daySrc: period === 'day' ? '/api/operations/assets/custom-day' : null,
      nightSrc: period === 'night' ? '/api/operations/assets/custom-night' : null }));
    assert.equal(changed.customArtwork, true);
    assert.equal(changed.image, period === 'day' ? base.panoramaImage : '/api/operations/assets/custom-night');
    assert.equal(changed.dayImage, period === 'night' ? base.panoramaDayImage : '/api/operations/assets/custom-day');
  }
  }
});
