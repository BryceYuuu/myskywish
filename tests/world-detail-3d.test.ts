import test from 'node:test';
import assert from 'node:assert/strict';
import {worldDetail} from '../src/components/city3d/landmarks/world-detail';
import {motifs} from '../src/components/city3d/landmarks/world-detail/motifs';
import {plots} from '../src/components/city3d/landmarks/world-detail/plots';
import {detailLabel} from '../src/components/city3d/landmarks/world-detail/labels';
import {flatTerrain} from '../src/components/city3d/city-data';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';

test('district furnishings are local, indexed and bounded for every fitted site',()=>{
  assert.deepEqual(Object.keys(motifs).sort(),Object.keys(plots).sort());
  assert.equal(Object.keys(plots).length,197);
  const descriptions=Object.keys(motifs).map(detailLabel);
  assert.equal(new Set(descriptions).size,197);
  assert.ok(descriptions.every(s=>s.split('、').every(Boolean)));
  for(const id of Object.keys(plots)){
    const m=new DistrictModel();
    m.box(13,1,17,4,2,7,0x779944);
    const before=m.xyz.slice();
    worldDetail(m,id,flatTerrain);
    assert.deepEqual(m.xyz.slice(0,before.length),before,id);
    assert.ok(m.xyz.length>before.length&&m.xyz.length<3000*3,id);
    assert.equal(m.ink.length*3,m.xyz.length*4,id);
    assert.ok(m.ids.every(i=>Number.isInteger(i)&&i>=0&&i<m.xyz.length/3),id);
    assert.ok(m.xyz.every(Number.isFinite)&&m.bulbs.every(Number.isFinite),id);
    if(id==='cn-beijing')assert.ok((m.xyz.length-before.length)/3<600,id);
    const rects=plots[id];
    for(let j=before.length;j<m.xyz.length&&rects.length;j+=3){
      const x=m.xyz[j],z=m.xyz[j+2];
      assert.ok(rects.some(([u,,v,r,q])=>Math.abs(x-u)<r*(q%2?.3:.52)&&Math.abs(z-v)<r*(q%2?.52:.3)),id);
    }
  }
});
