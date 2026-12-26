import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadMoment,streetSites} from '../src/components/city3d/moments/loader';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {grip,heights,promenade,sleeve} from '../src/components/city3d/moments/visitors';
import {gestures} from '../src/components/city3d/moments/street';
import {Texture} from 'three';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {streetMaterials} from '../src/components/city3d/moments/material';

test('all neighbourhood performers have valid hinges and a distinct forearm for each hand',async()=>{
  let cast=0,walkers=0;
  const actions=new Set<string>();
  for(const id of Object.keys(streetSites)){
    const scene=await loadMoment(id);
    assert.ok(scene);
    assert.ok(scene.people.filter(person=>person[4]==='walk').length<=1,id);
    for(const [i,person] of scene.people.entries()){
      const action=person[4];
      assert.ok(heights[i]>0,id);
      cast++;
      if(action==='walk')walkers++;
      actions.add(action);
    }
  }
  assert.equal(cast,720);
  assert.equal(walkers,56);
  assert.deepEqual(actions,new Set(gestures));
  for(const action of gestures){
    const m=new DistrictModel();
    for(const sign of [-1,1])sleeve(m,sign,32,action,0x345678,0xadab80,0xedaa88);
    const joints=m.ink.filter((_,i)=>i%4===3);
    assert.deepEqual(new Set(joints),new Set([34,37,38,39]),action);
    assert.ok(m.xyz.every(Number.isFinite),action);
    for(let i=0;i<m.ids.length;i+=3){
      const [a,b,c]=m.ids.slice(i,i+3);
      assert.ok(joints[a]===joints[b]&&joints[a]===joints[c],action);
    }
  }
});

test('camera and both grips turn together, lifted rim reaches the lips',()=>{
  const [a,right]=grip('photo',1),[b,left]=grip('photo',-1);
  assert.deepEqual(a.slice(1),b.slice(1));
  assert.deepEqual(right.slice(1),left.slice(1));
  assert.ok(Math.abs(right[0]-.0185)<.001 && Math.abs(left[0]+.0185)<.001);
  const [pin,palm]=grip('sip',1);
  const cup=new DistrictModel();
  sleeve(cup,1,32,'sip',0x61768c,0xfff0d3,0xdf9876);
  const rim=cup.xyz.filter((_,i)=>i%3===0&&cup.xyz[i+1]===.163).length;
  assert.ok(rim>=8);
  const angle=.665,c=Math.cos(angle),s=Math.sin(angle);
  let closest=1;
  for(let i=0;i<cup.xyz.length;i+=3){
    if(cup.xyz[i+1]!==.163)continue;
    assert.equal(cup.ink[i/3*4+3],38);
    const y=cup.xyz[i+1]-pin[1],z=cup.xyz[i+2]-pin[2];
    closest=Math.min(closest,Math.hypot(cup.xyz[i],pin[1]+y*c+z*s-.176,pin[2]+z*c-y*s-.015));
  }
  assert.ok(closest<.006);
  assert.ok(Math.hypot(palm[0]-.004,palm[2]-.064)<.012);
});

test('walk cycle plants the support foot, alternates strides and reverses without snapping',()=>{
  const step=new Float32Array(4),lift=new Float32Array(4);
  for(let lap=0;lap<2;lap++)for(let phase=0;phase<4;phase++){
    const fixed=phase%2===0?1:0;
    let anchor:number|undefined;
    for(let frame=0;frame<32;frame++){
      promenade(3.8*(lap+.7*(phase+frame/32)/4),step,lift);
      assert.ok(Math.abs(lift[fixed])<1e-6);
      assert.ok(Math.abs(step[0])<.073 && step.every(Number.isFinite));
      const world=step[0]+Math.cos(step[1])*step[2+fixed];
      anchor??=world;
      assert.ok(Math.abs(world-anchor)<1e-6);
    }
  }
  for(const end of [3.8,7.6]){
    promenade(end-.0001,step,lift);
    const angle=step[1],position=step[0];
    promenade(end,step,lift);
    assert.ok(Math.cos(angle-step[1])>.99999&&Math.abs(step[0]-position)<1e-6);
  }
});

test('moving contact shadows match the stance and stop when the scene clock stops',async()=>{
  const scene=await loadMoment('cn-shanghai');
  assert.ok(scene);
  const i=scene.people.findIndex(person=>person[4]==='walk');
  assert.ok(i>=0);
  const [x,z,bearing]=scene.people[i];
  const clock=makeUniforms(),tex=new Texture();
  const {solid,halo}=streetMaterials(clock,scene,tex);
  function sample(t:number){
    clock.uTime.value=t;
    (solid.onBeforeRender as ()=>void)();
    return solid.uniforms.stepsXZ.value.toArray() as number[];
  }
  try{
    const standing=sample(3.8*.7-i*.73);
    assert.deepEqual(sample(clock.uTime.value),standing);
    const [ax,az,bx,bz]=standing;
    assert.ok(Math.abs(Math.hypot(ax-bx,az-bz)-.026*heights[i])<1e-6);
    assert.ok(Math.abs((ax+bx)*.5-x-.072*heights[i]*Math.sin(bearing))<1e-6);
    assert.ok(Math.abs((az+bz)*.5-z-.072*heights[i]*Math.cos(bearing))<1e-6);
    assert.notDeepEqual(sample(3.8*1.7-i*.73),standing);
  }finally{
    solid.dispose();halo.dispose();tex.dispose();
  }
});
