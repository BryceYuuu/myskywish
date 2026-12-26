import { expect, test, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';
import { mockPublic, sampleWish } from './helpers/globe';
import { SEED_IDEAS } from '../src/lib/seed';
import type { Idea } from '../src/lib/types';

test.use({ viewport: { width: 1300, height: 1100 }, reducedMotion: 'reduce', launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
const wishes = Array.from({ length: 32 }, (_, i) => sampleWish(`wrapped-${i}`));
const camera = (map: Locator) => map.evaluate(element => ({
  lng: Number(element.getAttribute('data-center-lng')),
  lat: Number(element.getAttribute('data-center-lat')),
  zoom: Number(element.getAttribute('data-zoom')),
}));
async function open(page: Page, ideas: Idea[] = wishes) {
  await mockPublic(page, ideas);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await expect(map).toHaveAttribute('data-local-ready', 'true');
  return { map, errors };
}
async function flat(page: Page, map: Locator, zoomOut = false) {
  await page.getByRole('button', { name: '平面', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection', 'mercator');
  if (zoomOut) {
    const initial = (await camera(map)).zoom;
    await page.getByRole('button', { name: '缩小地图', exact: true }).click();
    await expect.poll(async () => (await camera(map)).zoom).toBeCloseTo(initial - 1, 2);
  }
}
async function sameCanvas(page: Page, original: NonNullable<Awaited<ReturnType<Locator['elementHandle']>>>) {
  expect(await original.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
}

test('高视口平面缩至世界宽度小于视口时，两侧仍有真实栅格填充', async ({ page }) => {
  // Saturated technical pixels distinguish actual repeated raster tiles from
  // the dark basemap and decorative atmosphere, even beneath the reading veil.
  const raster = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#20ff00' } }).webp().toBuffer();
  await page.route('**/assets/earth-tiles/**', route => route.fulfill({ contentType: 'image/webp', body: raster }));
  const { map, errors } = await open(page, SEED_IDEAS);
  await flat(page, map, true);
  const canvas = page.locator('.maplibregl-canvas'), original = (await canvas.elementHandle())!;
  const box = (await canvas.boundingBox())!;
  expect(512 * 2 ** (await camera(map)).zoom).toBeLessThan(box.width);
  await expect.poll(async () => {
    const { data, info } = await sharp(await canvas.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const y = Math.round(info.height * .70);
    let blank = 0;
    for (let x = 4; x < info.width - 4; x += 12) {
      const i = (y * info.width + x) * 3;
      const rasterPresent = data[i + 1] > data[i] + 8 && data[i + 1] > data[i + 2] + 4;
      const fullBrightness = x <= info.width * .62 || data[i + 1] > 180;
      if (!rasterPresent || !fullBrightness) blank++;
    }
    return blank;
  }, { message: 'Every sampled longitude, including both outer edges, contains the raster fixture' }).toBe(0);
  await sameCanvas(page, original);
  // Final visual evidence uses the real local NASA texture and all 80 demo fixtures.
  await page.unroute('**/assets/earth-tiles/**');
  await page.reload();
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await flat(page, map, true);
  await expect(page.locator('.scene-count')).toContainText('80 盏示例的灯');
  // earth-ready covers the initial globe; projection changes request other tiles.
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'docs/screenshots/flat-wrap.png' });
  expect(errors).toEqual([]);
});

test('跨日期线真正点击杭州的世界副本，同Canvas就近放大并能进入夜空', async ({ page }) => {
  const { map, errors } = await open(page);
  await flat(page, map, true);
  const canvas = page.locator('.maplibregl-canvas'), original = (await canvas.elementHandle())!;
  const box = (await canvas.boundingBox())!;
  const start = await camera(map), dragDistance = (start.lng + 165) / 360 * 512 * 2 ** start.zoom;
  await page.mouse.move(box.x + 100, box.y + box.height * .72);
  await page.mouse.down();
  await page.mouse.move(box.x + 100 + dragDistance, box.y + box.height * .72, { steps: 24 });
  // A held final position avoids fling velocity obscuring the intended world copy.
  await page.waitForTimeout(220);
  await page.mouse.up();
  await page.waitForTimeout(350);
  const before = await camera(map), place = wishes[0].location!, scale = 512 * 2 ** before.zoom;
  const copyLng = place.lng + 360 * Math.round((before.lng - place.lng) / 360);
  expect(copyLng).not.toBe(place.lng);
  // One zoom step below the initial world view retains the full 38% left pad.
  const originX = box.width * .69;
  const canonicalX = originX + (place.lng - before.lng) / 360 * scale;
  const x = originX + (copyLng - before.lng) / 360 * scale;
  const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  const y = box.height / 2 + (mercator(before.lat) - mercator(place.lat)) / (2 * Math.PI) * scale;
  expect(canonicalX < 0 || canonicalX > box.width).toBe(true);
  expect(x).toBeGreaterThan(box.width * .45);
  expect(x).toBeLessThan(box.width - 20);
  await expect.poll(async () => {
    const bytes = await canvas.screenshot(), metadata = await sharp(bytes).metadata();
    const pixels = await sharp(bytes).extract({ left: Math.round(x * metadata.width! / box.width) - 9, top: Math.round(y * metadata.height! / box.height) - 9, width: 19, height: 19 }).removeAlpha().raw().toBuffer();
    let warm = 0;
    for (let i = 0; i < pixels.length; i += 3) if (pixels[i] > 140 && pixels[i] > pixels[i + 2] * 1.3 && pixels[i + 1] > pixels[i + 2] * 1.15) warm++;
    return warm;
  }).toBeGreaterThan(15);
  await page.mouse.click(box.x + x, box.y + y);
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(map).toHaveAttribute('data-zoom', '11.50');
  const finalLng = (await camera(map)).lng;
  expect(Math.abs(((finalLng - copyLng + 540) % 360) - 180)).toBeLessThan(.1);
  await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
  await sameCanvas(page, original);
  await page.getByRole('button', { name: '放大地图', exact: true }).click();
  await expect(map).toHaveAttribute('data-zoom', '12.50');
  await page.getByRole('button', { name: '放大地图', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await sameCanvas(page, original);
  expect(errors).toEqual([]);
});

test.describe('手机平面与立体', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('平面跨经线触摸拖动后切回立体，保留相机和固定日夜光照', async ({ page }) => {
    const { map, errors } = await open(page, SEED_IDEAS);
    const canvas = page.locator('.maplibregl-canvas'), original = (await canvas.elementHandle())!;
    const initial = await camera(map);
    await page.getByRole('button', { name: '平面', exact: true }).tap();
    await expect(map).toHaveAttribute('data-projection', 'mercator');
    expect(await camera(map)).toEqual(initial);
    await expect(map).toHaveAttribute('data-sunlight', 'off');
    const box = (await canvas.boundingBox())!, y = box.y + box.height * .67;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 340, y, id: 1 }] });
    for (let i = 1; i <= 15; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 340 - 300 * i / 15, y, id: 1 }] });
    await page.waitForTimeout(220);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
    await expect.poll(async () => Math.abs((await camera(map)).lng - initial.lng)).toBeGreaterThan(50);
    await page.waitForTimeout(350);
    const moved = await camera(map);
    await page.getByRole('button', { name: '立体', exact: true }).tap();
    await expect(map).toHaveAttribute('data-projection', 'globe');
    expect(await camera(map)).toEqual(moved);
    await expect(map).toHaveAttribute('data-sunlight', 'active');
    await expect(map).toHaveAttribute('data-sun-direction', '-0.82,0.42,0.32');
    await expect(map).toHaveAttribute('data-rotation', 'paused');
    await sameCanvas(page, original);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
});
