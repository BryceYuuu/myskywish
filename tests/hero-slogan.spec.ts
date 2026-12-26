import { expect, test, type Page } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import { mockPublic } from './helpers/globe';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });

const glowTime = (page: Page) => page.locator('.hero-slogan-text').evaluate(element => Number(element.getAnimations()[0]?.currentTime ?? -1));
async function open(page: Page) {
  await mockPublic(page, SEED_IDEAS);
  await page.goto('/');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
  await expect(page.locator('.hero-slogan')).toBeVisible();
}

test('无标点组合标语与地球同屏，柔和流光实际推进', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('让你的想法 在世界上亮起来');
  expect(await page.locator('.hero-slogan').innerText()).not.toMatch(/\p{P}/u);
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'running');
  const before = await glowTime(page);
  await expect.poll(() => glowTime(page)).toBeGreaterThan(before + 100);
  await page.waitForTimeout(1250);
  await page.screenshot({ path: 'docs/screenshots/hero-composition/desktop-zh-CN.png' });
  for (const locale of ['zh-TW', 'en', 'ja']) {
    await page.locator('.language-switcher select').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    expect(await page.locator('.hero-slogan').innerText()).not.toMatch(/\p{P}/u);
    expect(await page.locator('.hero-slogan').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: `docs/screenshots/hero-composition/desktop-${locale}.png` });
  }
});

test('发布和隐藏标签页暂停流光，关闭后续播而不重新入场', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await page.waitForTimeout(1400);
  await page.locator('.launch-button').click();
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'paused');
  await page.waitForTimeout(80);
  const paused = await glowTime(page);
  await page.waitForTimeout(220);
  expect(await glowTime(page)).toBe(paused);
  await page.keyboard.press('Escape');
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'running');
  await expect.poll(() => glowTime(page)).toBeGreaterThan(paused);
  expect(await page.locator('.hero-slogan-opening').evaluate(element => getComputedStyle(element).opacity)).toBe('1');
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'paused');
  await page.waitForTimeout(80);
  const hidden = await glowTime(page);
  await page.waitForTimeout(220);
  expect(await glowTime(page)).toBe(hidden);
  await page.evaluate(() => { Reflect.deleteProperty(document, 'visibilityState'); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => glowTime(page)).toBeGreaterThan(hidden);
  await page.evaluate(id => window.history.pushState(null, '', `/?idea=${id}`), SEED_IDEAS[0].id);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'paused');
  await page.keyboard.press('Escape');
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'running');
});

test('系统与手动减少动态停用所有标语动画', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const animationCount = () => page.locator('.hero-composition').evaluate(element => element.getAnimations({ subtree: true }).length);
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'still');
  expect(await animationCount()).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'running');
  await page.getByRole('button', { name: '减少动态', exact: true }).click();
  await expect(page.locator('.hero-composition')).toHaveAttribute('data-motion', 'still');
  expect(await animationCount()).toBe(0);
});

for (const width of [360, 390]) {
  test(`手机 ${width} 的四语标语无溢出，工具行与发布入口保留空间`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await open(page);
      for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
        await page.locator('.language-switcher select').selectOption(locale);
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        expect(await page.locator('.hero-slogan').innerText()).not.toMatch(/\p{P}/u);
        const bounds = await page.locator('.hero-slogan').evaluate(element => ({ width: element.scrollWidth, client: element.clientWidth }));
        expect(bounds.width).toBeLessThanOrEqual(bounds.client);
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        await expect(page.locator('.launch-button')).toBeInViewport();
        await expect(page.locator('.hero-secondary')).toHaveCount(0);
        await expect(page.locator('.view-switch')).toHaveCount(0);
        await expect(page.getByTestId('encounter-trigger')).toBeInViewport();
        for (const selector of ['.scene-info summary']) {
          const box = await page.locator(selector).boundingBox();
          expect(box).not.toBeNull();
          expect(box!.x).toBeGreaterThanOrEqual(0);
          expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        }
        await page.locator('.scene-info summary').click();
        await expect(page.locator('.scene-info p')).toBeVisible();
        await page.locator('.scene-info summary').click();
        const title = await page.locator('.hero-slogan').boundingBox();
        expect(title?.y).toBeGreaterThanOrEqual(140);
        await page.screenshot({ path: `docs/screenshots/hero-composition/mobile-${width}-${locale}.png` });
        await page.locator('.launch-button').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.locator('.flow-close').click();
      }
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  });
}
