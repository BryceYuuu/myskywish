import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {districts,districtView} from '../src/components/city3d/districts';
import {reflectCamera,reflectionSize,reflectionUniforms,riverWalls,updateFerries} from '../src/components/city3d/huangpu-reflection';
import {buildingGeometry,decodeCity,flatTerrain,type CityFile} from '../src/components/city3d/city-data';
import {buildShanghaiSkyline} from '../src/components/city3d/landmarks/shanghai-skyline';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {avenueX,shoreX} from '../src/components/city3d/huangpu';

test('Shanghai towers share one compact mesh with 16-bit indices',()=>{
  const skyline=buildShanghaiSkyline(flatTerrain);
  const index=skyline.getIndex()!;
  const vertices=skyline.getAttribute('position');
  assert.ok(index.array instanceof Uint16Array);
  assert.ok(index.array.every(i=>i<vertices.count));
  assert.ok(vertices.array.every(Number.isFinite));
  const bytes=Object.values(skyline.attributes).reduce((n,a)=>n+a.array.byteLength,index.array.byteLength);
  assert.ok(bytes<384*1024);
  for(const [x,z,minHeight] of [[145.22,-153.56,46],[203.25,-83.29,62],[218.99,-94.57,49],[203.68,-102.25,42]]) {
    let top=0;
    for(let i=0;i<vertices.count;i++) {
      if(Math.hypot(vertices.getX(i)-x,vertices.getZ(i)-z)<7) top=Math.max(top,vertices.getY(i));
    }
    assert.ok(top>=minHeight);
  }
  skyline.dispose();
});

test('World Financial Center aperture is open between the lintel and sill',()=>{
  const mesh=new Mesh(buildShanghaiSkyline(flatTerrain),new MeshBasicMaterial({side:DoubleSide}));
  const normal=new Vector3(Math.sin(-1.18),0,Math.cos(-1.18));
  function hits(y:number) {
    const origin=new Vector3(218.99,y,-94.57).addScaledVector(normal,6);
    return new Raycaster(origin,normal.clone().negate(),0,12).intersectObject(mesh).length>0;
  }
  assert.ok(hits(39));
  assert.ok(!hits(44.5));
  assert.ok(hits(48.5));
  mesh.geometry.dispose();
  mesh.material.dispose();
});

test('Shanghai footprint exclusions clear both walks, the avenue and circular footbridge',()=>{
  const exclude=getSculptExclude('cn-shanghai')!;
  assert.ok(exclude(132,-146,1));
  for(let z=-174;z<=-12;z+=1.5) {
    const west=shoreX(z,false),east=shoreX(z,true);
    assert.ok(avenueX(z)<west-3 && west<east);
    assert.ok(exclude(avenueX(z)+1,z,1));
    assert.ok(exclude(west-2,z,1));
    assert.ok(exclude(east+2,z,1));
    assert.ok(!exclude(east+40,z,1));
  }
});

test('Huangpu reflections align with the waterline at multiple camera angles',()=>{
  const scene=districts['cn-shanghai']!;
  const mirror=new PerspectiveCamera();
  for(const aspect of [390/844,1080/660]){
    for(const shot of [scene.opening,scene.labels['黄浦江'],scene.labels['外滩']]){
      const {position,target}=districtView(shot,aspect);
      const camera=new PerspectiveCamera(38,aspect,.22,32000);
      camera.position.set(...position);
      camera.lookAt(...target);
      reflectCamera(camera,mirror);
      assert.ok(Math.abs(mirror.matrixWorld.determinant()-1)<1e-6);
      for(const [x,y,z] of [[145.22,30.77,-153.56],[203.25,60,-83.29],[42,10,-127]]){
        const reflected=new Vector3(x,y,z).project(mirror);
        const virtual=new Vector3(x,-y,z);
        const water=camera.position.clone().lerp(virtual,position[1]/(position[1]+y));
        assert.ok(Math.abs(water.y)<1e-6);
        water.project(mirror);
        assert.ok(Math.hypot(water.x-reflected.x,water.y-reflected.y)<1e-6);
        const screen=virtual.project(camera);
        assert.ok(Math.abs(screen.x-reflected.x)+Math.abs(screen.y+reflected.y)<1e-6);
      }
    }
    const [w,h]=reflectionSize(aspect,true);
    assert.ok(w*h*8<1024*1024);
  }
});

test('Shanghai reflects waterfront walls without copying the whole city',()=>{
  const file=decodeCity(JSON.parse(readFileSync('public/assets/city3d/cn-shanghai.json','utf8')) as CityFile);
  const city=buildingGeometry(file,false,flatTerrain,getSculptExclude('cn-shanghai'));
  const walls=riverWalls(city);
  const skyline=buildShanghaiSkyline(flatTerrain,city);
  assert.equal(walls.getAttribute('position'),city.getAttribute('position'));
  assert.ok(walls.index!.count>0 && walls.index!.array.byteLength<64*1024);
  assert.ok(walls.index!.array.every(i=>city.getAttribute('aWall').getY(i)>=0));
  const bytes=skyline.getAttribute('position').count*16+skyline.index!.array.byteLength;
  assert.ok(bytes<512*1024);
  assert.ok(skyline.index!.array instanceof Uint16Array);
  assert.ok(skyline.getAttribute('position').array.every(Number.isFinite));
  walls.dispose();skyline.dispose();city.dispose();
});

test('Huangpu wake directions follow ferry movement in world space',()=>{
  const a=reflectionUniforms().uFerries.value,b=reflectionUniforms().uFerries.value;
  for(let i=0;i<125;i++){
    const t=i*2+.04;
    updateFerries(a,t);updateFerries(b,t+.005);
    a.forEach((boat,j)=>{
      const x=b[j].x-boat.x,z=b[j].y-boat.y;
      assert.ok(Math.abs(Math.hypot(boat.z,boat.w)-1)<1e-6);
      assert.ok((x*boat.z+z*boat.w)/Math.hypot(x,z)>.999);
    });
  }
});
