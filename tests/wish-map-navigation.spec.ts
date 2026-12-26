import { expect, test } from '@playwright/test';
import type { ElementHandle, Locator, Page } from '@playwright/test';
import sharp from 'sharp';
import { mockPublic, sampleWish, selectChina } from './helpers/globe';
import type { Idea } from '../src/lib/types';

test.use({ viewport: { width: 1440, height: 960 }, launchOptions: { args: ['--enable-unsafe-swiftshader'] } });

const regionalWishes = [
  ...Array.from({ length: 12 }, (_, i) => sampleWish(`hangzhou-${i}`)),
  ...Array.from({ length: 12 }, (_, i) => ({ ...sampleWish(`shaoxing-${i}`), location: { id: 'qa-shaoxing', name: '绍兴', country: 'CN', countryName: '中国', level: 'city' as const, lat: 30.00232, lng: 120.5681 } })),
];
const zoom = async (map: Locator) => Number(await map.getAttribute('data-zoom'));
const center = async (map: Locator) => ({ lat: Number(await map.getAttribute('data-center-lat')), lng: Number(await map.getAttribute('data-center-lng')) });

async function setup(page: Page, ideas: Idea[], delayFirstCluster = false, reduced = true) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await mockPublic(page, ideas);
  await page.route('https://tiles.openfreemap.org/**', route => route.abort());
  await page.route('https://s3.amazonaws.com/**', route => route.abort());
  // Observe real map-worker expansion requests. For the race case, hold only
  // the first request; clicks, hit testing, clustering and camera remain real.
  await page.addInitScript(({ delayFirstCluster }) => {
    const state = { expansions: 0, release: (() => {}) };
    (window as unknown as { wishWorker: typeof state }).wishWorker = state;
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(message, transfer) {
      const send = () => original.call(this, message, transfer as Transferable[]);
      if (message?.type === 'GCEZ' && message.data?.source === 'planet-wishes') {
        state.expansions++;
        if (delayFirstCluster && state.expansions === 1) { state.release = send; return; }
      }
      send();
    };
  }, { delayFirstCluster });
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const map = page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-earth-ready', 'true');
  await expect(map).toHaveAttribute('data-local-ready', 'true');
  const canvas = (await page.locator('.maplibregl-canvas').elementHandle())!;
  return { map, canvas, errors };
}

// Find the actual rendered gold light cores, not an assumed mercator coordinate
// (the world is a native globe). No product debug hook or synthetic map click.
async function lights(page: Page) {
  const canvas = page.locator('.maplibregl-canvas'), bounds = (await canvas.boundingBox())!;
  const { data, info } = await sharp(await canvas.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Set<number>(), points: { x: number; y: number; pixels: number }[] = [];
  const gold = (i: number) => data[i * 3] >= 248 && data[i * 3 + 1] >= 215 && data[i * 3 + 1] <= 242 && data[i * 3 + 2] >= 150 && data[i * 3 + 2] <= 200;
  for (let i = 0; i < info.width * info.height; i++) {
    if (seen.has(i) || !gold(i)) continue;
    const queue = [i]; seen.add(i); let x = 0, y = 0;
    for (let n = 0; n < queue.length; n++) {
      const p = queue[n]; x += p % info.width; y += Math.floor(p / info.width);
      for (const next of [p - 1, p + 1, p - info.width, p + info.width]) if (next >= 0 && next < info.width * info.height && !seen.has(next) && gold(next)) { seen.add(next); queue.push(next); }
    }
    if (queue.length >= 6 && queue.length <= 220) points.push({ x: bounds.x + x / queue.length * bounds.width / info.width, y: bounds.y + y / queue.length * bounds.height / info.height, pixels: queue.length });
  }
  return points.sort((a, b) => b.pixels - a.pixels);
}
async function light(page: Page) {
  await expect.poll(async () => (await lights(page)).length).toBeGreaterThan(0);
  return (await lights(page))[0];
}
async function sameCanvas(page: Page, canvas: ElementHandle<HTMLElement | SVGElement>) {
  expect(await canvas.evaluate(node => node.isConnected && node === document.querySelector('.maplibregl-canvas'))).toBe(true);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
}
async function expansions(page: Page) { return page.evaluate(() => (window as unknown as { wishWorker: { expansions: number } }).wishWorker.expansions); }

test('世界聚合点击实际亮点，向其地理中心展开而非拟合整个国家', async ({ page }) => {
  const { map, canvas, errors } = await setup(page, regionalWishes);
  const before = await zoom(map), point = await light(page);
  await page.mouse.click(point.x, point.y);
  await expect.poll(() => expansions(page)).toBe(1);
  await expect.poll(() => zoom(map)).toBeGreaterThan(before + 1);
  await expect.poll(async () => Math.abs((await center(map)).lng - 120.36)).toBeLessThan(.5);
  await expect.poll(async () => Math.abs((await center(map)).lat - 30.14)).toBeLessThan(.5);
  await page.waitForTimeout(700);
  expect(await zoom(map)).toBeGreaterThan(before + 1);
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('已放大的地区聚合再次点击只向前，动画和数据加载不回拉', async ({ page }, testInfo) => {
  const ideas = [...regionalWishes, ...Array.from({ length: 8 }, (_, i) => sampleWish(`ningbo-${i}`, 'cn-ningbo'))];
  const { map, canvas, errors } = await setup(page, ideas, false, false);
  let point = await light(page); await page.mouse.click(point.x, point.y);
  await expect.poll(() => expansions(page)).toBe(1);
  await expect.poll(() => zoom(map)).toBeGreaterThan(4);
  await page.waitForTimeout(900);
  const before = await zoom(map); expect(before).toBeLessThan(7);
  point = await light(page);
  await map.evaluate(node => {
    const samples: number[] = [];
    (window as unknown as { clickZoomSamples: number[] }).clickZoomSamples = samples;
    new MutationObserver(() => samples.push(Number(node.getAttribute('data-zoom')))).observe(node, { attributes: true, attributeFilter: ['data-zoom'] });
  });
  await page.mouse.click(point.x, point.y);
  await expect.poll(() => expansions(page)).toBe(2);
  await expect.poll(() => zoom(map)).toBeGreaterThan(before + 1.3);
  await page.waitForTimeout(1500);
  const samples = await page.evaluate(() => (window as unknown as { clickZoomSamples: number[] }).clickZoomSamples);
  expect(samples.length).toBeGreaterThan(5);
  expect(Math.min(...samples)).toBeGreaterThanOrEqual(before - .02);
  const position = await center(map);
  expect(Math.abs(position.lng - 120.36)).toBeLessThan(.5);
  expect(Math.abs(position.lat - 30.14)).toBeLessThan(.5);
  await page.screenshot({ path: testInfo.outputPath('regional-cluster-closer.png') });
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('同城32条愿望点击后靠近该城，保留真实数量并可继续滚轮进入夜空', async ({ page }) => {
  const { map, canvas, errors } = await setup(page, Array.from({ length: 32 }, (_, i) => sampleWish(`same-city-${i}`)));
  const point = await light(page); await page.mouse.click(point.x, point.y);
  await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
  await expect(map).toHaveAttribute('data-zoom', '11.50');
  await expect(page.getByTestId('map-city-destination')).toContainText('32 个愿望');
  expect(await expansions(page)).toBe(0); // Preaggregated city, not a geographic cluster.
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'map');
  await page.waitForTimeout(500);
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let step = 0; step < 8 && await page.getByTestId('globe').getAttribute('data-journey') !== 'sky'; step++) {
    await page.mouse.wheel(0, -520); await page.waitForTimeout(360);
  }
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('国家代表点多愿望重复点击向点位靠近，目录与返回仍可主动缩小', async ({ page }) => {
  const { map, canvas, errors } = await setup(page, Array.from({ length: 24 }, (_, i) => sampleWish(`country-${i}`, 'country-CN')));
  const initial = await zoom(map);
  for (let step = 0; step < 2; step++) {
    const before = await zoom(map), point = await light(page);
    await page.mouse.click(point.x, point.y);
    await expect.poll(() => zoom(map)).toBeGreaterThan(before + 1.3);
    expect(Math.abs((await center(map)).lng - 106.3373)).toBeLessThan(.05);
  }
  const closeZoom = await zoom(map);
  await page.getByRole('button', { name: '回到地球', exact: true }).click();
  await expect.poll(() => zoom(map)).toBe(initial);
  await selectChina(page);
  await expect(map).toHaveAttribute('data-country', 'CN');
  expect(await zoom(map)).toBeLessThan(closeZoom);
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('快速点击两处真实聚合，旧worker迟到响应不能覆盖最后一处', async ({ page }) => {
  const japan = [
    ...Array.from({ length: 12 }, (_, i) => sampleWish(`tokyo-${i}`, 'jp-tokyo')),
    ...Array.from({ length: 12 }, (_, i) => ({ ...sampleWish(`yokohama-${i}`), location: { id: 'qa-yokohama', name: '横滨', country: 'JP', countryName: '日本', level: 'city' as const, lat: 35.4437, lng: 139.638 } })),
  ];
  const { map, canvas, errors } = await setup(page, [...regionalWishes, ...japan], true);
  await expect.poll(async () => (await lights(page)).length).toBe(2);
  const points = (await lights(page)).sort((a, b) => a.x - b.x);
  await page.mouse.click(points[0].x, points[0].y);
  await expect.poll(() => expansions(page)).toBe(1);
  await page.mouse.click(points[1].x, points[1].y);
  await expect.poll(() => expansions(page)).toBe(2);
  await expect.poll(async () => Math.abs((await center(map)).lng - 139.69)).toBeLessThan(.5);
  const before = { zoom: await zoom(map), ...await center(map) };
  await page.evaluate(() => (window as unknown as { wishWorker: { release: () => void } }).wishWorker.release());
  await page.waitForTimeout(1000);
  const after = { zoom: await zoom(map), ...await center(map) };
  expect(after).toEqual(before);
  await expect(map).toHaveAttribute('data-country', 'JP');
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test('聚合异步请求期间选择目录，旧点击不能二次fit或覆盖选区', async ({ page }) => {
  const { map, canvas, errors } = await setup(page, regionalWishes, true);
  const point = await light(page); await page.mouse.click(point.x, point.y);
  await expect.poll(() => expansions(page)).toBe(1);
  await selectChina(page);
  const before = { zoom: await zoom(map), ...await center(map) };
  await page.evaluate(() => (window as unknown as { wishWorker: { release: () => void } }).wishWorker.release());
  await page.waitForTimeout(1000);
  expect({ zoom: await zoom(map), ...await center(map) }).toEqual(before);
  await sameCanvas(page, canvas); expect(errors).toEqual([]);
});

test.describe('手机亮点触控', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('小亮点外18px真实触摸仍命中城市，保留同Canvas', async ({ page }, testInfo) => {
    const { map, canvas, errors } = await setup(page, [sampleWish('touch-hangzhou')]);
    const point = await light(page);
    // 18px lies outside the 2.5px core and 12px halo, inside the 44px hit target.
    await page.touchscreen.tap(point.x + 18, point.y);
    await expect(map).toHaveAttribute('data-city', 'cn-hangzhou');
    await expect(map).toHaveAttribute('data-zoom', '11.50');
    await page.screenshot({ path: testInfo.outputPath('mobile-touch-city.png') });
    await sameCanvas(page, canvas); expect(errors).toEqual([]);
  });
});
