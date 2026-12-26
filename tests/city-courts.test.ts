import assert from 'node:assert/strict';
import {test} from 'node:test';
import {districts,quarters} from '../src/components/city3d/districts';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {studies} from '../src/components/city3d/landmarks/studies';
import {christmasDisplay,hasThemedDisplay,holidayLights} from '../src/components/city3d/landmarks/christmas';
import {makeUniforms} from '../src/components/city3d/city-shaders';

const cities=['cn-changchun','cn-wenzhou','gb-belfast','fi-helsinki','gb-bristol','gb-liverpool',
  'gb-cambridge','us-honolulu','za-cape-town','jp-sapporo','kr-jeju','tw-hualien'];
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
      assert.ok(min.x>=-w && max.x<=w && min.z>=-d && max.z<=d,id);
      assert.ok(min.y>=-5 && max.y<34,id);
      const {position,sparkle}=lights.geometry.attributes;
      assert.ok(position.count > 100 && position.count < 3000,id);
      let flakes=0;
      for(let i=0;i<position.count;i++){
        if(sparkle.getW(i)<0){flakes++;continue;}
        assert.ok(Math.abs(position.getX(i))<=w+.2 && Math.abs(position.getZ(i))<=d+.2);
      }
      assert.equal(flakes>0,['cn-changchun','fi-helsinki','jp-sapporo'].includes(id));
    }finally{
      mesh.dispose();
      lights.geometry.dispose();
      lights.material.dispose();
    }
  });
}
