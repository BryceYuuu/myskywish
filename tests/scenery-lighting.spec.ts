import { expect, test, type Page } from '@playwright/test';
import { enterHangzhou, mockPublic, sampleWish } from './helpers/globe';

async function openScenery(page: Page, fixedNight = true) {
  if (fixedNight) await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockPublic(page, [sampleWish('scenery-lighting')]);
  await enterHangzhou(page);
  await expect(page.getByTestId('scenery-time-controls')).toBeVisible();
}

async function camera(page: Page) {
  return page.getByTestId('lantern-sky').evaluate(node => ['x', 'y', 'scale'].map(key => node.getAttribute(`data-camera-${key}`)));
}

test('日夜切换保留同一场景画布、镜头和实际愿望，画面光照确实变化', async ({ page }) => {
  await openScenery(page);
  const sky = page.getByTestId('lantern-sky'), backdrop = page.getByTestId('city-backdrop');
  await expect(sky).toHaveAttribute('data-time-mode', 'auto');
  await expect(backdrop).toHaveAttribute('data-daylight-rendered', /^(0|0\.0+)$/);
  const beforeZoom=Number((await camera(page))[2]);
  await page.getByRole('button', { name: '放大场景', exact: true }).click();
  // Even reduced-motion camera updates commit on the next animation frame.
  await expect.poll(async()=>Number((await camera(page))[2])).toBeGreaterThan(beforeZoom);
  const pose = await camera(page), original = await backdrop.elementHandle();
  const lamps = await page.locator('.sky-lantern').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-idea-id')));
  const night = await backdrop.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect(sky).toHaveAttribute('data-time-mode', 'day');
  await expect(backdrop).toHaveAttribute('data-lighting-state', 'ready');
  await expect.poll(async () => Number(await backdrop.getAttribute('data-daylight-rendered'))).toBeGreaterThan(.98);
  expect(await camera(page)).toEqual(pose);
  expect(await backdrop.evaluate((node, prior) => node === prior, original)).toBe(true);
  expect(await page.locator('.sky-lantern').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-idea-id')))).toEqual(lamps);
  expect(await backdrop.evaluate((node: HTMLCanvasElement) => node.toDataURL())).not.toBe(night);
  await page.getByRole('button', { name: '夜晚', exact: true }).click();
  await expect.poll(async () => Number(await backdrop.getAttribute('data-daylight-rendered'))).toBeLessThan(.02);
  expect(await camera(page)).toEqual(pose);
  expect(await backdrop.evaluate((node, prior) => node === prior, original)).toBe(true);
});

test('随当地日照每分钟更新，阅读愿望暂停更新，关闭后恢复且镜头不变', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T00:00:00Z') });
  await openScenery(page, false);
  const sky = page.getByTestId('lantern-sky');
  await page.getByRole('button', { name: '随当地日照', exact: true }).click();
  await expect(sky).toHaveAttribute('data-time-mode', 'auto');
  const elevation = await sky.getAttribute('data-solar-elevation'), pose = await camera(page);
  await page.clock.fastForward(60_001);
  await expect(sky).not.toHaveAttribute('data-solar-elevation', elevation!);
  expect(await camera(page)).toEqual(pose);
  await page.locator('.sky-lantern').first().focus();
  await page.getByRole('button', { name: '走近这个愿望', exact: true }).click();
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  const frozen = await sky.getAttribute('data-solar-elevation');
  await page.clock.fastForward(60_001);
  await expect(sky).toHaveAttribute('data-solar-elevation', frozen!);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('wish-detail-dialog')).not.toBeVisible();
  await expect(sky).not.toHaveAttribute('data-solar-elevation', frozen!);
  expect(await camera(page)).toEqual(pose);
});

test('白天素材失败保留当前画面并可原位重试，不锁住光照控件', async ({ page }) => {
  let failDaylight = true;
  await page.route('**/assets/cities/hangzhou-day.webp', route => failDaylight ? route.abort() : route.continue());
  await openScenery(page);
  const backdrop = page.getByTestId('city-backdrop'), original = await backdrop.elementHandle(), pose = await camera(page);
  const night = await backdrop.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect(backdrop).toHaveAttribute('data-lighting-state', 'error');
  await expect(page.getByTestId('scenery-time-controls').getByRole('status')).toContainText('当前画面已保留');
  await expect(page.getByRole('button', { name: '夜晚', exact: true })).toBeEnabled();
  expect(await backdrop.evaluate((node: HTMLCanvasElement) => node.toDataURL())).toBe(night);
  expect(await camera(page)).toEqual(pose);
  failDaylight = false;
  await page.getByRole('button', { name: '重试光照', exact: true }).click();
  await expect(backdrop).toHaveAttribute('data-lighting-state', 'ready');
  await expect.poll(async () => Number(await backdrop.getAttribute('data-daylight-rendered'))).toBeGreaterThan(.98);
  expect(await backdrop.evaluate((node, prior) => node === prior, original)).toBe(true);
  expect(await camera(page)).toEqual(pose);
});

test('正常动效下拖动镜头仍推进光照，详情暂停冻结当前明暗且关闭后继续', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockPublic(page, [sampleWish('scenery-lighting')]);
  await enterHangzhou(page);
  const backdrop = page.getByTestId('city-backdrop'), sky = page.getByTestId('lantern-sky');
  const mix = async () => Number(await backdrop.getAttribute('data-daylight-rendered'));
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect.poll(mix).toBeGreaterThan(.05);
  const beforeDrag = await mix(), pose = await camera(page), box = (await sky.boundingBox())!;
  await page.mouse.move(box.x + 70, box.y + box.height * .68);
  await page.mouse.down();
  await page.mouse.move(box.x + 260, box.y + box.height * .68, { steps: 30 });
  const duringDrag = await mix();
  expect(duringDrag - beforeDrag).toBeGreaterThan(.12);
  expect(await camera(page)).not.toEqual(pose);
  await page.mouse.up();
  await page.getByRole('button', { name: '夜晚', exact: true }).click();
  await expect.poll(mix).toBeLessThan(.02);
  await page.locator('.sky-lantern').first().focus();
  await expect(page.getByTestId('sky-wish')).toBeVisible();
  await page.getByRole('button', { name: '白天', exact: true }).click();
  await expect.poll(mix).toBeGreaterThan(.05);
  // The control's focus cleared the wish preview; keyboard focus restores it
  // without repositioning the camera or spending time on a hover animation.
  await page.locator('.sky-lantern').first().focus();
  await page.getByRole('button', { name: '走近这个愿望', exact: true }).click();
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  await expect(backdrop).toHaveAttribute('data-still', 'true');
  const frozen = await mix();
  expect(frozen).toBeGreaterThan(.02);
  expect(frozen).toBeLessThan(.95);
  await page.waitForTimeout(450);
  expect(await mix()).toBe(frozen);
  await page.keyboard.press('Escape');
  await expect(backdrop).toHaveAttribute('data-still', 'false');
  await expect.poll(mix).toBeGreaterThan(frozen + .03);
});

for (const width of [390, 360]) test(`${width}px四语光照按钮可触摸、避开导航和标题且语言切换保持白天`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await openScenery(page);
  await page.getByRole('button', { name: '白天', exact: true }).click();
  const controls = page.getByTestId('scenery-time-controls');
  for (const [locale, labels] of Object.entries({ 'zh-CN': ['白天', '夜晚', '随当地日照'], 'zh-TW': ['白天', '夜晚', '隨當地日照'], en: ['Day', 'Night', 'Local sun'], ja: ['昼', '夜', '現地の日照'] })) {
    await page.locator('select[aria-label]').filter({ has: page.locator('option[value="ja"]') }).selectOption(locale);
    await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-time-mode', 'day');
    await expect(controls.locator(':scope > button')).toHaveText(labels);
    const boxes = await controls.locator(':scope > button').evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height };
    }));
    expect(boxes).toHaveLength(3);
    for (const box of boxes) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width); }
    const controlBox = (await controls.boundingBox())!, navigation = (await page.locator('.journey-navigation').boundingBox())!, caption = (await page.locator('.sky-caption').boundingBox())!;
    expect(controlBox.y).toBeGreaterThanOrEqual(navigation.y + navigation.height);
    expect(caption.y).toBeGreaterThanOrEqual(controlBox.y + controlBox.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
