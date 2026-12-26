import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PerspectiveCamera,Vector3} from 'three';
import {districts,districtOpening,streetBounds} from '../src/components/city3d/districts';
import {secondaryStudies,studies} from '../src/components/city3d/landmarks/studies';
import {edinburgh} from '../src/components/city3d/landmarks/winter-spires';
import {princesStreet,tramSection} from '../src/components/city3d/landmarks/princes-street';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {christmasDisplay,holidayLights} from '../src/components/city3d/landmarks/christmas';

const id='gb-edinburgh',hotel=districts[id]!,castle=hotel.secondary!;

test('Princes Street frames the east clock and Saltire, preserving the Castle Rock camera',()=>{
  assert.equal(hotel.title,'王子街钟楼');
  assert.equal(hotel.labels['爱丁堡城堡'],castle.opening);
  assert.deepEqual(castle.opening,[[-61.7,16.37,48.6],[18,8.83,-14.3],1.18]);
  assert.deepEqual(castle.site,[-61.7,48.6,10.8,8.34,1.22]);
  assert.equal(secondaryStudies[id],edinburgh);
  assert.equal('zoom' in districtOpening(castle,1),false);
  const [x,z,,,yaw]=hotel.site;
  // Extract the extrema from the actual west-end mesh. The ratios below
  // come from the 2:3 Calton Hill photograph, in left-to-right order.
  const street=new DistrictModel();
  princesStreet(street);
  const tips=new Map<number,Vector3>();
  for(let i=0;i<street.xyz.length;i+=3){
    const [u,h,v]=street.xyz.slice(i,i+3);
    if(u<63 || h<4.8)continue;
    const bay=Math.round(v*2)/2;
    if(h>(tips.get(bay)?.y??0))tips.set(bay,new Vector3(u,h,v));
  }
  assert.equal(tips.size,3);
  for(const aspect of [390/844,2/3,1,16/9]){
    const shot=districtOpening(hotel,aspect);
    const cam=new PerspectiveCamera(38,aspect,.22,32000);
    assert.ok('zoom' in shot && typeof shot.zoom==='number');
    cam.zoom=shot.zoom;
    cam.updateProjectionMatrix();
    cam.position.set(...shot.position);
    cam.lookAt(...shot.target);
    cam.updateMatrixWorld();
    const project=(dx:number,y:number,dz:number)=>new Vector3(dx,y,dz)
      .applyAxisAngle(new Vector3(0,1,0),yaw).add(new Vector3(x,9.46,z)).project(cam);
    const centre=project(-.58,5.03,2.08);
    assert.ok(centre.x<-.19 && centre.x>-.59 && Math.abs(centre.y-.26)<.055);
    assert.ok(project(0,7.258,2.08).y<.94);
    if(aspect===2/3){
      assert.ok(Math.abs((1+centre.x)/2-.263)<.017);
      const expected=[[.482,.369],[.555,.369],[.595,.314]];
      [...tips.values()].sort((a,b)=>a.z-b.z).forEach((p,i)=>{
        const tip=project(p.x,p.y,p.z);
        assert.ok(Math.abs((1+tip.x)/2-expected[i][0])<.018);
        assert.ok(Math.abs((1-tip.y)/2-expected[i][1])<.018);
      });
    }
  }
});

test('the hotel and castle remain on separate lots with independent seasonal geometry',()=>{
  const [cx,cz,r]=streetBounds(hotel);
  const exclude=getSculptExclude(id)!;
  const festive=christmasDisplay(id,0,'christmas')!;
  for(const site of [hotel,castle]){
    const [x,z]=site.site;
    assert.ok(exclude(x,z,0) && Math.max(Math.abs(x-cx),Math.abs(z-cz))<r);
    const m=new DistrictModel();
    if(site===hotel){studies[id](m);princesStreet(m);}
    else secondaryStudies[id]!(m);
    detailElevations(m,site.opening[1],site.site[4]);
    const lights=holidayLights(m,makeUniforms(),site===hotel?festive:festive.secondary!);
    const mesh=m.finish();
    assert.ok(mesh.index!.array instanceof Uint16Array);
    assert.ok(mesh.getAttribute('position').array.every(Number.isFinite));
    assert.ok(lights.geometry.attributes.position.count>100);
    if(site===castle)assert.equal(lights.geometry.attributes.position.count,983);
    mesh.dispose();lights.material.dispose();lights.geometry.dispose();
  }
  const [x,z,,,yaw]=hotel.site;
  const onStreet=(u:number,v:number)=>exclude(x+u*Math.cos(yaw)+v*Math.sin(yaw),
    z-u*Math.sin(yaw)+v*Math.cos(yaw),0);
  for(const [u,v] of [[11.38,.92],[23.84,1.31],[37.23,9.66]])assert.ok(onStreet(u,v));
  assert.ok(!onStreet(11.38,-4) && !onStreet(37.23,12));
  assert.ok(!exclude(-28,24,0));
});

test('Princes Street leaves the tram corridor clear without losing the rails or pedestrians',()=>{
  const street=new DistrictModel();
  princesStreet(street);
  let rails=0,people=0;
  const railSets=new Map<number,number[]>();
  for(let i=0;i<street.xyz.length;i+=3){
    const x=street.xyz[i],y=street.xyz[i+1],z=street.xyz[i+2];
    const kind=street.ink[i/3*4+3];
    assert.ok(kind<128,'no animated vehicle centres');
    if(x>=-9.5 && x<=58 && z>3.41 && z<5.34){
      const {deck,centre}=tramSection(x);
      const height=y-deck,offset=Math.abs(z-centre);
      // Allow poles on the narrow central refuge, never in either running lane.
      if(offset>.11)assert.ok(height<.04 || height>.78,'clear above the sloping tram deck');
      if(kind===28 && height<.02 && offset>.11){
        rails++;
        const section=railSets.get(x)??[];
        section.push(z);
        railSets.set(x,section);
      }
    }
    if(z>5.4 && z<5.8 && y>1.35 && y<1.68 && kind===0)people++;
  }
  assert.ok(rails>0 && people>0);
  assert.ok(railSets.size>20);
  for(const [x,section] of railSets){
    const {centre}=tramSection(x);
    const sorted=section.sort((a,b)=>a-b);
    assert.equal(sorted.length,16);
    for(const [i,offset] of [-.3705,-.2295,.2295,.3705].entries()){
      const head=(sorted[4*i]+sorted[4*i+3])/2;
      assert.ok(Math.abs(head-centre-offset)<1e-6,'constant gauge on the bends');
    }
  }
});
