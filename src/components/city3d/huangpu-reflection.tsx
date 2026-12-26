import {useEffect,useInsertionEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {canalBoat} from './li-canal';
import {huangpuRoute} from './huangpu';
import {districts} from './districts';
import type {Light} from './city-shaders';

// Layer zero is the game view. Only waterfront objects also appear in the mirror.
const mirrorLayer=16;

// Reuse the existing GPU attributes. Only wall triangles near the river need a second index.
export function riverWalls(city:THREE.BufferGeometry,anchor?:readonly number[]) {
  const p=city.getAttribute('position'),height=city.getAttribute('aMeta'),wall=city.getAttribute('aWall');
  const ids=city.index!.array;
  const subset:number[]=[];
  for(let i=0;i<ids.length;i+=3) {
    const a=ids[i];
    if(height.getY(a)<48 || wall.getY(a)<0) continue;
    const x=p.getX(a),z=p.getZ(a);
    const nearby=anchor ? Math.abs(x-anchor[0])<260 && Math.abs(z-anchor[1])<260
      : x>0 && x<267 && z> -261 && z<30;
    if(nearby)subset.push(a,ids[i+1],ids[i+2]);
    if(subset.length>=60000)break; // cap secondary indices even in dense centres
  }
  const g=new THREE.BufferGeometry();
  for(const [name,attribute] of Object.entries(city.attributes)) g.setAttribute(name,attribute);
  g.setIndex(subset);
  return g;
}
export const waterfrontMask=1 | (1<<mirrorLayer);
const flipY=new THREE.Matrix4().makeScale(1,-1,1);
export function reflectCamera(camera:THREE.Camera,mirror:THREE.PerspectiveCamera) {
  // Invert world height and local up. Two reflections keep a right-handed view.
  camera.updateWorldMatrix(true,false);
  mirror.matrix.multiplyMatrices(flipY,camera.matrixWorld).multiply(flipY);
  mirror.matrixAutoUpdate=false;
  mirror.matrixWorldNeedsUpdate=true;
  mirror.updateMatrixWorld();
  mirror.projectionMatrix.copy(camera.projectionMatrix);
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
}

export function reflectionSize(aspect:number,compact:boolean) {
  const edge=compact?448:640;
  return [Math.round(edge*Math.min(1,aspect)),Math.round(edge/Math.max(1,aspect))].map(n=>Math.max(96,n));
}

// Keep the surface wake attached to each moving ferry, including while the mirror is cached.
export function updateFerries(ferries:THREE.Vector4[],time:number,cityId:'cn-shanghai'|'cn-huaian'='cn-shanghai') {
  const canal=cityId==='cn-huaian';
  const [cx,cz,,,yaw]=districts[cityId]!.site;
  const route=canal?canalBoat:huangpuRoute;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const count=canal?Math.min(2,ferries.length):ferries.length;
  for(let i=0;i<count;i++){
    const [x,,z,a]=route(time,i);
    ferries[i].set(cx+x*c+z*s,cz+z*c-x*s,Math.sin(a+yaw),Math.cos(a+yaw));
  }
}

export function reflectionUniforms() {
  return {
    uFerries:{value:Array.from({length:4},()=>new THREE.Vector4())},
    uMirror:{value:null as THREE.Texture|null},
    uMirrorVP:{value:new THREE.Matrix4()},
    uMirrorReady:{value:0},
  };
}

export function CityReflection({uniforms,u,compact,city,material,anchor}:{
  uniforms:ReturnType<typeof reflectionUniforms>;u:Light;compact:boolean;
  city:THREE.BufferGeometry;material:THREE.ShaderMaterial;anchor?:readonly number[];
}) {
  const walls=useMemo(()=>riverWalls(city,anchor),[city,anchor]);
  // These attributes share the main city's building buffer.
  useInsertionEffect(()=>()=>walls.dispose(),[walls]);
  const pass=useMemo(()=>{
    const camera=new THREE.PerspectiveCamera();
    camera.layers.set(mirrorLayer);
    return {camera,target:new THREE.WebGLRenderTarget(1,1,{generateMipmaps:false}),
      clear:new THREE.Color(),last:-1,disabled:false};
  },[]);
  useEffect(()=>()=>{
    uniforms.uMirrorReady.value=0;
    uniforms.uMirror.value=null;
    pass.target.dispose();
  },[pass,uniforms]);
  useFrame(({gl,camera,scene,size,clock})=>{
    if(u.uIsShanghai.value)updateFerries(uniforms.uFerries.value,u.uTime.value);
    else if(u.uDistrict.value===40)updateFerries(uniforms.uFerries.value,u.uTime.value,'cn-huaian');
    if(pass.disabled || size.height<1 || size.width<1) return;
    // The overview uses water highlights instead of a second draw of subpixel buildings.
    if(camera.position.y>420 || (!walls.index?.count && !u.uDistrict.value && !u.uHangzhou.value)){
      uniforms.uMirrorReady.value=0;
      return;
    }
    const now=clock.elapsedTime;
    // Reproject through the captured camera between updates. Wave animation stays at game speed.
    if(uniforms.uMirrorReady.value && now-pass.last<1/(compact?16:24))return;
    pass.last=now;
    const {target,camera:mirror}=pass;
    reflectCamera(camera,mirror);
    const [width,height]=reflectionSize(size.width/size.height,compact);
    target.setSize(width,height);
    const previous=gl.getRenderTarget(), alpha=gl.getClearAlpha(), auto=gl.autoClear;
    const background=scene.background,tone=u.uToneMap.value;
    gl.getClearColor(pass.clear);
    try {
      scene.background=null;
      u.uToneMap.value=0;
      gl.setRenderTarget(target);
      gl.setClearColor(0,0);
      gl.autoClear=true;
      gl.render(scene,mirror);
      uniforms.uMirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      uniforms.uMirror.value=target.texture;
      uniforms.uMirrorReady.value=1;
    } catch(error) {
      uniforms.uMirrorReady.value=0;
      uniforms.uMirror.value=null;
      pass.disabled=true;
      console.warn('[city3d] Water reflection unavailable',error);
    } finally {
      gl.setRenderTarget(previous);
      gl.autoClear=auto;
      gl.setClearColor(pass.clear,alpha);
      u.uToneMap.value=tone;
      scene.background=background;
    }
  });
  return <mesh layers-mask={1<<mirrorLayer} geometry={walls} material={material} frustumCulled={false} dispose={null}/>;
}

export const cityWaterGLSL=/* glsl */`
uniform sampler2D uMirror;
uniform vec4 uFerries[4];
uniform mat4 uMirrorVP;
uniform float uMirrorReady;

// A pair of diverging bow waves and a slower oscillating train behind each
// stern. The slopes displace both the sky and the captured reflection.
vec4 canalWakes(vec2 p,float roughness){
  vec4 result=vec4(0.);
  for(int i=0;i<2;i++){
    vec4 boat=uFerries[i];
    vec2 d=p-boat.xy;
    if(dot(d,d)>19.)continue;
    vec2 right=vec2(boat.w,-boat.z);
    float across=dot(d,right);
    float aft=-dot(d,boat.zw);
    float beam=abs(across);
    float edge=beam-.29*(aft+.71)+.069*roughness*(1.+max(0.,aft));
    float width=.086+.094*max(0.,aft);
    float amplitude=smoothstep(-.74,-.23,aft)*(1.-smoothstep(.17,3.72,aft));
    float trail=exp(-abs(edge)/width)*amplitude;
    float sideWave=cos(47.*edge+roughness*2.4+.68*sin(7.*aft-1.58*uTime));
    float stern=exp(-beam*4.8)*smoothstep(.31,.75,aft)*(1.-smoothstep(.94,3.58,aft));
    float swell=sin(21.*aft-2.73*uTime+8.*beam);
    result.xy+=trail*sideWave*(.28*sign(across)*right+.13*boat.zw)+.19*stern*swell*boat.zw;
    result.z+=trail*(.53+.82*roughness)*pow(max(0.,sideWave),4.)+.39*stern*swell*swell;
    float contact=length(vec2(across/.26,aft/.79));
    result.w+=1.-smoothstep(.78,1.33,contact);
  }
  return result;
}

vec3 riverSurface(vec3 pos,vec3 view,float dist){
  vec2 p=pos.xz;
  // Two lengths of wind wave. Resolve the short crests only in the foreground.
  vec2 along=normalize(uDiscDir.xz+vec2(.00001));
  vec2 crossWind=vec2(along.y,-along.x);
  vec2 q=vec2(dot(p,crossWind),dot(p,along));
  bool canal=uDistrict==40.;
  float proximity=canal?1.-smoothstep(45.,90.,dist):0.;
  q*=1.+.86*proximity;
  float swell=noise(q*vec2(.117,.36)+vec2(.071,.24)*uTime);
  q.y+=.82*swell;
  float wave=noise(q*vec2(.37,2.37)+vec2(.16,.68)*uTime);
  float crest=noise(q*vec2(.72,5.37)-vec2(.14,1.02)*uTime);
  if(dist<105.){
    float capillary=noise(q*vec2(2.76,18.7)+vec2(-.24,1.49)*uTime);
    crest=mix(crest,capillary,.72*(1.-smoothstep(42.,105.,dist)));
  }
  float rough=1.-smoothstep(245.,710.,dist);
  float facet=(wave-.5)*.78+(crest-.5)*.55*rough;
  float grazing=pow(1.-clamp(view.y,0.,1.),3.);
  float evening=max(uNight,uDusk);
  vec3 normal=normalize(vec3(.108*(swell-.5),1.,facet*.23));
  vec4 wakeField=vec4(0.);
  float shimmer=0.;
  if(proximity>0.){
    // Crossing ripples break the long mirror streaks. Fade the short waves
    // as they approach a pixel so they do not flicker near the horizon.
    vec2 cap=vec2(q.x+.44*q.y,q.y-.54*q.x);
    float closeWave=1.-smoothstep(.07,.34,length(fwidth(q)));
    float current=noise(cap*vec2(2.3,5.7)+vec2(-.38,.92)*uTime);
    float wavelet=noise((cap+current*.078)*vec2(5.1,16.3)+vec2(.32,-1.49)*uTime);
    float vein=sin(26.*q.y+7.*current+3.5*wave-2.03*uTime);
    wakeField=canalWakes(p,crest-.5);
    float pitch=.39*(wave-.5)+.33*(current-.5)+closeWave*(.34*(crest-.5)+.068*vein);
    float roll=.31*(swell-.5)+.35*(current-.5)+closeWave*.33*(wavelet-.5);
    vec2 slopes=crossWind*roll+along*pitch+wakeField.xy;
    normal=normalize(mix(normal,vec3(.17*slopes.x,1.,.17*slopes.y),proximity));
    facet=mix(facet,dot(slopes,along),proximity);
    crest=mix(crest,.5+dot(slopes,crossWind),proximity);
    shimmer=closeWave*pow(max(0.,vein),5.)*smoothstep(.36,.87,wavelet);
  }
  vec3 ray=reflect(-view,normal);
  vec3 deep=mix(vec3(.002,.018,.047),vec3(.015,.112,.128),uDay);
  if(canal)deep=mix(vec3(.003,.037,.053),vec3(.012,.143,.146),uDay);
  vec3 sky=skyBand(ray);
  // Sky reflection remains visible even outside the planar mirror's capture.
  vec3 water=mix(deep,sky,(.078+.43*grazing)*(.72+.28*swell));
  water*=.94+rough*(.24*swell+.86*facet);
  float glint=smoothstep(.025,.39,facet)*rough;
  vec2 eye=view.xz/max(.001,length(view.xz));
  float alignment=clamp(-dot(eye,along),0.,1.);
  float column=exp(-(1.-alignment)*105.);
  float core=exp(-(1.-alignment)*850.);
  float sun=max(uTwilight,uDay);
  float sparkle=pow(max(0.,dot(ray,uDiscDir)),181.);
  float reach=1.-smoothstep(.06,.77,abs(view.y-uDiscDir.y));
  vec3 sunPath=mix(vec3(.37,.54,.93),vec3(1.,.393,.096),sun);
  float streak=(core*.84+column*.27)*(.024+glint*.89);
  vec3 trail=sunPath*(streak*reach+1.12*sparkle)*(.35+.65*sun)*(.53+.47*rough);
  water+=trail+vec3(.024,.061,.097)*glint*rough;
  if(canal){
    // Low sunlight flashes on the crests. Hulls darken the water at contact.
    float fleck=pow(max(0.,dot(ray,uDiscDir)),615.);
    water*=.79+.22*facet;
    water+=vec3(.038,.089,.12)*shimmer;
    water+=sunPath*(.26*fleck+.72*shimmer*column+.14*glint*column);
    water+=(.092+.2*shimmer)*wakeField.z*vec3(.54,.89,1.);
    water*=1.-.58*wakeField.w;
  }
  if(uMirrorReady<.5 || dist>880.)return water;
  vec4 clip=uMirrorVP*vec4(p.x,0.,p.y,1.);
  vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
  vec2 margin=min(uv,1.-uv);
  float valid=(1.-smoothstep(465.,880.,dist))*(1.-smoothstep(.65,3.8,abs(pos.y)))*step(0.,clip.w)*smoothstep(.0,.031,min(margin.x,margin.y));
  // Sample projected linear light, keeping silhouettes legible between moving highlights.
  vec2 ripple=vec2(.01*(crest-.5)+.005*(swell-.5),.044*facet+.013*(swell-.5));
  if(canal)ripple=vec2(.015*(crest-.5),.039*facet+.004*(swell-.5));
  vec2 st=uv+ripple*(.71+.29*rough);
  vec4 mirrorSample=texture2D(uMirror,st);
  vec2 footprint=vec2(.0027*facet,.005+.019*abs(facet))*rough;
  if(canal)footprint*=.56;
  vec4 halo=(texture2D(uMirror,st+footprint)+texture2D(uMirror,st-footprint))*.5;
  vec4 reflected=mix(mirrorSample,halo,canal?.27:.37);
  float weight=valid*(.73+.24*grazing);
  water*=1.-weight*reflected.a;
  water+=weight*reflected.rgb*(.69+.29*grazing+.25*facet);
  water+=valid*evening*halo.rgb*(.095+.51*glint);
  vec2 spread=vec2(.009*(wave-.5),.03+.062*abs(facet));
  vec3 scatter=texture2D(uMirror,st+spread).rgb+texture2D(uMirror,st-spread).rgb;
  water+=scatter*valid*evening*(.026+.44*glint);
  if(canal){
    // Catch the gold from the quay lamps selectively on moving wave tips.
    vec3 lamps=max(halo.rgb-.31*halo.bgr,vec3(0.));
    water+=lamps*vec3(.92,.52,.21)*valid*evening*(.047+.73*shimmer);
    water+=valid*vec3(.024,.051,.057)*wakeField.z;
  }
  if(uIsShanghai>.5) for(int i=0;i<4;i++){
    vec4 boat=uFerries[i];
    vec2 delta=p-boat.xy;
    float aft=-dot(delta,boat.zw);
    if(aft< -2.7 || aft>17. || dot(delta,delta)>330.) continue;
    float width=abs(dot(delta,vec2(boat.w,-boat.z)));
    float ridge=abs(width-.92-.25*aft+.46*facet);
    float wake=1.-smoothstep(.04,.54+aft*.019,ridge);
    float foam=exp(-width*.99)*smoothstep(2.1,4.4,aft);
    float fade=smoothstep(-2.7,.8,aft)*(1.-smoothstep(2.,17.,aft));
    water+=vec3(.21,.38,.44)*(wake*.57+foam)*fade*rough*(.31+.72*facet+.21*swell);
  }
  return water;
}

`;
