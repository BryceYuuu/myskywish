import { expect, test } from '@playwright/test';
import type { CDPSession, ElementHandle, Page } from '@playwright/test';
import { chooseHangzhou, mockPublic, selectChina } from './helpers/globe';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
test.beforeEach(async ({ page }) => {
  // Keep the night-image fixture deterministic without freezing CSS or rAF.
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
});

async function openMap(page: Page, reduced = false) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await mockPublic(page, []);
  // These gesture tests isolate the local camera from optional remote tile availability.
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
  await selectChina(page);
  return errors;
}
async function cityMap(page: Page, reduced = false) {
  const errors = await openMap(page, reduced);
  await chooseHangzhou(page);
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-zoom', '11.50');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
  return errors;
}
async function wheelTowardCity(page: Page, target = 13.5) {
  const map = page.getByTestId('geographic-map');
  const bounds = (await map.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  for (let i = 0; i < 8 && Number(await map.getAttribute('data-zoom')) < target; i++) {
    await page.mouse.wheel(0, -520);
    await page.waitForTimeout(360);
  }
}
async function assertSameCanvas(page: Page, canvas: ElementHandle<HTMLElement | SVGElement>) {
  expect(await canvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
}

test('真实滚轮从城市地图进入夜空，反向滚轮返回同Canvas且惯性不会立即重进', async ({ page }) => {
  const errors = await cityMap(page);
  const map = page.getByTestId('geographic-map'), globe = page.getByTestId('globe');
  const canvas = (await map.locator('.maplibregl-canvas').elementHandle())!;
  // Selection alone stops at the map; only an inward gesture crosses the threshold.
  await page.waitForTimeout(300); await expect(globe).toHaveAttribute('data-journey', 'map');
  await wheelTowardCity(page); await expect(globe).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await page.mouse.wheel(0, 420);
  await expect(globe).toHaveAttribute('data-journey', 'map');
  await expect(map).toHaveAttribute('data-zoom', '11.40');
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await assertSameCanvas(page, canvas);
  // A short remaining inward event during the return cannot bounce back to the sky.
  await page.mouse.wheel(0, -220); await page.waitForTimeout(1600);
  await expect(globe).toHaveAttribute('data-journey', 'map'); await assertSameCanvas(page, canvas);
  expect(errors).toEqual([]);
});

test('按钮放大也可进入，返回地图按钮退至11.4并允许再次靠近', async ({ page }) => {
  const errors = await cityMap(page, true), map = page.getByTestId('geographic-map'), globe = page.getByTestId('globe');
  const canvas = (await map.locator('.maplibregl-canvas').elementHandle())!;
  await page.getByRole('button', { name: '放大地图', exact: true }).click();
  await expect(map).toHaveAttribute('data-zoom', '12.50');
  await expect(globe).toHaveAttribute('data-journey', 'map');
  await page.getByRole('button', { name: '放大地图', exact: true }).click();
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  await page.getByRole('button', { name: '返回地图', exact: true }).click();
  await expect(globe).toHaveAttribute('data-journey', 'map');
  await expect(map).toHaveAttribute('data-zoom', '11.40');
  await page.waitForTimeout(1400);
  const bounds = (await map.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await wheelTowardCity(page);
  await expect(globe).toHaveAttribute('data-journey', 'sky');
  await assertSameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('未选择城市时，真实拖动和连续滚轮可自动识别杭州并进入夜空', async ({ page }) => {
  const errors = await openMap(page, true), map = page.getByTestId('geographic-map');
  const search = page.getByRole('textbox', { name: '搜索地图地点', exact: true });
  await search.fill('浙江'); await page.locator('.map-place-option').filter({ hasText: '浙江' }).first().click();
  await expect(map).toHaveAttribute('data-level', 'region');
  await expect(map).toHaveAttribute('data-city', '');
  const cities = await (await page.request.get('/assets/map/cities/CN.json')).json();
  const city = cities.find((place: { nameEn: string }) => place.nameEn === 'Hangzhou');
  expect(city).toBeTruthy();
  const bounds = (await map.boundingBox())!, zoom = Number(await map.getAttribute('data-zoom'));
  const lng = Number(await map.getAttribute('data-center-lng')), lat = Number(await map.getAttribute('data-center-lat'));
  const mercator = (value: number) => Math.log(Math.tan(Math.PI / 4 + value * Math.PI / 360));
  const scale = 512 * 2 ** zoom;
  const dx = (city.lng - lng) / 360 * scale, dy = (mercator(lat) - mercator(city.lat)) / (2 * Math.PI) * scale;
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - dx, y - dy, { steps: 16 }); await page.mouse.up();
  await page.waitForTimeout(500);
  await page.mouse.move(x, y);
  for (let step = 0; step < 20 && await page.getByTestId('globe').getAttribute('data-journey') !== 'sky'; step++) {
    await page.mouse.wheel(0, -520); await page.waitForTimeout(360);
  }
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  expect(errors).toEqual([]);
});

test('城市图片慢载时反向缩小取消自动进入，迟到图片不切走地图', async ({ page }) => {
  let release!: () => void, requested = false;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/cities/hangzhou.webp', async route => { requested = true; await gate; await route.continue().catch(() => {}); });
  const errors = await cityMap(page, true), map = page.getByTestId('geographic-map');
  const canvas = (await map.locator('.maplibregl-canvas').elementHandle())!;
  try {
    await expect.poll(() => requested).toBe(true);
    await wheelTowardCity(page);
    await expect(page.getByText('正在走近这座城市', { exact: true })).toBeVisible();
    for (let i = 0; i < 4 && Number(await map.getAttribute('data-zoom')) >= 12.1; i++) {
      await page.mouse.wheel(0, 420); await page.waitForTimeout(360);
    }
    await expect(page.getByText('正在走近这座城市', { exact: true })).toHaveCount(0);
    release(); await page.waitForTimeout(1800);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
    await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
    await assertSameCanvas(page, canvas); expect(errors).toEqual([]);
  } finally { release(); }
});

async function pinch(cdp: CDPSession, x: number, y: number, from: number, to: number) {
  const points = (distance: number) => [{ x: x - distance / 2, y, id: 1 }, { x: x + distance / 2, y, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(from) });
  for (let i = 1; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(from + (to - from) * i / 12) });
    await new Promise(resolve => setTimeout(resolve, 30));
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test.describe('手机双指缩放', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('真实触摸放大进夜空、捏合缩小回同一地图', async ({ page }) => {
    const errors = await cityMap(page, true), map = page.getByTestId('geographic-map');
    const canvas = (await map.locator('.maplibregl-canvas').elementHandle())!;
    const cdp = await page.context().newCDPSession(page);
    await pinch(cdp, 195, 440, 55, 300);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
    await page.waitForTimeout(500);
    await pinch(cdp, 195, 440, 290, 35);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
    await expect(map).toHaveAttribute('data-zoom', '11.40');
    await assertSameCanvas(page, canvas); expect(errors).toEqual([]);
    await cdp.detach();
  });
});
