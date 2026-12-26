import { shadowUniforms } from './city-shadows';
import { airGLSL } from './city-sky';
import { SKY_FIELD_SIZE, skyField } from '../../lib/sky-field';
import * as THREE from 'three';
import { MAX_LANTERN_LIGHTS } from './city-lanterns';

/** Shared lighting state, recomputed from the hour each frame. */
export type Light = ReturnType<typeof makeUniforms>;

export function makeUniforms() {
  const clouds = new THREE.DataTexture(skyField(), SKY_FIELD_SIZE, SKY_FIELD_SIZE, THREE.RedFormat);
  clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping;
  clouds.magFilter = THREE.LinearFilter;
  clouds.minFilter = THREE.LinearMipmapLinearFilter;
  clouds.generateMipmaps = true;
  clouds.needsUpdate = true;
  return {
    ...shadowUniforms(),
    uCloudMap: { value: clouds },
    uDiscDir: { value: new THREE.Vector3(0,1,0) }, uTwilight: { value: 0 },
    uGrain: { value: null as THREE.DataTexture | null }, uGrainReady: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uSunI: { value: 1 },
    uAmbTop: { value: new THREE.Color() }, uAmbBottom: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uDay: { value: 1 }, uNight: { value: 0 }, uDusk: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 },
    uFogColor: { value: new THREE.Color() }, uFogNear: { value: 1000 }, uFogFar: { value: 3600 },
    // Hovering lanterns (xyz, intensity) and how far their light reaches.
    uLanterns: { value: Array.from({ length: MAX_LANTERN_LIGHTS }, () => new THREE.Vector4(0,0,0,0)) }, uLanternReach: { value: 60 },
    uIsShanghai: { value: 0 }, uDistrict: { value: 0 }, uHangzhou: { value: 0 },
    // 1 = single-pass inline ACES Filmic + sRGB (smooth mode, no EffectComposer); 0 = postprocessing pipeline handles tonemapping.
    uToneMap: { value: 0 },
  };
}

const fogGLSL = /* glsl */`float fogAmount(float d){ return smoothstep(uFogNear, uFogFar, d); }`;

export const commonUniformsGLSL = /* glsl */`
uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunI; uniform vec3 uAmbTop; uniform vec3 uAmbBottom;
uniform vec3 uZenith; uniform vec3 uHorizon; uniform float uDay; uniform float uNight; uniform float uDusk; uniform float uLit; uniform float uTime;
uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
uniform vec4 uLanterns[${MAX_LANTERN_LIGHTS}]; uniform float uLanternReach; uniform float uIsShanghai; uniform float uDistrict; uniform float uHangzhou; uniform float uToneMap;
vec3 finishColor(vec3 col){
  if (uToneMap < .5) return col;
  vec3 c = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  return pow(c, vec3(1.0 / 2.2));
}
vec3 lanternLight(vec3 p, vec3 n){
  if (uNight < 0.02 && uDusk < 0.05) return vec3(0.0);
  vec3 sum = vec3(0.0);
  float invR2 = 1.0 / (uLanternReach * uLanternReach);
  for (int i = 0; i < ${MAX_LANTERN_LIGHTS}; i++) {
    vec4 l = uLanterns[i]; if (l.w <= 0.0) continue;
    vec3 d = l.xyz - p; float r2 = dot(d, d) * invR2;
    if (r2 > 5.5) continue;
    sum += vec3(1.0, .62, .32) * l.w * exp(-r2) * (.35 + .65 * max(dot(n, normalize(d)), 0.0));
  }
  return sum;
}
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
${fogGLSL}
${airGLSL}`;
