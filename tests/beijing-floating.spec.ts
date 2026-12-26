import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { chooseHangzhou, mockPublic, sampleWish, selectChina } from './helpers/globe';
import { floatingLandmarks } from '../src/components/globe/floating-city';

const screenshots = 'docs/screenshots/beijing-look';
const wishes = Array.from({length:6}, (_, index) => sampleWish(`beijing-floating-${index}`, 'cn-beijing'));
async function fixture(page: Page, count = 6) {
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await mockPublic(page, [...wishes.slice(0, count), sampleWish('another-city', 'cn-hangzhou')]);
  await page.route('**/api/operations?*', route => {
    expect(route.request().method()).toBe('GET');
    return route.fulfill({json:{mode:'demo', scenes:[], asOf:'2026-01-15T16:00:00Z', nextChangeAt:null}});
  });
}
async function enter(page: Page, query = '') {
  await page.goto(`/?city=cn-beijing${query}`);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey', 'sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-presentation', 'floating-city');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-cloud-texture', 'artwork');
}
async function hittableLamp(page: Page) {
  const id = await page.locator('.sky-lantern[aria-hidden="false"]').evaluateAll(nodes => {
    const found = nodes.find(node => { const bounds=node.getBoundingClientRect(); const hit=document.elementFromPoint(bounds.x+bounds.width/2,bounds.y+bounds.height/2); return hit?.closest('.sky-lantern')===node; });
    return found?.getAttribute('data-idea-id');
  });
  expect(id).toBeTruthy();
  return page.locator(`.sky-lantern[data-idea-id="${id}"]`);
}
async function settleScreenshot(page: Page, name: string) {
  await mkdir(screenshots,{recursive:true});
  await page.screenshot({path:`${screenshots}/${name}.png`});
}

test('北京快捷入口使用真实城市愿望，hover世界坐标回应与昼夜保留同一镜头', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'}); await fixture(page); await enter(page);
  const sky=page.getByTestId('lantern-sky'), backdrop=page.getByTestId('city-backdrop');
  await expect(sky).toHaveAttribute('data-total','6'); await expect(page.locator('.sky-lantern')).toHaveCount(6); await expect(page.locator('.sky-lantern[data-idea-id="another-city"]')).toHaveCount(0);
  const firstFrame=await backdrop.getAttribute('data-frame'); await page.waitForTimeout(900); expect(await backdrop.getAttribute('data-frame')).not.toBe(firstFrame);
  await settleScreenshot(page,'night-desktop');
  const lamp=await hittableLamp(page), hover=await lamp.boundingBox(); await page.mouse.move(hover!.x+hover!.width/2,hover!.y+hover!.height/2); await expect(page.getByTestId('sky-wish')).toBeVisible(); await expect(sky).toHaveAttribute('data-flow-state','paused');
  const [lampBounds,skyBounds] = await Promise.all([lamp.boundingBox(),sky.boundingBox()]);
  const camera=await sky.evaluate(node=>({x:Number(node.getAttribute('data-camera-x')),y:Number(node.getAttribute('data-camera-y')),scale:Number(node.getAttribute('data-camera-scale')),width:node.clientWidth,height:node.clientHeight}));
  const expected={x:camera.x+((lampBounds!.x+lampBounds!.width/2-skyBounds!.x)*camera.width/skyBounds!.width-camera.width/2)/camera.scale,y:camera.y+((lampBounds!.y+lampBounds!.height/2-skyBounds!.y)*camera.height/skyBounds!.height-camera.height/2)/camera.scale};
  expect(Math.abs(Number(await backdrop.getAttribute('data-response-x'))-expected.x)).toBeLessThan(1); expect(Math.abs(Number(await backdrop.getAttribute('data-response-y'))-expected.y)).toBeLessThan(1);
  await expect.poll(async()=>Number(await backdrop.getAttribute('data-response-strength'))).toBeGreaterThan(.6);
  const held=await page.locator('.sky-lantern').evaluateAll(nodes=>nodes.map(node=>(node as HTMLElement).style.transform)); await page.waitForTimeout(450); expect(await page.locator('.sky-lantern').evaluateAll(nodes=>nodes.map(node=>(node as HTMLElement).style.transform))).toEqual(held);
  await settleScreenshot(page,'response-desktop');
  await page.getByRole('button',{name:'走近这个愿望',exact:true}).click(); await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
  await expect(backdrop).toHaveAttribute('data-still','true'); const pausedFrame=await backdrop.getAttribute('data-frame'); await page.waitForTimeout(450); expect(await backdrop.getAttribute('data-frame')).toBe(pausedFrame);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0);
  const original=await backdrop.elementHandle(), pose=await sky.evaluate(node=>[node.getAttribute('data-camera-x'),node.getAttribute('data-camera-y'),node.getAttribute('data-camera-scale')]);
  await page.getByRole('button',{name:'白天',exact:true}).click(); await expect.poll(async()=>Number(await backdrop.getAttribute('data-daylight-rendered'))).toBeGreaterThan(.98);
  expect(await backdrop.evaluate((node, prior)=>node===prior,original)).toBe(true); expect(await sky.evaluate(node=>[node.getAttribute('data-camera-x'),node.getAttribute('data-camera-y'),node.getAttribute('data-camera-scale')])).toEqual(pose);
  await settleScreenshot(page,'day-desktop');
  await page.getByRole('button',{name:'返回地图',exact:true}).click(); await expect(sky).toHaveCount(0); await page.waitForTimeout(400); await expect(sky).toHaveCount(0);
  await selectChina(page); await chooseHangzhou(page); await page.getByRole('button',{name:'走进城市夜空',exact:true}).click(); await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky'); await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','1'); await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-presentation','floating-city'); await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id','hangzhou'); await expect(page.getByTestId('scene-landmarks').locator('option[value="temple"]')).toHaveCount(0);
});

test('减少动态只在交互时绘制静态云边回应，空北京仍可探索并退回地球', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'}); await fixture(page); await enter(page,'&webgl=off');
  const backdrop=page.getByTestId('city-backdrop'); const lamp=await hittableLamp(page);
  const before=await backdrop.evaluate((node:HTMLCanvasElement)=>node.toDataURL()); await lamp.focus(); await expect(page.getByTestId('sky-wish')).toBeVisible(); await expect.poll(async()=>Number(await backdrop.getAttribute('data-response-strength'))).toBeGreaterThan(.8);
  const response=await backdrop.evaluate((node:HTMLCanvasElement)=>node.toDataURL()); expect(response).not.toBe(before); await page.waitForTimeout(500); expect(await backdrop.evaluate((node:HTMLCanvasElement)=>node.toDataURL())).toBe(response);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('sky-wish')).toHaveCount(0); await expect.poll(async()=>Number(await backdrop.getAttribute('data-response-strength'))).toBe(0);
  await page.getByRole('button',{name:'回到地球',exact:true}).click(); await expect(page.getByTestId('lantern-sky')).toHaveCount(0); await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','world');
  await page.unroute('**/api/app*'); await mockPublic(page,[]); await page.goto('/?city=cn-beijing&webgl=off'); await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky'); await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','0'); await expect(page.locator('.sky-lantern')).toHaveCount(0); await expect(page.getByText('这里还没有愿望，先看看这片风景')).toBeVisible();
});

test('手机点灯先预览回应再开详情，关闭后灯与画面恢复且无横向溢出', async ({browser}) => {
  const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}); const page=await context.newPage();
  try {
    await fixture(page); await enter(page,'&webgl=off'); const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop');
    await page.waitForTimeout(650); await settleScreenshot(page,'night-mobile');
    const lamp=await hittableLamp(page), touch=await lamp.boundingBox(); await page.touchscreen.tap(touch!.x+touch!.width/2,touch!.y+touch!.height/2); await expect(page.getByTestId('sky-wish')).toBeVisible(); await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0); await expect.poll(async()=>Number(await backdrop.getAttribute('data-response-strength'))).toBeGreaterThan(.6); await settleScreenshot(page,'response-mobile');
    const held=await lamp.getAttribute('data-flow-progress'); await page.waitForTimeout(400); await expect(lamp).toHaveAttribute('data-flow-progress',held!);
    await page.getByRole('button',{name:'走近这个愿望',exact:true}).tap(); await expect(page.getByTestId('wish-detail-dialog')).toBeVisible(); await expect(backdrop).toHaveAttribute('data-still','true'); const frame=await backdrop.getAttribute('data-frame'); await page.waitForTimeout(400); await expect(backdrop).toHaveAttribute('data-frame',frame!);
    await page.getByTestId('wish-detail-dialog').getByRole('button',{name:'关闭',exact:true}).tap(); await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0);
    await page.getByRole('button',{name:'白天',exact:true}).tap(); await expect.poll(async()=>Number(await backdrop.getAttribute('data-daylight-rendered'))).toBeGreaterThan(.98); await settleScreenshot(page,'day-mobile');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1); await expect(sky).toHaveAttribute('data-total','6');
  } finally { await context.close(); }
});

test('真实时钟下展示云层、升灯、云边回应与昼夜切换',async({browser})=>{
    const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL || 'http://127.0.0.1:3002').origin,viewport:{width:1280,height:800},recordVideo:{dir:'test-results/beijing-look/video',size:{width:1280,height:800}}});
    const page=await context.newPage();
    try {
    await page.emulateMedia({reducedMotion:'no-preference'}); await fixture(page); await enter(page); await page.waitForTimeout(3200);
    const lamp=await hittableLamp(page), hover=await lamp.boundingBox(); await page.mouse.move(hover!.x+hover!.width/2,hover!.y+hover!.height/2); await expect(page.getByTestId('sky-wish')).toBeVisible(); await page.waitForTimeout(1800);
    await page.mouse.move(30,500); await page.getByRole('button',{name:'白天',exact:true}).click(); await expect.poll(async()=>Number(await page.getByTestId('city-backdrop').getAttribute('data-daylight-rendered'))).toBeGreaterThan(.98); await page.waitForTimeout(2200);
    const video=page.video(); await context.close(); await mkdir('docs/recordings',{recursive:true}); await video?.saveAs('docs/recordings/beijing-look-fixture.webm');
    } finally { await context.close(); }
});

async function cameraState(page:Page) {
  return page.getByTestId('lantern-sky').evaluate(node=>({x:Number(node.getAttribute('data-camera-x')),y:Number(node.getAttribute('data-camera-y')),scale:Number(node.getAttribute('data-camera-scale')),max:Number(node.getAttribute('data-camera-max-scale')),width:node.clientWidth,height:node.clientHeight}));
}

test('左右探看保持真实相机，建筑导航与双击聚焦清晰细节，键盘可中断镜头',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await fixture(page);await enter(page,'&webgl=off');
  const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),landmarks=page.getByTestId('scene-landmarks');
  await expect(backdrop).toHaveAttribute('data-depth-renderer','webgl');
  const initial=await cameraState(page),box=(await sky.boundingBox())!;
  await page.mouse.move(box.x+box.width*.1,box.y+box.height*.26);
  await expect.poll(async()=>Number(await backdrop.getAttribute('data-look-x'))).toBeLessThan(-.6);
  await settleScreenshot(page,'look-left');
  const left=Number(await backdrop.getAttribute('data-depth-yaw'));
  await page.mouse.move(box.x+box.width*.9,box.y+box.height*.26);
  await expect.poll(async()=>Number(await backdrop.getAttribute('data-look-x'))).toBeGreaterThan(.6);
  expect(Number(await backdrop.getAttribute('data-depth-yaw'))-left).toBeGreaterThan(.04);
  expect(await cameraState(page)).toEqual(initial);await settleScreenshot(page,'look-right');
  const lamp=await hittableLamp(page),lampBox=(await lamp.boundingBox())!;
  await page.mouse.move(box.x+box.width*.1,box.y+box.height*.26);
  await page.mouse.move(lampBox.x+lampBox.width/2,lampBox.y+lampBox.height/2);
  await expect(page.getByTestId('sky-wish')).toBeVisible();await page.waitForTimeout(60);
  const heldYaw=await backdrop.getAttribute('data-depth-yaw'),runningFrame=await backdrop.getAttribute('data-frame');
  await page.waitForTimeout(350);await expect(backdrop).toHaveAttribute('data-depth-yaw',heldYaw!);expect(await backdrop.getAttribute('data-frame')).not.toBe(runningFrame);
  for(const id of ['temple','palace','wall','cbd']){
    await landmarks.selectOption(id);
    await expect(sky).toHaveAttribute('data-landmark-focus',id);
    await expect.poll(async()=>(await cameraState(page)).scale).toBeGreaterThan(initial.scale*1.8);
    await page.waitForTimeout(660);
    const pose=await cameraState(page),anchor=floatingLandmarks(pose).find(item=>item.id===id)!;
    expect(pose.scale).toBeLessThanOrEqual(pose.max+.00002);
    expect(Math.abs((anchor.x-pose.x)*pose.scale)).toBeLessThan(pose.width*.3);
    expect(Math.abs((anchor.y-pose.y)*pose.scale)).toBeLessThan(pose.height*.3);
    await expect(page.locator('.city-backdrop')).toHaveCSS('filter','blur(0px)');
    if(id==='temple'||id==='palace')await settleScreenshot(page,`detail-${id}`);
  }
  await landmarks.selectOption('overview');await page.waitForTimeout(680);expect(await cameraState(page)).toEqual(initial);
  // The upper sky is deliberately not a landmark hit target.
  await page.mouse.dblclick(box.x+box.width*.3,box.y+box.height*.18);await page.waitForTimeout(250);expect(await cameraState(page)).toEqual(initial);
  const wall=floatingLandmarks(initial).find(item=>item.id==='wall')!;
  await page.mouse.dblclick(box.x+((wall.x-initial.x)*initial.scale+initial.width/2)*box.width/initial.width,box.y+((wall.y-initial.y)*initial.scale+initial.height/2)*box.height/initial.height);
  await expect(sky).toHaveAttribute('data-landmark-focus','wall');
  await landmarks.selectOption('temple');await page.waitForTimeout(100);await sky.focus();await page.keyboard.press('ArrowRight');
  await expect(sky).toHaveAttribute('data-landmark-focus','free');await page.waitForTimeout(40);const interrupted=await cameraState(page);await page.waitForTimeout(660);expect(await cameraState(page)).toEqual(interrupted);
});

test('北京缩放上限贯穿按钮与滚轮，减少动态静止且四语控制可读',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await fixture(page);await enter(page,'&webgl=off');
  const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),landmarks=page.getByTestId('scene-landmarks');
  const box=(await sky.boundingBox())!;
  await page.mouse.move(box.x+box.width*.1,box.y+box.height*.25);await page.waitForTimeout(150);
  const before=await backdrop.evaluate((node:HTMLCanvasElement)=>node.toDataURL());
  await page.mouse.move(box.x+box.width*.9,box.y+box.height*.25);await page.waitForTimeout(250);
  expect(await backdrop.evaluate((node:HTMLCanvasElement)=>node.toDataURL())).toBe(before);
  await expect(backdrop).toHaveAttribute('data-look-x','0.00000');
  const plus=page.getByRole('button',{name:'放大场景',exact:true});
  for(let i=0;i<8&&await plus.isEnabled();i++){
    const previous=(await cameraState(page)).scale;await plus.click();
    await expect.poll(async()=>(await cameraState(page)).scale).toBeGreaterThan(previous);
  }
  await expect(plus).toBeDisabled();const maximum=await cameraState(page);expect(maximum.scale).toBeLessThanOrEqual(maximum.max+.00002);
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.3);await page.mouse.wheel(0,-1600);await page.waitForTimeout(150);expect((await cameraState(page)).scale).toBeLessThanOrEqual(maximum.max+.00002);
  await page.setViewportSize({width:360,height:800});
  for(const locale of ['zh-CN','zh-TW','en','ja']){
    await page.locator('.language-switcher select').selectOption(locale);
    await landmarks.selectOption('temple');
    const controls=await landmarks.boundingBox();expect(controls!.x).toBeGreaterThanOrEqual(0);expect(controls!.x+controls!.width).toBeLessThanOrEqual(360);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await settleScreenshot(page,`controls-360-${locale}`);
  }
});

test('手机拖动和双指细看仍可回全景，深度WebGL丢失后静态图继续可用',async({browser})=>{
  const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL||'http://127.0.0.1:3002').origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),page=await context.newPage();
  try{
    await page.addInitScript(()=>{
      const contexts:WebGLRenderingContext[]=[];(window as unknown as {depthContexts:WebGLRenderingContext[]}).depthContexts=contexts;
      const original=HTMLCanvasElement.prototype.getContext as unknown as (this:HTMLCanvasElement,...args:unknown[])=>unknown;
      HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:unknown[]){const value=original.apply(this,args);if(args[0]==='webgl'&&value&&typeof value==='object'&&'getExtension' in value)contexts.push(value as WebGLRenderingContext);return value;} as typeof HTMLCanvasElement.prototype.getContext;
    });
    await fixture(page);await enter(page,'&webgl=off');
    const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),landmarks=page.getByTestId('scene-landmarks'),initial=await cameraState(page);
    await expect(backdrop).toHaveAttribute('data-depth-renderer','webgl');
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:410,id:1}]});
    for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:320-i*22,y:410,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(async()=>(await cameraState(page)).x).toBeGreaterThan(initial.x+200);
    await page.waitForTimeout(300);await settleScreenshot(page,'look-mobile-drag');
    const points=(distance:number)=>[{x:195-distance/2,y:430,id:1},{x:195+distance/2,y:430,id:2}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(35)});
    for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(35+i*22)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(100);const close=await cameraState(page);expect(close.scale).toBeGreaterThan(initial.scale*1.8);expect(close.scale).toBeLessThanOrEqual(close.max+.00002);
    await landmarks.selectOption('temple');await page.waitForTimeout(680);await settleScreenshot(page,'detail-mobile-temple');
    await landmarks.selectOption('overview');await page.waitForTimeout(680);expect(await cameraState(page)).toEqual(initial);
    const lost=await page.evaluate(()=>{const contexts=(window as unknown as {depthContexts:WebGLRenderingContext[]}).depthContexts;const gl=contexts.find(context=>!(context.canvas as HTMLCanvasElement).isConnected&&context.getContextAttributes()?.depth===false);const extension=gl?.getExtension('WEBGL_lose_context');extension?.loseContext();return !!extension;});expect(lost).toBe(true);
    await expect(backdrop).toHaveAttribute('data-depth-renderer','flat');await landmarks.selectOption('palace');await page.waitForTimeout(680);await expect(backdrop).toHaveAttribute('data-ready','true');await expect(sky).toHaveAttribute('data-total','6');
    await settleScreenshot(page,'depth-fallback-mobile');
  }finally{await context.close();}
});
