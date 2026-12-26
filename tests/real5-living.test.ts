import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh, Matrix4, MeshBasicMaterial} from 'three';
import {flatTerrain} from '../src/components/city3d/city-data';
import {MovingModel} from '../src/components/city3d/living/body';
import {crossings,passages} from '../src/components/city3d/living/itineraries';
import {livingShapes,livingMetrics} from '../src/components/city3d/living/meshes';
import {choreography} from '../src/components/city3d/living/movement';

const ids=Object.keys(passages);
function inspect(id:string,check:(meshes:InstancedMesh[])=>void){
  const material=new MeshBasicMaterial();
  const meshes=livingShapes(id).map(({shape,instances})=>new InstancedMesh(shape,material,instances));
  try{check(meshes)}
  finally{
    for(const m of meshes){m.geometry.dispose();m.dispose()}
    material.dispose();
  }
}

test('shared pole fans avoid zero-area caps even on small eyes',()=>{
  for(const [sides,steps] of [[4,2],[6,3],[7,4]]){
    const model=new MovingModel();
    model.orb(0,0,0,.021,.027,0xffdd99,0,sides,steps);
    const g=model.finish();
    try{
      assert.equal(g.getAttribute('position').count,sides*(steps-1)+2);
      assert.equal(g.index!.count/3,2*sides*(steps-1));
    }finally{g.dispose()}
  }
});

test('all species steer along the flight tangent with independent, unit-length wing joints',()=>{
  const pose=new Matrix4();
  for(const id of ids){
    const stats=livingMetrics(id);
    assert.ok(stats.meshBytes<=32768&&stats.triangles<6500&&stats.drawCalls<=3,id);
    inspect(id,meshes=>{
      const [birds]=meshes;
      const joints=birds.geometry.getAttribute('joints'),ink=birds.geometry.getAttribute('ink');
      assert.ok(ink.array.some((n,i)=>i%4===3&&n===12),id);
      const play=choreography(id,390/844,flatTerrain,meshes);
      for(const t of [0,2.8,6.7,11.3,18.5]){
        play(t); birds.getMatrixAt(0,pose);
        const {0:fx,2:fz,12:x,14:z}=pose.elements;
        assert.ok(Math.abs(Math.hypot(joints.getX(0),joints.getY(0))-1)<1e-6,id);
        assert.ok(Math.abs(Math.hypot(joints.getZ(0),joints.getW(0))-1)<1e-6,id);
        play(t+.016); birds.getMatrixAt(0,pose);
        const dx=pose.elements[12]-x,dz=pose.elements[14]-z;
        assert.ok((dx*fx+dz*fz)>.98*Math.hypot(fx,fz)*Math.hypot(dx,dz),id);
      }
    });
  }
});

test('each boat shares a draw with its wake and samples the actual height under its hull',()=>{
  for(const id of ids.filter(id=>passages[id].cruise||crossings[id])){
    inspect(id,meshes=>{
      const hull=meshes[passages[id].cruise?1:2];
      const ink=hull.geometry.getAttribute('ink'),joints=hull.geometry.getAttribute('joints');
      assert.ok(ink.array.some((n,i)=>i%4===3&&n===5),id);
      const at=(x:number,z:number)=>2.5+.01*x+.03*z;
      const play=choreography(id,16/9,{at},meshes);
      for(const t of [0,8.6,19.8]){
        play(t);
        const p=hull.instanceMatrix.array;
        assert.ok(Math.abs(at(p[12],p[14])-joints.getX(0))<.0001,id);
        assert.ok(joints.getY(0)>0&&joints.getY(0)<=1&&joints.getZ(0)>0,id);
      }
    });
  }
});
