import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { districts, quarters, districtCloseUp } from '../src/components/city3d/districts';
import { makeUniforms } from '../src/components/city3d/city-shaders';
import { newStreets } from '../src/components/city3d/landmarks/new-streets';
import { refinements } from '../src/components/city3d/landmarks/street-details';
import { DistrictModel } from '../src/components/city3d/landmarks/district-kit';
import { holidayLights, resolveDisplay } from '../src/components/city3d/landmarks/christmas';
import { festivalTours } from '../src/lib/festival-tours';
import { studies } from '../src/components/city3d/landmarks/studies';

test('festival routes cover both the new sites and the restored districts exactly once', () => {
  assert.deepEqual(
    festivalTours.map((c) => c.id).sort(),
    [...Object.keys(newStreets), ...Object.keys(refinements)].sort(),
  );
  const paths = new Set<string>();
  for (const { id } of festivalTours) {
    assert.ok(districts[id] && !quarters[id], id);
    const display = resolveDisplay(id, 'christmas');
    assert.ok(display, id);
    assert.equal(resolveDisplay(id, 'classic'), undefined, id);
    const { geometry, material } = holidayLights(new DistrictModel(), makeUniforms(), display);
    try {
      const positions = geometry.getAttribute('position');
      const lights = geometry.getAttribute('sparkle');
      // Snow or a color change alone must not count as a new lighting layout.
      const points: number[] = [];
      for (let i = 0; i < positions.count; i++)
        if (lights.getW(i) > 0) {
          points.push(positions.getX(i), positions.getY(i), positions.getZ(i));
        }
      const key = createHash('sha256').update(new Float32Array(points)).digest('hex');
      assert.ok(!paths.has(key), id);
      paths.add(key);
    } finally {
      geometry.dispose();
      material.dispose();
    }
  }
});

test('hand drawn districts keep the local street camera and the 16-bit mesh budget', () => {
  for (const [id, build] of Object.entries(newStreets)) {
    const district = districts[id]!;
    assert.equal(studies[id], build, id);
    assert.equal(district.landscaped, true, id);
    assert.ok(district.portrait && district.lanternReach && district.lanternReach <= 9, id);
    const model = new DistrictModel();
    build(model);
    assert.ok(model.xyz.length > 3000 && model.xyz.length / 3 < 65536, id);
    for (const aspect of [390 / 844, 1080 / 660]) {
      const close = districtCloseUp(id, () => 0, aspect)!;
      assert.ok(close.position.every(Number.isFinite) && close.target.every(Number.isFinite), id);
    }
  }
});
