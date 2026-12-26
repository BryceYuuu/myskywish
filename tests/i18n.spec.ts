import { test, expect } from '@playwright/test';

const locales = [
  { code: 'en', ranking: 'Trending', language: 'Language', publish: 'Share a wish', hero: 'Let your ideas', explore: 'Brightest tonight', more: 'More actions', menu: 'Open menu', mine: 'My lanterns', island: 'My cloud island' },
  { code: 'zh-TW', ranking: '熱榜', language: '語言', publish: '放飛一個想法', hero: '讓你的想法', explore: '今夜最亮', more: '更多操作', menu: '開啟導覽', mine: '我的燈', island: '我的雲島' },
  { code: 'ja', ranking: '人気の願い', language: '言語', publish: '願いを放つ', hero: 'あなたの想いを', explore: '今夜いちばん明るい灯', more: 'その他の操作', menu: 'メニューを開く', mine: '自分の灯り', island: '私の雲の島' },
];

for (const language of locales) {
  test(`${language.code} 切换、刷新、跨页与用户正文保留`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/?webgl=off');
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await page.getByRole('combobox', { name: '语言', exact: true }).selectOption(language.code);
    await expect(page.locator('html')).toHaveAttribute('lang', language.code);
    await expect(page.locator('.hero-copy h1')).toContainText(language.hero);
    await expect(page.getByRole('combobox', { name: language.language, exact: true })).toHaveValue(language.code);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await page.getByRole('button', { name: language.menu }).click();
    await page.locator('.mobile-nav').getByRole('link', { name: language.ranking, exact: true }).click();
    await expect(page).toHaveURL('/explore');
    await expect(page.getByRole('heading', { name: language.explore })).toBeVisible();
    const card = page.locator('.idea-card').first();
    await expect(card).toBeVisible();
    const originalBody = await card.locator('.wish-excerpt').innerText();
    expect(originalBody.length).toBeGreaterThan(10);
    expect(originalBody).toMatch(/[\u4e00-\u9fff]/);
    await card.click();
    await expect(page.locator('.wish-full')).toHaveText(originalBody);
    await expect(page.getByRole('button', { name: language.more })).toBeEnabled();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: language.menu }).click();
    await page.locator('.mobile-nav').getByRole('link', { name: language.mine }).click();
    await expect(page).toHaveURL('/my');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language.code);
    await expect(page.getByRole('heading', { name: language.island, level: 1 })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('planet-locale'))).toBe(language.code);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('英文发布仍保存规范枚举、正文不翻译，语言改变不丢失草稿', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?webgl=off');
  await page.getByRole('combobox', { name: '语言', exact: true }).selectOption('en');
  await page.getByRole('button', { name: 'Share a wish', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Share a wish' });
  const body = 'I want to make an open source app for community gardens.';
  await dialog.getByLabel('Write your wish', { exact: true }).fill(body);
  await dialog.getByText('Need', { exact: true }).click();
  await dialog.locator('.publish-tag-chip').click();
  await dialog.getByRole('group', { name: 'Choose a topic' }).getByRole('button', { name: 'Education', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ja');
  await page.getByRole('button', { name: '願いを放つ', exact: true }).click();
  dialog = page.getByRole('dialog', { name: '願いを放つ' });
  await expect(dialog.getByLabel('あなたの想いを書く')).toHaveValue(body);
  await expect(dialog.getByRole('radio', { name: '困っていることがある' })).toBeChecked();
  await expect(dialog.locator('.publish-tag-chip')).toContainText('教育');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: '言語', exact: true }).selectOption('en');
  await page.getByRole('button', { name: 'Share a wish', exact: true }).click();
  dialog = page.getByRole('dialog', { name: 'Share a wish' });
  const submitted = page.waitForRequest(request => request.url().endsWith('/api/app') && request.method() === 'POST' && request.postDataJSON().action === 'publish');
  await dialog.getByRole('checkbox', { name: /I agree to publication after review/ }).check();
  await dialog.getByRole('button', { name: 'Let it fly' }).click();
  const payload = (await submitted).postDataJSON().input;
  expect(payload).toMatchObject({ body, type: 'need', tags: ['教育'], intent: '希望得到建议', acceptsContact: false, consent: true });
  expect(payload).not.toHaveProperty('locationId');
  await expect(dialog.getByText('Your wish is safely saved.')).toBeVisible();
});

test('英文热榜翻译标题规则及今日热度，保留用户原文且没有分类', async ({ page }) => {
  await page.goto('/explore');
  await page.getByRole('combobox', { name: '语言', exact: true }).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Brightest tonight' })).toBeVisible();
  await expect(page.locator('.ranking-score').first()).toHaveAttribute('aria-label', /^Today’s score: \d/);
  await page.locator('.ranking-rules summary').click();
  await expect(page.locator('.ranking-rules p')).toContainText('midnight Beijing time');
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Topic', exact: true })).toHaveCount(0);
});
