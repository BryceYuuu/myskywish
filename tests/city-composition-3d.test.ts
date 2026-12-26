import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { CITIES_3D } from '../src/lib/city3d';
import { cityOpening, compositions } from '../src/components/city3d/opening-composition';
import { districts,districtOpening } from '../src/components/city3d/districts';
import { westLakeView } from '../src/components/city3d/hangzhou-views';
import { riverView } from '../src/components/city3d/nanjing/river';
import { buildingGeometryBuffers,geometryFromBuffers,type CityFile } from '../src/components/city3d/city-data';

test('both footprint windings give solid outward-facing facades with consistent lighting normals',()=>{
  for(const p of [[0,0,200,0,200,100,0,100],[0,0,0,100,200,100,200,0]]){
    for(const f of [undefined,1] as const){
      const file:CityFile={city:'test',radius:10000,attribution:'',roads:[],rivers:[],water:[],labels:[],green:[],
        buildings:[{p,h:12,f}]};
      const {pos,nor,index}=buildingGeometryBuffers(file,!!f);
      assert.equal(index.length,30);
      for(let i=0;i<index.length;i+=3){
        const a=new Vector3().fromArray(pos,3*index[i]);
        const b=new Vector3().fromArray(pos,3*index[i+1]);
        const c=new Vector3().fromArray(pos,3*index[i+2]);
        const normal=b.sub(a).cross(c.sub(a)).normalize();
        const packed=new Vector3().fromArray(nor,3*index[i]).normalize();
        assert.ok(normal.dot(packed)>.99);
        assert.ok(normal.dot(a.sub(new Vector3(1,.4,.5)))>0);
      }
    }
  }
});

test('the 234 horizontal and portrait lenses preserve their landmark sightlines',()=>{
  assert.deepEqual(Object.keys(compositions).sort(),CITIES_3D.map(c=>c.id).sort());
  for(const {id} of CITIES_3D) for(const aspect of [.4,390/844,.75,1,1.35,1.6,2.1]){
    for(const river of id==='cn-nanjing'?[true,false]:[false]){
      const old=river?riverView(aspect):id==='cn-hangzhou'?westLakeView(aspect):districtOpening(districts[id]!,aspect);
      const next=cityOpening(id,aspect,river);
      assert.deepEqual(next.position,old.position,id);
      assert.ok(next.zoom>.8&&next.zoom<3&&next.position[1]>next.target[1],id);
      const lens=new PerspectiveCamera(38,aspect,.22,32000);
      lens.position.set(...next.position);lens.zoom=next.zoom;lens.lookAt(...next.target);
      lens.updateMatrixWorld();lens.updateProjectionMatrix();
      const hero=new Vector3(...old.target).project(lens);
      assert.ok(Math.abs(hero.x)<.002&&Math.abs(hero.y)<.11&&Math.abs(hero.z)<1,id);
    }
  }
});
test('compact city buffers preserve world coordinates, materials and rooftop selection',()=>{
  const file:CityFile={city:'test',radius:10000,attribution:'',roads:[],rivers:[],water:[],labels:[],green:[],
    buildings:[2,12.8,48,105,512.8,900].map((h,i)=>({h,p:[i*50,0,i*50+32,0,i*50+32,32,i*50,32]}))};
  const buffers=buildingGeometryBuffers(file,false);
  const g=geometryFromBuffers(buffers);
  const meta=g.getAttribute('aMeta'),wall=g.getAttribute('aWall');
  assert.equal(wall.array.buffer,buffers.wall.buffer);
  for(const attr of Object.values(g.attributes))assert.equal(attr.count,buffers.pos.length/3);
  for(const [i,b] of file.buildings.entries()){
    assert.ok(Math.abs(meta.getY(i*20)-Math.max(3,b.h))<.009);
    assert.ok(meta.getZ(i*20)>=0&&meta.getZ(i*20)<1);
    assert.equal(wall.getY(i*20+16),-1);
    assert.ok(Math.abs(wall.getY(i*20+2)-b.h)<.51);
  }
  assert.equal(buffers.wall.byteLength+buffers.meta.byteLength,10*meta.count);
  g.dispose();
});
