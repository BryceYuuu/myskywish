import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector2 } from 'three';
import { buildingGeometryBuffers, geometryFromBuffers, type CityFile } from '../src/components/city3d/city-data';
import { roofGeometry } from '../src/components/city3d/city-roofs';
import { ROOF_LIMIT, ROOF_STRIDE, RoofSites, roofFocus } from '../src/components/city3d/roof-sites';

const block = (x = 0) => [[-2,-1],[2,-1],[2,1],[-2,1]].map(([a,b])=>new Vector2(x+a,b));

test('fitted roofs stay inside rotated and skewed lots in either winding', () => {
  for (const angle of [0, .38, 1.43, 2.7]) for (const reversed of [false, true]) {
    const ring = block();
    ring[0].x += .23;
    for (const p of ring) p.rotateAround(new Vector2(),angle).addScalar(3);
    if (reversed) ring.reverse();
    const sites = new RoofSites(false);
    sites.add(ring, 3, 17, 0, .32);
    const data = sites.pack();
    assert.equal(data.length, ROOF_STRIDE);
    const [x,,z,,dx,dz,depth,profile] = data;
    assert.equal(Math.floor(profile), 1);
    const u = new Vector2(dx,dz), v = new Vector2(-dz,dx).setLength(depth);
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const corner = new Vector2(x,z).addScaledVector(u,i).addScaledVector(v,j);
      for (const [k,a] of ring.entries()) {
        const side = ring[(k+1)%4].clone().sub(a);
        assert.ok(side.cross(corner.clone().sub(a))*(reversed?-1:1) > 0);
      }
    }
  }
});

test('complex, concave, degenerate and specially modelled lots stay untouched', () => {
  const sites = new RoofSites(false, roofFocus('cn-shanghai'));
  const concave = block();
  concave[2].set(-1,-.7);
  sites.add(concave, 3, 20, 0, .2);
  sites.add(block().slice(0,3), 3, 20, 0, .2);
  sites.add([new Vector2(), ...block()], 3, 20, 0, .2);
  sites.add(block().fill(new Vector2(0,0)), 3, 20, 0, .2);
  sites.add(block(), 12, 120, 4, .2);
  sites.add(block(100).map(p=>p.add(new Vector2(0,-112))), 12, 120, 2, .2);
  assert.equal(sites.pack().length, 0);
});

test('extrusion shares the original elevation, exclusions and fill toggle with the roof pass', () => {
  const p = [0,0,400,0,400,200,0,200,0,0];
  const file: CityFile = {city:'test',radius:1000,attribution:'',water:[],rivers:[],green:[],roads:[],labels:[],
    buildings:[{p,h:20},{p,h:100,f:1}]};
  const ground = {at:(x:number,z:number)=>3+x+z};
  assert.equal(buildingGeometryBuffers(file,false,ground,()=>true).roofs.length,0);
  for (const filler of [false,true]) {
    const buffers = buildingGeometryBuffers(file,filler,ground);
    const mesh = geometryFromBuffers(buffers);
    assert.equal(buffers.roofs.length,ROOF_STRIDE);
    assert.equal(mesh.userData.roofs,buffers.roofs);
    assert.equal(buffers.roofs[1],buffers.pos[7]);
    assert.equal(Math.floor(buffers.roofs[7])===2,filler);
    mesh.dispose();
  }
});

test('both instance buffers share storage and the compact pass draws the highest priorities first', () => {
  let bytes = 0;
  for (const filler of [true,false]) {
    const sites = new RoofSites(filler);
    const limit = filler ? ROOF_LIMIT.filler : ROOF_LIMIT.real;
    for (let i = limit*2+3; i >= 0; i--) sites.add(block(i/100), 3, 21, 0, .6);
    const data = sites.pack();
    bytes += data.byteLength;
    const full = roofGeometry(data), compact = roofGeometry(data,true);
    assert.equal(full.instanceCount,limit);
    assert.equal(compact.instanceCount,640);
    for (const key of ['aSite', 'aSize']) {
      const attribute = compact.getAttribute(key);
      assert.equal(attribute.count,640);
      assert.deepEqual(attribute.array,full.getAttribute(key).array.slice(0,640*4));
    }
    assert.equal(full.getAttribute('aSite').getX(0),0);
    assert.equal(full.getAttribute('aSite').array.buffer,data.buffer);
    assert.equal(full.getAttribute('aSize').array.buffer,data.buffer);
    assert.equal(full.getAttribute('aSize').count,limit);
    assert.ok(full.index!.array.every(n=>n<full.getAttribute('position').count));
    full.dispose();
    compact.dispose();
  }
  assert.equal(bytes, 128*1024);
});

test('larger office clusters expand detailed crowns without enlarging instance buffers', () => {
  function profiles(neighbours:number, filler=false, reverse=false) {
    const sites = new RoofSites(filler);
    const offsets = [10, 75, 160, ...Array.from({length:neighbours}, (_,i)=>-i*.3)];
    for (const x of reverse ? offsets.reverse() : offsets) sites.add(block(x), 9, 80, 2, .6);
    const data = sites.pack();
    assert.equal(data.byteLength, offsets.length*ROOF_STRIDE*4);
    const result: number[] = [];
    for (let i=0;i<offsets.length;i++) {
      if(data[i*4]>0)result.push(Math.floor(data[(i+offsets.length)*4+3]));
    }
    return result;
  }
  assert.deepEqual(profiles(0),[2,2,2]);
  assert.deepEqual(profiles(12),[4,2,2]);
  assert.deepEqual(profiles(220),[4,4,2]);
  assert.deepEqual(profiles(220,false,true),[4,4,2]);
  assert.deepEqual(profiles(220,true),[2,2,2]);
});

test('a waterfront landmark keeps the inland skyline without duplicating overlapping roofs', () => {
  for (const separation of [20, 410]) {
    const {x,z} = roofFocus('sg-singapore');
    const focus = roofFocus('sg-singapore',[x + separation,z]);
    const sites = new RoofSites(false, focus);
    for(const center of [x,x+separation]){
      for(let j=0;j<12;j++) sites.add(block(center+j*.5).map(p=>new Vector2(p.x,p.y+z)),9,80,2,.5);
    }
    const data = sites.pack();
    assert.equal(data.length,24*ROOF_STRIDE);
    for(let i=0;i<24;i++)assert.equal(Math.floor(data[data.length/2+i*4+3]),4);
  }
});

test('a low-rise quarter gets detailed roof profiles even with no eligible office towers',()=>{
  const focus={...roofFocus('gb-edinburgh'),x:0,z:0};
  const sites=new RoofSites(false,focus);
  const filler=new RoofSites(true,focus);
  for(const pool of [sites,filler]){
    pool.add(block(),2,16,0,.23);
    pool.add(block(8),2,16,0,.88);
  }
  const kinds=(arr:Float32Array)=>[Math.floor(arr[11]),Math.floor(arr[15])];
  assert.deepEqual(kinds(sites.pack()),[5,6]);
  assert.deepEqual(kinds(filler.pack()),[1,3]);
  assert.equal(sites.pack().byteLength,2*ROOF_STRIDE*4);
});

test('the Busan Tower opening preserves the Seomyeon office district and the skyline',()=>{
  const focus=roofFocus('kr-busan',[0,0]);
  assert.ok(focus.business && focus.skyline);
  assert.ok(Math.hypot(focus.business[0]-focus.x,focus.business[1]-focus.z)>350);
  const sites=new RoofSites(false,focus);
  for(const [x,z] of [[focus.x,focus.z],focus.business,focus.skyline]){
    for(let j=0;j<12;j++){
      sites.add(block(x+j*.5).map(p=>new Vector2(p.x,p.y+z)),9,80,2,.5);
    }
  }
  const data=sites.pack();
  assert.equal(data.length,36*ROOF_STRIDE);
  for(let i=0;i<36;i++)assert.equal(Math.floor(data[data.length/2+i*4+3]),4);
});

test('overlapping landmark and business areas count nearby offices just once',()=>{
  const focus=roofFocus('us-los-angeles');
  const sites=new RoofSites(false,focus);
  for(let i=0;i<180;i++){
    const ring=block(focus.x+i*.061).map(p=>new Vector2(p.x,p.y+focus.z));
    sites.add(ring,5,i<12?41:18,1,.18);
  }
  const data=sites.pack();
  assert.equal(data.length,180*ROOF_STRIDE);
  let detailed=0;
  for(let i=0;i<180;i++)if(data[data.length/2+i*4+3]>=5)detailed++;
  assert.equal(detailed,96+12);
});
