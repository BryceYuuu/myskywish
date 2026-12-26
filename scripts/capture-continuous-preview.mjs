import { chromium, expect } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';

const origin = new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin;
const output = 'docs/screenshots';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [name, viewport] of [['desktop', {width:1440,height:960}], ['mobile', {width:390,height:844}]]) {
    const context = await browser.newContext({viewport, reducedMotion:'no-preference', recordVideo: name==='desktop' ? {dir:`${output}/continuous-recording-temp`,size:viewport} : undefined});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    await page.route('**/api/app*', route=>{if(route.request().method()!=='GET')throw new Error('Preview capture must be read-only');return route.continue();});
    await page.goto(origin);
    const map=page.getByTestId('geographic-map');
    await expect(page.getByTestId('globe')).toHaveAttribute('data-renderer','webgl');
    await page.waitForTimeout(1200);
    await page.screenshot({path:`${output}/continuous-earth-${name}.png`});
    const canvas=await map.locator('.maplibregl-canvas').elementHandle();
    const bounds=await map.boundingBox();
    await page.mouse.move(bounds.x+bounds.width*(name==='desktop'?.70:.5),bounds.y+bounds.height*(name==='desktop'?.5:.63));
    for(let i=0;i<5;i++){await page.mouse.wheel(0,-180);await page.waitForTimeout(600);}
    await page.screenshot({path:`${output}/continuous-approach-${name}.png`});
    expect(await canvas.evaluate(element=>element===document.querySelector('.maplibregl-canvas'))).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
    expect(errors).toEqual([]);
    console.log(JSON.stringify({name,renderer:await map.getAttribute('data-renderer'),zoom:await map.getAttribute('data-zoom'),sameCanvas:true,errors}));
    const video=page.video();
    await context.close();
    if(video)await video.saveAs(`${output}/continuous-zoom.webm`);
  }
}finally{
  await browser.close();
  await rm(`${output}/continuous-recording-temp`,{recursive:true,force:true});
}
