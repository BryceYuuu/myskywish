import { test, expect, type Page } from '@playwright/test';

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-unsafe-swiftshader'] }, viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });

const hangzhou = { id: 'cn-hangzhou', name: '杭州', country: 'CN', countryName: '中华人民共和国', lat: 30.2519, lng: 120.1681, level: 'city' };

// Placement and publishing are local fixtures; every other read goes to the demo server.
async function mockPublish(page: Page, location: typeof hangzhou | null) {
  const writes: string[] = [];
  await page.route('**/api/app*', async route => {
    const request = route.request();
    const payload = request.method() === 'POST' ? request.postDataJSON() : {};
    const action = payload.action ?? new URL(request.url()).searchParams.get('action');
    if (action === 'placement') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ location, source: location ? 'ip' : 'unavailable' }) });
    if (action === 'publish') {
      writes.push(action);
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'mock-own-lantern', ...payload.input, location, status: 'pending', createdAt: '2026-10-20T00:00:00Z' }) });
    }
    if (request.method() === 'POST') throw new Error(`Unexpected write: ${action}`);
    return route.continue();
  });
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  return writes;
}

async function releaseFromHome(page: Page) {
  await page.goto('/');
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await page.getByRole('button', { name: '放飞一个想法', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '放飞一个想法' });
  await dialog.getByLabel('写下你的想法').fill('想在西湖边开一家只卖旧书和热茶的小店');
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  await dialog.getByRole('button', { name: '继续探索' }).click();
  await expect(dialog).toBeHidden();
  return map;
}

test('放飞后回到地球：镜头飞到愿望所在地区，只给作者看的灯标出审核中', async ({ page }) => {
  const writes = await mockPublish(page, hangzhou);
  const map = await releaseFromHome(page);
  await expect(page.locator('.own-lantern-notice')).toContainText('你的灯正飞往 杭州');
  await expect.poll(async () => Math.abs(Number(await map.getAttribute('data-center-lng')) - hangzhou.lng)).toBeLessThan(1);
  await expect.poll(async () => Math.abs(Number(await map.getAttribute('data-center-lat')) - hangzhou.lat)).toBeLessThan(1);
  await expect(page.locator('.own-lantern-marker')).toBeVisible();
  await expect(page.locator('.own-lantern-marker')).toContainText('你的灯 · 审核中');
  expect(writes).toEqual(['publish']);
  // Same tab, later visit: the marker stays, the camera does not fly again.
  await page.reload();
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await expect(page.locator('.own-lantern-marker')).toBeVisible();
  await expect(page.locator('.own-lantern-notice')).toHaveCount(0);
});

test('没有识别到地区时不移动镜头，只提示灯已升空', async ({ page }) => {
  await mockPublish(page, null);
  const map = await releaseFromHome(page);
  const before = await map.getAttribute('data-center-lng');
  await expect(page.locator('.own-lantern-notice')).toContainText('你的灯已升空，审核通过后会在地球上亮起');
  await expect(page.locator('.own-lantern-marker')).toHaveCount(0);
  expect(await map.getAttribute('data-center-lng')).toBe(before);
});
