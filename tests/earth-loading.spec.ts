import { expect, test } from '@playwright/test';
import { mockPublic } from './helpers/globe';

test.use({ viewport: { width: 1280, height: 900 }, launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockPublic(page, []);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
});

test('世界底图先显示，细节失败时自动重试，边界下载不阻塞搜索', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const attempts = new Map<string, number>();
  await page.route('**/assets/map/countries.geojson', async route => { await gate; await route.continue().catch(() => {}); });
  await page.route(/\/earth-tiles\/[123]\//, async route => {
    const path = route.request().url();
    attempts.set(path, (attempts.get(path) ?? 0) + 1);
    await gate;
    if (attempts.get(path) === 1) await route.fulfill({ status: 503, body: '' }).catch(() => {});
    else await route.continue().catch(() => {});
  });
  try {
    await page.goto('/?webgl=off', { waitUntil: 'domcontentloaded' });
    const base = page.locator('.map-static-tile[data-level="0"]').first();
    await expect(base).toHaveAttribute('href', '/assets/earth-tiles/0/0/0.webp');
    await expect(base).toHaveAttribute('opacity', '1');
    const detail = page.locator('.map-static-tile:not([data-level="0"])').first();
    await expect(detail).toHaveAttribute('opacity', '0');
    await page.getByRole('button', { name: '按地区寻找', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索国家或地区', exact: true }).fill('中国');
    await expect(page.getByRole('button', { name: '探索中国', exact: true })).toBeVisible();
    release();
    await expect(detail).toHaveAttribute('opacity', '1');
    expect([...attempts.values()]).toContain(2);
  } finally { release(); }
});

test('首帧迟到时优先响应滚轮，手指未放开时不切换相机', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/earth-tiles\/[123]\//, async route => { await gate; await route.continue().catch(() => {}); });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const map = page.getByTestId('geographic-map');
    await expect(map).toHaveAttribute('data-local-ready', 'true');
    const initial = Number(await map.getAttribute('data-zoom'));
    const box = (await map.boundingBox())!;
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * .66);
    await page.mouse.wheel(0, -120);
    await expect(map).toHaveAttribute('data-renderer', 'svg', { timeout: 2500 });
    await expect.poll(async () => Number(await map.getAttribute('data-zoom'))).toBeGreaterThan(initial);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .73, box.y + box.height * .66, { steps: 8 });
    const longitude = await map.getAttribute('data-center-lng');
    release();
    await page.waitForTimeout(1200);
    await expect(map).toHaveAttribute('data-renderer', 'svg');
    await page.mouse.up();
    await expect(map).toHaveAttribute('data-earth-ready', 'true');
    await expect(map).toHaveAttribute('data-projection', 'mercator');
    await expect(map).toHaveAttribute('data-center-lng', longitude!);
  } finally { release(); }
});

test('未操作时在首帧超时后自动提供地图，恢复后回到立体视图', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/earth-tiles\/[123]\//, async route => { await gate; await route.continue().catch(() => {}); });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const map = page.getByTestId('geographic-map');
    await expect(map).toHaveAttribute('data-local-ready', 'true');
    await expect(map).toHaveAttribute('data-renderer', 'svg', { timeout: 3000 });
    await expect(page.locator('.map-static-tile[data-level="0"]').first()).toHaveAttribute('opacity', '1');
    release();
    await expect(map).toHaveAttribute('data-earth-ready', 'true');
    await expect(map).toHaveAttribute('data-projection', 'globe');
  } finally { release(); }
});

test('省流量模式只请求小云图，地球瓦片瞬时失败后按原地址重试', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const clouds: string[] = [];
  let failed = '', attempts = 0;
  page.on('request', request => {
    if (request.url().includes('/assets/earth-clouds-')) clouds.push(new URL(request.url()).pathname);
  });
  await page.route(/\/earth-tiles\/[123]\//, async route => {
    const url = route.request().url();
    if (!failed) {
      failed = url;
      attempts++;
      await route.fulfill({ status: 503, body: '' });
    } else {
      if (url === failed) attempts++;
      await route.continue();
    }
  });
  await page.goto('/');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
  expect(attempts).toBe(2);
  expect(clouds).toEqual(['/assets/earth-clouds-1k.webp']);
});
