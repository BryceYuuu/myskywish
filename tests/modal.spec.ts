import { test, expect } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test(`${viewport.width}px 嵌套举报只关闭顶层并逐层恢复焦点`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const writes: string[] = [];
    page.on('request', request => { if (request.method() === 'POST' && request.url().includes('/api/app')) writes.push(request.postDataJSON().action); });
    await page.goto('/explore');
    const card = page.locator('.idea-card').first();
    await expect(card).toBeVisible();
    await card.click();
    const detail = page.getByRole('dialog', { name: '一盏灯，一个可能' });
    const more = detail.getByRole('button', { name: '更多操作' });
    await more.click();
    await detail.getByRole('button', { name: '举报内容', exact: true }).click();
    const report = page.getByRole('dialog', { name: '举报内容', exact: true });
    await expect(report).toBeVisible();
    const header = (await page.locator('.site-header .brand').boundingBox())!;
    expect(await page.evaluate(point => { const hit = document.elementFromPoint(point.x, point.y); const backdrop = document.querySelectorAll('.wish-modal-backdrop'); return hit === backdrop[backdrop.length - 1]; }, { x: header.x + header.width / 2, y: header.y + header.height / 2 })).toBe(true);
    await report.getByLabel('举报原因').fill('这里只验证弹窗键盘行为，不会发送任何举报。');
    await report.getByRole('button', { name: '关闭', exact: true }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(report.getByRole('button', { name: '提交举报' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(report.getByRole('button', { name: '关闭', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(report).toHaveCount(0);
    await expect(detail).toBeVisible();
    await expect(more).toBeFocused();
    await expect(page).toHaveURL(/idea=/);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(detail).toHaveCount(0);
    await expect(page).not.toHaveURL(/idea=/);
    await expect(card).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
    expect(writes).toEqual([]);
  });
}
