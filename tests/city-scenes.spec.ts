import { expect, test } from '@playwright/test';

import { enterHangzhou as enterCity, mockPublic } from './helpers/globe';
import { SEED_IDEAS } from '../src/lib/seed';

async function enterHangzhou(page: import('@playwright/test').Page) {
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await mockPublic(page,[SEED_IDEAS[0]]);
  await enterCity(page);
  await page.locator('.sky-lantern').first().focus();
  await expect(page.getByTestId('sky-wish')).toBeVisible();
}

test('城市只按需加载；动态水面运行，阅读详情和减少动态时完全暂停', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const cities = new Set<string>();
  page.on('request', request => { if (/\/assets\/cities\/.+\.webp/.test(request.url())) cities.add(new URL(request.url()).pathname); });
  await enterHangzhou(page);
  const canvas = page.getByTestId('city-backdrop');
  await expect(page.locator('.city-backdrop')).toHaveAttribute('data-scenery', 'hangzhou');
  expect([...cities]).toEqual(['/assets/cities/hangzhou.webp']);
  const first = Number(await canvas.getAttribute('data-frame'));
  await expect.poll(async () => Number(await canvas.getAttribute('data-frame'))).toBeGreaterThan(first + 3);
  await page.getByRole('button', { name: '走近这个愿望' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-still', 'true');
  await page.waitForTimeout(200);
  const frozen = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  await page.waitForTimeout(250);
  expect(await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())).toBe(frozen);
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveAttribute('data-still', 'false');
  await expect.poll(async () => Number(await canvas.getAttribute('data-frame'))).toBeGreaterThan(4);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(canvas).toHaveAttribute('data-still', 'true');
  await page.waitForTimeout(200);
  const reduced = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  await page.waitForTimeout(250);
  expect(await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())).toBe(reduced);
  expect(await page.locator('.lantern-drift').first().evaluate(node => getComputedStyle(node).animationName)).toBe('none');
});

test('城市内语言切换保留愿望和背景，装饰与可交互内容明确区分', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterHangzhou(page);
  const body = await page.getByTestId('sky-wish').locator('p').innerText();
  const id = await page.locator('.sky-lantern[aria-pressed=true]').getAttribute('data-idea-id');
  await page.getByRole('combobox', { name: '语言', exact: true }).selectOption('en');
  await expect(page.locator('.sky-caption')).toContainText('Hangzhou');
  await page.locator(`.sky-lantern[data-idea-id="${id}"]`).focus();
  await expect(page.getByTestId('sky-wish').locator('p')).toHaveText(body);
  await expect(page.locator('.sky-lantern[aria-pressed=true]')).toHaveAttribute('data-idea-id', id!);
  await expect(page.locator('.city-backdrop')).toHaveAttribute('data-scenery', 'hangzhou');
  await expect(page.locator('.sky-lantern')).toHaveCount(1);
  await expect(page.locator('.city-backdrop')).toHaveAttribute('aria-hidden', 'true');
  await page.locator('.city-scene-note summary').click();
  await expect(page.locator('.city-scene-note p')).toContainText('Lanterns and counts represent the currently public wishes.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
