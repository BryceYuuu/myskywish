import { expect, test, type Page } from '@playwright/test';
import { CITY_LIFE_SCENES } from '../src/components/globe/city-life';
import { mockPublic, sampleWish } from './helpers/globe';

// The API fixture serves public GETs only. These visual checks cannot create
// wishes, identities, journey records or other changes in a real database.
const cities = [
  { id: 'cn-beijing', scene: 'beijing', name: '北京' },
  { id: 'nl-amsterdam', scene: 'amsterdam', name: '阿姆斯特丹' },
  { id: 'fr-paris', scene: 'paris', name: '巴黎' },
  { id: 'sg-singapore', scene: 'singapore', name: '新加坡' },
  { id: 'eg-cairo', scene: 'cairo', name: '开罗' },
  { id: 'cn-harbin', scene: 'harbin', name: '哈尔滨' },
  { id: 'pt-lisbon', scene: 'lisbon', name: '里斯本' },
] as const;

async function openCity(page: Page, id: string, withWish = false) {
  await page.clock.setFixedTime(new Date('2026-10-16T04:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockPublic(page, withWish ? [sampleWish('world-motion-wish', id)] : []);
  await page.goto(`/?city=${id}`);
  const canvas = page.getByTestId('city-backdrop');
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
  await page.mouse.move(12, 12);
  return canvas;
}

async function pixels(page: Page) {
  return page.getByTestId('city-backdrop').evaluate((canvas: HTMLCanvasElement) => {
    const sample = document.createElement('canvas'); sample.width = 96; sample.height = 64;
    const context = sample.getContext('2d')!;
    context.drawImage(canvas, 0, 0, sample.width, sample.height);
    return Array.from(context.getImageData(0, 0, sample.width, sample.height).data);
  });
}

const difference = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
const camera = (page: Page) => page.getByTestId('lantern-sky').evaluate(node => ['x', 'y', 'scale'].map(key => node.getAttribute(`data-camera-${key}`)));

async function observeFrames(page: Page) {
  // Observation only: this headless run is useful for spotting long gaps, but
  // does not certify a universal FPS on other devices or displays.
  return page.getByTestId('city-backdrop').evaluate(async (canvas: HTMLCanvasElement) => {
    const stamps: number[] = []; let lastFrame = canvas.dataset.frame;
    const started = performance.now();
    await new Promise<void>(resolve => {
      const sample = (now: number) => {
        if (canvas.dataset.frame !== lastFrame) { stamps.push(now); lastFrame = canvas.dataset.frame; }
        if (now - started < 1500) requestAnimationFrame(sample); else resolve();
      };
      requestAnimationFrame(sample);
    });
    const gaps = stamps.slice(1).map((stamp, i) => stamp - stamps[i]).sort((a, b) => a - b);
    return { renderedFrames: stamps.length, elapsedMs: performance.now() - started,
      medianGapMs: gaps[Math.floor(gaps.length * .5)] ?? null, p95GapMs: gaps[Math.floor(gaps.length * .95)] ?? null,
      targetRate: canvas.dataset.depthFps };
  });
}

async function assertFrozen(page: Page) {
  const canvas = page.getByTestId('city-backdrop');
  await expect(canvas).toHaveAttribute('data-cloud-state', 'paused');
  // Allow the one deliberate render caused by changing the accessibility state.
  await page.waitForTimeout(120);
  const before = await pixels(page), time = await canvas.getAttribute('data-cloud-time');
  await page.waitForTimeout(360);
  expect(await pixels(page)).toEqual(before);
  await expect(canvas).toHaveAttribute('data-cloud-time', time!);
}

for (const city of cities) test(`${city.name}专属细节随场景运行，日夜不换镜头，暂停精确冻结`, async ({ page }, testInfo) => {
  const errors: string[] = [], artworks = new Set<string>();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/\/assets\/cities\/[^/]+(?:-day)?\.webp$/.test(request.url())) artworks.add(new URL(request.url()).pathname);
  });
  const canvas = await openCity(page, city.id);
  const scene = CITY_LIFE_SCENES[city.scene];
  expect(scene, `${city.name} must have authored local motion rather than the generic cloud-only fallback`).toBeTruthy();
  await expect(canvas).toHaveAttribute('data-city-life', scene.id);
  await expect(canvas).toHaveAttribute('data-cloud-state', 'running');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-floating-profile', city.scene);

  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-daylight-rendered', '1.0000');
  const pose = await camera(page), originalCanvas = await canvas.elementHandle();
  const before = await pixels(page), time = Number(await canvas.getAttribute('data-cloud-time'));
  await expect.poll(async () => Number(await canvas.getAttribute('data-cloud-time')), { timeout: 10000 }).toBeGreaterThan(time + .7);
  const pixelChange = difference(before, await pixels(page));
  expect(pixelChange, 'the composed scene must actually change, not only its diagnostic clock').toBeGreaterThan(.01);
  const timing = city.scene === 'beijing' ? await observeFrames(page) : undefined;
  if (timing) expect(timing.renderedFrames).toBeGreaterThan(2);

  await page.getByRole('button', { name: '夜晚', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-daylight-rendered', '0.0000');
  expect(await canvas.evaluate((node, previous) => node === previous, originalCanvas)).toBe(true);
  expect(await camera(page)).toEqual(pose);
  await expect(canvas).toHaveAttribute('data-city-life', scene.id);
  // The shared plane may fall back on unsupported GPUs, but never gains the
  // old deformation grid that bent towers and domes while looking around.
  const model = await canvas.getAttribute('data-depth-model');
  expect(['rigid-plane', 'flat']).toContain(model);
  if (model === 'rigid-plane') {
    await expect(canvas).toHaveAttribute('data-depth-vertex-count', '4');
    await expect(canvas).toHaveAttribute('data-depth-index-count', '6');
  }
  await page.getByRole('button', { name: '减少动态', exact: true }).click();
  await assertFrozen(page);
  const pausedTime = Number(await canvas.getAttribute('data-cloud-time'));
  await page.getByRole('button', { name: '开启动效', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-cloud-state', 'running');
  await expect.poll(async () => Number(await canvas.getAttribute('data-cloud-time'))).toBeGreaterThan(pausedTime + .1);
  expect(artworks.size, 'entering one city must not download all worldwide city plates').toBeLessThanOrEqual(4);
  expect(errors).toEqual([]);
  await testInfo.attach('scene-motion-observation', { contentType: 'application/json', body: Buffer.from(JSON.stringify({ city: city.id, motif: scene.id, pixelChange, model, artworks: [...artworks], timing })) });
});

test('新城市读愿望时冻结场景，关闭后沿同一时钟恢复', async ({ page }) => {
  const canvas = await openCity(page, 'sg-singapore', true);
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-daylight-rendered', '1.0000');
  const lantern = page.locator('.sky-lantern[data-idea-id="world-motion-wish"]');
  await expect(lantern).toBeVisible(); await lantern.focus();
  await page.getByRole('button', { name: '走近这个愿望', exact: true }).click();
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  await assertFrozen(page);
  const pausedTime = Number(await canvas.getAttribute('data-cloud-time'));
  await page.keyboard.press('Escape'); await page.mouse.move(12, 12);
  await expect(canvas).toHaveAttribute('data-cloud-state', 'running');
  await expect.poll(async () => Number(await canvas.getAttribute('data-cloud-time'))).toBeGreaterThan(pausedTime + .15);
  expect(Number(await canvas.getAttribute('data-cloud-time')) - pausedTime).toBeLessThan(1.5);
});

test('手机新城市与系统减少动态兼容，没有横向溢出', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const canvas = await openCity(page, 'fr-paris');
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect(canvas).toHaveAttribute('data-daylight-rendered', '1.0000');
  const before = Number(await canvas.getAttribute('data-cloud-time'));
  await expect.poll(async () => Number(await canvas.getAttribute('data-cloud-time'))).toBeGreaterThan(before + .15);
  const timing = await observeFrames(page); expect(timing.renderedFrames).toBeGreaterThan(2);
  await testInfo.attach('mobile-motion-observation', { contentType: 'application/json', body: Buffer.from(JSON.stringify(timing)) });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await assertFrozen(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const backdrop = await canvas.boundingBox(); expect(backdrop!.width).toBeGreaterThanOrEqual(374);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(canvas).toHaveAttribute('data-cloud-state', 'running');
});
