import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { mockPublic, sampleWish } from './helpers/globe';

const output='docs/screenshots/floating-rigidity/fixtures';
const cases=[
  {id:'kr-seoul',name:'seoul',landmark:'lotte-world-tower'},
  {id:'ae-dubai',name:'dubai',landmark:'burj-khalifa'},
  {id:'za-cape-town',name:'cape-town',landmark:'waterfront-clock-tower'},
  {id:'cn-beijing',name:'beijing',landmark:'cbd'},
];
async function fixture(page:Page,id:string,count=0){
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await mockPublic(page,Array.from({length:count},(_,i)=>sampleWish(`rigidity-${i}`,id)));
  await page.route('**/api/operations?*',route=>{expect(route.request().method()).toBe('GET');return route.fulfill({json:{mode:'demo',scenes:[],asOf:'2026-01-15T16:00:00Z',nextChangeAt:null}});});
}
async function enter(page:Page,id:string){
  await page.goto(`/?city=${id}&webgl=off`);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  const canvas=page.getByTestId('city-backdrop');
  await expect(canvas).toHaveAttribute('data-ready','true');
  await expect(canvas).toHaveAttribute('data-depth-renderer','webgl');
  await expect(canvas).toHaveAttribute('data-depth-model','rigid-plane');
  await expect(canvas).toHaveAttribute('data-cloud-texture','artwork');
}
async function pose(page:Page){return page.getByTestId('lantern-sky').evaluate(node=>({x:Number(node.getAttribute('data-camera-x')),y:Number(node.getAttribute('data-camera-y')),scale:Number(node.getAttribute('data-camera-scale')),max:Number(node.getAttribute('data-camera-max-scale'))}));}
async function renderState(page:Page){return page.getByTestId('city-backdrop').evaluate(node=>({frame:node.getAttribute('data-frame'),x:node.getAttribute('data-look-x'),y:node.getAttribute('data-look-y'),yaw:node.getAttribute('data-depth-yaw'),pitch:node.getAttribute('data-depth-pitch'),cloud:node.getAttribute('data-cloud-time')}));}
async function shot(page:Page,name:string){await mkdir(output,{recursive:true});await page.screenshot({path:`${output}/${name}.png`});}
async function aim(page:Page,x:number,y:number){const box=(await page.getByTestId('lantern-sky').boundingBox())!;await page.mouse.move(box.x+box.width*x,box.y+box.height*y);}

for(const city of cases)test(`${city.name} 正常动态以刚性平面渲染，四向探看与塔楼细节保持相机和昼夜`,async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await fixture(page,city.id);await enter(page,city.id);
  const sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks');
  await expect(sky).toHaveAttribute('data-still','false');await expect(sky).toHaveAttribute('data-total','0');
  await page.getByRole('button',{name:'白天',exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered','1.0000');
  const initial=await pose(page),node=await canvas.elementHandle(),frame=Number(await canvas.getAttribute('data-frame'));
  await expect.poll(async()=>Number(await canvas.getAttribute('data-frame'))).toBeGreaterThan(frame+3);
  for(const detail of [false,true]){
    if(detail){await select.selectOption(city.landmark);await expect(sky).toHaveAttribute('data-landmark-focus',city.landmark);await page.waitForTimeout(700);expect((await pose(page)).scale).toBeGreaterThan(initial.scale*1.3);}
    const camera=await pose(page),cloud=Number(await canvas.getAttribute('data-cloud-time'));
    await aim(page,.1,.35);await page.waitForTimeout(650);const left=await renderState(page);await shot(page,`${city.name}-${detail?'detail':'panorama'}-left`);
    await aim(page,.9,.35);await expect.poll(async()=>Number((await renderState(page)).x)-Number(left.x)).toBeGreaterThan(.5);await page.waitForTimeout(550);
    const right=await renderState(page);expect(Number(right.yaw)-Number(left.yaw)).toBeGreaterThan(.025);await shot(page,`${city.name}-${detail?'detail':'panorama'}-right`);
    await aim(page,.5,.18);await page.waitForTimeout(650);const up=await renderState(page);
    await aim(page,.5,.77);await expect.poll(async()=>Number((await renderState(page)).y)-Number(up.y)).toBeGreaterThan(.35);
    expect(Number((await renderState(page)).pitch)-Number(up.pitch)).toBeGreaterThan(.007);
    expect(await pose(page)).toEqual(camera);expect(Number(await canvas.getAttribute('data-cloud-time'))).toBeGreaterThan(cloud);
    await expect(canvas).toHaveAttribute('data-depth-model','rigid-plane');
    expect(camera.scale).toBeLessThanOrEqual(camera.max+.00002);
  }
  const detailPose=await pose(page);await page.getByRole('button',{name:'夜晚',exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered','0.0000');
  expect(await pose(page)).toEqual(detailPose);expect(await canvas.evaluate((current,old)=>current===old,node)).toBe(true);await shot(page,`${city.name}-detail-night`);
  await select.selectOption('overview');await expect.poll(()=>pose(page)).toEqual(initial);
});

test('手机首尔与迪拜可真实拖动和双指放大，刚性投影与昼夜不重建镜头',async({browser})=>{
  test.setTimeout(90000);
  for(const city of cases.slice(0,2)){
    const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL||'http://127.0.0.1:3002').origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
    try{
      const page=await context.newPage();await fixture(page,city.id);await enter(page,city.id);
      const sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks'),initial=await pose(page),cdp=await context.newCDPSession(page);
      const yaw=Number(await canvas.getAttribute('data-depth-yaw'));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:410,id:1}]});
      for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:320-i*20,y:410,id:1}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect.poll(async()=>(await pose(page)).x).toBeGreaterThan(initial.x+100);
      await expect.poll(async()=>Math.abs(Number(await canvas.getAttribute('data-depth-yaw'))-yaw)).toBeGreaterThan(.001);
      const points=(span:number)=>[{x:195-span/2,y:430,id:1},{x:195+span/2,y:430,id:2}];
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(50)});
      for(let i=1;i<=10;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(50+i*20)});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      expect((await pose(page)).scale).toBeGreaterThan(initial.scale*1.3);expect((await pose(page)).scale).toBeLessThanOrEqual(initial.max+.00002);
      await select.selectOption(city.landmark);await page.waitForTimeout(700);const detail=await pose(page),node=await canvas.elementHandle();
      for(const [label,mix] of [['白天','1.0000'],['夜晚','0.0000']]){
        await page.getByRole('button',{name:label,exact:true}).tap();await expect(canvas).toHaveAttribute('data-daylight-rendered',mix);
        expect(await pose(page)).toEqual(detail);expect(await canvas.evaluate((current,old)=>current===old,node)).toBe(true);await expect(canvas).toHaveAttribute('data-depth-model','rigid-plane');
        await shot(page,`${city.name}-mobile-${label==='白天'?'day':'night'}`);
      }
      await select.selectOption('overview');await expect.poll(()=>pose(page)).toEqual(initial);await expect(sky).toHaveAttribute('data-total','0');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    }finally{await context.close();}
  }
});

test('预览立即冻结探看而云继续，阅读暂停与手动及系统减少动态可恢复',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await fixture(page,'cn-beijing',3);await enter(page,'cn-beijing');
  const canvas=page.getByTestId('city-backdrop'),sky=page.getByTestId('lantern-sky');
  await aim(page,.1,.35);
  const id=await page.locator('.sky-lantern[aria-hidden="false"]').evaluateAll(nodes=>nodes.find(node=>{const r=node.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.sky-lantern')===node;})?.getAttribute('data-idea-id'));
  expect(id).toBeTruthy();const lamp=page.locator(`.sky-lantern[data-idea-id="${id}"]`),lampBox=(await lamp.boundingBox())!;await page.mouse.move(lampBox.x+lampBox.width/2,lampBox.y+lampBox.height/2);await expect(page.getByTestId('sky-wish')).toBeVisible();
  await page.waitForTimeout(70);const held=await renderState(page);await page.waitForTimeout(350);const preview=await renderState(page);
  expect(preview.yaw).toBe(held.yaw);expect(preview.pitch).toBe(held.pitch);expect(Number(preview.cloud)).toBeGreaterThan(Number(held.cloud));await expect(sky).toHaveAttribute('data-flow-state','paused');
  await page.getByRole('button',{name:'走近这个愿望',exact:true}).click();await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();await expect(canvas).toHaveAttribute('data-still','true');
  await page.waitForTimeout(80);const reading=await renderState(page);await page.waitForTimeout(350);expect(await renderState(page)).toEqual(reading);
  await page.keyboard.press('Escape');await expect(page.getByTestId('wish-detail-dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'白天',exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered','1.0000');
  await page.getByRole('button',{name:'减少动态',exact:true}).click();await expect(canvas).toHaveAttribute('data-still','true');await page.waitForTimeout(100);
  const manual=await renderState(page);await aim(page,.9,.35);await page.waitForTimeout(300);expect(await renderState(page)).toEqual(manual);
  await page.getByRole('button',{name:'开启动效',exact:true}).click();await expect(canvas).toHaveAttribute('data-still','false');await expect.poll(async()=>Number((await renderState(page)).frame)).toBeGreaterThan(Number(manual.frame)+2);
  await page.emulateMedia({reducedMotion:'reduce'});await expect(canvas).toHaveAttribute('data-still','true');await page.waitForTimeout(100);
  const system=await renderState(page);await aim(page,.1,.35);await page.waitForTimeout(300);expect(await renderState(page)).toEqual(system);
  await page.emulateMedia({reducedMotion:'no-preference'});await expect(canvas).toHaveAttribute('data-still','false');await expect.poll(async()=>Number((await renderState(page)).frame)).toBeGreaterThan(Number(system.frame)+2);
});
