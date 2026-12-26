import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advanceLanternFlow, createLanternFlow, nextLanternFlow, sampleLanternFlight, type LanternFlowState } from '../src/lib/lantern-flow';

const ids = (count: number) => Array.from({ length: count }, (_, i) => `wish-${i}`);
const currentIds = (state: LanternFlowState) => state.slots.map(slot => slot.id);

test('catalogue deduplication and hash order are stable, including actual hash collisions', () => {
  // These two distinct strings collide under 32-bit FNV-1a.
  const input = ['liquid', 'costarring', '愿望一', '愿望二', ...ids(80), 'wish-0', ''];
  const before = [...input];
  const first = createLanternFlow(input, 24);
  assert.deepEqual(first, createLanternFlow([...input].reverse(), 24));
  assert.deepEqual(input, before);
  assert.equal(first.total, 84);
  const collision = createLanternFlow(['liquid', 'costarring'], 2);
  assert.equal(collision.slots[0].variant, collision.slots[1].variant);
  assert.deepEqual(currentIds(collision), ['costarring', 'liquid']);
});

test('zero and small pools remain honest, while all capacities are bounded to 36', () => {
  assert.deepEqual(createLanternFlow([], 32).slots, []);
  for (const capacity of [-3, 0, Number.NaN, -Infinity]) assert.equal(createLanternFlow(ids(100), capacity).slots.length, 0);
  for (const capacity of [37, 100000, Infinity]) assert.equal(createLanternFlow(ids(100), capacity).slots.length, 36);
  assert.equal(createLanternFlow(ids(100), 12.9).slots.length, 12);
  for (let count = 1; count <= 5; count++) {
    const state = createLanternFlow(ids(count), 32);
    assert.equal(state.slots.length, count);
    assert.equal(new Set(currentIds(state)).size, count);
    assert.ok(state.slots.every(slot => sampleLanternFlight(slot).opacity === 1));
  }
});

test('initial flights are staggered and a few fading departures replenish the bottom within five seconds', () => {
  for (const capacity of [6, 12, 24, 32, 36]) {
    const state = createLanternFlow(ids(100), capacity);
    const samples = state.slots.map(sampleLanternFlight);
    assert.ok(samples.every(sample => sample.opacity > 0));
    assert.equal(new Set(state.slots.map(slot => slot.age / slot.duration)).size, capacity);
    assert.ok(Math.min(...state.slots.map(slot => slot.duration - slot.age)) < 4.8);
    assert.ok(state.slots.some(slot => slot.age / slot.duration >= .88));
    let replenished = false;
    for (let tick = 0; tick < 301; tick++) replenished = advanceLanternFlow(state, 1 / 60) || replenished;
    assert.ok(replenished, `${capacity} flights did not replenish within five seconds`);
  }
});

test('each whole flight rises continuously, stays inside horizontal bounds and shrinks gently', () => {
  const state = createLanternFlow(ids(200), 36);
  const durations = new Set<number>();
  for (let batch = 0; batch < 6; batch++) {
    for (const slot of state.slots) {
      assert.ok(slot.duration >= 45 && slot.duration <= 80);
      durations.add(slot.duration);
      let previousY = Infinity, previousScale = Infinity;
      const xs = new Set<number>();
      for (let step = 0; step <= 400; step++) {
        const sample = sampleLanternFlight({ ...slot, age: slot.duration * step / 400 });
        assert.ok(sample.x >= .06 && sample.x <= .94);
        assert.ok(sample.y >= 0 && sample.y <= 1 && sample.y <= previousY);
        assert.ok(sample.scale >= .699 && sample.scale <= 1.06 && sample.scale <= previousScale);
        assert.ok(sample.opacity >= 0 && sample.opacity <= 1);
        assert.ok(Math.abs(sample.tilt) <= 3.8);
        if (step === 0) { assert.equal(sample.y, 1); assert.equal(sample.opacity, 0); }
        if (step === 400) { assert.equal(sample.y, 0); assert.equal(sample.opacity, 0); }
        previousY = sample.y; previousScale = sample.scale; xs.add(sample.x);
      }
      assert.ok(xs.size > 390, 'horizontal drift must not be constant');
    }
    nextLanternFlow(state);
  }
  assert.ok(durations.size > 190, 'flights must not share one synchronized speed');
});

test('a wish is never replaced before a fully transparent top frame, even after a very late tick', () => {
  const state = createLanternFlow(['first', 'second'], 1);
  const slot = state.slots[0], beforeId = slot.id;
  slot.age = slot.duration - 2;
  assert.equal(advanceLanternFlow(state, 1), false);
  assert.equal(slot.id, beforeId);
  assert.ok(sampleLanternFlight(slot).opacity > 0);
  assert.equal(advanceLanternFlow(state, 100000), false);
  assert.equal(slot.id, beforeId);
  assert.equal(sampleLanternFlight(slot).opacity, 0);
  assert.equal(sampleLanternFlight(slot).y, 0);
  assert.equal(advanceLanternFlow(state, 100000), true);
  assert.equal(state.slots[0], slot, 'the slot object and rendering key stay stable');
  assert.equal(slot.key, 0);
  assert.equal(slot.generation, 1);
  assert.notEqual(slot.id, beforeId);
  assert.equal(slot.age, 0, 'a large delta must not skip the next wish');
  assert.equal(sampleLanternFlight(slot).opacity, 0);
  assert.equal(sampleLanternFlight(slot).y, 1);
  advanceLanternFlow(state, 1);
  assert.ok(sampleLanternFlight(slot).opacity > 0);
});

test('10,000 wishes all become visibly readable with no simultaneous duplicates or starvation', () => {
  const state = createLanternFlow(ids(10000), 32);
  const visible = new Set<string>();
  const slotReferences = [...state.slots];
  const upperBoundSeconds = Math.ceil(state.total / state.capacity) * 81 + 81;
  for (let second = 0; second <= upperBoundSeconds && visible.size < state.total; second++) {
    assert.equal(new Set(currentIds(state)).size, state.slots.length);
    for (const slot of state.slots) if (sampleLanternFlight(slot).opacity >= .5) visible.add(slot.id);
    advanceLanternFlow(state, 1);
  }
  assert.equal(visible.size, 10000);
  assert.ok(state.slots.every((slot, index) => slot === slotReferences[index]));
  const catalogue = [...currentIds(state), ...state.waiting];
  assert.equal(new Set(catalogue).size, 10000);
});

test('per-frame queue work stays bounded to active slots rather than scanning the catalogue', () => {
  const state = createLanternFlow(ids(10000), 36);
  let reads = 0, writes = 0;
  Object.defineProperty(state, 'waiting', { value: new Proxy(state.waiting, {
    get(target, property, receiver) {
      if (typeof property === 'string' && /^\d+$/.test(property)) reads++;
      if (property === Symbol.iterator) throw new Error('the frame loop must not enumerate the catalogue');
      return Reflect.get(target, property, receiver);
    },
    set(target, property, value, receiver) {
      if (typeof property === 'string' && /^\d+$/.test(property)) writes++;
      return Reflect.set(target, property, value, receiver);
    },
  }) });
  advanceLanternFlow(state, .001);
  assert.equal(reads, 0);
  assert.equal(writes, 0);
  advanceLanternFlow(state, 1000);
  advanceLanternFlow(state, .001);
  assert.ok(reads <= 36 && writes <= 36);
  assert.equal(new Set(currentIds(state)).size, 36);
});

test('still-mode next batches stay fully readable, unique, fair and do not clone small pools', () => {
  for (const count of [8, 100, 10000]) {
    const state = createLanternFlow(ids(count), count === 8 ? 6 : 32);
    const seen = new Set(currentIds(state));
    for (let batch = 0; batch <= Math.ceil(count / state.capacity); batch++) {
      nextLanternFlow(state);
      assert.equal(new Set(currentIds(state)).size, state.slots.length);
      assert.ok(state.slots.every(slot => sampleLanternFlight(slot).opacity === 1));
      for (const slot of state.slots) seen.add(slot.id);
    }
    assert.equal(seen.size, count);
  }
  const tiny = createLanternFlow(['only'], 24), empty = createLanternFlow([], 24);
  const original = structuredClone(tiny);
  nextLanternFlow(tiny); nextLanternFlow(empty);
  assert.deepEqual(tiny, original);
  assert.deepEqual(empty.slots, []);
});

test('invalid or paused deltas do not advance, replace or reset any flight', () => {
  const state = createLanternFlow(ids(100), 16), before = structuredClone(state);
  for (const delta of [0, -1, Number.NaN, Infinity, -Infinity]) assert.equal(advanceLanternFlow(state, delta), false);
  assert.deepEqual(state, before);
});
