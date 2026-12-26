import { PerspectiveCamera, Vector3 } from 'three';
import { causewayX, suBridges } from '../src/components/city3d/west-lake';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildingGeometryBuffers, decodeCity, flatTerrain, geometryFromBuffers, makeTerrain, readDem, type CityFile } from '../src/components/city3d/city-data';
import { getSculptExclude } from '../src/components/city3d/landmarks/excludes';
import { buildCauseway, buildHangzhouSite } from '../src/components/city3d/landmarks/hangzhou-model';
import { hangzhouShots, hangzhouView, westLakeView } from '../src/components/city3d/hangzhou-views';
import { streetSites } from '../src/components/city3d/moments/loader';
import { inLeifengGarden } from '../src/components/city3d/leifeng';
import { analyzeCityScene } from '../src/components/city3d/city-theme';

test('Hangzhou landmarks and buildings fit the original building-only buffer budget', async t => {
  const base = 'public/assets/city3d/';
  const file = decodeCity(JSON.parse(readFileSync(base+'cn-hangzhou.json','utf8')) as CityFile);
  const {src, grid, relief} = file.dem!;
  const data = Uint8Array.from(readFileSync(base+src));
  const terrain = makeTerrain(await readDem(data.buffer,grid),grid,file.radius/10,2.2*(relief??1));
  const exclude = getSculptExclude('cn-hangzhou');
  const { tiers } = analyzeCityScene(file, terrain, exclude);
  let buildings=0, landmarks=0, triangles=0;
  for (const filler of [false,true]) {
    const buffers=buildingGeometryBuffers(file,filler,terrain,exclude,tiers);
    const geometry=geometryFromBuffers(buffers);
    const n=geometry.getAttribute('normal');
    assert.ok(buffers.seed instanceof Uint16Array);
    for (let j=0; j<buffers.seed.length; j+=23) {
      const tier = buffers.meta[3*j];
      assert.equal(buffers.seed[j] >= 32768,tier === 2 || tier === 4);
    }
    assert.ok(n.array instanceof Int8Array && n.normalized);
    for(let i=0;i<n.count;i+=41) assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.007);
    buildings+=Object.values(buffers).reduce((sum,arr)=>sum+arr.byteLength,0);
    geometry.dispose();
  }
  for (const g of [...hangzhouShots.map((_, i) => buildHangzhouSite(i)), buildCauseway()]) {
    assert.ok(g.index && g.index.array instanceof Uint16Array);
    assert.ok(g.boundingSphere && Number.isFinite(g.boundingSphere.radius));
    const pos=g.getAttribute('position');
    assert.equal(pos.count,g.getAttribute('ink').count);
    assert.ok(g.index.array.every(v=>v<pos.count));
    triangles+=g.index.count/3;
    landmarks+=g.index.array.byteLength+Object.values(g.attributes).reduce((sum,a)=>sum+a.array.byteLength,0);
    g.dispose();
  }
  t.diagnostic(JSON.stringify({buildings,landmarks,triangles,combined:buildings+landmarks}));
  assert.ok(buildings+landmarks<50_401_800);
});

test('both pagodas keep their measured spire and footprint at every zoom', () => {
  for (const i of [0,3]) {
    const shot=hangzhouShots[i];
    const g=buildHangzhouSite(i);
    const ink=g.getAttribute('ink'), position=g.getAttribute('position');
    let tip=-Infinity, roofRadius=0;
    for(let j=0;j<position.count;j++){
      const kind=ink.getW(j);
      if(kind>=32)continue; // tree shadow hull
      assert.ok(kind<16,shot.label+' must not mark any part of the mesh for distance scaling');
      tip=Math.max(tip,position.getY(j));
      if(kind===5)roofRadius=Math.max(roofRadius,Math.hypot(position.getX(j),position.getZ(j)));
    }
    // Independent reference dimensions from the original panorama, in scene units.
    assert.ok(Math.abs(tip-(i===0?54.045:13.117))<.01,shot.label);
    assert.ok(Math.abs(roofRadius-(i===0?15.954:2.990))<.01,shot.label);
    assert.ok(shot.spire && Math.abs(tip-shot.spire)<.01,shot.label);
    // A stationary landmark must get strictly smaller as the camera retreats.
    for(const aspect of [390/844,16/9]){
      const camera=new PerspectiveCamera(38,aspect,.22,32000);
      const view=hangzhouView(i,flatTerrain,aspect);
      camera.position.set(...view.position);
      camera.lookAt(...view.target);
      camera.updateMatrixWorld();
      for(const y of [.65,tip])assert.ok(Math.abs(new Vector3(shot.x,y,shot.z).project(camera).y)<.9,shot.label);
      const target=new Vector3(shot.x,shot.aim,shot.z);
      const axis=new Vector3(Math.sin(shot.azimuth),.11,Math.cos(shot.azimuth)).normalize();
      let previous=Infinity;
      for(const d of [35,68,115,155,213,260,305,360]){
        camera.position.copy(target).addScaledVector(axis,d);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        const height=new Vector3(shot.x,tip,shot.z).project(camera).y-
          new Vector3(shot.x,.65,shot.z).project(camera).y;
        assert.ok(height>0&&height<previous,shot.label+' at distance '+d);
        previous=height;
      }
    }
    g.dispose();
  }
});

test('Leifeng steps remain clear of trees, buildings and the tea stall', () => {
  const {x,z}=hangzhouShots[0];
  const g=buildHangzhouSite(0);
  for(let i=0;i<g.trees.length;i+=4) {
    assert.equal(inLeifengGarden(x+g.trees[i],z+g.trees[i+2]),false);
  }
  const exclude=getSculptExclude('cn-hangzhou')!;
  assert.ok(exclude(x+6,z+35,4));
  const [tx,,tz]=streetSites['cn-hangzhou'];
  assert.ok(tz-z>37.3+1.5 && Math.abs(tx-x)<10);
  g.dispose();
});

test('all six landmark targets remain reachable in landscape and portrait', () => {
  assert.equal(hangzhouShots.length,6);
  for (const aspect of [390/844,1,16/9]) for(const [i,shot] of hangzhouShots.entries()) {
    const {target,position}=hangzhouView(i,flatTerrain,aspect);
    assert.equal(target[0],shot.x);
    assert.equal(target[2],shot.z);
    assert.ok(Math.hypot(target[0],target[2])<.985*800);
    assert.ok(position[1]>target[1] && position[1]>1.6);
    assert.ok(Math.hypot(...position.map((x,k)=>x-target[k]))<2200*800/225);
  }
});

test('West Lake opening keeps the pagoda on the right across viewport shapes', () => {
  for (const aspect of [360/800,390/844, .7, 1, 1.25, 16/9, 2.1]) {
    const {position, target} = westLakeView(aspect);
    const camera = new PerspectiveCamera(38,aspect,.22,32000);
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    const {x,z,spire} = hangzhouShots[0];
    for(const y of [0,spire!]) {
      const projected = new Vector3(x,y,z).project(camera);
      assert.ok(projected.x>0 && projected.x<.94 && Math.abs(projected.y)<.94,
        JSON.stringify({aspect,projected}));
    }
  }
});

test('the causeway crosses each of the six mapped bridge openings', () => {
  assert.equal(suBridges.length,6);
  for (const [x,z] of suBridges) assert.ok(Math.abs(causewayX(z)-x)<.001);
});
