import assert from 'node:assert/strict';
import {test} from 'node:test';
import {districts,quarters} from '../src/components/city3d/districts';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {studies} from '../src/components/city3d/landmarks/studies';
import {christmasDisplay,hasThemedDisplay,holidayLights} from '../src/components/city3d/landmarks/christmas';
import {makeUniforms} from '../src/components/city3d/city-shaders';

const cities=['at-vienna','cz-prague','hu-budapest','de-munich','dk-copenhagen',
  'se-stockholm','gb-edinburgh','it-milan','ca-montreal','ca-vancouver'];
for(const id of cities){
  test(id+' keeps the model and its holiday additions within the site',()=>{
    const district=districts[id]!;
    assert.ok(!quarters[id] && hasThemedDisplay(id));
    const [,,w,d]=district.site;
    const m=new DistrictModel();
    studies[id](m);
    const lights=holidayLights(m,makeUniforms(),christmasDisplay(id,0,'christmas')!);
    const mesh=m.finish();
    try {
      mesh.computeBoundingBox();
      const {min,max}=mesh.boundingBox!;
      // Boats lie just beyond the land cleared on the Nyhavn quay.
      const water=id==='dk-copenhagen'?1.5:0;
      assert.ok(min.x>=-w && max.x<=w && min.z>=-d && max.z<=d+water,id);
      assert.ok(min.y>=-5 && max.y<16,id);
      const {position,sparkle}=lights.geometry.attributes;
      let flakes=0;
      for(let i=0;i<position.count;i++){
        if(sparkle.getW(i)<0){flakes++;continue;}
        assert.ok(Math.abs(position.getX(i))<=w+.2 && Math.abs(position.getZ(i))<=d+water+.2);
      }
      assert.equal(flakes>0,['at-vienna','de-munich','ca-montreal'].includes(id));
    }finally{
      mesh.dispose();
      lights.geometry.dispose();
      lights.material.dispose();
    }
  });
}
