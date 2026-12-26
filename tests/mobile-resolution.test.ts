import test from 'node:test';
import assert from 'node:assert/strict';
import { MobileResolution } from '../src/components/city3d/mobile-resolution';

function render(policy: MobileResolution, seconds: number, fps: number, running = true) {
  const changes: number[] = [];
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    const next = policy.sample(1 / fps, running);
    if (next !== undefined) changes.push(next);
  }
  return changes;
}

test('normal gestures at full speed do not resize the drawing buffer', () => {
  const policy = new MobileResolution(1.15);
  for (let i = 0; i < 10; i++) {
    policy.gesture(true);
    assert.deepEqual(render(policy, .48, 60), []);
    policy.gesture(false);
    assert.deepEqual(render(policy, .14, 60), []);
  }
});

test('gestures under pressure hold the lower resolution until movement has settled', () => {
  const policy = new MobileResolution(1.15);
  render(policy, 1, 60);
  policy.gesture(true);
  assert.deepEqual(render(policy, 1, 32), [1]);
  assert.deepEqual(render(policy, 5, 60), []);
  policy.gesture(false);
  assert.deepEqual(render(policy, 1, 60), []);
  policy.gesture(true);
  render(policy, .2, 60);
  policy.gesture(false);
  assert.deepEqual(render(policy, 2, 60), []);
  assert.deepEqual(render(policy, 1, 60), [1.15]);
});

test('sustained pressure and recovery move a single step at a time within the device limit', () => {
  for (const [max, steps] of [[1.15, [1, .9, 1, 1.15]], [1, [.9, 1]], [.95, [.9, .95]], [.85, []]] as const) {
    const policy = new MobileResolution(max);
    assert.deepEqual([...render(policy, 10, 19), ...render(policy, 10, 60)], steps);
  }
});

test('ignore isolated long frames, warmup, inactive tabs and paused menus', () => {
  const policy = new MobileResolution(1.15);
  assert.deepEqual(render(policy, .8, 12), []);
  assert.deepEqual(render(policy, 4, 60), []);
  assert.deepEqual(render(policy, 1, 1), []);
  assert.deepEqual(render(policy, 3, 15, false), []);
  assert.deepEqual(render(policy, .75, 15), []);
  assert.deepEqual(render(policy, 3, 60), []);
  assert.deepEqual(render(policy, 10, 30), []);
});

test('when a promotion causes renewed pressure wait longer before trying again', () => {
  const policy = new MobileResolution(1.15);
  assert.deepEqual(render(policy, 3, 26), [1]);
  assert.deepEqual(render(policy, 3, 60), [1.15]);
  assert.deepEqual(render(policy, 2, 26), [1]);
  assert.deepEqual(render(policy, 4, 60), []);
  assert.deepEqual(render(policy, 2, 60), [1.15]);
});
