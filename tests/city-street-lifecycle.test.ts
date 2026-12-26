import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act,createElement} from 'react';
import {advance,createRoot,extend} from '@react-three/fiber';
import * as THREE from 'three';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {loadMoment,streetSites,streetView} from '../src/components/city3d/moments/loader';
import {StreetMoment} from '../src/components/city3d/moments/street-moment';

test('street meshes are built on entry and released after the exit fade while the aerial animation stays mounted',async()=>{
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  extend({Group:THREE.Group,Mesh:THREE.Mesh,Points:THREE.Points});
  const id='cn-hangzhou',site=streetSites[id],scene=await loadMoment(id);
  assert.ok(scene);
  let built=0;
  const build=scene.build;
  scene.build=m=>{built++;build(m)};
  const opening={target:site.slice(0,3),position:site.slice(0,3)};
  opening.position[2]+=120;
  const props={scene,site,opening,u:makeUniforms()};
  const stage=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  camera.position.fromArray(opening.position);
  // Use Fiber's actual scene graph and advance frames manually without WebGL.
  const root=createRoot({} as HTMLCanvasElement);
  const gl={render(){},setPixelRatio(){},setSize(){},xr:new THREE.EventDispatcher()};
  const render=async(active:boolean,reduced=false)=>act(async()=>{
    root.render(createElement(StreetMoment,{...props,active,reduced}));
  });
  const frame=async(time:number)=>act(async()=>{advance(time)});
  try{
    await root.configure({camera,scene:stage,gl,frameloop:'never',dpr:1,size:{width:390,height:844,top:0,left:0}});
    await render(false);
    await frame(.1);
    assert.equal(built,0);
    assert.equal(stage.children.length,1);
    const far=stage.children[0] as THREE.Mesh;
    assert.ok(far.visible);

    await render(true);
    await frame(.2);
    assert.equal(built,1);
    const street=stage.children.find(child=>child instanceof THREE.Group);
    assert.ok(street&&!street.visible);
    const near=street.children.find(child=>child instanceof THREE.Mesh&&child.geometry===far.geometry);
    camera.position.fromArray(streetView(site,390/844).position);
    await frame(.5);
    assert.ok(street.visible&&near?.visible&&!far.visible);
    const surface=street.children[0] as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>;
    const texture:THREE.Texture=surface.material.uniforms.pavement.value;
    let freed=0;
    for(const item of [surface.geometry,surface.material,texture])item.addEventListener('dispose',()=>freed++);
    await render(false);
    await frame(.51);
    assert.ok(street.visible);
    assert.equal(freed,0);
    await frame(.9);
    assert.equal(freed,3);
    assert.equal(stage.children.length,1);
    assert.equal(stage.children[0],far);

    await render(true,true);
    await frame(1);
    assert.equal(built,2);
    assert.ok(!far.visible);
    await render(false,true);
    camera.position.fromArray(opening.position);
    await frame(1.01);
    assert.equal(stage.children.length,1);
    assert.ok(far.visible);
  }finally{
    await act(async()=>{root.unmount()});
    Reflect.deleteProperty(globalThis,'IS_REACT_ACT_ENVIRONMENT');
  }
});
