import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { mockPublic, sampleWish } from './helpers/globe';

// Public GET fixtures only; real map choices and actual bundled day/night art.
const cases=[
  {id:'gb-london',name:'伦敦',country:'GB',countryName:'英国',scene:'london',landmark:[.572,.655,.025,.075],cloud:[.43,.30,.16,.16]},
  {id:'au-sydney',name:'悉尼',country:'AU',countryName:'澳大利亚',scene:'sydney',landmark:[.606,.725,.030,.045],cloud:[.40,.26,.16,.19]},
  {id:'sg-singapore',name:'新加坡',country:'SG',countryName:'新加坡',scene:'singapore',landmark:[.525,.635,.023,.055],cloud:[.12,.33,.22,.16]},
  {id:'us-san-francisco',name:'旧金山',country:'US',countryName:'美国',scene:'san-francisco',landmark:[.625,.710,.012,.064],cloud:[.43,.27,.18,.18]},
  {id:'de-berlin',name:'柏林',country:'DE',countryName:'德国',scene:'urban-historic',landmark:[.548,.714,.030,.050],cloud:[.34,.25,.20,.20]},
];
const difference=(a:number[],b:number[])=>a.reduce((sum,value,index)=>sum+Math.abs(value-b[index]),0)/a.length;
const camera=(page:Page)=>page.getByTestId('lantern-sky').evaluate(node=>['x','y','scale'].map(key=>node.getAttribute(`data-camera-${key}`)));
async function region(page:Page,box:number[]){
  return page.getByTestId('city-backdrop').evaluate((node:HTMLCanvasElement,box)=>{
    const sky=node.closest<HTMLElement>('[data-testid="lantern-sky"]')!,scale=Number(sky.dataset.cameraScale),cx=Number(sky.dataset.cameraX),cy=Number(sky.dataset.cameraY);
    // All curated new artwork uses the same 1672×941 framing as the panorama.
    const worldWidth=4200,worldHeight=4200*941/1672,ratio=node.width/node.clientWidth;
    const x=((box[0]*worldWidth-cx)*scale+node.clientWidth/2)*ratio,y=((box[1]*worldHeight-cy)*scale+node.clientHeight/2)*ratio;
    const right=Math.min(node.width,Math.floor(x+box[2]*worldWidth*scale*ratio)),bottom=Math.min(node.height,Math.floor(y+box[3]*worldHeight*scale*ratio));
    const left=Math.max(0,Math.floor(x)),top=Math.max(0,Math.floor(y)),width=right-left,height=bottom-top;
    if(width<12||height<12)throw new Error(`The real artwork ROI is outside the view: ${JSON.stringify({left,top,width,height})}`);
    const bytes=node.getContext('2d')!.getImageData(left,top,width,height).data,pixels:number[]=[];
    for(let row=0;row<height;row+=3)for(let column=0;column<width;column+=3){const at=(row*width+column)*4;pixels.push(bytes[at],bytes[at+1],bytes[at+2]);}
    return pixels;
  },box);
}

for(const city of cases)test(`${city.name}选择对应城市图，日夜共用画布且移动云不带走地标`,async({page},testInfo)=>{
  const errors:string[]=[],assets:{path:string;status:number}[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().includes('/assets/cities/'))assets.push({path:new URL(response.url()).pathname,status:response.status()});});
  await page.clock.setFixedTime(new Date('2026-03-20T12:00:00Z'));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await mockPublic(page,[sampleWish(`overseas-${city.id}`,city.id)]);
  await page.goto('/?webgl=off');
  await page.getByRole('button',{name:'按地区寻找',exact:true}).click();
  await page.getByRole('textbox',{name:'搜索国家或地区',exact:true}).fill(city.countryName);
  await page.locator('.world-place-menu').getByRole('button',{name:`探索${city.countryName}`,exact:true}).click();
  const map=page.getByTestId('geographic-map');await expect(map).toHaveAttribute('data-country',city.country);
  await page.getByRole('textbox',{name:'搜索地图地点',exact:true}).fill(city.name);
  await page.locator(`.map-place-option[data-place-id="${city.id}"]`).click();
  await expect(map).toHaveAttribute('data-city',city.id);
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  const sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(sky).toHaveAttribute('data-total','1');
  await expect(page.locator('.city-backdrop')).toHaveAttribute('data-scenery',city.scene);
  await expect(canvas).toHaveAttribute('data-ready','true');
  const original=await canvas.elementHandle(),pose=await camera(page);
  await page.getByRole('button',{name:'白天',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-lighting-state','ready');
  await expect(canvas).toHaveAttribute('data-daylight-rendered','1.0000');
  await expect(canvas).toHaveAttribute('data-cloud-mode','sky-advection');
  const staticBefore=await region(page,city.landmark),cloudBefore=await region(page,city.cloud),cloudTime=Number(await canvas.getAttribute('data-cloud-time'));
  await page.mouse.move(12,12);await page.waitForTimeout(2100);
  const staticDelta=difference(staticBefore,await region(page,city.landmark)),cloudDelta=difference(cloudBefore,await region(page,city.cloud));
  expect(staticDelta).toBeLessThan(.5);expect(cloudDelta).toBeGreaterThan(.08);
  expect(Number(await canvas.getAttribute('data-cloud-time'))-cloudTime).toBeGreaterThan(1.5);
  const daylight=await region(page,city.landmark);
  await mkdir('docs/screenshots/overseas-cities',{recursive:true});
  await page.screenshot({path:`docs/screenshots/overseas-cities/${city.scene}-day.png`});
  await page.getByRole('button',{name:'夜晚',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-lighting-state','ready');
  await expect(canvas).toHaveAttribute('data-daylight-rendered','0.0000');
  expect(difference(daylight,await region(page,city.landmark))).toBeGreaterThan(15);
  expect(await canvas.evaluate((node,prior)=>node===prior,original)).toBe(true);
  expect(await camera(page)).toEqual(pose);
  await expect(map).toHaveAttribute('data-city',city.id);
  await expect(page.locator('.sky-lantern')).toHaveAttribute('data-idea-id',`overseas-${city.id}`);
  await page.screenshot({path:`docs/screenshots/overseas-cities/${city.scene}-night.png`});
  for(const suffix of ['-day',''])expect(assets.some(asset=>asset.path===`/assets/cities/${city.scene}${suffix}.webp`&&asset.status===200)).toBe(true);
  expect(assets.some(asset=>asset.path.includes('/region-'))).toBe(false);
  expect(errors).toEqual([]);
  await testInfo.attach('cloud-landmark-metrics',{contentType:'application/json',body:Buffer.from(JSON.stringify({city:city.id,scene:city.scene,staticDelta,cloudDelta,assets}))});
});
