import { expect, test } from '@playwright/test';
import { sampleWish as sample, mockPublic, chooseChina, chooseHangzhou, enterHangzhou } from './helpers/globe';

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } });

test('零愿望仍可国家→省级边界→城市→空夜景，返回保留地图选择和缩放',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'}); await mockPublic(page,[]);
  await chooseChina(page);
  const map=page.getByTestId('geographic-map');
  await expect(map).toHaveAttribute('data-renderer','svg');
  await expect(page.locator('.map-static-region').first()).toBeVisible();
  await chooseHangzhou(page);
  await expect(page.getByTestId('map-city-destination')).toContainText('这座城市还没有公开愿望');
  await page.getByRole('button',{name:'放大地图',exact:true}).click();
  const zoom=await map.getAttribute('data-zoom');
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(page.getByTestId('lantern-sky')).toHaveAttribute('data-total','0');
  await expect(page.locator('.sky-lantern')).toHaveCount(0);
  await expect(page.locator('.sky-cluster')).toHaveCount(0);
  await expect(page.locator('.sky-pages')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button',{name:'返回地图',exact:true}).click();
  await expect(map).toHaveAttribute('data-city','cn-hangzhou');
  await expect(map).toHaveAttribute('data-zoom',zoom!);
  await page.getByRole('button',{name:'回到地球',exact:true}).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','world');
});

test('10k受控愿望只呈现有限真实纸灯，减少动态可换批且拖动缩放不建立10kDOM',async({page})=>{
  test.setTimeout(60000); await page.emulateMedia({reducedMotion:'reduce'});
  const ideas=Array.from({length:10000},(_,i)=>sample(`controlled-${String(i).padStart(5,'0')}`));
  await mockPublic(page,ideas);await enterHangzhou(page);
  const sky=page.getByTestId('lantern-sky');await expect(sky).toHaveAttribute('data-total','10000');
  await expect(page.locator('.sky-pages')).toHaveCount(0);
  const count=async()=>page.locator('.sky-lantern[data-flow-slot]').count();
  await expect.poll(count).toBeGreaterThan(0); expect(await count()).toBeLessThanOrEqual(36);
  await expect(page.locator('.sky-cluster')).toHaveCount(0);
  const visibleIds=()=>page.locator('.sky-lantern[data-flow-slot]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-idea-id')));
  const firstBatch=await visibleIds();
  expect(new Set(firstBatch).size).toBe(firstBatch.length);
  await page.getByTestId('lantern-flow-next').click();
  await expect.poll(visibleIds).not.toEqual(firstBatch);
  const nextBatch=await visibleIds();
  expect(new Set(nextBatch).size).toBe(nextBatch.length);
  expect(nextBatch.every(id=>ideas.some(idea=>idea.id===id))).toBe(true);
  const before=Number(await sky.getAttribute('data-camera-scale'));
  await page.getByRole('button',{name:'放大场景',exact:true}).click();
  await expect.poll(async()=>Number(await sky.getAttribute('data-camera-scale'))).toBeGreaterThan(before);
  expect(await count()).toBeLessThanOrEqual(36);
  const prior=await sky.getAttribute('data-camera-x'); const bounds=(await sky.boundingBox())!;
  await page.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.75);
  await page.mouse.down();await page.mouse.move(bounds.x+bounds.width*.7,bounds.y+bounds.height*.73,{steps:12});await page.mouse.up();
  await expect.poll(()=>sky.getAttribute('data-camera-x')).not.toBe(prior);
  expect(await count()).toBeLessThanOrEqual(36);
  // Respect the drag's click-suppression window before choosing a real wish.
  await page.waitForTimeout(450);
  const id=await page.locator('.sky-lantern[aria-hidden="false"]').evaluateAll(nodes=>nodes.find(node=>{
    const box=node.getBoundingClientRect();
    const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
    return hit?.closest('.sky-lantern')===node;
  })?.getAttribute('data-idea-id')??null);
  expect(id,'at least one real wish must have an unobstructed clickable center').not.toBeNull();
  const lamp=page.locator(`.sky-lantern[data-idea-id="${id}"]`);
  await expect(lamp).toBeVisible();
  await lamp.hover();await expect(sky).toHaveAttribute('data-preview','true');
  await expect(page.locator('.panorama-dimmer')).toBeVisible();
  await expect(page.getByTestId('sky-wish')).toContainText(ideas.find(idea=>idea.id===id)!.body);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const camera=await sky.getAttribute('data-camera-x');await lamp.click();
  await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');
  await expect(sky).toHaveAttribute('data-camera-x',camera!);
  expect(await count()).toBeLessThanOrEqual(36);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('手机先预览后主动详情，四语言切换保留愿望与城市视角',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await mockPublic(page,[sample('one')]);await enterHangzhou(page);
  const sky=page.getByTestId('lantern-sky');const lamp=page.locator('.sky-lantern').first();
  await lamp.click();await expect(sky).toHaveAttribute('data-preview','true');await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('sky-wish')).toContainText(sample('one').body);
  const camera=await sky.getAttribute('data-camera-scale');
  for(const locale of ['zh-TW','en','ja','zh-CN']){
    await page.locator('.language-switcher select').first().selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    await expect(sky).toHaveAttribute('data-total','1');
    await expect(page.getByTestId('sky-wish')).toContainText(sample('one').body);
    await expect(sky).toHaveAttribute('data-camera-scale',camera!);
  }
  await page.getByRole('button',{name:'走近这个愿望',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');await expect(sky).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});
