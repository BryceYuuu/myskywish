import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { CITY_SCENES, URBAN_SCENES } from '../src/lib/city-scenes';
import { installFloatingGpuAudit, type FloatingGpuSample } from './helpers/floating-gpu-audit';

const directory='docs/screenshots/floating-runtime-audit';
const scenes=[...Object.entries(CITY_SCENES).map(([city,scene])=>({city,scene})),{city:'ca-vancouver',scene:URBAN_SCENES.modern},{city:'es-madrid',scene:URBAN_SCENES.historic}];
type Direction='left'|'right'|'up'|'down';
async function aim(page:Page,direction:Direction){
  // Find a real hit-testable point near that viewport edge, avoiding overlaid
  // controls and real wishes. We never dispatch a synthetic component event.
  const point=await page.getByTestId('lantern-sky').evaluate((node,direction)=>{
    const r=node.getBoundingClientRect(),candidates:{x:number;y:number;score:number}[]=[];
    for(const edge of [.005,.025,.05,.08,.12,.16])for(const cross of [.5,.35,.65,.25,.75]){
      const horizontal=direction==='left'||direction==='right';
      const primary=direction==='right'||direction==='down'?1-edge:edge;
      const x=r.x+r.width*(horizontal?primary:cross),y=r.y+r.height*(horizontal?cross:primary),target=document.elementFromPoint(x,y);
      if(target&&node.contains(target)&&!target.closest('button,select,label,summary,.sky-lantern,.sky-wish,.scenery-time-controls,.panorama-controls'))candidates.push({x,y,score:edge});
    }
    return candidates.sort((a,b)=>a.score-b.score)[0];
  },direction);
  expect(point,`Reachable ${direction} pointer position`).toBeTruthy();await page.mouse.move(point.x,point.y);await page.waitForTimeout(400);return point;
}
async function gpuSample(page:Page){
  await page.evaluate(()=>{const audit=(window as unknown as {__floatingGpuAudit:{request:boolean;result:unknown;error:string|null}}).__floatingGpuAudit;audit.result=null;audit.error=null;audit.request=true;});
  await expect.poll(()=>page.evaluate(()=>{const audit=(window as unknown as {__floatingGpuAudit:{result:unknown;error:string|null}}).__floatingGpuAudit;return audit.error||Boolean(audit.result);})).toBe(true);
  return page.evaluate(()=>(window as unknown as {__floatingGpuAudit:{result:FloatingGpuSample}}).__floatingGpuAudit.result);
}

for(const {city,scene} of scenes)test(`${scene.id}: real GET-only day/night four-direction GPU and raster audit`,async({page})=>{
  test.setTimeout(90000);await page.emulateMedia({reducedMotion:'no-preference'});await page.addInitScript(installFloatingGpuAudit);
  const writes:string[]=[],errors:string[]=[],loads:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().includes('/assets/cities/')&&response.ok())loads.push(new URL(response.url()).pathname);});
  await page.route('**/api/**',route=>{if(!['GET','HEAD'].includes(route.request().method())){writes.push(`${route.request().method()} ${route.request().url()}`);return route.abort();}return route.continue();});
  await page.goto(`/?city=${city}`);
  const sky=page.getByTestId('lantern-sky'),canvas=page.getByTestId('city-backdrop');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');await expect(sky).toHaveAttribute('data-scene-id',scene.id);
  await expect(canvas).toHaveAttribute('data-depth-renderer','webgl');await expect(canvas).toHaveAttribute('data-cloud-texture','artwork');await expect(sky).toHaveAttribute('data-still','false');
  const output=`${directory}/runtime/${scene.id}`;await mkdir(output,{recursive:true});
  const actualWishes=Number(await sky.getAttribute('data-total'));
  const camera=await sky.evaluate(node=>['data-camera-x','data-camera-y','data-camera-scale'].map(key=>node.getAttribute(key)));
  const samples:unknown[]=[];
  for(const [light,label,mix] of [['day','白天','1.0000'],['night','夜晚','0.0000']] as const){
    await page.getByRole('button',{name:label,exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered',mix);
    const poses:Record<string,number[]>={};
    for(const direction of ['left','right','up','down'] as const){
      const pointer=await aim(page,direction),gpu=await gpuSample(page);
      // Inspect the actual uploaded buffers, rather than trusting DOM metadata.
      expect(gpu.vertices).toHaveLength(12);expect(new Set(gpu.vertices.filter((_,i)=>i%3===2)).size).toBe(1);
      expect(gpu.indices).toEqual([0,2,1,1,2,3]);expect(gpu.count).toBe(6);expect(gpu.nontransparent).toBeGreaterThan(gpu.width*gpu.height*.03);
      expect(gpu.sources.map(source=>new URL(source.src).pathname)).toContain(light==='day'?scene.dayImage:scene.image);
      for(const calibration of gpu.calibration)for(const line of calibration.lines){
        expect(line.samples,`${scene.id} ${light} ${direction} ${calibration.axis} line ${line.index}`).toBeGreaterThan(40);
        expect(line.max).toBeLessThan(1.5);expect(line.p95).toBeLessThan(.8);
      }
      poses[direction]=gpu.uniforms.u_look as number[];
      expect(await sky.evaluate(node=>['data-camera-x','data-camera-y','data-camera-scale'].map(key=>node.getAttribute(key)))).toEqual(camera);
      if(light==='day'&&direction==='left'||light==='night'&&direction==='right')await page.screenshot({path:`${output}/${light}-${direction}.png`});
      samples.push({light,direction,pointer,gpu,metadata:await canvas.evaluate(node=>({...((node as HTMLElement).dataset)}))});
    }
    expect(poses.right[0]-poses.left[0]).toBeGreaterThan(1.4);expect(poses.down[1]-poses.up[1]).toBeGreaterThan(1.2);
  }
  if(scene.id==='seoul'||scene.id==='dubai'){
    await page.getByTestId('scene-landmarks').selectOption(scene.id==='seoul'?'lotte-world-tower':'burj-khalifa');await page.waitForTimeout(700);
    for(const [light,label,mix] of [['night','夜晚','0.0000'],['day','白天','1.0000']] as const){
      await page.getByRole('button',{name:label,exact:true}).click();await expect(canvas).toHaveAttribute('data-daylight-rendered',mix);
      for(const direction of ['left','right'] as const){await aim(page,direction);await page.screenshot({path:`${output}/detail-${light}-${direction}.png`});}
    }
  }
  expect(loads).toContain(scene.image);expect(loads).toContain(scene.dayImage);expect(errors).toEqual([]);expect(writes).toEqual([]);
  await writeFile(`${output}/evidence.json`,JSON.stringify({kind:'Actual API reads and real content; normal motion; no write requests; calibration only inside a restored private GPU frame',city,scene:scene.id,actualWishes,camera,loads:[...new Set(loads)],errors,writes,samples},null,2));
});
