import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DataTexture,PerspectiveCamera,Vector3,Vector4} from 'three';
import {districtOpening,districtView,districts,streetBounds} from '../src/components/city3d/districts';
import {canalBoat,canalWorld,plaqueCenter} from '../src/components/city3d/li-canal';
import {canalFinish,nameboard,plaqueText} from '../src/components/city3d/landmarks/qingjiangpu';
import strokes from '../src/components/city3d/landmarks/qingjiangpu-glyphs.json';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {districtMaterial} from '../src/components/city3d/landmarks/district-material';
import {canalSkiff} from '../src/components/city3d/landmarks/huaian';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {updateFerries} from '../src/components/city3d/huangpu-reflection';

const scene=districts['cn-huaian']!;

test('the Qingjiangpu roof, island tip and bridge fit their respective shots',()=>{
  for (const aspect of [390/844,1,16/9]){
    const camera=new PerspectiveCamera(38,aspect,.22,32000);
    const check=(view:ReturnType<typeof districtView>,point:[number,number,number])=>{
      camera.position.set(...view.position);
      camera.lookAt(...view.target);
      camera.updateMatrixWorld();
      const p=new Vector3(...canalWorld(...point)).project(camera);
      assert.ok(Math.abs(p.x)<.91 && Math.abs(p.y)<.91 && Math.abs(p.z)<1,p.toArray().join(','));
    };
    check(districtOpening(scene,aspect),[0,5.79,0]);
    check(districtOpening(scene,aspect),[0,.32,2.91]);
    for (const x of [-7.09,-4.94,-2.8])check(districtView(scene.waterView!,aspect),[x,1.61,-7.88]);
  }
});

test('both hulls clear the banks over a full cycle and wakes follow the keel',()=>{
  const pixels=gunzipSync(readFileSync('public/assets/city3d/surfaces/cn-huaian.bin'));
  const [cx,cz,r]=streetBounds(scene);
  const water=(x:number,z:number)=>{
    const [wx,,wz]=canalWorld(x,0,z);
    const col=Math.floor(512+512*(wx-cx)/r),row=Math.floor(512-512*(wz-cz)/r);
    return pixels[(row*1024+col)*4+3]===0;
  };
  assert.ok(!water(0,0) && water(0,4));
  const wakes=Array.from({length:4},()=>new Vector4());
  for(let k=0;k<=800;k++){
    const time=k/10;
    updateFerries(wakes,time,'cn-huaian');
    for(let i=0;i<2;i++){
      const [x,,z,a]=canalBoat(time,i);
      const [wx,,wz]=canalWorld(x,0,z);
      const [nextX,,nextZ]=canalBoat(time+.001,i);
      const [nx,,nz]=canalWorld(nextX,0,nextZ);
      const wake=wakes[i];
      assert.ok(Math.hypot(wx-wake.x,wz-wake.y)<1e-5);
      assert.ok((wake.z*(nx-wx)+wake.w*(nz-wz))/Math.hypot(nx-wx,nz-wz)>.999);
      for(const [u,v] of [[0,.74],[0,-.74],[.22,-.46],[-.22,-.46],[.22,.41],[-.22,.41]]) {
        const px=x+v*Math.sin(a)+u*Math.cos(a),pz=z+v*Math.cos(a)-u*Math.sin(a);
        assert.ok(water(px,pz),`boat ${i} at ${time}s (${px}, ${pz})`);
      }
    }
  }
});

test('the four brush outlines face the viewer and fill the plaque shot without cropping',()=>{
  assert.equal(plaqueText,'清江浦楼');
  assert.deepEqual(Object.keys(strokes),[...plaqueText]);
  assert.equal(new Set(Object.values(strokes)).size,4);
  for(const d of Object.values(strokes)){
    assert.match(d,/^M[^a-z]*Q[^a-z]*Z$/);
    for(const v of d.match(/-?\d+/g)!)assert.ok(+v>=0 && +v<=1000);
  }
  const model=new DistrictModel();
  nameboard(model);
  const face=model.xyz.flatMap((_,i)=>{
    if(i%3 || model.ink[4*(i/3)+3]!==26)return [];
    const [x,y,z]=model.xyz.slice(i,i+3);
    assert.equal(z,plaqueCenter[2]);
    return [canalWorld(x,y,z)];
  });
  assert.equal(face.length,4);
  for(const aspect of [390/844,1,16/9,21/9]){
    const view=districtView(scene.plaqueView!,aspect);
    const cam=new PerspectiveCamera(38,aspect,.22,32000);
    cam.position.set(...view.position);
    cam.lookAt(...view.target);
    cam.updateMatrixWorld();
    const corners=face.map(c=>new Vector3(...c).project(cam));
    const [a,b,d]=corners;
    assert.ok(b.x-a.x>.85 && d.y>a.y);
    assert.ok(corners.every(p=>Math.max(Math.abs(p.x),Math.abs(p.y))<.87 && Math.abs(p.z)<1));
    const distance=cam.position.distanceTo(new Vector3(...view.target));
    assert.ok(distance>2.35 && (view.position[1]-view.target[1])/distance>Math.cos(.49*Math.PI));
  }
});

test('only the Huai’an site binds the calligraphy texture and frees it with its material',()=>{
  const u=makeUniforms(),relief=new DataTexture(),ornament=new DataTexture();
  const plain=districtMaterial(u,relief,58);
  assert.ok(!plain.uniforms.uOrnament && !plain.fragmentShader.includes('uOrnament'));
  let disposals=0;
  ornament.addEventListener('dispose',()=>disposals++);
  const material=districtMaterial(u,relief,58,false,0,undefined,{...canalFinish,texture:()=>ornament});
  assert.equal(material.uniforms.uOrnament.value,ornament);
  assert.ok(material.fragmentShader.includes('texture2D(uOrnament'));
  plain.dispose();
  assert.equal(disposals,0);
  material.dispose();
  assert.equal(disposals,1);
  relief.dispose();
});

test('the skiff stays seated in the water at the top of its heave',()=>{
  const boat=canalSkiff();
  boat.computeBoundingBox();
  const {min,max}=boat.boundingBox!;
  assert.ok(min.y*.42+canalBoat(0,0)[1]+.024<0);
  assert.ok(max.y*.42+canalBoat(0,0)[1]-.024>.3);
  assert.ok(boat.index!.array instanceof Uint16Array);
  assert.ok(boat.getAttribute('position').count*16+boat.index!.array.byteLength<64*1024);
  boat.dispose();
});
