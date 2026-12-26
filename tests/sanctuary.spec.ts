import { test, expect, type BrowserContext } from '@playwright/test';
import { emptyCommunityRead } from './helpers/community-fixture';
import { SEED_IDEAS } from '../src/lib/seed';
import { BOOKMARK_PREFIX } from '../src/lib/bookmark-storage';
import { DEFAULT_ISLAND_PROFILE, type Journey } from '../src/lib/journey-types';
import sharp from 'sharp';

test.use({ reducedMotion: 'reduce' });
const realized = { ...SEED_IDEAS[0], id: 'realized-wish', body: '我想开的社区小书屋终于开门了', progress: 'realized', status: 'approved', createdAt: '2026-10-14T08:00:00Z' };
async function fixture(context: BrowserContext) {
  let account = 'account-a', failBookmark = false;
  const writes: string[] = [];
  const values: Record<string, Journey> = {
    'account-a': { identityKey: 'account-a', revision: 1, bookmarkIds: [], profile: { ...DEFAULT_ISLAND_PROFILE }, visits: [{ cityId: 'cn-huaian', visitedAt: '2026-10-15T09:00:00Z' }], keepsakes: [{ kind: 'city', id: 'city-cn-huaian', cityId: 'cn-huaian', createdAt: '2026-10-15T09:00:00Z' }] },
    'account-b': { identityKey: 'account-b', revision: 1, bookmarkIds: ['different-account-wish'], profile: { ...DEFAULT_ISLAND_PROFILE, sceneId: 'suzhou' }, visits: [], keepsakes: [] },
  };
  await context.route('**/api/app*', async route => {
    const request = route.request(), url = new URL(request.url());
    const data = request.method() === 'POST' ? request.postDataJSON() : JSON.parse(url.searchParams.get('data') || '{}');
    const action = data.action ?? url.searchParams.get('action'); const value = values[account];
    if (request.method() === 'POST') writes.push(action);
    if (action === 'session') return route.fulfill({ json: { mode: 'live', authenticated: true, emailVerified: true, email: `${account}@example.invalid`, admin: false, mailAvailable: false } });
    if (action === 'journey') return route.fulfill({ json: value });
    if (action === 'mine') return route.fulfill({ json: [realized] });
    if (action === 'detail') return route.fulfill({ json: { ...SEED_IDEAS[0], id: data.id, title: data.id, body: `愿望正文 ${data.id}` } });
    if (action === 'reactions') return route.fulfill({ json: { support: false, same_need: false, dislike: false } });
    if (action === 'profileSet') { value.profile = { ...value.profile, ...data.patch }; value.revision++; return route.fulfill({ json: value }); }
    if (action === 'bookmarkImport') { value.bookmarkIds = [...new Set([...value.bookmarkIds, ...data.ids])]; value.revision++; return route.fulfill({ json: value }); }
    if (action === 'bookmarkSet') {
      if (failBookmark) return route.fulfill({ status: 503, json: { error: '收藏暂时无法保存，请重试。' } });
      value.bookmarkIds = data.active ? [...new Set([...value.bookmarkIds, data.id])] : value.bookmarkIds.filter(id => id !== data.id); value.revision++; return route.fulfill({ json: value });
    }
    if (action === 'keepWish') { value.keepsakes.unshift({ kind: 'wish', id: 'wish-realized', ideaId: realized.id, body: realized.body, cityId: 'cn-huaian', createdAt: '2026-10-16T08:00:00Z' }); value.revision++; return route.fulfill({ json: value }); }
    const empty = emptyCommunityRead(action); if (empty !== undefined) return route.fulfill({ json: empty });
    return route.fulfill({ status: 400, json: { error: `Unexpected fixture action: ${action}` } });
  });
  return { writes, values, switchAccount: () => { account = 'account-b'; }, failSave: (value: boolean) => { failBookmark = value; } };
}

test('私人云岛保留原管理流程，48城和装饰保存后重载仍在，欢迎声音可关闭', async ({ page, context }) => {
  const state = await fixture(context); const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/my'); await expect(page.getByTestId('personal-island')).toBeVisible();
  await page.getByRole('button', { name: '布置我的云岛', exact: true }).click();
  const settings = page.getByRole('dialog', { name: '布置我的云岛' });
  await expect(settings.getByLabel('窗外的城市').locator('option')).toHaveCount(48);
  await settings.getByLabel('窗外的城市').selectOption('huaian');
  await settings.getByLabel('喜欢的声音').selectOption('stream'); await settings.getByRole('button', { name: '月亮', exact: true }).click();
  await settings.getByRole('button', { name: '保存布置' }).click(); await expect(settings).toHaveCount(0);
  await expect(page.getByTestId('personal-island')).toHaveAttribute('data-scene', 'huaian');
  await page.reload(); await expect(page.getByTestId('personal-island')).toHaveAttribute('data-ornament', 'moon');
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-status', /waiting|loading|playing/);
  await page.getByTestId('ambient-quick-mute').click();
  await expect(page.getByTestId('ambient-audio')).toHaveAttribute('data-playing', 'false');
  await page.locator('.my-management summary').click(); await expect(page.getByRole('button', { name: '编辑', exact: true })).toBeVisible(); await expect(page.getByLabel('进展作者自述')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/sanctuary/desktop.png', fullPage: true });
  expect(state.writes).toEqual(['profileSet']); expect(errors).toEqual([]);
});

test('城市明信片可真正导出PNG，已实现愿望可收进纪念并查看原文', async ({ page, context }) => {
  const state = await fixture(context); await page.goto('/my');
  await page.getByRole('button', { name: '打开纪念：淮安' }).click();
  const dialog = page.getByRole('dialog', { name: '旅行纪念' }); await expect(dialog).toBeVisible();
  const downloaded = page.waitForEvent('download'); await dialog.getByRole('button', { name: '保存明信片' }).click();
  const download = await downloaded; expect(download.suggestedFilename()).toBe('city-cn-huaian.png'); expect(await download.failure()).toBe(null);
  const file = await download.path(); expect(file).not.toBeNull();
  const metadata = await sharp(file!).metadata(); expect(metadata.format).toBe('png'); expect([metadata.width, metadata.height]).toEqual([1600, 1200]);
  const pixels = await sharp(file!).stats(); expect(pixels.channels[0].stdev).toBeGreaterThan(20);
  await dialog.getByRole('button', { name: '关闭窗口' }).click();
  await page.getByRole('button', { name: '留作纪念', exact: true }).click(); await expect(page.getByRole('button', { name: '已留作纪念' })).toBeDisabled();
  await expect(page.locator('.keepsake-card')).toHaveCount(2); await page.locator('.keepsake-card').filter({ hasText: '愿望成真' }).click();
  await expect(page.getByRole('dialog', { name: '旅行纪念' })).toContainText(realized.body);
  expect(state.writes).toEqual(['keepWish']);
});

test('旧收藏须明确导入，失败不假成功，切换账户不会串入旧收藏', async ({ page, context }) => {
  const state = await fixture(context); await page.addInitScript(({ key }) => { localStorage.setItem(key, 'demo-01'); }, { key: BOOKMARK_PREFIX + 'demo-01' });
  await page.goto('/my?view=saved'); await expect(page.getByRole('button', { name: '合并旧收藏', exact: true })).toBeVisible();
  await expect(page.getByTestId('bookmark-item')).toHaveCount(0); expect(state.writes).toEqual([]);
  await page.getByRole('button', { name: '合并旧收藏', exact: true }).click(); await expect(page.getByTestId('bookmark-item')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '合并旧收藏', exact: true })).toHaveCount(0);
  state.failSave(true); await page.getByRole('button', { name: '取消收藏', exact: true }).click();
  await expect(page.getByTestId('bookmarks').getByRole('alert')).toContainText('收藏暂时无法保存'); await expect(page.getByTestId('bookmark-item')).toHaveCount(1);
  state.failSave(false); await page.getByRole('button', { name: '取消收藏', exact: true }).click(); await expect(page.getByTestId('bookmark-item')).toHaveCount(0);
  state.switchAccount(); await page.evaluate(() => window.dispatchEvent(new Event('planet:community')));
  await expect(page.getByTestId('bookmark-item')).toContainText('different-account-wish'); await expect(page.getByRole('button', { name: '合并旧收藏', exact: true })).toHaveCount(0);
  expect(state.values['account-b'].bookmarkIds).toEqual(['different-account-wish']); expect(state.writes).toEqual(['bookmarkImport', 'bookmarkSet', 'bookmarkSet']);
});

test('手机云岛与纪念四语布局不溢出，设置弹窗可键盘关闭', async ({ page, context }) => {
  await fixture(context); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/my');
  for (const [locale, title] of [['en', 'My cloud island'], ['zh-TW', '我的雲島'], ['ja', '私の雲の島'], ['zh-CN', '我的云岛']]) {
    await page.locator('.language-switcher select').selectOption(locale); await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole('button', { name: '布置我的云岛', exact: true }).click(); await expect(page.getByRole('dialog', { name: '布置我的云岛' })).toBeVisible(); await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '布置我的云岛' })).toHaveCount(0);
  await page.screenshot({ path: 'docs/screenshots/sanctuary/mobile.png', fullPage: true });
});

test('正式模式无身份不会自动记录或误称已有旅行纪念，四语提示明确后续探访才留下明信片', async ({ page, context }) => {
  const state = await fixture(context);
  await context.route('**/api/app*', async route => {
    const action = new URL(route.request().url()).searchParams.get('action');
    if (action === 'session') return route.fulfill({ json: { mode: 'live', authenticated: false, emailVerified: false, admin: false, mailAvailable: false } });
    if (action === 'journey') return route.fulfill({ json: { identityKey: null, revision: 0, bookmarkIds: [], profile: { ...DEFAULT_ISLAND_PROFILE }, visits: [], keepsakes: [] } satisfies Journey });
    if (action === 'mine') return route.fulfill({ json: [] });
    return route.fallback();
  });
  await page.setViewportSize({ width: 360, height: 800 }); await page.goto('/my');
  for (const [locale, text] of [
    ['zh-CN', '先布置云岛或连接邮箱，再去城市走走，新的旅途会留下明信片。'],
    ['zh-TW', '先布置雲島或連結信箱，再去城市走走，新的旅途會留下明信片。'],
    ['en', 'Set up your island or connect your email, then explore. New city visits will become postcards.'],
    ['ja', '先に島を設定するかメールを連携してから、街へ出かけましょう。新しい旅が絵はがきになります。'],
  ]) {
    await page.locator('.language-switcher select').selectOption(locale);
    await expect(page.getByTestId('journey-keepsakes')).toContainText(text);
    await expect(page.locator('.keepsake-card')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(state.writes).toEqual([]);
});
