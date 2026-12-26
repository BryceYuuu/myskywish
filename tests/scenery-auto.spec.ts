import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { chooseChina, chooseHangzhou, enterHangzhou, mockPublic, sampleWish } from './helpers/globe';

type FirstPaint = { mix: number; brightness: number; png: string };
for (const scenario of [
  { name: '当地正午', time: '2026-03-20T04:00:00Z', min: 1, max: 1, variants: ['hangzhou-day.webp'] },
  { name: '当地午夜', time: '2026-03-20T16:00:00Z', min: 0, max: 0, variants: ['hangzhou.webp'] },
  { name: '当地晨光', time: '2026-03-20T22:00:00Z', min: .30, max: .36, variants: ['hangzhou-day.webp', 'hangzhou.webp'] },
]) test(`${scenario.name}自动首帧已是当地光照，预载和真实画布一致`, async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.setFixedTime(new Date(scenario.time));
  await mockPublic(page, [sampleWish('auto-first-paint')]);
  const requests = new Set<string>();
  page.on('request', request => { const name = new URL(request.url()).pathname.split('/').pop()!; if (/^hangzhou(?:-day)?\.webp$/.test(name)) requests.add(name); });
  await page.addInitScript(() => {
    const target = window as unknown as { firstSceneryPaint?: FirstPaint };
    const observer = new MutationObserver(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="city-backdrop"]');
      if (target.firstSceneryPaint || canvas?.dataset.ready !== 'true') return;
      const context = canvas.getContext('2d'); if (!context) return;
      const pixels = context.getImageData(Math.floor(canvas.width*.12), Math.floor(canvas.height*.18), 32, 32).data;
      let brightness = 0;
      for (let index = 0; index < pixels.length; index += 4) brightness += pixels[index]*.2126 + pixels[index+1]*.7152 + pixels[index+2]*.0722;
      target.firstSceneryPaint = { mix: Number(canvas.dataset.daylightRendered), brightness: brightness/(pixels.length/4), png: canvas.toDataURL() };
      observer.disconnect();
    });
    observer.observe(document, {subtree:true, childList:true, attributes:true, attributeFilter:['data-ready','data-daylight-rendered']});
  });
  await enterHangzhou(page);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-time-mode', 'auto');
  const first = (await page.evaluate(() => (window as unknown as {firstSceneryPaint:FirstPaint}).firstSceneryPaint));
  expect(first.mix).toBeGreaterThanOrEqual(scenario.min);
  expect(first.mix).toBeLessThanOrEqual(scenario.max);
  // Read actual rendered sky pixels, independently of the published light value.
  if (scenario.min === 1) expect(first.brightness).toBeGreaterThan(110);
  if (scenario.max === 0) expect(first.brightness).toBeLessThan(85);
  expect([...requests].sort()).toEqual(scenario.variants);
  await info.attach('first-painted-frame', {body:Buffer.from(first.png.split(',')[1],'base64'),contentType:'image/png'});
});

test('晨光云层只混合一次日照，真实天空像素不被重复加亮', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.clock.setFixedTime(new Date('2026-03-20T22:00:00Z'));
  await mockPublic(page,[sampleWish('dawn-cloud-compositing')]);
  const night=[32,64,96],day=[192,208,224];
  for(const [name,color] of [['hangzhou',night],['hangzhou-day',day]] as const) {
    const image=await sharp({create:{width:1672,height:941,channels:3,background:{r:color[0],g:color[1],b:color[2]}}}).png().toBuffer();
    await page.route(`**/assets/cities/${name}.webp`,route=>route.fulfill({status:200,contentType:'image/png',body:image}));
  }
  await enterHangzhou(page);
  const result=await page.getByTestId('city-backdrop').evaluate((canvas:HTMLCanvasElement)=>{
    const sky=canvas.closest<HTMLElement>('[data-testid="lantern-sky"]')!,scale=Number(sky.dataset.cameraScale);
    const x=(4200*.36-Number(sky.dataset.cameraX))*scale+canvas.clientWidth/2;
    const y=(4200*941/1672*.20-Number(sky.dataset.cameraY))*scale+canvas.clientHeight/2;
    const ratio=canvas.width/canvas.clientWidth;
    const data=canvas.getContext('2d')!.getImageData(Math.round(x*ratio),Math.round(y*ratio),12,12).data;
    const color=[0,0,0];
    for(let i=0;i<data.length;i+=4)for(let c=0;c<3;c++)color[c]+=data[i+c]/(data.length/4);
    return {mix:Number(canvas.dataset.daylightRendered),color};
  });
  expect(result.mix).toBeGreaterThan(.30);expect(result.mix).toBeLessThan(.36);
  for(let channel=0;channel<3;channel++) {
    const expected=night[channel]+(day[channel]-night[channel])*result.mix;
    // A small allowance covers independent translucent clouds and the sun halo.
    // Applying daylight twice would overshoot this range by more than 20 levels.
    expect(Math.abs(result.color[channel]-expected)).toBeLessThan(10);
  }
});

test('白天图片等待时保留地图，不先露出夜景；载入后首帧直接白天', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.clock.setFixedTime(new Date('2026-03-20T04:00:00Z'));
  await mockPublic(page, [sampleWish('auto-delayed-day')]);
  let release!:()=>void;
  const held = new Promise<void>(resolve => {release=resolve;});
  await page.route('**/assets/cities/hangzhou-day.webp', async route => { await held; await route.continue(); });
  await chooseChina(page); await chooseHangzhou(page);
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(page.getByRole('status').filter({hasText:'正在走近这座城市'})).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await expect(page.getByTestId('geographic-map')).toBeVisible();
  release();
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-daylight-rendered','1.0000');
});

test('白天切换夜晚失败仍保留白天，重试原画布成功', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.setFixedTime(new Date('2026-03-20T04:00:00Z'));
  await mockPublic(page,[sampleWish('auto-night-failure')]);
  let failNight = true;
  await page.route('**/assets/cities/hangzhou.webp', route => failNight ? route.abort() : route.continue());
  await enterHangzhou(page);
  const canvas=page.getByTestId('city-backdrop'), original=await canvas.elementHandle();
  const day=await canvas.evaluate((node:HTMLCanvasElement)=>node.toDataURL());
  await page.getByRole('button',{name:'夜晚',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-lighting-state','error');
  await expect(canvas).toHaveAttribute('data-daylight-rendered','1.0000');
  expect(await canvas.evaluate((node:HTMLCanvasElement)=>node.toDataURL())).toBe(day);
  failNight=false;
  await page.getByRole('button',{name:'重试光照',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-daylight-rendered','0.0000');
  expect(await canvas.evaluate((node,prior)=>node===prior,original)).toBe(true);
});
