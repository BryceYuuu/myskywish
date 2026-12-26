import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOATING_CITY_PROFILES } from '../src/lib/floating-city-profiles';
import { BEIJING_FLOATING_PROFILE, floatingProfileFor } from '../src/lib/floating-city-default';
import type { FloatingBounds } from '../src/lib/floating-city-types';
import { createFloatingDepthMesh, projectFloatingRelief } from '../src/components/globe/floating-city-depth';
import { floatingDetailMaxScale, floatingIslandLayout, floatingIslandPose, floatingLandmarks } from '../src/components/globe/floating-city';
import { initialSkyCamera, SKY_WORLD } from '../src/lib/sky-spatial';

const profiles=Object.entries(FLOATING_CITY_PROFILES);
const normalized=(n:number)=>Number.isFinite(n)&&n>=0&&n<=1;
const authoredWithoutRelief=new Set(['dongguan','yichang','zunyi','taian','miaoli','luzhou','orlando','kansas-city','charlotte','indianapolis','shijiazhuang','weihai','qinhuangdao','beihai','zhangye','jiujiang','turpan','jilin','taoyuan','yilan','nantou','bali','phoenix','salt-lake-city','cleveland','san-jose','sacramento','anchorage','tampa','milwaukee','nanning','taiyuan','xining','zhengzhou','sanya','yantai','wenzhou','shantou','jiayuguan','zhenjiang','hualien','taitung','leeds','houston','atlanta','dallas','portland','minneapolis','baltimore','memphis','hefei','hohhot','urumqi','yinchuan','dunhuang','zhuhai','foshan','yueyang','hsinchu','chiayi','siem-reap','male','moscow','saint-petersburg','bristol','newcastle','cardiff','york','honolulu','san-diego','denver','austin','nashville','detroit','luoyang','jingdezhen','kashgar','chengde','keelung','phnom-penh','yangon','ulaanbaatar','almaty','abu-dhabi','munich','hamburg','nice','naples','krakow','bath','belfast','san-antonio','st-louis','pittsburgh','brussels','colombo','lagos','seville','philadelphia','samarkand','havana','reykjavik','montreal','perth','zurich','madrid','bogota','accra','lima','milan','dublin','new-orleans','guiyang','santiago','florence','vancouver','nairobi','doha','wellington','venice','rio-de-janeiro','marrakesh','kathmandu','melbourne','dali','lijiang','wuxi','nanchang','lanzhou','haikou','kaifeng','datong','jeju','new-delhi','shaoxing','quanzhou','taichung','nagoya','hiroshima','naha','phuket','tainan','yangzhou','kunming','jinan','ningbo','qingdao','guilin','fukuoka','ho-chi-minh-city','xiamen','lhasa','macau','kaohsiung','hong-kong','da-nang','sapporo','chiang-mai','osaka','busan','dalian','fuzhou','changchun','changsha','birmingham','johor-bahru','cambridge','glasgow','penang','malacca','liverpool','oxford','wuhan','tianjin','stockholm','oslo','budapest','copenhagen','prague','vienna','washington','miami','las-vegas','chongqing','xian','seattle','taipei','kuala-lumpur','hanoi','jakarta','manila',"nanjing","suzhou","shenyang","harbin","edinburgh","manchester","los-angeles","chicago","boston","lisbon","athens","auckland","huaian"]);

test('all 237 scenes keep every landmark edge and diagonal straight throughout a small perspective look', () => {
  assert.equal(profiles.length,237);
  for(const [id,profile] of profiles)for(const landmark of profile.landmarks) {
    const {left:l,right:r,top:t,bottom:b}=landmark.bounds;
    const segments=[[[l,t],[l,b]],[[r,t],[r,b]],[[l,t],[r,t]],[[l,b],[r,b]],[[l,t],[r,b]],[[r,t],[l,b]]];
    for(const x of [-1,-.5,0,.5,1])for(const y of [-1,0,1])for(const [start,end] of segments) {
      const a=projectFloatingRelief(start[0],start[1],{x,y},profile);
      const z=projectFloatingRelief(end[0],end[1],{x,y},profile);
      const length=Math.hypot(z.u-a.u,z.v-a.v);
      for(let step=1;step<12;step++) {
        const f=step/12,u=start[0]+(end[0]-start[0])*f,v=start[1]+(end[1]-start[1])*f;
        const p=projectFloatingRelief(u,v,{x,y},profile);
        const distance=Math.abs((z.u-a.u)*(p.v-a.v)-(z.v-a.v)*(p.u-a.u))/length;
        assert.ok(distance<1e-11,`${id}/${landmark.id}: look(${x},${y}), line ${start} → ${end}, sample(${u.toFixed(5)},${v.toFixed(5)}) bent ${distance} source units`);
      }
    }
  }
});
function validBounds(bounds:FloatingBounds,label:string) {
  assert.ok(Object.values(bounds).every(normalized),`${label}: source bounds must be finite and normalized`);
  assert.ok(bounds.left<bounds.right&&bounds.top<bounds.bottom,`${label}: non-empty source bounds`);
}

test('actual floating profiles have isolated valid landmarks and retain their archived depth metadata', () => {
  assert.equal(profiles.length,237,'234 dedicated city profiles plus dream and two neutral urban profiles');
  assert.equal(new Set(profiles.map(([,p])=>p.id)).size,profiles.length,'profile IDs are unique');
  for(const [key,profile] of profiles) {
    assert.equal(profile.id,key,`${key}: profile is attached to its own scene`);
    assert.ok(profile.sourceWidth>0&&Number.isFinite(profile.sourceWidth),`${key}: valid source width`);
    assert.ok((profile.sourceHeight??941)>0&&Number.isFinite(profile.sourceHeight??941),`${key}: valid source height`);
    assert.equal(floatingProfileFor({id:key,floatingProfile:profile}),profile);
    assert.ok(profile.landmarks.length>0,`${key}: calibrated detail navigation exists`);
    assert.equal(new Set(profile.landmarks.map(point=>point.id)).size,profile.landmarks.length,`${key}: landmark IDs are unique`);
    if(key!=='beijing') {
      assert.notEqual(profile,BEIJING_FLOATING_PROFILE,`${key}: cannot use the Beijing profile object`);
      assert.notDeepEqual(profile.landmarks,BEIJING_FLOATING_PROFILE.landmarks,`${key}: cannot copy Beijing landmark calibration`);
    }
    for(const point of profile.landmarks) {
      validBounds(point.bounds,`${key}/${point.id}`);
      assert.ok(point.id.trim()&&point.label.trim(),`${key}: stable non-empty ID and label`);
      assert.ok(normalized(point.u)&&normalized(point.v),`${key}/${point.id}: valid focus anchor`);
      assert.ok(point.u>=point.bounds.left&&point.u<=point.bounds.right&&point.v>=point.bounds.top&&point.v<=point.bounds.bottom,`${key}/${point.id}: focus anchor lies within its building bounds`);
      assert.ok(Number.isFinite(point.zoom??2)&&(point.zoom??2)>=1,`${key}/${point.id}: focusing must not request zooming out`);
    }
    if(authoredWithoutRelief.has(key)) assert.equal(profile.depthPlates.length,0,`${key}: newly authored rigid artwork has no invented relief archive`);
    else assert.ok(profile.depthPlates.length>0,`${key}: former authored depth remains archived`);
    for(const [index,plate] of profile.depthPlates.entries()) {
      validBounds(plate.bounds,`${key}/plate-${index}`);
      assert.ok(plate.featherX>0&&plate.featherY>0&&Number.isFinite(plate.featherX)&&Number.isFinite(plate.featherY),`${key}/plate-${index}: finite positive shoulders`);
      assert.ok(Number.isFinite(plate.depth)&&Math.abs(plate.depth)<.5,`${key}/plate-${index}: restrained finite relief`);
    }
  }
});

test('every city uses one continuous rigid quad at every extreme yaw and pitch combination', () => {
  for(const [id,profile] of profiles) {
    const {vertices,indices}=createFloatingDepthMesh();
    assert.equal(vertices.length,12);assert.equal(indices.length,6);
    for(const x of [-1,0,1])for(const y of [-1,0,1]) {
      const projected=Array.from({length:vertices.length/3},(_,i)=>projectFloatingRelief(vertices[i*3],vertices[i*3+1],{x,y},profile));
      for(let index=0;index<indices.length;index+=3) {
        const ai=indices[index],bi=indices[index+1],ci=indices[index+2];
        const a=projected[ai],b=projected[bi],c=projected[ci];
        const area=(b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u);
        const location=`${id}: look(${x},${y}) triangle ${index/3}, source(${vertices[ai*3].toFixed(5)},${vertices[ai*3+1].toFixed(5)})`;
        assert.ok(Number.isFinite(area)&&area<-1e-9,`${location}: image plane folded or became degenerate (signed area=${area})`);
      }
      for(const point of projected)assert.ok(point.u>-.06&&point.u<1.06&&point.v>-.06&&point.v<1.06,`${id}: peek exceeded the small bounded source footprint`);
    }
  }
});

test('actual profile anchors and source-aware caps remain usable on portrait, desktop, 4K and ultrawide', () => {
  const views=[{width:360,height:720},{width:390,height:764},{width:1440,height:900},{width:3840,height:2160},{width:3840,height:2064},{width:5120,height:1440}];
  for(const [id,profile] of profiles)for(const view of views) {
    const label=`${id} ${view.width}×${view.height}`,initial=initialSkyCamera(view,.5);
    const cap=floatingDetailMaxScale(view,profile),layout=floatingIslandLayout(view,profile),pose=floatingIslandPose(initial,view,0,profile);
    assert.ok(Number.isFinite(cap)&&cap>=initial.scale,`${label}: source cap cannot shrink the initial camera`);
    assert.ok(cap<=Math.max(initial.scale,initial.scale*2.4)+1e-9,`${label}: bounded detail magnification`);
    assert.ok(layout.width>0&&layout.height>0&&[pose.x,pose.y,pose.width,pose.height].every(Number.isFinite),`${label}: finite drawable framing`);
    assert.ok(Math.abs(layout.y+layout.height*(profile.layout?.artBottom??.91)-layout.bottom)<1e-8,`${label}: alpha artwork bottom remains attached to the cloud-sea framing`);
    assert.ok(pose.y+pose.height*(profile.layout?.artBottom??.91)<view.height*.89,`${label}: island does not lose its lower cloud margin`);
    if(view.width>=768)assert.ok(pose.x>=-1e-8&&pose.x+pose.width<=view.width+1e-8,`${label}: initial full archipelago stays horizontally in frame`);
    for(const point of floatingLandmarks(view,profile)) {
      assert.ok(point.scale>=initial.scale&&point.scale<=cap,`${label}/${point.id}: shared focus cap`);
      assert.ok(point.x>=0&&point.x<=SKY_WORLD.width&&point.y>=0&&point.y<=SKY_WORLD.height,`${label}/${point.id}: focus remains reachable in the shared camera world`);
      assert.ok(point.x>=point.bounds.left&&point.x<=point.bounds.right&&point.y>=point.bounds.top&&point.y<=point.bounds.bottom,`${label}/${point.id}: world anchor/bounds agree`);
    }
  }
});
