import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { enterHangzhou, mockPublic, sampleWish } from './helpers/globe';

// These are live CSS/RAF checks. Only Date is fixed for local sunlight; never
// write Animation.currentTime, install a fake RAF clock, or replace the artwork.
test.use({ viewport:{width:1440,height:1000}, video:{mode:'on',size:{width:1440,height:1000}} });
const output = 'docs/screenshots/city-living-motion';
const wishes = Array.from({length:4},(_,i)=>sampleWish(`living-motion-${i}`));

async function openScene(page:Page, day:boolean, items=wishes) {
  await page.clock.setFixedTime(new Date(day?'2026-03-20T04:00:00Z':'2026-01-15T16:00:00Z'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await mockPublic(page,items);
  await enterHangzhou(page);
  await expect(page.getByTestId('city-backdrop')).not.toHaveAttribute('data-renderer','image');
  await expect.poll(async()=>Number(await page.getByTestId('city-backdrop').getAttribute('data-frame'))).toBeGreaterThan(0);
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-lighting-state','ready');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-daylight-rendered',day?'1.0000':'0.0000');
  await page.mouse.move(12,12);
}

async function lamps(page:Page) {
  return page.locator('.sky-lantern[data-flow-slot]').evaluateAll(elements=>elements.map(element=>{
    const drift=element.querySelector('.lantern-drift')!, svg=element.querySelector<SVGSVGElement>('[data-testid="paper-lantern"]')!;
    const flame=svg.querySelector('.sky-lantern-flame')!,paper=svg.querySelector('.sky-lantern-paper')!,light=svg.querySelector('.lantern-firelight')!;
    const style=getComputedStyle(drift),matrix=new DOMMatrix(style.transform);
    const point=new DOMPoint(49,63).matrixTransform(svg.getScreenCTM()!);
    const box=element.getBoundingClientRect();
    return {id:element.getAttribute('data-idea-id')!,slot:element.getAttribute('data-flow-slot')!,
      generation:element.getAttribute('data-flow-generation')!,progress:Number(element.getAttribute('data-flow-progress')),
      screenY:box.y+box.height/2,
      x:matrix.e,y:matrix.f,rotation:Math.atan2(matrix.b,matrix.a)*180/Math.PI,
      running:drift.getAnimations().some(animation=>animation.playState==='running'),
      opacity:Number(getComputedStyle(light).opacity),flame:getComputedStyle(flame).transform,
      flameOpacity:getComputedStyle(flame).opacity,clipPath:getComputedStyle(paper).clipPath,
      position:getComputedStyle(paper).position,point:{x:point.x,y:point.y},
      width:box.width};
  }));
}

async function scenePixels(page:Page) {
  return page.getByTestId('city-backdrop').evaluate((canvas:HTMLCanvasElement)=>{
    const sky=canvas.closest<HTMLElement>('[data-testid="lantern-sky"]')!;
    const scale=Number(sky.dataset.cameraScale),cx=Number(sky.dataset.cameraX),cy=Number(sky.dataset.cameraY);
    const worldWidth=4200,worldHeight=4200*941/1672,viewWidth=canvas.clientWidth,viewHeight=canvas.clientHeight;
    const ratio=canvas.width/viewWidth,context=canvas.getContext('2d')!;
    const region=(x:number,y:number,w:number,h:number)=>{
      const left=Math.max(0,Math.floor(((x*worldWidth-cx)*scale+viewWidth/2)*ratio));
      const top=Math.max(0,Math.floor(((y*worldHeight-cy)*scale+viewHeight/2)*ratio));
      const width=Math.min(canvas.width-left,Math.floor(w*worldWidth*scale*ratio));
      const height=Math.min(canvas.height-top,Math.floor(h*worldHeight*scale*ratio));
      const data=context.getImageData(left,top,width,height).data,result:number[]=[];
      for(let row=0;row<height;row+=4)for(let col=0;col<width;col+=4){const i=(row*width+col)*4;result.push(data[i],data[i+1],data[i+2]);}
      return result;
    };
    return {frame:Number(canvas.dataset.frame),time:Number(canvas.dataset.cloudTime),
      // Raw backdrop pixels exclude every DOM lamp/control. The second patch is
      // inside Hangzhou's pagoda, below the skyline, not water or moving mist.
      sky:region(.34,.18,.08,.14),landmark:region(.661,.598,.016,.034)};
  });
}

function delta(a:number[],b:number[]) {
  expect(a.length).toBe(b.length);expect(a.length).toBeGreaterThan(30);
  let difference=0,changed=0;
  for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);difference+=d;if(d>3)changed++;}
  return {mean:difference/a.length,changed:changed/a.length};
}
const range=(values:number[])=>Math.max(...values)-Math.min(...values);
async function paperColor(page:Page,point:{x:number;y:number}) {
  const screenshot=await page.screenshot({clip:{x:Math.round(point.x)-2,y:Math.round(point.y)-2,width:5,height:5}});
  const {data,info}=await sharp(screenshot).removeAlpha().raw().toBuffer({resolveWithObject:true});
  let sum=0;for(let i=0;i<data.length;i+=info.channels)sum+=data[i+1];
  return sum/(data.length/info.channels);
}

for(const day of [true,false]) test(`${day?'白天':'夜晚'}真实空闲八秒：云层移动、地标不漂，愿望上浮轻摇且火光可见`,async({page},testInfo)=>{
  await openScene(page,day);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','false');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-cloud-mode',day?'sky-advection':'night-clouds');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-cloud-state','running');
  const initial=await lamps(page),target=[...initial].sort((a,b)=>b.width-a.width)[0].id;
  const before=await scenePixels(page),samples:Awaited<ReturnType<typeof lamps>>[number][]=[],colors:number[]=[];
  await mkdir(output,{recursive:true});
  await page.screenshot({path:`${output}/${day?'day':'night'}-start.png`});
  const start=Date.now();
  for(let i=0;i<=16;i++){
    if(i)await page.waitForTimeout(Math.max(0,500*i-(Date.now()-start)));
    const sample=(await lamps(page)).find(item=>item.id===target)!;samples.push(sample);
    expect(sample.running).toBe(true);expect(sample.clipPath).toBe('none');expect(sample.position).toBe('static');
    if(i%2===0)colors.push(await paperColor(page,sample.point));
  }
  const after=await scenePixels(page),skyDelta=delta(before.sky,after.sky),landmarkDelta=delta(before.landmark,after.landmark);
  await page.screenshot({path:`${output}/${day?'day':'night'}-end.png`});
  expect(after.frame-before.frame).toBeGreaterThan(30);
  expect(after.time-before.time).toBeGreaterThan(4);
  expect(skyDelta.mean).toBeGreaterThan(day?.7:.25);
  expect(skyDelta.changed).toBeGreaterThan(day?.02:.005);
  expect(landmarkDelta.mean).toBeLessThan(.5);
  expect(samples.every(value=>value.slot===samples[0].slot&&value.generation===samples[0].generation)).toBe(true);
  expect(samples[0].screenY-samples.at(-1)!.screenY).toBeGreaterThan(4);
  for(let index=1;index<samples.length;index++)expect(samples[index].progress).toBeGreaterThanOrEqual(samples[index-1].progress);
  expect(range(samples.map(value=>value.rotation))).toBeGreaterThan(3);
  expect(range(samples.map(value=>value.opacity))).toBeGreaterThan(.3);
  expect(new Set(samples.map(value=>value.flame)).size).toBeGreaterThan(8);
  expect(range(colors)).toBeGreaterThan(15);
  await testInfo.attach('live-motion-metrics',{contentType:'application/json',body:Buffer.from(JSON.stringify({skyDelta,landmarkDelta,frames:after.frame-before.frame,cloudTime:after.time-before.time,rise:samples[0].screenY-samples.at(-1)!.screenY,sway:range(samples.map(value=>value.rotation)),paperGreenRange:range(colors)}))});
});

test('详情反复暂停后云与灯从真实时钟恢复，关闭后不残留静止',async({page})=>{
  await openScene(page,false);
  for(let attempt=0;attempt<2;attempt++){
    await page.locator('.sky-lantern').first().click();
    await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();
    await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','true');
    await page.waitForTimeout(180);
    const frozen=await scenePixels(page),fixed=await lamps(page);
    await page.waitForTimeout(500);
    const held=await scenePixels(page);
    expect(held.frame).toBe(frozen.frame);expect(held.time).toBe(frozen.time);expect(held.sky).toEqual(frozen.sky);
    expect((await lamps(page)).map(({x,y,rotation,opacity,flame})=>({x,y,rotation,opacity,flame}))).toEqual(fixed.map(({x,y,rotation,opacity,flame})=>({x,y,rotation,opacity,flame})));
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','false');
    await page.getByTestId('lantern-sky').focus();await page.mouse.move(12,12);
    await expect.poll(async()=>Number(await page.getByTestId('city-backdrop').getAttribute('data-frame'))).toBeGreaterThan(frozen.frame+5);
    const resumed=await scenePixels(page),first=(await lamps(page))[1];
    await page.waitForTimeout(650);
    expect(delta(resumed.sky,(await scenePixels(page)).sky).mean).toBeGreaterThan(.005);
    const later=(await lamps(page)).find(value=>value.id===first.id)!;
    expect(Math.abs(later.opacity-first.opacity)).toBeGreaterThan(.005);
    expect(later.flame).not.toBe(first.flame);
  }
});

test('既有手动减少动态与系统偏好会停止动画，明确恢复后全部继续',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('planet-reduce-motion','true'));
  await openScene(page,true);
  const assertStill=async()=>{
    await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','true');
    await page.waitForTimeout(150);const first=await scenePixels(page),light=await lamps(page);
    await page.waitForTimeout(450);const next=await scenePixels(page);
    expect(next.frame).toBe(first.frame);expect(next.sky).toEqual(first.sky);
    expect((await lamps(page)).map(({x,y,opacity,flame})=>({x,y,opacity,flame}))).toEqual(light.map(({x,y,opacity,flame})=>({x,y,opacity,flame})));
  };
  await assertStill();
  await page.getByRole('button',{name:'开启动效',exact:true}).click();
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','false');
  const first=await scenePixels(page);await page.waitForTimeout(700);
  expect(delta(first.sky,(await scenePixels(page)).sky).mean).toBeGreaterThan(.005);
  await page.emulateMedia({reducedMotion:'reduce'});await assertStill();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','false');
  const resumed=await scenePixels(page);
  await expect.poll(async()=>Number(await page.getByTestId('city-backdrop').getAttribute('data-frame'))).toBeGreaterThan(resumed.frame+5);
  expect(await page.evaluate(()=>localStorage.getItem('planet-reduce-motion'))).toBe('false');
});

test('手机密集愿望分批上浮，点击区域随灯移动且预览时暂停',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const wishes=Array.from({length:80},(_,i)=>sampleWish(`living-dense-${i}`));
  await openScene(page,true,wishes);
  const sky=page.getByTestId('lantern-sky');
  await expect(sky).toHaveAttribute('data-total','80');
  await expect(page.locator('.sky-cluster')).toHaveCount(0);
  const active=await lamps(page);
  expect(active.length).toBeGreaterThan(0);expect(active.length).toBeLessThanOrEqual(16);
  expect(new Set(active.map(value=>value.id)).size).toBe(active.length);
  const initial=active.filter(value=>value.progress>.14&&value.progress<.55).sort((a,b)=>b.width-a.width)[0];
  expect(initial).toBeTruthy();
  const lamp=page.locator(`.sky-lantern[data-idea-id="${initial.id}"]`);
  const samples=[initial];
  for(let i=0;i<8;i++){await page.waitForTimeout(400);samples.push((await lamps(page)).find(value=>value.id===initial.id)!);}
  expect(samples.every(sample=>sample.running)).toBe(true);
  expect(samples.every(sample=>sample.generation===initial.generation)).toBe(true);
  expect(initial.screenY-samples.at(-1)!.screenY).toBeGreaterThan(2);
  expect(range(samples.map(sample=>sample.opacity))).toBeGreaterThan(.15);
  await lamp.hover();
  await expect(sky).toHaveAttribute('data-flow-state','paused');
  await expect(page.getByTestId('sky-wish')).toContainText(wishes.find(wish=>wish.id===initial.id)!.body);
  const heldBox=await lamp.boundingBox(),heldProgress=await lamp.getAttribute('data-flow-progress');
  await page.waitForTimeout(400);
  expect(await lamp.boundingBox()).toEqual(heldBox);
  await expect(lamp).toHaveAttribute('data-flow-progress',heldProgress!);
  await lamp.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'走近这个愿望',exact:true}).click();
  await expect(page.getByTestId('wish-detail-dialog')).toContainText(wishes.find(wish=>wish.id===initial.id)!.body);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
