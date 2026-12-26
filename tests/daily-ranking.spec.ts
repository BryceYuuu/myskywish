import { emptyCommunityRead } from './helpers/community-fixture';
import { expect, test } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import { rankingFixture } from './helpers/ranking';

test('当天无互动展示空榜，读取失败可重试，跨零点自动刷新', async ({ page }) => {
  let calls = 0, mode: 'error' | 'empty' | 'ranked' = 'error';
  await page.route('**/api/app*', async route => {
    const action = new URL(route.request().url()).searchParams.get('action');
    if (action === 'ranking') {
      calls++;
      if (mode === 'error') { await route.fulfill({ status: 503, json: { error: '暂时无法连接' } }); return; }
      const result = rankingFixture(mode === 'ranked' ? [SEED_IDEAS[0]] : []);
      result.hasDemoBaseline = false;
      result.date = mode === 'ranked' ? '2026-10-11' : '2026-10-10';
      result.startsAt = mode === 'ranked' ? '2026-10-10T16:00:00.000Z' : '2026-10-09T16:00:00.000Z';
      result.endsAt = mode === 'ranked' ? '2026-10-11T16:00:00.000Z' : '2026-10-10T16:00:00.000Z';
      await route.fulfill({ json: result }); return;
    }
    await route.fulfill({ json: action === 'session' ? { mode: 'demo', mailAvailable: false } : emptyCommunityRead(action) ?? [] });
  });
  await page.goto('/explore');
  await expect(page.locator('.ranking-empty[role=alert]')).toContainText('暂时没能读到热榜');
  await page.clock.install({ time: new Date('2026-10-10T15:59:58Z') });
  mode = 'empty';
  await page.getByRole('button', { name: '重试', exact: true }).click();
  await expect(page.getByRole('heading', { name: '今天的热榜，等你点亮。' })).toBeVisible();
  await expect(page.locator('.ranking-row')).toHaveCount(0);
  await expect(page.getByText('演示热度', { exact: true })).toHaveCount(0);
  mode = 'ranked';
  await page.clock.fastForward(3000);
  await expect(page.locator('.ranking-row')).toHaveCount(1);
  await expect(page.locator('.ranking-date')).toContainText('10月11日');
});

test('热度使用当天分值，踩失败保持状态，成功后互斥并在关窗后刷新榜单', async ({ page }) => {
  const idea = { ...SEED_IDEAS[0], supports: 9000, dislikes: 20 };
  let support = true, dislike = false, failed = false, rankingCalls = 0;
  await page.route('**/api/app*', async route => {
    const request = route.request(), action = request.method() === 'POST' ? request.postDataJSON().action : new URL(request.url()).searchParams.get('action');
    if (action === 'ranking') {
      rankingCalls++;
      const result = rankingFixture(dislike ? [] : [idea]);
      result.hasDemoBaseline = false;
      await route.fulfill({ json: result });
    } else if (action === 'detail') await route.fulfill({ json: idea });
    else if (action === 'reactions') await route.fulfill({ json: { support, dislike, same_need: false } });
    else if (action === 'react') {
      if (!failed) { failed = true; await route.fulfill({ status: 503, json: { error: '互动暂未保存，请重试' } }); return; }
      expect(request.postDataJSON()).toMatchObject({ kind: 'dislike', active: true });
      dislike = true; support = false;
      await route.fulfill({ json: { supports: 8999, sameNeeds: 0, dislikes: 21, reactions: { support, dislike, same_need: false } } });
    } else await route.fulfill({ json: action === 'session' ? { mode: 'demo', mailAvailable: false } : emptyCommunityRead(action) ?? [] });
  });
  await page.goto('/explore');
  const trigger = page.locator('.ranking-row').first();
  await expect(trigger.locator('.ranking-score strong')).toHaveText('1');
  await trigger.click();
  const dialog = page.getByTestId('wish-detail-dialog');
  await dialog.getByRole('button', { name: /踩这个愿望/ }).click();
  await expect(dialog.getByRole('alert')).toContainText('互动暂未保存');
  await expect(dialog.getByRole('button', { name: /已支持/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('button', { name: /踩这个愿望/ })).toHaveAttribute('aria-pressed', 'false');
  await dialog.getByRole('button', { name: /踩这个愿望/ }).click();
  await expect(dialog.getByRole('button', { name: /取消踩 21/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('button', { name: /支持这个想法 8999/ })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ranking-row')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '今天的热榜，等你点亮。' })).toBeVisible();
  expect(rankingCalls).toBeGreaterThanOrEqual(2);
});

test('踩请求慢时立即关闭再重开，完成后新详情和热榜同步服务端结果', async ({ page }) => {
  let dislike = false, submitted = false;
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  const idea = () => ({ ...SEED_IDEAS[0], supports: dislike ? 10 : 11, dislikes: dislike ? 1 : 0 });
  await page.route('**/api/app*', async route => {
    const request = route.request(), action = request.method() === 'POST' ? request.postDataJSON().action : new URL(request.url()).searchParams.get('action');
    if (action === 'react') {
      submitted = true; await pending; dislike = true;
      await route.fulfill({ json: { supports: 10, sameNeeds: 0, dislikes: 1, reactions: { support: false, same_need: false, dislike } } });
    } else if (action === 'detail') await route.fulfill({ json: idea() });
    else if (action === 'reactions') await route.fulfill({ json: { support: !dislike, same_need: false, dislike } });
    else if (action === 'ranking') await route.fulfill({ json: rankingFixture(dislike ? [] : [idea()]) });
    else await route.fulfill({ json: action === 'session' ? { mode: 'demo', mailAvailable: false } : emptyCommunityRead(action) ?? [] });
  });
  await page.goto('/explore'); await page.locator('.ranking-row').first().click();
  await page.getByTestId('wish-detail-dialog').getByRole('button', { name: /踩这个愿望/ }).click();
  await expect.poll(() => submitted).toBe(true);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0);
  await page.locator('.ranking-row').first().click();
  await expect(page.getByTestId('wish-detail-dialog').getByRole('button', { name: /已支持 11/ })).toBeEnabled();
  release();
  await expect(page.getByTestId('wish-detail-dialog').getByRole('button', { name: /取消踩 1/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('wish-detail-dialog').getByRole('button', { name: /支持这个想法 10/ })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ranking-row')).toHaveCount(0);
});
