import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeTerrain,readDem,type CityFile} from '../src/components/city3d/city-data';
import {districts} from '../src/components/city3d/districts';
import {carveArchitecture} from '../src/components/city3d/carving/architecture';
import {palace} from '../src/components/city3d/landmarks/palace';
import {balmoral} from '../src/components/city3d/landmarks/balmoral';
import {princesStreet} from '../src/components/city3d/landmarks/princes-street';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {extendDistrict} from '../src/components/city3d/landmarks/extension';
import {christmasDisplay} from '../src/components/city3d/landmarks/christmas';
import {CITIES_3D} from '../src/lib/city3d';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {cityFir,firStyles} from '../src/components/city3d/landmarks/city-firs';

test('the 58 new Christmas fir designs differ in form, light pattern, ornaments or finial',()=>{
  const rows=Object.entries(firStyles);
  assert.equal(rows.length,58);
  const catalogue=new Set(CITIES_3D.map(c=>c.id));
  for(const [id] of rows)assert.ok(catalogue.has(id),id);
  assert.equal(new Set(rows.map(([,s])=>s.name)).size,rows.length);
  assert.equal(new Set(rows.map(([,s])=>[s.form,s.lights,s.bauble,s.crown].join('/'))).size,rows.length);
});

test('every city fir fits the placement envelope and shares the indexed district and light batches',()=>{
  const x=1.74,z=-3.8,h=4.26,base=.67;
  for(const id of Object.keys(firStyles)){
    const m=new DistrictModel();
    // Existing structures must survive an append, including pre-existing indices.
    m.box(0,0,0,1,1,1,0);
    const firstVertex=m.xyz.length/3,firstIndex=m.ids.length;
    const inTree=(px:number,py:number,pz:number)=>{
      assert.ok(Math.hypot(px-x,pz-z)<=.31*h,id);
      assert.ok(py>=base-1e-8 && py<=base+h+1e-8,id);
    };
    let bulbs=0;
    cityFir(m,([px,py,pz],color,size,moving)=>{
      inTree(px,py,pz);
      assert.ok(Number.isFinite(size)&&size>0&&size<h,id);
      assert.ok(Number.isInteger(color)&&color>0&&color<=0xffffff,id);
      assert.ok(!moving,id);
      bulbs++;
    },id,x,z,h,base);
    assert.ok(bulbs>=70&&bulbs<=165,id);
    assert.equal(m.bulbs.length,0,id);
    const faces=(m.ids.length-firstIndex)/3;
    assert.ok(Number.isInteger(faces)&&faces>=1500&&faces<=2700,id);
    assert.equal(m.ink.length,4*m.xyz.length/3,id);
    assert.ok(m.ids.slice(firstIndex).every(i=>Number.isInteger(i)&&i>=firstVertex&&i<m.xyz.length/3),id);
    let bottom=Infinity,top=-Infinity;
    for(let j=firstVertex*3;j<m.xyz.length;j+=3){
      inTree(m.xyz[j],m.xyz[j+1],m.xyz[j+2]);
      bottom=Math.min(bottom,m.xyz[j+1]);
      top=Math.max(top,m.xyz[j+1]);
    }
    assert.equal(bottom,base,id);
    assert.ok(Math.abs(top-base-h)<1e-8,id);
  }
});

test('palace and clock retain 16-bit indices with their terrain, gardens and Christmas firs together',async()=>{
  const base='public/assets/city3d/';
  for(const id of ['cn-beijing','gb-edinburgh']){
    const file:CityFile=JSON.parse(readFileSync(base+id+'.json','utf8'));
    const dem=file.dem!;
    const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(base+dem.src)).buffer,dem.grid),
      dem.grid,file.radius/10,2.2*(dem.relief??1),!!dem.sea);
    const m=new DistrictModel(),site=districts[id]!;
    if(id==='cn-beijing')palace(m);
    else { balmoral(m); princesStreet(m); }
    detailElevations(m,site.opening[1],site.site[4]);
    carveArchitecture(m,id);
    extendDistrict(m,id,terrain);
    christmasDisplay(id,0,'christmas')!.decorate(m,()=>{});
    const mesh=m.finish();
    try{
      assert.equal(m.firs.length,1,id);
      assert.ok(mesh.index!.array instanceof Uint16Array,id);
      assert.ok(m.ids.every(i=>i>=0 && i<mesh.attributes.position.count),id);
    }finally{ mesh.dispose(); }
  }
});
