import { chromium } from '@playwright/test';
import { cpus, arch, platform } from 'node:os';
import { writeFileSync, mkdirSync } from 'node:fs';
async function main(){
const base=process.env.APP_TEST_URL||'http://127.0.0.1:3001';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const records=[];
mkdirSync('docs/screenshots',{recursive:true});
for (const profile of [{name:'desktop',width:1440,height:960,mobile:false},{name:'mobile',width:390,height:844,mobile:true}]) {
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.mobile?2:1,isMobile:profile.mobile,hasTouch:profile.mobile,locale:'zh-CN'});
  const page=await context.newPage();const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  if(profile.mobile){await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:1250000,uploadThroughput:250000});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
  await page.goto(base,{waitUntil:'load'});
  await page.waitForFunction(()=>['webgl','static'].includes(document.querySelector('[data-testid="globe"]')?.getAttribute('data-renderer')||''));
  await page.waitForTimeout(1000);
  const metrics=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return {firstContentfulPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,domContentLoaded:nav.domContentLoadedEventEnd,load:nav.loadEventEnd,transferBytes:resources.reduce((sum,r)=>sum+r.transferSize,nav.transferSize),jsTransferBytes:resources.filter(r=>r.name.includes('.js')).reduce((sum,r)=>sum+r.transferSize,0),resourceCount:resources.length,renderer:document.querySelector('[data-testid="globe"]')?.getAttribute('data-renderer'),maxContentWidth:document.documentElement.scrollWidth};
  });
  await page.screenshot({path:`docs/screenshots/final-home-${profile.name}.png`,fullPage:true});
  const begin=Date.now();await page.getByRole('button',{name:'放飞一个想法',exact:true}).click();await page.getByRole('dialog',{name:'放飞一个想法'}).waitFor();const openDialogMs=Date.now()-begin;await page.keyboard.press('Escape');
  records.push({...profile,network:profile.mobile?'10 Mbps download / 2 Mbps upload / 100 ms RTT, cold cache':'local loopback, cold cache',cpuThrottle:profile.mobile?4:1,...metrics,openDialogMs,errors});
  if(!profile.mobile){await page.goto(`${base}/explore`);await page.locator('.idea-card').first().waitFor();await page.screenshot({path:'docs/screenshots/final-explore-desktop.png',fullPage:true});}
  const session=await (await page.request.get(`${base}/api/app?action=session`)).json();
  if(session.demoAdminAvailable)throw new Error('Production demo must not expose simulated moderation');
  await context.close();
}
await browser.close();
const result={measuredAt:new Date().toISOString(),runtime:process.version,system:`${platform()} ${arch()} ${cpus()[0]?.model}`,browser:browser.version(),build:'Next.js production build, APP_MODE=demo',note:'Chromium headless on a desktop host, software WebGL permitted; simulated viewports/network/CPU, not physical-phone or field measurements. Dialog timing is an automation measurement, not INP. No claim of sustained GPU FPS.',records};
writeFileSync('docs/performance.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
void main().catch(error=>{console.error(error instanceof Error?error.message:'Measurement failed');process.exitCode=1;});
