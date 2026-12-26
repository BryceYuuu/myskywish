import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FloatingCityProfile, FloatingPalette } from '../src/lib/floating-city-types';
import { BEIJING_FLOATING_PROFILE, NEUTRAL_FLOATING_PROFILE, floatingProfileFor } from '../src/lib/floating-city-default';
import { FLOATING_CITY_PLANE_DEPTH, createFloatingDepthRenderer, projectFloatingRelief } from '../src/components/globe/floating-city-depth';
import { floatingDetailMaxScale, floatingIslandLayout, floatingLandmarks, floatingSkyGradient } from '../src/components/globe/floating-city';
import { initialSkyCamera } from '../src/lib/sky-spatial';

// Technical calibration fixture, deliberately not a guessed real-city landmark.
const profile:FloatingCityProfile={id:'technical-fixture',sourceWidth:2048,sourceHeight:1024,baseDepth:-.12,palette:'coast',
  layout:{worldWidth:.66,desktopCoverage:.82,artBottom:.95},
  landmarks:[{id:'fixture-tower',label:'fixture',u:.7,v:.4,zoom:2.2,bounds:{left:.62,top:.15,right:.78,bottom:.65}}],
  depthPlates:[{bounds:{left:.62,top:.15,right:.78,bottom:.65},featherX:.08,featherY:.1,depth:.22}],
};

test('profiles keep their own navigation while archived depth plates cannot deform a city', () => {
  const view={width:1440,height:900};
  assert.equal(floatingProfileFor({id:'beijing'}),BEIJING_FLOATING_PROFILE);
  assert.equal(floatingProfileFor({id:'different-city'}),NEUTRAL_FLOATING_PROFILE);
  assert.deepEqual(floatingLandmarks(view,NEUTRAL_FLOATING_PROFILE),[]);
  assert.deepEqual(floatingLandmarks(view,profile).map(point=>point.id),['fixture-tower']);
  const changedArchive:FloatingCityProfile={...profile,baseDepth:.49,depthPlates:[
    {bounds:{left:0,top:0,right:1,bottom:1},featherX:.001,featherY:.001,depth:-.49},
    {bounds:{left:.65,top:.3,right:.75,bottom:.5},featherX:.1,featherY:.1,depth:.49},
  ]};
  for(const x of [-1,0,1])for(const y of [-1,0,1])for(const [u,v] of [[0,0],[.355,.49],[.65,.3],[.7,.4],[.85,.27],[1,1]]) {
    assert.deepEqual(projectFloatingRelief(u,v,{x,y},profile),projectFloatingRelief(u,v,{x,y},changedArchive),'archived depth fields do not participate in the current projection');
  }
  assert.equal(floatingProfileFor({id:'beijing',floatingProfile:profile}),profile,'an explicit calibration takes precedence');
});

test('profile dimensions, composition and source resolution govern projection and safe detail zoom', () => {
  for(const view of [{width:1440,height:900},{width:390,height:764},{width:3840,height:2160},{width:5120,height:1440}]) {
    const layout=floatingIslandLayout(view,profile),initial=initialSkyCamera(view,.5),cap=floatingDetailMaxScale(view,profile);
    assert.equal(layout.height/layout.width,.5);
    assert.ok(Math.abs(layout.bottom-(layout.y+layout.height*.95))<1e-9);
    assert.ok(cap>=initial.scale);
    for(const landmark of floatingLandmarks(view,profile))assert.ok(landmark.scale<=cap&&landmark.scale>=initial.scale);
    const lowerResolution={...profile,sourceWidth:1024,sourceHeight:512};
    assert.ok(floatingDetailMaxScale(view,lowerResolution)<=cap);
  }
  for(const [u,v] of [[.2,.3],[.7,.4],[.92,.81]]) {
    const neutral=projectFloatingRelief(u,v,{x:0,y:0},profile);
    assert.ok(Math.abs(neutral.u-u)<1e-12&&Math.abs(neutral.v-v)<1e-12);
  }
});

test('six local sky palettes are distinct at day and night and preserve the approved Beijing colours', () => {
  const names:FloatingPalette[]=['beijing','coast','tropical','warm','violet','northern'];
  for(const daylight of [0,1])assert.equal(new Set(names.map(palette=>floatingSkyGradient(daylight,{...profile,palette}))).size,6);
  assert.equal(floatingSkyGradient(0,BEIJING_FLOATING_PROFILE),'linear-gradient(180deg,rgb(6,12,31),rgb(30,44,76) 58%,rgb(76,66,93))');
  assert.equal(floatingSkyGradient(1,BEIJING_FLOATING_PROFILE),'linear-gradient(180deg,rgb(79,139,185),rgb(179,208,223) 58%,rgb(246,220,195))');
});

test('one private GPU renderer retains its mesh and textures across camera and lighting frames', () => {
  const original=Object.getOwnPropertyDescriptor(globalThis,'document');
  let meshUploads=0,textureUploads=0,draws=0,contexts=0,releasedTextures=0;
  const uploadedBuffers:{target:number;data:Float32Array|Uint16Array}[]=[];
  const shaderSources=new Map<number,string>();
  const drawCalls:{mode:number;count:number;type:number;offset:number}[]=[];
  const listeners=new Map<string,(event:Event)=>void>();
  const flat={model:'flat',revision:'',vertexCount:0,indexCount:0};
  let failDraw=false;
  const gl=new Proxy({
    ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,TRIANGLES:4,UNSIGNED_SHORT:5123,
    getShaderParameter:()=>true,getProgramParameter:()=>true,getParameter:()=>4096,getAttribLocation:()=>0,
    createShader:(type:number)=>({type}),shaderSource:(shader:{type:number},source:string)=>{shaderSources.set(shader.type,source);},
    createProgram:()=>({}),createBuffer:()=>({}),createTexture:()=>({}),getUniformLocation:()=>({}),
    bufferData:(target:number,data:Float32Array|Uint16Array)=>{meshUploads++;uploadedBuffers.push({target,data:data.slice()});},
    texImage2D:()=>{textureUploads++;},drawElements:(mode:number,count:number,type:number,offset:number)=>{if(failDraw)throw new Error('lost draw target');draws++;drawCalls.push({mode,count,type,offset});},
    deleteTexture:()=>{releasedTextures++;},getExtension:()=>({loseContext:()=>{}}),
  } as Record<string,unknown>,{get(target,key){if(key in target)return target[key as string];return /^[A-Z_0-9]+$/.test(String(key))?1:()=>{};}});
  const canvas={width:1,height:1,getContext:()=>{contexts++;return gl;},addEventListener:(name:string,listener:(event:Event)=>void)=>{listeners.set(name,listener);},removeEventListener:(name:string)=>{listeners.delete(name);}};
  try {
    Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>canvas}});
    const renderer=createFloatingDepthRenderer(undefined,profile);
    assert.deepEqual(renderer.diagnostics(),flat,'initialization alone must not claim that a GPU frame was drawn');
    const vertices=uploadedBuffers.find(buffer=>buffer.target===34962)?.data;
    const indices=uploadedBuffers.find(buffer=>buffer.target===34963)?.data;
    assert.ok(vertices instanceof Float32Array,'inspect the actual GPU vertex upload');
    assert.ok(indices instanceof Uint16Array,'inspect the actual GPU index upload');
    assert.equal(vertices.length,12,'the renderer uploads four corners, not the former deformable grid');
    assert.deepEqual(Array.from(vertices).filter((_,index)=>index%3!==2),[0,0,1,0,0,1,1,1]);
    for(let index=2;index<vertices.length;index+=3)assert.ok(Math.abs(vertices[index]-FLOATING_CITY_PLANE_DEPTH)<1e-7,'all uploaded corners share z = 0.18');
    assert.deepEqual(Array.from(indices),[0,2,1,1,2,3],'the actual draw joins two triangles along their shared edge');
    const vertexShader=shaderSources.get(35633)?.replace(/\s+/g,'');
    assert.ok(vertexShader,'capture the vertex shader actually submitted to WebGL');
    assert.match(vertexShader,/floatw=\(focal-zz\)\/focal;/,'perspective divisor varies with rotated depth');
    assert.match(vertexShader,/gl_Position=vec4\(ndc\.x\*w,-ndc\.y\*w,0\.0,w\);/,'retain clip-space w so UV interpolation does not become affine across the diagonal');
    const context={canvas:{width:1440},drawImage:()=>{}} as unknown as CanvasRenderingContext2D;
    const images={night:{} as HTMLImageElement,day:{} as HTMLImageElement};
    for(let frame=0;frame<40;frame++) {
      assert.equal(renderer.draw(context,images,frame/40,{x:frame,y:120,width:1300,height:650},{x:frame/40,y:0},1440,900),true);
    }
    assert.equal(contexts,1);assert.equal(meshUploads,2);assert.equal(textureUploads,2);assert.equal(draws,40);
    assert.deepEqual(renderer.diagnostics(),{model:'rigid-plane',revision:'rigid-plane-v1',vertexCount:vertices.length/3,indexCount:indices.length},'diagnostics describe the actual retained buffers');
    assert.ok(drawCalls.every(call=>call.mode===4&&call.count===6&&call.type===5123&&call.offset===0),'all 40 frames draw only the retained rigid quad');
    assert.equal(canvas.width,1440);assert.equal(canvas.height,900,'target follows viewport, not magnified source width');
    renderer.draw(context,{...images,day:{} as HTMLImageElement},1,{x:0,y:0,width:9000,height:4500},{x:0,y:0},1440,900);
    assert.equal(textureUploads,3,'only a newly decoded image is uploaded');assert.equal(canvas.width,1440);
    listeners.get('webglcontextlost')!(new Event('webglcontextlost',{cancelable:true}));
    assert.deepEqual(renderer.diagnostics(),flat,'context loss clears the last successful GPU result immediately');
    assert.equal(renderer.draw(context,images,0,{x:0,y:0,width:1300,height:650},{x:0,y:0},1440,900),false);
    listeners.get('webglcontextrestored')!(new Event('webglcontextrestored'));
    assert.deepEqual(renderer.diagnostics(),flat,'restored resources need a successful draw before they are reported');
    assert.equal(renderer.draw(context,images,0,{x:0,y:0,width:1300,height:650},{x:0,y:0},1440,900),true);
    assert.deepEqual(renderer.diagnostics(),{model:'rigid-plane',revision:'rigid-plane-v1',vertexCount:4,indexCount:6});
    failDraw=true;
    assert.equal(renderer.draw(context,images,0,{x:0,y:0,width:1300,height:650},{x:0,y:0},1440,900),false);
    assert.deepEqual(renderer.diagnostics(),flat,'failed draw cannot retain stale model/revision/counts');
    renderer.dispose();assert.equal(releasedTextures,2);
    assert.deepEqual(renderer.diagnostics(),flat);assert.equal(listeners.size,0);
  } finally {if(original)Object.defineProperty(globalThis,'document',original);else Reflect.deleteProperty(globalThis,'document');}
});
