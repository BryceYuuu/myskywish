import { chromium, expect } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';

const origin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const output = 'docs/screenshots';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 960 }], ['mobile', { width: 390, height: 844 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'no-preference', recordVideo: name === 'desktop' ? { dir: `${output}/panorama-recording-temp`, size: viewport } : undefined });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/app*', route => {
      if (route.request().method() !== 'GET') throw new Error('City preview capture must stay read-only');
      return route.continue();
    });
    await page.goto(origin);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-renderer', 'webgl');
    await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
    const originalCanvas = await page.locator('.maplibregl-canvas').elementHandle();
    await page.getByRole('button', { name: '按地区寻找', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索国家或地区', exact: true }).fill('中国');
    await page.locator('.world-place-menu').getByRole('button', { name: '探索中国', exact: true }).click();
    await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-renderer', 'maplibre', { timeout: 20000 });
    await page.getByRole('textbox', { name: '搜索地图地点', exact: true }).fill('浙江');
    await page.locator('.map-place-option').filter({ hasText: '浙江' }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('textbox', { name: '搜索地图地点', exact: true }).fill('杭州');
    await page.locator('.map-place-option[data-place-id="cn-hangzhou"]').click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
    await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
    expect(await originalCanvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
    await page.mouse.move(3, 3);
    await page.waitForTimeout(name === 'desktop' ? 8000 : 1200);
    await page.screenshot({ path: `${output}/panorama-final-${name}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]);
    console.log(JSON.stringify({ name, scenery: await page.locator('.city-backdrop').getAttribute('data-scenery'), frames: await page.getByTestId('city-backdrop').getAttribute('data-frame'), errors }));
    if (name === 'desktop') {
      const sky = await page.getByTestId('lantern-sky').boundingBox();
      await page.mouse.move(sky.x + sky.width * .6, sky.y + sky.height * .65);
      await page.mouse.down();
      await page.mouse.move(sky.x + sky.width * .4, sky.y + sky.height * .62, { steps: 24 });
      await page.mouse.up();
      await page.waitForTimeout(700);
      await page.getByRole('button', { name: '恢复全景视角', exact: true }).click();
      await page.locator('.sky-lantern').first().hover();
    } else await page.locator('.sky-lantern').first().click();
    await expect(page.getByTestId('sky-wish')).toBeVisible();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${output}/panorama-final-glass-${name}.png`, fullPage: true });
    const video = page.video();
    await context.close();
    if (video) await video.saveAs(`${output}/panorama-journey.webm`);
  }
} finally {
  await browser.close();
  await rm(`${output}/panorama-recording-temp`, { recursive: true, force: true });
}
