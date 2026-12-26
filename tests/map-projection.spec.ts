import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import sharp from 'sharp';
import { chooseHangzhou, mockPublic, sampleWish, selectChina } from './helpers/globe';

test.use({ viewport: { width: 1440, height: 960 }, launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
const wishes = Array.from({ length: 32 }, (_, i) => sampleWish(`projection-${i}`));
const camera = async (map: Locator) => ({ zoom: await map.getAttribute('data-zoom'), lat: await map.getAttribute('data-center-lat'), lng: await map.getAttribute('data-center-lng') });
async function open(page: Page, path = '/', reduced = true) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await mockPublic(page, wishes);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(path);
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-local-ready', 'true');
  if (path.includes('webgl=off')) await expect(map).toHaveAttribute('data-renderer', 'svg');
  else await expect(map).toHaveAttribute('data-earth-ready', 'true');
  return { map, errors };
}
async function clickActualLight(page: Page) {
  const canvas = page.locator('.maplibregl-canvas');
  const map = page.getByTestId('geographic-map');
  if (page.viewportSize()!.width < 768 && await map.getAttribute('data-projection') === 'mercator') {
    // Mobile's reading veil intentionally dims the marker. Independently project
    // the fixture's coordinates, verify a local warm light, then click the real map.
    const box = (await canvas.boundingBox())!, position = await camera(map);
    const level = Number(position.zoom), place = wishes[0].location!, scale = 512 * 2 ** level;
    const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    const padding = Math.max(0, Math.min(1, (3.2 - level) / (3.2 - 1.28)));
    const x = box.width / 2 + (place.lng - Number(position.lng)) / 360 * scale;
    const y = box.height / 2 + 85 * padding + (mercator(Number(position.lat)) - mercator(place.lat)) / (2 * Math.PI) * scale;
    await expect.poll(async () => {
      const bytes = await canvas.screenshot(), metadata = await sharp(bytes).metadata();
      const pixels = await sharp(bytes).extract({ left: Math.round(x * metadata.width! / box.width) - 8, top: Math.round(y * metadata.height! / box.height) - 8, width: 17, height: 17 }).removeAlpha().raw().toBuffer();
      let warm = 0;
      for (let i = 0; i < pixels.length; i += 3) if (pixels[i] > 150 && pixels[i] > pixels[i + 2] * 1.3 && pixels[i + 1] > pixels[i + 2] * 1.15) warm++;
      return warm;
    }, { message: 'The projected wish has a visible warm core beneath the mobile reading veil' }).toBeGreaterThan(12);
    await page.mouse.click(box.x + x, box.y + y);
    return;
  }
  await expect.poll(async () => {
    const { data, info } = await sharp(await canvas.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const seen = new Set<number>(), lights: { x: number; y: number; pixels: number }[] = [];
    const gold = (i: number) => data[i * 3] >= 239 && data[i * 3 + 1] >= 207 && data[i * 3 + 1] <= 242 && data[i * 3 + 2] >= 145 && data[i * 3 + 2] <= 200;
    for (let i = 0; i < info.width * info.height; i++) {
      if (seen.has(i) || !gold(i)) continue;
      const queue = [i]; seen.add(i); let x = 0, y = 0;
      for (let n = 0; n < queue.length; n++) {
        const p = queue[n]; x += p % info.width; y += Math.floor(p / info.width);
        for (const next of [p - 1, p + 1, p - info.width, p + info.width]) if (next >= 0 && next < info.width * info.height && !seen.has(next) && gold(next)) { seen.add(next); queue.push(next); }
      }
      if (queue.length >= 6 && queue.length <= 220) lights.push({ x: x / queue.length, y: y / queue.length, pixels: queue.length });
    }
    // The element screenshot also captures page UI drawn over the canvas (the warm
    // hero slogan); only count lights the canvas itself is showing at that point.
    const box = (await canvas.boundingBox())!;
    const onCanvas = await page.evaluate(points => points.map(([x, y]) => {
      // The hero lets the pointer pass through, so also exclude anything drawn inside its area.
      const insideHero = [...document.querySelectorAll('.hero-copy')].some(element => { const r = element.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
      return !insideHero && (document.elementFromPoint(x, y)?.classList.contains('maplibregl-canvas') ?? false);
    }),
      lights.map(light => [box.x + light.x * box.width / info.width, box.y + light.y * box.height / info.height]));
    const point = lights.filter((_, index) => onCanvas[index]).sort((a, b) => b.pixels - a.pixels)[0];
    if (!point) return false;
    await page.mouse.click(box.x + point.x * box.width / info.width, box.y + point.y * box.height / info.height);
    return true;
  }).toBe(true);
}
async function colorful(element: Locator) {
  const stats = await sharp(await element.screenshot()).stats();
  expect(Math.max(...stats.channels.slice(0, 3).map(channel => channel.stdev))).toBeGreaterThan(20);
  expect(stats.channels[1].max - stats.channels[1].min).toBeGreaterThan(120);
}

test('默认立体，平面切换保留同Canvas与相机，两种视图真实示例灯均可点击', async ({ page }, info) => {
  const { map, errors } = await open(page);
  const canvas = (await page.locator('.maplibregl-canvas').elementHandle())!;
  await expect(map).toHaveAttribute('data-projection', 'globe');
  await expect(page.getByRole('button', { name: '立体', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await clickActualLight(page);
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(map).toHaveAttribute('data-zoom', '11.50');
  await page.getByRole('button', { name: '回到地球', exact: true }).click();
  await expect(map).toHaveAttribute('data-overview', 'true');
  const before = await camera(map);
  await page.getByRole('button', { name: '平面', exact: true }).click();
  await expect(map).toHaveAttribute('data-projection', 'mercator');
  expect(await camera(map)).toEqual(before);
  expect(await canvas.evaluate(node => node === document.querySelector('.maplibregl-canvas') && node.isConnected)).toBe(true);
  await page.waitForTimeout(350); await colorful(page.locator('.maplibregl-canvas'));
  await page.screenshot({ path: info.outputPath('flat-earth-desktop.png') });
  await clickActualLight(page);
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
  expect(errors).toEqual([]);
});

test('地区视图切换不重置相机，平面进入夜空与返回仍保留模式', async ({ page }) => {
  const { map, errors } = await open(page);
  await selectChina(page); await chooseHangzhou(page);
  const before = await camera(map), canvas = (await page.locator('.maplibregl-canvas').elementHandle())!;
  await page.getByRole('button', { name: '平面', exact: true }).click();
  expect(await camera(map)).toEqual(before);
  await page.getByRole('button', { name: '立体', exact: true }).click();
  expect(await camera(map)).toEqual(before);
  await page.getByRole('button', { name: '平面', exact: true }).click();
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await page.getByRole('button', { name: '返回地图', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
  await expect(map).toHaveAttribute('data-projection', 'mercator');
  // Returning now travels back through the city dissolve to its map landing
  // scale; the geographic center and selected projection remain unchanged.
  expect(await camera(map)).toEqual({ ...before, zoom: '11.40' });
  expect(await canvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  expect(errors).toEqual([]);
});

test('无WebGL显示NASA彩色地表与真实示例灯，明确平面能力并可键盘进入城市', async ({ page }, info) => {
  const { map, errors } = await open(page, '/?webgl=off');
  await expect(map).toHaveAttribute('data-projection', 'mercator');
  await expect(page.getByRole('button', { name: '立体', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '平面', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('当前设备使用平面地图', { exact: true })).toBeVisible();
  await expect(page.getByTestId('static-earth-tile').first()).toBeVisible();
  await page.waitForTimeout(400); await colorful(page.locator('.map-static'));
  await page.screenshot({ path: info.outputPath('fallback-nasa-desktop.png') });
  const country = page.getByTestId('static-wish-light').filter({ has: page.locator('text') }).first();
  await expect(country).toHaveAttribute('data-count', '32');
  await country.focus(); await page.keyboard.press('Enter');
  await expect(map).toHaveAttribute('data-country', 'CN');
  const city = page.locator('[data-testid="static-wish-light"][data-place-id="cn-hangzhou"]');
  await city.focus(); await page.keyboard.press('Enter');
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.locator('.sky-lantern')).not.toHaveCount(0);
  expect(errors).toEqual([]);
});

test('暂慢的本地地表恢复后重新使用真实立体Canvas，不永久卡在降级视图', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/earth-tiles/**', async route => { await gate; await route.continue().catch(() => {}); });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await mockPublic(page, wishes);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  await page.goto('/'); const map = page.getByTestId('geographic-map');
  try {
    await expect(map).toHaveAttribute('data-renderer', 'svg', { timeout: 8000 });
    release();
    await expect(map).toHaveAttribute('data-renderer', 'maplibre');
    await expect(map).toHaveAttribute('data-projection', 'globe');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-renderer', 'webgl');
    await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
    await expect(page.getByRole('button', { name: '立体', exact: true })).toBeEnabled();
  } finally { release(); }
});

test('降级期间点灯选杭州并平移，迟到纹理恢复保持城市和实际Canvas中心', async ({ page }, info) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/earth-tiles/**', async route => { await gate; await route.continue().catch(() => {}); });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await mockPublic(page, wishes);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/'); const map = page.getByTestId('geographic-map');
  const canvas = page.locator('.maplibregl-canvas'), original = (await canvas.elementHandle())!;
  try {
    await expect(map).toHaveAttribute('data-renderer', 'svg', { timeout: 8000 });
    await page.locator('[data-testid="static-wish-light"][data-place-id="country-CN"]').click();
    await page.locator('[data-testid="static-wish-light"][data-place-id="cn-hangzhou"]').click();
    await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
    await expect(map).toHaveAttribute('data-zoom', '11.50');
    const beforePan = Number(await map.getAttribute('data-center-lng')), bounds = (await page.locator('.map-static').boundingBox())!;
    await page.mouse.move(bounds.x + 1000, bounds.y + 600); await page.mouse.down();
    await page.mouse.move(bounds.x + 920, bounds.y + 600, { steps: 12 }); await page.mouse.up();
    await expect.poll(async () => Number(await map.getAttribute('data-center-lng')) - beforePan).toBeGreaterThan(.08);
    const selected = await camera(map);
    release();
    await expect(map).toHaveAttribute('data-renderer', 'maplibre');
    await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
    expect(await camera(map)).toEqual(selected);
    expect(await original.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
    // Verify the real rendered city marker against an independent Mercator
    // projection. React's data attributes alone cannot prove camera alignment.
    const surface = (await canvas.boundingBox())!, location = wishes[0].location!;
    const scale = 512 * 2 ** Number(selected.zoom);
    const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    const expectedX = surface.width / 2 + (location.lng - Number(selected.lng)) / 360 * scale;
    const expectedY = surface.height / 2 + (mercator(Number(selected.lat)) - mercator(location.lat)) / (2 * Math.PI) * scale;
    expect(expectedX).toBeGreaterThan(20); expect(expectedX).toBeLessThan(surface.width - 20);
    await expect.poll(async () => {
      const left = Math.round(expectedX) - 12, top = Math.round(expectedY) - 12;
      const { data } = await sharp(await canvas.screenshot()).extract({ left, top, width: 25, height: 25 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let count = 0, x = 0, y = 0;
      for (let i = 0; i < 625; i++) if (Math.abs(data[i * 3] - 232) <= 4 && Math.abs(data[i * 3 + 1] - 206) <= 4 && Math.abs(data[i * 3 + 2] - 152) <= 4) { count++; x += i % 25; y += Math.floor(i / 25); }
      return count >= 18 && count <= 120 ? Math.hypot(left + x / count - expectedX, top + y / count - expectedY) : Infinity;
    }).toBeLessThan(4);
    await page.screenshot({ path: info.outputPath('recovered-hangzhou-pan.png') });
    await page.waitForTimeout(400); expect(await camera(map)).toEqual(selected);
    await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
    expect(errors).toEqual([]);
  } finally { release(); }
});

test.describe('手机两种地图', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('右上44px切换可触摸，平面有纹理灯点且减少动态静止', async ({ page }, info) => {
    const { map, errors } = await open(page);
    const control = page.getByRole('button', { name: '平面', exact: true });
    const bounds = (await control.boundingBox())!; expect(bounds.height).toBeGreaterThanOrEqual(44); expect(bounds.width).toBeGreaterThanOrEqual(44);
    await control.tap(); await expect(map).toHaveAttribute('data-projection', 'mercator');
    await expect(map).toHaveAttribute('data-paused', 'true');
    expect(await page.locator('.map-color-mist').evaluate(node => { const style = getComputedStyle(node, '::before'); return style.animationPlayState === 'paused' || style.animationName === 'none'; })).toBe(true);
    await page.waitForTimeout(300); await colorful(page.locator('.maplibregl-canvas'));
    await page.screenshot({ path: info.outputPath('flat-earth-mobile.png') });
    const original = (await page.locator('.maplibregl-canvas').elementHandle())!, beforeZoom = Number(await map.getAttribute('data-zoom'));
    await clickActualLight(page); await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
    expect(Number(await map.getAttribute('data-zoom'))).toBeGreaterThan(beforeZoom);
    await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
    expect(await original.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
    const close = page.getByRole('button', { name: '回到地球', exact: true });
    const projectionBounds = (await control.boundingBox())!, closeBounds = (await close.boundingBox())!;
    expect(projectionBounds.y).toBeGreaterThanOrEqual(closeBounds.y + closeBounds.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
  test('手机无WebGL的示例灯能点，彩色地表不溢出', async ({ page }, info) => {
    const { map, errors } = await open(page, '/?webgl=off');
    const country = page.locator('[data-testid="static-wish-light"][data-place-id="country-CN"]');
    await country.tap(); await expect(map).toHaveAttribute('data-country', 'CN');
    const city = page.locator('[data-testid="static-wish-light"][data-place-id="cn-hangzhou"]');
    await city.tap(); await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath('fallback-city-mobile.png') }); expect(errors).toEqual([]);
  });
});
