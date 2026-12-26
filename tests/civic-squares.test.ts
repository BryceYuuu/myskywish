import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {UNIT,buildingGeometry,decodeCity,makeTerrain,readDem} from '../src/components/city3d/city-data';
import {districtOpening,districts} from '../src/components/city3d/districts';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';

// Checking that a landmark projects to the centre of the screen doesn't catch
// a neighbouring tower obscuring it when the camera pulls back in portrait.
for(const id of ['mx-mexico-city','vn-hanoi']){
  test(id+' keeps the entrance and upper façade visible on narrow screens',async()=>{
    const root='public/assets/city3d/';
    const file=decodeCity(JSON.parse(readFileSync(root+id+'.json','utf8')));
    const dem=file.dem!,district=districts[id]!;
    const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(root+dem.src)).buffer,dem.grid),
      dem.grid,file.radius/10,2.2*(dem.relief??1),!!dem.sea);
    const [x,z,,,yaw]=district.site;
    const front=id==='vn-hanoi'?3.65:4.4;
    const nearby={...file,buildings:file.buildings.filter(({p})=>Math.hypot(p[0]/UNIT-x,p[1]/UNIT-z)<65)};
    const material=new MeshBasicMaterial({side:DoubleSide});
    const meshes=[false,true].map(filler=>new Mesh(buildingGeometry(nearby,filler,terrain,getSculptExclude(id)),material));
    try {
      for(const aspect of [390/844,1080/660,...Array.from({length:51},(_,j)=>.4+j*.02)]){
        const origin=new Vector3(...districtOpening(district,aspect).position);
        for(const height of [1.3,2.8]){
          const direction=new Vector3(x+front*Math.sin(yaw),terrain.at(x,z)+height,z+front*Math.cos(yaw)).sub(origin);
          const far=direction.length();
          const ray=new Raycaster(origin,direction.normalize(),0,far);
          assert.equal(ray.intersectObjects(meshes,false).length,0,`${id} blocked at aspect ${aspect}, height ${height}`);
        }
      }
    }finally{
      for(const mesh of meshes)mesh.geometry.dispose();
      material.dispose();
    }
  });
}
