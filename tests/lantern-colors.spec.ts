import { test, expect, type Page } from '@playwright/test';
import { LANTERN_COLOR_IDS, LANTERN_COLORS } from '../src/lib/lantern-colors';
import { DEFAULT_ISLAND_PROFILE } from '../src/lib/journey-types';
import { emptyCommunityRead } from './helpers/community-fixture';
import { sampleWish, mockPublic } from './helpers/globe';

test.use({ reducedMotion: 'reduce' });
async function fixture(page: Page, edit = false) {
  const writes: {action:string;input?:Record<string,unknown>}[]=[];
  let mine = edit ? [{...sampleWish('owned-paper'),lanternColor:'rose',status:'pending',createdAt:'2026-10-16T00:00:00Z'}] : [];
  await page.route('**/api/app*', async route => {
    const request=route.request(), url=new URL(request.url());
    const data=request.method()==='POST'?request.postDataJSON():JSON.parse(url.searchParams.get('data')||'{}');
    const action=data.action??url.searchParams.get('action');
    let result: unknown;
    if(request.method()==='POST') writes.push(data);
    if(action==='session') result={mode:'demo',authenticated:true,emailVerified:false,admin:false,mailAvailable:false};
    else if(action==='journey') result={identityKey:'color-fixture',revision:0,bookmarkIds:[],profile:DEFAULT_ISLAND_PROFILE,visits:[],keepsakes:[]};
    else if(action==='mine') result=mine;
    else if(action==='placement') result={location:null,source:'unavailable'};
    else if(action==='publish'||action==='edit') {result={...sampleWish('owned-paper'),...data.input,status:'pending',createdAt:'2026-10-16T00:00:00Z'};mine=[result as typeof mine[number]];}
    else result=emptyCommunityRead(action)??{};
    await route.fulfill({json:result});
  });
  return writes;
}
for(const width of [1440,390]) test(`纸灯五色可键盘选择、草稿恢复并提交所选颜色 · ${width}`,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:1000});
  const writes=await fixture(page);await page.goto('/my');
  await page.getByRole('button',{name:'放飞一个想法',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'放飞一个想法'}),colors=dialog.getByRole('group',{name:'灯的颜色'});
  await expect(colors.getByRole('radio')).toHaveCount(5);
  await expect(colors.getByRole('radio',{name:'麦芽金',exact:true})).toBeChecked();
  await colors.getByRole('radio',{name:'烟粉',exact:true}).check();
  await colors.getByRole('radio',{name:'烟粉',exact:true}).press('ArrowRight');
  await expect(colors.getByRole('radio',{name:'鼠尾草',exact:true})).toBeChecked();
  await expect(dialog.getByTestId('lantern-color-preview').locator('svg')).toHaveAttribute('data-lantern-color','sage');
  const stops=await dialog.getByTestId('lantern-color-preview').locator('linearGradient').first().locator('stop').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('stop-color')));
  expect(stops).toEqual([...LANTERN_COLORS.sage.paper]);
  await dialog.getByLabel('写下你的想法').fill('希望世界每个地方都可以好好生活');
  await page.keyboard.press('Escape');
  await page.reload();await page.getByRole('button',{name:'放飞一个想法',exact:true}).click();
  await expect(colors.getByRole('radio',{name:'鼠尾草',exact:true})).toBeChecked();
  await expect(dialog.getByLabel('写下你的想法')).toHaveValue('希望世界每个地方都可以好好生活');
  await expect(dialog).not.toHaveJSProperty('scrollWidth',0);
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
  const boxes=await colors.getByRole('radio').evaluateAll(nodes=>nodes.map(node=>({width:node.getBoundingClientRect().width,height:node.getBoundingClientRect().height})));
  expect(boxes.every(b=>b.width>=44&&b.height>=44)).toBe(true);
  await page.screenshot({path:`docs/screenshots/lantern-colors/picker-${width}.png`});
  await dialog.getByRole('checkbox',{name:/同意按/}).check();
  await dialog.getByRole('button',{name:'放飞愿望'}).click();
  await expect(dialog).toContainText('愿望已收好。');
  expect(writes).toHaveLength(1);expect(writes[0].input?.lanternColor).toBe('sage');
});

test('编辑自己的灯保留原色，也能换色后重新提交审核',async({page})=>{
  const writes=await fixture(page,true);await page.goto('/my');
  await page.locator('.my-management summary').click();
  await page.getByRole('button',{name:'编辑',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'编辑我的灯'});
  await expect(dialog.getByRole('radio',{name:'烟粉',exact:true})).toBeChecked();
  await dialog.getByRole('radio',{name:'暮紫',exact:true}).check();
  await dialog.getByRole('checkbox',{name:/同意按/}).check();
  await dialog.getByRole('button',{name:'保存并重新审核'}).click();
  expect(writes.find(w=>w.action==='edit')?.input?.lanternColor).toBe('lilac');
});

test('城市实际纸面使用各自保存的颜色，旧灯保持金色，暂停仍可阅读',async({page})=>{
  const wishes=[...LANTERN_COLOR_IDS.map(color=>({...sampleWish(`paper-${color}`,'cn-beijing'),lanternColor:color})),sampleWish('old-paper','cn-beijing')];
  await mockPublic(page,wishes);await page.goto('/?city=cn-beijing');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true',{timeout:30000});
  for(const wish of wishes) {
    const svg=page.locator(`.sky-lantern[data-idea-id="${wish.id}"] svg`);
    await expect(svg).toHaveAttribute('data-lantern-color',wish.lanternColor??'amber');
    const stops=await svg.locator('linearGradient').first().locator('stop').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('stop-color')));
    expect(stops).toEqual([...LANTERN_COLORS[wish.lanternColor??'amber'].paper]);
  }
  await page.screenshot({path:'docs/screenshots/lantern-colors/city-palette.png'});
  await page.locator('.sky-lantern[data-idea-id="paper-mist"]').click();
  await expect(page.getByTestId('wish-detail-dialog')).toContainText('paper-mist');
});
