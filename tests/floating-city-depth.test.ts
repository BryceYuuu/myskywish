import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFloatingDepthMesh, createFloatingDepthRenderer, FLOATING_CITY_PLANE_DEPTH, projectFloatingRelief } from '../src/components/globe/floating-city-depth';
import { floatingDetailMaxScale, floatingIslandPose, floatingLandmarks, floatingLookTarget } from '../src/components/globe/floating-city';
import { initialSkyCamera, SKY_WORLD } from '../src/lib/sky-spatial';

test('one rigid quad preserves the neutral image and never folds at either peek limit', () => {
  const {vertices,indices}=createFloatingDepthMesh();
  assert.equal(vertices.length,12,'four shared corners, not a deformable relief grid');
  assert.equal(indices.length,6,'two triangles cover the complete image');
  assert.equal(new Set(Array.from({length:4},(_,i)=>`${vertices[i*3]},${vertices[i*3+1]}`)).size,4);
  assert.equal(FLOATING_CITY_PLANE_DEPTH,.18);
  for(let i=0;i<vertices.length;i+=3) {
    assert.ok(Math.abs(vertices[i+2]-FLOATING_CITY_PLANE_DEPTH)<1e-7,'every uploaded corner has one common depth');
    const u=vertices[i],v=vertices[i+1],point=projectFloatingRelief(u,v,{x:0,y:0});
    assert.ok(Math.abs(point.u-u)<1e-12&&Math.abs(point.v-v)<1e-12);
  }
  for(const x of [-1,0,1])for(const y of [-1,0,1]) {
    const projected=Array.from({length:vertices.length/3},(_,i)=>projectFloatingRelief(vertices[i*3],vertices[i*3+1],{x,y}));
    for(let i=0;i<indices.length;i+=3) {
      const [a,b,c]=[projected[indices[i]],projected[indices[i+1]],projected[indices[i+2]]];
      // The two triangles share endpoints and winding through the full look range.
      assert.ok((b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u)<-1e-7);
    }
  }
});

test('the complete city has a small live perspective response without independently shifting its buildings', () => {
  const view={width:1440,height:900},pose=floatingIslandPose(initialSkyCamera(view,.5),view,0);
  const center=projectFloatingRelief(.5,.5,{x:1,y:0});
  const displacement=(center.u-.5)*pose.width;
  assert.ok(displacement>1&&displacement<20,`a restrained ${displacement}px perspective move remains visible, not frozen`);
  const left=projectFloatingRelief(0,.5,{x:1,y:0}),right=projectFloatingRelief(1,.5,{x:1,y:0});
  assert.ok(Math.abs(center.u-(left.u+right.u)/2)>1e-5,'perspective spacing is not a uniform 2D translation');
  for(const [u,top,bottom] of [[.355,.32,.54],[.85,.12,.39]]) {
    const a=projectFloatingRelief(u,top,{x:1,y:1}),b=projectFloatingRelief(u,bottom,{x:1,y:1});
    for(let step=1;step<9;step++) {
      const p=projectFloatingRelief(u,top+(bottom-top)*step/9,{x:1,y:1});
      assert.ok(Math.abs((b.u-a.u)*(p.v-a.v)-(b.v-a.v)*(p.u-a.u))<1e-12,'a straight tower edge remains a straight perspective line');
    }
  }
});

test('four detail anchors follow the image bounds and share a finite source-aware camera cap', () => {
  for(const view of [{width:1440,height:900},{width:390,height:764},{width:360,height:720}]) {
    const initial=initialSkyCamera(view,.5),landmarks=floatingLandmarks(view),cap=floatingDetailMaxScale(view);
    assert.equal(landmarks.length,4);assert.ok(cap>initial.scale&&cap<=initial.scale*2.4);
    assert.equal(new Set(landmarks.map(landmark=>landmark.id)).size,4);
    for(const landmark of landmarks) {
      assert.ok(landmark.x>=landmark.bounds.left&&landmark.x<=landmark.bounds.right);
      assert.ok(landmark.y>=landmark.bounds.top&&landmark.y<=landmark.bounds.bottom);
      assert.ok(landmark.bounds.left>=0&&landmark.bounds.right<=SKY_WORLD.width);
      assert.ok(landmark.scale<=cap&&landmark.scale>=initial.scale);
    }
  }
});

test('reduced motion or zero intensity ignores pointer look but explicit camera movement has bounded depth', () => {
  const view={width:390,height:764},camera=initialSkyCamera(view,.5);
  assert.deepEqual(floatingLookTarget(camera,view,{x:1,y:-1},false),{x:0,y:0});
  assert.deepEqual(floatingLookTarget(camera,view,{x:NaN,y:Infinity},true),{x:0,y:0});
  const moved=floatingLookTarget({...camera,x:camera.x+200,y:camera.y+100},view,{x:1,y:1},false);
  assert.ok(moved.x>0&&moved.x<=.45&&moved.y>0&&moved.y<=.3);
  assert.deepEqual(floatingLookTarget(camera,view,{x:4,y:-4},true),{x:1,y:-1});
});

test('4K and ultrawide detail limits never reduce the existing initial framing', () => {
  for(const view of [{width:3840,height:2160},{width:3840,height:2064},{width:5120,height:1440},{width:3440,height:1440}]) {
    const initial=initialSkyCamera(view,.5),cap=floatingDetailMaxScale(view);
    assert.ok(cap>=initial.scale,`${view.width}×${view.height} cap must not zoom out`);
    for(const landmark of floatingLandmarks(view)) {
      assert.ok(landmark.scale>=initial.scale,'focusing does not zoom out');
      assert.ok(landmark.scale<=cap,'all landmarks respect the shared cap');
    }
  }
});

test('GPU shader/program failure releases partial resources and keeps a usable flat renderer', () => {
  const original=Object.getOwnPropertyDescriptor(globalThis,'document');
  try {
    for(const failure of ['fragment','program']) {
      let created=0,deleted=0,lost=0;
      const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,
        createShader:()=>({id:++created}),shaderSource:()=>{},compileShader:()=>{},
        getShaderParameter:(shader:{id:number})=>!(failure==='fragment'&&shader.id===2),
        deleteShader:()=>{deleted++;},createProgram:()=>null,
        getExtension:()=>({loseContext:()=>{lost++;}})};
      const canvas={getContext:()=>gl,addEventListener:()=>{},removeEventListener:()=>{},width:1,height:1};
      Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>canvas}});
      const renderer=createFloatingDepthRenderer();
      assert.equal(created,2);assert.equal(deleted,2,'even a successful vertex shader is released after later failure');
      assert.equal(renderer.draw({} as CanvasRenderingContext2D,{},0,{x:0,y:0,width:1,height:1},{x:0,y:0},1,1),false);
      assert.deepEqual(renderer.diagnostics(),{model:'flat',revision:'',vertexCount:0,indexCount:0},'failed initialization cannot report rigid resources');
      renderer.dispose();renderer.dispose();assert.equal(lost,1,'the private context is released once');
    }
  } finally {if(original)Object.defineProperty(globalThis,'document',original);else Reflect.deleteProperty(globalThis,'document');}
});
