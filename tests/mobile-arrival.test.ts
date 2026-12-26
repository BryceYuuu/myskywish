import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {arrivalHints} from '../src/lib/arrival-hints';
import {arrivalPoster} from '../src/lib/city-season';
import {cityMapUrl} from '../src/lib/city-map-url';
import {CITIES_3D, citySurfacePath} from '../src/lib/city3d';
import {districts} from '../src/components/city3d/districts';

type Hint={href:string;as:string;crossOrigin?:string;fetchPriority:string};
function render(search:string,{recent='cn-hangzhou',saved='christmas',portrait=true,geo=true,blocked=false}={}){
  const links:Hint[]=[];
  const preview={style:{} as Record<string,string>,dataset:{}};
  runInNewContext(arrivalHints.slice(8,-9),{
    URLSearchParams, location:{search}, navigator:{geolocation:geo?{}:undefined},
    matchMedia:()=>({matches:portrait}),
    localStorage:{getItem:()=>{if(blocked)throw Error('disabled');return JSON.stringify([recent]);}},
    sessionStorage:{getItem:()=>{if(blocked)throw Error('disabled');return saved;}},
    document:{querySelector:()=>preview,createElement:()=>({}),head:{appendChild:(link:Hint)=>links.push(link)}},
  });
  return {links,preview};
}
test('early city links match the final poster, map and DEM without guessing a second city',()=>{
  for(const {id,demGrid} of CITIES_3D){
    const {links,preview}=render('?stop='+id+'&season=christmas');
    assert.ok(demGrid>0);
    const expected=[arrivalPoster(id,'christmas',true),cityMapUrl(id),'/assets/city3d/'+id+'-dem.bin'];
    if(districts[id]) {
      expected.push('/assets/city3d/'+citySurfacePath(id));
      assert.equal(links[3].fetchPriority,'low');
    }
    assert.deepEqual(links.map(l=>l.href),expected);
    assert.equal(links[0].fetchPriority,'high');
    assert.equal(preview.style.backgroundImage,'url('+links[0].href+')');
    assert.ok(links.slice(1).every(l=>l.as==='fetch'&&l.crossOrigin==='anonymous'));
  }
});
test('a location prompt requests no speculative city data, explicit links override saved season, globe routes stay untouched',()=>{
  assert.deepEqual(render('').links.map(l=>l.href),[arrivalPoster('cn-hangzhou','christmas',true)]);
  for(const search of ['?view=globe','?city=cn-beijing','?q=杭州','?idea=id','?webgl=off']){
    assert.deepEqual(render(search).links,[]);
  }
  const classic=render('?season=classic&stop=cn-nanjing',{portrait:false});
  assert.equal(classic.links[0].href,arrivalPoster('cn-nanjing','classic',false));
  const invalid=render('?stop=../../admin&season=christmas',{blocked:true,geo:false});
  assert.equal(invalid.links[0].href,arrivalPoster('cn-nanjing','christmas',true));
  assert.ok(invalid.links.every(x=>x.href.startsWith('/assets/city3d/cn-nanjing')||x.href.includes('/cn-nanjing')));
});

test('Nanjing opens at the same teahouse on both screen orientations and themes',()=>{
  for(const season of ['christmas','classic'] as const) for(const portrait of [true,false]){
    const url=arrivalPoster('cn-nanjing',season,portrait);
    assert.match(url,/\/cn-nanjing-tea(-portrait)?\.webp\?v=/);
    assert.equal(render('?stop=cn-nanjing&season='+season,{portrait}).links[0].href,url);
  }
});
