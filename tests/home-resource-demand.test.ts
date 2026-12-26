import assert from 'node:assert/strict';
import test from 'node:test';
import { shouldStartShortcutMap } from '../src/components/globe/map-demand';

test('a city link finishes drawing its own scene before preparing the globe', () => {
  assert.equal(shouldStartShortcutMap(undefined, true, false), false);
  assert.equal(shouldStartShortcutMap('preparing', true, false), false);
  assert.equal(shouldStartShortcutMap('preparing', false, false), false);
  assert.equal(shouldStartShortcutMap('visible', false, false), true);
  assert.equal(shouldStartShortcutMap('visible', false, false, { effectiveType: '4g' }), true);
});

test('a hidden map stays unloaded on data saver, slow networks and the static fallback', () => {
  for (const connection of [{ saveData: true, effectiveType: '4g' }, ...['slow-2g', '2g', '3g'].map(effectiveType => ({ effectiveType }))]) {
    assert.equal(shouldStartShortcutMap('visible', false, false, connection), false);
  }
  assert.equal(shouldStartShortcutMap('visible', false, true), false);
});

test('returning, cancelling or failing to decode the city always starts the map', () => {
  for (const staticMap of [true, false]) {
    const connection = { saveData: true, effectiveType: 'slow-2g' };
    assert.equal(shouldStartShortcutMap('leaving', false, staticMap, connection), true);
    assert.equal(shouldStartShortcutMap(undefined, false, staticMap, connection), true);
  }
});
