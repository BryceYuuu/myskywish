import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { CITY_LIFE_SCENES, cityLifeContains, cityLifeJourney, cityLifePoint, cityLifeSourcePoint, createCityLifeRenderer } from '../src/components/globe/city-life';
import { projectFloatingRelief } from '../src/components/globe/floating-city-depth';
import { FLOATING_CITY_PROFILES } from '../src/lib/floating-city-profiles';

test('city life follows the exact rigid image projection at every look and detail zoom, including flat fallback', () => {
  for(const id of Object.keys(CITY_LIFE_SCENES)) {
    const profile=FLOATING_CITY_PROFILES[id],scene=CITY_LIFE_SCENES[id];
    const points=[...(scene.water??[]),...(scene.mist??[]),...(scene.windows??[]),...(scene.stream??[]),...(scene.train?[scene.train.from,scene.train.to]:[])];
    for(const width of [540,1600,3600])for(const x of [-1,0,1])for(const y of [-1,0,1])for(const point of points) {
      const pose={x:-183,y:247,width,height:width*profile.sourceHeight!/profile.sourceWidth},look={x,y};
      const actual=cityLifePoint(point,pose,look,profile),expected=projectFloatingRelief(point.u,point.v,look,profile);
      assert.equal(actual.x,pose.x+expected.u*pose.width);assert.equal(actual.y,pose.y+expected.v*pose.height);
      const reverse=cityLifeSourcePoint(actual,pose,look,profile);
      assert.ok(Math.abs(reverse.u-point.u)<1e-9&&Math.abs(reverse.v-point.v)<1e-9,'water hit testing follows the projected canal');
      const flat=cityLifePoint(point,pose,look,profile,false);
      assert.equal(flat.x,pose.x+point.u*pose.width);assert.equal(flat.y,pose.y+point.v*pose.height);
      const reverseFlat=cityLifeSourcePoint(flat,pose,look,profile,false);
      assert.ok(Math.abs(reverseFlat.u-point.u)<1e-9&&Math.abs(reverseFlat.v-point.v)<1e-9);
    }
  }
});

test('every floating city has curated, bounded activity and a distinct character', () => {
  assert.deepEqual(Object.keys(CITY_LIFE_SCENES).sort(),Object.keys(FLOATING_CITY_PROFILES).sort());
  assert.equal(new Set(Object.values(CITY_LIFE_SCENES).map(scene=>scene.id)).size,237);
  assert.equal(new Set(Object.values(CITY_LIFE_SCENES).map(scene=>scene.character)).size,237);
  for(const scene of Object.values(CITY_LIFE_SCENES)) {
    assert.ok(scene.water||scene.boat||scene.train||scene.mist||scene.drift||scene.birds||scene.windows||scene.stream);
    assert.ok((scene.drift?.count??0)<=28);assert.ok((scene.birds?.count??0)<=4);
    if(scene.drift) {assert.ok(scene.drift.seconds>=8);const {left,top,right,bottom}=scene.drift.area;assert.ok(left>=0&&top>=0&&right<=1&&bottom<=1&&left<right&&top<bottom);}
  }
});

test('every moving boat stays inside its calibrated water and shore scenery cannot ripple', () => {
  for(const [id,scene] of Object.entries(CITY_LIFE_SCENES))if(scene.boat) {
    assert.ok(scene.water,`${id} needs its own water mask`);
    for(let time=0;time<scene.boat.seconds;time+=.2) {
      const sample=cityLifeJourney(time,scene.boat);
      assert.ok(cityLifeContains(sample,scene.water!),`${id} boat left water at ${time}`);
      assert.ok(sample.opacity>=0&&sample.opacity<=1);
    }
  }
  const water=CITY_LIFE_SCENES.huaian.water!;
  assert.equal(cityLifeContains({u:.6,v:.45},water),false,'the stone bridge cannot ripple');
  assert.equal(cityLifeContains({u:.9,v:.1},water),false,'the sky cannot ripple');
});

test('vehicles fully fade before route resets and have a quiet interval', () => {
  for(const scene of Object.values(CITY_LIFE_SCENES))for(const route of [scene.boat,scene.train])if(route) {
    const reset=route.seconds*.88;
    assert.equal(cityLifeJourney(reset-.001,route).opacity,0);
    assert.ok(cityLifeJourney(reset+.001,route).opacity<1e-6);
    assert.equal(cityLifeJourney((route.visible+.1-.12)*route.seconds,route).opacity,0);
  }
});

test('calibrated water, boat, rail and building light anchors lie on the actual day and night artwork', async () => {
  for(const [id,scene] of Object.entries(CITY_LIFE_SCENES))for(const suffix of ['-day','']) {
    const {data,info}=await sharp(`public/assets/cities/${id}${suffix}.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const anchors=[...(scene.water??[]),...(scene.windows??[])];
    for(const route of [scene.boat,scene.train])if(route)for(let step=0;step<=20;step++) {
      const amount=step/20;
      anchors.push({u:route.from.u+(route.to.u-route.from.u)*amount,v:route.from.v+(route.to.v-route.from.v)*amount});
    }
    for(const point of anchors) {
      const x=Math.round(point.u*(info.width-1)),y=Math.round(point.v*(info.height-1));
      assert.ok(data[(y*info.width+x)*info.channels+3]>230,`${id}${suffix} has scenery activity in transparent sky at ${point.u},${point.v}`);
    }
  }
});

function recordingContext() {
  const shapes: unknown[]=[];
  const context={save(){},restore(){},beginPath(){shapes.push('begin');},closePath(){},clip(){},moveTo(x:number,y:number){shapes.push([x,y]);},lineTo(x:number,y:number){shapes.push([x,y]);},fill(){},stroke(){},globalAlpha:1,fillStyle:'',strokeStyle:'',lineWidth:1};
  return {context:context as unknown as CanvasRenderingContext2D,shapes};
}

test('paused rendering holds water response and vehicle shape; leaving the water gently clears its response', () => {
  const profile=FLOATING_CITY_PROFILES.huaian,renderer=createCityLifeRenderer(profile);
  const pose={x:0,y:0,width:1672,height:941},look={x:.7,y:-.2};
  const pointer=cityLifePoint({u:.617,v:.56},pose,look,profile);
  const frame={pose,look,profile,projected:true,time:8,delta:.1,daylight:.3,frozen:false,pointer};
  const first=recordingContext();
  const active=renderer.draw(first.context,frame);
  assert.ok(active.waterResponse>0);
  const pausedA=recordingContext(),pausedB=recordingContext();
  const responseA=renderer.draw(pausedA.context,{...frame,frozen:true,pointer:undefined});
  const responseB=renderer.draw(pausedB.context,{...frame,frozen:true,delta:5,pointer:{x:0,y:0}});
  assert.equal(responseA.waterResponse,active.waterResponse);assert.deepEqual(responseB,responseA);
  assert.deepEqual(pausedB.shapes,pausedA.shapes,'same paused scene time cannot move a boat, reflection or ripple');
  const resumed=renderer.draw(first.context,{...frame,time:8.1,pointer:undefined});
  assert.ok(resumed.waterResponse<responseA.waterResponse&&resumed.waterResponse>0);
});


test('every scene draws deterministic day and night detail with finite coordinates and no canvas allocations', () => {
  for(const [id,profile] of Object.entries(FLOATING_CITY_PROFILES))for(const daylight of [0,.5,1]) {
    const renderer=createCityLifeRenderer(profile),pose={x:0,y:0,width:1672,height:941},look={x:.4,y:-.2};
    const frame={pose,look,profile,projected:true,time:20,delta:1/60,daylight,frozen:true};
    const a=recordingContext(),b=recordingContext(),later=recordingContext();
    assert.equal(renderer.draw(a.context,frame).kind,CITY_LIFE_SCENES[id].id);
    renderer.draw(b.context,frame);renderer.draw(later.context,{...frame,time:22});
    assert.deepEqual(a.shapes,b.shapes,`${id} is stable at a paused time`);
    assert.notDeepEqual(a.shapes,later.shapes,`${id} has real animation, not a static overlay`);
    assert.ok(a.shapes.length<1800,`${id} must keep its primitive budget bounded`);
    for(const shape of a.shapes)if(Array.isArray(shape))assert.ok(shape.every(Number.isFinite));
  }
});
