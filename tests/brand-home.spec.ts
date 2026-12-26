import { expect, test } from '@playwright/test';
import { mockPublic, selectChina } from './helpers/globe';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });
test.beforeEach(async ({ page }) => {
  await mockPublic(page, []);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
});

test('点击品牌图标从城市链接回到首页，保留同一地球画布', async ({ page }) => {
  await page.goto('/?city=cn-beijing');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  const canvas = (await page.locator('.maplibregl-canvas').elementHandle())!;

  await page.getByRole('link', { name: '灵感星球首页' }).locator('.brand-mark').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'world');
  await expect(page.getByTestId('city-transition')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '让你的想法 在世界上亮起来' })).toBeVisible();
  expect(await canvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
});

test('URL 已在首页时点击品牌名称仍会退出区域探索', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
  await selectChina(page);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
  await expect(page).toHaveURL('/');

  await page.getByRole('link', { name: '灵感星球首页' }).getByText('灵感星球', { exact: true }).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'world');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-country', '');
  await expect(page.getByRole('button', { name: '放飞一个想法', exact: true })).toBeVisible();
});
