import { test, expect } from '@playwright/test';
import { mockPublic, sampleWish } from './helpers/globe';
import { greetingsFor } from '../src/lib/holiday/catalog.server';

test.use({ reducedMotion:'reduce' });

test('Jinan keeps its local text, while foreign city previews and readings follow the UI', async ({page}) => {
  await mockPublic(page, [sampleWish('local-wish','cn-jinan')], {greetings:true});
  for (const id of ['cn-jinan','kr-seoul']) {
    await page.goto('/?city='+id+'&webgl=off');
    const cards = greetingsFor(id)!;
    const lamps = page.locator('[data-idea-id^="noel/"]');
    await expect(lamps).toHaveCount(3);
    if (id==='cn-jinan') await expect(page.locator('[data-idea-id="local-wish"]')).toBeVisible();
    for (const card of cards) {
      const lamp = page.locator(`[data-idea-id="${card.id}"]`);
      await expect(lamp).toBeEnabled();
      await lamp.focus();
      await expect(page.locator('.sky-wish p')).toHaveText(card.translations['zh-CN']);
    }
    const first = page.locator(`[data-idea-id="${cards[0].id}"]`);
    await first.press('Enter');
    const dialog = page.getByTestId('greeting-dialog');
    await expect(dialog).toBeVisible();
    const message = dialog.locator('.noel-message p');
    await expect(message).toHaveText(cards[0].translations['zh-CN']);
    await expect(message).toHaveAttribute('data-view',id === 'cn-jinan' ? 'original':'translated');
    await dialog.locator('.noel-langs button').click();
    await expect(message).toHaveText(cards[0].body);
    await expect(message).toHaveAttribute('lang',cards[0].language);
    await dialog.locator('select').selectOption('ja');
    await expect(message).toHaveText(cards[0].translations.ja);
    await dialog.getByRole('button',{name:'下一盏'}).click();
    await expect(message).toHaveText(cards[1].translations.ja);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
  await page.locator('.site-header .language-switcher select').first().selectOption('en');
  const card=greetingsFor('kr-seoul')![1];
  const lamp=page.locator(`[data-idea-id="${card.id}"]`);
  await expect(lamp).toHaveAccessibleName('Christmas wishes · '+card.translations.en);
  await lamp.focus();
  await expect(page.locator('.sky-wish p')).toHaveText(card.translations.en);
});

test('mismatched city content is discarded without blocking genuine wishes', async ({ page }) => {
  await mockPublic(page, [sampleWish('safe-jinan','cn-jinan')], {greetings:true});
  await page.route('**/holiday/cn-jinan',route=>route.fulfill({json:greetingsFor('kr-seoul')}));
  await page.goto('/?city=cn-jinan&webgl=off');
  await expect(page.locator('[data-idea-id="safe-jinan"]')).toBeEnabled();
  await expect(page.locator('[data-idea-id^="noel/"]')).toHaveCount(0);
  await expect(page.locator('.noel-link')).toHaveCount(0);
});
