import test from 'node:test';
import assert from 'node:assert/strict';
import { wishesInPlace } from '../src/lib/place-wishes';
import type { MapPlace } from '../src/lib/map-geography';
import { findLocation } from '../src/lib/locations';
import { SEED_IDEAS } from '../src/lib/seed';

const country: MapPlace = {id:'country-CN',name:'中国',nameEn:'China',country:'CN',level:'country',lat:32,lng:106};
const region: MapPlace = {...country,id:'CHN-1179',name:'浙江省',nameEn:'Zhejiang',level:'region'};
const hangzhou: MapPlace = {...findLocation('cn-hangzhou')!,nameEn:'Hangzhou',level:'city',locationId:'cn-hangzhou',regionId:region.id};
const wish = (id:string,locationId:string) => ({...SEED_IDEAS[0],id,location:findLocation(locationId)!});

test('country scenery includes coarse and city wishes once, without another country or unlocated wishes', () => {
  const city=wish('city','cn-hangzhou'),coarse=wish('coarse','country-CN');
  assert.deepEqual(wishesInPlace(country,[city,coarse,city,wish('foreign','jp-tokyo'),{...city,id:'unlocated',location:null}]).map(idea=>idea.id),['city','coarse']);
});

test('region scenery requires resolved IDs; nearby coordinates and country-only labels do not imply membership', () => {
  const city=wish('city','cn-hangzhou');
  const near={...city,id:'near',location:{...city.location,id:'unknown-city'}};
  const coarse=wish('coarse','cn-region-hangzhou');
  const knownRegion={...coarse,id:'resolved-region',location:{...coarse.location,id:region.id}};
  assert.deepEqual(wishesInPlace(region,[city,city,near,coarse,knownRegion,wish('country','country-CN')],[hangzhou]).map(idea=>idea.id),['city','resolved-region']);
  assert.deepEqual(wishesInPlace(region,[city],[]),[]);
  assert.deepEqual(wishesInPlace(region,[city],[{...hangzhou,country:'US'}]),[]);
});
