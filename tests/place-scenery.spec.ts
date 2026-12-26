import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { mockPublic, sampleWish, selectChina } from './helpers/globe';

test.use({launchOptions:{args:['--enable-unsafe-swiftshader']}});
const pose = (map: Locator) => map.evaluate(node => ['level','country','region','city','zoom','centerLat','centerLng'].map(key => (node as HTMLElement).dataset[key]));
async function open(page:Page, reduced=true) {
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await mockPublic(page,[sampleWish('hangzhou'),sampleWish('shanghai','cn-shanghai'),sampleWish('tokyo','jp-tokyo'),sampleWish('coarse','country-CN')]);
  await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await page.route('https://s3.amazonaws.com/**',route=>route.abort());
  await page.goto('/');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-earth-ready','true');
  await selectChina(page);
  return page.getByTestId('geographic-map');
}

test('国家意境保留原地图相机与层级，计数包含该国愿望且面包屑不重复国家',async({page})=>{
  const map=await open(page,false);const original=(await map.locator('.maplibregl-canvas').elementHandle())!;
  await page.waitForTimeout(1100); // Let the existing country fit finish before recording its camera.
  const before=await pose(map);
  await page.getByRole('button',{name:'看看这里的风景',exact:true}).click();
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
  const progress=await page.evaluate(()=>new Promise<number[]>(resolve=>{
    const values:number[]=[];const started=performance.now();
    const sample=()=>{values.push(Number(document.querySelector<HTMLElement>('[data-testid="globe"]')?.dataset.cityProgress));if(performance.now()-started<800)requestAnimationFrame(sample);else resolve(values);};sample();
  }));
  expect(progress.some(value=>value>0&&value<1)).toBe(true);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('city-transition')).toHaveAttribute('data-source','explicit');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','3');
  await expect(page.locator('.journey-breadcrumbs')).toHaveText('地球中国');
  await page.getByRole('button',{name:'返回地图',exact:true}).click();
  await expect(page.getByTestId('city-transition')).toHaveCount(0);
  expect(await pose(map)).toEqual(before);
  expect(await original.evaluate(node=>node.isConnected&&node===document.querySelector('.maplibregl-canvas'))).toBe(true);
  await expect(page.getByRole('button',{name:'看看这里的风景',exact:true})).toBeFocused();
});

test('省级意境仅显示可靠归属的城市愿望，手机返回后仍可继续选城市',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const map=await open(page);
  await page.getByRole('textbox',{name:'搜索地图地点',exact:true}).fill('浙江');
  await page.locator('.map-place-option').filter({hasText:'浙江'}).first().click();
  await expect(map).toHaveAttribute('data-level','region');
  const before=await pose(map);
  await page.getByRole('button',{name:'看看这里的风景',exact:true}).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','1');
  await page.getByRole('button',{name:'返回地图',exact:true}).click();
  await expect(page.getByTestId('city-transition')).toHaveCount(0);
  expect(await pose(map)).toEqual(before);
  await page.getByRole('textbox',{name:'搜索地图地点',exact:true}).fill('杭州');
  await page.locator('.map-place-option[data-place-id="cn-hangzhou"]').click();
  await expect(map).toHaveAttribute('data-city','cn-hangzhou');
  await expect(page.getByRole('button',{name:'走进城市夜空',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('国家风景慢载时取消，迟到素材不会切走地图，重试仍可正常进入',async({page})=>{
  let release!:()=>void;let requested=false;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  await page.route('**/assets/cities/**',async route=>{requested=true;await gate;await route.continue().catch(()=>{});});
  const map=await open(page);const before=await pose(map);
  await page.getByRole('button',{name:'看看这里的风景',exact:true}).click();
  await expect.poll(()=>requested).toBe(true);
  await expect(page.locator('.earth-city-status')).toContainText('正在准备这里的风景');
  await page.locator('.earth-city-status').getByRole('button',{name:'关闭',exact:true}).click();
  release();await page.waitForTimeout(400);
  await expect(page.getByTestId('city-transition')).toHaveCount(0);expect(await pose(map)).toEqual(before);
  await page.getByRole('button',{name:'看看这里的风景',exact:true}).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
});

test('没有城市点和愿望的地区也能进入风景，返回仍是原地区',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
  await page.goto('/?webgl=off');
  await page.getByRole('button',{name:'按地区寻找',exact:true}).click();
  await page.getByRole('textbox',{name:'搜索国家或地区',exact:true}).fill('NR');
  await page.locator('.world-place-menu .map-place-option[data-place-id="country-NR"]').click();
  const map=page.getByTestId('geographic-map');await expect(map).toHaveAttribute('data-country','NR');
  const before=await pose(map);
  await page.getByRole('button',{name:'看看这里的风景',exact:true}).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','0');
  await page.getByRole('button',{name:'返回地图',exact:true}).click();
  await expect(page.getByTestId('city-transition')).toHaveCount(0);expect(await pose(map)).toEqual(before);
});
