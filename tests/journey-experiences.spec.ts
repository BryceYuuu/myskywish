import { test, expect, type Page } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import { DEFAULT_ISLAND_PROFILE, type Journey } from '../src/lib/journey-types';
import type { CommunityNotification } from '../src/lib/community-types';

test.use({ reducedMotion:'reduce' });
const wish = { ...SEED_IDEAS[0], id:'encounter-public', body:'想在陌生的城市里，遇见一个愿意一起读书的人。', acceptsContact:false };
async function fixture(page:Page, options:{letter?:boolean;removed?:boolean;fail?:boolean;failVisit?:boolean}={}) {
  const calls:{action:string;[key:string]:unknown}[]=[];
  let failed=false,visitFailed=false;
  let journey:Journey={identityKey:'demo:test-journey',revision:0,bookmarkIds:[],profile:DEFAULT_ISLAND_PROFILE,visits:[],keepsakes:[]};
  const notices:CommunityNotification[]=options.letter?[{id:'reply-arrived',ideaId:wish.id,replyId:'reply-real',kind:'reply',read:false,available:true,createdAt:'2026-10-15T10:00:00Z'}]:[];
  await page.route('**/api/app*',async route=>{
    const request=route.request(),url=new URL(request.url());
    const data=request.method()==='POST'?request.postDataJSON():JSON.parse(url.searchParams.get('data')||'{}');
    const action=data.action??url.searchParams.get('action');calls.push({...data,action});
    let result:unknown;
    if(action==='session')result={mode:'demo',authenticated:true,emailVerified:false,admin:false,mailAvailable:false};
    else if(action==='journey')result=journey;
    else if(action==='notifications')result={items:notices,unreadCount:notices.filter(n=>!n.read).length,nextCursor:null};
    else if(action==='encounter') {
      if(options.fail&&!failed){failed=true;await route.fulfill({status:503,json:{error:'暂时无法连接，请重试。'}});return;}
      result={idea: data.excludeIds?.length?null:wish,languageMatched:false};
    }else if(action==='detail')result=wish;
    else if(action==='reactions')result={support:false,same_need:false,dislike:false};
    else if(action==='replies')result={items:options.letter&&!options.removed?[{id:'reply-real',ideaId:wish.id,parentId:null,revision:1,body:'我也喜欢在城市里找一间安静的书店。愿意一起交换书单。',nickname:'远方的朋友',isAuthor:false,isMine:false,helpful:false,status:'approved',createdAt:'2026-10-15T10:00:00Z',example:true}]:[],nextCursor:null,repliesEnabled:true,canManage:false};
    else if(action==='readNotifications'){notices.forEach(n=>{if(data.ids.includes(n.id))n.read=true;});result={};}
    else if(action==='visitCity'){if(options.failVisit&&!visitFailed){visitFailed=true;await route.fulfill({status:503,json:{error:'retry visit'}});return;}journey={...journey,revision:journey.revision+1,visits:[{cityId:data.cityId,visitedAt:new Date().toISOString()}],keepsakes:[]};result=journey;}
    else {await route.fallback();return;}
    await route.fulfill({json:result});
  });
  return calls;
}

test('随风遇见可重试、保留原文、排除已见，正文进入现有详情',async({page})=>{
  const calls=await fixture(page,{fail:true});await page.goto('/');
  await page.getByTestId('encounter-trigger').click();
  const modal=page.getByTestId('encounter-panel');await expect(modal.getByRole('alert')).toContainText('暂时无法连接');
  await modal.getByRole('button',{name:'重试',exact:true}).click();await expect(modal).toContainText(wish.body);await expect(modal).toContainText('这次的心愿来自另一种语言');
  await modal.getByRole('button',{name:'走近这盏灯'}).click();await expect(page).toHaveURL(/idea=encounter-public/);await expect(page.getByTestId('encounter-panel')).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button',{name:'关闭',exact:true}).click();
  await page.getByTestId('encounter-trigger').click();await expect(modal).toContainText('这一阵风暂时没有捎来新的愿望');
  const encounters=calls.filter(call=>call.action==='encounter');expect(encounters).toHaveLength(3);expect(encounters[2].excludeIds).toEqual([wish.id]);
});

test('回应轻提示不自动打开，读取成功后才标记已读且停止重复提醒',async({page})=>{
  const calls=await fixture(page,{letter:true});await page.goto('/');
  await expect(page.getByTestId('reply-arrival')).toBeVisible();await expect(page.getByTestId('reply-letter')).toHaveCount(0);expect(calls.filter(c=>c.action==='readNotifications')).toHaveLength(0);
  await page.getByTestId('reply-arrival').getByRole('button',{name:/有一封回应漂来了/}).click();
  await expect(page.getByTestId('reply-letter')).toContainText('愿意一起交换书单');
  await expect.poll(()=>calls.filter(c=>c.action==='readNotifications').length).toBe(1);
  await page.getByTestId('reply-letter').getByRole('button',{name:'关闭',exact:true}).click();await expect(page.getByTestId('reply-arrival')).toHaveCount(0);
  await expect(page.locator('.desktop-nav [data-reply-return]')).toBeFocused();
});

test('已撤回回应不会伪装成信件或标记已读',async({page})=>{
  const calls=await fixture(page,{letter:true,removed:true});await page.goto('/');
  await page.getByTestId('reply-arrival').getByRole('button',{name:/有一封回应漂来了/}).click();
  await expect(page.getByTestId('reply-letter').getByRole('alert')).toContainText('这封回应暂时不可见');
  expect(calls.filter(c=>c.action==='readNotifications')).toHaveLength(0);
});

test('城市小憩保留镜头、隐藏导航、共享声音、Escape恢复且仅记录真实进入',async({page})=>{
  const calls=await fixture(page);await page.goto('/?city=cn-huaian');
  const sky=page.getByTestId('lantern-sky');await expect(sky).toBeVisible();
  const enter=page.getByRole('button',{name:'在这里待一会儿',exact:true});await expect(enter).toBeEnabled({timeout:30000});
  const camera=await sky.getAttribute('data-camera-scale');
  await enter.click();await expect(page.locator('html')).toHaveAttribute('data-quiet','true');await expect(page.locator('.site-header')).not.toBeVisible();await expect(page.locator('.journey-navigation')).not.toBeVisible();
  await expect(sky).toHaveAttribute('data-camera-scale',camera!);await expect(page.locator('.quiet-tools [data-testid="ambient-audio"]')).toHaveAttribute('data-status',/loading|playing/);
  await page.locator('.quiet-tools').getByRole('button',{name:'音乐与自然声',exact:true}).click();await expect(page.getByTestId('ambient-sound-panel')).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('html')).toHaveAttribute('data-quiet','true');
  await page.keyboard.press('Escape');await expect(page.locator('html')).toHaveAttribute('data-quiet','false');await expect(enter).toBeFocused();
  await expect.poll(()=>calls.filter(c=>c.action==='visitCity').length).toBe(1);expect(calls.find(c=>c.action==='visitCity')?.cityId).toBe('cn-huaian');
});


test('手机端工具不重叠，短暂失败后旅途记录自动恢复',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const calls=await fixture(page,{failVisit:true});await page.goto('/?city=cn-huaian');
  const companion=page.locator('.city-companion');await expect(companion.getByRole('button',{name:'在这里待一会儿'})).toBeEnabled({timeout:30000});
  const tools=await companion.boundingBox(),bottom=await page.locator('.panorama-bottom').boundingBox();
  expect(tools!.y+tools!.height).toBeLessThanOrEqual(bottom!.y);
  await expect.poll(()=>calls.filter(c=>c.action==='visitCity').length,{timeout:12000}).toBe(2);
  await expect(page.locator('body')).toHaveJSProperty('scrollWidth',390);
});
