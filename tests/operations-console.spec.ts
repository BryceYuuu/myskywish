import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import type { OperationsAsset, OperationsScene, OperationsUser } from '../src/lib/operations-types';

test.use({ reducedMotion: 'reduce' });
const now = '2026-10-13T04:00:00.000Z';
const artwork = '/assets/cities/hangzhou.webp';
const asset = (id: string, extra: Partial<OperationsAsset> = {}): OperationsAsset => ({ id, label: `测试素材 ${id}`, source: '受控测试原创素材', src: artwork, width: 1672, height: 941, bytes: 102400, mime: 'image/webp', builtin: false, active: true, references: [], createdAt: now, revision: 1, ...extra });
async function fixture(page: Page, options: { admin?: boolean; conflict?: boolean } = {}) {
  const state = {
    scene: { id: 'hangzhou', label: '杭州', revision: 3, defaults: { nightAssetId: 'night-default', dayAssetId: 'day-default', theme: 'original', motionIntensity: 1, startsAt: null, endsAt: null }, draft: null, published: null, publishedAt: null } as OperationsScene,
    users: [
      { id: 'current-admin', emailVerified: true, admin: true, isSelf: true, example: false, createdAt: now, ideas: 2, replies: 1, suspended: false, suspendedUntil: null, reason: '', revision: 1 },
      { id: 'anonymous-test-author', emailVerified: false, admin: false, isSelf: false, example: true, createdAt: now, ideas: 4, replies: 2, suspended: false, suspendedUntil: null, reason: '', revision: 6 },
    ] as OperationsUser[],
    assets: [asset('night-default', { builtin: true }), asset('day-default', { builtin: true }), asset('referenced', { references: ['hangzhou:published:night'] }), asset('uploaded-ready')],
    posts: [] as Record<string, unknown>[], reads: [] as string[], uploads: [] as string[], errors: [] as string[], conflictSent: false,
  };
  page.on('pageerror', error => state.errors.push(error.message));
  await page.route('**/api/app*', async route => {
    expect(route.request().method()).toBe('GET');
    const action = new URL(route.request().url()).searchParams.get('action');
    await route.fulfill({ json: action === 'session' ? { mode: 'live', authenticated: true, emailVerified: true, admin: options.admin !== false, mailAvailable: false, authEmailAvailable: false, demoAdminAvailable: false } : action === 'notifications' ? { items: [], nextCursor: null, unreadCount: 0 } : action === 'notificationPreferences' ? { emailNotifications: false, emailAvailable: false, emailVerified: true } : [] });
  });
  await page.route('**/api/operations**', async route => {
    const request = route.request();
    if (new URL(request.url()).pathname === '/api/operations/quota') {
      expect(request.method()).toBe('GET');
      state.reads.push('quota');
      await route.fulfill({ json: { status: 'fresh', level: 70, updatedAt: now, items: [{ label: '每日发信', percent: 78 }], missing: ['月活跃用户'] } });
      return;
    }
    if (new URL(request.url()).pathname === '/api/operations/upload') { expect(request.method()).toBe('POST'); state.uploads.push(request.postData() ?? ''); const uploaded = asset('new-upload', { label: '新素材' }); state.assets.push(uploaded); await route.fulfill({ json: uploaded }); return; }
    const input = request.method() === 'GET' ? JSON.parse(new URL(request.url()).searchParams.get('data') ?? '{}') : request.postDataJSON();
    const action = request.method() === 'GET' ? new URL(request.url()).searchParams.get('action')! : input.action;
    if (request.method() === 'GET') state.reads.push(action); else { expect(request.headers()['x-requested-with']).toBe('inspiration-planet'); state.posts.push(input); }
    let result: unknown;
    if (action === 'overview') result = { mode: 'live', asOf: now, timeZone: 'Asia/Shanghai', scopeNote: '受控真实计数测试', counts: { users: 12, suspendedUsers: 1, ideas: 9, publishedIdeas: 7, pendingIdeas: 2, replies: 15, pendingReplies: 3, pendingReports: 2, pendingAppeals: 1, unreadNotifications: 4, assets: 4, sampleIdeas: 2 }, days: Array.from({ length: 7 }, (_, i) => ({ date: `2026-10-${String(i + 7).padStart(2, '0')}`, ideas: i, replies: 2 * i, users: i % 3 })) };
    else if (action === 'scenes') result = [state.scene];
    else if (action === 'publicScenes') result = { mode: 'live', asOf: now, nextChangeAt: null, scenes: state.scene.published ? [{ id: state.scene.id, theme: state.scene.published.theme, revision: state.scene.revision, nightSrc: artwork, daySrc: artwork, motionIntensity: state.scene.published.motionIntensity }] : [] };
    else if (action === 'assets') result = { items: input.cursor ? state.assets.slice(3) : state.assets.slice(0, 3), nextCursor: input.cursor ? null : '3' };
    else if (action === 'users') result = { items: input.cursor ? state.users.slice(1) : state.users.slice(0, 1), nextCursor: input.cursor ? null : '1' };
    else if (action === 'audits') result = { items: [{ id: 'audit', actorId: 'admin-safe-id', action: 'sceneDraft', targetId: 'hangzhou', reason: '', createdAt: now }], nextCursor: null };
    else if (action === 'readiness') result = { mode: 'live', checkedAt: now, configured: false, services: [{ id: 'supabase', status: 'missing', missing: ['SUPABASE_URL', 'SUPABASE_SECRET_KEY'], issues: [], connectivity: 'unverified' }, { id: 'notifications', status: 'configured', missing: [], issues: [], connectivity: 'unverified', delivery: 'unverified' }], expectedMigrations: ['202610130008_operations.sql'] };
    else if (action === 'sceneDraft') {
      if (options.conflict && !state.conflictSent) { state.conflictSent = true; state.scene = { ...state.scene, revision: 7, draft: { ...state.scene.defaults, theme: 'cool' } }; await route.fulfill({ status: 409, json: { error: '配置已更新，请重新加载' } }); return; }
      expect(input.expectedRevision).toBe(state.scene.revision); state.scene = { ...state.scene, revision: state.scene.revision + 1, draft: input.settings }; result = state.scene;
    } else if (action === 'scenePublish') { expect(input.expectedRevision).toBe(state.scene.revision); expect(state.scene.draft).toBeTruthy(); state.scene = { ...state.scene, revision: state.scene.revision + 1, published: state.scene.draft, draft: null, publishedAt: now }; result = state.scene; }
    else if (action === 'sceneReset') { expect(input.expectedRevision).toBe(state.scene.revision); state.scene = { ...state.scene, revision: state.scene.revision + 1, draft: null, published: null, publishedAt: null }; result = state.scene; }
    else if (action === 'userStatus') { const old = state.users.find(user => user.id === input.id)!; expect(old.admin || old.isSelf).toBe(false); expect(input.expectedRevision).toBe(old.revision); Object.assign(old, { suspended: input.suspended, suspendedUntil: input.until, reason: input.reason, revision: old.revision + 1 }); result = old; }
    else if (action === 'assetStatus') { const old = state.assets.find(item => item.id === input.id)!; expect(old.references).toEqual([]); expect(old.builtin).toBe(false); expect(input.expectedRevision).toBe(old.revision); Object.assign(old, { active: input.active, revision: old.revision + 1 }); result = old; }
    else if (action === 'assetDelete') { const old = state.assets.find(item => item.id === input.id)!; expect(old.references).toEqual([]); expect(old.builtin).toBe(false); state.assets = state.assets.filter(item => item.id !== input.id); result = {}; }
    else throw new Error(`Unmocked operations action: ${action}`);
    await route.fulfill({ json: result });
  });
  return state;
}
const nav = (page: Page) => page.locator('.ops-nav');
const screenshotDir = 'docs/screenshots/operations';

test('未授权身份不能读取运营接口，默认概览展示真实计数和日志', async ({ page }) => {
  const denied = await fixture(page, { admin: false }); await page.goto('/admin'); await expect(page.getByText('此处只向授权审核人员开放')).toBeVisible(); expect(denied.reads).toEqual([]);
});

test('默认概览、六个导航和真实每日数据可读', async ({ page }) => {
  const state = await fixture(page); await page.goto('/admin'); await expect(page.getByTestId('operations-console')).toHaveAttribute('data-section', 'overview');
  const warning = page.getByTestId('ops-quota');
  await expect(warning.locator('summary')).toContainText('用量预警 · 70%');
  await warning.locator('summary').click();
  await expect(warning.getByLabel('每日发信')).toHaveAttribute('value', '78');
  await expect(warning).toContainText('未接入 · 月活跃用户');
  await expect(nav(page).getByRole('button')).toHaveCount(6); await expect(page.locator('.ops-stats button').first()).toContainText('7'); await expect(page.locator('.ops-stats button').nth(1)).toContainText('5');
  await page.getByText('查看每日数据', { exact: true }).click(); await expect(page.locator('.ops-table tbody tr')).toHaveCount(7);
  await page.getByText('运营操作记录', { exact: true }).click(); await expect(page.locator('.ops-audit')).toContainText('admin-safe-id');
  await mkdir(screenshotDir, { recursive: true }); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.screenshot({ path: `${screenshotDir}/overview-desktop.png`, fullPage: true }); expect(state.errors).toEqual([]);
});

test('场景保存、定时发布和恢复默认使用真实版本，预览与已发布状态分开', async ({ page }) => {
  const state = await fixture(page); await page.goto('/admin?section=scenes'); await expect(page.getByTestId('scene-draft-preview').locator('img')).toHaveAttribute('src', artwork);
  await expect(page.getByLabel('夜晚素材')).toContainText('测试素材 uploaded-ready'); await expect(page.getByRole('button', { name: '发布配置', exact: true })).toBeDisabled();
  await page.getByLabel('夜晚素材').selectOption('uploaded-ready'); await page.getByLabel('画面色调').selectOption('warm'); await page.getByLabel('动态强度').fill('0.35');
  await page.getByText('定时启用（可选）', { exact: true }).click(); await page.getByLabel('开始时间（当地时间）').fill('2026-11-01T09:00'); await page.getByLabel('结束时间（当地时间）').fill('2026-11-30T09:00');
  await page.getByRole('button', { name: '保存草稿', exact: true }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('草稿已保存');
  expect(state.posts[0]).toMatchObject({ action: 'sceneDraft', expectedRevision: 3, settings: { nightAssetId: 'uploaded-ready', theme: 'warm', motionIntensity: 0.35 } }); expect(state.posts[0].settings).toHaveProperty('startsAt');
  await expect(page.getByTestId('scene-draft-preview')).toHaveAttribute('data-theme', 'warm'); await page.getByRole('button', { name: '发布配置', exact: true }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('下次进入场景时生效'); expect(state.posts[1]).toMatchObject({ action: 'scenePublish', expectedRevision: 4 });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.screenshot({ path: `${screenshotDir}/scenes-desktop.png`, fullPage: true });
  await page.getByRole('button', { name: '恢复默认', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: '确认恢复默认' }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('已恢复默认'); expect(state.posts[2]).toMatchObject({ action: 'sceneReset', expectedRevision: 5 }); expect(state.errors).toEqual([]);
});

test('并发冲突不丢本地输入，显式载入最新版本后才能再次保存', async ({ page }) => {
  const state = await fixture(page, { conflict: true }); await page.goto('/admin?section=scenes'); await page.getByLabel('画面色调').selectOption('warm'); await page.getByLabel('动态强度').fill('0.25'); await page.getByRole('button', { name: '保存草稿', exact: true }).click();
  await expect(page.locator('.ops-feedback[role=alert]')).toContainText('配置已更新'); await expect(page.getByLabel('画面色调')).toHaveValue('warm'); await expect(page.getByRole('button', { name: '保存草稿', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '保留输入并载入最新版本' }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('保留输入'); await expect(page.getByLabel('画面色调')).toHaveValue('warm'); await expect(page.getByLabel('动态强度')).toHaveValue('0.25');
  await expect(page.locator('.ops-scene-state')).toContainText('7'); await page.getByRole('button', { name: '保存草稿', exact: true }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('草稿已保存'); expect(state.posts.at(-1)).toMatchObject({ expectedRevision: 7, settings: { theme: 'warm', motionIntensity: 0.25 } }); expect(state.errors).toEqual([]);
});

test('用户分页、账号保护、限时停用与恢复有完整反馈', async ({ page }) => {
  const state = await fixture(page); await page.goto('/admin?section=users'); await expect(page.locator('.ops-user').first().getByRole('button')).toBeDisabled();
  await page.getByRole('button', { name: '加载更多用户' }).click(); const row = page.locator('.ops-user').filter({ hasText: 'anonymous-test-author' }); await row.getByRole('button', { name: '停用', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByLabel('说明（可选）').fill('受控测试暂停'); await dialog.getByRole('button', { name: '确认停用', exact: true }).click(); await expect(row).toContainText('停用至');
  expect(state.posts[0]).toMatchObject({ action: 'userStatus', id: 'anonymous-test-author', suspended: true, reason: '受控测试暂停', expectedRevision: 6 }); expect(Date.parse(String(state.posts[0].until))).toBeGreaterThan(Date.now());
  await row.getByRole('button', { name: '恢复使用' }).click(); await dialog.getByRole('button', { name: '确认恢复', exact: true }).click(); await expect(row).toContainText('正常'); expect(state.posts[1]).toMatchObject({ suspended: false, until: null, expectedRevision: 7 }); expect(state.errors).toEqual([]);
});

test('上传必填来源、名称与后端上限一致；引用保护和分页状态管理有效', async ({ page }) => {
  const state = await fixture(page); await page.goto('/admin?section=assets'); const referenced = page.getByTestId('operations-asset').filter({ hasText: '测试素材 referenced' }); await expect(referenced.getByRole('button', { name: '停用素材' })).toBeDisabled(); await expect(referenced.getByRole('button', { name: '删除素材 测试素材 referenced' })).toBeDisabled();
  await page.getByRole('button', { name: '加载更多素材' }).click(); const free = page.getByTestId('operations-asset').filter({ hasText: '测试素材 uploaded-ready' }); await free.getByRole('button', { name: '停用素材' }).click(); await expect(free.getByRole('button', { name: '启用素材' })).toBeVisible(); await expect(free.locator('img')).toHaveCount(0); await expect(free.locator('.ops-asset-inactive')).toContainText('已停用');
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.screenshot({ path: `${screenshotDir}/assets-desktop.png`, fullPage: true });
  await page.getByRole('button', { name: '上传素材', exact: true }).click(); const dialog = page.getByRole('dialog'); await dialog.getByLabel('选择图片').setInputFiles({ name: 'a'.repeat(92) + '.png', mimeType: 'image/png', buffer: Buffer.from('controlled image handled by fixture only') }); await expect(dialog.getByLabel('素材名称')).toHaveAttribute('maxlength', '80'); await expect(dialog.getByLabel('素材名称')).toHaveValue('a'.repeat(80)); await expect(dialog.getByRole('button', { name: '确认上传' })).toBeDisabled(); await dialog.getByLabel('来源与使用许可').fill('测试原创，仅供受控验证使用'); await dialog.getByRole('button', { name: '确认上传' }).click(); await expect(page.locator('.ops-feedback[role=status]')).toContainText('素材已上传'); expect(state.uploads[0]).toContain('测试原创，仅供受控验证使用'); await expect(page.getByTestId('operations-asset').filter({ hasText: '新素材' })).toBeVisible(); expect(state.errors).toEqual([]);
});

test('服务配置与真实联通分开显示，界面不接收或暴露密钥值', async ({ page }) => {
  const state = await fixture(page); await page.goto('/admin?section=services'); await expect(page.getByRole('heading', { name: '服务待配置，真实联调尚未完成' })).toBeVisible(); await expect(page.getByTestId('service-supabase')).toContainText('SUPABASE_SECRET_KEY'); await expect(page.getByTestId('service-notifications')).toContainText('配置齐全'); await expect(page.getByTestId('service-notifications')).toContainText('邮件送达：未验证'); await expect(page.locator('.ops-panel input')).toHaveCount(0); await page.screenshot({ path: `${screenshotDir}/services-desktop.png`, fullPage: true }); expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
});

test('390 像素四语导航和场景表单可达，没有横向溢出', async ({ page }) => {
  const state = await fixture(page); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/admin?section=scenes'); await expect(page.getByTestId('scene-draft-preview')).toBeVisible();
  for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja']) {
    await page.locator('.language-switcher select').selectOption(locale); await expect(page.locator('html')).toHaveAttribute('lang', locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await expect(nav(page).getByRole('button')).toHaveCount(6); const bounds = await nav(page).boundingBox(); expect(bounds!.x).toBeGreaterThanOrEqual(0); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(391);
    await page.locator('.ops-scene-form button[type=submit]').scrollIntoViewIfNeeded(); await expect(page.locator('.ops-scene-form button[type=submit]')).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `${screenshotDir}/scenes-mobile-${locale}.png`, fullPage: true });
  }
  expect(state.posts).toEqual([]); expect(state.errors).toEqual([]);
});

test('离开未保存场景会确认，取消离开保留输入', async ({ page }) => {
  await fixture(page); await page.goto('/admin?section=scenes'); await page.getByLabel('画面色调').selectOption('warm'); await nav(page).getByRole('button', { name: '用户', exact: true }).click(); await expect(page.getByRole('dialog', { name: '放弃尚未保存的更改？' })).toBeVisible(); await page.getByRole('button', { name: '继续编辑' }).click(); await expect(page.getByLabel('画面色调')).toHaveValue('warm'); await nav(page).getByRole('button', { name: '用户', exact: true }).click(); await page.getByRole('button', { name: '放弃更改并继续' }).click(); await expect(page.getByTestId('operations-console')).toHaveAttribute('data-section', 'users');
});
