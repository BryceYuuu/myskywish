import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { buildingGeometryBuffers, geometryFromBuffers, type CityFile } from '../src/components/city3d/city-data';
import { updateBuildingGroups } from '../src/components/city3d/building-cells';
import { roofFocus } from '../src/components/city3d/roof-sites';
import { riverWalls } from '../src/components/city3d/huangpu-reflection';

function grid(): CityFile {
  return {
    city:'grid',radius:8000,attribution:'',roads:[],green:[],labels:[],rivers:[],water:[],
    buildings:Array.from({length:96*96},(_,i)=>{
      // A permuted survey order, roofs crossing cell boundaries, and towers
      // throughout the map. Each footprint has four walls and two roof faces.
      const k=(i*137)%(96*96),x=(k%96-48)*1600,z=(Math.floor(k/96)-48)*1600;
      const width=i%43===0?2200:630;
      return {h:i%17===0?155:14, p:[x,z,x+width,z,x+width,z+590,x,z+590]};
    })
  };
}

test('spatial batches preserve every footprint and the original reflection subset',()=>{
  const file=grid();
  const source=buildingGeometryBuffers(file,false);
  const packed=buildingGeometryBuffers(file,false,undefined,undefined,undefined,roofFocus('grid'));
  assert.ok(packed.cells && packed.cells.byteLength<32*1024);
  // Unanchored cities have different rooftop ornament priorities. The wall
  // and roof geometry, material attributes and footprint indices are shared.
  for(const key of ['pos','nor','wall','seed','meta'] as const)assert.deepEqual(packed[key],source[key],key);
  // Check each original index triplet in its original order within the building.
  const seen=new Uint8Array(file.buildings.length);
  assert.equal(packed.index.length,source.index.length);
  for(let i=0;i<packed.index.length;i+=30){
    const id=packed.index[i]/20;
    assert.equal(seen[id]++,0);
    for(let j=0;j<30;j++)assert.equal(packed.index[i+j],source.index[id*30+j]);
  }
  const a=geometryFromBuffers(source),b=geometryFromBuffers(packed);
  assert.deepEqual(b.boundingSphere!.center,a.boundingSphere!.center);
  assert.ok(b.boundingSphere!.radius>=a.boundingSphere!.radius);
  const ra=riverWalls(a,[0,0]),rb=riverWalls(b,[0,0]);
  assert.ok(ra.index!.count>0);
  assert.deepEqual(rb.index!.array,ra.index!.array);
  ra.dispose();rb.dispose();a.dispose();b.dispose();
});

test('every omitted triangle is outside a camera plane, including after orbit, zoom and shadow passes',()=>{
  const packed=buildingGeometryBuffers(grid(),false,undefined,undefined,undefined,roofFocus('grid'));
  const g=geometryFromBuffers(packed);
  assert.equal(g.groups.length,4);
  const cam=new PerspectiveCamera(38,390/844,.22,32000);
  const planes=new Frustum(),clip=new Matrix4(),p=new Vector3();
  const {index,pos,rangeEnds}=packed;
  for(let step=0;step<12;step++){
    const angle=step*Math.PI/6;
    cam.aspect=step%2===0?390/844:16/9;
    cam.zoom=.8+step*.12;
    cam.position.set(210*Math.sin(angle),40+step*6,210*Math.cos(angle));
    cam.lookAt(step-10,1,21-step);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    planes.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const end=step%3===1?rangeEnds![3]:index.length;
    updateBuildingGroups(g,cam,end);
    const submitted=g.groups.reduce((n,r)=>n+r.count,0);
    assert.ok(submitted>0 && submitted<=end);
    if(step===0)assert.ok(submitted<end*.6);
    let cursor=0;
    function checkOutside(stop:number) {
      for(;cursor<stop;cursor+=3) {
        let mask=63;
        for(let v=0;v<3 && mask;v++){
          p.fromArray(pos,index[cursor+v]*3);
          for(let i=0;i<6;i++)if(planes.planes[i].distanceToPoint(p)>=0)mask &= ~(1<<i);
        }
        if(!mask)assert.fail('visible triangle '+cursor/3+' at step '+step);
      }
    }
    for(const r of g.groups){
      assert.ok(r.start>=cursor && r.start+r.count<=end && r.count%3===0);
      checkOutside(r.start);
      cursor=r.start+r.count;
    }
    checkOutside(end);
    updateBuildingGroups(g,null,index.length);
    assert.equal(g.groups[0].start,0);
    assert.equal(g.groups[0].count,index.length);
    assert.ok(g.groups.slice(1).every(r=>r.count===0));
  }
  g.dispose();
});
