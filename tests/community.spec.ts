import { test, expect, type Page } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import type { Reply, Appeal, CommunityNotification } from '../src/lib/community-types';

test.use({ reducedMotion: 'reduce' });
const wish = { ...SEED_IDEAS[0], id: 'community-wish', body: '希望社区里能有一个交换故事的小书屋。', acceptsContact: false };
const reply = (id: string, extra: Partial<Reply> = {}): Reply => ({ id, revision: 1, ideaId: wish.id, parentId: null, body: `回应原文 ${id} · I can share a story.`, nickname: '邻居小林', isAuthor: false, isMine: false, helpful: false, status: 'approved', createdAt: '2026-10-12T08:30:00Z', example: false, ...extra });
type Call = { action: string; [key: string]: unknown };
async function fixture(page: Page, options: { owner?: boolean; failReply?: boolean; verified?: boolean; ownCount?: number; ownWishes?: boolean; demoManagement?: boolean } = {}) {
  const calls: Call[] = [], errors: string[] = [];
  let enabled = true, failed = false, subscribed = false, verified = options.verified ?? false;
  const publicReplies = [reply('first'), reply('second'), reply('distant', { parentId: 'first' })];
  const own = options.ownCount ? Array.from({ length: options.ownCount }, (_, i) => reply(`own-${i}`, { isMine: true, status: 'pending' })) : [reply('pending-own', { isMine: true, status: 'pending' }), reply('rejected-own', { isMine: true, status: 'rejected', reason: '需要补充说明' })];
  const appeals: Appeal[] = options.ownWishes ? [{id:'wish-appeal',target:'idea',targetId:'appealed-wish',reason:'请复核愿望',status:'resolved',resolution:'已复核，内容仍涉及隐私，请修改。',createdAt:'2026-10-12T09:00:00Z'}] : [];
  const notifications: CommunityNotification[] = [{ id: 'notice-first', ideaId: wish.id, replyId: 'distant', kind: 'reply', read: false, available: true, createdAt: '2026-10-12T09:00:00Z' }, { id: 'notice-hidden', ideaId: null, replyId: null, kind: 'followup', read: false, available: false, createdAt: '2026-10-12T08:30:00Z' }];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/app*', async route => {
    const request = route.request(), url = new URL(request.url());
    const data = request.method() === 'POST' ? request.postDataJSON() : JSON.parse(url.searchParams.get('data') || '{}');
    const action = data.action ?? url.searchParams.get('action'); calls.push({ ...data, action });
    let result: unknown = {};
    if (action === 'session') result = { mode: 'demo', authenticated: true, emailVerified: verified, email: verified ? 'private@example.invalid' : undefined, admin: false, mailAvailable: true, authEmailAvailable: true, demoAdminAvailable: options.demoManagement ?? false };
    else if (action === 'journey') result = { identityKey: null, revision: 0, bookmarkIds: [], profile: { sceneId: 'beijing', soundId: 'silent', ornament: 'stars' }, visits: [], keepsakes: [] };
    else if (action === 'detail') result = wish;
    else if (action === 'reactions') result = { support: false, same_need: false, dislike: false };
    else if (action === 'mine') result = options.ownWishes ? [{...wish,status:'approved',createdAt: '2026-10-12T08:00:00Z',revision:1},{...wish,id:'appealed-wish',body:'等待复核的愿望',status:'removed',createdAt: '2026-10-12T08:00:00Z',revision:1}] : [];
    else if (action === 'demoReply') result = reply('sample-pending',{example:true,status:'pending'});
    else if (action === 'replies') {
      const target = publicReplies.find(item => item.id === data.focusId);
      const items = data.focusId ? target ? [...publicReplies.filter(item => item.id === target.parentId), target] : [] : data.cursor ? publicReplies.slice(1) : publicReplies.slice(0, 1);
      result = { items, nextCursor: data.focusId || data.cursor ? null : 'next', repliesEnabled: enabled, canManage: options.owner ?? false };
    } else if (action === 'reply') {
      if (options.failReply && !failed) { failed = true; await route.fulfill({ status: 503, json: { error: '暂时无法完成，请稍后重试' } }); return; }
      const item = reply('new-pending', { body: data.body, parentId: data.parentId, isMine: true, isAuthor: options.owner ?? false, status: 'pending' }); own.unshift(item); result = item;
    } else if (action === 'replySettings') enabled = data.enabled;
    else if (action === 'helpfulReply') { const item = publicReplies.find(item => item.id === data.id)!; item.helpful = data.active; }
    else if (action === 'reportReply') result = {};
    else if (action === 'myReplies') result = own.slice(Number(data.cursor || 0), Number(data.cursor || 0) + 100);
    else if (action === 'withdrawReply') { const item = own.find(item => item.id === data.id)!; item.status = 'withdrawn'; }
    else if (action === 'appeal') { const item: Appeal = { id: 'appeal-own', target: data.target, targetId: data.id, reason: data.reason, status: 'pending', createdAt: '2026-10-12T09:00:00Z' }; appeals.push(item); result = item; }
    else if (action === 'myAppeals') result = appeals.slice(Number(data.cursor || 0), Number(data.cursor || 0) + 100);
    else if (action === 'notifications') result = { items: notifications, nextCursor: null, unreadCount: notifications.filter(item => !item.read).length };
    else if (action === 'readNotifications') notifications.forEach(item => { if (!data.ids || data.ids.includes(item.id)) item.read = true; });
    else if (action === 'notificationPreferences') result = { emailNotifications: subscribed, emailAvailable: true, emailVerified: verified };
    else if (action === 'notificationPreferencesSet') { subscribed = data.enabled; result = { emailNotifications: subscribed, emailAvailable: true, emailVerified: verified }; }
    else throw new Error(`Unexpected community fixture action: ${action}`);
    await route.fulfill({ status: 200, json: result });
  });
  return { calls, errors, verifyExternally: () => { verified = true; }, subscribeExternally: () => { subscribed = true; } };
}

test('公开分页与待审回应分开，失败保留正文且重试复用幂等键', async ({ page }) => {
  const state = await fixture(page, { failReply: true }); await page.goto(`/idea/${wish.id}`);
  const section = page.getByRole('region', { name: '站内回应' });
  await expect(section.locator('.community-reply')).toHaveCount(1);
  await section.getByRole('button', { name: '查看更多回应' }).click();
  await expect(section.locator('.community-reply')).toHaveCount(3);
  await expect(page.getByRole('button', { name: '我能帮忙' })).toHaveCount(0);
  await section.getByRole('button', { name: '写回应', exact: true }).click();
  await section.getByLabel('写回应', { exact: true }).fill('愿与你一起整理小书屋');
  await section.getByRole('button', { name: '发送回应' }).click();
  await expect(section.getByRole('alert')).toBeVisible();
  await expect(section.getByLabel('写回应', { exact: true })).toHaveValue('愿与你一起整理小书屋');
  await section.getByRole('button', { name: '发送回应' }).click();
  await expect(section.getByRole('status')).toContainText('回应已送审，通过后才会公开。');
  await expect(section.locator('.community-reply')).toHaveCount(3);
  await expect(section.locator('.community-replies-list')).not.toContainText('愿与你一起整理小书屋');
  const writes = state.calls.filter(call => call.action === 'reply'); expect(writes).toHaveLength(2); expect(writes[0].idempotencyKey).toBe(writes[1].idempotencyKey);
  expect(writes[0]).not.toHaveProperty('email'); expect(state.errors).toEqual([]);
});

test('作者可感谢、跟帖和关闭新回应，原有公开回应保留', async ({ page }) => {
  const state = await fixture(page, { owner: true }); await page.goto(`/idea/${wish.id}`);
  const section = page.getByRole('region', { name: '站内回应' });
  await section.getByRole('button', { name: '感谢 · 有帮助', exact: true }).click();
  await expect(section.getByRole('button', { name: '已感谢 · 有帮助' })).toHaveAttribute('aria-pressed', 'true');
  await section.getByRole('button', { name: '跟帖', exact: true }).click();
  await section.getByLabel('回应 邻居小林').fill('谢谢，我会先准备书架');
  await section.getByRole('button', { name: '发送回应' }).click();
  await expect(section.getByRole('status')).toContainText('回应已送审');
  expect(state.calls.find(call => call.action === 'reply')?.parentId).toBe('first');
  await section.getByRole('button', { name: '关闭新回应' }).click();
  await expect(section.getByText('作者暂时关闭了新回应。')).toBeVisible();
  await expect(section.locator('.community-reply')).toHaveCount(1);
  await expect(section.getByRole('button', { name: '跟帖', exact: true })).toHaveCount(0);
  await section.getByRole('button', { name: '开放新回应' }).click();
  await expect(section.getByRole('button', { name: '写一条跟进' })).toBeVisible();
  expect(state.calls.filter(call => call.action === 'replySettings').map(call => call.enabled)).toEqual([false, true]);
});

test('举报弹窗键盘关闭返回触发器，提交真实确认', async ({ page }) => {
  const state = await fixture(page); await page.goto(`/idea/${wish.id}`);
  const trigger = page.getByRole('button', { name: '举报回应' }); await trigger.click();
  const dialog = page.getByRole('dialog', { name: '举报回应' }); await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(trigger).toBeFocused();
  await trigger.click(); await dialog.getByRole('textbox').fill('这条回应中包含骚扰内容'); await dialog.getByRole('button', { name: '提交举报' }).click();
  await expect(page.getByRole('button', { name: '举报已提交' })).toBeFocused();
  expect(state.calls.find(call => call.action === 'reportReply')).toMatchObject({ id: 'first', reason: '这条回应中包含骚扰内容' });
});

test('收到的提醒下架占位不泄露内容，打开目标只定位该页并可返回全部', async ({ page }) => {
  const state = await fixture(page); await page.goto('/my?view=responses');
  const inbox = page.getByRole('region', { name: '我的回应' });
  const hidden = inbox.locator('.community-notification').filter({ hasText: '这条回应已不可用' });
  await expect(hidden.getByRole('link')).toHaveCount(0); await expect(inbox).not.toContainText('@');
  await inbox.getByRole('link', { name: '查看回应' }).click();
  await expect(page).toHaveURL(new RegExp(`/idea/${wish.id}#reply-distant$`));
  await expect(page.locator('#reply-distant')).toBeInViewport();
  await expect(page.locator('.community-reply')).toHaveCount(2);
  const reads = state.calls.filter(call => call.action === 'replies'); expect(reads.length).toBeGreaterThan(0); expect(reads.every(call => call.focusId === 'distant' && !call.cursor)).toBe(true);
  expect(state.calls.some(call => call.action === 'readNotifications' && JSON.stringify(call.ids) === '["notice-first"]')).toBe(true);
  await page.getByRole('button', { name: '查看全部回应' }).click();
  await expect(page.locator('.community-reply')).toHaveCount(1); await expect(page.getByRole('button', { name: '查看更多回应' })).toBeVisible();
});

test('我的待审回应可撤回，未通过回应可申诉，页签保留 URL', async ({ page }) => {
  const state = await fixture(page); await page.goto('/my?view=responses&responses=sent');
  const own = page.locator('.community-own-replies');
  const pending = own.locator('article').filter({ hasText: '回应原文 pending-own' });
  await pending.getByRole('button', { name: '撤回回应' }).click(); await expect(pending).toContainText('已撤回');
  const rejected = own.locator('article').filter({ hasText: '回应原文 rejected-own' });
  await rejected.getByRole('button', { name: '申请复核' }).click();
  const dialog = page.getByRole('dialog', { name: '申请复核' }); await dialog.getByRole('textbox').fill('这是一条关于书屋的正常建议'); await dialog.getByRole('button', { name: '提交申诉' }).click();
  await expect(rejected.getByRole('button', { name: '申诉已提交' })).toBeVisible();
  expect(state.calls.find(call => call.action === 'appeal')).toMatchObject({ target: 'reply', id: 'rejected-own' });
  await page.getByRole('button', { name: '收到的回应' }).click(); await expect(page).toHaveURL(/responses=received/);
  await page.getByRole('button', { name: '全部标为已读' }).click(); await expect(page.locator('.community-notification.is-unread')).toHaveCount(0);
});

test('本人第 101 条回应可按需找回，不在初次读时扫描后页', async ({ page }) => {
  const state = await fixture(page, { ownCount: 101 }); await page.goto('/my?view=responses&responses=sent');
  await expect(page.locator('.community-own-replies article')).toHaveCount(100);
  expect(state.calls.filter(call => call.action === 'myReplies').every(call => !call.cursor)).toBe(true);
  await page.getByRole('button', { name: '查看更多回应与复核记录' }).click();
  await expect(page.locator('.community-own-replies article')).toHaveCount(101);
  expect(state.calls.filter(call => call.action === 'myReplies').at(-1)?.cursor).toBe('100');
});

test('账户验证状态和通知设置变化后，已打开的面板刷新真实偏好', async ({ page }) => {
  const state = await fixture(page); await page.goto('/my'); await page.locator('.my-account-settings > summary').click();
  await expect(page.getByRole('checkbox', { name: '新回应邮件提醒', exact: true })).toHaveCount(0);
  state.verifyExternally(); await page.evaluate(() => window.dispatchEvent(new Event('planet:community')));
  const choice = page.getByRole('checkbox', { name: '新回应邮件提醒', exact: true }); await expect(choice).toBeEnabled();
  state.subscribeExternally(); await page.evaluate(() => window.dispatchEvent(new Event('planet:community'))); await expect(choice).toBeChecked();
  await choice.click(); await expect(choice).not.toBeChecked();
  expect(state.calls.find(call => call.action === 'notificationPreferencesSet')?.enabled).toBe(false);
});

for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) test(`360px ${locale} 回应原文不翻译、输入可用且无横向溢出`, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 }); const state = await fixture(page, { owner: true }); await page.goto(`/idea/${wish.id}`);
  await page.locator('.language-switcher select').selectOption(locale);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('.community-reply-body').first()).toHaveText(reply('first').body);
  await page.locator('.community-write-prompt').click(); await page.locator('.community-composer textarea').fill('不变的中文原文');
  const submit = page.locator('.community-composer button[type=submit]'); await submit.scrollIntoViewIfNeeded(); await expect(submit).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.wish-replies').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath(`community-${locale}-360.png`) });
  expect(state.errors).toEqual([]);
});


for (const demoManagement of [false, true]) test(`开发演示权限 ${demoManagement}：示例回应需审核且愿望申诉结论可找回`, async ({ page }) => {
  const state = await fixture(page, { ownWishes: true, demoManagement }); await page.goto('/my');
  const removed = page.locator('.my-ideas article').filter({ hasText: '等待复核的愿望' });
  await expect(removed).toContainText('申诉已处理'); await expect(removed).toContainText('已复核，内容仍涉及隐私，请修改。');
  const button = page.getByRole('button', { name: '添加示例回应' });
  if (!demoManagement) { await expect(button).toHaveCount(0); return; }
  await button.click(); await expect(page.getByRole('button', { name: '示例回应已送审' })).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('示例回应已送审，通过模拟审核后才会产生站内提醒。');
  expect(state.calls.filter(call => call.action === 'demoReply')).toHaveLength(1);
});
