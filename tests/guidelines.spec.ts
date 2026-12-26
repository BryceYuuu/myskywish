import { test, expect, type Page } from '@playwright/test';

async function readOnlyPage(page: Page) {
  const writes: string[] = [];
  await page.route('**/api/app*', async route => {
    if (route.request().method() !== 'GET') { writes.push(route.request().postData() || 'write'); await route.fulfill({ status: 405, json: { error: 'Read only fixture' } }); return; }
    const action = new URL(route.request().url()).searchParams.get('action');
    expect(action).toBe('session');
    await route.fulfill({ json: { mode: 'demo', authenticated: false, emailVerified: false, admin: false, mailAvailable: false, authEmailAvailable: false } });
  });
  await page.goto('/guidelines');
  return writes;
}

const languages = [
  ['zh-CN', '让每一盏小灯'], ['zh-TW', '讓每一盞小燈'], ['en', 'Every little light'], ['ja', 'どんな小さな灯りも'],
];
for (const [locale, title] of languages) test(`360px ${locale} 规则目录与完整正文可读，无横向溢出`, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 }); const writes = await readOnlyPage(page);
  await page.locator('.language-switcher select').selectOption(locale); await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
  await expect(page.locator('.guide-section')).toHaveCount(7); await expect(page.locator('.guide-toc a')).toHaveCount(7);
  for (const link of await page.locator('.guide-toc a').all()) { expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44); }
  await page.locator('.guide-toc a[href="#rules-review"]').click(); await expect(page.locator('#rules-review h2')).toBeInViewport();
  await page.locator('.guide-toc a[href="#rules-limits"]').click(); await expect(page.locator('#rules-limits h2')).toBeInViewport();
  await expect(page.locator('.guide-footer a[href="/privacy"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.guidelines-page').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  if (locale !== 'zh-CN') await expect(page.locator('#rules-review')).not.toContainText('低风险内容，可以自动通过');
  await page.locator('.guide-hero').scrollIntoViewIfNeeded(); await page.screenshot({ path: testInfo.outputPath(`guidelines-${locale}-360.png`) });
  expect(writes).toEqual([]);
});

test('桌面规则目录键盘跳转，审核与申诉口径明确，标题不重复站名', async ({ page }, testInfo) => {
  const writes = await readOnlyPage(page); await expect(page).toHaveTitle('社区规则 · 灵感星球');
  const link = page.locator('.guide-toc a[href="#rules-help"]'); await link.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#rules-help h2')).toBeInViewport();
  await expect(page.locator('#rules-help')).toContainText('申请复核');
  await expect(page.locator('#rules-review')).toContainText('自动检查可能遗漏或误判，不保证零风险');
  await expect(page.locator('#rules-review')).toContainText('是否补充说明不影响你提出申诉');
  await expect(page.locator('#rules-boundaries')).toContainText('露骨色情与性剥削');
  await expect(page.locator('#rules-boundaries')).toContainText('未成年人性虐待');
  await expect(page.locator('.guidelines-page')).not.toContainText('MVP');
  await page.locator('.guide-hero').scrollIntoViewIfNeeded(); await page.screenshot({ path: testInfo.outputPath('guidelines-desktop.png') }); expect(writes).toEqual([]);
});

test('系统与手动减少动态都停止灯与星轨，离开首屏后暂停装饰动画', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await readOnlyPage(page);
  const motion = () => page.locator('.guide-lantern,.guide-orbit i,.guide-star').evaluateAll(elements => elements.map(element => getComputedStyle(element).animationName));
  expect((await motion()).every(name => name === 'none')).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'false');
  expect((await motion()).some(name => name !== 'none')).toBe(true);
  await page.getByRole('button', { name: '减少动态', exact: true }).click(); await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  expect((await motion()).every(name => name === 'none')).toBe(true);
  await page.getByRole('button', { name: '开启动效', exact: true }).click();
  await page.locator('.guide-toc a[href="#rules-limits"]').click(); await expect(page.locator('.guide-hero')).toHaveAttribute('data-motion', 'paused');
  expect(await page.locator('.guide-lantern').evaluate(element => getComputedStyle(element).animationPlayState)).toBe('paused');
});
