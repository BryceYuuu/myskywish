import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {decodeCity,flatTerrain} from '../src/components/city3d/city-data';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {districts,quarters} from '../src/components/city3d/districts';
import {buildQuarter} from '../src/components/city3d/landmarks/quarter';
import {huaian} from '../src/components/city3d/landmarks/huaian';
import {canal} from '../src/components/city3d/landmarks/pingjiang';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {christmasEnabled,christmasDisplay,holidayLights} from '../src/components/city3d/landmarks/christmas';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {bund} from '../src/components/city3d/landmarks/bund';
import {palace} from '../src/components/city3d/landmarks/palace';
import {hongya} from '../src/components/city3d/landmarks/hongya';
import {causewayModel} from '../src/components/city3d/landmarks/hangzhou-model';
import {CHRISTMAS_CITY_TOURS} from '../src/lib/christmas-season';
import {studies} from '../src/components/city3d/landmarks/studies';

test('the December display follows the Beijing calendar and honours preview overrides',()=>{
  const start=Date.parse('2026-12-01T00:00:00+08:00');
  const end=Date.parse('2027-01-01T00:00:00+08:00');
  assert.equal(christmasEnabled(start-1,null),false);
  assert.equal(christmasEnabled(start,null),true);
  assert.equal(christmasEnabled(end-1,null),true);
  assert.equal(christmasEnabled(end,null),false);
  assert.equal(christmasEnabled(end,'christmas'),true);
  assert.equal(christmasEnabled(start,'classic'),false);
  assert.equal(christmasDisplay('xx-unknown',start,'christmas'),undefined);
});

const landmarks:Record<string,(m:DistrictModel)=>void>={
  'cn-huaian':huaian,'cn-suzhou':canal,'cn-shanghai':bund,'cn-beijing':palace,'cn-chongqing':hongya,
};
const shapes=new Set<string>();
for(const {id:city,snowy} of CHRISTMAS_CITY_TOURS){
  test(city+' keeps a single holiday light batch and a compact landmark mesh',t=>{
    const u=makeUniforms(),m=city==='cn-hangzhou'?causewayModel():new DistrictModel();
    const plan=quarters[city];
    if(plan){
      const file=decodeCity(JSON.parse(readFileSync('public/assets/city3d/'+city+'.json','utf8')));
      assert.ok(new Set(plan.parcels).size>=16);
      assert.ok(plan.parcels.every(i=>file.buildings[i]&&!file.buildings[i].f));
      buildQuarter(m,city,file,flatTerrain);
      assert.ok(m.garlands.length>0 && m.ids.length>0);
      const shape=createHash('sha256').update(new Float32Array(m.xyz)).digest('hex');
      assert.ok(!shapes.has(shape),city+' duplicates another street');
      shapes.add(shape);
    }else if(city!=='cn-hangzhou')(landmarks[city]??studies[city])(m);
    const site=districts[city];
    if(site)detailElevations(m,site.opening[1],site.site[4]);
    const display=christmasDisplay(city,0,'christmas')!;
    assert.equal(christmasDisplay(city,0,'classic'),undefined);
    assert.equal(!!display.frosted,snowy);
    assert.equal(!!display.finish,snowy);
    const baseBytes=m.xyz.length/3*16+m.ids.length*2+m.bulbs.length*4;
    const {geometry,material}=holidayLights(m,u,display);
    const {position,sparkle}=geometry.attributes;
    assert.equal(material.uniforms.uTime,u.uTime);
    assert.equal(material.depthWrite,false);
    assert.equal(sparkle.count,position.count);
    assert.ok(position.count>100 && position.count<3000);
    assert.ok(position.array.every(Number.isFinite) && sparkle.array.every(Number.isFinite));
    let snow=0,moving=0;
    for(let i=0;i<sparkle.count;i++){
      if(sparkle.getW(i)<0)snow++;
      if(sparkle.getX(i)<0)moving++;
    }
    assert.equal(snow>0,snowy);
    assert.equal(moving>0,city==='cn-tianjin');
    const mesh=m.finish();
    assert.ok(mesh.index!.array instanceof Uint16Array);
    assert.ok(m.ids.every(i=>i>=0 && i<mesh.attributes.position.count));
    assert.ok(mesh.attributes.position.array.every(Number.isFinite));
    const bytes=mesh.attributes.position.count*16+mesh.index!.array.byteLength+m.bulbs.length*4+
      position.array.byteLength+sparkle.array.byteLength;
    t.diagnostic(JSON.stringify({city,points:position.count,extraBytes:bytes-baseBytes}));
    const limit=landmarks[city]?3*1024*1024:1024*1024;
    assert.ok(bytes<limit && bytes-baseBytes<320*1024);
    assert.equal(material.uniforms.lightRange.value,display.range);
    geometry.dispose(); material.dispose(); mesh.dispose();
  });
}
