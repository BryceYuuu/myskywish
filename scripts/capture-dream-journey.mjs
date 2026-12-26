import { chromium, expect } from '@playwright/test';
import { mkdir, rm, writeFile } from 'node:fs/promises';

const origin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const output = process.env.CAPTURE_OUTPUT || 'docs/screenshots';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const reports = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 960 }], ['mobile', { width: 390, height: 844 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'no-preference', recordVideo: name === 'desktop' && !process.env.NO_VIDEO ? { dir: `${output}/dream-recording-temp`, size: { width: 960, height: 640 } } : undefined });
    const page = await context.newPage(), errors = [], consoleErrors = [], cityRequests = [], workers = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('worker', worker => workers.push(worker.url()));
    page.on('request', request => { if (request.url().includes('/assets/cities/')) cityRequests.push({ url: request.url(), state: 'requested' }); });
    page.on('response', response => { if (response.url().includes('/assets/cities/')) cityRequests.push({ url: response.url(), status: response.status() }); });
    page.on('requestfailed', request => { if (request.url().includes('/assets/cities/')) cityRequests.push({ url: request.url(), error: request.failure()?.errorText }); });
    page.on('request', request => { if (new URL(request.url()).pathname === '/api/app' && request.method() !== 'GET') errors.push('Unexpected write during read-only preview'); });
    await page.goto(origin);
    const map = page.getByTestId('geographic-map'), globe = page.getByTestId('globe');
    await expect(map).toHaveAttribute('data-earth-ready', 'true');
    await page.mouse.move(viewport.width * .75, viewport.height * .33, { steps: 15 });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${output}/dream-world-${name}.png` });
    const canvas = await page.locator('.maplibregl-canvas').elementHandle();
    await page.getByRole('button', { name: '按地区寻找', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索国家或地区', exact: true }).fill('中国');
    await page.getByRole('button', { name: '探索中国', exact: true }).click();
    const search = page.getByRole('textbox', { name: '搜索地图地点', exact: true });
    await search.fill('浙江');
    await page.locator('.map-place-option').filter({ hasText: '浙江' }).first().click();
    await page.waitForTimeout(1100);
    await search.fill('杭州');
    await page.locator('.map-place-option[data-place-id="cn-hangzhou"]').click();
    await page.waitForTimeout(1600);
    const bounds = await map.boundingBox();
    await page.mouse.move(bounds.x + bounds.width * .50, bounds.y + bounds.height * .50);
    for (let i = 0; i < 8 && await globe.getAttribute('data-journey') !== 'sky'; i++) {
      await page.mouse.wheel(0, -180); await page.waitForTimeout(420);
    }
    if (await globe.getAttribute('data-journey') !== 'sky') console.log(JSON.stringify({ name, zoom: await map.getAttribute('data-zoom'), cityRequests, errors, status: await page.locator('.earth-city-status').allTextContents() }));
    await expect(globe).toHaveAttribute('data-journey', 'sky');
    await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
    await page.mouse.move(2, 2); await page.waitForTimeout(2100);
    await page.screenshot({ path: `${output}/dream-lanterns-${name}.png` });
    const sky = page.getByTestId('lantern-sky');
    const total = await sky.getAttribute('data-total');
    const rendered = await sky.getAttribute('data-rendered');
    if (name === 'desktop') await page.locator('.sky-lantern').first().hover();
    else await page.locator('.sky-lantern').first().click();
    await expect(page.getByTestId('sky-wish')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${output}/dream-wish-${name}.png` });
    if (name === 'mobile') await page.getByRole('button', { name: '收起愿望预览', exact: true }).click();
    await page.mouse.move(bounds.x + bounds.width * .15, bounds.y + bounds.height * .7);
    for (let i = 0; i < 5 && await globe.getAttribute('data-journey') === 'sky'; i++) {
      await page.mouse.wheel(0, 180); await page.waitForTimeout(380);
    }
    await expect(globe).toHaveAttribute('data-journey', 'map');
    await expect(page.getByTestId('city-transition')).toHaveCount(0);
    await page.waitForTimeout(250);
    expect(await canvas.evaluate(node => node === document.querySelector('.maplibregl-canvas'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]);
    const result = { name, origin, total, rendered, returnZoom: await map.getAttribute('data-zoom'), sameCanvas: true, errors, consoleErrors, workers, cityRequests };
    reports.push(result); console.log(JSON.stringify(result));
    const video = page.video(); await context.close();
    if (video) await video.saveAs(`${output}/dream-wheel-journey.webm`);
  }
  await writeFile(`${output}/dream-journey-report.json`, JSON.stringify(reports, null, 2));
} finally { await browser.close(); await rm(`${output}/dream-recording-temp`, { recursive: true, force: true }); }
