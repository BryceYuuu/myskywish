import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import type { CDPSession, Page } from '@playwright/test';
import sharp from 'sharp';
import { chooseHangzhou, mockPublic, sampleWish, selectChina } from './helpers/globe';

test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference', launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
const screenshots = () => test.info().outputPath('frames');
const wishes = Array.from({ length: 32 }, (_, index) => sampleWish(`continuity-${index}`));

type Frame = {
  time: number; phase: string; zoom: number; lat: number; lng: number; mix: number;
  progress: number; target: number; mapOpacity: number; cityOpacity: number;
  mapScale: number; cityScale: number; sameCanvas: boolean; mapInert: boolean; cityInert: boolean; skyScale: number; cityReady: boolean;
  projection?: { geometry: number; snapshots: number; canvases: number; nativeOpacity: number; captureTime: number };
};

async function open(page: Page, city = false) {
  await mockPublic(page, wishes);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await expect(map).toHaveAttribute('data-local-ready', 'true');
  await expect(map).toHaveAttribute('data-renderer', 'maplibre');
  if (city) {
    await selectChina(page); await chooseHangzhou(page);
    await expect(map).toHaveAttribute('data-zoom', '11.50');
  }
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  return { map, globe: page.getByTestId('globe'), errors };
}

// Observe the public DOM every rendered frame; no map instance or application
// state is exposed or changed for the test. The retained node catches remounts.
async function record(page: Page, observeProjection = false) {
  const handle = await page.evaluateHandle(observeProjection => {
    const canvas = document.querySelector('.maplibregl-canvas');
    const state = { phase: 'initial', frames: [] as Frame[], stopped: false, animation: 0 };
    const tick = (time: number) => {
      if (state.stopped) return;
      const map = document.querySelector<HTMLElement>('[data-testid="geographic-map"]')!;
      const globe = document.querySelector<HTMLElement>('[data-testid="globe"]')!;
      const shell = document.querySelector<HTMLElement>('.geographic-map-shell')!;
      const city = document.querySelector<HTMLElement>('.city-transition-layer');
      const mapStyle = getComputedStyle(shell), cityStyle = city ? getComputedStyle(city) : null;
      const sky = city?.querySelector<HTMLElement>('.city-sky');
      const projection = observeProjection ? {
        geometry: Number(map.dataset.projectionGeometry), snapshots: document.querySelectorAll('canvas.map-projection-snapshot').length,
        canvases: document.querySelectorAll('.maplibregl-canvas').length, nativeOpacity: canvas ? Number(getComputedStyle(canvas).opacity) : 0,
        captureTime: performance.timeOrigin + time,
      } : undefined;
      state.frames.push({
        time, phase: state.phase, zoom: Number(map.dataset.zoom), lat: Number(map.dataset.centerLat), lng: Number(map.dataset.centerLng), mix: Number(map.dataset.projectionMix),
        progress: Number(globe.dataset.cityProgress), target: Number(globe.dataset.cityTarget),
        mapOpacity: Number(mapStyle.opacity), cityOpacity: cityStyle ? Number(cityStyle.opacity) : 0,
        mapScale: new DOMMatrixReadOnly(mapStyle.transform).a, cityScale: sky ? new DOMMatrixReadOnly(getComputedStyle(sky).transform).a : 1,
        sameCanvas: Boolean(canvas?.isConnected && canvas === document.querySelector('.maplibregl-canvas')),
        mapInert: shell.inert, cityInert: city?.inert ?? true, projection,
        skyScale: Number(sky?.dataset.cameraScale ?? 0), cityReady: city?.querySelector<HTMLElement>('[data-testid="city-backdrop"]')?.dataset.ready === 'true',
      });
      state.animation = requestAnimationFrame(tick);
    };
    state.animation = requestAnimationFrame(tick); return state;
  }, observeProjection);
  return {
    mark: (phase: string, event: 'click' | 'wheel' | 'touchmove') => handle.evaluate((state, value) => {
      // Mark the actual delivered input, not the earlier Playwright command.
      document.addEventListener(value.event, () => { state.phase = value.phase; }, { capture: true, once: true });
    }, { phase, event }),
    stop: async () => {
      const frames = await handle.evaluate(state => { state.stopped = true; cancelAnimationFrame(state.animation); return state.frames; });
      await handle.dispose(); return frames;
    },
  };
}

function continuous(frames: Frame[]) {
  expect(frames.length).toBeGreaterThan(10);
  for (const frame of frames) {
    expect(frame.sameCanvas).toBe(true);
    // The opaque map is the bottom layer throughout the dissolve: there can be
    // no intermediate frame exposing a blank cosmic background between scenes.
    expect(frame.mapOpacity).toBeCloseTo(1, 4); expect(frame.mapScale).toBeCloseTo(1, 4);
    expect(frame.cityOpacity).toBeCloseTo(frame.progress, 3);
    expect(frame.cityScale).toBeCloseTo(1 + .035 * frame.progress, 3);
    if (frame.progress > .01 && frame.progress < .99) { expect(frame.mapInert).toBe(false); expect(frame.cityInert).toBe(true); }
  }
  for (let index = 1; index < frames.length; index++) {
    const a = frames[index - 1], b = frames[index];
    // This observer's RAF can run before the application's RAF. A stalled
    // frame is then published in the next sample; include that preceding span.
    const elapsed = b.time - (frames[index - 2]?.time ?? a.time);
    // Rate bounds allow dropped frames, while still rejecting a one-frame reset.
    expect(Math.abs(b.zoom - a.zoom)).toBeLessThanOrEqual(.017 * elapsed + .04);
    expect(Math.abs(b.progress - a.progress)).toBeLessThanOrEqual(.011 * elapsed + .02);
    const zoomDistance = Math.abs(b.zoom - a.zoom) + Math.abs(a.zoom - (frames[index - 2]?.zoom ?? a.zoom));
    // Native globe geometry also flattens proportionally over zoom 11→12.
    expect(Math.abs(b.mix - a.mix)).toBeLessThanOrEqual(.005 * elapsed + .025 + zoomDistance);
  }
}

function monotonic(frames: Frame[], phase: string, key: 'mix' | 'zoom', direction: 1 | -1) {
  const selected = frames.filter(frame => frame.phase === phase);
  expect(new Set(selected.map(frame => frame[key].toFixed(3))).size).toBeGreaterThan(4);
  for (let index = 1; index < selected.length; index++) expect((selected[index][key] - selected[index - 1][key]) * direction).toBeGreaterThanOrEqual(-.025);
}

async function pixels(bytes: Buffer) {
  return sharp(bytes).resize(160, 112, { fit: 'fill' }).removeAlpha().raw().toBuffer();
}
function difference(a: Buffer, b: Buffer) {
  let total = 0; for (let index = 0; index < a.length; index++) total += Math.abs(a[index] - b[index]);
  return total / a.length;
}

async function screencast(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const images: { data: string; time: number }[] = [];
  cdp.on('Page.screencastFrame', event => {
    if (event.metadata.timestamp) images.push({ data: event.data, time: event.metadata.timestamp * 1000 });
    void cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 84, maxWidth: 1440, maxHeight: 1000, everyNthFrame: 1 });
  return async (frames: Frame[]) => {
    await cdp.send('Page.stopScreencast'); await cdp.detach();
    await mkdir(screenshots(), { recursive: true });
    const timeline: { file: string; time: number; mix: number; zoom: number; phase: string; sampleGap: number }[] = [];
    for (let index = 0; index < images.length; index++) {
      const image = images[index];
      const sample = frames.reduce((best, candidate) => Math.abs(candidate.projection!.captureTime - image.time) < Math.abs(best.projection!.captureTime - image.time) ? candidate : best);
      const file = `frame-${String(index).padStart(4, '0')}.jpg`;
      await writeFile(path.join(screenshots(), file), Buffer.from(image.data, 'base64'));
      timeline.push({ file, time: image.time, mix: sample.projection!.geometry, zoom: sample.zoom, phase: sample.phase, sampleGap: Math.abs(sample.projection!.captureTime - image.time) });
    }
    await writeFile(path.join(screenshots(), 'timeline.json'), JSON.stringify(timeline, null, 2));
    const forward = timeline.filter(frame => frame.phase === 'flatten' && frame.sampleGap < 100);
    expect(forward.length).toBeGreaterThan(8);
    const selected = [];
    for (const progress of [.25, .5, .75]) {
      const selectedFrame = forward.reduce((best, candidate) => Math.abs(candidate.mix - (1 - progress)) < Math.abs(best.mix - (1 - progress)) ? candidate : best);
      expect(Math.abs(selectedFrame.mix - (1 - progress))).toBeLessThan(.13);
      const filename = `projection-${progress * 100}.jpg`;
      const image = images[timeline.indexOf(selectedFrame)];
      await writeFile(test.info().outputPath(filename), Buffer.from(image.data, 'base64'));
      await test.info().attach(filename, { path: test.info().outputPath(filename), contentType: 'image/jpeg' });
      selected.push(Buffer.from(image.data, 'base64'));
    }
    return selected;
  };
}

test('正常动效用单Canvas真实展开，连续几何与推近可反向且保留中心', async ({ page }) => {
  const { map, errors } = await open(page);
  const flat = page.getByRole('button', { name: '平面', exact: true }), globeButton = page.getByRole('button', { name: '立体', exact: true });
  await flat.focus();
  const initial = { zoom: Number(await map.getAttribute('data-zoom')), lat: Number(await map.getAttribute('data-center-lat')), lng: Number(await map.getAttribute('data-center-lng')) };
  const before = await pixels(await page.screenshot());
  const stream = await record(page, true), stopCapture = await screencast(page);
  await stream.mark('flatten', 'click'); await flat.click();
  await expect(map).toHaveAttribute('data-projection-mix', '0.00000');
  await expect(map).toHaveAttribute('data-projection-transition', 'idle');
  const flatZoom = Number(await map.getAttribute('data-zoom'));
  expect(flatZoom).toBeGreaterThan(initial.zoom); expect(flatZoom).toBeLessThanOrEqual(5);
  const after = await pixels(await page.screenshot());
  // No screenshot blocks the reverse gesture: reverse from a live middle pose.
  await stream.mark('restore-partial', 'click'); await globeButton.click();
  await page.waitForFunction(() => { const value = Number(document.querySelector<HTMLElement>('[data-testid="geographic-map"]')?.dataset.projectionMix); return value > .25 && value < .55; });
  await stream.mark('reverse-flat', 'click'); await flat.click();
  await expect(map).toHaveAttribute('data-projection-mix', '0.00000');
  await expect(map).toHaveAttribute('data-projection-transition', 'idle');
  await stream.mark('restore-complete', 'click'); await globeButton.click();
  await expect(map).toHaveAttribute('data-projection-mix', '1.00000');
  await expect(map).toHaveAttribute('data-projection-transition', 'idle');
  const frames = await stream.stop(), images = await stopCapture(frames);
  continuous(frames);
  monotonic(frames, 'flatten', 'mix', -1); monotonic(frames, 'restore-partial', 'mix', 1);
  monotonic(frames, 'reverse-flat', 'mix', -1); monotonic(frames, 'restore-complete', 'mix', 1);
  monotonic(frames, 'flatten', 'zoom', 1); monotonic(frames, 'restore-complete', 'zoom', -1);
  const reversingAt = frames.find(frame => frame.phase === 'reverse-flat')!;
  expect(reversingAt.mix).toBeGreaterThan(.05); expect(reversingAt.mix).toBeLessThan(.95);
  for (const frame of frames) {
    const projection = frame.projection!;
    expect(projection.canvases).toBe(1); expect(projection.snapshots).toBe(0); expect(projection.nativeOpacity).toBe(1);
    expect(projection.geometry).toBeCloseTo(frame.mix, 5);
    expect(frame.lat).toBeCloseTo(initial.lat, 4); expect(frame.lng).toBeCloseTo(initial.lng, 4);
    expect(frame.zoom).toBeGreaterThanOrEqual(initial.zoom - .02); expect(frame.zoom).toBeLessThanOrEqual(5);
  }
  expect(new Set(frames.filter(frame => frame.mix > .1 && frame.mix < .9).map(frame => frame.projection!.geometry.toFixed(2))).size).toBeGreaterThan(12);
  for (const image of images) { const picture = await pixels(image); expect(difference(picture, before)).toBeGreaterThan(1); expect(difference(picture, after)).toBeGreaterThan(1); }
  expect(difference(await pixels(images[0]), await pixels(images[2]))).toBeGreaterThan(2);
  expect(Number(await map.getAttribute('data-zoom'))).toBeCloseTo(initial.zoom, 2);
  expect(errors).toEqual([]);
});

test('真实拖动超过北纬82度后平滑收敛纬度，展开与还原没有相机硬跳', async ({ page }) => {
  const { map, errors } = await open(page), canvas = page.locator('.maplibregl-canvas');
  const box = (await canvas.boundingBox())!;
  // Geographic positioning is performed by a real pointer gesture, not by
  // assigning the internal map camera or a test-only global object.
  await page.mouse.move(box.x + box.width * .69, box.y + box.height * .43); await page.mouse.down();
  await page.mouse.move(box.x + box.width * .69, box.y + box.height * .72, { steps: 18 }); await page.mouse.up();
  await expect.poll(async () => Number(await map.getAttribute('data-center-lat'))).toBeGreaterThan(50);
  for (let step = 0; step < 4 && Number(await map.getAttribute('data-center-lat')) <= 82; step++) {
    await page.mouse.move(box.x + box.width * .69, box.y + box.height * .45); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .69, box.y + box.height * .60, { steps: 12 });
    // Hold before release so fling inertia cannot manufacture the polar pose.
    await page.waitForTimeout(100); await page.mouse.up(); await page.waitForTimeout(100);
  }
  await expect.poll(async () => Number(await map.getAttribute('data-center-lat'))).toBeGreaterThan(82);
  await page.getByRole('button', { name: '平面', exact: true }).focus();
  await page.waitForTimeout(350);
  const center = { lat: Number(await map.getAttribute('data-center-lat')), lng: Number(await map.getAttribute('data-center-lng')) };
  const stream = await record(page, true), stopCapture = await screencast(page);
  await stream.mark('flatten', 'click'); await page.getByRole('button', { name: '平面', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection-transition', 'idle'); await expect(map).toHaveAttribute('data-projection-mix', '0.00000');
  expect(Number(await map.getAttribute('data-center-lat'))).toBeCloseTo(80, 2);
  await stream.mark('restore', 'click'); await page.getByRole('button', { name: '立体', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection-transition', 'idle'); await expect(map).toHaveAttribute('data-projection-mix', '1.00000');
  const frames = await stream.stop(); await stopCapture(frames); continuous(frames);
  monotonic(frames, 'flatten', 'mix', -1); monotonic(frames, 'restore', 'mix', 1);
  for (const frame of frames) {
    expect(frame.projection!.snapshots).toBe(0); expect(frame.projection!.nativeOpacity).toBe(1); expect(frame.projection!.canvases).toBe(1);
    expect(frame.projection!.geometry).toBeCloseTo(frame.mix, 5);
    expect(frame.lat).toBeGreaterThanOrEqual(79.99); expect(frame.lat).toBeLessThanOrEqual(center.lat + .01);
    expect(frame.lng).toBeCloseTo(center.lng, 3);
    expect(frame.zoom).toBeLessThanOrEqual(6);
  }
  for (let index = 1; index < frames.length; index++) {
    const a = frames[index - 1], b = frames[index], elapsed = b.time - (frames[index - 2]?.time ?? a.time);
    expect(Math.abs(b.lat - a.lat)).toBeLessThanOrEqual(.02 * elapsed + .02);
    if (a.phase === b.phase) expect((b.lat - a.lat) * (b.phase === 'flatten' ? -1 : 1)).toBeGreaterThanOrEqual(-.005);
  }
  expect(Number(await map.getAttribute('data-center-lat'))).toBeCloseTo(center.lat, 3);
  expect(errors).toEqual([]);
});

test('展开推近途中打开发布弹窗保持当前镜头，关闭后自然完成并可还原', async ({ page }) => {
  const { map, errors } = await open(page);
  const initial = { zoom: await map.getAttribute('data-zoom'), lat: await map.getAttribute('data-center-lat'), lng: await map.getAttribute('data-center-lng') };
  const publish = (await page.getByRole('button', { name: '放飞一个想法', exact: true }).boundingBox())!;
  const stream = await record(page, true);
  await page.getByRole('button', { name: '平面', exact: true }).click();
  await page.mouse.move(publish.x + publish.width / 2, publish.y + publish.height / 2);
  await page.waitForFunction(() => {
    const map = document.querySelector<HTMLElement>('[data-testid="geographic-map"]')!;
    return map.dataset.projectionPhase === 'approach' && Number(map.dataset.zoom) >= 2.5 && Number(map.dataset.zoom) < 2.7;
  });
  await page.mouse.click(publish.x + publish.width / 2, publish.y + publish.height / 2);
  const dialog = page.getByRole('dialog', { name: '放飞一个想法', exact: true });
  await expect(dialog).toBeVisible(); await expect(map).toHaveAttribute('data-paused', 'true');
  await expect(map).toHaveAttribute('data-projection-phase', 'approach');
  const held = { zoom: await map.getAttribute('data-zoom'), mix: await map.getAttribute('data-projection-mix'), lat: await map.getAttribute('data-center-lat'), lng: await map.getAttribute('data-center-lng') };
  expect(Number(held.zoom)).toBeGreaterThan(2.4); expect(Number(held.zoom)).toBeLessThan(3.6);
  await page.waitForTimeout(500);
  expect({ zoom: await map.getAttribute('data-zoom'), mix: await map.getAttribute('data-projection-mix'), lat: await map.getAttribute('data-center-lat'), lng: await map.getAttribute('data-center-lng') }).toEqual(held);
  await dialog.getByRole('button', { name: '关闭窗口', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection-mix', '0.00000'); await expect(map).toHaveAttribute('data-projection-transition', 'idle');
  await page.getByRole('button', { name: '立体', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection-mix', '1.00000'); await expect(map).toHaveAttribute('data-projection-transition', 'idle');
  expect({ zoom: await map.getAttribute('data-zoom'), lat: await map.getAttribute('data-center-lat'), lng: await map.getAttribute('data-center-lng') }).toEqual(initial);
  const frames = await stream.stop(); continuous(frames);
  for (const frame of frames) { expect(frame.projection!.snapshots).toBe(0); expect(frame.projection!.nativeOpacity).toBe(1); expect(frame.projection!.canvases).toBe(1); }
  expect(errors).toEqual([]);
});

test('滚轮持续走近夜空，返回途中反向恢复同一夜空，最终沿当前相机退回地图', async ({ page }) => {
  const { map, globe, errors } = await open(page, true), stream = await record(page);
  await stream.mark('approach', 'wheel'); await page.mouse.wheel(0, -520);
  await expect(map).toHaveAttribute('data-zoom', '12.65');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await expect.poll(async () => Number(await globe.getAttribute('data-city-progress'))).toBeGreaterThan(.25);
  expect(Number(await globe.getAttribute('data-city-progress'))).toBeLessThan(.55);
  await expect(globe).toHaveAttribute('data-journey', 'map');
  await mkdir(screenshots(), { recursive: true });
  await page.screenshot({ path: path.join(screenshots(), 'city-middle-desktop.png'), animations: 'allow' });
  const originalSky = (await page.getByTestId('lantern-sky').elementHandle())!;
  await page.mouse.wheel(0, -520);
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  await expect(globe).toHaveAttribute('data-city-progress', '1.0000');
  await page.screenshot({ path: path.join(screenshots(), 'city-complete-desktop.png'), animations: 'allow' });
  const box = (await map.boundingBox())!;
  await stream.mark('retreat', 'click'); await page.getByRole('button', { name: '返回地图', exact: true }).click();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await stream.mark('reverse', 'wheel');
  await page.waitForFunction(() => {
    const zoom = Number(document.querySelector<HTMLElement>('[data-testid="geographic-map"]')?.dataset.zoom);
    const p = Number(document.querySelector<HTMLElement>('[data-testid="globe"]')?.dataset.cityProgress);
    return zoom < 13.2 && zoom > 12.8 && p < .99 && p > .25;
  });
  await page.mouse.wheel(0, -520);
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  expect(await originalSky.evaluate(node => node.isConnected && node === document.querySelector('[data-testid="lantern-sky"]'))).toBe(true);
  await stream.mark('exit', 'wheel'); await page.mouse.wheel(0, 520);
  await expect(map).toHaveAttribute('data-zoom', '11.40');
  await expect(globe).toHaveAttribute('data-city-progress', '0.0000');
  await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  const frames = await stream.stop(); continuous(frames);
  monotonic(frames, 'approach', 'zoom', 1); monotonic(frames, 'retreat', 'zoom', -1); monotonic(frames, 'reverse', 'zoom', 1); monotonic(frames, 'exit', 'zoom', -1);
  const arrived = frames.find(frame => frame.phase === 'approach' && frame.zoom >= 13.5)!;
  const fullyVisible = frames.find(frame => frame.phase === 'approach' && frame.progress === 1)!;
  expect(arrived.cityReady).toBe(true);
  expect(fullyVisible.time - arrived.time).toBeLessThanOrEqual(120);
  const reversed = frames.find(frame => frame.phase === 'reverse')!;
  expect(reversed.progress).toBeGreaterThan(.25); expect(reversed.progress).toBeLessThan(.99);
  expect(reversed.zoom).toBeGreaterThan(12.1); expect(reversed.zoom).toBeLessThan(13.5);
  expect(frames.filter(frame => frame.progress > .1 && frame.progress < .9).length).toBeGreaterThan(15);
  expect(errors).toEqual([]);
});

test('入夜中段隐藏地图控件不吞滚轮，也不进入Tab焦点顺序', async ({ page }) => {
  const { map, globe, errors } = await open(page, true);
  const discovery = page.locator('.map-discovery'), box = (await discovery.boundingBox())!;
  await page.mouse.wheel(0, -520); await expect(map).toHaveAttribute('data-zoom', '12.65');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await page.mouse.wheel(0, -180); await expect(map).toHaveAttribute('data-zoom', '13.10');
  await expect(globe).toHaveAttribute('data-map-chrome-hidden', 'true');
  expect(await discovery.evaluate(node => { const style = getComputedStyle(node); return (node as HTMLElement).inert && style.visibility === 'hidden' && style.pointerEvents === 'none'; })).toBe(true);
  for (let step = 0; step < 5; step++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.map-discovery,.map-navigation,.map-scale-actions,.map-projection,.map-city-destination')))).toBe(false);
  }
  // Send the real wheel exactly where the now-hidden search control used to be.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, 160);
  await expect(map).toHaveAttribute('data-zoom', '12.70');
  await expect(globe).toHaveAttribute('data-map-chrome-hidden', 'false');
  await expect(discovery).toBeVisible(); expect(await discovery.evaluate(node => (node as HTMLElement).inert)).toBe(false);
  await expect(globe).toHaveAttribute('data-journey', 'map'); expect(errors).toEqual([]);
});

async function touch(cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', distance = 0) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195 - distance / 2, y: 440, id: 1 }, { x: 195 + distance / 2, y: 440, id: 2 }] });
}
async function spread(cdp: CDPSession, from: number, to: number) {
  for (let step = 1; step <= 12; step++) { await touch(cdp, 'touchMove', from + (to - from) * step / 12); await new Promise(resolve => setTimeout(resolve, 25)); }
}

test('夜空滚轮补间中反向立即缩小，同向连续输入仍能累积', async ({ page }) => {
  const { globe, errors } = await open(page, true);
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  const sky = page.getByTestId('lantern-sky');
  const point = await sky.evaluate(node => {
    const box = node.getBoundingClientRect();
    for (const [x, y] of [[.5, .45], [.55, .4], [.47, .55], [.6, .6]]) {
      const candidate = { x: box.x + box.width * x, y: box.y + box.height * y };
      const hit = document.elementFromPoint(candidate.x, candidate.y);
      if (hit?.closest('[data-testid="lantern-sky"]') && !hit.closest('button,.sky-wish,.city-scene-note,.sky-destinations')) return candidate;
    }
    throw new Error('No unobstructed night-sky gesture surface');
  });
  await page.mouse.move(point.x, point.y);
  const stream = await record(page), initial = Number(await sky.getAttribute('data-camera-scale'));
  await stream.mark('sky-in', 'wheel'); await page.mouse.wheel(0, -180);
  await page.waitForTimeout(50);
  await stream.mark('sky-out', 'wheel'); await page.mouse.wheel(0, 70);
  await page.waitForTimeout(320);
  const reversedScale = Number(await sky.getAttribute('data-camera-scale'));
  await stream.mark('sky-accumulate', 'wheel'); await page.mouse.wheel(0, -120);
  await page.waitForTimeout(50); await page.mouse.wheel(0, -120);
  await page.waitForTimeout(320);
  const frames = await stream.stop(), outward = frames.filter(frame => frame.phase === 'sky-out');
  expect(outward.length).toBeGreaterThan(5);
  expect(outward[0].skyScale).toBeGreaterThan(initial);
  // The camera commits via RAF; allow its first pending DOM update, then reject
  // any continuation toward an obsolete inward target after the reverse input.
  const committed = outward.filter(frame => frame.time >= outward[0].time + 40);
  for (let index = 1; index < committed.length; index++) expect(committed[index].skyScale - committed[index - 1].skyScale).toBeLessThanOrEqual(.002);
  expect(reversedScale).toBeLessThan(outward[0].skyScale - .015);
  expect(Number(await sky.getAttribute('data-camera-scale'))).toBeGreaterThan(reversedScale * 1.6);
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  expect(frames.every(frame => frame.sameCanvas)).toBe(true); expect(errors).toEqual([]);
});

test.describe('手机正常动效', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('同一双指手势在半入夜时反向可取消，随后完整进退保留同Canvas且无横溢出', async ({ page }) => {
    const { map, globe, errors } = await open(page, true), stream = await record(page);
    const cdp = await page.context().newCDPSession(page);
    try {
      await stream.mark('partial-in', 'touchmove'); await touch(cdp, 'touchStart', 55); await spread(cdp, 55, 110);
      await expect.poll(async () => Number(await globe.getAttribute('data-city-progress'))).toBeGreaterThan(.12);
      expect(Number(await globe.getAttribute('data-city-progress'))).toBeLessThan(.75);
      await expect(globe).toHaveAttribute('data-journey', 'map');
      await stream.mark('partial-out', 'touchmove'); await spread(cdp, 110, 60); await touch(cdp, 'touchEnd');
      await expect(globe).toHaveAttribute('data-city-progress', '0.0000');
      await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
      await stream.mark('full-in', 'touchmove'); await touch(cdp, 'touchStart', 55); await spread(cdp, 55, 300); await touch(cdp, 'touchEnd');
      await expect(globe).toHaveAttribute('data-journey', 'sky');
      await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
      await stream.mark('full-out', 'touchmove'); await touch(cdp, 'touchStart', 290); await spread(cdp, 290, 35); await touch(cdp, 'touchEnd');
      await expect(map).toHaveAttribute('data-zoom', '11.40');
      await expect(globe).toHaveAttribute('data-city-progress', '0.0000');
      await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
      const frames = await stream.stop(); continuous(frames);
      monotonic(frames, 'partial-in', 'zoom', 1); monotonic(frames, 'partial-out', 'zoom', -1); monotonic(frames, 'full-in', 'zoom', 1); monotonic(frames, 'full-out', 'zoom', -1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    } finally { await touch(cdp, 'touchEnd').catch(() => {}); await cdp.detach(); }
  });
});
