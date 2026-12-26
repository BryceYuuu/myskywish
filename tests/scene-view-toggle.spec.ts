import { expect, test } from '@playwright/test';
import { chooseChina, chooseHangzhou, mockPublic, sampleWish } from './helpers/globe';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });

test('城市面板提供 3D 入口，记住上次选择，3D 页可回到同一城市的 2D', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await mockPublic(page, [sampleWish('scene-view-1')]);
  await chooseChina(page); await chooseHangzhou(page);
  const destination = page.getByTestId('map-city-destination');
  const entry = destination.getByTestId('map-3d-entry');
  await expect(entry).toHaveText(/3D 浮城/);
  await expect(entry).toHaveAttribute('href', '/city-3d/cn-hangzhou');
  await expect(entry).not.toHaveClass(/is-preferred/); // 2D leads until 3D has been chosen
  await entry.click();
  await expect(page).toHaveURL(/\/city-3d\/cn-hangzhou$/);
  expect(await page.evaluate(() => localStorage.getItem('inspiration-planet:scene-view:v1'))).toBe('3d');
  const toggle = page.getByTestId('scene-view-toggle');
  await expect(toggle.locator('[aria-current=page]')).toHaveText('3D');
  await expect(toggle.getByRole('link', { name: '2D' })).toHaveAttribute('href', '/?city=cn-hangzhou');

  // The remembered choice now leads the panel.
  await chooseChina(page); await chooseHangzhou(page);
  await expect(page.getByTestId('map-city-destination').getByTestId('map-3d-entry')).toHaveClass(/is-preferred/);
  await expect(page.getByTestId('map-city-destination').locator('> a, > button').first()).toHaveAttribute('data-testid', 'map-3d-entry');

  // Back to 2D from the 3D page opens the 2D scene, which offers 3D again.
  await page.goto('/city-3d/cn-hangzhou');
  await page.getByTestId('scene-view-toggle').getByRole('link', { name: '2D' }).click();
  await expect(page).toHaveURL(/\?city=cn-hangzhou$/);
  const sky = page.getByTestId('lantern-sky');
  await expect(sky).toBeVisible({ timeout: 30000 });
  const skyToggle = sky.getByTestId('scene-view-toggle');
  await expect(skyToggle.locator('[aria-current=page]')).toHaveText('2D');
  await expect(skyToggle.getByRole('link', { name: '3D' })).toHaveAttribute('href', '/city-3d/cn-hangzhou');
  expect(await page.evaluate(() => localStorage.getItem('inspiration-planet:scene-view:v1'))).toBe('2d');
});

test('海外城市也打开自己的 3D 浮岛（国家浮岛与无 3D 的回落见 scene-view.test.ts）', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await mockPublic(page, [sampleWish('scene-view-2', 'jp-tokyo')]);
  for (const id of ['jp-tokyo', 'gb-london', 'au-sydney']) {
    await page.goto(`/?city=${id}&webgl=off`);
    await expect(page.getByTestId('lantern-sky').getByTestId('scene-view-toggle').getByRole('link', { name: '3D' })).toHaveAttribute('href', `/city-3d/${id}`, { timeout: 30000 });
  }
});

test('主导航有 3D 浮城入口', async ({ page }) => {
  await page.goto('/explore');
  await expect(page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '3D 浮城' })).toHaveAttribute('href', '/city-3d');
});
