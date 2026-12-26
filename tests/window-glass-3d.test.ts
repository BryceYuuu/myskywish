import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {bays} from '../src/components/city3d/landmarks/civic-squares';
import {masp} from '../src/components/city3d/landmarks/city-arches';
import {empireState} from '../src/components/city3d/landmarks/world-centres';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';

function vertices(model:DistrictModel,kind:number){
  const indices:number[]=[];
  for(let i=0;i<model.ink.length/4;i++)if(model.ink[4*i+3]===kind)indices.push(i);
  return indices;
}

test('a shop window has a single recessed pane and four real returns',()=>{
  const m=new DistrictModel();
  m.sash(.25,.315,1.5,.42,.33);
  const panes=vertices(m,96);
  assert.equal(panes.length,4);
  assert.deepEqual(panes.map(i=>m.ink.slice(4*i,4*i+2)),[[0,0],[0,255],[255,0],[255,255]]);
  assert.equal(new Set(panes.map(i=>m.ink[4*i+2])).size,1);
  assert.equal(m.ids.length/3,10);
  assert.ok(vertices(m,0).some(i=>m.xyz[3*i+2]>1.54));
  assert.ok(panes.every(i=>m.xyz[3*i+2]<1.52));
  assert.equal(detailElevations(m,[0,1,1],0),0);
});

test('curved glazing has continuous coordinates through the arch on either wall axis',()=>{
  for(const side of [-1,1])for(const alongZ of [false,true]){
    const m=new DistrictModel();
    bays(m,1.96,-.85,.35,2.45,1.27,3,side,alongZ);
    const glass=vertices(m,96);
    assert.equal(glass.length,3*18);
    for(let i=0;i<3;i++){
      const arch=glass.slice(i*18,i*18+18);
      const top=arch.filter((_,j)=>j%2);
      const u=top.map(v=>m.ink[v*4]);
      assert.deepEqual([u[0],u[8]],[0,255]);
      // The midpoint falls between the two middle eight-bit codes.
      assert.ok(Math.abs(u[4]-127.5)<=.5);
      assert.equal(m.ink[4*top[4]+1],255);
      assert.ok(m.ink[4*top[0]+1]<255);
      assert.ok(u.every((x,j)=>!j||x>u[j-1]));
      assert.equal(new Set(arch.map(v=>m.ink[v*4+2])).size,1);
    }
  }
});

test('Empire State setbacks have full storeys and follow the physical piers',()=>{
  const m=new DistrictModel();empireState(m);
  const faces=vertices(m,98);
  assert.equal(faces.length,9*4*4);
  for(let i=0;i<faces.length;i+=4){
    const [a,b,c,d]=faces.slice(i,i+4);
    const width=Math.hypot(m.xyz[3*b]-m.xyz[3*a],m.xyz[3*b+2]-m.xyz[3*a+2]);
    const height=m.xyz[3*c+1]-m.xyz[3*a+1];
    assert.equal(m.ink[4*b],Math.ceil(width/.37));
    assert.equal(m.ink[4*d+1],Math.round(height/.39));
    assert.equal(m.ink[4*c+2],m.ink[4*b+2]);
  }
});

test('MASP has two uninterrupted gallery envelopes, clear of the plaza and their steel frames',()=>{
  const m=new DistrictModel();masp(m);
  const panes=vertices(m,97);
  assert.equal(panes.length,16);
  assert.deepEqual([...new Set(panes.map(i=>m.xyz[i*3+1]))],[1.216,2.145,2.293,2.82]);
  assert.ok(panes.every(i=>Math.abs(m.xyz[i*3+2])<1.39));
  assert.equal(m.ids.filter(i=>m.ink[4*i+3]===97).length,48);
  assert.ok(m.ink.every(x=>Number.isInteger(x)&&x>=0&&x<=255));
});
