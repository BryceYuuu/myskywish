import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {PerspectiveCamera,Vector3} from 'three';
import {CITIES_3D} from '../src/lib/city3d';
import {buildingGeometryBuffers,type CityFile} from '../src/components/city3d/city-data';
import {roofFocus} from '../src/components/city3d/roof-sites';
import {extents,footprintBand,visibleBand} from '../src/components/city3d/street-ranges';
import {airborne} from '../src/components/city3d/moments/air';
import {loadMoment,streetSites,streetView,keepStreetClear} from '../src/components/city3d/moments/loader';
import {gestures,pavement,streetModel} from '../src/components/city3d/moments/street';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';

test('each city outside Qinhuai has its own local geometry and a translated street shot',async()=>{
  const ids=CITIES_3D.map(c=>c.id).filter(id=>id!=='cn-nanjing');
  assert.deepEqual(Object.keys(streetSites),ids);
  assert.equal(await loadMoment('cn-nanjing'),undefined);
  const names=new Set(),shapes=new Set();
  for(const id of ids){
    const scene=await loadMoment(id);
    assert.ok(scene,id);
    assert.ok(scene.title.length===4&&scene.title.every(label=>label.trim().length),id);
    assert.ok(!names.has(scene.title[0]),id);names.add(scene.title[0]);
    assert.ok(scene.people.length>=2&&scene.people.length<=5,id);
    assert.ok(scene.people.every(p=>gestures.includes(p[4])),id);
    const props=new DistrictModel();
    scene.build(props);
    // No actor, material, lamp or camera changes can disguise a duplicate.
    const shape=createHash('sha256').update(new Float32Array(props.xyz)).digest('hex');
    assert.ok(!shapes.has(shape),id);shapes.add(shape);
    const m=streetModel(scene),g=m.finish(),flight=airborne(scene.mood);
    let bytes=m.bulbs.length*4,triangles=0;
    for(const geom of [g,flight]){
      const index=geom.index!,count=geom.attributes.position.count;
      assert.ok(count&&index.count&&index.count%3===0,id);
      assert.ok(index.array.every(i=>i<count),id);
      assert.equal(geom.attributes.ink.count,count,id);
      assert.ok(geom.attributes.position.array.every(Number.isFinite),id);
      bytes+=index.array.byteLength+Object.values(geom.attributes).reduce((n,a)=>n+a.array.byteLength,0);
      triangles+=index.count/3;
      geom.dispose();
    }
    assert.ok(triangles<13000&&bytes<240*1024,id+' '+triangles+' '+bytes);
    const texture=pavement(m);
    assert.equal(texture.image.data!.byteLength,160*88*4);
    texture.dispose();
  }
});

test('street framing survives portrait, landscape and the park exclusion covers both sightlines',()=>{
  for(const [id,site] of Object.entries(streetSites)){
    assert.ok(site.length===4&&site.every(Number.isFinite),id);
    for(const aspect of [320/740,390/844,1,1.6,844/390]){
      const shot=streetView(site,aspect);
      const camera=new PerspectiveCamera(38,aspect,.22,9000);
      camera.zoom=shot.zoom;
      camera.updateProjectionMatrix();
      camera.position.set(...shot.position);
      camera.lookAt(...shot.target);
      camera.updateMatrixWorld();
      assert.ok(keepStreetClear(site)(shot.position[0],shot.position[2]),id);
      const [x,y,z,yaw]=site,s=Math.sin(yaw),c=Math.cos(yaw);
      for(const dx of [-1,0,1])for(const dy of [0,1.15]){
        const point=new Vector3(x+dx*c,y+dy,z-dx*s).project(camera);
        assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.9&&point.z<1,id);
      }
    }
  }
});

test('fog ranges keep entire footprints, towers and every original triangle on overview',()=>{
  const focus=roofFocus('test',[0,0]);
  const projection=new PerspectiveCamera(38,.46).projectionMatrix.elements;
  assert.equal(visibleBand(focus,{x:0,z:0},projection,62),0);
  assert.equal(visibleBand(focus,{x:0,z:0},projection,3600),extents.length);
  assert.equal(visibleBand(focus,{x:0,z:0},projection,NaN),extents.length);
  assert.equal(footprintBand([{x:-140,y:0},{x:-125,y:1}],focus,3),0);
  assert.equal(footprintBand([{x:1300,y:0}],focus,11),0);
  const file:CityFile={city:'test',radius:16000,attribution:'',roads:[],water:[],rivers:[],green:[],labels:[],
    buildings:[1530,135,62,710,493,310].map(x=>({h:15,p:[x*100,0,x*100+50,0,x*100+50,50,x*100,50]}))};
  const full=buildingGeometryBuffers(file,false);
  const sorted=buildingGeometryBuffers(file,false,undefined,undefined,undefined,focus);
  assert.deepEqual(full.pos,sorted.pos);
  assert.equal(sorted.rangeEnds!.at(-1),full.index.length);
  assert.equal(sorted.rangeEnds!.length,extents.length+1);
  const faces=(index:Uint32Array)=>Array.from({length:index.length/3},(_,i)=>index.slice(i*3,i*3+3).join('/')).sort();
  assert.deepEqual(faces(sorted.index),faces(full.index));
});
