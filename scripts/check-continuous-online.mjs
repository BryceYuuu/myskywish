import { chromium, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const origin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const reports = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 960 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'no-preference' });
    const errors = [], consoleErrors = [], requests = [], workers = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('worker', worker => workers.push(worker.url()));
    page.on('response', response => { if (/openfreemap|elevation-tiles|worker/.test(response.url())) requests.push({ url: response.url(), status: response.status() }); });
    await page.route('**/api/app*', route => { if (route.request().method() !== 'GET') throw new Error('Read-only preview'); return route.continue(); });
    await page.goto(origin);
    const map = page.getByTestId('geographic-map');
    await expect(map).toHaveAttribute('data-earth-ready', 'true');
    const canvas = await page.locator('.maplibregl-canvas').elementHandle();
    await page.getByRole('button', { name: '按地区寻找', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索国家或地区', exact: true }).fill('中国');
    await page.getByRole('button', { name: '探索中国', exact: true }).click();
    const search = page.getByRole('textbox', { name: '搜索地图地点', exact: true });
    await search.fill('浙江');
    await page.locator('.map-place-option').filter({ hasText: '浙江' }).first().click();
    await page.waitForTimeout(1000);
    await search.fill('杭州');
    await page.locator('.map-place-option[data-place-id="cn-hangzhou"]').click();
    await page.waitForTimeout(1200);
    const samples = [];
    for (let i = 0; i < 8; i++) {
      samples.push({ second: i, details: await map.getAttribute('data-details'), zoom: await map.getAttribute('data-zoom') });
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: `docs/screenshots/continuous-city-map-${name}.png` });
    const before = await map.getAttribute('data-zoom');
    await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
    await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
    await expect(page.getByTestId('city-transition')).toHaveAttribute('data-phase', 'visible');
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `docs/screenshots/continuous-city-${name}.png` });
    if (name === 'desktop') await page.locator('.sky-lantern').first().hover();
    else await page.locator('.sky-lantern').first().click();
    await expect(page.getByTestId('sky-wish')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/screenshots/continuous-city-glass-${name}.png` });
    await page.getByRole('button', { name: '返回地图', exact: true }).click();
    await expect(page.getByTestId('city-transition')).toHaveCount(0);
    expect(await map.getAttribute('data-zoom')).toBe(before);
    expect(await canvas.evaluate(element => element === document.querySelector('.maplibregl-canvas'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    const report = { name, origin, samples, sameCanvas: true, errors, consoleErrors, workers, requests };
    reports.push(report);
    console.log(JSON.stringify({ ...report, requests: requests.length, failures: requests.filter(item => item.status >= 400) }));
    await page.close();
  }
  await writeFile(`docs/screenshots/continuous-online${new URL(origin).port === '3003' ? '-production' : ''}-report.json`, JSON.stringify(reports, null, 2));
} finally { await browser.close(); }
