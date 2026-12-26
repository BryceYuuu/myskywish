import { expect, test } from '@playwright/test';

const preferenceKey = 'planet-reduce-motion';

test.beforeEach(async ({ page }) => {
  // These accessibility checks must not create an identity or consume demo write quotas.
  await page.route('**/api/app*', async route => {
    expect(route.request().method()).toBe('GET');
    expect(new URL(route.request().url()).searchParams.get('action')).toBe('session');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ mode: 'maintenance', authenticated: false, emailVerified: false, admin: false, mailAvailable: false, authEmailAvailable: false, demoAdminAvailable: false }) });
  });
});

test('系统要求减少动态时，桌面和手机按钮都不能覆盖系统偏好', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(key => localStorage.setItem(key, 'false'), preferenceKey);
  await page.goto('/privacy');
  const html = page.locator('html');
  const label = '已按系统设置减少动态';
  await expect(html).toHaveAttribute('data-reduced-motion', 'true');
  const desktop = page.getByRole('navigation', { name: '主导航', exact: true }).getByRole('button', { name: label });
  await expect(desktop).toHaveAttribute('aria-pressed', 'true');
  await expect(desktop).toHaveAttribute('title', /关闭系统此设置后/);
  await desktop.click();
  await expect(html).toHaveAttribute('data-reduced-motion', 'true');
  expect(await page.evaluate(key => localStorage.getItem(key), preferenceKey)).toBe('false');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '打开导航' }).click();
  const mobile = page.getByRole('navigation', { name: '移动导航' }).getByRole('button', { name: label });
  await mobile.click();
  await expect(mobile).toHaveAttribute('aria-pressed', 'true');
  await expect(html).toHaveAttribute('data-reduced-motion', 'true');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html).toHaveAttribute('data-reduced-motion', 'false');
  await expect(page.getByRole('navigation', { name: '移动导航' }).getByRole('button', { name: '减少动态', exact: true })).toHaveAttribute('aria-pressed', 'false');
});

test('系统偏好开启再取消，不会丢失原有手动减少动态选择', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/privacy');
  await page.getByRole('button', { name: '减少动态', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: '已按系统设置减少动态', exact: true }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), preferenceKey)).toBe('true');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await expect(page.getByRole('button', { name: '开启动效', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
});

test('普通模式可以手动开关减少动态，并在刷新后保持选择', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/privacy');
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'false');
  await page.getByRole('button', { name: '减少动态', exact: true }).click();
  await expect(page.getByRole('button', { name: '开启动效', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await page.getByRole('button', { name: '开启动效', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'false');
  expect(await page.evaluate(key => localStorage.getItem(key), preferenceKey)).toBe('false');
  await page.reload();
  await expect(page.getByRole('button', { name: '减少动态', exact: true })).toHaveAttribute('aria-pressed', 'false');
});
