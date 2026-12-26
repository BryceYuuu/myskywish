import { expect, test, type Page } from '@playwright/test';
import type { AdminReview, MachineReview } from '../src/lib/community-types';
import { sampleWish } from './helpers/globe';

test.use({ reducedMotion: 'reduce' });
const now = '2026-10-12T08:00:00.000Z';
const machine: MachineReview = { engine: 'unavailable', mode: 'shadow', decision: 'review', reason: '机审未配置或配置不完整，内容交由人工审核。', categories: [], checkedAt: now };
const wish = (id: string, status: 'pending' | 'approved' | 'removed' | 'withdrawn' = 'pending') => ({ ...sampleWish(id), body: `受控测试愿望 ${id}：希望邻居可以一起分享书籍与生活经验。`, status, revision: 3, createdAt: now, machineReview: machine });
function fixture(): AdminReview {
  return {
    ideas: [wish('admin-test-wish'), wish('admin-hidden', 'removed'), wish('admin-public', 'approved'), wish('admin-withdrawn', 'withdrawn')],
    replies: [{ id: 'admin-test-reply', revision: 2, ideaId: 'admin-public', parentId: 'parent-reply', body: '受控回复：我们可以先约一次社区读书会。', nickname: '一位点灯的人', isAuthor: false, isMine: false, helpful: false, status: 'pending', createdAt: now, example: true, machineReview: { ...machine, engine: 'openai', categories: ['harassment'], reason: '机审检测到风险信号，请结合上下文人工复核。' }, context: { revision: 2, body: '受控回复：我们可以先约一次社区读书会。', ideaId: 'admin-public', ideaBody: '原始愿望上下文，仅用于测试。', parentBody: '上一级回复上下文，仅用于测试。', status: 'pending' } }],
    reports: [{ id: 'admin-report', target: 'idea', targetId: 'admin-public', reason: '请检查这条测试内容的公开范围。', status: 'pending', createdAt: now, context: { revision: 3, body: wish('admin-public').body, ideaId: 'admin-public', status: 'approved' } }],
    appeals: [{ id: 'admin-appeal', target: 'idea', targetId: 'admin-hidden', reason: '我补充了说明，希望重新核实这条测试内容。', status: 'pending', createdAt: now, context: { revision: 3, body: wish('admin-hidden').body, ideaId: 'admin-hidden', status: 'removed' } }],
    audits: [{ id: 'prior-audit', target: 'idea', targetId: 'admin-hidden', decision: 'remove', reason: '之前的人工处理说明。', createdAt: now }],
    engine: { configured: false, mode: 'shadow', provider: '本地规则', message: machine.reason }, nextCursor: '100',
  };
}
async function mockAdmin(page: Page, options: { admin?: boolean; conflict?: boolean } = {}) {
  const data = fixture(); const posts: Record<string, unknown>[] = [], errors: string[] = []; let reads = 0;
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/app*', async route => {
    const request = route.request(), url = new URL(request.url());
    const input = request.method() === 'GET' ? JSON.parse(url.searchParams.get('data') ?? '{}') : request.postDataJSON();
    const action = request.method() === 'GET' ? url.searchParams.get('action') : input.action;
    let result: unknown = {};
    if (action === 'session') result = { mode: 'live', authenticated: true, emailVerified: true, admin: options.admin !== false, mailAvailable: false, demoAdminAvailable: false };
    else if (action === 'adminReview') {
      expect(request.method()).toBe('GET'); expect(options.admin).not.toBe(false); reads++;
      if (input.cursor) result = { ...data, ideas: [data.ideas[0], wish('older-test-wish')], replies: [], reports: [], appeals: [], audits: [], nextCursor: null };
      else result = data;
    } else if (action === 'review') {
      // This POST is fulfilled entirely in memory. No request reaches the server.
      expect(request.method()).toBe('POST'); posts.push(input);
      if (options.conflict) { await route.fulfill({ status: 409, json: { error: '内容已更新，请重新加载审核队列' } }); return; }
      const content = input.target === 'idea' ? data.ideas.find(row => row.id === input.id) : input.target === 'reply' ? data.replies.find(row => row.id === input.id) : undefined;
      if (content) { expect(input.expectedRevision).toBe(content.revision); content.revision!++; content.status = input.decision === 'approve' ? 'approved' : input.decision === 'remove' ? 'removed' : 'rejected'; }
      else if (input.target === 'report') data.reports.find(row => row.id === input.id)!.status = 'resolved';
      else if (input.target === 'appeal') data.appeals.find(row => row.id === input.id)!.status = 'resolved';
      data.audits.unshift({ id: `audit-${posts.length}`, target: String(input.target), targetId: String(input.id), decision: String(input.decision), reason: String(input.reason), createdAt: now });
      for (const report of data.reports) if (report.targetId === content?.id && report.context) { report.context.status = content.status; report.context.revision = content.revision; }
    } else if (action === 'notifications') result = { items: [], nextCursor: null, unreadCount: 0 };
    else if (action === 'notificationPreferences') result = { emailNotifications: false, emailAvailable: false, emailVerified: true };
    else if (['mine', 'contacts', 'myReplies', 'myAppeals'].includes(String(action))) result = [];
    else expect(request.method()).toBe('GET');
    await route.fulfill({ status: 200, json: result });
  });
  return { data, posts, errors, reads: () => reads };
}
const queue = (page: Page, name: string) => page.locator('.review-queues').getByRole('button', { name: new RegExp(name) });

test('DeepSeek 风险优先区分风险与服务异常，保留历史机审来源', async ({ page }) => {
  const state = await mockAdmin(page);
  state.data.engine = { configured: true, mode: 'enforce', provider: 'DeepSeek · deepseek-flash', message: '低风险内容可自动公开' };
  state.data.ideas.push({
    ...wish('risk-record'), createdAt: '2026-10-12T08:10:00.000Z',
    machineReview: { ...machine, engine: 'deepseek', categories: ['fraud'], reason: '请人工复核' },
  });
  await page.goto('/admin?section=review');
  await expect(page.locator('.review-service')).toContainText('DeepSeek');
  await page.getByLabel('排序方式').selectOption('risk');
  const rows = page.getByTestId('review-row');
  await expect(rows.first()).toHaveAttribute('data-record-id', 'risk-record');
  await expect(rows.first()).toHaveAttribute('data-risk', 'true');
  await expect(rows.last()).toHaveAttribute('data-risk', 'false');
  const card = page.getByRole('region', { name: '机审参考' });
  await expect(card).toContainText('DeepSeek');
  await expect(card).toContainText('诈骗风险');
  await queue(page, '回复').click();
  await expect(card).toContainText('OpenAI');
  expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
});

test('DeepSeek 建议模式展示模型、调用上限与人工确认，不提供密钥输入框', async ({ page }) => {
  const state = await mockAdmin(page);
  let provider = 'DeepSeek · deepseek-flash';
  await page.route('**/api/operations?action=readiness*', route => route.fulfill({ json: {
    mode: 'live', checkedAt: now, configured: true, expectedMigrations: [],
    moderation: { configured: true, mode: 'shadow', provider, message: '机审仅提供建议。' },
    services: [{ id: 'moderation', status: 'configured', missing: [], issues: [], connectivity: 'unverified' }],
  } }));
  await page.goto('/admin?section=services');
  const item = page.getByTestId('service-moderation');
  await expect(item.getByRole('heading')).toContainText('DeepSeek · deepseek-flash');
  await expect(item).toContainText('机审建议 · 人工确认');
  await item.locator('summary').click();
  for (const key of ['DEEPSEEK_API_KEY', 'DEEPSEEK_DAILY_LIMIT', 'DEEPSEEK_MONTHLY_LIMIT', 'MODERATION_MODE=enforce']) {
    await expect(item.getByText(key, { exact: true })).toBeVisible();
  }
  await expect(item).not.toContainText('OPENAI_API_KEY');
  await expect(item.locator('input')).toHaveCount(0);
  provider = 'OpenAI moderation';
  await page.reload();
  await expect(item.getByRole('heading')).toContainText('OpenAI');
  await expect(item).toContainText('OPENAI_API_KEY');
  await expect(item).not.toContainText('DEEPSEEK_API_KEY');
  expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
});

test('正式身份无审核权限时没有模拟管理员入口，也不读取审核数据', async ({ page }) => {
  const state = await mockAdmin(page, { admin: false }); await page.goto('/admin?section=review');
  await expect(page.getByRole('heading', { name: '此处只向授权审核人员开放' })).toBeVisible();
  await expect(page.getByRole('button', { name: '开启模拟审核' })).toHaveCount(0);
  expect(state.reads()).toBe(0); expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
});

test('审核说明可留空且提交所见版本，真实空说明进入操作历史', async ({ page }) => {
  const state = await mockAdmin(page); await page.goto('/admin?section=review');
  const panel = page.getByTestId('review-detail');
  await expect(panel).toContainText('受控测试愿望 admin-test-wish');
  await expect(page.getByText('人工审核模式', { exact: true })).toBeVisible();
  await expect(panel).toContainText('选填 · 0–500 字');
  await expect(panel.getByRole('textbox')).toHaveValue('');
  await panel.getByRole('button', { name: '通过并公开', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '审核结果已保存' })).toBeVisible();
  expect(state.posts[0]).toMatchObject({ target: 'idea', id: 'admin-test-wish', expectedRevision: 3, reason: '' });
  await queue(page, '操作记录').click(); await expect(page.getByTestId('review-row').first()).toContainText('未填写补充说明');
  await expect(page.getByTestId('review-detail')).toContainText('人工通过');
  await expect(page.getByTestId('review-detail')).not.toContainText('内容符合社区规则');
  expect(state.errors).toEqual([]);
});

test('键盘可读回复与父上下文，举报隐藏和结案是两个明确动作', async ({ page }) => {
  const state = await mockAdmin(page); await page.goto('/admin?section=review');
  await queue(page, '回复').click(); const row = page.getByTestId('review-row').first(); await row.focus(); await page.keyboard.press('Enter');
  const panel = page.getByTestId('review-detail'); await expect(panel).toBeFocused();
  await expect(panel).toContainText('原始愿望上下文'); await expect(panel).toContainText('上一级回复上下文'); await expect(panel).toContainText('机审建议复核');
  await queue(page, '举报').click(); await page.getByLabel('审核说明', { exact: false }).fill('已核实，先隐藏以保护内容当事人。');
  await panel.getByRole('button', { name: '隐藏相关内容' }).click();
  await expect(page.getByRole('status').filter({ hasText: '举报仍待结案' })).toBeVisible();
  expect(state.posts).toHaveLength(1); expect(state.posts[0]).toMatchObject({ target: 'idea', id: 'admin-public', expectedRevision: 3, decision: 'remove' });
  await expect(panel.getByRole('button', { name: '完成处理并结案' })).toBeVisible();
  await panel.getByRole('button', { name: '完成处理并结案' }).click();
  await expect.poll(() => state.posts.length).toBe(2); expect(state.posts[1]).toMatchObject({ target: 'report', id: 'admin-report', decision: 'resolve' });
  expect(state.errors).toEqual([]);
});

test('驳回可不填说明，回复人工通过也接受一个字的可选说明', async ({ page }) => {
  const state = await mockAdmin(page); await page.goto('/admin?section=review');
  const panel = page.getByTestId('review-detail');
  await panel.getByRole('button', { name: '暂不通过', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '审核结果已保存' })).toBeVisible();
  expect(state.posts[0]).toMatchObject({ target: 'idea', id: 'admin-test-wish', decision: 'reject', reason: '', expectedRevision: 3 });
  await queue(page, '操作记录').click();
  await expect(page.getByTestId('review-row').first()).toContainText('未填写补充说明');
  await queue(page, '回复').click();
  await page.getByLabel('审核说明', { exact: false }).fill('好');
  await panel.getByRole('button', { name: '通过并公开', exact: true }).click();
  await expect.poll(() => state.posts.length).toBe(2);
  expect(state.posts[1]).toMatchObject({ target: 'reply', id: 'admin-test-reply', decision: 'approve', reason: '好', expectedRevision: 2 });
  expect(state.errors).toEqual([]);
});

test('人工恢复后保留真实AI检查卡，但公开状态不推断AI最终批准', async ({ page }) => {
  const state = await mockAdmin(page);
  state.data.ideas[2].machineReview = { ...machine, engine: 'openai', mode: 'enforce', decision: 'approve', reason: '机审未检测到明显风险，符合低风险自动公开条件。' };
  await page.goto('/admin?section=review');
  await page.getByLabel('审核状态', { exact: true }).selectOption('approved');
  await page.getByRole('searchbox', { name: '搜索审核队列' }).fill('admin-public');
  const panel = page.getByTestId('review-detail');
  await expect(panel.locator('.review-status')).toHaveText('已公开');
  await expect(panel.getByRole('region', { name: '机审参考' })).toContainText('AI 检查未见明显风险');
  await panel.getByRole('button', { name: '隐藏内容', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '审核结果已保存' })).toBeVisible();
  await page.getByLabel('审核状态', { exact: true }).selectOption('removed');
  await panel.getByRole('button', { name: '恢复公开', exact: true }).click();
  await expect.poll(() => state.posts.length).toBe(2);
  await page.getByLabel('审核状态', { exact: true }).selectOption('approved');
  await expect(panel.locator('.review-status')).toHaveText('已公开');
  await expect(panel).toContainText('AI 检查未见明显风险');
  await expect(panel).not.toContainText('AI 自动通过');
  expect(state.posts[1]).toMatchObject({ decision: 'approve', reason: '', expectedRevision: 4 });
  expect(state.errors).toEqual([]);
});

test('可以加载更早记录并搜索，版本冲突保留人工说明且不显示成功', async ({ page }) => {
  const state = await mockAdmin(page, { conflict: true }); await page.goto('/admin?section=review');
  await page.getByRole('button', { name: '加载更早的记录' }).click();
  await expect(page.getByRole('button', { name: '加载更早的记录' })).toHaveCount(0);
  await page.getByRole('searchbox', { name: '搜索审核队列' }).fill('older-test-wish');
  const panel = page.getByTestId('review-detail'); await expect(panel).toContainText('older-test-wish');
  await page.getByLabel('审核说明', { exact: false }).fill('已经核实这条更早的内容。');
  await panel.getByRole('button', { name: '通过并公开' }).click();
  await expect(page.getByRole('alert').filter({ hasText: '内容已更新' })).toBeVisible();
  await expect(page.getByLabel('审核说明', { exact: false })).toHaveValue('已经核实这条更早的内容。');
  await expect(page.getByRole('status').filter({ hasText: '审核结果已保存' })).toHaveCount(0);
  expect(state.posts).toHaveLength(1); expect(state.posts[0].expectedRevision).toBe(3); expect(state.errors).toEqual([]);
});

for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
  test(`审核台360px-${locale}在减少动态下可读且无横向溢出`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript(value => localStorage.setItem('planet-locale', value), locale);
    const state = await mockAdmin(page); await page.goto('/admin?section=review'); await expect(page.getByTestId('review-detail')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.locator('.review-queues button')).toHaveCount(5);
    const actions = await page.locator('.review-actions button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
    expect(actions.every(height => height >= 44)).toBe(true);
    await page.locator('.review-queues button').nth(1).click(); await expect(page.getByTestId('review-detail')).toContainText('受控回复');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
  });
}


test('夜色审核台的标题、正文和状态标签对比度至少4.5', async ({ page }) => {
  await mockAdmin(page); await page.goto('/admin?section=review');
  await expect(page.getByTestId('review-detail')).toBeVisible();
  // Read the actual cascade, compositing every translucent ancestor over the
  // browser's white canvas. This catches text that blends into its shell.
  const contrast = async () => page.locator('.review-heading h1, .review-detail-heading h2, .review-body, .review-caption, .review-status, .review-content-label, .review-context p, .review-machine small').evaluateAll(nodes => {
    const rgba = (value: string) => {
      const channels = value.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
      return [channels[0], channels[1], channels[2], channels[3] ?? 1];
    };
    const composite = (top: number[], bottom: number[]) => top.slice(0, 3).map((v, i) => v * top[3] + bottom[i] * (1 - top[3]));
    const luminance = (rgb: number[]) => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    return nodes.map(node => {
      const ancestry: Element[] = []; for (let current: Element | null = node; current; current = current.parentElement) ancestry.unshift(current);
      let bg = [255, 255, 255];
      for (const ancestor of ancestry) bg = composite(rgba(getComputedStyle(ancestor).backgroundColor), bg);
      const foreground = composite(rgba(getComputedStyle(node).color), bg), a = luminance(foreground), b = luminance(bg);
      return { text: node.textContent?.slice(0, 45), ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
    });
  });
  for (const result of await contrast()) expect(result.ratio, result.text).toBeGreaterThanOrEqual(4.5);
  await queue(page, '回复').click();
  for (const result of await contrast()) expect(result.ratio, result.text).toBeGreaterThanOrEqual(4.5);
});

test('风险优先与时间排序只调整显示，处理后自动接续，备注随记录隔离', async ({ page }) => {
  const state = await mockAdmin(page);
  const flagged = { ...wish('risk-priority'), createdAt: '2026-10-13T07:00:00.000Z',
    machineReview: { ...machine, engine: 'rules' as const, categories: ['personal-data'], reason: '请人工核对' } };
  state.data.ideas.unshift(flagged);
  await page.goto('/admin?section=review');
  const detail = page.getByTestId('review-detail');
  await expect(detail).toContainText('admin-test-wish');
  await page.getByLabel('审核说明', { exact: false }).fill('只属于第一条');
  await page.getByRole('button', { name: '下一条', exact: true }).click();
  await expect(detail).toContainText('risk-priority');
  await expect(detail.getByRole('textbox')).toHaveValue('');
  await page.getByLabel('排序方式').selectOption('risk');
  await expect(page.getByTestId('review-row').first()).toHaveAttribute('data-record-id','risk-priority');
  const q = page.getByRole('searchbox');
  await q.fill('可能包含个人信息');
  await expect(page.getByTestId('review-row')).toHaveCount(1);
  await q.clear();
  expect(state.posts).toEqual([]);
  await detail.getByRole('button', { name: '暂不通过' }).click();
  await expect(detail).toContainText('admin-test-wish');
  await expect(detail.getByRole('textbox')).toHaveValue('只属于第一条');
  expect(state.posts).toHaveLength(1);
  expect(state.posts[0]).toMatchObject({id:'risk-priority', reason:'', expectedRevision:3});
});

test('概览的直达链接选择具体待办，历史机审模式不影响公开筛选', async ({ page }) => {
  const state = await mockAdmin(page);
  await page.goto('/admin?section=review&queue=replies');
  await expect(page.getByTestId('review-detail')).toContainText('受控回复');
  await page.goto('/admin?section=review&queue=ideas&status=approved');
  await expect(page.getByLabel('审核状态')).toHaveValue('approved');
  await expect(page.getByTestId('review-detail')).toContainText('admin-public');
  expect(state.posts).toEqual([]);
});
