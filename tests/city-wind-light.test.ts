import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh,MeshBasicMaterial,Vector2,Vector3} from 'three';
import {flatTerrain} from '../src/components/city3d/city-data';
import {airCurrent} from '../src/components/city3d/living/breeze';
import {passages} from '../src/components/city3d/living/itineraries';
import {burnerPower,paperEnvelope} from '../src/components/city3d/living/lantern-light';
import {livingShapes} from '../src/components/city3d/living/meshes';
import {choreography} from '../src/components/city3d/living/movement';

test('panel folds preserve the bamboo opening and shading across the paper seam',()=>{
  const profile=[new Vector2(.33,-.62),new Vector2(.53,.2),new Vector2(.22,.92),new Vector2(0,.96)];
  const mesh=paperEnvelope(profile);
  try{
    const pos=mesh.getAttribute('position'),n=mesh.getAttribute('normal');
    assert.equal(pos.count,33*profile.length);
    const read=(idx:number)=>new Vector3().fromBufferAttribute(pos,idx);
    const normal=(idx:number)=>new Vector3().fromBufferAttribute(n,idx);
    for(let i=0;i<profile.length;i++){
      assert.ok(read(i).distanceTo(read(32*profile.length+i))<1e-6);
      assert.ok(normal(i).distanceTo(normal(32*profile.length+i))<1e-6);
    }
    const radius=(idx:number)=>Math.hypot(pos.getX(idx),pos.getZ(idx));
    for(let i=0;i<pos.count;i++){
      assert.ok(Math.abs(normal(i).length()-1)<1e-6);
      if(i%profile.length===0)assert.ok(Math.abs(radius(i)-.33)<1e-6);
    }
    assert.ok(radius(1)<.53&&radius(2*profile.length+1)>.53);
  }finally{mesh.dispose()}
});

test('the gust and flame are continuous and bounded at 30 fps for every city phase',()=>{
  for(const {phase} of Object.values(passages)){
    const seed=2*Math.PI*phase;
    let lo=1,hi=1,last=burnerPower(0,seed),air=airCurrent(0,seed);
    for(let i=1;i<=480;i++){
      const t=i/30,light=burnerPower(t,seed),wind=airCurrent(t,seed);
      assert.ok(Math.abs(wind)<=1 && Math.abs(wind-air)<.024);
      assert.ok(light>=.789 && light<=1.211 && Math.abs(light-last)<.03);
      lo=Math.min(lo,light);hi=Math.max(hi,light);last=light;air=wind;
    }
    assert.ok(hi-lo>.28);
  }
});

test('a paused frame reproduces the same wind, joint positions and prop transforms after a seek',()=>{
  const material=new MeshBasicMaterial();
  try{
    for(const [id,plan] of Object.entries(passages)){
      const meshes=livingShapes(id).map(({shape,instances})=>new InstancedMesh(shape,material,instances));
      try{
        const play=choreography(id,390/844,flatTerrain,meshes);
        const pose=()=>meshes.map(m=>[m.instanceMatrix.array.slice(),m.geometry.getAttribute('joints').array.slice()]);
        const wind=play(7.5),start=pose();
        assert.equal(wind,airCurrent(7.5,plan.phase*(2*Math.PI)),id);
        play(13);
        assert.equal(play(7.5),wind,id);
        assert.deepEqual(pose(),start,id);
      }finally{for(const mesh of meshes){mesh.geometry.dispose();mesh.dispose()}}
    }
  }finally{material.dispose()}
});
