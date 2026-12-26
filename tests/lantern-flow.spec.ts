import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { enterHangzhou, mockPublic, sampleWish } from './helpers/globe';

// Real time only. Fixed Date selects the art lighting; CSS/RAF/flow time stay live.
test.use({viewport:{width:1440,height:1000},video:{mode:'on',size:{width:1440,height:1000}}});
const directory='docs/screenshots/lantern-flow';
const wishes=(count:number)=>Array.from({length:count},(_,i)=>sampleWish(`flow-wish-${String(i).padStart(5,'0')}`));

async function openFlow(page:Page,count=80,reduced=false) {
  await page.clock.setFixedTime(new Date('2026-03-20T04:00:00Z'));
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
  await mockPublic(page,wishes(count));
  await enterHangzhou(page);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total',String(count));
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-flow-state',reduced?'paused':'running');
  await page.mouse.move(12,12);
  await expect.poll(()=>page.locator('.sky-lantern[data-flow-slot]').count()).toBeGreaterThan(0);
}

async function positions(page:Page) {
  return page.locator('.sky-lantern[data-flow-slot]').evaluateAll(elements=>elements.map(node=>{
    const element=node as HTMLElement,rect=element.getBoundingClientRect();
    const svg=element.querySelector<SVGSVGElement>('[data-testid="paper-lantern"]')!;
    const paper=new DOMPoint(60,62).matrixTransform(svg.getScreenCTM()!);
    return {slot:element.dataset.flowSlot!,generation:Number(element.dataset.flowGeneration),id:element.dataset.ideaId!,
      progress:Number(element.dataset.flowProgress),x:rect.x+rect.width/2,y:rect.y+rect.height/2,visualY:paper.y,width:rect.width,height:rect.height,
      opacity:Number(getComputedStyle(element).opacity),hittable:document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('[data-flow-slot]')===element};
  }));
}
type Position=Awaited<ReturnType<typeof positions>>[number];
const identity=(point:Position)=>`${point.slot}/${point.generation}/${point.id}`;
const spread=(values:number[])=>Math.max(...values)-Math.min(...values);
async function expectFrozen(page:Page,milliseconds=600) {
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-flow-state','paused');
  const before=await positions(page);
  await page.waitForTimeout(milliseconds);
  const after=await positions(page);
  expect(after.map(identity)).toEqual(before.map(identity));
  for(let i=0;i<before.length;i++){
    expect(Math.abs(after[i].y-before[i].y)).toBeLessThan(.15);
    expect(Math.abs(after[i].x-before[i].x)).toBeLessThan(.15);
    expect(after[i].progress).toBe(before[i].progress);
  }
  return after;
}

async function expectResumeWithoutJump(page:Page,before:Position[]) {
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-flow-state','running');
  const immediate=await positions(page);
  let matched=0;
  for(const point of immediate){
    const old=before.find(value=>identity(value)===identity(point));if(!old)continue;
    matched++;expect(old.y-point.y).toBeGreaterThanOrEqual(-.2);expect(old.y-point.y).toBeLessThan(8);
  }
  expect(matched).toBeGreaterThan(2);
  await page.waitForTimeout(550);
  const later=await positions(page);
  expect(later.some(point=>{const old=immediate.find(value=>identity(value)===identity(point));return old&&old.y-point.y>1;})).toBe(true);
}

test('真实八秒持续缓慢上升，不等速也不向下回弹，每个灯都是实际愿望',async({page},testInfo)=>{
  await openFlow(page);
  await expect(page.locator('.sky-cluster')).toHaveCount(0);
  await mkdir(directory,{recursive:true});
  await page.screenshot({path:`${directory}/flow-start.png`});
  const samples:Position[][]=[],start=Date.now();
  for(let frame=0;frame<=40;frame++){
    if(frame)await page.waitForTimeout(Math.max(0,frame*200-(Date.now()-start)));
    const current=await positions(page);samples.push(current);
    expect(new Set(current.map(point=>point.id)).size).toBe(current.length);
    for(const point of current)expect(point.id).toMatch(/^flow-wish-\d{5}$/);
    if(frame)for(const point of current){
      const previous=samples[frame-1].find(old=>identity(old)===identity(point));
      if(previous){expect(point.y-previous.y).toBeLessThanOrEqual(.2);expect(point.visualY-previous.visualY).toBeLessThanOrEqual(.25);}
    }
  }
  const displacements=samples[0].flatMap(first=>{
    const last=samples.at(-1)!.find(point=>identity(point)===identity(first));return last?[first.y-last.y]:[];
  });
  expect(displacements.length).toBeGreaterThan(5);
  expect(Math.min(...displacements)).toBeGreaterThan(12);
  expect(Math.max(...displacements)).toBeLessThan(280);
  expect(spread(displacements)).toBeGreaterThan(8);
  await page.screenshot({path:`${directory}/flow-end.png`});
  await writeFile(testInfo.outputPath('flow-live-samples.json'),JSON.stringify({elapsed:Date.now()-start,samples,displacements}));
});

test('一万愿望只有有界灯位，顶部透明后逐个换入底部新ID且不重复',async({page},testInfo)=>{
  test.setTimeout(65000);
  await openFlow(page,10000);
  const capacity=Number(await page.getByTestId('lantern-sky').getAttribute('data-flow-capacity'));
  expect(capacity).toBeGreaterThan(0);expect(capacity).toBeLessThanOrEqual(36);
  let previous=await positions(page);
  const slots=previous.map(point=>point.slot).sort(),seen=new Set(previous.map(point=>point.id)),turnovers:{before:Position;after:Position}[]=[];
  const deadline=Date.now()+35000;
  while(Date.now()<deadline&&turnovers.length<2){
    await page.waitForTimeout(120);
    const current=await positions(page);
    expect(current.length).toBeLessThanOrEqual(capacity);
    expect(new Set(current.map(point=>point.id)).size).toBe(current.length);
    expect(current.map(point=>point.slot).sort()).toEqual(slots);
    for(const point of current){
      const old=previous.find(item=>item.slot===point.slot)!;
      expect(point.id).toMatch(/^flow-wish-\d{5}$/);
      if(point.generation!==old.generation){
        expect(point.generation).toBe(old.generation+1);
        expect(point.id).not.toBe(old.id);expect(seen.has(point.id)).toBe(false);seen.add(point.id);
        expect(old.opacity).toBeLessThan(.12);expect(old.y).toBeLessThan(350);
        expect(point.opacity).toBeLessThan(.15);expect(point.y).toBeGreaterThan(750);
        turnovers.push({before:old,after:point});
      }
    }
    previous=current;
  }
  expect(turnovers.length).toBeGreaterThanOrEqual(2);
  expect(seen.size).toBeGreaterThan(capacity);
  await writeFile(testInfo.outputPath('flow-10000-turnovers.json'),JSON.stringify({capacity,slots,seen:[...seen],turnovers}));
});

test('悬停和键盘阅读停住同一愿望，详情关闭后从原位继续',async({page})=>{
  await openFlow(page);
  const current=(await positions(page)).filter(point=>point.hittable&&point.opacity>.6&&point.y>250&&point.y<700);
  expect(current.length).toBeGreaterThan(0);
  const target=current[0];
  await page.mouse.move(target.x,target.y);
  await expect(page.getByTestId('sky-wish')).toContainText(target.id);
  const cloud=Number(await page.getByTestId('city-backdrop').getAttribute('data-cloud-time'));
  const held=await expectFrozen(page,1000);
  expect(Number(await page.getByTestId('city-backdrop').getAttribute('data-cloud-time'))).toBeGreaterThan(cloud);
  await page.mouse.move(12,12);
  await expectResumeWithoutJump(page,held);

  const keyboardTarget=page.locator(`.sky-lantern[data-idea-id="${target.id}"]`);
  await keyboardTarget.focus();
  await expect(page.getByTestId('sky-wish')).toContainText(target.id);
  const keyboardHeld=await expectFrozen(page);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('sky-wish')).not.toBeVisible();
  await expect(page.getByTestId('lantern-sky')).toBeFocused();
  await expect(keyboardTarget).not.toBeFocused();
  await expectResumeWithoutJump(page,keyboardHeld);
  await keyboardTarget.focus();
  await expect(page.getByTestId('sky-wish')).toContainText(target.id);
  await page.keyboard.press('Enter');
  const dialog=page.getByTestId('wish-detail-dialog');await expect(dialog).toBeVisible();await expect(dialog).toContainText(target.id);
  const heldDetail=await expectFrozen(page);
  const backdrop=Number(await page.getByTestId('city-backdrop').getAttribute('data-frame'));
  await page.waitForTimeout(300);expect(Number(await page.getByTestId('city-backdrop').getAttribute('data-frame'))).toBe(backdrop);
  await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
  if(await page.getByTestId('sky-wish').isVisible())await page.keyboard.press('Escape');
  await expect(page.getByTestId('lantern-sky')).toBeFocused();
  await page.mouse.move(12,12);
  await expectResumeWithoutJump(page,heldDetail);
});

test('390px手机首触稳定预览、再次点击详情，关闭后继续上升',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openFlow(page,80);
  const capacity=Number(await page.getByTestId('lantern-sky').getAttribute('data-flow-capacity'));
  expect(capacity).toBeLessThanOrEqual(16);
  const available=(await positions(page)).filter(point=>point.hittable&&point.opacity>.6&&point.x>45&&point.x<345&&point.y>240&&point.y<650);
  expect(available.length).toBeGreaterThan(0);
  const target=available[0];
  // Native touchscreen input is used below; do not force-click moving buttons.
  const client=await page.context().newCDPSession(page);
  const tap=async(x:number,y:number)=>{await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  await tap(target.x,target.y);
  await expect(page.getByTestId('sky-wish')).toContainText(target.id);await expect(page.getByTestId('wish-detail-dialog')).not.toBeVisible();
  const held=await expectFrozen(page,900),same=held.find(point=>point.id===target.id)!;
  await tap(same.x,same.y);
  await expect(page.getByTestId('wish-detail-dialog')).toBeVisible();await expect(page.getByTestId('wish-detail-dialog')).toContainText(target.id);
  await expectFrozen(page);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('wish-detail-dialog')).not.toBeVisible();
  const closePreview=page.getByRole('button',{name:'收起愿望预览',exact:true});
  if(await closePreview.isVisible()){
    const box=(await closePreview.boundingBox())!;
    const point={x:box.x+box.width/2,y:box.y+box.height/2};
    expect(await closePreview.evaluate((button,p)=>button.contains(document.elementFromPoint(p.x,p.y)),point)).toBe(true);
    await tap(point.x,point.y);
  }
  await expectResumeWithoutJump(page,held);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await client.detach();
});

test('减少动态不流动，手动换批仍能读取其它真实愿望',async({page})=>{
  await openFlow(page,80,true);
  const before=await expectFrozen(page,900);
  const next=page.getByTestId('lantern-flow-next');await expect(next).toBeVisible();await expect(next).toBeEnabled();
  await next.click();
  const after=await expectFrozen(page,700);
  expect(after.some(point=>!before.some(old=>old.id===point.id))).toBe(true);
  expect(new Set(after.map(point=>point.id)).size).toBe(after.length);
  const visible=after.find(point=>point.opacity>.5&&point.y>250&&point.y<700)!;expect(visible).toBeTruthy();
  await page.locator(`.sky-lantern[data-idea-id="${visible.id}"]`).click();
  await expect(page.getByTestId('wish-detail-dialog')).toContainText(visible.id);
});

test('减少动态且仅六条愿望时每一盏都可见并可键盘聚焦',async({page})=>{
  await openFlow(page,6,true);
  const lights=page.locator('.sky-lantern[data-flow-slot]');
  await expect(lights).toHaveCount(6);
  await expect(page.getByTestId('lantern-flow-next')).not.toBeVisible();
  await expectFrozen(page,400);
  for(const light of await lights.all()){
    await expect(light).toHaveAttribute('aria-hidden','false');
    await expect(light).toHaveAttribute('tabindex','0');
    expect(await light.evaluate(element=>Number(getComputedStyle(element).opacity))).toBe(1);
  }
  for(const light of await lights.all()){
    const id=(await light.getAttribute('data-idea-id'))!;
    await light.focus();
    await expect(light).toBeFocused();
    await expect(page.getByTestId('sky-wish')).toContainText(id);
  }
});

test('场景边缘按下后移出并在外松开，不会永久暂停灯流',async({page})=>{
  await openFlow(page);
  const edge=await page.evaluate(()=>{
    const rect=document.querySelector('.home-scene')!.getBoundingClientRect();
    const inside={x:24,y:rect.top+1},outside={x:24,y:rect.top-1};
    return {inside,outside,
      startsInSky:!!document.elementFromPoint(inside.x,inside.y)?.closest('[data-testid="lantern-sky"]'),
      endsOutsideSky:!document.elementFromPoint(outside.x,outside.y)?.closest('[data-testid="lantern-sky"]')};
  });
  expect(edge.startsInSky).toBe(true);expect(edge.endsOutsideSky).toBe(true);
  await page.mouse.move(edge.inside.x,edge.inside.y);await page.mouse.down();
  const held=await expectFrozen(page,300);
  await page.mouse.move(edge.outside.x,edge.outside.y);
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-dragging','false');
  await page.mouse.up();
  await expectResumeWithoutJump(page,held);
});
