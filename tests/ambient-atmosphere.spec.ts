import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import type { Page } from '@playwright/test';
import { mockPublic } from './helpers/globe';
import { SEED_IDEAS } from '../src/lib/seed';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });

async function open(page:Page) {
  await mockPublic(page,SEED_IDEAS);
  await page.goto('/explore');
  await expect(page.locator('.idea-card').first()).toBeVisible();
  return page.locator('.ambient-atmosphere');
}
const pixels=(page:Page)=>page.locator('.ambient-atmosphere canvas').evaluate((canvas:HTMLCanvasElement)=>canvas.toDataURL());
const frame=async(page:Page)=>Number(await page.locator('.ambient-atmosphere canvas').getAttribute('data-frame'));

test('atmosphere advances real canvas frames and mouse light follows normalized pointer coordinates',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  const atmosphere=await open(page);
  await expect(atmosphere).toHaveAttribute('data-motion','running');
  const first=await frame(page);await expect.poll(()=>frame(page)).toBeGreaterThan(first+2);
  const before=await pixels(page);
  await page.mouse.move(1080,650);await expect(atmosphere).toHaveAttribute('data-pointer','true');
  await expect(atmosphere).toHaveAttribute('data-pointer-x','0.750');
  await expect(atmosphere).toHaveAttribute('data-pointer-y','0.650');
  await page.waitForTimeout(350);expect(await pixels(page)).not.toBe(before);
  expect(await atmosphere.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
  expect(await page.locator('.ambient-atmosphere canvas').evaluate((canvas:HTMLCanvasElement)=>canvas.width<=innerWidth)).toBe(true);
});

test('system and manual reduced motion stop frames and mouse response completely',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const atmosphere=await open(page);
  await expect(atmosphere).toHaveAttribute('data-motion','still');
  await page.waitForTimeout(150);
  const systemFrame=await frame(page),systemPixels=await pixels(page);
  await page.mouse.move(1100,700);await page.waitForTimeout(300);
  expect(await frame(page)).toBe(systemFrame);expect(await pixels(page)).toBe(systemPixels);
  await expect(atmosphere).toHaveAttribute('data-pointer','false');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(atmosphere).toHaveAttribute('data-motion','running');
  await page.getByRole('button',{name:'减少动态',exact:true}).click();
  await expect(atmosphere).toHaveAttribute('data-motion','still');await page.waitForTimeout(150);
  const manualFrame=await frame(page),manualPixels=await pixels(page);
  await page.mouse.move(250,300);await page.waitForTimeout(300);
  expect(await frame(page)).toBe(manualFrame);expect(await pixels(page)).toBe(manualPixels);
  await expect(atmosphere).toHaveAttribute('data-pointer','false');
});

test('a reading dialog and document visibility suspend the atmosphere; closing resumes it',async({page})=>{
  const atmosphere=await open(page);
  await page.locator('.idea-card').first().click();await expect(page.getByRole('dialog')).toBeVisible();
  await expect(atmosphere).toHaveAttribute('data-suspended','true');
  const readingFrame=await frame(page),readingPixels=await pixels(page);
  await page.waitForTimeout(300);expect(await frame(page)).toBe(readingFrame);expect(await pixels(page)).toBe(readingPixels);
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(atmosphere).toHaveAttribute('data-motion','running');await expect.poll(()=>frame(page)).toBeGreaterThan(readingFrame);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(atmosphere).toHaveAttribute('data-suspended','true');const hiddenFrame=await frame(page);
  await page.waitForTimeout(250);expect(await frame(page)).toBe(hiddenFrame);
  await page.evaluate(()=>{Reflect.deleteProperty(document,'hidden');document.dispatchEvent(new Event('visibilitychange'));});
  await expect(atmosphere).toHaveAttribute('data-motion','running');await expect.poll(()=>frame(page)).toBeGreaterThan(hiddenFrame);
});

test.describe('touch atmosphere',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true});
  test('keeps ambient motion without tracking touches or overflowing the page',async({page})=>{
    const atmosphere=await open(page);await expect(atmosphere).toHaveAttribute('data-motion','running');
    const first=await frame(page);await page.touchscreen.tap(375,410);
    await expect(atmosphere).toHaveAttribute('data-pointer','false');await expect.poll(()=>frame(page)).toBeGreaterThan(first);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  });
});

test.describe('home reading mask', () => {
  test('reduced motion redraws the resized English and Japanese hero once, then stays still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockPublic(page, SEED_IDEAS);
    await page.route('https://tiles.openfreemap.org/**', route => route.abort());
    await page.route('https://s3.amazonaws.com/**', route => route.abort());
    await page.goto('/');
    await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready', 'true');
    const atmosphere = page.locator('.ambient-atmosphere'), hero = page.locator('.hero-copy');
    const hash = async () => createHash('sha256').update(await pixels(page)).digest('hex');
    await expect(atmosphere).toHaveAttribute('data-context', 'world');
    await expect(atmosphere).toHaveAttribute('data-motion', 'still');
    await page.waitForTimeout(300);
    for (const locale of ['en', 'ja']) {
      const before = (await hero.boundingBox())!, beforeFrame = await frame(page), beforePixels = await hash();
      await page.locator('.language-switcher select').selectOption(locale);
      await expect.poll(async () => {
        const after = (await hero.boundingBox())!;
        return Math.abs(after.width - before.width) + Math.abs(after.height - before.height);
      }).toBeGreaterThan(1);
      await expect.poll(() => frame(page)).toBeGreaterThan(beforeFrame);
      await expect.poll(hash).not.toBe(beforePixels);
      await page.waitForTimeout(300);
      const settledFrame = await frame(page), settledPixels = await hash();
      await page.waitForTimeout(350);
      expect(await frame(page)).toBe(settledFrame);
      expect(await hash()).toBe(settledPixels);
      await expect(atmosphere).toHaveAttribute('data-motion', 'still');
      await expect(atmosphere).toHaveAttribute('data-pointer', 'false');
    }
  });
});
