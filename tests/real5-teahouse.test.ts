import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {firNeedles} from '../src/components/city3d/landmarks/city-firs';
import {buildTeahouse,teaRoom} from '../src/components/city3d/nanjing/teahouse';

test('the five paper screens cannot take the wind displacement of either fir size',()=>{
  const m=new DistrictModel();
  buildTeahouse(m);
  const ink=new Set<number>();
  let backing=0;
  for(let i=0;i<m.xyz.length/3;i++){
    const k=m.ink[4*i+3];
    ink.add(k);
    if(k===100){
      backing++;
      assert.ok(m.xyz[3*i+2]<teaRoom.z+.01);
    }
  }
  assert.equal(backing,5*8);
  for(const height of [1.6,3.5])assert.ok(!ink.has(firNeedles(height)));
});

test('the hand-held celadon cup, lacquer fan and second cup on the tray stay on their own pivots',()=>{
  const m=new DistrictModel();
  buildTeahouse(m);
  for(const [pigment,kind] of [[0x467a78,102],[0x764026,103],[0xa0c2b5,104]]){
    let vertices=0;
    for(let i=0;i<m.ink.length;i+=4){
      if((m.ink[i]<<16 | m.ink[i+1]<<8 | m.ink[i+2])!==pigment)continue;
      assert.equal(m.ink[i+3],kind);
      vertices++;
    }
    assert.ok(vertices>=16);
  }
});
