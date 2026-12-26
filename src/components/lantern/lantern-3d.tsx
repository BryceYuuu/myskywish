'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANTERN_COLORS, type LanternColor } from '@/lib/lantern-colors';
import { deviceTier } from '@/lib/device-tier';

export interface Lantern3DProps {
  color?: LanternColor;
  /** 0 = unlit paper, 1 = fully lit. Animated smoothly towards the target. */
  lit?: number;
  /** Start the rise-and-leave animation; onLaunched fires when it has left the frame. */
  launching?: boolean;
  onLaunched?: () => void;
  /** Distant rising lanterns behind the hero lantern. */
  ambient?: number;
  reducedMotion?: boolean;
  className?: string;
}

// Sky-lantern silhouette, bottom opening → closed crown.
const PROFILE = [[.33, -.62], [.4, -.42], [.48, -.1], [.53, .2], [.53, .46], [.48, .66], [.38, .82], [.22, .92], [.08, .955], [0, .96]] as const;
export const Y_MIN = -.62, Y_MAX = .96;
export const SMOOTH_PROFILE = new THREE.SplineCurve(PROFILE.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(56);

export const paperVertex = /* glsl */`
varying vec3 vLocal; varying vec3 vNormalV; varying vec3 vViewPos;
void main(){
  vLocal = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;

export const paperFragment = /* glsl */`
uniform vec3 uPaper; uniform vec3 uLight; uniform vec3 uShade; uniform vec3 uRib;
uniform float uLit; uniform float uTime; uniform float uSeed;
uniform float uFestive;
varying vec3 vLocal; varying vec3 vNormalV; varying vec3 vViewPos;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  float h = clamp((vLocal.y - ${Y_MIN.toFixed(2)}) / ${(Y_MAX - Y_MIN).toFixed(2)}, 0.0, 1.0);
  float ang = atan(vLocal.z, vLocal.x);
  float seam = abs(fract(ang / 6.28318 * 10.0) - 0.5);
  float rib = smoothstep(0.468, 0.497, seam) * smoothstep(0.98, 0.9, h);
  float hb = fract(h * 4.0); float band = 1.0 - smoothstep(0.006, 0.02, min(hb, 1.0 - hb));
  band *= step(0.12, h) * step(h, 0.9);
  float fiber = noise(vec2(ang * 9.0, h * 36.0)) * 0.6 + noise(vec2(ang * 31.0, h * 120.0)) * 0.4;
  float flicker = 0.86 + 0.08 * sin(uTime * 7.3 + uSeed) + 0.05 * sin(uTime * 12.7 + uSeed * 2.1) + 0.03 * sin(uTime * 23.0);
  float facing = abs(dot(normalize(vNormalV), normalize(-vViewPos)));
  float edge = 1.0 - facing;
  bool inside = !gl_FrontFacing;
  float g = uLit * flicker;
  float vertical = pow(1.0 - h, 1.4);
  float center = pow(facing, 0.8);
  vec3 unlit = (uShade * 0.1 + uPaper * 0.035) * (0.7 + 0.3 * center) + vec3(0.32, 0.4, 0.75) * 0.16 * pow(edge, 2.5);
  vec3 paperLit = mix(uLight, uPaper, 0.3);
  float I = g * (0.22 + 0.95 * pow(1.0 - h, 1.6)) * (0.62 + 0.38 * center) * (1.0 - 0.45 * pow(edge, 2.0));
  vec3 tint = mix(vec3(0.95, 0.4, 0.14), vec3(1.0, 0.64, 0.3), vertical);
  vec3 lit = paperLit * tint * I * 1.45;
  lit += vec3(1.0, 0.8, 0.5) * g * 0.28 * smoothstep(0.38, 0.0, h) * center;
  if (inside) lit += vec3(1.0, 0.5, 0.2) * g * 0.12;
  float litMix = smoothstep(0.0, 0.6, uLit);
  vec3 col = mix(unlit, lit, litMix);
  col *= 1.0 + (fiber - 0.5) * (0.12 + 0.3 * litMix);
  vec3 ribCol = uRib * (0.55 + 0.5 * uLit);
  col = mix(col, ribCol, clamp(rib * 0.7 + band * 0.32, 0.0, 1.0));
  if (uFestive > 0.5) {
    // Champagne-gold collar bands & embossed 6-fold snow-crystal medallions
    float topTrim = 1.0 - smoothstep(0.008, 0.022, abs(h - 0.83));
    float botTrim = 1.0 - smoothstep(0.008, 0.022, abs(h - 0.16));
    float dotTrim = (1.0 - smoothstep(0.006, 0.015, abs(h - 0.785))) * smoothstep(0.35, 0.75, sin(ang * 24.0));
    vec2 cell = vec2((fract(ang / 6.28318 * 5.0 + 0.5) - 0.5) * 1.45, (h - 0.5) * 2.75);
    float r = length(cell);
    float a = atan(cell.y, cell.x);
    float rays = pow(abs(cos(a * 3.0)), 14.0) * smoothstep(0.42, 0.04, r);
    float hub = smoothstep(0.11, 0.03, r);
    float frostRing = (1.0 - smoothstep(0.014, 0.032, abs(r - 0.23))) * smoothstep(0.2, 0.8, abs(cos(a * 3.0)));
    float snowMotif = clamp(rays * 0.85 + hub + frostRing * 0.65, 0.0, 1.0) * smoothstep(0.22, 0.34, h) * smoothstep(0.78, 0.66, h);
    float foil = clamp(topTrim * 0.85 + botTrim * 0.85 + dotTrim * 0.55 + snowMotif * 0.92, 0.0, 1.0);
    float sheen = 0.78 + 0.22 * sin(ang * 2.0 + uTime * 1.4 + uSeed);
    vec3 goldFoil = mix(vec3(0.86, 0.68, 0.36), vec3(1.0, 0.92, 0.68), litMix * 0.75 + center * 0.25) * sheen;
    col = mix(col, goldFoil * (0.42 + 0.82 * g), foil * 0.78);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function radialTexture(stops: [number, string][]) {
  const size = 128, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function flameTexture() {
  const w = 64, h = 128, canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(w / 2, h * .7, 2, w / 2, h * .62, h * .5);
  g.addColorStop(0, 'rgba(255,253,235,1)'); g.addColorStop(.25, 'rgba(255,226,150,.95)');
  g.addColorStop(.55, 'rgba(255,160,70,.55)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(w / 2, 4);
  ctx.bezierCurveTo(w * .95, h * .5, w * .9, h * .95, w / 2, h - 4);
  ctx.bezierCurveTo(w * .1, h * .95, w * .05, h * .5, w / 2, 4); ctx.fill();
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function HeroLantern({ color = 'amber', lit = 1, launching = false, onLaunched, reducedMotion = false }: Lantern3DProps) {
  const group = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Sprite>(null);
  const halo = useRef<THREE.Sprite>(null);
  const litNow = useRef(lit);
  const launchStart = useRef<number | null>(null);
  const done = useRef(false);
  const palette = LANTERN_COLORS[color];
  const geometry = useMemo(() => new THREE.LatheGeometry(SMOOTH_PROFILE, 96), []);
  const uniforms = useMemo(() => ({
    uPaper: { value: new THREE.Color(palette.paper[2]) }, uLight: { value: new THREE.Color(palette.light[0]) }, uShade: { value: new THREE.Color(palette.shade) }, uRib: { value: new THREE.Color(palette.rib) },
    uLit: { value: lit }, uTime: { value: 0 }, uSeed: { value: Math.random() * 10 }, uFestive: { value: color === 'christmas' ? 1 : 0 },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  const target = useMemo(() => ({ paper: new THREE.Color(palette.paper[2]), light: new THREE.Color(palette.light[0]), shade: new THREE.Color(palette.shade), rib: new THREE.Color(palette.rib) }), [palette]);
  const textures = useMemo(() => ({
    flame: flameTexture(),
    halo: radialTexture([[0, 'rgba(255,200,130,1)'], [.3, 'rgba(255,165,85,.55)'], [.6, 'rgba(240,130,60,.16)'], [1, 'rgba(230,120,60,0)']]),
  }), []);
  useEffect(() => { if (!launching) { launchStart.current = null; done.current = false; } }, [launching]);
  useEffect(() => () => { geometry.dispose(); textures.flame.dispose(); textures.halo.dispose(); }, [geometry, textures]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-delta * 3.2);
    uniforms.uPaper.value.lerp(target.paper, k); uniforms.uLight.value.lerp(target.light, k);
    uniforms.uShade.value.lerp(target.shade, k); uniforms.uRib.value.lerp(target.rib, k);
    uniforms.uFestive.value = color === 'christmas' ? 1 : 0;
    litNow.current += ((launching ? 1.15 : lit) - litNow.current) * (1 - Math.exp(-delta * 2.4));
    uniforms.uLit.value = Math.min(1, litNow.current); uniforms.uTime.value = t;
    const g = group.current; if (!g) return;
    let rise = 0, fade = 1;
    if (launching) {
      launchStart.current ??= t;
      const p = Math.min(1, (t - launchStart.current) / (reducedMotion ? 1.2 : 3.6));
      if (reducedMotion) fade = 1 - p; else rise = p * p * (3 - 2 * p) * 3.4 + p * p * 1.2;
      if (p >= 1 && !done.current) { done.current = true; onLaunched?.(); }
    }
    const bob = reducedMotion ? 0 : Math.sin(t * .9) * .045;
    g.position.y = bob + rise;
    g.scale.setScalar(Math.max(.001, (1 - Math.min(rise, 3.4) * .16) * fade));
    if (!reducedMotion) {
      g.rotation.z = Math.sin(t * .63) * .035 + state.pointer.x * -.05;
      g.rotation.x = -.16 + state.pointer.y * .06;
      g.rotation.y += delta * .12;
    }
    const f = .88 + Math.sin(t * 9.1) * .07 + Math.sin(t * 15.3) * .05;
    const lv = Math.min(1, litNow.current);
    flame.current?.scale.set(.13 * lv * f, .22 * lv * (f * 1.1), 1);
    if (halo.current) { halo.current.scale.setScalar(3.2 * (.35 + lv * .65) * (.97 + f * .03)); (halo.current.material as THREE.SpriteMaterial).opacity = .8 * lv * fade; }
  });

  return <group ref={group} rotation={[-.16, 0, 0]}>
    <sprite ref={halo} position={[0, .05, -.2]} renderOrder={-1}>
      <spriteMaterial map={textures.halo} color={palette.halo} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
    </sprite>
    <mesh geometry={geometry}>
      <shaderMaterial vertexShader={paperVertex} fragmentShader={paperFragment} uniforms={uniforms} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, Y_MIN, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.33, .009, 8, 64]} /><meshBasicMaterial color={color === 'christmas' ? '#c99b4f' : '#4a3020'} /></mesh>
    <mesh position={[0, Y_MIN, 0]}><boxGeometry args={[.66, .008, .008]} /><meshBasicMaterial color={color === 'christmas' ? '#c99b4f' : '#4a3020'} /></mesh>
    <mesh position={[0, Y_MIN, 0]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[.66, .008, .008]} /><meshBasicMaterial color={color === 'christmas' ? '#c99b4f' : '#4a3020'} /></mesh>
    <mesh position={[0, Y_MIN, 0]}><cylinderGeometry args={[.065, .07, .035, 20]} /><meshBasicMaterial color="#ffcf86" /></mesh>
    <sprite ref={flame} position={[0, Y_MIN + .1, 0]}>
      <spriteMaterial map={textures.flame} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
    </sprite>
  </group>;
}

const ambientVertex = /* glsl */`
attribute float aSpeed; attribute float aSize; attribute float aPhase;
uniform float uTime; varying float vAlpha;
void main(){
  vec3 p = position;
  float range = 7.0;
  p.y = mod(p.y + uTime * aSpeed + 3.5, range) - 3.5;
  p.x += sin(uTime * 0.3 + aPhase) * 0.12;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * (260.0 / -mv.z);
  vAlpha = smoothstep(-3.5, -2.2, p.y) * smoothstep(3.5, 2.0, p.y) * (0.75 + 0.25 * sin(uTime * 3.0 + aPhase * 7.0));
  gl_Position = projectionMatrix * mv;
}`;
const ambientFragment = /* glsl */`
varying float vAlpha;
void main(){
  vec2 c = gl_PointCoord - 0.5; float d = length(c);
  float core = smoothstep(0.16, 0.0, d); float glow = smoothstep(0.5, 0.0, d);
  vec3 col = mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.9, 0.7), core);
  gl_FragColor = vec4(col, (glow * 0.35 + core * 0.9) * vAlpha);
}`;

function AmbientLanterns({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3), speed = new Float32Array(count), size = new Float32Array(count), phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - .5) * 9; pos[i * 3 + 1] = (Math.random() - .5) * 7; pos[i * 3 + 2] = -2 - Math.random() * 6;
      speed[i] = .05 + Math.random() * .12; size[i] = .9 + Math.random() * 1.8; phase[i] = Math.random() * 6.28;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((state) => { if (material.current && !reducedMotion) material.current.uniforms.uTime.value = state.clock.elapsedTime; });
  return <points geometry={geometry}>
    <shaderMaterial ref={material} vertexShader={ambientVertex} fragmentShader={ambientFragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
  </points>;
}

export default function Lantern3D(props: Lantern3DProps) {
  const { ambient = 0, reducedMotion = false, className } = props;
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [low] = useState(() => deviceTier() === 'low');
  useEffect(() => {
    const el = host.current; if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={host} className={className} data-testid="lantern-3d">
    <Canvas frameloop={visible ? 'always' : 'never'} dpr={low ? 1 : [1, 2]} gl={{ alpha: true, antialias: true }} camera={{ position: [0, .08, 4.8], fov: 34 }}>
      {ambient > 0 && <AmbientLanterns count={low ? Math.ceil(ambient / 2) : ambient} reducedMotion={reducedMotion} />}
      <HeroLantern {...props} />
    </Canvas>
  </div>;
}
