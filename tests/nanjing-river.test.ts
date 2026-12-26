import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Box3, PerspectiveCamera, Triangle, Vector3} from 'three';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {paintedBarge} from '../src/components/city3d/nanjing/boats';
import {buildWendeBridge} from '../src/components/city3d/nanjing/bridge';
import {bridgeView, levelQuays, onQinhuai, qinhuai, riverLights, riverRangeFits, riverView, teahouseView} from '../src/components/city3d/nanjing/river';
import {buildingGeometryBuffers, geometryFromBuffers, terrainFromElevation, type CityFile} from '../src/components/city3d/city-data';
import {EGRET_PERIOD, egretGeometry, egretPose} from '../src/components/city3d/nanjing/egrets';
import {buildTeahouse, teaRoom} from '../src/components/city3d/nanjing/teahouse';
import {buildQinhuai} from '../src/components/city3d/nanjing/waterfront';
import {arrivalView,landmarkView} from '../src/components/city3d/winter-view';
import {cityOpening} from '../src/components/city3d/opening-composition';

const {x, z, north, south, halfWidth, bank} = qinhuai;

test('the river index keeps whole footprints and the skyline without removing city geometry', () => {
  const box = (dx: number, h: number, span=1) => {
    const u=Math.round((x+dx)*100), v=Math.round(z*100), w=span*100;
    return {h,p:[u,v,u+w,v,u+w,v+100,u,v+100]};
  };
  const file: CityFile = {city:'南京',radius:7800,attribution:'',roads:[],water:[],rivers:[],green:[],labels:[],
    buildings:[box(160,12),box(25,12),box(-140,10,19),box(210,140)]};
  const packed=buildingGeometryBuffers(file,false);
  const plain=buildingGeometryBuffers({...file,city:'test'},false);
  const threeIndices=(arr:Uint32Array) => {
    const triples=[];
    for(let i=0;i<arr.length;i+=3) triples.push(arr.slice(i,i+3).join(','));
    return triples.sort();
  };
  assert.equal(plain.rangeEnds,undefined);
  assert.deepEqual(threeIndices(packed.index),threeIndices(plain.index));
  assert.deepEqual(packed.pos, plain.pos);
  const g=geometryFromBuffers(structuredClone(packed));
  const [count, full]=g.userData.rangeEnds;
  assert.equal(full,plain.index.length);
  assert.equal(count,plain.index.length*3/4);
  assert.ok(packed.index.slice(count).every(i=>Math.abs(packed.pos[i*3]-x-160)<1.1));
  g.dispose();
});

test('the near range covers both lenses and is released for distant views', () => {
  for(const aspect of [390/844,16/9]){
    const cam=new PerspectiveCamera(38,aspect,.22,32000);
    const projection=cam.projectionMatrix.elements;
    for(const view of [riverView(aspect),bridgeView(aspect),teahouseView(aspect)]) {
      cam.position.set(...view.position);
      assert.ok(riverRangeFits(cam.position,projection,54));
      assert.ok(!riverRangeFits(cam.position,projection,200));
    }
    assert.ok(!riverRangeFits({x:0,z:100},projection,54));
  }
});

test('Nanjing starts above the boat lanes with distinct river, tea-room and tower shots', () => {
  const boat=paintedBarge();
  try {
    boat.computeBoundingBox();
    for(const aspect of [.41,390/844,3/4,1,16/9,2.2]) for(const winter of [false,true]) {
      const view=arrivalView('cn-nanjing',aspect,winter);
      assert.deepEqual(view,teahouseView(aspect));
      const river=cityOpening('cn-nanjing',aspect,true);
      const tower=landmarkView('cn-nanjing',aspect,winter);
      assert.notDeepEqual(view.position,river.position);
      assert.notDeepEqual(tower.position,river.position);
      assert.notDeepEqual(tower.position,view.position);
      const [px,py,pz]=view.position;
      // Respect CameraGuard, OrbitControls and the near plane on the first frame.
      assert.ok(onQinhuai(px,pz) && Math.abs(pz-z)+.22<bank);
      assert.ok(py>1.6 && py-.22>boat.boundingBox!.max.y+.05);
      assert.ok(new Vector3(...view.position).distanceTo(new Vector3(...view.target))>5);
    }
  } finally { boat.dispose(); }
});

test('every moving tea-room silhouette fits in the phone and desktop opening cameras', () => {
  const model=new DistrictModel();
  buildTeahouse(model);
  for (const aspect of [360/820,390/844,16/9]) {
    const view=arrivalView('cn-nanjing',aspect,false);
    const camera=new PerspectiveCamera(38,aspect,.22,32000);
    camera.zoom=view.zoom;
    camera.updateProjectionMatrix();
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    const roles=new Set<number>();
    for(let i=0;i<model.ink.length/4;i++) {
      const kind=model.ink[4*i+3];
      if(kind<101)continue;
      roles.add(kind);
      const p=new Vector3().fromArray(model.xyz,3*i);
      assert.ok(p.z>teaRoom.z+.0095 && p.z<teaRoom.z+.15);
      p.x+=x;
      p.z+=z;
      p.project(camera);
      assert.ok(Math.abs(p.x)<.98 && Math.abs(p.y)<.56 && Math.abs(p.z)<1);
    }
    assert.equal(roles.size,5);
  }
});

test('the two egrets clear the bridge, pass the camera and disappear before wrapping', () => {
  const geometry=egretGeometry();
  assert.ok(geometry.attributes.position.array.every(Number.isFinite));
  assert.ok(geometry.index!.count/3<1600);
  geometry.dispose();
  for (const bird of [0,1] as const) {
    let prev=egretPose(0,bird), crossings=0;
    for (let i=1;i<=EGRET_PERIOD*60;i++) {
      const pose=egretPose(i/60,bird);
      assert.ok(Math.abs(pose.z)+.5<bank && pose.y-.5>1);
      if(Math.abs(pose.x+6.3)<1.1) assert.ok(pose.y-.5>3.35);
      if(prev.x<1 && pose.x>=1) {
        assert.ok(i/60<5 && pose.size>.8);
        crossings++;
      }
      if(pose.x<prev.x) assert.ok(!prev.size && !pose.size);
      prev=pose;
    }
    assert.equal(crossings,1);
  }
});

test('the ground and the worker share the level riverbed without altering distant hills', () => {
  const grid = 320;
  const dem = {grid, radiusWorld: 780, heights: new Float32Array(grid * grid).fill(4)};
  const ground = terrainFromElevation(dem);
  levelQuays(dem);
  const worker = terrainFromElevation(structuredClone(dem));
  for (const t of [ground, worker]) {
    assert.equal(t.at(x, z), 0);
    assert.equal(t.at(x + halfWidth, z + north), 0);
    assert.equal(t.at(x - halfWidth, z + south), 0);
    assert.ok(t.at(x + 62, z) > 0 && t.at(x + 62, z) < 4);
    assert.equal(t.at(x + 88, z), 4);
    assert.equal(t.at(0, 0), 4);
  }
});

test('the water camera frames the bridge name and both ferry passages', () => {
  for (const aspect of [390 / 844, 16 / 9]) {
    const view = bridgeView(aspect);
    const camera = new PerspectiveCamera(38, aspect, .22, 32000);
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    assert.ok(view.position[1] > 1.6 && Math.abs(view.position[2] - z) < bank);
    for (const [h,dz] of [[1.94,0],[.33,1.05],[.33,-1.35]]) {
      const p = new Vector3(x - 6.3, h, z + dz).project(camera);
      assert.ok(Math.abs(p.x) < .85 && Math.abs(p.y) < .7 && Math.abs(p.z) < 1);
    }
  }
});

test('Qinhuai waterfront fits one indexed district mesh with finite fixtures', () => {
  const m = new DistrictModel();
  buildQinhuai(m);
  const mesh = m.finish();
  try {
    const {position, ink} = mesh.attributes;
    assert.equal(position.count, ink.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(mesh.index && mesh.index.count > 0 && mesh.index.count % 3 === 0);
    assert.ok(mesh.index.array instanceof Uint16Array);
    assert.ok(mesh.index.array.every(i => i < position.count));
    mesh.computeBoundingBox();
    const {min, max} = mesh.boundingBox!;
    // Allow the eaves of the city wall to project a little beyond the stonework.
    assert.ok(min.x >= -halfWidth - .5 && max.x <= halfWidth + .5);
    assert.ok(min.z >= north - .5 && max.z <= south + .5);
    assert.ok(min.y < 0 && max.y > 3 && max.y < 10);
    for (const points of [m.bulbs, m.willows, m.trees, m.blossoms]) {
      assert.ok(points.length > 0 && points.every(Number.isFinite));
      assert.equal(points.length % (points === m.bulbs ? 3 : 4), 0);
    }
  } finally {
    mesh.dispose();
  }
});

test('Nanjing excludes automatic buildings on both quays but keeps the surrounding streets', () => {
  const exclude = getSculptExclude('cn-nanjing')!;
  for (const dx of [-halfWidth + .1, 0, halfWidth - .1]) {
    for (const dz of [north + .1, -bank, 0, bank, south - .1]) {
      assert.ok(exclude(x + dx, z + dz, .3));
    }
  }
  assert.ok(exclude(x, z + north - 1.9, 3.1), 'leave clearance outside the city wall');
  for (const [dx, dz] of [[-halfWidth - 3, 0], [halfWidth + 3, 0], [0, north - 3], [0, south + 3]]) {
    assert.ok(!exclude(x + dx, z + dz, 10));
  }
  assert.ok(!getSculptExclude('cn-beijing')!(x, z, 1));
});

test('portrait and landscape frame the pavilion, a readable lantern and the water', () => {
  const m = new DistrictModel();
  buildQinhuai(m);
  const plaque = new Box3();
  // The gilded characters use material 21. Project the actual lettering, not
  // just the camera target, which is always centred even when the model moves.
  for (let i = 0; i < m.ink.length / 4; i++) {
    if (m.ink[i * 4 + 3] === 21) plaque.expandByPoint(new Vector3().fromArray(m.xyz, i * 3));
  }
  assert.ok(!plaque.isEmpty());
  plaque.translate(new Vector3(x, 0, z));
  for (const aspect of [390 / 844, 16 / 9]) {
    for (const close of [false, true]) {
      const view = riverView(aspect, close);
      const camera = new PerspectiveCamera(38, aspect, .22, 32000);
      camera.position.set(...view.position);
      camera.lookAt(...view.target);
      camera.updateMatrixWorld();
      const fits = (p: Vector3) => {
        const ndc = p.clone().project(camera);
        return Math.abs(ndc.x) < .95 && Math.abs(ndc.y) < .95 && Math.abs(ndc.z) < 1;
      };
      assert.ok(fits(plaque.min) && fits(plaque.max), 'the Qinhuai plaque must remain visible');
      if (!close) {
        assert.ok(fits(new Vector3(x, 0, z)));
        assert.ok(riverLights.some(p => Math.abs(p.z - z) < bank && fits(new Vector3(p.x, p.base, p.z))));
      }
    }
  }
  assert.ok(riverLights.every(p => onQinhuai(p.x, p.z) && p.base > 0));
});

test('the Wende arch clears the swept hull and roof of both barge lanes', () => {
  const bridge = new DistrictModel();
  buildWendeBridge(bridge);
  const mesh = bridge.finish(), boat = paintedBarge();
  try {
    mesh.computeBoundingBox();
    boat.computeBoundingBox();
    const {min, max} = mesh.boundingBox!;
    assert.ok(min.z < -bank && max.z > bank, 'bridge must reach both quays');
    const hull = boat.boundingBox!;
    const triangle = new Triangle(), indices = mesh.index!.array;
    // Sweep the full-size boat along X in both directions. A half-metre
    // reserve covers bobbing and roll even for the larger of the two boats.
    for (const lane of [1.05, -1.35]) {
      const sweep = new Box3(
        new Vector3(min.x, hull.min.y - .05, lane + hull.min.z - .05),
        new Vector3(max.x, hull.max.y + .05, lane + hull.max.z + .05),
      );
      for (let j=0; j<indices.length; j+=3) {
        triangle.setFromAttributeAndIndices(mesh.attributes.position, indices[j], indices[j+1], indices[j+2]);
        assert.ok(!sweep.intersectsTriangle(triangle), 'obstruction at lane z=' + lane);
      }
    }
  } finally {
    mesh.dispose();
    boat.dispose();
  }
});
