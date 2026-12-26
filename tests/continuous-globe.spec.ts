import { expect, test } from '@playwright/test';
import type { ElementHandle, Locator, Page } from '@playwright/test';
import sharp from 'sharp';
import { chooseChina, chooseHangzhou, DETAIL_STYLE, DETAIL_TILEJSON, makePointVectorTile, mockPublic, selectChina } from './helpers/globe';

test.use({launchOptions:{args:['--enable-unsafe-swiftshader']}});
test.beforeEach(async ({ page }) => {
  // These image-failure fixtures intercept the night artwork. Pin only Date;
  // wheel easing, requestAnimationFrame and real network delays keep running.
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
});
const zoom=async(map:Locator)=>Number(await map.getAttribute('data-zoom'));
const center=async(map:Locator)=>({lat:Number(await map.getAttribute('data-center-lat')),lng:Number(await map.getAttribute('data-center-lng'))});
async function sameCanvas(page:Page,original:ElementHandle<HTMLElement|SVGElement>){
  expect(await original.evaluate(node=>node.isConnected&&node===document.querySelector('[data-testid="geographic-map"] .maplibregl-canvas'))).toBe(true);
  await expect(page.locator('.maplibregl-canvas')).toHaveCount(1);
}
async function localReady(page:Page){
  const map=page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-renderer','maplibre',{timeout:6000});
  await expect(map).toHaveAttribute('data-earth-ready','true',{timeout:6000});
  await expect(map).toHaveAttribute('data-local-ready','true',{timeout:6000});
  await expect(page.locator('.map-loading')).toHaveCount(0);
  await expect(page.getByText('正在展开地图',{exact:true})).toHaveCount(0);
  return map;
}
async function dragMap(page:Page,map:Locator){
  const previous=await center(map),bounds=(await map.boundingBox())!;
  await page.mouse.move(bounds.x+bounds.width*.50,bounds.y+bounds.height*.65);
  await page.mouse.down();await page.mouse.move(bounds.x+bounds.width*.62,bounds.y+bounds.height*.62,{steps:12});await page.mouse.up();
  await expect.poll(async()=>Math.abs((await center(map)).lng-previous.lng)).toBeGreaterThan(.005);
}

test('同一MapLibre地球连续滚轮缩放与平移，世界阈值和自动地区识别不重置相机',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
  await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await page.route('https://s3.amazonaws.com/**',route=>route.abort());
  await page.goto('/');const map=await localReady(page),globe=page.getByTestId('globe');
  await expect(globe).toHaveAttribute('data-journey','world');
  await expect(map).toHaveAttribute('data-overview','true');
  const canvas=map.locator('.maplibregl-canvas'),original=(await canvas.elementHandle())!;
  const beforeBounds=(await canvas.boundingBox())!;let previous=await zoom(map);
  // Real wheel input: no control click or programmatic camera replacement.
  for(let step=0;step<12&&previous<7;step++){
    const bounds=(await canvas.boundingBox())!;
    await page.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.5);
    await page.mouse.wheel(0,-220);
    await expect.poll(()=>zoom(map)).toBeGreaterThan(previous+.02);
    await page.waitForTimeout(220);
    const current=await zoom(map);
    expect(current-previous).toBeLessThan(1.7);previous=current;
    await sameCanvas(page,original);
  }
  await expect(globe).toHaveAttribute('data-journey','map');
  await expect(map).toHaveAttribute('data-overview','false');
  expect(previous).toBeGreaterThan(5);
  const afterBounds=(await canvas.boundingBox())!;
  for(const key of ['x','y','width','height'] as const)expect(Math.abs(afterBounds[key]-beforeBounds[key])).toBeLessThan(2);
  await dragMap(page,map);
  await page.waitForTimeout(500);const settled=await center(map),settledZoom=await zoom(map);
  await page.waitForTimeout(900);
  expect(Math.abs((await center(map)).lat-settled.lat)).toBeLessThan(.02);
  expect(Math.abs((await center(map)).lng-settled.lng)).toBeLessThan(.02);
  expect(Math.abs(await zoom(map)-settledZoom)).toBeLessThan(.02);
  await sameCanvas(page,original);
  // A reverse wheel also moves the same camera; crossing back never mounts a second map.
  await page.mouse.wheel(0,220);
  await expect.poll(()=>zoom(map)).toBeLessThan(settledZoom-.02);
  await sameCanvas(page,original);
});

for(const stage of ['style','tilejson','glyph'] as const){
  test(`${stage}外部请求延迟12秒时，本地NASA与国家地图立即可交互且不换Canvas`,async({page})=>{
    test.setTimeout(35000);
    await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
    const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
    let started=0,finished=false;
    const vectorTile=makePointVectorTile();
    await page.route('https://s3.amazonaws.com/**',route=>route.abort());
    await page.route('https://tiles.openfreemap.org/**',async route=>{
      const pathname=new URL(route.request().url()).pathname;
      const kind=pathname.includes('/styles/')?'style':pathname.endsWith('controlled-tiles.json')?'tilejson':pathname.includes('/controlled-fonts/')?'glyph':'tile';
      if(kind===stage){
        if(!started)started=Date.now();
        await new Promise(resolve=>setTimeout(resolve,12000));finished=true;
        if(!page.isClosed())await route.fulfill({status:503,body:'Controlled delayed external map response'}).catch(()=>{});
      }else if(kind==='style')await route.fulfill({json:DETAIL_STYLE});
      else if(kind==='tilejson')await route.fulfill({json:DETAIL_TILEJSON});
      else if(kind==='glyph')await route.abort();
      else await route.fulfill({contentType:'application/x-protobuf',body:vectorTile});
    });
    await page.goto('/');const map=await localReady(page);
    const canvas=map.locator('.maplibregl-canvas'),original=(await canvas.elementHandle())!;
    const screenshot=await canvas.screenshot();
    const info=await sharp(screenshot).metadata();
    const stats=await sharp(screenshot).extract({left:Math.floor(info.width!*.30),top:Math.floor(info.height!*.30),width:Math.floor(info.width!*.40),height:Math.floor(info.height!*.40)}).stats();
    expect(Math.max(...stats.channels.slice(0,3).map(channel=>channel.stdev))).toBeGreaterThan(12);
    await selectChina(page);await expect(map).toHaveAttribute('data-country','CN');
    if(stage==='glyph')await chooseHangzhou(page);
    await expect.poll(()=>started,{timeout:6000}).toBeGreaterThan(0);
    expect(finished).toBe(false);
    const before=await zoom(map);await page.getByRole('button',{name:'放大地图',exact:true}).click();
    await expect.poll(()=>zoom(map)).toBeGreaterThan(before);
    await dragMap(page,map);await sameCanvas(page,original);
    expect(finished).toBe(false);
    await expect.poll(()=>finished,{timeout:15000}).toBe(true);
    expect(Date.now()-started).toBeGreaterThanOrEqual(12000);
    await sameCanvas(page,original);await expect(map).toHaveAttribute('data-earth-ready','true');
    expect(errors).toEqual([]);
  });
}

test('城市图片慢载时地图保留可操作且可取消，迟到图片不能擅自切换，首帧完成才进入夜空',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
  await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
  let release:()=>void=()=>{},requested=false,responded=false;
  const waiting=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/cities/hangzhou.webp',async route=>{
    requested=true;await waiting;
    if(!page.isClosed()){await route.fulfill({path:'public/assets/cities/hangzhou.webp'});responded=true;}
  });
  await chooseChina(page,'/');await chooseHangzhou(page);const map=await localReady(page),globe=page.getByTestId('globe');
  const original=(await map.locator('.maplibregl-canvas').elementHandle())!;
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect.poll(()=>requested).toBe(true);
  await expect(page.locator('.earth-city-status')).toContainText('正在走近这座城市');
  await expect(globe).toHaveAttribute('data-journey','map');await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await dragMap(page,map);await sameCanvas(page,original);
  await page.locator('.earth-city-status').getByRole('button',{name:'关闭',exact:true}).click();
  release();await expect.poll(()=>responded).toBe(true);await page.waitForTimeout(350);
  await expect(globe).toHaveAttribute('data-journey','map');await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(globe).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
  await expect(page.getByTestId('city-transition')).toHaveAttribute('data-phase','visible');
  await sameCanvas(page,original);
  await page.getByRole('button',{name:'返回地图',exact:true}).click();
  await expect(globe).toHaveAttribute('data-journey','map');await sameCanvas(page,original);
});

test('城市图片失败保留原地图并如实提示，恢复后可重试进入',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
  await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await page.route('**/assets/cities/hangzhou.webp',route=>route.abort());
  await chooseChina(page,'/');await chooseHangzhou(page);const map=await localReady(page),globe=page.getByTestId('globe');
  const original=(await map.locator('.maplibregl-canvas').elementHandle())!;
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(page.locator('.earth-city-status')).toContainText('风景暂未载入，请再试一次');
  await expect(globe).toHaveAttribute('data-journey','map');await expect(page.getByTestId('lantern-sky')).toHaveCount(0);
  await sameCanvas(page,original);
  await page.unroute('**/assets/cities/hangzhou.webp');
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(globe).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
  await sameCanvas(page,original);
});
