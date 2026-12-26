import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Light } from './city-shaders';

export const shadowLayer = 17;
export const castMask = 1 | (1 << shadowLayer);

export function shadowSize(compact: boolean) {
  return compact ? 320 : 512;
}

// Project into world XZ with the height above the local ground as the depth.
// MAX blending keeps the uppermost surface. No depth buffer, normals or mipmaps.
export function shadowMaterial(u: Light) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uShadowOrigin: u.uShadowOrigin, uShadowSlope: u.uShadowSlope,
      uShadowRadius: u.uShadowRadius, uHangzhou: u.uHangzhou,
    },
    vertexShader: /* glsl */`
      uniform vec3 uShadowOrigin;
      uniform vec2 uShadowSlope;
      uniform float uShadowRadius,uHangzhou;
      attribute vec4 ink;
      varying float vHeight;
      void main(){
        vec3 local=(modelMatrix*vec4(position,1.)).xyz-uShadowOrigin;
        vec2 uv=(local.xz+local.y*uShadowSlope)/uShadowRadius;
        vHeight=(local.y+16.)/96.;
        gl_Position=vec4(uv,0.,1.);
        // Animated cabins and the canal surface must not cast frozen silhouettes.
        if(uHangzhou<.5 && ((ink.w>=32. && ink.w<96.) || ink.w==7.)) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: /* glsl */`
      varying float vHeight;
      void main(){ gl_FragColor=vec4(vHeight,0.,0.,1.); }`,
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, toneMapped: false,
  });
  // Extruded map buildings have no landmark paint attribute.
  Object.assign(material.defaultAttributeValues,{ink:[0,0,0,0]});
  return material;
}

export function shadowUniforms() {
  return {
    uShadowMap: { value: null as THREE.Texture | null },
    uShadowReady: { value: 0 },
    uShadowOrigin: { value: new THREE.Vector3() },
    uShadowSlope: { value: new THREE.Vector2() },
    uShadowRadius: { value: 1 },
  };
}

export function setShadowProjection(u: Light, origin: THREE.Vector3, radius: number) {
  const dir = u.uSunDir.value;
  u.uShadowOrigin.value.copy(origin);
  u.uShadowRadius.value = radius;
  u.uShadowSlope.value.set(-dir.x,-dir.z).divideScalar(Math.max(.29,dir.y));
}

export const shadowGLSL = /* glsl */`
uniform sampler2D uShadowMap;
uniform float uShadowReady, uShadowRadius;
uniform vec2 uShadowSlope;
uniform vec3 uShadowOrigin;
float compareCaster(vec2 uv,float y){
  float height=texture2D(uShadowMap,uv).r*96.-16.;
  return smoothstep(.46,1.52,height-y);
}
float cityShadow(vec3 world){
  if(uShadowReady<.5) return 0.;
  vec3 p=world-uShadowOrigin;
  vec2 q=(p.xz+p.y*uShadowSlope)/uShadowRadius;
  float limit=max(abs(q.x),abs(q.y));
  if(limit>=1.) return 0.;
  vec2 uv=q*.5+.5;
  float shade=compareCaster(uv,p.y);
  #ifdef SOFT_GROUND
    // Filter comparisons instead of averaging building heights across roof edges.
    vec2 tap=vec2(.83/float(textureSize(uShadowMap,0).x),0.);
    shade=.28*shade+.18*(compareCaster(uv-tap,p.y)+compareCaster(uv+tap,p.y)
      +compareCaster(uv-tap.yx,p.y)+compareCaster(uv+tap.yx,p.y));
  #endif
  return shade*(1.-smoothstep(.82,1.,limit))*clamp(uSunI*1.56,0.,1.);
}
`;

export function needsShadowUpdate(u:Light, previousSun:THREE.Vector3, elapsed:number){
  if(u.uSunI.value<.02) return false;
  if(!u.uShadowReady.value) return true;
  return elapsed>=.22 && previousSun.distanceToSquared(u.uSunDir.value)>.0004;
}

// The camera selects casters by layer. Its projection is replaced by the light-space
// vertex shader, and its wide frustum includes buildings outside the receiving area.
export function CityShadows({ u, origin, radius, compact, fill }: {
  u: Light; origin: THREE.Vector3; radius: number; compact: boolean; fill: boolean;
}) {
  const pass = useMemo(() => {
    const edge = shadowSize(compact);
    const target = new THREE.WebGLRenderTarget(edge,edge,{
      format: THREE.RedFormat, type: THREE.UnsignedByteType,
      depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    const camera = new THREE.OrthographicCamera(-1500,1500,1500,-1500,.1,4000);
    camera.position.y=1800;
    camera.up.set(0,0,-1);
    camera.lookAt(0,0,0);
    camera.layers.set(shadowLayer);
    return { target, camera, material: shadowMaterial(u), clear: new THREE.Color(),
      sun: new THREE.Vector3(), last: -Infinity, disabled: false };
  },[compact,u]);
  useEffect(() => () => {
    pass.material.dispose();
    pass.target.dispose();
    u.uShadowMap.value=null;
    u.uShadowReady.value=0;
  },[pass,u]);
  useEffect(()=>{ u.uShadowReady.value=0; },[u,origin,radius,fill]);
  useFrame(({ gl,scene,clock }) => {
    if(pass.disabled) return;
    if(u.uSunI.value<.02) { u.uShadowReady.value=0; return; }
    if(!needsShadowUpdate(u,pass.sun,clock.elapsedTime-pass.last)) return;
    const previous=gl.getRenderTarget(), alpha=gl.getClearAlpha(), auto=gl.autoClear;
    const background=scene.background, override=scene.overrideMaterial;
    gl.getClearColor(pass.clear);
    try {
      setShadowProjection(u,origin,radius);
      scene.background=null;
      scene.overrideMaterial=pass.material;
      gl.setRenderTarget(pass.target);
      gl.autoClear=true;
      gl.setClearColor(0,0);
      gl.render(scene,pass.camera);
      u.uShadowMap.value=pass.target.texture;
      u.uShadowReady.value=1;
      pass.sun.copy(u.uSunDir.value);
      pass.last=clock.elapsedTime;
    } catch(error) {
      pass.disabled=true;
      u.uShadowReady.value=0;
      u.uShadowMap.value=null;
      console.warn('[city3d] Building shadows unavailable',error);
    } finally {
      gl.setRenderTarget(previous);
      gl.autoClear=auto;
      gl.setClearColor(pass.clear,alpha);
      scene.background=background;
      scene.overrideMaterial=override;
    }
  });
  return null;
}
