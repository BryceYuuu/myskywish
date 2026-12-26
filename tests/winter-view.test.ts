import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {PerspectiveCamera,Vector3} from 'three';
import {CITIES_3D} from '../src/lib/city3d';
import {flatTerrain,type CityFile,makeTerrain,readDem} from '../src/components/city3d/city-data';
import {districts} from '../src/components/city3d/districts';
import {hangzhouShots} from '../src/components/city3d/hangzhou-views';
import {causewayPotRadius,leifeng} from '../src/components/city3d/leifeng';
import {christmasDisplay} from '../src/components/city3d/landmarks/christmas';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {heart} from '../src/components/city3d/landmarks/heart';
import {studies} from '../src/components/city3d/landmarks/studies';
import {princesStreet} from '../src/components/city3d/landmarks/princes-street';
import {levelQuays,teahouseView} from '../src/components/city3d/nanjing/river';
import {cityOpening} from '../src/components/city3d/opening-composition';
import {causewayX} from '../src/components/city3d/west-lake';
import {winterFocus} from '../src/components/city3d/winter-focus';
import {arrivalView,landmarkView,winterView} from '../src/components/city3d/winter-view';
import references from './fixtures/winter-landmarks.json';

// Reference elevations in scene space, sampled from the main structure before
// adding neighbouring buildings and seasonal decor. Use the central span of
// canal bridges and the focal building of a street, not a distant high-rise.
const landmarks:Record<string,{label:string;x:number;z:number;base:number;top:number}>=references;
const aspects=[.41,390/844,9/16,3/4,1,4/3,600/366,16/9,2.2];

// Values are local to the district, before adding the terrain elevation.
// Only the hillside paths, high quays and sloping lawns are higher than 0.65.
const raisedPaths:Record<string,number>={
  'cn-chongqing':1.73,'gb-edinburgh':1.333,'cn-lhasa':2.1,'cn-suzhou':.85,
  'ca-vancouver':.8,'fi-helsinki':.973,'cn-zhuhai':1.12,'gb-cardiff':1.278,
};

function openingCamera(id:string,aspect:number){
  const view=winterView(id,aspect);
  const camera=new PerspectiveCamera(38,aspect,.22,32000);
  camera.position.set(...view.position);
  camera.zoom=view.zoom;
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

test('winter framing metadata follows the actual fir and its terrain in every district',async()=>{
  assert.deepEqual(Object.keys(winterFocus).sort(),CITIES_3D.map(c=>c.id).sort());
  assert.deepEqual(Object.keys(landmarks).sort(),CITIES_3D.map(c=>c.id).filter(id=>id!=='cn-hangzhou').sort());
  for(const {id} of CITIES_3D){
    const model=new DistrictModel();
    christmasDisplay(id,0,'christmas')!.decorate(model,()=>{});
    const fir=model.firs[0];
    assert.ok(fir?.triangles>0 && fir.lights>0,id);
    const district=districts[id];
    // West Lake uses world coordinates directly. Other districts rotate around their site.
    const [cx,cz,,,yaw]=district?.site??[0,0,0,0,0];
    let elevation=0;
    if(district && district.code>=5){
      const root='public/assets/city3d/';
      const {dem,radius}:CityFile=JSON.parse(readFileSync(root+id+'.json','utf8'));
      assert.ok(dem,id);
      const heights=await readDem(Uint8Array.from(readFileSync(root+dem.src)).buffer,dem.grid);
      const terrain=makeTerrain(heights,dem.grid,radius/10,2.2*(dem.relief??1),!!dem.sea);
      if(id==='cn-nanjing')levelQuays(terrain.elevation);
      elevation=terrain.at(cx,cz);
    }
    const center=new Vector3(fir.x,fir.base,fir.z).applyAxisAngle(new Vector3(0,1,0),yaw);
    const actual=[cx+center.x,elevation+center.y,cz+center.z,fir.height];
    assert.ok(actual.every((value,i)=>Math.abs(value-winterFocus[id][i])<.001),id);
    if(id==='cn-hangzhou')continue;
    const ref=landmarks[id];
    assert.equal(model.firs.length,id==='es-madrid'?2:1,id);
    for(const tree of model.firs){
      assert.ok(tree.base<=(raisedPaths[id]??.65)+.001,id+' above the street');
      let low=Infinity,high=-Infinity;
      for(let i=tree.first;i<tree.first+tree.vertices;i++){
        low=Math.min(low,model.xyz[3*i+1]);
        high=Math.max(high,model.xyz[3*i+1]);
      }
      assert.ok(Math.abs(low-tree.base)<.001 && Math.abs(high-tree.base-tree.height)<.001,id+' actual tree extent');
      assert.ok(high-low<=(ref.top-ref.base)*.62,id+' physical height relative to '+ref.label);
      const point=new Vector3(tree.x,0,tree.z).applyAxisAngle(new Vector3(0,1,0),yaw);
      for(const aspect of aspects){
        const camera=openingCamera(id,aspect);
        const foot=new Vector3(cx+point.x,elevation+low,cz+point.z).project(camera);
        const tip=new Vector3(cx+point.x,elevation+high,cz+point.z).project(camera);
        const base=new Vector3(ref.x,ref.base,ref.z).project(camera);
        const peak=new Vector3(ref.x,ref.top,ref.z).project(camera);
        const span=tip.y-foot.y,subject=peak.y-base.y;
        const message=`${id} ${ref.label} at ${aspect}, projected ratio ${span/subject}`;
        assert.ok(subject>0 && span<subject*.65,message);
        assert.ok(span>=.04 && span<=.48 && (aspect>.5 || span<=.32),message);
        assert.ok(Math.max(Math.abs(foot.x),Math.abs(tip.x))<.85,message);
        assert.ok(foot.y>=(aspect<=.75?-.5:-.8) && tip.y<=(aspect<=.75?.6:.8),message);
      }
    }
  }
});

test('winter landmark views keep the landmark and fir clear of the phone controls and arrival card',()=>{
  for(const {id} of CITIES_3D)for(const aspect of aspects){
    const label=id+' at '+aspect;
    const landmark=cityOpening(id,aspect);
    const view=winterView(id,aspect);
    assert.deepEqual(landmarkView(id,aspect,true),view,label);
    assert.deepEqual(arrivalView(id,aspect,true),id==='cn-nanjing'?teahouseView(aspect):view,label);
    // Some street-level firs require turning past a foreground building.
    // Only the Taichung lake needs additional clearance from the shore.
    const pivot=new Vector3(...landmark.target);
    const radius=(p:number[])=>new Vector3(...p).distanceTo(pivot);
    const distance=radius(landmark.position);
    const expected=id==='tw-taichung'?Math.max(distance,18.5):distance;
    assert.ok(Math.abs(radius(view.position)-expected)<1e-6,label);
    assert.ok(view.target[1]<view.position[1] && view.zoom>0,label);
    const camera=openingCamera(id,aspect);
    const [x,y,z,h]=winterFocus[id];
    const foot=new Vector3(x,y,z).project(camera);
    const top=new Vector3(x,y+h,z).project(camera);
    const focus=new Vector3(...landmark.target).project(camera);
    for(const p of [foot,top,focus]){
      assert.ok(Math.abs(p.x)<.85 && Math.abs(p.z)<1,label);
    }
    assert.ok(Math.abs(focus.y)<.3,label);
    // Projected y spans -1 to +1. Portrait reserves the bottom quarter and top fifth.
    const portrait=aspect<=.75;
    assert.ok(foot.y>=(portrait ? -.5 : -.8) && top.y<=(portrait ? .6 : .8),label);
  }
});

test('the Su Causeway fir sits on the path and stays secondary to Leifeng Pagoda',async()=>{
  const id='cn-hangzhou';
  const [x,y,z,h]=winterFocus[id];
  const tower=hangzhouShots[0];
  assert.ok(tower.spire);
  assert.ok(h<=(tower.spire-leifeng.plinth)*.62);
  assert.equal(y,.65);
  // Check the rim of the planter against both edges of the sloping path.
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,r=causewayPotRadius;
    assert.ok(Math.abs(x+r*Math.cos(a)-causewayX(z+r*Math.sin(a)))<2.32);
  }
  const root='public/assets/city3d/';
  const {dem,radius}:CityFile=JSON.parse(readFileSync(root+id+'.json','utf8'));
  assert.ok(dem);
  const heights=await readDem(Uint8Array.from(readFileSync(root+dem.src)).buffer,dem.grid);
  const terrain=makeTerrain(heights,dem.grid,radius/10,2.2*(dem.relief??1),!!dem.sea);
  const base=terrain.at(tower.x,tower.z);
  for(const aspect of aspects){
    const view=winterView(id,aspect);
    assert.deepEqual(view.position,cityOpening(id,aspect).position);
    const camera=openingCamera(id,aspect);
    const foot=new Vector3(x,y,z).project(camera);
    const top=new Vector3(x,y+h,z).project(camera);
    const plinth=new Vector3(tower.x,base+leifeng.plinth,tower.z).project(camera);
    const tip=new Vector3(tower.x,base+tower.spire,tower.z).project(camera);
    const ratio=(top.y-foot.y)/(tip.y-plinth.y);
    assert.ok(ratio>=.52 && ratio<.7,`fir/pagoda ${ratio} at aspect ${aspect}`);
    assert.ok(top.x<tip.x-.25 && tip.x<.86 && top.y<tip.y);
    if(aspect<=.5)assert.ok((top.y-foot.y)/2>=.08 && (top.y-foot.y)/2<=.14);
  }
});

test('switching back to classic restores the Nanjing tea room and all other city openings',()=>{
  for(const {id} of CITIES_3D)for(const aspect of aspects){
    const original=structuredClone(id==='cn-nanjing'?teahouseView(aspect):cityOpening(id,aspect));
    arrivalView(id,aspect,true);
    assert.deepEqual(arrivalView(id,aspect,false),original,id);
    assert.deepEqual(landmarkView(id,aspect,false),cityOpening(id,aspect),id);
  }
});

test('street firs have paving under the trunk and the full planter rim before decoration',()=>{
  // Check the existing street mesh, excluding all seasonal geometry. A platform
  // created just for the tree or the roof of a building cannot pass this test.
  const streets:Record<string,number>={
    'us-new-york':.24,'us-chicago':.22,'gb-edinburgh':1.333,'cn-shenzhen':.22,
    'cn-kunming':.32,'cn-nanchang':.25,'cn-changsha':.36,'cn-ningbo':.24,
    'cn-nanning':.208,'cn-guiyang':.45,'cn-lhasa':2.1,'cn-shijiazhuang':.24,
    'hk-hong-kong':.24,'tw-taipei':.24,'tw-kaohsiung':.24,'mo-macau':.24,
  };
  for(const [id,level] of Object.entries(streets)){
    const street=new DistrictModel();
    studies[id](street);
    heart(street,id,flatTerrain);
    if(id==='gb-edinburgh')princesStreet(street);
    const holiday=new DistrictModel();
    christmasDisplay(id,0,'christmas')!.decorate(holiday,()=>{});
    const tree=holiday.firs[0];
    assert.ok(Math.abs(tree.base-level)<.001,id);
    let rim=0;
    for(let j=3*tree.first;j<3*(tree.first+tree.vertices);j+=3){
      const p=holiday.xyz;
      if(Math.abs(p[j+1]-level)<.0001){
        const r=Math.hypot(p[j]-tree.x,p[j+2]-tree.z);
        rim=Math.max(rim,r);
      }
    }
    assert.ok(rim>0,id);
    const p=street.xyz,indices=street.ids;
    for(let sample=0;sample<=16;sample++){
      const a=sample*Math.PI/8,r=sample===16?0:rim;
      const x=tree.x+r*Math.cos(a),z=tree.z+r*Math.sin(a);
      let supported=false;
      for(let i=0;i<indices.length;i+=3){
        const u=indices[i]*3,v=indices[i+1]*3,w=indices[i+2]*3;
        if([u,v,w].some(j=>Math.abs(p[j+1]-level)>.002))continue;
        const cross=(j:number,k:number)=>(p[k]-p[j])*(z-p[j+2])-(p[k+2]-p[j+2])*(x-p[j]);
        const sides=[cross(u,v),cross(v,w),cross(w,u)];
        if(Math.abs(sides[0]+sides[1]+sides[2])<1e-9)continue;
        if(Math.max(...sides)<=1e-7 || Math.min(...sides)>=-1e-7){supported=true;break}
      }
      assert.ok(supported,id+' unsupported rim at '+sample);
    }
  }
});
