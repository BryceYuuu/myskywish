import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from './city-shaders';
import { COMPACT_ROOF_LIMIT, ROOF_STRIDE } from './roof-sites';

/** The same five rings form a sloped roof or a flat deck with a recessed upper storey.
 * The two instance attributes are views into the transferred worker array. */
export function roofGeometry(data: Float32Array, compact = false) {
  const count = data.length / ROOF_STRIDE;
  const g = new THREE.InstancedBufferGeometry();
  const vertices: number[] = [], indices: number[] = [];
  for (let level = 0; level < 5; level++) {
    vertices.push(-1, level, -1, -1, level, 1, 1, level, 1, 1, level, -1);
    if (level === 4) break;
    for (let i = 0; i < 4; i++) {
      const a = 4 * level + i, b = 4 * level + (i + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  indices.push(16, 17, 18, 16, 18, 19);
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.instanceCount = compact ? Math.min(count, COMPACT_ROOF_LIMIT) : count;
  const length = g.instanceCount * 4;
  g.setAttribute('aSite', new THREE.InstancedBufferAttribute(data.subarray(0, length), 4));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(data.subarray(count * 4, count * 4 + length), 4));
  return g;
}

const vertexShader = /* glsl */`
attribute vec4 aSite, aSize;
varying vec3 vWorld, vInfo;
varying vec2 vLocal;
varying float vDepth;
void main(){
  float kind=floor(aSize.w), rise=fract(aSize.w), level=position.y, tint=aSite.w;
  float width=length(aSize.xy);
  vec2 axis=aSize.xy/width;
  vec2 corner=position.xz;
  float y=level<.5?-.016:.071;
  if(kind==1.){
    // Tiled eave, sloped planes and a narrow raised ridge.
    vec2 ridge=vec2(max(.12,1.-aSize.z/width*.88),.044);
    if(level>1.5){ corner*=ridge; y=rise; }
    if(level>2.5){ corner*=.92; y+=.024; }
    if(level>3.5){ corner.y*=.55; y+=.021; }
  }else if(kind==5.){
    // Double-pitch roof, steep lower plane and a raised zinc ridge.
    if(level>1.5){corner*=vec2(.87,.65); y=rise*.64;}
    if(level>2.5){corner*=vec2(.87,.105); y=rise;}
    if(level>3.5){corner*=vec2(.99,.58); y+=.044;}
  }else if(kind==6.){
    // Recessed terrace with a raised daylight monitor on a metal curb.
    if(level>1.5) corner*=vec2(.32+tint*.36,.52);
    if(level>2.5) y=rise*.73;
    if(level>3.5){corner*=vec2(.87,.76);y=rise;}
  }else if(kind==4.){
    // Set-back glass lantern, capped by a slightly projecting metal cornice.
    // Reuse the same five rings and per-roof attributes as the regular roofs.
    vec2 footprint=vec2(.62+.22*tint,.83-.31*tint);
    if(level>1.5) corner*=footprint;
    if(level>2.5) y=rise*(level>3.5?1.:.88);
    if(level>3.5) corner*=1.074;
  }else if(level>1.5){
    bool high=kind==2.;
    vec2 scale=high?vec2(.7,.75):vec2(.24+.25*tint,.39);
    if(kind==3.) scale=vec2(.19,.29);
    if(level>3.5) scale*=high?.77:.91;
    corner*=scale;
    if(kind==3.) corner+=vec2(.41,-.32);
    if(level>2.5) y=rise*(level>3.5?1.:.79);
  }
  vLocal=corner*vec2(width,aSize.z);
  vWorld=aSite.xyz+vec3(axis.x,0.,axis.y)*vLocal.x+vec3(-axis.y,0.,axis.x)*vLocal.y+vec3(0.,y,0.);
  vInfo=vec3(tint,kind,level);
  vec4 mv=viewMatrix*vec4(vWorld,1.);
  vDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}`;

const fragmentShader = /* glsl */`
${commonUniformsGLSL}
uniform vec3 uLandmarkWarm, uLandmarkCool, uRoof0, uRoof2;
varying vec3 vWorld, vInfo;
varying vec2 vLocal;
varying float vDepth;
void main(){
  vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  float tint=vInfo.x, kind=floor(vInfo.y+.5), level=vInfo.z;
  float hip=1.-abs(sign(kind-1.)), office=1.-abs(sign(kind-2.));
  if(kind==5.) hip=1.;
  float sun=max(0.,dot(n,uSunDir)), face=.5+.5*dot(n,vec3(-.81,.19,-.51));
  float night=max(uNight,uDusk*.86);
  vec3 deck=mix(uRoof0,uRoof2,tint)*(.49+.34*tint);
  vec3 tiles=mix(vec3(.047,.09,.118),vec3(.31,.102,.056),smoothstep(.39,.5,tint));
  vec3 coat=mix(mix(deck,vec3(.092,.149,.204),office),tiles,hip);
  float seam=abs(fract(vLocal.x*3.6)-.5);
  float ribs=smoothstep(.34,.49,seam)*(1.-smoothstep(.08,.48,fwidth(vLocal.x)*3.6));
  float shade=mix(.55,1.,smoothstep(1.99,2.45,level));
  coat*=mix(shade,1.-.23*ribs,hip);
  vec3 color=coat*(vec3(.22,.27,.37)*(.61+.51*face)+uSunColor*sun*uSunI*.69)*(1.-.81*night);
  color+=vec3(.006,.012,.024)*(.65+.72*face);
  float band=1.-smoothstep(.11,.26,abs(level-2.76));
  vec3 trim=mix(uLandmarkCool,uLandmarkWarm,step(.67,tint));
  color+=trim*office*(.12+.44*band)*night;
  // Filter the vertical louvres before they become subpixel on a distant roof.
  float along=(vLocal.x+vLocal.y)*4.;
  float spacing=fwidth(along);
  if(kind==4.){
    float fins=smoothstep(.29,.48,abs(fract(along)-.5))*(1.-smoothstep(.14,.52,spacing));
    float glass=smoothstep(1.99,2.12,level)*(1.-smoothstep(2.91,3.02,level));
    float lip=1.-smoothstep(.06,.27,abs(level-3.3));
    vec3 sky=mix(vec3(.09,.22,.32),uSunColor,.22*sun);
    color=mix(color,sky*(.4+.6*face)*(1.-.84*night),glass*(1.-fins));
    color+=trim*(night*(.29*glass*(1.-fins)+.58*lip)+.14*sun*(fins*glass+lip));
  }
  if(kind>=5.){

    float t=abs(fract(along*.28)-.5);
    float bars=smoothstep(.34,.48,t)*(1.-smoothstep(.3,1.6,spacing));
    float curb=smoothstep(1.96,2.08,level)*(1.-smoothstep(2.86,3.,level));
    if(kind==5.){
      float slate=smoothstep(.36,.45,fract(level*6.))*(1.-smoothstep(.04,.21,fwidth(level)));
      color*=1.-.21*slate;
      color+=trim*night*curb*bars*.26;
      color+=vec3(.19,.17,.14)*smoothstep(2.98,3.1,level)*(.3+sun);
    }else{
      vec3 glazing=mix(vec3(.038,.092,.148),uSunColor,.31*sun)+trim*night*.35;
      color=mix(color,glazing,(1.-bars)*smoothstep(2.,2.24,level));
      color+=vec3(.11,.13,.14)*curb*bars*(.5+sun);
      color+=trim*night*.21*(1.-smoothstep(.025,.14,abs(level-3.)));
    }
  }
  float eave=1.-smoothstep(.17,.47,abs(level-.62));
  color+=uLandmarkWarm*night*eave*(.085+.19*tint)*(1.-office);
  gl_FragColor=vec4(finishColor(cityAir(color,vWorld,vDepth)),1.);
}`;

export function roofMaterial(u: Light, palette: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...u, ...palette } });
}
