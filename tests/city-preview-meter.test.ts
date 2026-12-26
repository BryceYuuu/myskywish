import assert from 'node:assert/strict';
import test from 'node:test';
import { installCityPreviewMeter } from '../src/lib/city-preview-meter';

class El extends EventTarget {
  style = {};
  hidden = false;
  removed = false;
  textContent = '';
  children: El[] = [];
  onclick = () => {};
  append(...nodes: El[]) { this.children.push(...nodes); }
  remove() { this.removed = true; }
  setAttribute() {}
  closest(selector: string) { return selector.includes('.journey-next') ? this : null; }
}

test('the preview meter is inert during server rendering', () => {
  installCityPreviewMeter()();
});

test('demo meter measures from navigation and click, isolates frame stats and excludes background visits', async t => {
  let now = 700;
  t.mock.method(performance, 'now', () => now);
  const window = Object.assign(new El(), { location: { search: '' } });
  const event = (type: string) => {
    const e = new Event(type);
    Object.defineProperty(e, 'timeStamp', { value: now });
    window.dispatchEvent(e);
  };
  let stage = { dataset: { phase: 'loading' } };
  const main = {
    dataset: { arrival: '南京' },
    querySelector: (sel: string) => sel === '.city3d-stage' ? stage : { textContent: main.dataset.arrival },
  };
  const document = Object.assign(new El(), {
    body: new El(), createElement: () => new El(), querySelector: () => main,
  });
  const rows: { name: string; startTime: number; duration: number; detail: object }[] = [];
  t.mock.method(performance, 'getEntriesByType', () => rows);
  let notify: () => void = () => {};
  let disconnected = false;
  class Observer {
    constructor(callback: (list: object) => void) {
      notify = () => callback({ getEntries: () => rows });
    }
    observe() {}
    disconnect() { disconnected = true; }
  }
  for (const [name, value] of Object.entries({ window, document, Element: El, PerformanceObserver: Observer })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (prior) Object.defineProperty(globalThis, name, prior);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  installCityPreviewMeter()();
  assert.equal(document.body.children.length, 0);
  window.location.search = '?perf=1';
  const cleanup = installCityPreviewMeter();
  const [root] = document.body.children;
  const [toggle, panel] = root.children;
  assert.match(panel.textContent, /等待首帧/);
  stage.dataset.phase = 'visible';
  event('planet:city-frame');
  rows.push({ name: 'city3d:0', startTime: 0, duration: now, detail: { visit: 1, readyMs: 700 } });
  await Promise.resolve();
  assert.match(panel.textContent, /南京 · 首开 700 ms/);
  Object.assign(rows[0].detail, { frames: 60, over50ms: 2, worstMs: 72 });
  notify();
  assert.match(panel.textContent, /超 50 ms 有 2 帧/);
  toggle.onclick();
  assert.equal(panel.hidden, true);
  now = 2000;
  event('click');
  main.dataset.arrival = '杭州';
  stage = { dataset: { phase: 'visible' } };
  now = 2560;
  event('planet:city-frame');
  rows.push({ name: 'city3d:1', startTime: 2110, duration: 450, detail: { visit: 2, kind: 'switch', readyMs: 450 } });
  await Promise.resolve();
  notify();
  toggle.onclick();
  assert.match(panel.textContent, /杭州 · 切城 560 ms/);
  assert.doesNotMatch(panel.textContent, /超 50 ms/);
  event('click');
  for (const hidden of [true, false]) {
    document.hidden = hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  }
  now = 8300;
  main.dataset.arrival = '苏州';
  stage = { dataset: { phase: 'visible' } };
  event('planet:city-frame');
  await Promise.resolve();
  assert.match(panel.textContent, /苏州 · 切城 转入后台，未计时/);
  assert.match(toggle.textContent, /前台 · 返回 1/);
  cleanup();
  assert.ok(disconnected && root.removed);
  const after = panel.textContent;
  event('click');
  assert.equal(panel.textContent, after);

  // A lazy import may finish long after the scene's first frame.
  main.dataset.arrival = '南京';
  rows.pop();
  const cleanupLate = installCityPreviewMeter();
  const late = document.body.children[1].children[1];
  assert.match(late.textContent, /南京 · 首开 700 ms/);
  assert.doesNotMatch(late.textContent, /8300/);
  cleanupLate();

  // The scene event still supplies a timestamp without User Timing details.
  rows.length = 0;
  Reflect.deleteProperty(globalThis, 'PerformanceObserver');
  stage = { dataset: { phase: 'loading' } };
  const cleanupBasic = installCityPreviewMeter();
  stage.dataset.phase = 'visible';
  event('planet:city-frame');
  await Promise.resolve();
  assert.match(document.body.children[2].children[1].textContent, /南京 · 首开 8300 ms/);
  cleanupBasic();
});
