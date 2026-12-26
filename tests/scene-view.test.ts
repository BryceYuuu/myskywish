import { test } from 'node:test';
import assert from 'node:assert/strict';
import { threeDFor, twoDHref } from '../src/lib/scene-view';
import { CITIES_3D } from '../src/lib/city3d';
import { CITY_SCENES } from '../src/lib/city-scenes';
import { findLocation } from '../src/lib/locations';

test('a city with its own island opens it, overseas cities included', () => {
  for (const id of ['cn-nanjing', 'us-new-york', 'gb-london', 'jp-tokyo', 'fr-paris', 'au-sydney']) {
    assert.deepEqual(threeDFor(id), { href: `/city-3d/${id}`, kind: 'city', name: CITIES_3D.find(city => city.id === id)!.name });
  }
});

test('only cities resolve to 3D islands; countries and unknown places get none', () => {
  assert.equal(threeDFor('country-JP'), null);
  assert.equal(threeDFor('FR'), null);
  assert.equal(threeDFor('country-AU'), null);
  assert.equal(threeDFor('nowhere'), null);
  assert.equal(threeDFor(undefined), null);
});

test('every city island is a catalogued city whose 2D scene the shortcut can open', () => {
  for (const city of CITIES_3D) {
    const place = findLocation(city.id);
    assert.equal(place?.level, 'city', city.id);
    assert.equal(place?.name, city.name, city.id);
    assert.equal(twoDHref(city.id), `/?city=${city.id}`);
    assert.ok(CITY_SCENES[city.id]?.specific, `${city.id} needs dedicated 2D artwork`);
  }
});
