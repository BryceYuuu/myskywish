import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {STREET_SIZE, streetLighting} from '../src/components/city3d/landmarks/street-lighting';
import {districts, districtOpening} from '../src/components/city3d/districts';

test('attached mouldings respect the final angle of a masonry wall and leave the original mesh in place',()=>{
  const m=new DistrictModel();
  m.surface([[[0,0,0],[2,0,2]],[[0,2,0],[2,2,2]]],0x987452,5,false);
  const before=m.xyz.slice();
  const added=detailElevations(m,[1,0,-1],0);
  assert.ok(added>0);
  assert.deepEqual(m.xyz.slice(0,before.length),before);
  let projection=0;
  for(let i=before.length;i<m.xyz.length;i+=3){
    const depth=(m.xyz[i]-m.xyz[i+2])/Math.SQRT2;
    assert.ok(depth>=-.002 && depth<.12);
    assert.ok(m.xyz[i+1]>=0 && m.xyz[i+1]<=2);
    projection=Math.max(projection,depth);
  }
  assert.ok(projection>.06);
  assert.ok(m.ids.every(i=>i>=0 && i<m.xyz.length/3));
});

test('animated cabins, water and paving do not generate fixed wall details',()=>{
  const m=new DistrictModel();
  for(const k of [7,8,32,64+16])m.box(0,1,0,2,2,2,0x556677,k);
  assert.equal(detailElevations(m,[1,0,1],0),0);
});

test('street lights and wall contact occupy independent channels using a bounded local map',()=>{
  const m=new DistrictModel();
  m.box(0,.24,0,4,2,2,0xb08056,5);
  const mesh=m.finish();
  const field=streetLighting(mesh,[3,.73,3, -4,8,-4],12);
  const data=field.image.data!;
  assert.equal(data.byteLength,2*192*192);
  const sample=(x:number,z:number,channel:number)=>data[2*((z+6)*16*STREET_SIZE+(x+6)*16)+channel];
  assert.ok(sample(0,1,0)>220);
  assert.equal(sample(0,1,1),0);
  assert.ok(sample(3,3,1)>175);
  assert.equal(sample(-4,-4,1),0);
  field.dispose();mesh.dispose();
});

test('the dolly eases into portrait without changing map targets, road masks or orbit orientation',()=>{
  for(const d of Object.values(districts)){
    if(!d?.dolly)continue;
    const original={...d,dolly:undefined};
    for(const aspect of [.46,.65,1,1.42,1.64]){
      const a=districtOpening(d,aspect),b=districtOpening(original,aspect);
      assert.deepEqual(a.target,b.target);
      if(aspect===.46||aspect>=1.42)for(let i=0;i<3;i++){
        assert.ok(Math.abs(a.position[i]-a.target[i]-(b.position[i]-b.target[i])*d.dolly[aspect===.46?1:0])<1e-6);
      }
    }
  }
});
