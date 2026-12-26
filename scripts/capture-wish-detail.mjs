import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const output = process.env.CAPTURE_OUTPUT || 'docs/screenshots/wish-redesign';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const reports = [];
try {
  for (const [name, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'no-preference' });
    const page = await context.newPage(), errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (new URL(request.url()).pathname === '/api/app' && request.method() !== 'GET') writes.push(request.method()); });
    await page.goto(`${origin}/explore?idea=demo-06`);
    const dialog = page.getByTestId('wish-detail-dialog');
    await expect(dialog.locator('.wish-full')).toContainText('地图上只显示几百米');
    await page.waitForTimeout(300);
    const box = await dialog.boundingBox();
    expect(Math.abs(box.x + box.width / 2 - viewport.width / 2)).toBeLessThan(2);
    expect(Math.abs(box.y + box.height / 2 - viewport.height / 2)).toBeLessThan(2);
    await page.screenshot({ path: `${output}/${name}.png` });
    await dialog.getByRole('button', { name: '收藏愿望', exact: true }).click();
    await expect(dialog.getByRole('button', { name: '取消收藏', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.getByTestId('wish-detail-dialog').getByRole('button', { name: '取消收藏', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.goto(`${origin}/my?view=saved`);
    const item = page.getByTestId('bookmark-item');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText('地图上只显示几百米');
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${output}/saved-${name}.png` });
    await item.getByRole('button', { name: /^打开收藏/ }).click();
    await expect(page.getByTestId('wish-detail-dialog').locator('.wish-full')).toContainText('地图上只显示几百米');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0);
    await item.getByRole('button', { name: '取消收藏', exact: true }).click();
    await expect(page.getByRole('heading', { name: '还没有收藏的愿望' })).toBeVisible();
    await page.goto(`${origin}/idea/demo-06`);
    await expect(page.locator('.standalone-detail .wish-full')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]); expect(writes).toEqual([]);
    reports.push({ name, origin, viewport, dialog: box, bookmarkRefresh: true, savedCollection: true, removal: true, standalone: true, errors, writes });
    await context.close();
  }
  await writeFile(`${output}/report.json`, JSON.stringify(reports, null, 2));
  console.log(JSON.stringify(reports));
} finally { await browser.close(); }
