import { expect, test, type Page } from '@playwright/test';
import { emptyCommunityRead } from './helpers/community-fixture';

// Set NEXT_PUBLIC_TURNSTILE_SITE_KEY=local-test in both the Next and Playwright processes.
// No script, token, account or email should cross the local test boundary.
test.use({ serviceWorkers: 'block', reducedMotion: 'reduce' });
test.beforeEach(({ baseURL }) => {
  test.skip(!baseURL || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname), 'Local app only');
  test.skip(!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY, 'Start the local app and runner with a test site key');
});

const fakeWidget = `(() => {
  if (window.turnstile) return;
  const widgets = new Map();
  let next = 0;
  window.turnstile = {
    render(container, options) {
      const id = String(++next);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.testid = 'local-challenge';
      button.textContent = 'Test widget';
      button.onclick = () => {
        options.callback(button.isConnected ? 'fresh-test' : 'stale-test');
        options.callback('duplicate-test');
      };
      const fail = document.createElement('button');
      fail.type = 'button';
      fail.textContent = 'Fail challenge';
      fail.onclick = () => {
        button.disabled = true;
        options['error-callback']('300010');
      };
      container.replaceChildren(button, fail);
      widgets.set(id, { button, fail });
      return id;
    },
    reset(id) { widgets.get(id).button.disabled = false; },
    remove(id) {
      const { button, fail } = widgets.get(id);
      button.remove();
      fail.remove();
      widgets.delete(id);
    }
  };
})();`;

async function requestEmail(page: Page, blockScript = false, limited = false) {
  let loads = 0;
  const attempts: Array<string | null> = [];
  await page.route('https://challenges.cloudflare.com/**', route => {
    if (new URL(route.request().url()).pathname !== '/turnstile/v0/api.js') return route.abort();
    loads++;
    if (blockScript) return route.abort('failed');
    return route.fulfill({ contentType: 'application/javascript', body: fakeWidget });
  });
  await page.route('**/api/app*', route => {
    const request = route.request();
    if (request.method() === 'POST') {
      const body = request.postDataJSON();
      expect(body).toMatchObject({ action: 'email', email: 'reader@example.invalid', purpose: 'recover' });
      attempts.push(body.captchaToken ?? null);
      if (limited && body.captchaToken) return route.fulfill({
        status: 429, headers: { 'Retry-After': '10' }, json: { error: '操作太频繁，请稍后再试' },
      });
      return body.captchaToken
        ? route.fulfill({ json: { message: '验证码已发送。' } })
        : route.fulfill({ status: 403, json: { code: 'CAPTCHA_REQUIRED' } });
    }
    const action = new URL(request.url()).searchParams.get('action');
    const session = { mode: 'live', authenticated: false, emailVerified: false, admin: false, authEmailAvailable: true, mailAvailable: true };
    return route.fulfill({ json: action === 'session' ? session : emptyCommunityRead(action) ?? [] });
  });
  await page.goto('/my');
  const account = page.locator('.my-account-settings');
  await account.locator('summary').click();
  await account.getByRole('button', { name: '登录 / 恢复身份' }).click();
  await account.getByLabel('邮箱', { exact: true }).fill('reader@example.invalid');
  const send = account.getByRole('button', { name: '发送验证邮件' });
  await send.click();
  const dialog = page.locator('.captcha-layer [role="dialog"]');
  await expect(dialog).toBeVisible();
  const challenge = dialog.getByTestId('local-challenge');
  const retry = dialog.getByRole('button', { name: '重试', exact: true });
  async function finish(preflights = 1) {
    await challenge.click();
    await expect(account.getByLabel('邮件中的验证码')).toBeVisible();
    await expect(dialog).toHaveCount(0);
    expect(attempts).toEqual([...Array(preflights).fill(null), 'fresh-test']);
  }
  return { dialog, challenge, retry, send, finish, attempts, loads: () => loads, unblock: () => { blockScript = false; } };
}

test('验证脚本首次加载失败，重试会重新加载并只提交一次有效请求', async ({ page }) => {
  const probe = await requestEmail(page, true);
  // React Strict Mode can mount twice before the user retries.
  await expect(probe.retry).toBeVisible();
  const blockedLoads = probe.loads();
  expect(blockedLoads).toBeGreaterThan(0);
  probe.unblock();
  await probe.retry.click();
  await probe.finish();
  expect(probe.loads()).toBe(blockedLoads + 1);
  await expect(page.locator('script[data-planet-turnstile]')).toHaveCount(1);
});

test('300010 后可重试，验证成功前不提交令牌', async ({ page }) => {
  const probe = await requestEmail(page);
  await probe.dialog.getByRole('button', { name: 'Fail challenge' }).click();
  await expect(probe.dialog).toContainText('300010');
  expect(probe.attempts).toEqual([null]);
  await probe.retry.click();
  await probe.finish();
});

test('邮箱达到上限时显示重试时间，计时结束不自动重发', async ({ page }) => {
  await page.clock.install();
  const probe = await requestEmail(page, false, true);
  await probe.challenge.click();
  const info = page.getByText(/请求次数已达上限，请在 .*\d{2}:\d{2}.* 后重试/);
  await expect(info).toBeVisible();
  await expect(probe.send).toBeDisabled();
  await page.clock.fastForward(11000);
  await expect(probe.send).toBeEnabled();
  await expect(info).toHaveCount(0);
  expect(probe.attempts).toEqual([null, 'fresh-test']);
});

test('关闭后重新验证，上一轮迟到的成功回调不能完成新请求', async ({ page }) => {
  const probe = await requestEmail(page);
  const old = await probe.challenge.elementHandle();
  await probe.dialog.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(probe.dialog).toHaveCount(0);
  await probe.send.click();
  await expect(probe.challenge).toBeVisible();
  await old.evaluate(button => (button as HTMLElement).click());
  await expect(probe.dialog).toBeVisible();
  await probe.finish(2);
});
