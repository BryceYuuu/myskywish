import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFrameBox } from '../src/components/globe/first-frame';
import { cameraPadding, worldZoom } from '../src/components/globe/map-style';

test('the loading picture is placed with the same opening camera the map uses', () => {
  for (const width of [360, 390, 600, 767, 768, 900, 1024, 1100, 1280, 1440, 1920, 2560]) {
    const height = 700, zoom = worldZoom(width), pad = cameraPadding(width, zoom), box = firstFrameBox(width, height);
    assert.ok(Math.abs(box.cx - (pad.left + (width - pad.left - pad.right) / 2)) < 1e-6, `centre x at ${width}`);
    assert.ok(Math.abs(box.cy - (pad.top + (height - pad.top - pad.bottom) / 2)) < 1e-6, `centre y at ${width}`);
    const surface = 87.8 * 2 ** zoom, d = 1.5 * height;
    assert.ok(Math.abs(box.r - d * surface / Math.sqrt(d * d + 2 * d * surface)) < 1e-6, `radius at ${width}`);
  }
});

test('radius matches the globe MapLibre actually drew (measured on real captures)', () => {
  // [map width, map height, measured on-screen disc radius]
  for (const [width, height, measured] of [[1440, 792, 320], [1280, 692, 310.5], [1024, 660, 283], [390, 764, 181.5]]) {
    const { r } = firstFrameBox(width, height);
    assert.ok(Math.abs(r - measured) < 2, `${width}x${height}: ${r.toFixed(1)} vs ${measured}`);
  }
});
