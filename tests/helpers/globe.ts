import { emptyCommunityRead } from './community-fixture';
import { rankingFixture } from './ranking';
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { SEED_IDEAS } from '../../src/lib/seed';
import { findLocation } from '../../src/lib/locations';
import type { Idea } from '../../src/lib/types';

export const sampleWish = (id:string,place='cn-hangzhou'):Idea => ({...SEED_IDEAS[0],id,title:`不应重复展示的测试标题-${id}`,body:`这是${id}的原始愿望。I want to preserve my words, 邀请邻里一起记录正在消失的手艺。`,location:findLocation(place)!,example:true});

/** Browser fixtures are read-only and cannot mutate a demonstration or live identity. */
export async function mockPublic(page:Page,ideas:Idea[], options: { greetings?: boolean } = {}){
  // Exact-size community fixtures model an empty seasonal feed unless explicitly included.
  if (!options.greetings) await page.route('**/holiday/*', route => route.fulfill({status:404,body:''}));
  const grouped=new Map<string,{id:string;lat:number;lng:number;name:string;count:number;ideas:Idea[]}>();
  for(const idea of ideas){
    if(!idea.location)continue;
    let point=grouped.get(idea.location.id);
    if(!point){point={id:idea.location.id,lat:idea.location.lat,lng:idea.location.lng,name:idea.location.name,count:0,ideas:[]};grouped.set(point.id,point);}
    point.count++;point.ideas.push(idea);
  }
  await page.route('**/api/app*',async route=>{
    const request=route.request();expect(request.method()).toBe('GET');
    const url=new URL(request.url()),action=url.searchParams.get('action'),data=JSON.parse(url.searchParams.get('data')||'{}');
    const result=action==='session'?{mode:'demo',authenticated:false,emailVerified:false,admin:false,mailAvailable:false,authEmailAvailable:false,demoAdminAvailable:false}:action==='ranking'?rankingFixture(ideas):action==='list'?{ideas,total:ideas.length,points:[...grouped.values()],unlocated:ideas.filter(idea=>!idea.location).length}:action==='detail'?ideas.find(idea=>idea.id===data.id):action==='reactions'?{support:false,same_need:false,dislike:false}:emptyCommunityRead(action) ?? {};
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
  });
}

export async function selectChina(page:Page){
  await page.getByRole('button',{name:'按地区寻找',exact:true}).click();
  await page.getByRole('textbox',{name:'搜索国家或地区',exact:true}).fill('中国');
  await page.locator('.world-place-menu').getByRole('button',{name:'探索中国',exact:true}).click();
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-country','CN');
}

export async function chooseChina(page:Page,path='/?webgl=off'){
  await page.goto(path);await selectChina(page);
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-level','country');
}

export async function chooseHangzhou(page:Page){
  const search=page.getByRole('textbox',{name:'搜索地图地点',exact:true});
  await search.fill('浙江');
  await page.locator('.map-place-option').filter({hasText:'浙江'}).first().click();
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-level','region');
  await search.fill('杭州');
  await page.locator('.map-place-option[data-place-id="cn-hangzhou"]').click();
  await expect(page.getByTestId('geographic-map')).toHaveAttribute('data-city','cn-hangzhou');
}

export async function enterHangzhou(page:Page){
  await chooseChina(page);await chooseHangzhou(page);
  await page.getByRole('button',{name:'走进城市夜空',exact:true}).click();
  await expect(page.getByTestId('globe')).toHaveAttribute('data-journey','sky');
  await expect(page.getByTestId('city-backdrop')).toHaveAttribute('data-ready','true');
}

export function makePointVectorTile():Buffer{
  const integer=(n:number):number[]=>{const bytes=[];while(n>127){bytes.push((n&127)|128);n=Math.floor(n/128);}return [...bytes,n];};
  const number=(field:number,value:number)=>Buffer.from([...integer(field*8),...integer(value)]);
  const bytes=(field:number,data:Buffer)=>Buffer.concat([Buffer.from([...integer(field*8+2),...integer(data.length)]),data]);
  const string=(field:number,value:string)=>bytes(field,Buffer.from(value));
  const feature=Buffer.concat([number(1,1),bytes(2,Buffer.from([0,0,1,1])),number(3,1),bytes(4,Buffer.from([9,...integer(4096),...integer(4096)]))]);
  return bytes(3,Buffer.concat([number(15,2),string(1,'place'),bytes(2,feature),string(3,'name'),string(3,'class'),bytes(4,string(1,'City')),bytes(4,string(1,'city')),number(5,4096)]));
}

export const DETAIL_STYLE={version:8,glyphs:'https://tiles.openfreemap.org/controlled-fonts/{fontstack}/{range}.pbf',sources:{openmaptiles:{type:'vector',url:'https://tiles.openfreemap.org/controlled-tiles.json'}},layers:[{id:'place_city_large',type:'symbol',source:'openmaptiles','source-layer':'place',layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':16},paint:{'text-color':'#dddddd'}}]};
export const DETAIL_TILEJSON={tilejson:'3.0.0',tiles:['https://tiles.openfreemap.org/controlled-tiles/{z}/{x}/{y}.pbf'],minzoom:0,maxzoom:14,vector_layers:[{id:'place',fields:{name:'String',class:'String'}}]};
