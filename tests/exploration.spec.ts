import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { SEED_IDEAS } from '../src/lib/seed';
mkdirSync('docs/screenshots',{recursive:true});

test('热榜按当天热度排序，不再显示分类，前后退关闭与恢复详情',async({page})=>{
  await page.goto('/explore');
  await expect(page.getByRole('heading',{name:'今夜最亮',exact:true})).toBeVisible();
  const response=await page.request.get('/api/app?action=ranking');
  const ranking=await response.json();
  expect(ranking.items.length).toBeGreaterThan(0);
  expect(ranking.items.every((item:{score:number},i:number,all:{score:number}[])=>item.score>0&&(!i||item.score<=all[i-1].score))).toBe(true);
  await expect(page.locator('.ranking-row')).toHaveCount(ranking.items.length);
  await expect(page.getByRole('button',{name:'筛选',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'需求',exact:true})).toHaveCount(0);
  await expect(page.getByText('全部想法',{exact:true})).toHaveCount(0);
  await page.locator('.ranking-row').first().click();
  await expect(page.getByRole('dialog',{name:'一盏灯，一个可能'})).toBeVisible();
  await page.goBack(); await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goForward(); await expect(page.getByRole('dialog',{name:'一盏灯，一个可能'})).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('支持与踩互斥，同需求独立，刷新保留且可以取消',async({page})=>{
  await page.goto('/idea/demo-03');
  const support=page.getByRole('button',{name:/支持这个想法/});
  await expect(support).toBeVisible();
  await support.click();
  await expect(page.getByRole('button',{name:/已支持/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/我也有这个需求/}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:/已支持/})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('button',{name:/我也需要/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/踩这个愿望/}).click();
  await expect(page.getByRole('button',{name:/支持这个想法/})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:/取消踩/})).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.getByRole('button',{name:/取消踩/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/取消踩/}).click();
  await expect(page.getByRole('button',{name:/踩这个愿望/})).toHaveAttribute('aria-pressed','false');
  await expect(page.getByRole('button',{name:/我也需要/})).toHaveAttribute('aria-pressed','true');
});

test('未审核正文不进入公开数据和分享元信息，跨会话不能管理，CSRF拦截',async({page,browser,baseURL})=>{
  await page.goto('/');await page.request.get('/api/app?action=session');
  const marker='非公开机密标记测试_'+Date.now();
  const origin=new URL(baseURL!).origin;
  const headers={'Origin':origin,'X-Requested-With':'inspiration-planet'};
  const input={type:'dream',body:marker,title:'暂未公开的想法',tags:[],intent:'只是分享',acceptsContact:false,consent:true};
  const saved=await page.request.post('/api/app',{headers,data:{action:'publish',input,idempotencyKey:crypto.randomUUID()}});expect(saved.ok()).toBeTruthy();const own=await saved.json();expect(own.status).toBe('pending');
  const publicList=await (await page.request.get('/api/app?action=list')).text();expect(publicList).not.toContain(marker);
  const publicDetail=await page.request.get('/api/app',{params:{action:'detail',data:JSON.stringify({id:own.id})}});expect(publicDetail.status()).toBe(404);
  const html=await (await page.request.get(`/idea/${own.id}`)).text();expect(html).not.toContain(marker);expect(html).not.toContain(input.title);
  const foreign=await browser.newContext();const outsider=await foreign.request.post(`${origin}/api/app`,{headers,data:{action:'withdraw',id:own.id}});expect(outsider.status()).toBeGreaterThanOrEqual(400);await foreign.close();
  const csrf=await page.request.post('/api/app',{data:{action:'withdraw',id:own.id}});expect(csrf.status()).toBe(403);
  const listResponse=await page.request.get('/api/app?action=list');expect(listResponse.headers()['cache-control']).toContain('no-store');const list=await listResponse.json();for(const idea of list.ideas){expect(idea).not.toHaveProperty('owner_id');expect(idea).not.toHaveProperty('email');expect(idea).not.toHaveProperty('rejectionReason');}
});

test('没有 WebGL 仍可浏览二维地区地图、列表和发布表单',async({page})=>{
  await page.goto('/?webgl=off');
  await expect(page.getByTestId('globe')).toHaveAttribute('data-renderer','static');
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-renderer','svg');
  await expect(page.locator('.map-static-country').first()).toBeVisible();
  await page.getByRole('button',{name:'放飞一个想法',exact:true}).click();
  await expect(page.getByLabel('写下你的想法',{exact:false})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'放飞一个想法',exact:true})).toBeFocused();
  await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'热榜',exact:true}).click();
  await expect(page.locator('.ranking-row').first()).toBeVisible();
});

test('减少动态遵循系统设置，空筛选仍显示地球',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?q=完全没有匹配内容的测试词');
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion','true');
  await expect(page.getByTestId('globe')).toBeVisible();
  await expect(page.locator('.scene-count')).toContainText('0 盏示例的灯');
  await page.screenshot({path:'docs/screenshots/home-empty-reduced.png',fullPage:true});
});

for (const viewport of [{width:360,height:800},{width:390,height:844},{width:430,height:932}]) {
  test(`手机 ${viewport.width}：无横向溢出、详情居中自适应高度并关闭恢复焦点`,async({page})=>{
    await page.setViewportSize(viewport);await page.goto('/');
    await expect(page.getByRole('button',{name:'放飞一个想法',exact:true})).toBeInViewport();
    await expect(page.getByTestId('globe')).toBeVisible();await page.waitForTimeout(900);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.screenshot({path:`docs/screenshots/home-${viewport.width}.png`,fullPage:true});
    await page.getByRole('button',{name:'打开导航',exact:true}).click();
    await page.getByRole('navigation',{name:'移动导航'}).getByRole('link',{name:'热榜',exact:true}).click();
    await page.locator('.idea-card').first().click();
    const dialog=page.getByRole('dialog',{name:'一盏灯，一个可能'});await expect(dialog).toBeVisible();
    await expect(page.getByRole('button',{name:'展开阅读',exact:true})).toHaveCount(0);
    await expect.poll(async()=>{const box=await dialog.boundingBox();return box?Math.abs(box.y+box.height/2-viewport.height/2):999;}).toBeLessThan(3);
    const box=(await dialog.boundingBox())!;
    expect(Math.abs(box.x+box.width/2-viewport.width/2)).toBeLessThan(3);
    expect(box.height).toBeLessThan(viewport.height-24);
    expect(box.y).toBeGreaterThan(11);
    await page.screenshot({path:`docs/screenshots/detail-${viewport.width}.png`,fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await page.getByRole('button',{name:'关闭',exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.idea-card').first()).toBeFocused();
  });
}
