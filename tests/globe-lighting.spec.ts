import { expect, test, type Locator, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { mockPublic, sampleWish } from './helpers/globe';

test.use({ viewport: { width: 1440, height: 1000 }, launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
const wishes = [sampleWish('lighting-fixture')];
const camera = (map: Locator) => map.evaluate(element => ({
  lng: Number(element.getAttribute('data-center-lng')),
  lat: Number(element.getAttribute('data-center-lat')),
  zoom: Number(element.getAttribute('data-zoom')),
}));
async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'no-preference') {
  await page.emulateMedia({ reducedMotion });
  await mockPublic(page, wishes);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await expect(map).toHaveAttribute('data-local-ready', 'true');
  await expect(map).toHaveAttribute('data-projection', 'globe');
  return { map, errors };
}
async function stableCamera(map: Locator, duration = 900) {
  // Let the four-Hz diagnostic camera catch the final interaction frame first.
  await map.page().waitForTimeout(300);
  const before = await camera(map);
  await map.page().waitForTimeout(duration);
  expect(await camera(map)).toEqual(before);
  return before;
}
async function spinning(map: Locator) {
  await expect(map).toHaveAttribute('data-rotation', 'spinning', { timeout: 14000 });
  const before = await camera(map);
  await expect.poll(async () => Math.abs((await camera(map)).lng - before.lng)).toBeGreaterThan(.08);
}

test('空闲地球真实缓慢转动，纬度和缩放不漂移，固定方向光照保留', async ({ page }) => {
  const { map, errors } = await open(page);
  const canvas = (await page.locator('.maplibregl-canvas').elementHandle())!;
  const before = await camera(map);
  await spinning(map);
  const after = await camera(map);
  expect(after.lat).toBe(before.lat);
  expect(after.zoom).toBe(before.zoom);
  await expect(map).toHaveAttribute('data-sunlight', 'active');
  await expect(map).toHaveAttribute('data-sun-direction', '-0.82,0.42,0.32');
  const atmosphere = page.locator('.ambient-atmosphere');
  await expect(atmosphere).toHaveAttribute('data-context', 'world');
  await expect(atmosphere).toHaveAttribute('data-motion', 'running');
  const pixels = async () => createHash('sha256').update(await atmosphere.locator('canvas').evaluate((element: HTMLCanvasElement) => element.toDataURL())).digest('hex');
  const beforePixels = await pixels();
  await expect.poll(pixels, { message: 'Home nebula really moves while MapLibre updates rotation classes' }).not.toBe(beforePixels);
  await page.screenshot({ path: 'docs/screenshots/earth-lighting/idle-desktop.png' });
  expect(await canvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  expect(errors).toEqual([]);
});

test('实际光照在固定屏幕左上亮右下暗，旋转地表不会带走光源', async ({ page }, info) => {
  // A uniform technical raster isolates the actual shader from ocean/land texture.
  // It only replaces this context's network fixture, never an on-disk NASA asset.
  const raster = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#b4b4b4' } }).webp().toBuffer();
  await page.route('**/assets/earth-tiles/**', route => route.fulfill({ contentType: 'image/webp', body: raster }));
  const { map, errors } = await open(page, 'reduce');
  await expect(map).toHaveAttribute('data-sunlight', 'active');
  const canvas = page.locator('.maplibregl-canvas');
  const sample = async () => {
    const bytes = await page.screenshot({ clip: (await canvas.boundingBox())! });
    const { width, height } = await sharp(bytes).metadata();
    // Desktop camera padding places the sphere's centre at 69% of the viewport.
    const average = async (x: number, y: number) => {
      // Materialize the crop: sharp.stats() alone inspects the original input.
      const pixels = await sharp(bytes).extract({ left: Math.round(width! * x) - 10, top: Math.round(height! * y) - 10, width: 21, height: 21 }).removeAlpha().raw().toBuffer();
      return pixels.reduce((sum, channel) => sum + channel, 0) / pixels.length;
    };
    return { day: await average(.55, .40), night: await average(.83, .60), westLimb: await average(.475, .50) };
  };
  await page.screenshot({ path: info.outputPath('uniform-raster-before.png') });
  await expect(map).toHaveAttribute('data-zoom', '2.25');
  // The former 2.1 globe stopped east of this strip. Real lit raster here proves
  // that the larger sphere was drawn, instead of merely changing camera flags.
  await expect.poll(async () => (await sample()).westLimb).toBeGreaterThan(80);
  const mapBounds = (await canvas.boundingBox())!;
  // The heading's block spans its column; its fit-content lines bound the visible words.
  for (const line of await page.locator('.hero-slogan-line').all()) {
    const words = (await line.boundingBox())!;
    expect(words.x + words.width + 24).toBeLessThan(mapBounds.x + mapBounds.width * .475);
  }
  await expect.poll(async () => { const light = await sample(); return light.day - light.night; }).toBeGreaterThan(70);
  const before = await sample(), position = await camera(map), bounds = (await canvas.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * .68, bounds.y + bounds.height * .48);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * .79, bounds.y + bounds.height * .48, { steps: 16 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await camera(map)).lng - position.lng)).toBeGreaterThan(10);
  await stableCamera(map);
  const after = await sample();
  expect(after.day - after.night).toBeGreaterThan(70);
  expect(Math.abs(after.day - before.day)).toBeLessThan(12);
  expect(Math.abs(after.night - before.night)).toBeLessThan(12);
  await canvas.screenshot({ path: info.outputPath('uniform-raster-fixed-light.png') });
  expect(errors).toEqual([]);
});

test('按住和拖动期间自转不抢相机，松开等待后恢复空闲转动', async ({ page }) => {
  const { map, errors } = await open(page);
  await spinning(map);
  const box = (await page.locator('.maplibregl-canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * .68, box.y + box.height * .52);
  await page.mouse.down();
  try {
    await expect(map).toHaveAttribute('data-rotation', 'paused');
    await stableCamera(map);
    const beforeDrag = await camera(map);
    await page.mouse.move(box.x + box.width * .73, box.y + box.height * .52, { steps: 12 });
    await expect.poll(async () => Math.abs((await camera(map)).lng - beforeDrag.lng)).toBeGreaterThan(.1);
    await stableCamera(map);
  } finally { await page.mouse.up(); }
  await page.waitForTimeout(500);
  await expect(map).not.toHaveAttribute('data-rotation', 'spinning');
  await spinning(map);
  await expect(map).toHaveAttribute('data-sun-direction', '-0.82,0.42,0.32');
  expect(errors).toEqual([]);
});

test('阅读弹窗及后台暂停相机，关闭与回到前台后可以恢复', async ({ page }) => {
  const { map, errors } = await open(page);
  await spinning(map);
  await page.getByRole('button', { name: '放飞一个想法', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(map).toHaveAttribute('data-paused', 'true');
  await expect(map).toHaveAttribute('data-rotation', 'paused');
  await stableCamera(map);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await spinning(map);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  try {
    await expect(map).toHaveAttribute('data-rotation', 'paused');
    await stableCamera(map);
  } finally {
    await page.evaluate(() => {
      Reflect.deleteProperty(document, 'hidden');
      Reflect.deleteProperty(document, 'visibilityState');
      document.dispatchEvent(new Event('visibilitychange'));
    });
  }
  await spinning(map);
  expect(errors).toEqual([]);
});

test('系统及手动减少动态停止转动但保留静态日夜光照', async ({ page }) => {
  const { map, errors } = await open(page, 'reduce');
  await expect(map).toHaveAttribute('data-rotation', 'paused');
  await expect(map).toHaveAttribute('data-sunlight', 'active');
  await stableCamera(map);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await spinning(map);
  await page.getByRole('button', { name: '减少动态', exact: true }).click();
  await expect(map).toHaveAttribute('data-rotation', 'paused');
  await stableCamera(map);
  await expect(map).toHaveAttribute('data-sunlight', 'active');
  expect(errors).toEqual([]);
});

test('二维视图不自转，恢复立体后的真实滚轮仍连续使用同一相机', async ({ page }) => {
  const { map, errors } = await open(page);
  const homeZoom = (await camera(map)).zoom;
  await spinning(map);
  const canvas = page.locator('.maplibregl-canvas'), original = (await canvas.elementHandle())!;
  await page.getByRole('button', { name: '平面', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection', 'mercator');
  await expect(map).toHaveAttribute('data-rotation', 'paused');
  await expect(map).toHaveAttribute('data-sunlight', 'off');
  // Exceed the interaction cooldown so a paused flag cannot mask a delayed 2D spin.
  await stableCamera(map, 8500);
  await page.getByRole('button', { name: '立体', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection', 'globe');
  // The requested mode changes before the continuous return camera settles.
  // Start this wheel test at home; interruption during the morph is covered separately.
  await expect.poll(async () => (await camera(map)).zoom).toBeCloseTo(homeZoom, 2);
  const bounds = (await canvas.boundingBox())!;
  let previous = (await camera(map)).zoom;
  for (let i = 0; i < 9 && previous < 4.1; i++) {
    await page.mouse.move(bounds.x + bounds.width * .67, bounds.y + bounds.height * .5);
    await page.mouse.wheel(0, -240);
    await expect.poll(async () => (await camera(map)).zoom).toBeGreaterThan(previous + .02);
    await page.waitForTimeout(230);
    const current = (await camera(map)).zoom;
    expect(current - previous).toBeLessThan(1.7);
    previous = current;
    expect(await original.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  }
  expect(previous).toBeGreaterThan(4);
  await expect(map).toHaveAttribute('data-rotation', 'paused');
  await expect(map).toHaveAttribute('data-sunlight', 'off');
  await stableCamera(map);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
  const after = (await canvas.boundingBox())!;
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[key] - bounds[key])).toBeLessThan(2);
  await page.screenshot({ path: 'docs/screenshots/earth-lighting/continuous-map-desktop.png' });
  expect(errors).toEqual([]);
});

test.describe('手机地球光照', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('空闲自转与静态明暗可见，触摸按住停转且页面不横向溢出', async ({ page }) => {
    const { map, errors } = await open(page);
    await spinning(map);
    await expect(map).toHaveAttribute('data-sunlight', 'active');
    await page.screenshot({ path: 'docs/screenshots/earth-lighting/idle-mobile.png' });
    const box = (await page.locator('.maplibregl-canvas').boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width * .52, y: box.y + box.height * .62, id: 1 }] });
    try {
      await expect(map).toHaveAttribute('data-rotation', 'paused');
      await stableCamera(map);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      await cdp.detach();
    }
    expect(errors).toEqual([]);
  });
});
