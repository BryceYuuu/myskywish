import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three';
import {CITIES_3D} from '../src/lib/city3d';
import {flatTerrain} from '../src/components/city3d/city-data';
import {cityOpening} from '../src/components/city3d/opening-composition';
import {passages} from '../src/components/city3d/living/itineraries';
import {world,waterways} from '../src/components/city3d/living/world';
import {livingMetrics,livingShapes} from '../src/components/city3d/living/meshes';
import {choreography} from '../src/components/city3d/living/movement';

function construct(id:string){
  const material=new MeshBasicMaterial();
  const meshes=livingShapes(id).map(({shape,instances})=>new InstancedMesh(shape,material,instances));
  return {
    meshes,
    dispose(){
      for(const m of meshes){m.geometry.dispose();m.dispose()}
      material.dispose();
    }
  };
}

test('every catalogue city has its own motion study with a bounded number of instance batches',()=>{
  assert.deepEqual(Object.keys(passages).sort(),CITIES_3D.map(c=>c.id).sort());
  assert.equal(Object.keys(world).length,198);
  assert.equal(new Set(Object.values(world).map(p=>p.label)).size,198);
  assert.ok(new Set(Object.values(world).map(p=>p.float)).size>=20);
  assert.ok(new Set(Object.values(waterways).map(p=>p.hull)).size>=10);
  for(const id of Object.keys(world)){
    const stats=livingMetrics(id);
    assert.ok(stats.drawCalls>=2&&stats.drawCalls<=3,id);
    assert.ok(stats.meshBytes>0&&stats.meshBytes<=32*1024,id);
    assert.ok(stats.triangles>0&&stats.triangles<6500,id);
  }
  assert.equal(livingMetrics('CN').instances,0);
});

test('world-space flock and companion cross both opening frusta and preserve scale across pans',()=>{
  const pose=new Matrix4(),point=new Vector3();
  for(const id of Object.keys(world)){
    const {meshes,dispose}=construct(id);
    try{
      for(const m of meshes){
        const g=m.geometry;
        assert.ok(g.getAttribute('position').array.every(Number.isFinite),id);
        assert.ok(g.index!.array.every(n=>n<g.getAttribute('position').count),id);
      }
      for(const aspect of [390/844,16/9]){
        const {position,target,zoom}=cityOpening(id,aspect,true);
        const camera=new PerspectiveCamera(38,aspect,.22,9000);
        camera.position.set(...position);camera.lookAt(...target);
        camera.zoom=zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld();
        const play=choreography(id,aspect,flatTerrain,meshes);
        play(0);
        const initial=meshes.map(m=>m.instanceMatrix.array.slice());
        const entered=[false,false];
        for(let frame=0;frame<=12;frame++){
          play(frame*.25);
          for(const [slot,m] of meshes.entries()){
            assert.ok(m.instanceMatrix.array.every(Number.isFinite),id);
            assert.ok(m.geometry.getAttribute('joints').array.every(Number.isFinite),id);
            if(slot>1)continue;
            for(let j=0;j<m.count;j++){
              m.getMatrixAt(j,pose);
              point.setFromMatrixPosition(pose).project(camera);
              if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1)entered[slot]=true;
            }
          }
        }
        assert.deepEqual(entered,[true,true],id+' '+aspect);
        for(const [i,m] of meshes.entries())assert.notDeepEqual(m.instanceMatrix.array,initial[i],id);
        camera.position.multiplyScalar(2);camera.zoom=.53;camera.updateMatrixWorld();
        play(0);
        for(const [i,m] of meshes.entries())assert.deepEqual(m.instanceMatrix.array,initial[i],id);
      }
    }finally{dispose()}
  }
});

test('the entire hull clears the local water mask and road channels around each new return path',()=>{
  const pose=new Matrix4(),point=new Vector3();
  for(const [id,{path:[ax,az,bx,bz],size}] of Object.entries(waterways)){
    const bytes=gunzipSync(readFileSync('public/assets/city3d/surfaces/'+id+'.bin'));
    const {radius}=CITIES_3D.find(c=>c.id===id)!;
    const scale=5120/radius;
    const {meshes,dispose}=construct(id);
    try{
      const play=choreography(id,16/9,flatTerrain,meshes);
      const speed=Math.min(.264,(.36+size*.93)/(.5*Math.hypot(bx-ax,bz-az)));
      for(let j=0;j<192;j++){
        play(j*2*Math.PI/(192*speed));
        meshes[2].getMatrixAt(0,pose);
        for(const longitudinal of [-1.16,0,1.16])for(const lateral of [-.35,0,.35]){
          point.set(longitudinal,0,lateral).applyMatrix4(pose);
          const x=Math.floor(512+point.x*scale),y=1023-Math.floor(512+point.z*scale);
          const k=(y*1024+x)*4;
          assert.ok(bytes[k]>=128&&bytes[k+2]<=64,id+' '+x+' '+y);
        }
      }
    }finally{dispose()}
  }
});
