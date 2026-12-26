import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { CITY_SCENES } from '../src/lib/city-scenes';
import { floatingProfileFor } from '../src/lib/floating-city-default';
import { floatingLandmarks } from '../src/components/globe/floating-city';
import { clampSkyCamera } from '../src/lib/sky-spatial';

const additions=["cn-huaian"];
const directory='docs/screenshots/huaian';

async function readOnlySession(page:Page) {
  const writes:string[]=[],errors:string[]=[],loaded=new Set<string>();
  await page.emulateMedia({reducedMotion:'no-preference'});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{const path=new URL(response.url()).pathname;if(path.startsWith('/assets/cities/')&&response.ok())loaded.add(path);});
  // Read real content; abort every attempted mutation before it reaches the app.
  await page.route('**/api/**',route=>{
    if(!['GET','HEAD'].includes(route.request().method())){writes.push(`${route.request().method()} ${route.request().url()}`);return route.abort();}
    return route.continue();
  });
  return {writes,errors,loaded};
}
async function enter(page:Page,id:string) {
  await page.goto(`/?city=${id}`);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id',CITY_SCENES[id].id);
  const canvas=page.getByTestId('city-backdrop');
  await expect(canvas).toHaveAttribute('data-ready','true');
  await expect(canvas).toHaveAttribute('data-depth-renderer','webgl');
  await expect(canvas).toHaveAttribute('data-depth-model','rigid-plane');
  await expect(canvas).toHaveAttribute('data-depth-revision','rigid-plane-v1');
  await expect(canvas).toHaveAttribute('data-depth-vertex-count','4');
  await expect(canvas).toHaveAttribute('data-depth-index-count','6');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-still','false');
}
async function camera(page:Page) {
  return page.getByTestId('lantern-sky').evaluate(node=>({x:node.getAttribute('data-camera-x'),y:node.getAttribute('data-camera-y'),scale:Number(node.getAttribute('data-camera-scale'))}));
}
async function aim(page:Page,direction:'left'|'right') {
  const point=await page.getByTestId('lantern-sky').evaluate((node,direction)=>{
    const rect=node.getBoundingClientRect();
    for(const edge of [.02,.05,.1])for(const across of [.5,.35,.65,.25,.75]) {
      const x=rect.x+rect.width*(direction==='left'?edge:1-edge),y=rect.y+rect.height*across,target=document.elementFromPoint(x,y);
      if(target&&node.contains(target)&&!target.closest('button,select,label,summary,.sky-lantern,.sky-wish,.scenery-time-controls,.panorama-controls'))return {x,y};
    }
    return null;
  },direction);
  expect(point).toBeTruthy();await page.mouse.move(point!.x,point!.y);
  const look=()=>page.getByTestId('city-backdrop').getAttribute('data-look-x').then(Number);
  if(direction==='left')await expect.poll(look).toBeLessThan(-.6);
  else await expect.poll(look).toBeGreaterThan(.6);
  return look();
}

for(const city of additions)test(`${city}: real day/night, rigid look and all three landmark details`,async({page})=>{
  test.setTimeout(60000);
  const evidence=await readOnlySession(page);await enter(page,city);
  const scene=CITY_SCENES[city],profile=floatingProfileFor(scene),sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks');
  const output=`${directory}/${scene.id}`;await mkdir(output,{recursive:true});
  const initial=await camera(page),actualWishes=Number(await sky.getAttribute('data-total'));
  const viewport=await sky.evaluate(node=>({width:node.clientWidth,height:node.clientHeight}));
  expect(profile.landmarks).toHaveLength(3);await expect(select.locator('option')).toHaveCount(4);
  const looks:{light:string;left:number;right:number}[]=[];
  for(const [light,label,value] of [['day','白天','1.0000'],['night','夜晚','0.0000']] as const){
    await page.getByRole('button',{name:label,exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered',value);
    const left=await aim(page,'left'),right=await aim(page,'right');expect(right-left).toBeGreaterThan(1.2);
    expect(await camera(page)).toEqual(initial);looks.push({light,left,right});
    await page.screenshot({path:`${output}/${light}-desktop.png`});
  }
  for(const landmark of profile.landmarks){
    await select.selectOption(landmark.id);await expect(sky).toHaveAttribute('data-landmark-focus',landmark.id);
    await expect.poll(async()=>(await camera(page)).scale).toBeGreaterThan(initial.scale*1.05);
    await expect(sky).toHaveAttribute('data-detail-view','true');
    const target=clampSkyCamera(floatingLandmarks(viewport,profile).find(point=>point.id===landmark.id)!,viewport);
    await expect.poll(()=>camera(page)).toEqual({x:target.x.toFixed(3),y:target.y.toFixed(3),scale:Number(target.scale.toFixed(5))});
    await expect(canvas).toHaveAttribute('data-depth-revision','rigid-plane-v1');
    await select.selectOption('overview');await expect.poll(()=>camera(page)).toEqual(initial);
  }
  expect(evidence.loaded.has(scene.image)).toBe(true);expect(evidence.loaded.has(scene.dayImage)).toBe(true);
  expect(evidence.errors).toEqual([]);expect(evidence.writes).toEqual([]);
  await writeFile(`${output}/evidence.json`,JSON.stringify({city,scene:scene.id,actualWishes,looks,landmarks:profile.landmarks.map(point=>point.id),loaded:[...evidence.loaded],errors:evidence.errors,writes:evidence.writes},null,2));
});

test('Huaian mobile: actual touch drag, day/night and detail restoration',async({browser})=>{
  test.setTimeout(60000);
  const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL||'http://127.0.0.1:3002').origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),page=await context.newPage();
  try {
    const evidence=await readOnlySession(page);await enter(page,'cn-huaian');
    const sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks'),initial=await camera(page);
    const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:410,id:1}]});
    for(let step=1;step<=8;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:320-step*20,y:410,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(async()=>Number((await camera(page)).x)).toBeGreaterThan(Number(initial.x)+100);
    await select.selectOption(floatingProfileFor(CITY_SCENES['cn-huaian']).landmarks[0].id);
    await expect(sky).toHaveAttribute('data-detail-view','true');
    const viewport=await sky.evaluate(node=>({width:node.clientWidth,height:node.clientHeight}));
    const target=clampSkyCamera(floatingLandmarks(viewport,floatingProfileFor(CITY_SCENES['cn-huaian']))[0],viewport);
    await expect.poll(()=>camera(page)).toEqual({x:target.x.toFixed(3),y:target.y.toFixed(3),scale:Number(target.scale.toFixed(5))});
    await mkdir(`${directory}/huaian`,{recursive:true});
    for(const [light,label,value] of [['day','白天','1.0000'],['night','夜晚','0.0000']] as const){
      await page.getByRole('button',{name:label,exact:true}).tap();
      await expect(sky).toHaveAttribute('data-time-mode',light);
      await expect(canvas).toHaveAttribute('data-daylight-rendered',value);
      await page.screenshot({path:`${directory}/huaian/detail-${light}-mobile.png`});
    }
    await select.selectOption('overview');await expect.poll(()=>camera(page)).toEqual(initial);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    expect(evidence.errors).toEqual([]);expect(evidence.writes).toEqual([]);
    await writeFile(`${directory}/huaian/mobile-evidence.json`,JSON.stringify({actualWishes:Number(await sky.getAttribute('data-total')),restoredCamera:await camera(page),loaded:[...evidence.loaded],errors:evidence.errors,writes:evidence.writes},null,2));
  } finally {await context.close();}
});
