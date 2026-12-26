import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PerspectiveCamera, Vector3 } from 'three';
import { CITIES_3D } from '../src/lib/city3d';
import { districtOpening, districts, quarters, streetBounds } from '../src/components/city3d/districts';
import { buildingGeometryBuffers, decodeCity, districtSurface, makeTerrain, readDem, readDistrictSurface, type CityFile } from '../src/components/city3d/city-data';
import { DistrictModel } from '../src/components/city3d/landmarks/district-kit';
import { getSculptExclude } from '../src/components/city3d/landmarks/excludes';
import { studies } from '../src/components/city3d/landmarks/studies';

test('every featured city has its own model and is reachable in the 3D catalogue', () => {
  const ids = [...Object.keys(districts), 'cn-hangzhou'];
  assert.equal(ids.length, CITIES_3D.length);
  assert.equal(CITIES_3D.filter(c => ids.includes(c.id)).length, ids.length);
  assert.deepEqual(Object.keys(studies).sort(), ids.filter(id => (districts[id]?.code ?? 0) >= 5 && id !== 'cn-huaian' && !quarters[id]).sort());
  const shapes = new Set<string>();
  for (const [id, build] of Object.entries(studies)) {
    const m = new DistrictModel();
    build(m);
    const mesh = m.finish();
    const position = mesh.getAttribute('position'), ink = mesh.getAttribute('ink'), index = mesh.index!;
    assert.ok(position.count > 0 && position.count === ink.count, id);
    assert.ok(position.array.every(Number.isFinite) && [...m.trees, ...m.bulbs].every(Number.isFinite), id);
    assert.ok(index.array instanceof Uint16Array && index.count % 3 === 0, id);
    assert.ok(m.ids.every(i => Number.isInteger(i) && i >= 0 && i < position.count), id);
    assert.ok(position.array.byteLength + ink.array.byteLength + index.array.byteLength < 1024 * 1024, id);
    shapes.add(createHash('sha256').update(position.array).digest('hex'));
    mesh.dispose();
  }
  assert.equal(shapes.size, Object.keys(studies).length);
});

for (const [id, build] of Object.entries(studies)) {
  test(id + ' clears the site and frames the landmark on its actual terrain', async () => {
    const dir = 'public/assets/city3d/';
    const file: CityFile = JSON.parse(readFileSync(dir + id + '.json','utf8'));
    const dem = file.dem!;
    const terrain = makeTerrain(await readDem(Uint8Array.from(readFileSync(dir + dem.src)).buffer, dem.grid),
      dem.grid, file.radius / 10, 2.2 * (dem.relief ?? 1), !!dem.sea);
    const district = districts[id]!, [x, z, w, , yaw] = district.site;
    const exclude = getSculptExclude(id)!;
    assert.ok(exclude(x, z, 0) && exclude(x + (w - .1) * Math.cos(yaw), z - (w - .1) * Math.sin(yaw), 0));
    for (const label of Object.keys(district.labels)) assert.ok(file.labels.some(l => l.name === label), label);
    const m = new DistrictModel();
    build(m);
    const mesh = m.finish();
    mesh.computeBoundingBox();
    const center = mesh.boundingBox!.getCenter(new Vector3()).applyAxisAngle(new Vector3(0,1,0),yaw)
      .add(new Vector3(x,terrain.at(x,z),z));
    for (const aspect of [390 / 844, 1, 1080 / 660]) {
      const view = districtOpening(district, aspect);
      const camera = new PerspectiveCamera(38,aspect,.22,32000);
      camera.position.set(...view.position);
      camera.lookAt(...view.target);
      camera.updateMatrixWorld();
      const point = center.clone().project(camera);
      assert.ok(Math.abs(point.x) < .7 && Math.abs(point.y) < .7 && Math.abs(point.z) < 1, point.toArray().join(','));
    }
    mesh.dispose();
  });
}

test('boat grid reads the north-west sample from the bottom-up water channel', () => {
  const data = new Uint8Array(1024 * 1024 * 4);
  data[(1021 * 1024 + 2) * 4] = 255;
  const surface = districtSurface(data, true);
  assert.equal(surface.waterGridSize, 256);
  assert.equal(surface.waterMask[0], 255);
  assert.equal(surface.waterMask[255 * 256], 0);
  surface.water.dispose();
});

test('bridge decks span water, meet land at both ends and have no baked road beneath them', async () => {
  for (const [id, dx, dz] of [
    ['cn-haikou', 0, 36],
    ['cn-lanzhou', 0, 13.8],
    ['cn-wuxi', 3.41, 0],
  ] as const) {
    const scene = districts[id]!;
    const [x,z,,,yaw] = scene.site;
    const bytes = Uint8Array.from(readFileSync('public/assets/city3d/surfaces/'+id+'.bin'));
    const data = await readDistrictSurface(bytes.buffer);
    const file: CityFile = JSON.parse(readFileSync('public/assets/city3d/'+id+'.json','utf8'));
    const scale = 1024 / (file.radius / 5);
    function water(t: number) {
      const px = x + t*(dx*Math.cos(yaw)+dz*Math.sin(yaw));
      const pz = z + t*(dz*Math.cos(yaw)-dx*Math.sin(yaw));
      return data[((1023 - Math.floor(512+pz*scale))*1024+Math.floor(512+px*scale))*4];
    }
    assert.ok(water(0) > 200 && water(-1) < 50 && water(1) < 50, id);
    const [cx,cz,r] = streetBounds(scene);
    const column = Math.floor(512+512*(x-cx)/r);
    const row = 1023-Math.floor(512+512*(z-cz)/r);
    assert.equal(data[(row*1024+column)*4+3],128,id);
  }
});

test('the Tianjin Eye spans water and the two approaches land on mapped streets', async () => {
  const id = 'cn-tianjin', district = districts[id]!;
  const [x,z,,,angle] = district.site, [cx,cz,radius] = streetBounds(district);
  const base = 'public/assets/city3d/';
  const file: CityFile = JSON.parse(readFileSync(base+id+'.json','utf8'));
  const bytes = Uint8Array.from(readFileSync(base+'surfaces/'+id+'.bin'));
  const atlas = await readDistrictSurface(bytes.buffer);
  const sample = (u:number,v:number,channel:number) =>
    atlas[4*(Math.floor((.5-v)*1024)*1024+Math.floor((.5+u)*1024))+channel];
  const water = (x:number,z:number) => sample(x/(file.radius/5),z/(file.radius/5),0);
  assert.ok(water(x,z)>127);
  const model = new DistrictModel();
  studies[id](model);
  for (const sign of [-1,1]) {
    // Use the outermost road surface corners, excluding railings and the underside.
    let reach = 0, sum = 0, count = 0;
    for (let i=0;i<model.xyz.length;i+=3) {
      const y = model.xyz[i+1], along = model.xyz[i+2]*sign;
      if (y<0 || y>.05 || along<reach) continue;
      if (along>reach) { reach=along; count=0; sum=0; }
      sum+=model.xyz[i];
      count++;
    }
    assert.ok(count>=2 && reach>14);
    const point = new Vector3(sum/count,0,sign*reach).applyAxisAngle(new Vector3(0,1,0),angle);
    const wx = x+point.x, wz = z+point.z;
    assert.ok(water(wx,wz)<127);
    assert.ok(sample((wx-cx)/(2*radius),(wz-cz)/(2*radius),3)>150);
  }
});

test('the enclosing wall in Datong leaves the streets inside the old town visible',()=>{
  const file=decodeCity(JSON.parse(readFileSync('public/assets/city3d/cn-datong.json','utf8')));
  const wall=file.buildings.find(b=>b.h===48 && b.p.length>500);
  assert.ok(wall);
  const {wall:uv}=buildingGeometryBuffers({...file,buildings:[wall]},false,{at:()=>0});
  assert.ok(uv.length>0 && !uv.includes(-1));
});

test('street lighting IDs stay unique when a generated district gains a hand-built model',()=>{
  const codes=new Set<number>();
  for(const [id,district] of Object.entries(districts)){
    assert.ok(district && !codes.has(district.code),id);
    codes.add(district.code);
  }
  for(const [id,plan] of Object.entries(quarters)){
    assert.ok(plan && plan.code>=100,id);
    assert.equal(districts[id]?.code,plan.code);
  }
});
