import assert from 'node:assert/strict';
import {test, type TestContext} from 'node:test';
import {allowCityHint, createCityIntent} from '../src/lib/city-intent';

function visit(t: TestContext) {
  const clock = t.mock.timers;
  clock.enable({apis: ['Date', 'setTimeout'], now: 1_000});
  const calls: [string, boolean][] = [];
  const intent = createCityIntent((id, selected) => {
    calls.push([id, selected]);
    return true;
  });
  return {...intent, calls, clock};
}

test('a stable hover starts one hint after 350 ms, even with repeated pointer events', t => {
  const {request, calls, clock} = visit(t);
  request('cn-jinan');
  clock.tick(300);
  request('cn-jinan');
  clock.tick(49);
  assert.equal(calls.length, 0);
  clock.tick(1);
  assert.deepEqual(calls, [['cn-jinan', false]]);
});

test('leaving, clearing and detaching a city prevent speculative downloads', t => {
  const {request, cancel, calls, clock} = visit(t);
  request('cn-jinan');
  clock.tick(349);
  cancel('cn-jinan');
  clock.tick(400);
  request('cn-nanjing');
  request('');
  clock.tick(400);
  let attached = true;
  request('us-boston', false, () => attached);
  attached = false;
  clock.tick(400);
  assert.equal(calls.length, 0);
  request('jp-tokyo');
  clock.tick(350);
  assert.deepEqual(calls, [['jp-tokyo', false]]);
});

test('only the latest city warms and a stale pointer leave cannot cancel it', t => {
  const {request, cancel, calls, clock} = visit(t);
  request('cn-jinan');
  clock.tick(250);
  request('us-boston');
  cancel('cn-jinan');
  clock.tick(349);
  assert.equal(calls.length, 0);
  clock.tick(1);
  assert.deepEqual(calls, [['us-boston', false]]);
});

test('a confirmed city starts immediately, supersedes hover and avoids duplicate downloads', t => {
  const {request, calls, clock} = visit(t);
  request('cn-jinan');
  clock.tick(150);
  request('cn-jinan', true);
  assert.deepEqual(calls, [['cn-jinan', true]]);
  clock.tick(350);
  request('cn-jinan', true);
  request('cn-nanjing');
  clock.tick(350);
  assert.equal(calls.length, 1);
  request('cn-nanjing', true);
  assert.deepEqual(calls, [['cn-jinan', true], ['cn-nanjing', true]]);
});

test('confirming a warmed destination permits one upgrade to include its surface', t => {
  const {request, calls, clock} = visit(t);
  request('cn-jinan');
  clock.tick(400);
  request('cn-jinan', true);
  request('cn-jinan', true);
  assert.deepEqual(calls, [['cn-jinan', false], ['cn-jinan', true]]);
});

test('the ten-second cooldown starts only on successful hints', t => {
  t.mock.timers.enable({apis: ['Date', 'setTimeout']});
  const calls: string[] = [];
  const {request} = createCityIntent(id => {
    calls.push(id);
    return id !== 'unavailable';
  });
  request('unavailable');
  t.mock.timers.tick(350);
  request('cn-jinan');
  t.mock.timers.tick(350);
  request('cn-jinan');
  t.mock.timers.tick(9_649);
  request('us-boston');
  t.mock.timers.tick(350);
  assert.deepEqual(calls, ['unavailable', 'cn-jinan']);
  t.mock.timers.tick(1);
  request('cn-jinan', true);
  assert.deepEqual(calls, ['unavailable', 'cn-jinan', 'cn-jinan']);
  t.mock.timers.tick(9_650);
  request('us-boston');
  t.mock.timers.tick(350);
  assert.equal(calls.at(-1), 'us-boston');
});

test('slow connections and data saving suppress hints, even on selection', () => {
  for (const connection of [
    {saveData: true}, {effectiveType: 'slow-2g'}, {effectiveType: '2g'}, {effectiveType: '3g'},
  ]) {
    assert.equal(allowCityHint(connection, false), false);
    assert.equal(allowCityHint(connection, true), false);
  }
  for (const connection of [{type: 'cellular', effectiveType: '4g'}, {downlink: 4.99}]) {
    assert.equal(allowCityHint(connection, false), false);
    assert.equal(allowCityHint(connection, true), true);
  }
  assert.equal(allowCityHint({type: 'wifi', downlink: 5}, false), true);
  assert.equal(allowCityHint(undefined, false), true);
});
