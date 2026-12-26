import { test, expect, type Page } from '@playwright/test';
import type { SessionInfo } from '../src/lib/types';
import { emptyCommunityRead } from './helpers/community-fixture';

test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });

type Write = { action: string; email?: string; token?: string; purpose?: string; input?: Record<string, unknown> };
async function mockAccount(page: Page, overrides: Partial<SessionInfo> = {}, gates: { email?: Promise<void>; verify?: Promise<void>; emailError?: boolean; subscribed?: boolean; publishStatus?: 'pending' | 'approved' } = {}) {
  let session: SessionInfo = { mode: 'live', authenticated: false, emailVerified: false, admin: false, authEmailAvailable: true, mailAvailable: true, ...overrides };
  const writes: Write[] = [];
  // Every request is local fixture data: tests never register, mail, or publish to a service.
  await page.route('**/api/app*', async route => {
    const request = route.request();
    const payload = request.method() === 'POST' ? request.postDataJSON() : {};
    const action = payload.action ?? new URL(request.url()).searchParams.get('action');
    let result: unknown;
    if (request.method() === 'POST') writes.push(payload);
    if (action === 'session') result = session;
    else if (action === 'journey') result = emptyCommunityRead(action);
    else if ((action === 'mine' || action === 'myAppeals')) result = [];
    else if (action === 'notifications') result = { items: [], nextCursor: null, unreadCount: 0 };
    else if (action === 'notificationPreferences') result = { emailNotifications: gates.subscribed ?? false, emailAvailable: session.mailAvailable, emailVerified: session.emailVerified };
    else if (action === 'placement') result = { location: null, source: 'unavailable' };
    else if (action === 'email') { await gates.email; result = gates.emailError ? { error: '验证邮件暂时无法发送，请稍后重试' } : { message: '验证码已发送。' }; }
    else if (action === 'verify') {
      await gates.verify;
      session = { ...session, authenticated: true, emailVerified: true, email: payload.email };
      result = { message: '邮箱验证成功。' };
    } else if (action === 'publish') result = { id: 'mock-private-wish', ...payload.input, status: gates.publishStatus ?? 'pending' };
    else throw new Error(`Unexpected fixture action: ${action}`);
    await route.fulfill({ status: action === 'email' && gates.emailError ? 503 : 200, contentType: 'application/json', body: JSON.stringify(result) });
  });
  return writes;
}
async function openPublish(page: Page) {
  await page.goto('/my');
  await page.getByRole('button', { name: '放飞一个想法' }).click();
  const dialog = page.getByRole('dialog', { name: '放飞一个想法' });
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  return dialog;
}
const emailChoice = (page: Page) => page.getByRole('dialog').getByRole('checkbox', { name: '有新回应时，用邮件提醒我' });
function expectPublicPublish(write: Write, emailNotifications: boolean) {
  expect(write.action).toBe('publish');
  expect(write.input?.acceptsContact).toBe(false);
  expect(write.input?.emailNotifications).toBe(emailNotifications);
  for (const field of ['email', 'token', 'purpose']) { expect(write).not.toHaveProperty(field); expect(write.input).not.toHaveProperty(field); }
  expect(JSON.stringify(write)).not.toContain('@example.invalid');
  expect(JSON.stringify(write)).not.toContain('123456');
}

test('四字明确阻止，五字可放飞，默认不启用邮件提醒且 payload 不携带邮箱', async ({ page }) => {
  const writes = await mockAccount(page);
  const dialog = await openPublish(page);
  await expect(emailChoice(page)).not.toBeChecked();
  await expect(dialog.getByLabel('邮箱', { exact: true })).toHaveCount(0);
  await dialog.getByLabel('写下你的想法').fill('平安喜乐');
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('写下 5–1000 个字符就好。');
  expect(writes).toHaveLength(0);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expect(writes).toHaveLength(1);
  expect(writes[0].input).toMatchObject({ body: '愿家人平安', acceptsContact: false });
  expectPublicPublish(writes[0], false);
});

test('已验证账号复用私有邮箱，不重复索取或发送验证码', async ({ page }) => {
  const writes = await mockAccount(page, { authenticated: true, emailVerified: true, email: 'owner@example.invalid' });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await emailChoice(page).check();
  await expect(dialog.getByText('owner@example.invalid')).toBeVisible();
  await expect(dialog.getByLabel('邮箱', { exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'docs/screenshots/publish-email/verified-desktop.png' });
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expect(writes.map(write => write.action)).toEqual(['publish']);
  expectPublicPublish(writes[0], true);
});

test('未验证阻止放飞，compact Enter只验证；请求中锁住退出，验证后再发布', async ({ page }) => {
  let releaseEmail!: () => void;
  let releaseVerify!: () => void;
  const email = new Promise<void>(resolve => { releaseEmail = resolve; });
  const verify = new Promise<void>(resolve => { releaseVerify = resolve; });
  const writes = await mockAccount(page, {}, { email, verify });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await emailChoice(page).check();
  await expect(dialog.locator('form form')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: '登录 / 恢复身份' })).toHaveCount(0);
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toContainText('请先验证邮箱');
  expect(writes).toHaveLength(0);
  const emailInput = dialog.getByLabel('邮箱', { exact: true });
  await emailInput.fill('writer@example.invalid');
  expect(await emailInput.evaluate((input: HTMLInputElement) => input.form === null)).toBe(true);
  try {
    await emailInput.press('Enter');
    await expect.poll(() => writes.map(write => write.action)).toEqual(['email']);
    expect(writes[0].purpose).toBe('link');
    await expect(emailChoice(page)).toBeDisabled();
    await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await dialog.locator('form.publish-form').dispatchEvent('submit');
    expect(writes.map(write => write.action)).toEqual(['email']);
    releaseEmail();
    const token = dialog.getByLabel('邮件中的验证码', { exact: true });
    await expect(emailChoice(page)).toBeEnabled();
    await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeEnabled();
    await token.fill('123456');
    await token.press('Enter');
    await expect.poll(() => writes.map(write => write.action)).toEqual(['email', 'verify']);
    expect(writes[1].purpose).toBe('link');
    await expect(token).toBeDisabled();
    await expect(emailChoice(page)).toBeDisabled();
    await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    // Draft saving is intentionally debounced; inspect the saved result after it exists.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('inspiration-planet:publish-draft:v1'))).toContain('愿家人平安');
    const draft = await page.evaluate(() => localStorage.getItem('inspiration-planet:publish-draft:v1'));
    expect(draft).not.toContain('writer@example.invalid');
    expect(draft).not.toContain('123456');
    releaseVerify();
    await expect(dialog.getByText('writer@example.invalid')).toBeVisible();
    await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeEnabled();
    await expect(emailChoice(page)).toBeEnabled();
    await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeEnabled();
    expect(writes.map(write => write.action)).toEqual(['email', 'verify']);
    await dialog.getByRole('button', { name: '放飞愿望' }).click();
    await expect(dialog.getByText('愿望已收好。')).toBeVisible();
    expectPublicPublish(writes[2], true);
  } finally { releaseEmail(); releaseVerify(); }
});

for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }]) test(`${viewport.width}px 展开邮箱可滚动提交：演示不发信，取消后仍可匿名放飞`, async ({ page }) => {
  await page.setViewportSize(viewport);
  const writes = await mockAccount(page, { mode: 'demo', authEmailAvailable: false, mailAvailable: false });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await emailChoice(page).check();
  await dialog.getByLabel('邮箱', { exact: true }).fill('private@example.invalid');
  await expect(dialog.getByRole('button', { name: '发送验证邮件' })).toBeDisabled();
  await expect(dialog.getByText('当前预览不发送验证码，可取消邮箱选项继续放飞。')).toBeVisible();
  await dialog.getByLabel('邮箱', { exact: true }).press('Enter');
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toContainText('请先验证邮箱');
  await expect(emailChoice(page)).toBeChecked();
  expect(writes).toHaveLength(0);
  const submit = dialog.getByRole('button', { name: '放飞愿望' });
  await submit.scrollIntoViewIfNeeded();
  await expect(submit).toBeInViewport();
  // Clicking a validation error leaves this button hovered; its label must stay readable.
  await submit.hover();
  await expect.poll(() => submit.evaluate(element => {
    const style = getComputedStyle(element);
    const luminance = (color: string) => {
      const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(value => {
        const channel = Number(value) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const foreground = luminance(style.color);
    const background = luminance(style.backgroundColor);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  }), { message: 'Hovered submit label has WCAG AA contrast against its opaque background' }).toBeGreaterThanOrEqual(4.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: `docs/screenshots/publish-email/demo-expanded-${viewport.width}.png` });
  await page.keyboard.press('Escape');
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('inspiration-planet:publish-draft:v1')!));
  expect(Object.keys(draft).sort()).toEqual(['body', 'idempotencyKey', 'lanternColor', 'manualTag', 'type']);
  await page.getByRole('button', { name: '放飞一个想法' }).click();
  await expect(emailChoice(page)).not.toBeChecked();
  await dialog.getByRole('checkbox', { name: /同意按/ }).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expect(writes.map(write => write.action)).toEqual(['publish']);
  expectPublicPublish(writes[0], false);
});

test('已验证但邮件提醒不可用时不悄悄忽略选项，必须明确取消', async ({ page }) => {
  const writes = await mockAccount(page, { authenticated: true, emailVerified: true, email: 'owner@example.invalid', mailAvailable: false });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await emailChoice(page).check();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('邮件提醒暂不可用，请取消提醒后放飞，或稍后重试。');
  await expect(emailChoice(page)).toBeChecked();
  expect(writes).toHaveLength(0);
  await emailChoice(page).uncheck();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expectPublicPublish(writes[0], false);
});

test('邮件失败解除操作锁并保留愿望，明确取消邮箱后可以发布', async ({ page }) => {
  const writes = await mockAccount(page, {}, { emailError: true });
  const dialog = await openPublish(page);
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await emailChoice(page).check();
  await dialog.getByLabel('邮箱', { exact: true }).fill('retry@example.invalid');
  await dialog.getByRole('button', { name: '发送验证邮件' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('验证邮件暂时无法发送，请稍后重试');
  await expect(emailChoice(page)).toBeEnabled();
  await expect(dialog.getByRole('button', { name: '关闭窗口' })).toBeEnabled();
  await expect(dialog.getByRole('button', { name: '放飞愿望' })).toBeEnabled();
  await expect(dialog.getByLabel('写下你的想法')).toHaveValue('愿家人平安');
  expect(writes.map(write => write.action)).toEqual(['email']);
  await emailChoice(page).uncheck();
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expect(writes.map(write => write.action)).toEqual(['email', 'publish']);
  expectPublicPublish(writes[1], false);
});

test('我的灯邮箱注册与登录可发现，服务不可用仍能填写但不能发送', async ({ page }) => {
  const writes = await mockAccount(page, { mode: 'demo', authEmailAvailable: false, mailAvailable: false });
  await page.goto('/my');
  await page.locator('.my-account-settings > summary').click();
  await expect(page.locator('.my-account-settings > summary')).toHaveText('邮箱注册 / 登录');
  const account = page.getByRole('region', { name: '身份与恢复' });
  await account.getByLabel('邮箱', { exact: true }).fill('private@example.invalid');
  await expect(account.getByRole('button', { name: '发送验证邮件' })).toBeDisabled();
  await account.getByRole('button', { name: '登录 / 恢复身份' }).click();
  await expect(account.getByText('恢复已有账号不会把当前匿名内容自动转移过去。建议先确认当前内容已关联邮箱。')).toBeVisible();
  await account.getByLabel('邮箱', { exact: true }).press('Enter');
  expect(writes).toHaveLength(0);
});


test('预填已保存的提醒选择，取消后明确写入 false 且不改变私密邮箱', async ({ page }) => {
  const writes = await mockAccount(page, { authenticated: true, emailVerified: true, email: 'owner@example.invalid' }, { subscribed: true });
  const dialog = await openPublish(page);
  await expect(emailChoice(page)).toBeChecked();
  await emailChoice(page).uncheck();
  await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByText('愿望已收好。')).toBeVisible();
  expect(writes.map(write => write.action)).toEqual(['publish']);
  expectPublicPublish(writes[0], false);
});


test('保存返回 approved 才显示已点亮与已公开，待审成功文案不混用', async ({ page }) => {
  const writes = await mockAccount(page, {}, { publishStatus: 'approved' });
  const dialog = await openPublish(page); await dialog.getByLabel('写下你的想法').fill('愿家人平安');
  await dialog.getByRole('button', { name: '放飞愿望' }).click();
  await expect(dialog.getByRole('status')).toContainText('愿望已点亮');
  await expect(dialog.getByRole('status')).toContainText('已经公开，可以在星球上找到它。');
  await expect(dialog).not.toContainText('审核通过后，就会在星球上亮起。');
  expect(writes.map(write => write.action)).toEqual(['publish']);
});
