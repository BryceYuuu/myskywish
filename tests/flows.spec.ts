import { test, expect, type Page } from '@playwright/test';

test.use({ channel: 'chrome', launchOptions: { args: ['--enable-unsafe-swiftshader'] }, viewport: { width: 1440, height: 1000 } });

async function openPublish(page: Page) {
  await page.goto('/my');
  await page.getByRole('button', { name: '放飞一个想法' }).click();
  return page.getByRole('dialog', { name: '放飞一个想法' });
}

test('匿名发布、模拟审核、重新审核与撤回形成完整闭环', async ({ page }) => {
  const dialog = await openPublish(page);
  await dialog.getByText('需求', { exact: true }).click();
  await expect(dialog.getByRole('radio', { name: '我遇到一个问题' })).toBeChecked();
  await dialog.getByLabel('写下你的想法').fill('每个月整理报销票据都要重复填好多遍，希望有人把这件事做简单。');
  await expect(dialog.getByRole('button', { name: /工作.*修改/ })).toBeVisible();
  await expect(dialog.locator('select, input[type=email], input[type=text]')).toHaveCount(0);
  await page.screenshot({ path: 'docs/screenshots/publish-desktop-1440.png', animations: 'disabled' });
  await expect(dialog.getByLabel('邮箱', { exact: true })).toHaveCount(0);
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望，向远方。')).toBeVisible();
  await expect(dialog.getByTestId('lantern-3d')).toBeVisible();
  await dialog.getByRole('button', { name: '跳过动画' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  await dialog.getByRole('link', { name: '去看我的灯' }).click();
  const card = page.locator('.my-idea').first();
  await expect(card.getByText('待审核', { exact: false })).toBeVisible();
  await expect(card.getByText('未标注地点', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.my-idea')).toHaveCount(1);
  const own = await page.evaluate(async () => (await fetch('/api/app?action=mine&data=%7B%7D')).json());
  const id = own[0].id;
  const hidden = await page.request.get(`/api/app?action=detail&data=${encodeURIComponent(JSON.stringify({ id }))}`);
  expect(hidden.status()).toBe(404);
  await page.goto('/admin?section=review');
  await expect(page.getByText('此处只向授权审核人员开放')).toBeVisible();
  await page.getByRole('button', { name: '开启模拟审核' }).click();
  await expect(page.getByRole('button', { name: '通过并公开', exact: true })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/admin-desktop-1440.png', animations: 'disabled', fullPage: true });
  await page.getByRole('button', { name: '内容符合社区规则', exact: true }).click();
  await page.getByRole('button', { name: '通过并公开', exact: true }).click();
  await expect(page.getByText('0 条匹配记录', { exact: false })).toBeVisible();
  const publicResponse = await page.request.get(`/api/app?action=detail&data=${encodeURIComponent(JSON.stringify({ id }))}`);
  expect(publicResponse.status()).toBe(200);
  const publicIdea = await publicResponse.json();
  expect(publicIdea).not.toHaveProperty('owner');
  expect(publicIdea).not.toHaveProperty('email');
  await page.goto('/my');
  await expect(page.locator('.my-idea .status-label')).toContainText('已公开');
  await page.screenshot({ path: 'docs/screenshots/my-desktop-1440.png', fullPage: true });
  await page.locator('.my-idea').getByRole('button', { name: '编辑', exact: true }).click();
  const editDialog = page.getByRole('dialog', { name: '编辑我的灯' });
  await expect(editDialog.getByText('保存后暂时下线，重新审核后公开。')).toBeVisible();
  await editDialog.getByLabel('写下你的想法').fill('修改后的想法：希望票据整理能在手机上一步完成，并自动按月份归档。');
  await editDialog.getByRole('checkbox', { name: /同意按/ }).check();
  await editDialog.getByRole('button', { name: '保存并重新审核' }).click();
  await expect(editDialog.getByText('修改已保存。')).toBeVisible();
  await editDialog.getByRole('button', { name: '继续探索' }).click();
  await expect(page.locator('.my-idea .status-label')).toContainText('待审核');
  expect((await page.request.get(`/api/app?action=detail&data=${encodeURIComponent(JSON.stringify({ id }))}`)).status()).toBe(404);
  await page.locator('.my-idea').getByRole('button', { name: '撤回', exact: true }).click();
  await page.getByRole('dialog', { name: '撤回这盏灯' }).getByRole('button', { name: '确认撤回' }).click();
  await expect(page.locator('.my-idea .status-label')).toContainText('已撤回');
});

test('失败保留草稿，重试后只生成一条，草稿不储存邮箱', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/app', async route => {
    const data = route.request().postDataJSON();
    if (data?.action === 'publish' && attempts++ === 0) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: '测试保存失败，请重试' }) });
    await route.continue();
  });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('想把家乡正在消失的方言录下来，留给以后的小孩听。');
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toContainText('测试保存失败');
  await expect(dialog.locator('.paper-lantern')).toHaveCount(0);
  await expect(dialog.getByLabel('写下你的想法')).toHaveValue('想把家乡正在消失的方言录下来，留给以后的小孩听。');
  await page.keyboard.press('Escape');
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('inspiration-planet:publish-draft:v1') ?? '{}'));
  expect(draft.body).toContain('方言'); expect(draft).not.toHaveProperty('email'); expect(draft).not.toHaveProperty('token');
  await page.getByRole('button', { name: '放飞一个想法' }).click();
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望，向远方。')).toBeVisible();
  await dialog.getByRole('button', { name: '跳过动画' }).click();
  await dialog.getByRole('button', { name: '继续探索' }).click();
  await expect(page.locator('.my-idea')).toHaveCount(1);
});

for (const width of [390, 430, 360]) {
  test(`手机 ${width}px 发布抽屉、焦点循环、Escape 与原生滚动`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 430 ? 932 : 844 });
    const dialog = await openPublish(page);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeFocused();
    await dialog.getByLabel('写下你的想法').fill('想做一个让独居老人更容易找到附近活动的小工具。');
    await page.screenshot({ path: `docs/screenshots/publish-mobile-${width}.png`, animations: 'disabled' });
    await expect(dialog.locator('select, input[type=email]')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: /补充信息/ })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeInViewport();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    if (width === 390) {
      await page.setViewportSize({ width: 390, height: 480 });
      const submit = dialog.getByRole('button', { name: '放飞愿望' });
      await submit.scrollIntoViewIfNeeded();
      await expect(submit).toBeInViewport();
      await page.screenshot({ path: 'docs/screenshots/publish-mobile-keyboard-height480.png', animations: 'disabled' });
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('button', { name: '放飞一个想法' })).toBeFocused();
  });
}

test('减少动态时成功保存后只显示静态状态', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('希望周末能在社区花园里一起种菜，分享多收获的蔬菜。');
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  await expect(dialog.locator('.paper-lantern')).toHaveCount(0);
});

test('服务端未开放模拟审核时不显示一键入口', async ({ page }) => {
  await page.route('**/api/app?action=session*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ mode: 'demo', authenticated: false, emailVerified: false, admin: false, mailAvailable: false, authEmailAvailable: false, demoAdminAvailable: false }) }));
  await page.goto('/admin?section=review');
  await expect(page.getByText('此预览为只读审核模式，模拟审核仅开发环境可用。')).toBeVisible();
  await expect(page.getByRole('button', { name: '开启模拟审核' })).toHaveCount(0);
});

test('正文推荐单一领域，手动修改与草稿选择不会被覆盖', async ({ page }) => {
  let payload: Record<string, unknown> | undefined;
  await page.route('**/api/app?action=placement*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ location: { id: 'country-CN', name: '中国', country: 'CN', countryName: '中国', lat: 35, lng: 105, level: 'country' }, source: 'ip' }) }));
  await page.route('**/api/app', async route => {
    const data = route.request().postDataJSON();
    if (data?.action !== 'publish') return route.continue();
    payload = data.input;
    await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: '测试保存失败' }) });
  });
  const dialog = await openPublish(page);
  await expect(dialog.getByRole('radio', { name: '我有一个梦想' })).toBeChecked();
  await dialog.getByLabel('写下你的想法').fill('希望学校里的每个学生都能读到喜欢的书。');
  await expect(dialog.getByRole('button', { name: /教育.*修改/ })).toBeVisible();
  await dialog.getByLabel('写下你的想法').fill('想做一个开源软件，让编程变得更轻松。');
  await dialog.getByRole('button', { name: /科技.*修改/ }).click();
  const options = dialog.getByRole('group', { name: '选择一个领域' });
  await expect(options.getByRole('button')).toHaveCount(8);
  await options.getByRole('button', { name: '艺术', exact: true }).click();
  await dialog.getByLabel('写下你的想法').fill('想帮助独居老人找到附近的社区活动。');
  await expect(dialog.getByRole('button', { name: /艺术.*修改/ })).toBeVisible();
  await expect(dialog.getByText('按网络地区放飞 · 中国')).toBeVisible();
  await page.keyboard.press('Escape');
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('inspiration-planet:publish-draft:v1') ?? '{}'));
  expect(draft.manualTag).toBe('艺术');
  expect(Object.keys(draft).sort()).toEqual(['body', 'idempotencyKey', 'manualTag', 'type']);
  await page.getByRole('button', { name: '放飞一个想法' }).click();
  await expect(dialog.getByRole('button', { name: /艺术.*修改/ })).toBeVisible();
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toContainText('测试保存失败');
  expect(payload?.tags).toEqual(['艺术']);
  expect(payload?.intent).toBe('希望得到建议');
  expect(payload?.acceptsContact).toBe(false);
  for (const field of ['title', 'nickname', 'locationId', 'email']) expect(payload).not.toHaveProperty(field);
});

test('旧草稿只迁移正文类型和领域，不恢复旧身份地点字段', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('inspiration-planet:publish-draft:v1', JSON.stringify({ type: 'idea', body: '希望做一个方便社区老人互相分享活动的小工具。', tags: ['公益', '科技'], title: '不再恢复的旧标题', nickname: '旧昵称', locationId: 'cn-beijing', intent: '只是分享', email: 'private@example.invalid', idempotencyKey: 'old-draft-identifier' })));
  const dialog = await openPublish(page);
  await expect(dialog.getByRole('radio', { name: '我有一个创意' })).toBeChecked();
  await expect(dialog.getByLabel('写下你的想法')).toHaveValue('希望做一个方便社区老人互相分享活动的小工具。');
  await expect(dialog.getByRole('button', { name: /公益.*修改/ })).toBeVisible();
  await expect(dialog.getByText('不再恢复的旧标题')).toHaveCount(0);
  await expect(dialog.locator('select, input[type=email], input[type=text]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('inspiration-planet:publish-draft:v1') ?? '{}'));
  expect(Object.keys(draft).sort()).toEqual(['body', 'idempotencyKey', 'manualTag', 'type']);
});

