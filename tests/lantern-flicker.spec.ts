import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { enterHangzhou, mockPublic, sampleWish } from './helpers/globe';

const wishes = Array.from({ length: 4 }, (_, index) => sampleWish(`lantern-fire-${index}`));

async function openLanterns(page: Page, reducedMotion: 'reduce' | 'no-preference', at = '2026-01-15T16:00:00Z') {
  // Pin only Date, leaving CSS animation and requestAnimationFrame on real time.
  // Midnight in Hangzhou makes this a stable night-sky flicker fixture.
  await page.clock.setFixedTime(new Date(at));
  await page.emulateMedia({ reducedMotion });
  await mockPublic(page, wishes);
  await enterHangzhou(page);
  await expect.poll(() => page.locator('.sky-lantern [data-testid="paper-lantern"]').count()).toBeGreaterThanOrEqual(2);
  await page.mouse.move(12, 12);
}

async function lanternState(page: Page) {
  return page.locator('.sky-lantern').evaluateAll(buttons => buttons.map(button => {
    const lantern = button.querySelector('[data-testid="paper-lantern"]')!;
    const light = lantern.querySelector('.lantern-firelight')!;
    const flame = lantern.querySelector('.sky-lantern-flame')!;
    const style = getComputedStyle(lantern), lightStyle = getComputedStyle(light), flameStyle = getComputedStyle(flame);
    return {
      id: button.getAttribute('data-idea-id')!,
      duration: style.getPropertyValue('--flicker-duration').trim(),
      delay: style.getPropertyValue('--flicker-delay').trim(),
      opacity: Number(lightStyle.opacity),
      flameOpacity: Number(flameStyle.opacity),
      flameTransform: flameStyle.transform,
      animation: lightStyle.animationName,
    };
  }));
}

async function sampleLanterns(page: Page, count = 8) {
  const samples = [await lanternState(page)];
  for (let index = 1; index < count; index++) {
    await page.waitForTimeout(140);
    samples.push(await lanternState(page));
  }
  return samples;
}

function opacityRange(samples: Awaited<ReturnType<typeof sampleLanterns>>, id: string) {
  const values = samples.map(sample => sample.find(lantern => lantern.id === id)!.opacity);
  return Math.max(...values) - Math.min(...values);
}

async function clickMovingLantern(page: Page, id: string) {
  const lamp=page.locator(`.sky-lantern[data-idea-id="${id}"]`),box=(await lamp.boundingBox())!;
  const point={x:box.x+box.width/2,y:box.y+box.height/2};
  expect(await lamp.evaluate((node,p)=>document.elementFromPoint(p.x,p.y)?.closest('.sky-lantern')===node,point)).toBe(true);
  // A real pointer enters the moving hit area before pressing; hover pauses it.
  // Locator.click alone would wait forever for a continuously moving box.
  await page.mouse.move(point.x,point.y);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-flow-state','paused');
  await lamp.click();
}

test('真实灯火各自错相闪动，SVG装饰不阻挡愿望点击', async ({ page }) => {
  await openLanterns(page, 'no-preference');
  const samples = await sampleLanterns(page), initial = samples[0];
  expect(new Set(initial.map(lantern => `${lantern.duration}/${lantern.delay}`)).size).toBeGreaterThan(1);
  for (const lantern of initial.slice(0, 2)) {
    expect(Number.parseFloat(lantern.duration)).toBeGreaterThanOrEqual(2.5);
    expect(Number.parseFloat(lantern.duration)).toBeLessThanOrEqual(5);
    expect(Number.isFinite(Number.parseFloat(lantern.delay))).toBe(true);
    expect(lantern.animation).not.toBe('none');
    expect(opacityRange(samples, lantern.id)).toBeGreaterThan(.015);
  }
  expect(samples.some(sample => Math.abs(sample[0].opacity - sample[1].opacity) > .012)).toBe(true);
  const clicked = initial[0].id;
  await clickMovingLantern(page,clicked);
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  await expect(page.getByTestId('wish-detail-dialog')).toContainText(wishes.find(wish => wish.id === clicked)!.body);
});

test('白天真实画面中整片纸面有可辨的暖光起伏，轮廓和骨架保持稳定', async ({ page }, testInfo) => {
  await openLanterns(page, 'no-preference', '2026-03-20T04:00:00Z');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-time-mode', 'auto');
  await expect.poll(async () => Number(await page.getByTestId('city-backdrop').getAttribute('data-daylight-rendered'))).toBe(1);
  const id = await page.locator('.sky-lantern').evaluateAll(buttons => [...buttons].sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0].getAttribute('data-idea-id'));
  const lantern = page.locator(`.sky-lantern[data-idea-id="${id}"] [data-testid="paper-lantern"]`);
  const light = lantern.locator('.lantern-firelight');
  const shape = () => lantern.locator('.sky-lantern-paper').evaluate(node => ({
    path: node.getAttribute('d'), opacity: getComputedStyle(node).opacity, transform: getComputedStyle(node).transform,
  }));
  const outline = await shape();

  const capturePaper = async (name: string) => {
    // Follow the gently drifting SVG into screen coordinates. The patch is inside
    // the upper paper, away from the flame, ribs and transparent outer glow.
    const point = await lantern.evaluate((node: SVGSVGElement) => {
      const screen = new DOMPoint(49, 63).matrixTransform(node.getScreenCTM()!);
      return { x: screen.x, y: screen.y, viewportWidth: innerWidth };
    });
    const bytes = await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
    const metadata = await sharp(bytes).metadata(), scale = metadata.width! / point.viewportWidth;
    const { data } = await sharp(bytes).extract({ left: Math.round(point.x * scale) - 2, top: Math.round(point.y * scale) - 2, width: 5, height: 5 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const channels = [0, 0, 0];
    for (let index = 0; index < data.length; index++) channels[index % 3] += data[index] / (data.length / 3);
    return channels;
  };

  await expect.poll(() => light.evaluate(node => Number(getComputedStyle(node).opacity)), { intervals: [40] }).toBeLessThan(.33);
  const amber = await capturePaper('daylight-paper-amber');
  await expect.poll(() => light.evaluate(node => Number(getComputedStyle(node).opacity)), { intervals: [40] }).toBeGreaterThan(.91);
  const cream = await capturePaper('daylight-paper-cream');
  // Actual composed pixels must brighten over a broad paper patch, rather than
  // merely exposing a changing CSS value on a tiny flame or invisible overlay.
  expect(cream[1] - amber[1]).toBeGreaterThan(15);
  expect(cream[2] - amber[2]).toBeGreaterThan(15);
  expect(amber[0]).toBeGreaterThan(amber[1]);
  expect(cream[0]).toBeGreaterThan(cream[2]);
  expect(await shape()).toEqual(outline);
  expect(outline.opacity).toBe('1');
  expect(outline.transform).toBe('none');
});

test('阅读详情冻结灯火和火苗，关闭后继续闪动', async ({ page }) => {
  await openLanterns(page, 'no-preference');
  const lantern = page.locator('.sky-lantern').first(), id = (await lantern.getAttribute('data-idea-id'))!;
  await clickMovingLantern(page,id);
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still', 'true');
  const frozen = await sampleLanterns(page, 5);
  for (const sample of frozen.slice(1)) {
    expect(sample.map(({ id, opacity, flameOpacity, flameTransform }) => ({ id, opacity, flameOpacity, flameTransform })))
      .toEqual(frozen[0].map(({ id, opacity, flameOpacity, flameTransform }) => ({ id, opacity, flameOpacity, flameTransform })));
  }
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('wish-detail-dialog')).not.toBeVisible();
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still', 'false');
  await page.mouse.move(12, 12);
  expect(opacityRange(await sampleLanterns(page), id)).toBeGreaterThan(.015);
});

test('系统减少动态保留静态灯光和可点击愿望，不继续闪烁', async ({ page }) => {
  await openLanterns(page, 'reduce');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still', 'true');
  const samples = await sampleLanterns(page, 5);
  for (const initial of samples[0]) {
    expect(initial.opacity).toBeGreaterThan(0);
    expect(opacityRange(samples, initial.id)).toBe(0);
    expect(samples.every(sample => {
      const current = sample.find(lantern => lantern.id === initial.id)!;
      return current.flameOpacity === initial.flameOpacity && current.flameTransform === initial.flameTransform;
    })).toBe(true);
  }
  await page.locator('.sky-lantern').first().click();
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
});
