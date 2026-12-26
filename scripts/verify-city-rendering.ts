/** Run with node --import tsx scripts/verify-city-rendering.ts [city-id...]. */
import {readFileSync} from 'node:fs';
import {cities} from '../src/lib/city3d-catalog.json';
import {buildingGeometry,decodeCity,readDem,makeTerrain, type CityFile} from '../src/components/city3d/city-data';
import {roofFocus, ROOF_STRIDE, ROOF_LIMIT} from '../src/components/city3d/roof-sites';
import {districts} from '../src/components/city3d/districts';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {analyzeCityScene} from '../src/components/city3d/city-theme';
import {riverWalls} from '../src/components/city3d/huangpu-reflection';
import assert from 'node:assert/strict';

const base='public/assets/city3d/';
async function verify(id:string) {
  const file=decodeCity(JSON.parse(readFileSync(base+id+'.json','utf8')) as CityFile);
  const d=file.dem!;
  const bytes=Uint8Array.from(readFileSync(base+d.src));
  const terrain=makeTerrain(await readDem(bytes.buffer,d.grid),d.grid,file.radius/10,2.2*(d.relief??1),!!d.sea);
  const exclude=getSculptExclude(id);
  const {tiers,skylineCenter}=analyzeCityScene(file,terrain,exclude);
  assert.ok(skylineCenter.every(Number.isFinite),id);
  const district=districts[id];
  const anchor=district?district.site.slice(0,2):skylineCenter;
  let vertices=0,mirrored=0,roofBytes=0;
  for(const filler of [false,true]){
    const mesh=buildingGeometry(file,filler,terrain,exclude,tiers,roofFocus(id,skylineCenter));
    const roofs:Float32Array=mesh.userData.roofs;
    assert.ok(roofs.every(Number.isFinite) && roofs.length%ROOF_STRIDE===0,id);
    assert.ok(roofs.length/ROOF_STRIDE<=(filler?ROOF_LIMIT.filler:ROOF_LIMIT.real),id);
    roofBytes+=roofs.byteLength;
    const size=mesh.getAttribute('position').count;
    assert.ok(mesh.getAttribute('normal').normalized && mesh.getAttribute('aSeed').array instanceof Uint16Array,id);
    assert.ok(Number.isFinite(mesh.boundingSphere?.radius),id);
    for(const index of mesh.index!.array) if(index>=size)throw new Error('Invalid index in '+id);
    if(!filler){
      const subset=riverWalls(mesh,id==='cn-shanghai'?undefined:anchor);
      mirrored=subset.index!.array.byteLength;
      assert.ok(mirrored<=240000 && subset.attributes.position===mesh.attributes.position,id);
      subset.dispose();
    }
    vertices+=size;
    mesh.dispose();
  }
  console.log(JSON.stringify({id,vertices,mirrored,roofBytes,attributeSaving:vertices*11-roofBytes}));
}
async function run(){
  const ids=process.argv.slice(2);
  for(const id of ids.length?ids:cities.map(city=>city.id))await verify(id);
}
void run();
