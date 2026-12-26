import { emptyCommunityRead } from './helpers/community-fixture';
import { expect, test, type BrowserContext } from '@playwright/test';
import { SEED_IDEAS } from '../src/lib/seed';
import { BOOKMARK_PREFIX } from '../src/lib/bookmark-storage';

async function mockBookmarks(context: BrowserContext, available: () => boolean = () => true) {
  const writes: string[] = [];
  await context.route('**/api/app*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET') { writes.push(request.method()); await route.fulfill({status:403,json:{error:'Unexpected write'}}); return; }
    const action = url.searchParams.get('action');
    if (action === 'session') await route.fulfill({json:{mode:'demo',authenticated:false,emailVerified:false,admin:false,mailAvailable:false}});
    else if (action === 'mine' || action === 'contacts') await route.fulfill({json:[]});
    else if (action === 'detail') {
      if (available()) await route.fulfill({json:SEED_IDEAS[0]});
      else await route.fulfill({status:404,json:{error:'内容不存在或已停止公开'}});
    } else if (action === 'reactions') await route.fulfill({json:{support:false,same_need:false,dislike:false}});
    else await route.fulfill({json:emptyCommunityRead(action) ?? {}});
  });
  return writes;
}

test('收藏分区直达、前后退及真正的跨标签存储同步，不写应用数据库', async ({page,context}) => {
  const writes = await mockBookmarks(context);
  await page.goto('/my?view=saved');
  await expect(page.getByTestId('bookmarks')).toBeVisible();
  await expect(page.getByText('还没有收藏的愿望',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'我的发布',exact:true}).click();
  await expect(page).toHaveURL('/my'); await expect(page.getByTestId('bookmarks')).toHaveCount(0);
  await page.goBack(); await expect(page.getByTestId('bookmarks')).toBeVisible();
  await page.goForward(); await expect(page.getByTestId('bookmarks')).toHaveCount(0);
  await page.getByRole('button',{name:'我的收藏',exact:true}).click();
  const other = await context.newPage(); await other.goto('/my?view=saved');
  await other.evaluate(key => localStorage.setItem(key,'demo-01'), BOOKMARK_PREFIX+'demo-01');
  const item = page.getByTestId('bookmark-item');
  await expect(item).toHaveCount(1); await expect(item).toContainText(SEED_IDEAS[0].body);
  // A focus refresh also covers writes from scripts on the same page without the app event.
  await other.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(other.getByTestId('bookmark-item')).toHaveCount(1);
  await page.getByRole('button',{name:'取消收藏',exact:true}).click();
  await expect(item).toHaveCount(0); await expect(other.getByTestId('bookmark-item')).toHaveCount(0);
  await page.reload(); await expect(page.getByText('还没有收藏的愿望',{exact:true})).toBeVisible();
  expect(writes).toEqual([]); await other.close();
});

test('取消收藏写入失败不会假成功，重新查询下架内容清除旧正文并可重试', async ({page,context}) => {
  let available = true;
  const writes = await mockBookmarks(context, () => available);
  await page.goto('/my?view=saved');
  await page.evaluate(key => {localStorage.setItem(key,'demo-01');window.dispatchEvent(new Event('planet:bookmarks'));},BOOKMARK_PREFIX+'demo-01');
  const item = page.getByTestId('bookmark-item'); await expect(item).toContainText(SEED_IDEAS[0].body);
  await page.evaluate(prefix => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function(key:string) {if(key.startsWith(prefix))throw new DOMException('Blocked','SecurityError');return remove.call(this,key);};
  }, BOOKMARK_PREFIX);
  await item.getByRole('button',{name:'取消收藏',exact:true}).click();
  await expect(page.getByTestId('bookmarks').getByRole('alert')).toContainText('收藏未能保存');
  await expect(item).toHaveCount(1);
  expect(await page.evaluate(key=>localStorage.getItem(key),BOOKMARK_PREFIX+'demo-01')).toBe('demo-01');
  available = false;
  await page.getByRole('button',{name:'重新检查收藏',exact:true}).click();
  await expect(item).toContainText('这盏灯暂不可见');
  await expect(page.getByText(SEED_IDEAS[0].body,{exact:true})).toHaveCount(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),BOOKMARK_PREFIX+'demo-01')).toBe('demo-01');
  available = true; await item.getByRole('button',{name:'重试',exact:true}).click();
  await expect(item).toContainText(SEED_IDEAS[0].body);
  expect(writes).toEqual([]);
});

test('手机收藏四语切换保留正文、入口地址与触控布局', async ({page,context}) => {
  const writes = await mockBookmarks(context);
  await page.setViewportSize({width:390,height:844}); await page.goto('/my?view=saved');
  await page.evaluate(key => {localStorage.setItem(key,'demo-01');window.dispatchEvent(new Event('planet:bookmarks'));},BOOKMARK_PREFIX+'demo-01');
  for (const [locale,label] of [['en','Saves do not sync across devices. Clearing browser data removes them.'],['zh-TW','收藏不會同步至其他裝置，清除瀏覽器資料後會移除。'],['ja','他の端末には同期されません。ブラウザのデータを消すと保存も削除されます。'],['zh-CN','收藏不会同步到其他设备，清除浏览器数据后会移除。']]) {
    await page.locator('.language-switcher select').selectOption(locale);
    await expect(page.getByTestId('bookmarks').getByText(label,{exact:true})).toBeVisible();
    await expect(page.getByTestId('bookmark-item')).toContainText(SEED_IDEAS[0].body);
    await expect(page).toHaveURL('/my?view=saved');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  }
  await page.screenshot({path:'docs/screenshots/bookmarks-mobile.png',fullPage:true});
  expect(writes).toEqual([]);
});
