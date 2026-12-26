import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { chooseChina, chooseHangzhou, enterHangzhou, mockPublic, sampleWish } from './helpers/globe';
import type { PublicSceneOverride } from '../src/lib/operations-types';

const entry: PublicSceneOverride = { id: 'hangzhou', daySrc: '/api/operations/assets/test-day', nightSrc: '/api/operations/assets/test-night', theme: 'warm', motionIntensity: 0, revision: 8 };
async function publicFixture(page: Page, count = 1) {
  await page.clock.setFixedTime(new Date('2026-01-15T04:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockPublic(page, Array.from({ length: count }, (_, i) => sampleWish(`operations-scene-${i}`)));
  await page.route('**/api/operations/assets/test-*', async route => {
    const day = route.request().url().endsWith('test-day');
    await route.fulfill({ contentType: 'image/webp', body: await readFile(`public/assets/cities/london${day ? '-day' : ''}.webp`) });
  });
}

test('published images and theme are prepared before entry; zero motion still exposes all wishes', async ({ page }) => {
  await publicFixture(page, 45);
  await page.route('**/api/operations?*', route => route.fulfill({ json: { mode: 'demo', scenes: [entry], asOf: new Date().toISOString(), nextChangeAt: null } }));
  await enterHangzhou(page);
  const sky = page.getByTestId('lantern-sky'), backdrop = page.getByTestId('city-backdrop');
  await expect(sky).toHaveAttribute('data-configuration-revision', '8');
  await expect(sky).toHaveAttribute('data-scene-theme', 'warm');
  await expect(sky).toHaveAttribute('data-motion-intensity', '0');
  await expect(sky).toHaveAttribute('data-flow-state', 'paused');
  await expect(page.locator('.city-backdrop')).toHaveAttribute('data-custom-artwork', 'true');
  await expect(backdrop).toHaveAttribute('data-cloud-mode', 'detached-clouds');
  await expect(backdrop).toHaveAttribute('data-daylight-rendered', '1.0000');
  await expect(page.getByTestId('city-theme-overlay')).toHaveCSS('background-color', 'rgba(255, 188, 121, 0.09)');
  const node = await backdrop.elementHandle();
  const firstBatch = await page.locator('.sky-lantern').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-idea-id')));
  const firstFrame = await backdrop.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.mouse.move(5, 5); await page.waitForTimeout(450);
  expect(await backdrop.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).toEqual(firstFrame);
  await page.getByTestId('lantern-flow-next').click();
  expect(await page.locator('.sky-lantern').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-idea-id')))).not.toEqual(firstBatch);
  await page.getByRole('button', { name: '夜晚', exact: true }).click();
  await expect(backdrop).toHaveAttribute('data-daylight-rendered', '0.0000');
  expect(await backdrop.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toEqual(firstFrame);
  expect(await backdrop.evaluate((canvas, prior) => canvas === prior, node)).toBe(true);
});

test('new publication takes effect on the next visit and never resets the open scene', async ({ page }) => {
  await publicFixture(page);
  let current = { ...entry, daySrc: null, nightSrc: null, motionIntensity: .5 };
  await page.route('**/api/operations?*', route => route.fulfill({ json: { mode: 'demo', scenes: [current], asOf: new Date().toISOString(), nextChangeAt: null } }));
  await enterHangzhou(page);
  const sky = page.getByTestId('lantern-sky');
  await expect(sky).toHaveAttribute('data-configuration-revision', '8');
  current = { ...current, revision: 9, theme: 'cool', motionIntensity: .3 };
  await page.waitForTimeout(250);
  await expect(sky).toHaveAttribute('data-scene-theme', 'warm');
  await page.getByRole('button', { name: '返回地图', exact: true }).click();
  await expect(sky).toHaveCount(0);
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(sky).toHaveAttribute('data-configuration-revision', '9');
  await expect(sky).toHaveAttribute('data-scene-theme', 'cool');
});

test('unavailable operations service falls back to the ordinary scene, without publishing drafts', async ({ page }) => {
  await publicFixture(page);
  await page.route('**/api/operations?*', route => route.fulfill({ status: 503, json: { error: 'unavailable' } }));
  await enterHangzhou(page);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-configuration-revision', '0');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-motion-intensity', '1');
  await expect(page.locator('.city-backdrop')).toHaveAttribute('data-custom-artwork', 'false');
});

test('abandoned configuration request cannot pull the user back out of the map', async ({ page }) => {
  await publicFixture(page);
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/operations?*', async route => { await wait; await route.fulfill({ json: { mode: 'demo', scenes: [entry], asOf: new Date().toISOString(), nextChangeAt: null } }); });
  await chooseChina(page); await chooseHangzhou(page);
  const loading = page.waitForRequest(request => request.url().includes('/api/operations?'));
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await loading;
  const search = page.getByRole('textbox', { name: '搜索地图地点', exact: true });
  await search.fill('北京');
  await page.locator('.map-place-option[data-place-id="cn-beijing"]').click();
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-city', 'cn-beijing');
  release();
  await page.waitForTimeout(500);
  await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
});
