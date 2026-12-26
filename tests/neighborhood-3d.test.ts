import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {InstancedMesh,MeshBasicMaterial} from 'three';
import {flatTerrain} from '../src/components/city3d/city-data';
import {laneSite} from '../src/components/city3d/neighborhood/site';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {extendDistrict} from '../src/components/city3d/landmarks/extension';
import {waterTraffic} from '../src/components/city3d/landmarks/waterside';
import {passages} from '../src/components/city3d/living/itineraries';
import {livingShapes,livingMetrics} from '../src/components/city3d/living/meshes';
import {choreography} from '../src/components/city3d/living/movement';
import {plans} from '../src/components/city3d/neighborhood/plans';
import {laneModels} from '../src/components/city3d/neighborhood/blocks';
import {coastalIds,restoreHarbour} from '../scripts/harbour-water';
import {districts} from '../src/components/city3d/districts';
import glyphs from '../src/components/city3d/landmarks/waterside/glyphs.json';
import {cityPosterVersion} from '../src/lib/city3d';
import {laneHouseCount} from '../src/lib/city3d-assets';

const batch=`cn-yangzhou cn-dali se-stockholm cn-nanning cn-shaoxing cn-chengde cn-zhenjiang cn-quanzhou cn-turpan cn-zunyi cn-jingdezhen cn-wuxi
cn-datong cn-shijiazhuang cn-hefei cn-luzhou tw-taitung cn-jilin gh-accra in-mumbai ae-abu-dhabi uz-samarkand us-anchorage
cn-jiayuguan cn-taiyuan in-new-delhi kh-siem-reap jp-kyoto jp-naha kr-seoul gr-athens au-sydney qa-doha cn-kaifeng tw-taichung gb-edinburgh`.split(/\s+/);
const base='public/assets/city3d/';

test('Yangzhou uses Dongguan Street in the scene, plaque, motion and renewed covers',()=>{
  assert.equal(districts['cn-yangzhou']?.title,'东关街');
  assert.ok(passages['cn-yangzhou'].label.startsWith('东关街'));
  for(const letter of '东关街')assert.ok(Object.hasOwn(glyphs,letter));
  assert.ok(!Object.hasOwn(glyphs,'门'));
  assert.ok(cityPosterVersion('cn-yangzhou')>=13);
});

test('all 36 districts extend their actual model and have animated subjects on both aspect ratios',()=>{
  for(const id of batch){
    const m=new DistrictModel();
    const park=extendDistrict(m,id,flatTerrain);
    const g=m.finish();
    assert.ok(g.index!.count>1500,id);
    assert.ok(g.attributes.position.array.every(Number.isFinite),id);
    assert.ok(g.index!.array.every(i=>i<g.attributes.position.count),id);
    assert.ok(!park||park.every(Number.isFinite),id);
    g.dispose();
    assert.ok(passages[id],id);
    const live=livingMetrics(id);
    assert.ok(live.drawCalls>=2&&live.drawCalls<=3&&live.meshBytes<32768,id);
    const material=new MeshBasicMaterial();
    const meshes=livingShapes(id).map(({shape,instances})=>new InstancedMesh(shape,material,instances));
    for(const aspect of [390/844,16/9]){
      const play=choreography(id,aspect,flatTerrain,meshes);
      play(0);
      const start=meshes.map(mesh=>mesh.instanceMatrix.array.slice());
      play(3);
      for(const [i,mesh] of meshes.entries()){
        assert.ok(mesh.instanceMatrix.array.every(Number.isFinite),id);
        assert.notDeepEqual(mesh.instanceMatrix.array,start[i],id);
      }
    }
    for(const mesh of meshes){mesh.dispose();mesh.geometry.dispose()}
    material.dispose();
  }
});

test('compiled lots remain compact, keep their district clear and avoid the water atlas',()=>{
  for(const id of Object.keys(plans)){
    const a=readFileSync(base+'lanes/'+id+'.bin');
    assert.ok(a.length>0&&a.length<=21*1024&&a.length%8===0,id);
    const {geometry,trees}=laneModels(id,flatTerrain,a);
    const [cx,cz,w,d,yaw]=laneSite(id);
    const wet=id==='cn-hangzhou'?undefined:gunzipSync(readFileSync(base+'surfaces/'+id+'.bin'));
    const {radius}=JSON.parse(readFileSync(base+id+'.json','utf8'));
    const pos=geometry.getAttribute('origin');
    assert.equal(geometry.instanceCount+trees.length/4,a.length/8,id);
    assert.equal(laneHouseCount(a),geometry.instanceCount,id);
    // Venice has continuous mapped blocks up to the canal edge.
    assert.ok((geometry.instanceCount>0||id==='it-venice')&&trees.length>0,id);
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k),z=pos.getZ(k);
      const u=(x-cx)*Math.cos(yaw)-(z-cz)*Math.sin(yaw);
      const v=(x-cx)*Math.sin(yaw)+(z-cz)*Math.cos(yaw);
      assert.ok(Math.abs(u)>w||Math.abs(v)>d,id);
      const tx=Math.floor(512+5120*x/radius),tz=Math.floor(512+5120*z/radius);
      if(wet)assert.ok(wet[4*(tx+(1023-tz)*1024)]<128,id);
    }
    geometry.dispose();
  }
});

test('harbour repairs survive rebaking and the three canal routes move without invalid positions',()=>{
  for(const id of coastalIds){
    const bytes=gunzipSync(readFileSync(base+'surfaces/'+id+'.bin'));
    const check=Uint8Array.from(bytes);
    restoreHarbour(id,check,800);
    assert.ok(bytes.equals(check),id);
  }
  for(const id of ['cn-yangzhou','cn-wuxi','cn-shaoxing']){
    const river=waterTraffic(id)!;
    assert.ok(river.count>=2);
    for(let i=0;i<river.count;i++){
      const a=river.route(0,i);
      assert.notDeepEqual(a,river.route(2,i),id);
      for(let t=0;t<=140;t+=.5)assert.ok(river.route(t,i).every(Number.isFinite),id);
    }
  }
});

test('each populated lane uses a closed raised ridge or rooftop plant room without extra per-lot data',()=>{
  const styles=new Set<string>();
  for(const [id,plan] of Object.entries(plans)){
    const data=readFileSync(base+'lanes/'+id+'.bin');
    const {geometry:g}=laneModels(id,flatTerrain,data);
    try{
      if(!g.instanceCount)continue;
      styles.add(plan!.style);
      const flat=plan!.style==='earth'||plan!.style==='metro';
      const {position,part,origin,sizeData}=g.attributes;
      assert.equal(origin.count,g.instanceCount,id);
      assert.equal(sizeData.count,g.instanceCount,id);
      assert.equal(origin.array.byteLength+sizeData.array.byteLength,g.instanceCount*32,id);
      assert.ok(sizeData.array.every(n=>Number.isFinite(n)&&n>0),id);
      for(let i=0;i<sizeData.count;i++)assert.ok(sizeData.getW(i)>.032,id);
      assert.equal(position.count,part.count,id);
      const index=g.index!;
      assert.ok(index.count<=36*3&&index.array.every(i=>i<position.count),id);
      const faces=new Map<number,number>();
      for(let k=0;k<index.count;k+=3){
        const type=part.getZ(index.getX(k));
        assert.equal(part.getZ(index.getX(k+1)),type,id);
        assert.equal(part.getZ(index.getX(k+2)),type,id);
        faces.set(type,(faces.get(type)??0)+1);
      }
      assert.equal(faces.get(4),2,id);
      assert.equal(faces.get(3),4,id);
      assert.equal(faces.get(3.25),4,id);
      if(flat){
        assert.deepEqual([faces.get(6),faces.get(7),faces.get(8)],[4,4,2],id);
        assert.ok(!faces.has(5),id);
      }else{
        assert.equal(faces.get(5),8,id);
        assert.ok(!faces.has(8),id);
      }
    }finally{g.dispose()}
  }
  assert.equal(styles.size,8);
});
