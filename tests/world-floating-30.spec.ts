import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { mockPublic, sampleWish } from './helpers/globe';
import { CITY_SCENES } from '../src/lib/city-scenes';
import { floatingLandmarks } from '../src/components/globe/floating-city';
import { floatingProfileFor } from '../src/lib/floating-city-default';
import { clampSkyCamera } from '../src/lib/sky-spatial';
import { BUILTIN_ASSETS, defaultScenes } from '../src/lib/server/operations-common';

const additions = ['ca-toronto','ar-buenos-aires','br-sao-paulo','mx-mexico-city','eg-cairo','za-cape-town','ae-dubai','in-mumbai','it-rome','es-barcelona','de-berlin','nl-amsterdam','tr-istanbul','fi-helsinki','kr-seoul','th-bangkok'];
const shots = 'docs/screenshots/world-floating-30';
async function fixture(page: Page, city: string, count = 1) {
  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await mockPublic(page, [...Array.from({length:count},(_,i)=>sampleWish(`new-city-${i}`,city)), sampleWish('old-city','cn-beijing')]);
  await page.route('**/api/operations?*',route=>{expect(route.request().method()).toBe('GET');return route.fulfill({json:{mode:'demo',scenes:[],asOf:'2026-01-15T16:00:00Z',nextChangeAt:null}});});
}
async function enter(page: Page, id: string) {
  await page.goto(`/?city=${id}&webgl=off`);
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-scene-id',CITY_SCENES[id].id);
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-depth-profile',CITY_SCENES[id].id);
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-cloud-texture','artwork');
}
async function pose(page: Page) {return page.getByTestId('lantern-sky').evaluate(node=>({x:Number(node.getAttribute('data-camera-x')),y:Number(node.getAttribute('data-camera-y')),scale:Number(node.getAttribute('data-camera-scale')),max:Number(node.getAttribute('data-camera-max-scale')),width:node.clientWidth,height:node.clientHeight}));}
async function screenshot(page:Page,name:string){await mkdir(shots,{recursive:true});await page.screenshot({path:`${shots}/${name}.png`});}

for(const id of additions) test(`${id} 专属昼夜均加载、各地标可聚焦且不会混入别城愿望`,async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await fixture(page,id);
  const loaded = new Set<string>(),failed:string[]=[];
  page.on('response',response=>{const path=new URL(response.url()).pathname;if(path.startsWith('/assets/cities/')){if(response.ok())loaded.add(path);else failed.push(path);}});
  await enter(page,id);
  const scene=CITY_SCENES[id],profile=floatingProfileFor(scene),sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks');
  if(id==='it-rome')await expect(backdrop).toHaveAttribute('data-depth-renderer','webgl');
  await expect(sky).toHaveAttribute('data-total','1');await expect(page.locator('.sky-lantern')).toHaveCount(1);await expect(page.locator('.sky-lantern')).toHaveAttribute('data-idea-id','new-city-0');
  await expect(select.locator('option')).toHaveCount(profile.landmarks.length+1);
  const initial=await pose(page),node=await backdrop.elementHandle();
  for(const landmark of profile.landmarks){
    await select.selectOption(landmark.id);await expect(sky).toHaveAttribute('data-landmark-focus',landmark.id);
    await expect.poll(async()=>(await pose(page)).scale).toBeGreaterThan(initial.scale*1.3);
    const anchor=floatingLandmarks(initial,profile).find(point=>point.id===landmark.id)!,target=clampSkyCamera(anchor,initial);
    await expect(sky).toHaveAttribute('data-camera-x',target.x.toFixed(3));await expect(sky).toHaveAttribute('data-camera-y',target.y.toFixed(3));await expect(sky).toHaveAttribute('data-camera-scale',target.scale.toFixed(5));
    const view=await pose(page);
    expect(view.scale).toBeLessThanOrEqual(view.max+.00002);
    expect(Math.abs((anchor.x-view.x)*view.scale)).toBeLessThan(view.width*.3);
    expect(Math.abs((anchor.y-view.y)*view.scale)).toBeLessThan(view.height*.3);
    await expect(page.locator('.city-backdrop')).toHaveCSS('filter','blur(0px)');
  }
  await select.selectOption('overview');await expect.poll(()=>pose(page)).toEqual(initial);
  for(const [label,value] of [['白天','1.0000'],['夜晚','0.0000']]){
    await page.getByRole('button',{name:label,exact:true}).click();await expect(backdrop).toHaveAttribute('data-daylight-rendered',value);
    expect(await pose(page)).toEqual(initial);expect(await backdrop.evaluate((canvas,prior)=>canvas===prior,node)).toBe(true);
    if(['it-rome','ae-dubai','eg-cairo','kr-seoul','ca-toronto'].includes(id))await screenshot(page,`${scene.id}-${label==='白天'?'day':'night'}-desktop`);
  }
  expect(failed).toEqual([]);expect([...loaded].sort()).toEqual([scene.image,scene.dayImage].sort());
});

test('新浮城在390真实触控与360四语中可拖动、聚焦和恢复，空城市没有示例灯',async({browser})=>{
  test.setTimeout(60000);
  const context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL||'http://127.0.0.1:3002').origin,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),page=await context.newPage();
  try{
    await fixture(page,'it-rome',0);await enter(page,'it-rome');
    const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks');
    await expect(sky).toHaveAttribute('data-total','0');await expect(page.locator('.sky-lantern')).toHaveCount(0);
    await page.getByRole('button',{name:'夜晚',exact:true}).tap();await expect(backdrop).toHaveAttribute('data-daylight-rendered','0.0000');
    const initial=await pose(page),before=Number(await backdrop.getAttribute('data-frame'));
    await expect.poll(async()=>Number(await backdrop.getAttribute('data-frame'))).toBeGreaterThan(before+3);
    const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:410,id:1}]});
    for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:320-i*20,y:410,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await expect.poll(async()=>(await pose(page)).x).toBeGreaterThan(initial.x+100);
    const landmark=floatingProfileFor(CITY_SCENES['it-rome']).landmarks[0].id;
    await select.selectOption(landmark);await page.waitForTimeout(700);await expect(sky).toHaveAttribute('data-detail-view','true');await screenshot(page,'rome-detail-night-mobile');
    await page.getByRole('button',{name:'白天',exact:true}).tap();await expect(backdrop).toHaveAttribute('data-daylight-rendered','1.0000');await screenshot(page,'rome-detail-day-mobile');
    await select.selectOption('overview');await page.waitForTimeout(700);await expect.poll(()=>pose(page)).toEqual(initial);await screenshot(page,'rome-panorama-day-mobile');
    await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:360,height:844});
    for(const locale of ['zh-CN','zh-TW','en','ja']){
      await page.locator('.language-switcher select').selectOption(locale);await select.selectOption(landmark);await expect(sky).toHaveAttribute('data-detail-view','true');
      const bounds=(await select.boundingBox())!;expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(360);expect(bounds.y+bounds.height).toBeLessThanOrEqual(844);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      if(locale==='en')expect((await select.locator('option').allTextContents()).join(' ')).not.toMatch(/[\u4e00-\u9fff]/);
      await screenshot(page,`rome-360-${locale}`);await select.selectOption('overview');
    }
  }finally{await context.close();}
});


test('运营场景选择可读完整57个场景和114张分页内置素材，查看不产生写入',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await mockPublic(page,[]);
  await page.route('**/api/app*',route=>{
    const action=new URL(route.request().url()).searchParams.get('action');
    if(action!=='session')return route.fallback();
    return route.fulfill({json:{mode:'live',authenticated:true,emailVerified:true,admin:true,mailAvailable:false,authEmailAvailable:false,demoAdminAvailable:false}});
  });
  const pages:string[]=[],writes:string[]=[];
  await page.route('**/api/operations?*',route=>{
    const request=route.request();if(request.method()!=='GET'){writes.push(request.method());return route.abort();}
    const url=new URL(request.url()),action=url.searchParams.get('action'),data=JSON.parse(url.searchParams.get('data')||'{}');
    if(action==='scenes')return route.fulfill({json:defaultScenes()});
    if(action==='publicScenes')return route.fulfill({json:{mode:'live',scenes:[],asOf:new Date().toISOString(),nextChangeAt:null}});
    if(action==='assets'){pages.push(data.cursor||'0');const offset=Number(data.cursor||0);return route.fulfill({json:{items:BUILTIN_ASSETS.slice(offset,offset+50),nextCursor:offset+50<BUILTIN_ASSETS.length?String(offset+50):null}});}
    throw new Error(`Unexpected operation ${action}`);
  });
  await page.goto('/admin?section=scenes');
  await expect(page.getByLabel('选择场景').locator('option')).toHaveCount(57);
  await expect(page.getByLabel('夜晚素材').locator('option')).toHaveCount(115);
  expect(new Set(pages)).toEqual(new Set(['0','50','100']));
  await page.getByLabel('选择场景').selectOption('bangkok');
  await expect(page.getByTestId('scene-draft-preview').locator('img')).toHaveAttribute('src','/assets/cities/bangkok.webp');
  expect(BUILTIN_ASSETS.findIndex(asset=>asset.id==='builtin:bangkok-day.webp')).toBeGreaterThanOrEqual(50);
  await page.getByLabel('夜晚素材').selectOption('builtin:bangkok-day.webp');
  await expect(page.getByTestId('scene-draft-preview').locator('img')).toHaveAttribute('src','/assets/cities/bangkok-day.webp');
  await page.getByLabel('选择场景').selectOption('huaian');
  const discard = page.getByRole('dialog', { name: '放弃尚未保存的更改？' });
  await expect(discard).toBeVisible();
  await discard.getByRole('button', { name: '放弃更改并继续', exact: true }).click();
  await expect(page.getByLabel('选择场景')).toHaveValue('huaian');
  await expect(page.getByTestId('scene-draft-preview').locator('img')).toHaveAttribute('src','/assets/cities/huaian.webp');
  await page.getByLabel('夜晚素材').selectOption('builtin:huaian-day.webp');
  await expect(page.getByTestId('scene-draft-preview').locator('img')).toHaveAttribute('src','/assets/cities/huaian-day.webp');
  await expect(page.getByRole('button',{name:'发布配置',exact:true})).toBeDisabled();expect(writes).toEqual([]);
});

test('正常动态下桌面与手机场景控件不随画面推近裁切，建筑选择与全景恢复可用',async({browser})=>{
  test.setTimeout(60000);
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    const mobile=viewport.width<768,context=await browser.newContext({baseURL:new URL(process.env.APP_TEST_URL||'http://127.0.0.1:3002').origin,viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
    try{
      const page=await context.newPage();await fixture(page,'ca-toronto');await enter(page,'ca-toronto');
      const sky=page.getByTestId('lantern-sky'),backdrop=page.getByTestId('city-backdrop'),select=page.getByTestId('scene-landmarks');
      await expect(page.getByTestId('globe')).toHaveAttribute('data-city-progress','1.0000');
      const initial=await pose(page),frame=Number(await backdrop.getAttribute('data-frame'));
      await expect.poll(async()=>Number(await backdrop.getAttribute('data-frame'))).toBeGreaterThan(frame+2);
      const controlsVisible=async()=>{
        for(const selector of ['.panorama-bottom','.city-scene-note','.scenery-time-controls']){
          const rect=(await page.locator(selector).boundingBox())!;expect(rect,selector).toBeTruthy();
          expect(rect.x,selector).toBeGreaterThanOrEqual(0);expect(rect.y,selector).toBeGreaterThanOrEqual(0);
          expect(rect.x+rect.width,selector).toBeLessThanOrEqual(viewport.width+1);expect(rect.y+rect.height,selector).toBeLessThanOrEqual(viewport.height+1);
        }
      };
      await controlsVisible();
      const landmark=floatingProfileFor(CITY_SCENES['ca-toronto']).landmarks[0].id;
      await select.selectOption(landmark);await expect(sky).toHaveAttribute('data-landmark-focus',landmark);
      await expect.poll(async()=>(await pose(page)).scale).toBeGreaterThan(initial.scale*1.3);await controlsVisible();
      await select.selectOption('overview');await expect.poll(()=>pose(page)).toEqual(initial);await controlsVisible();
      await screenshot(page,`toronto-normal-controls-${mobile?'mobile':'desktop'}`);
    }finally{await context.close();}
  }
});
