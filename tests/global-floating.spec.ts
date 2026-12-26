import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { mockPublic, sampleWish } from './helpers/globe';
import type { Idea } from '../src/lib/types';
import type { PublicSceneOverride } from '../src/lib/operations-types';

const shots = 'docs/screenshots/global-floating';
async function fixture(page: Page, wishes: Idea[] = []) {
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await mockPublic(page, wishes);
  await page.route('**/api/operations?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({ json: { mode: 'demo', scenes: [], asOf: '2026-01-15T16:00:00Z', nextChangeAt: null } });
  });
}
async function enter(page: Page, id: string, scene: string) {
  await page.goto(`/?city=${encodeURIComponent(id)}&webgl=off`);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id', scene);
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-presentation', 'floating-city');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-depth-profile', scene);
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-cloud-texture', 'artwork');
}
const camera = (page: Page) => page.getByTestId('lantern-sky').evaluate(node => ({ x: Number(node.getAttribute('data-camera-x')), y: Number(node.getAttribute('data-camera-y')), scale: Number(node.getAttribute('data-camera-scale')), max: Number(node.getAttribute('data-camera-max-scale')) }));
async function screenshot(page: Page, name: string) { await mkdir(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${name}.png` }); }

test('东京巴黎纽约各用自己的浮城与地标，真实愿望不跨城市，昼夜共享镜头', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await fixture(page, [sampleWish('tokyo-one', 'jp-tokyo'), sampleWish('paris-one', 'fr-paris'), sampleWish('new-york-one', 'us-new-york'), sampleWish('beijing-other', 'cn-beijing')]);
  for (const [id, scene, own, landmark] of [['jp-tokyo', 'tokyo', 'tokyo-one', '浅草寺'], ['fr-paris', 'paris', 'paris-one', '埃菲尔铁塔'], ['us-new-york', 'new-york', 'new-york-one', '自由女神像']]) {
    await enter(page, id, scene);
    const sky = page.getByTestId('lantern-sky'), backdrop = page.getByTestId('city-backdrop'), select = page.getByTestId('scene-landmarks');
    await expect(sky).toHaveAttribute('data-total', '1');
    await expect(page.locator('.sky-lantern')).toHaveCount(1);
    await expect(page.locator('.sky-lantern')).toHaveAttribute('data-idea-id', own);
    await expect(select.locator('option')).toContainText(['全景', landmark]);
    await expect(select.locator('option[value="temple"]')).toHaveCount(0);
    await page.getByRole('button', { name: '夜晚', exact: true }).click();
    await expect(backdrop).toHaveAttribute('data-daylight-rendered', '0.0000');
    const original = await camera(page), node = await backdrop.elementHandle();
    await screenshot(page, `${scene}-night-desktop`);
    await select.selectOption({ label: landmark });
    await expect.poll(async () => (await camera(page)).scale).toBeGreaterThan(original.scale * 1.4);
    await page.waitForTimeout(660);
    const detail = await camera(page); expect(detail.scale).toBeLessThanOrEqual(detail.max + .00002);
    await expect(sky).toHaveAttribute('data-detail-view', 'true');
    await page.getByRole('button', { name: '白天', exact: true }).click();
    await expect(backdrop).toHaveAttribute('data-daylight-rendered', '1.0000');
    expect(await camera(page)).toEqual(detail);
    expect(await backdrop.evaluate((element, previous) => element === previous, node)).toBe(true);
    await screenshot(page, `${scene}-detail-day-desktop`);
    await select.selectOption('overview'); await page.waitForTimeout(660); expect(await camera(page)).toEqual(original);
  }
});

test('已有目录而无专属素材的城市使用中性浮城，零愿望不制造灯或借用地标', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await fixture(page, [sampleWish('beijing-only', 'cn-beijing')]);
  for (const [id, scene, name] of [['es-madrid', 'urban-historic', '马德里'], ['ca-vancouver', 'urban-modern', '温哥华']]) {
    await enter(page, id, scene);
    await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total', '0'); await expect(page.locator('.sky-lantern')).toHaveCount(0);
    await expect(page.locator('.sky-caption > span')).toHaveText(name);
    await expect(page.getByText('这里还没有愿望，先看看这片风景')).toBeVisible();
    await expect(page.getByTestId('scene-landmarks')).not.toContainText('天坛');
    await page.locator('.city-scene-note summary').click(); await expect(page.locator('.city-scene-note')).toContainText('并非该地点专属地标');
    await screenshot(page, `${scene}-empty`);
  }
});

test('全球城市目录中的非预置城市仍由地图进入，保留真实名称与零愿望', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await fixture(page);
  await page.goto('/?webgl=off');
  await page.getByRole('button', { name: '按地区寻找', exact: true }).click();
  await page.getByRole('textbox', { name: '搜索国家或地区', exact: true }).fill('Germany');
  await page.locator('.world-place-menu .map-place-option[data-place-id="country-DE"]').click();
  const map = page.getByTestId('geographic-map'); await expect(map).toHaveAttribute('data-country', 'DE');
  await page.getByRole('textbox', { name: '搜索地图地点', exact: true }).fill('Frankfurt');
  const result = page.locator('.map-place-option[data-place-id="ne-1159151351"]'); await expect(result).toBeVisible(); await result.click();
  await expect(map).toHaveAttribute('data-city', 'ne-1159151351');
  await page.getByRole('button', { name: '走进城市夜空', exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id', 'urban-historic');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-depth-profile', 'urban-historic');
  await expect(page.locator('.sky-caption > span')).toHaveText('Frankfurt'); await expect(page.locator('.sky-lantern')).toHaveCount(0);
  await page.getByRole('button', { name: '返回地图', exact: true }).click(); await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await expect(map).toHaveAttribute('data-country', 'DE');
  await expect(page.getByRole('textbox', { name: '搜索地图地点', exact: true })).toBeVisible();
});

test('快捷入口拒绝未知值与国家值，返回后不因原查询再次打开', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await fixture(page);
  for (const id of ['not-a-city', 'country-CN', 'ne-1159151351']) {
    await page.goto(`/?city=${id}&webgl=off`);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-renderer', 'static');
    await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'world');
  }
  await enter(page, 'au-sydney', 'sydney');
  await page.getByRole('button', { name: '返回地图', exact: true }).click(); await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await page.waitForTimeout(300); await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  // Next's native history integration updates search params without remounting the page.
  await page.evaluate(() => history.pushState(null, '', '/?city=jp-tokyo&webgl=off'));
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id', 'tokyo');
});

test('390与360四语的通用建筑控件可达，缩放受源图上限保护且可回全景', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await fixture(page); await enter(page, 'sg-singapore', 'singapore');
  const select = page.getByTestId('scene-landmarks'), backdrop = page.getByTestId('city-backdrop');
  const landmark = await select.locator('option').nth(1).getAttribute('value'); expect(landmark).toBeTruthy();
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
      await page.locator('.language-switcher select').selectOption(locale); await select.selectOption(landmark!);
      await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-detail-view', 'true');
      const detail = await camera(page); expect(detail.scale).toBeLessThanOrEqual(detail.max + .00002);
      for (const control of [select, page.locator('.panorama-controls')]) { const box = (await control.boundingBox())!; expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width); expect(box.y + box.height).toBeLessThanOrEqual(844); }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      const labels = await select.locator('option').allTextContents(); if (locale === 'en') expect(labels.join(' ')).not.toMatch(/[\u4e00-\u9fff]/);
      // Reduced motion keeps the deliberate camera-derived perspective, while
      // pointer movement must not start automatic look or continuous drawing.
      await page.waitForTimeout(100);
      const held = await backdrop.evaluate(node => ['lookX', 'lookY', 'frame'].map(key => (node as HTMLElement).dataset[key]));
      await page.mouse.move(20, 330); await page.mouse.move(width - 20, 330); await page.waitForTimeout(150);
      expect(await backdrop.evaluate(node => ['lookX', 'lookY', 'frame'].map(key => (node as HTMLElement).dataset[key]))).toEqual(held);
      await screenshot(page, `singapore-${width}-${locale}`); await select.selectOption('overview');
      await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-detail-view', 'false');
    }
  }
});

test('运营单侧换图继续使用普通全景，恢复内置后下次进入才启用专属浮城', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await fixture(page);
  let overrides: PublicSceneOverride[] = [{ id: 'paris', nightSrc: '/api/operations/assets/test-custom', daySrc: null, theme: 'warm', motionIntensity: 0, revision: 7 }];
  await page.route('**/api/operations?*', route => route.fulfill({ json: { mode: 'demo', scenes: overrides, asOf: '2026-01-15T16:00:00Z', nextChangeAt: null } }));
  await page.route('**/api/operations/assets/test-custom', async route => route.fulfill({ contentType: 'image/webp', body: await readFile('public/assets/cities/region-temperate.webp') }));
  await page.goto('/?city=fr-paris&webgl=off'); await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  const sky = page.getByTestId('lantern-sky'), backdrop = page.getByTestId('city-backdrop');
  await expect(sky).toHaveAttribute('data-floating-city', 'false'); await expect(page.getByTestId('scene-landmarks')).toHaveCount(0); await expect(sky).toHaveAttribute('data-configuration-revision', '7');
  await page.getByRole('button', { name: '白天', exact: true }).click(); await expect(backdrop).toHaveAttribute('data-daylight-rendered', '1.0000'); await expect(sky).toHaveAttribute('data-floating-city', 'false');
  overrides = []; await page.waitForTimeout(150); await expect(sky).toHaveAttribute('data-configuration-revision', '7');
  await page.getByRole('button', { name: '返回地图', exact: true }).click(); await expect(sky).toHaveCount(0);
  await enter(page, 'fr-paris', 'paris'); await expect(sky).toHaveAttribute('data-configuration-revision', '0');
});
