import { emptyCommunityRead } from './helpers/community-fixture';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import type { Idea } from '../src/lib/types';
import { enterHangzhou } from './helpers/globe';
import { rankingFixture } from './helpers/ranking';

const wish: Idea = { ...SEED_IDEAS[0], id: 'qa-wish-detail', type: 'dream', title: '详情测试标题不应挤占正文', body: '想在社区开一间周末交换书屋，让刚搬来的人也能认识几个朋友。I hope our stories can meet here.', nickname: '周末读书的人', tags: ['生活'], acceptsContact: false };
const longWish: Idea = { ...wish, id: 'qa-wish-long', type: 'need', body: Array.from(('想把家乡正在消失的方言录下来，留给以后的孩子听。希望附近的人每周带来一段记忆，让这些故事继续被听见。\n').repeat(20)).slice(0, 970).join('') + '\n最后一行也应该能够读到。' };

async function readOnlyFixture(page: Page, ideas: Idea[] = [wish]) {
  const errors: string[] = [], writes: string[] = [];
  const unavailable = new Set<string>();
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/app*', async route => {
    const request = route.request();
    if (request.method() !== 'GET') { writes.push(request.postData() ?? request.method()); await route.fulfill({ status: 405, json: { error: 'Read-only QA fixture' } }); return; }
    const url = new URL(request.url()), action = url.searchParams.get('action'), input = JSON.parse(url.searchParams.get('data') || '{}');
    if (action === 'detail' && unavailable.has(input.id)) { await route.fulfill({ status: 404, json: { error: '这盏灯暂不可见' } }); return; }
    const points = ideas.filter(idea => idea.location).map(idea => ({ id: idea.location!.id, lat: idea.location!.lat, lng: idea.location!.lng, name: idea.location!.name, count: 1, ideas: [idea] }));
    const result = action === 'session' ? { mode: 'demo', authenticated: false, emailVerified: false, admin: false, mailAvailable: false, authEmailAvailable: false, demoAdminAvailable: false } : action === 'mine' || action === 'contacts' ? [] : action === 'ranking' ? rankingFixture(ideas) : action === 'list' ? { ideas, total: ideas.length, points, unlocated: 0 } : action === 'detail' ? ideas.find(idea => idea.id === input.id) : action === 'reactions' ? { support: false, same_need: false, dislike: false } : emptyCommunityRead(action) ?? {};
    await route.fulfill({ status: 200, json: result ?? {} });
  });
  return { errors, writes, unavailable };
}
const panel = (page: Page) => page.getByTestId('wish-detail-dialog');
async function openWish(page: Page) {
  await page.goto('/explore');
  const trigger = page.locator('.idea-card').first(); await expect(trigger).toBeVisible(); await trigger.click();
  await expect(panel(page)).toBeVisible(); await expect(panel(page).locator('.wish-full')).not.toBeEmpty();
  return trigger;
}
async function centered(page: Page, dialog: Locator) {
  const viewport = page.viewportSize()!;
  await expect.poll(async () => { const box = await dialog.boundingBox(); return box ? Math.abs(box.x + box.width / 2 - viewport.width / 2) : 999; }).toBeLessThan(3);
  await expect.poll(async () => { const box = await dialog.boundingBox(); return box ? Math.abs(box.y + box.height / 2 - viewport.height / 2) : 999; }).toBeLessThan(3);
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(11); expect(box.y).toBeGreaterThanOrEqual(11);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width - 11);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height - 11);
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
  test(`${viewport.width}px 短愿望居中自适应高度、焦点锁定且关闭回到原卡片`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport); const state = await readOnlyFixture(page); const trigger = await openWish(page), dialog = panel(page);
    await expect(dialog).toHaveAttribute('role', 'dialog'); await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(dialog).toHaveAccessibleName('一盏灯，一个可能'); await expect(dialog.locator('.wish-full')).toHaveText(wish.body);
    await expect(page.getByRole('button', { name: '展开阅读', exact: true })).toHaveCount(0);
    await centered(page, dialog);
    // Replies extend even a short wish. Keep the centered margins and verify
    // that the last control remains reachable inside the scrolling card.
    expect((await dialog.boundingBox())!.height).toBeLessThanOrEqual(viewport.height - 24);
    const beforeScroll = await page.evaluate(() => window.scrollY);
    await dialog.locator('.wish-location-note summary').scrollIntoViewIfNeeded();
    await expect(dialog.locator('.wish-location-note summary')).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(beforeScroll);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    const more = dialog.getByRole('button', { name: '更多操作', exact: true });
    await more.click(); await expect(dialog.getByRole('link', { name: '在独立页面阅读', exact: true })).toHaveAttribute('href', `/idea/${wish.id}`); await more.click();
    const close = dialog.getByRole('button', { name: '关闭', exact: true }); await close.focus();
    for (const control of [close, more, dialog.locator('.wish-location-note summary')]) { const box = (await control.boundingBox())!; expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); }
    const brand = (await page.locator('.site-header .brand').boundingBox())!;
    const brandPoint = { x: brand.x + brand.width / 2, y: brand.y + brand.height / 2 };
    expect(await page.evaluate(point => !!document.elementFromPoint(point.x, point.y)?.closest('.wish-modal-backdrop'), brandPoint)).toBe(true);
    const covered = { x: 4, y: viewport.height / 2 };
    expect(await page.evaluate(point => document.elementFromPoint(point.x, point.y)?.classList.contains('wish-modal-backdrop'), covered)).toBe(true);
    await page.keyboard.press('Shift+Tab'); const locationNote = dialog.locator('.wish-location-note summary'); await expect(locationNote).toBeFocused();
    await page.keyboard.press('Enter'); await expect(dialog.locator('.wish-location-note')).toHaveAttribute('open', '');
    await page.keyboard.press('Enter'); await close.focus();
    for (let i = 0; i < 14; i++) { await page.keyboard.press(i < 7 ? 'Tab' : 'Shift+Tab'); expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true); }
    await dialog.evaluate(async node => { await Promise.all(node.getAnimations().map(animation => animation.finished.catch(() => {}))); });
    await expect(dialog).toHaveCSS('opacity', '1');
    await page.screenshot({ path: testInfo.outputPath(`wish-detail-${viewport.width}.png`) });
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
    await trigger.click(); await expect(panel(page)).toBeVisible(); await page.mouse.click(covered.x, covered.y);
    await expect(panel(page)).toHaveCount(0); await expect(page).toHaveURL('/explore'); await expect(trigger).toBeFocused();
    expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
  });
}

for (const viewport of [{ width: 1440, height: 960 }, { width: 360, height: 800 }]) {
  test(`${viewport.width}px 近1000字愿望在弹窗内滚动，最后一行和操作仍可读`, async ({ page }) => {
    await page.setViewportSize(viewport); const state = await readOnlyFixture(page, [longWish]); await openWish(page); const dialog = panel(page);
    await expect(dialog.locator('.wish-full')).toHaveText(longWish.body); await centered(page, dialog);
    expect(await dialog.evaluate(node => node.scrollHeight - node.clientHeight)).toBeGreaterThan(120);
    const before = await page.evaluate(() => window.scrollY), bounds = (await dialog.boundingBox())!;
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2); await page.mouse.wheel(0, 5000);
    await expect.poll(() => dialog.evaluate(node => node.scrollTop)).toBeGreaterThan(100);
    await expect(dialog.getByRole('button', { name: '收藏愿望', exact: true })).toBeInViewport();
    for (const selector of ['.wish-support', '.wish-same']) {
      const ratio = await dialog.locator(selector).evaluate(button => {
        const rgb = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        const luminance = (color: string) => { const [r, g, b] = rgb(color); return r * .2126 + g * .7152 + b * .0722; };
        const foreground = luminance(getComputedStyle(button.querySelector('span')!).color), background = luminance(getComputedStyle(button).backgroundColor);
        return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
      });
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    expect(await dialog.locator('.wish-full').evaluate(node => { const rect = node.getBoundingClientRect(); const container = node.closest('[role="dialog"]')!.getBoundingClientRect(); return rect.bottom <= container.bottom && rect.bottom > container.top; })).toBe(true);
    await page.keyboard.press('Escape'); expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
  });
}

test('收藏只保存ID，刷新保持选中，去我的收藏找回并取消后刷新为空', async ({ page }) => {
  const state = await readOnlyFixture(page); await openWish(page); const dialog = panel(page);
  await dialog.getByRole('button', { name: '收藏愿望', exact: true }).click();
  await expect(dialog.getByRole('button', { name: '取消收藏', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(id => localStorage.getItem(`planet-bookmark:v1:${id}`), wish.id)).toBe(wish.id);
  expect(await page.evaluate(body => Object.values(localStorage).some(value => value.includes(body)), wish.body)).toBe(false);
  await page.reload(); await expect(panel(page).getByRole('button', { name: '取消收藏', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape'); await page.goto('/my');
  await page.getByRole('button', { name: '我的收藏', exact: true }).click(); const bookmarks = page.getByTestId('bookmarks');
  const item = bookmarks.locator(`[data-bookmark-id="${wish.id}"]`); await expect(item).toContainText(wish.body);
  await item.getByRole('button', { name: /^打开收藏：/ }).click(); await expect(panel(page).locator('.wish-full')).toHaveText(wish.body);
  await page.keyboard.press('Escape'); await item.getByRole('button', { name: '取消收藏', exact: true }).click(); await expect(item).toHaveCount(0);
  await page.reload(); await page.getByRole('button', { name: '我的收藏', exact: true }).click(); await expect(page.getByTestId('bookmark-item')).toHaveCount(0);
  expect(await page.evaluate(id => localStorage.getItem(`planet-bookmark:v1:${id}`), wish.id)).toBeNull();
  expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
});

test('已收藏内容下架后只展示不可见占位，仍可主动取消收藏', async ({ page }) => {
  const state = await readOnlyFixture(page); await openWish(page);
  await panel(page).getByRole('button', { name: '收藏愿望', exact: true }).click(); await page.keyboard.press('Escape');
  state.unavailable.add(wish.id); await page.goto('/my'); await page.getByRole('button', { name: '我的收藏', exact: true }).click();
  const item = page.getByTestId('bookmarks').locator(`[data-bookmark-id="${wish.id}"]`);
  await expect(item).toContainText('这盏灯暂不可见'); await expect(item).not.toContainText(wish.body);
  await item.getByRole('button', { name: '取消收藏', exact: true }).click(); await expect(item).toHaveCount(0);
  expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
});

test('360px 四语详情保持原始正文、居中无溢出并遵循减少动态', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const state = await readOnlyFixture(page); await page.goto('/explore');
  for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
    await page.locator('.language-select select, select[aria-label="语言"], select[aria-label="語言"], select[aria-label="Language"], select[aria-label="言語"]').first().selectOption(locale);
    await page.locator('.idea-card').first().click(); const dialog = panel(page); await expect(dialog).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', locale); await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
    await expect(dialog.locator('.wish-full')).toHaveText(wish.body); await centered(page, dialog);
    expect(await dialog.evaluate(node => { const style = getComputedStyle(node); return style.animationName === 'none' || style.animationDuration.split(',').every(duration => parseFloat(duration) <= .15); })).toBe(true);
    await page.keyboard.press('Escape');
  }
  expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
});

test('夜空打开详情与收藏时场景静止，关闭后回原灯恢复动态', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); const state = await readOnlyFixture(page); await enterHangzhou(page);
  const lamp = page.locator(`.sky-lantern[data-idea-id="${wish.id}"]`); await lamp.focus(); await expect(page.getByTestId('sky-wish')).toBeVisible();
  await page.getByRole('button', { name: '走近这个愿望', exact: true }).click(); await expect(panel(page)).toBeVisible();
  const backdrop = page.getByTestId('city-backdrop'); await expect(backdrop).toHaveAttribute('data-still', 'true');
  await page.waitForTimeout(150); const frame = await backdrop.getAttribute('data-frame');
  await panel(page).getByRole('button', { name: '收藏愿望', exact: true }).click(); await page.waitForTimeout(250);
  await expect(backdrop).toHaveAttribute('data-frame', frame!); await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await page.keyboard.press('Escape'); await expect(backdrop).toHaveAttribute('data-still', 'false');
  await expect.poll(async () => Number(await backdrop.getAttribute('data-frame'))).toBeGreaterThan(Number(frame));
  // The transient preview is dismissed when the scene pauses; restore the
  // persistent originating lantern, including a usable keyboard path back in.
  await expect(lamp).toBeFocused();
  await page.keyboard.press('Enter'); await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Escape'); await expect(lamp).toBeFocused();
  expect(state.writes).toEqual([]); expect(state.errors).toEqual([]);
});
