const previewOrigin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, reducedMotion: 'no-preference' });
await page.goto(`${previewOrigin}`, { waitUntil: 'networkidle' });
await expect(page.locator('[data-testid="globe"]')).toHaveAttribute('data-renderer', 'webgl');
await page.waitForTimeout(1100);
const hover = page.locator('[data-testid="globe"] [role="status"]');
let point;
for (const [x,y] of [[1110,386],[1104,386],[1098,386],[1092,386],[1110,380],[1104,380],[1098,380],[1092,380],[1100,390],[1116,386],[1122,386]]) {
  await page.mouse.move(x,y); await page.waitForTimeout(30);
  if (await hover.count()) { point={x,y}; break; }
}
if(!point) throw new Error('No hover point found for motion test');
await hover.evaluate(element => element.style.visibility='hidden');
await page.screenshot({path:'docs/screenshots/globe-before-focus.png'});
console.log('POINT',point);
await page.mouse.click(point.x,point.y);
await page.waitForTimeout(1500);
console.log('AFTER_CLICK',await page.locator('[data-testid="globe"]').getAttribute('data-renderer'),await page.locator('[role="status"]').count());
await page.screenshot({path:'docs/screenshots/globe-motion-debug.png'});
await expect(page.getByRole('dialog')).toBeVisible();
await page.screenshot({path:'docs/screenshots/globe-focus-region.png'});
await page.keyboard.press('Escape');
await expect(page.getByRole('dialog')).toHaveCount(0);
await page.mouse.move(650,850);
await page.waitForTimeout(1250);
await page.screenshot({path:'docs/screenshots/globe-after-close.png'});
console.log('ANIMATED_REGION_FOCUS_AND_CLOSE',true);
console.log('BROWSER',await browser.version());
await browser.close();
