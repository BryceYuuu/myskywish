import assert from 'node:assert/strict';
import { test } from 'node:test';
import { floatingIslandPose, floatingLayerPoint, validFloatingResponse, floatingSkyGradient } from '../src/components/globe/floating-city';
import { SKY_WORLD, initialSkyCamera } from '../src/lib/sky-spatial';

test('floating landmark never bobs over six screen pixels, including maximum camera zoom', () => {
  const viewport = { width: 1440, height: 900 };
  for (const scale of [.2, .8, 3, 7]) for (let time = 0; time <= 600; time += .37) {
    const pose = floatingIslandPose({ x: 2100, y: 1200, scale }, viewport, time);
    assert.ok(Math.abs(pose.float) < 6);
    assert.equal(pose.float, floatingIslandPose({ x: 1100, y: 800, scale: .3 }, viewport, time).float);
  }
});

test('camera drag has optical depth but never changes the island aspect or paints outside its world transform', () => {
  const view = { width: 390, height: 760 }, camera = { x: 2100, y: 1180, scale: .4 }, moved = { ...camera, x: camera.x + 100 };
  const far = floatingLayerPoint(2100, 1300, .28, camera, view), farMoved = floatingLayerPoint(2100, 1300, .28, moved, view);
  const front = floatingLayerPoint(2100, 1300, 1.13, camera, view), frontMoved = floatingLayerPoint(2100, 1300, 1.13, moved, view);
  assert.ok(Math.abs(farMoved.x - far.x) < Math.abs(frontMoved.x - front.x));
  const island = floatingIslandPose(camera, view, 30), shifted = floatingIslandPose(moved, view, 30);
  assert.equal(island.width, shifted.width); assert.equal(island.height, shifted.height);
  assert.ok(Math.abs((shifted.x - island.x) + 40) < .00001);
  assert.ok(Math.abs(island.width / island.height - SKY_WORLD.width / SKY_WORLD.height) < .00001);
});

test('initial island leaves cloud-sea space under the rocks and fits desktop width without shrinking mobile landmarks', () => {
  for (const view of [{width:1440,height:900},{width:1280,height:704},{width:1920,height:984},{width:390,height:764}]) {
    const pose = floatingIslandPose(initialSkyCamera(view,.5), view, 0);
    assert.ok(pose.y + pose.height * .91 <= view.height * .88, 'transparent artwork bottom retains a lower cloud margin');
    if(view.width>=768) { assert.ok(pose.width <= view.width*.88+.0001);assert.ok(pose.x>=0);assert.ok(pose.x+pose.width<=view.width); }
    else assert.ok(pose.width>view.width*1.5, 'portrait retains central landmark detail instead of shrinking every building');
  }
});

test('response accepts only finite real coordinates and keeps strength bounded; fallback sky covers day and night', () => {
  assert.equal(validFloatingResponse(undefined), undefined);
  assert.equal(validFloatingResponse({ x: NaN, y: 10, strength: .8 }), undefined);
  assert.equal(validFloatingResponse({ x: 10, y: Infinity, strength: .8 }), undefined);
  assert.deepEqual(validFloatingResponse({ x: -10, y: 9999, strength: 2 }), { x: 0, y: SKY_WORLD.height, strength: 1 });
  assert.deepEqual(validFloatingResponse({ x: 1500, y: 850, strength: .85 }), { x: 1500, y: 850, strength: .85 });
  assert.notEqual(floatingSkyGradient(0), floatingSkyGradient(1));
  assert.equal(floatingSkyGradient(-1), floatingSkyGradient(0));
  assert.equal(floatingSkyGradient(2), floatingSkyGradient(1));
});
