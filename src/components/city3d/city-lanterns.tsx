'use client';
import { isGreetingId } from '@/lib/holiday/greetings';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Light } from './city-shaders';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LANTERN_COLORS, LANTERN_COLOR_IDS, type LanternColor } from '@/lib/lantern-colors';
import { burnerPower, cityPaperFragment, paperEnvelope } from './living/lantern-light';
import { SMOOTH_PROFILE, Y_MIN } from '@/components/lantern/lantern-3d';
import { cityHash, type CityFile, type Terrain } from './city-data';
import { riverLights } from './nanjing/river';

/** How many lanterns the ground and building shaders can take light from. */
export const MAX_LANTERN_LIGHTS = 6;

/** One wish waiting for its turn in the sky. Real wishes carry their id and a title for the hover tip. */
export type SkyWish = { x: number; z: number; base: number; color: LanternColor; heat: number; id?: string; title?: string; own?: boolean };

const textHash = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/**
 * Real wishes only record their city, so each one gets a stable rooftop picked from its id:
 * the same wish always rises from the same place, and nothing hints at where its author lives.
 */
export function realWishes(ideas: { id: string; title: string; body: string; lanternColor?: LanternColor; supports: number; own?: boolean }[], file: CityFile, terrain: Terrain): SkyWish[] {
  const roofs = file.buildings.filter(b => !b.f);
  const top = Math.max(1, ...ideas.map(i => i.supports));
  return ideas.map(idea => {
    if (isGreetingId(idea.id)) return { id: idea.id, title: idea.body, color: 'christmas' as const, heat: .78, x: 0, z: 0, base: 0 };
    const b = roofs[Math.floor(textHash(idea.id) * roofs.length)];
    const x = b.p[0] / 100, z = b.p[1] / 100;
    return { x, z, base: terrain.at(x, z) + b.h / 10 + 2, color: idea.lanternColor ?? 'amber', heat: .35 + .65 * Math.sqrt(idea.supports / top),
      id: idea.id, title: (idea.title || idea.body).slice(0, 40), own: idea.own };
  });
}

/**
 * Endless release queue. Real wishes would come from the API (newest and most-liked first, then a
 * rotating sample); the prototype fills it with illustrative wishes placed on real rooftops and landmarks.
 */
export function illustrativeWishes(file: CityFile, terrain: Terrain, total = 600): SkyWish[] {
  const roofs = file.buildings.filter(b => !b.f);
  const landmarks = file.labels.map(l => ({ x: l.x / 10, z: l.z / 10, top: l.h / 10 }));
  return Array.from({ length: total }, (_, i) => {
    let x: number, z: number, top: number;
    if (cityHash(i * 1.3 + .7) < .18 && landmarks.length) {
      const l = landmarks[Math.floor(cityHash(i * 2.9) * landmarks.length)];
      x = l.x + (cityHash(i * 4.1) - .5) * 30; z = l.z + (cityHash(i * 5.3) - .5) * 30; top = l.top;
    } else {
      const b = roofs[Math.floor(cityHash(i * 3.7 + .1) * roofs.length)];
      x = b.p[0] / 100; z = b.p[1] / 100; top = b.h / 10;
    }
    return { x, z, base: terrain.at(x, z) + top + 2, color: LANTERN_COLOR_IDS[Math.floor(cityHash(i * 6.1) * LANTERN_COLOR_IDS.length)], heat: cityHash(i * 7.7) };
  });
}

const PALETTE_COUNT = LANTERN_COLOR_IDS.length;
const CHRISTMAS_PALETTE_INDEX = LANTERN_COLOR_IDS.indexOf('christmas');
const instancedPaperVertex = /* glsl */`
attribute float aPalette; attribute float aLit; attribute float aSeed;
uniform vec3 uPapers[${PALETTE_COUNT}]; uniform vec3 uLights[${PALETTE_COUNT}]; uniform vec3 uShades[${PALETTE_COUNT}]; uniform vec3 uRibs[${PALETTE_COUNT}];
varying vec3 vLocal; varying vec3 vWorldN; varying vec3 vToEye;
varying vec3 uPaper; varying vec3 uLight; varying vec3 uShade; varying vec3 uRib; varying float uLit; varying float uSeed; varying float uFestive;
void main(){
  int k = int(clamp(aPalette + .5, 0.0, ${PALETTE_COUNT - 1}.0));
  uPaper = uPapers[k]; uLight = uLights[k]; uShade = uShades[k]; uRib = uRibs[k]; uLit = aLit; uSeed = aSeed;
  uFestive = ${CHRISTMAS_PALETTE_INDEX >= 0 ? `step(${CHRISTMAS_PALETTE_INDEX - 0.5}, aPalette)` : '0.0'};
  // The instance transforms only apply uniform scale and rotation.
  vLocal = position;
  mat4 pose = modelMatrix * instanceMatrix;
  vec4 point = pose * vec4(position, 1.);
  vToEye = cameraPosition - point.xyz;
  vWorldN = normalize(mat3(pose) * normal);
  gl_Position = projectionMatrix * viewMatrix * point;
}`;

const haloVertex = /* glsl */`
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
uniform float uPixels; varying float vAlpha; varying vec3 vColor;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPixels / -mv.z; vAlpha = aAlpha; vColor = aColor; gl_Position = projectionMatrix * mv; }`;
const haloFragment = /* glsl */`
varying float vAlpha; varying vec3 vColor;
void main(){ float d = length(gl_PointCoord - .5) * 2.0; if (d > 1.0) discard;
  float glow = exp2(-7.8*d*d)*(1.-smoothstep(.72,1.,d)), core = 1.-smoothstep(.025,.185,d);
  gl_FragColor = vec4((vColor * glow * .69 + vec3(1.0, .81, .49) * core * .38) * vAlpha, 1.0); }`;

type Slot = { wish: SkyWish | null; age: number; life: number; size: number; phase: number; x: number; y: number; z: number };

const lifeFor = (n: number) => 46 + cityHash(n * 9.1) * 34; // seconds from rooftop to vanishing

/**
 * A fixed pool of lanterns that rise from their wish's rooftop, drift with the wind, fade out high above
 * the city and come back as the next wish in the queue, so any number of wishes loops forever at a constant cost.
 */
type Props = {
  /** Real wishes, in release priority order; they always get a free slot before illustrative ones. */
  real: SkyWish[]; filler: SkyWish[]; u: Light; scale: number; pool: number; ceiling: number;
  waterfront?: boolean;
  selectedId?: string | null; onPick?: (id: string) => void; tip?: RefObject<HTMLDivElement | null>;
};

export default function CityLanterns({ real: queue, filler, u, scale, pool, ceiling, waterfront, selectedId, onPick, tip }: Props) {
  const { gl, camera } = useThree();
  const real = useMemo(() => queue.filter(w => !isGreetingId(w.id)), [queue]);
  const festiveCount = queue.length - real.length;
  const cursor = useRef({ real: 0, filler: 0, launches: 0 });
  const regular = useMemo<Slot[]>(() => Array.from({ length: pool }, (_, i) => ({ wish: null, age: 0, life: lifeFor(i), size: .75 + cityHash(i * 3.3) * .5, phase: cityHash(i * 4.4) * 6.28, x: 0, y: 0, z: 0 })), [pool]);
  /** Next wish for a free slot: a real one not already flying, else an illustrative one. */
  const next = useRef<() => SkyWish | null>(() => null);
  next.current = () => {
    const flying = new Set(regular.map(s => s.wish?.id).filter(Boolean));
    for (let k = 0; k < real.length; k++) {
      const wish = real[(cursor.current.real + k) % real.length];
      if (!flying.has(wish.id)) { cursor.current.real = (cursor.current.real + k + 1) % real.length; return wish; }
    }
    if (!filler.length) return null;
    return filler[cursor.current.filler++ % filler.length];
  };
  useEffect(() => { // fill the sky, ages spread so it is already a steady stream
    regular.forEach(s => { s.wish = null; });
    regular.forEach((s, i) => { s.wish = next.current(); s.age = s.life * ((i * .618 + (waterfront ? .11 : 0)) % 1); });
  }, [regular, waterfront]);
  useEffect(() => { // wishes that just arrived (a new release, a refresh) lift off now, taking over illustrative lanterns nearest the top
    // Wishes that have been hidden should no longer be readable in the sky.
    const byId = new Map(real.map(w => [w.id, w]));
    for (const s of regular) if (s.wish?.id) s.wish = byId.get(s.wish.id) ?? null;
    const flying = new Set(regular.map(s => s.wish?.id).filter(Boolean));
    const waiting = real.filter(w => !flying.has(w.id));
    const spare = regular.filter(s => !s.wish || !s.wish.id);
    if (!waterfront) spare.sort((a, b) => (b.wish ? b.age / b.life : 2) - (a.wish ? a.age / a.life : 2));
    waiting.slice(0, spare.length).forEach((wish, k) => { spare[k].wish = wish; spare[k].age = 0; });
  }, [real, regular, waterfront]);
  useEffect(() => { // illustrative lanterns switched off: the ones in the air fade out now
    if (!filler.length) regular.forEach(s => { if (s.wish && !s.wish.id) s.age = Math.max(s.age, s.life * .86); });
  }, [filler, regular]);

  // Three foreground flights share the existing instanced paper and halo draws.
  // Community launches retain their full pool, timing and rooftop illumination.
  const slots = useMemo<Slot[]>(() => regular.concat(Array.from({length: festiveCount}, (_, i) => {
    const life = 55 + i * 7;
    return { wish: null, age: life * [.39, .58, .29][i], life, size: 1, phase: i * 2.35, x: 0, y: 0, z: 0 };
  })), [regular, festiveCount]);
  useEffect(() => {
    let i = pool;
    for (const w of queue) if (isGreetingId(w.id)) slots[i++].wish = w;
  }, [queue, slots, pool]);

  // Pointer: screen-space picking keeps small, far lanterns easy to hit.
  const pointer = useRef({ x: 0, y: 0, inside: false, downX: 0, downY: 0, downAt: 0 });
  const pick = useRef<(x: number, y: number) => number>(() => -1);
  useEffect(() => {
    const el = gl.domElement;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); pointer.current.x = e.clientX - r.left; pointer.current.y = e.clientY - r.top; pointer.current.inside = true; };
    const leave = () => { pointer.current.inside = false; };
    const down = (e: PointerEvent) => { pointer.current.downX = e.clientX; pointer.current.downY = e.clientY; pointer.current.downAt = performance.now(); };
    const up = (e: PointerEvent) => {
      const p = pointer.current; if (Math.hypot(e.clientX - p.downX, e.clientY - p.downY) > 6 || performance.now() - p.downAt > 500) return; // a drag, not a click
      // A tap often arrives with no pointermove or intervening animation frame.
      const r = el.getBoundingClientRect();
      const wish = slots[pick.current(e.clientX - r.left, e.clientY - r.top)]?.wish;
      if (wish?.id) onPick?.(wish.id);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave); el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.style.cursor = ''; };
  }, [gl, slots, onPick]);

  const paper = useMemo(() => {
    const geometry = new THREE.InstancedBufferGeometry();
    const lathe = paperEnvelope(SMOOTH_PROFILE);
    geometry.index = lathe.index; geometry.setAttribute('position', lathe.getAttribute('position')); geometry.setAttribute('normal', lathe.getAttribute('normal'));
    const attr = () => new THREE.InstancedBufferAttribute(new Float32Array(slots.length), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aPalette', attr()); geometry.setAttribute('aLit', attr()); geometry.setAttribute('aSeed', attr());
    const colors = (pick: (id: LanternColor) => string) => ({ value: LANTERN_COLOR_IDS.map(id => new THREE.Color(pick(id))) });
    const material = new THREE.ShaderMaterial({ vertexShader: instancedPaperVertex, fragmentShader: cityPaperFragment, side: THREE.DoubleSide, uniforms: {
      uSunDir: u.uSunDir, uSunColor: u.uSunColor, uSunI: u.uSunI,
      uPapers: colors(id => LANTERN_COLORS[id].paper[2]), uLights: colors(id => LANTERN_COLORS[id].light[0]),
      uShades: colors(id => LANTERN_COLORS[id].shade), uRibs: colors(id => LANTERN_COLORS[id].rib), uTime: { value: 0 } } });
    const mesh = new THREE.InstancedMesh(geometry, material, slots.length);
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return mesh;
  }, [slots, u]);
  const halo = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const attr = (n: number) => new THREE.BufferAttribute(new Float32Array(slots.length * n), n).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', attr(3)); geometry.setAttribute('aSize', attr(1)); geometry.setAttribute('aAlpha', attr(1)); geometry.setAttribute('aColor', attr(3));
    const material = new THREE.ShaderMaterial({ vertexShader: haloVertex, fragmentShader: haloFragment, uniforms: { uPixels: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geometry, material); points.frustumCulled = false;
    return points;
  }, [slots]);
  useEffect(() => () => { paper.dispose(); paper.geometry.dispose(); paper.material.dispose(); }, [paper]);
  useEffect(() => () => { halo.geometry.dispose(); halo.material.dispose(); }, [halo]);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3(), c: new THREE.Color(), warm: new THREE.Color('#ff9a4a'), v: new THREE.Vector3() }), []);
  const bounds=useMemo(()=>({frustum:new THREE.Frustum(),vp:new THREE.Matrix4(),paper:new THREE.Sphere()}),[]);
  const ranked = useMemo(() => regular.map((_, i) => i), [regular]);
  useFrame((state, delta) => {
    // Keep the original lantern size on the overview, but cap apparent size at street level.
    const paperScale = (u.uHangzhou.value || u.uDistrict.value) ? scale * (.18 + .82 * THREE.MathUtils.smoothstep(u.uFogNear.value, 150, 1670)) : scale;
    const t = state.clock.elapsedTime, dt = Math.min(delta, .1);
    const glow = Math.max(u.uNight.value, u.uDusk.value * .85);
    (halo.material as THREE.ShaderMaterial).uniforms.uPixels.value = gl.domElement.height * camera.projectionMatrix.elements[5] * .5;
    (paper.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    const g = paper.geometry, lit = g.getAttribute('aLit'), palette = g.getAttribute('aPalette'), seed = g.getAttribute('aSeed');
    const h = halo.geometry, hp = h.getAttribute('position'), hs = h.getAttribute('aSize'), ha = h.getAttribute('aAlpha'), hc = h.getAttribute('aColor');
    const pixels = (halo.material as THREE.ShaderMaterial).uniforms.uPixels.value / gl.getPixelRatio();
    // Hover: the nearest lantern under the pointer pauses and shows its wish.
    pick.current = (x, y) => {
      let best = -1, bestD = Infinity;
      slots.forEach((slot, i) => {
        if (!slot.wish || (waterfront && !slot.wish.id)) return;
        tmp.v.set(slot.x, slot.y, slot.z).project(camera); if (Math.abs(tmp.v.z) > 1) return;
        const sx = (tmp.v.x * .5 + .5) * gl.domElement.clientWidth, sy = (-tmp.v.y * .5 + .5) * gl.domElement.clientHeight;
        const dist = camera.position.distanceTo(tmp.p.set(slot.x, slot.y, slot.z));
        const hitScale = (u.uHangzhou.value || u.uDistrict.value) ? Math.min(paperScale, dist * .017) : paperScale;
        const reach = i >= pool ? 24 : Math.max(waterfront ? 22 : 14, hitScale * slot.size * pixels / dist * .8), d = Math.hypot(sx - x, sy - y);
        if (d < reach && (d < bestD || (i >= pool && best < pool))) { best = i; bestD = d; }
      });
      return best;
    };
    const best = pointer.current.inside ? pick.current(pointer.current.x, pointer.current.y) : -1;
    const hit = slots[best]?.wish;
    gl.domElement.style.cursor = hit?.id ? 'pointer' : '';
    const tipEl = tip?.current;
    if (tipEl) {
      if (hit) {
        tipEl.dir = 'auto';
        tipEl.textContent = hit.id ? `${hit.own ? '你的灯 · ' : ''}${hit.title || '一盏愿望灯'}` : '示意灯笼 · 正式版只放飞真实愿望';
        tipEl.dataset.real = hit.id ? 'true' : 'false';
        const x = THREE.MathUtils.clamp(pointer.current.x, 135, gl.domElement.clientWidth - 135);
        tipEl.style.opacity = '1'; tipEl.style.transform = `translate(${x}px, ${pointer.current.y - 18}px) translate(-50%, -100%)`;
      } else tipEl.style.opacity = '0';
    }
    // Compact the paper instances only. The simulation, taps, halo indices and
    // local light sources still follow the stable slot IDs outside the frame.
    let visible=0;
    camera.updateMatrixWorld();
    bounds.frustum.setFromProjectionMatrix(bounds.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    slots.forEach((slot, i) => {
      const held = i === best || (!!selectedId && slot.wish?.id === selectedId);
      if (!held) slot.age += dt;
      if (i >= pool) {
        if (slot.age >= slot.life) slot.age = 0;
      } else if (slot.age >= slot.life || !slot.wish) { // recycle: this slot now carries the next wish in the queue
        slot.wish = null; slot.wish = next.current(); cursor.current.launches++;
        slot.age = 0; slot.life = lifeFor(cursor.current.launches); slot.phase = cityHash(cursor.current.launches * 4.4) * 6.28;
      }
      const w = slot.wish;
      if (!w) { ha.setX(i, 0); return; } // nothing left to fly
      const p = slot.age / slot.life, focus = held ? 1.25 : 1;
      const flame = burnerPower(t,slot.phase);
      const launch = THREE.MathUtils.smoothstep(p, 0, .05), gone = 1 - THREE.MathUtils.smoothstep(p, .82, 1);
      const origin = i < pool && waterfront && riverLights[i];
      const lane = i - pool;
      const view = camera as THREE.PerspectiveCamera;
      const isGift = lane >= 0;
      let giftScale = 0;
      if (isGift) {
        // Keep the three letters near the viewer even at street level. Use the
        // actual projection (including zoom) to keep a comfortable tap size.
        const depth = Math.max(view.near * 4, Math.min(16 * scale, Math.abs(camera.position.y) * .26 + 1.4));
        const half = depth / view.projectionMatrix.elements[5];
        const drift = Math.sin(slot.age * .18 + slot.phase) * .052;
        const x = (lane - 1) * .58 + drift;
        const y = -.45 + p * 1.52 + Math.sin(slot.age * .31) * .017;
        tmp.p.set(x * half * view.aspect, y * half, -depth).applyQuaternion(camera.quaternion).add(camera.position);
        slot.x = tmp.p.x; slot.y = tmp.p.y; slot.z = tmp.p.z;
        giftScale = 2 * half * THREE.MathUtils.clamp(gl.domElement.clientHeight * .027, 17, 26) / Math.max(1, gl.domElement.clientHeight);
      } else if (origin) {
        slot.x = origin.x + .7 * p + Math.sin(t * .23 + slot.phase) * .21;
        slot.y = origin.base + (6 + 5 * p) * p + Math.sin(t * .6 + slot.phase) * .047;
        slot.z = origin.z - p * .35 + Math.cos(t * .19 + slot.phase) * .14;
      } else {
        const rise = ceiling * (.12 * p + .88 * p * p * (1.6 - .6 * p));
        slot.x = w.x + p * 7 * scale + Math.sin(t * .23 + slot.phase) * 1.4 * scale;
        slot.y = w.base + rise + Math.sin(t * .6 + slot.phase) * .4 * scale;
        slot.z = w.z - p * 4 * scale + Math.cos(t * .19 + slot.phase) * 1.4 * scale;
      }
      const capped = isGift ? giftScale : u.uHangzhou.value || u.uDistrict.value
        ? Math.min(paperScale, camera.position.distanceTo(tmp.p.set(slot.x, slot.y, slot.z)) * .017)
        : paperScale;
      const decorativeScale = origin && !w.id ? (origin.base > 4 ? .53 : .76) : 1;
      const size = capped * decorativeScale * slot.size * (.85 + .3 * w.heat) * (.55 + .45 * launch) * (.25 + .75 * gone);
      bounds.paper.center.set(slot.x,slot.y,slot.z);
      bounds.paper.radius=Math.max(.03,size*2.4);
      if(bounds.frustum.intersectsSphere(bounds.paper)){
        // A slow pendulum response, with a little torsion instead of a
        // constant motor-like spin. Keep the release and picking centres.
        const sway = Math.sin(t * .53 + slot.phase), gust = Math.sin(t * .873 + slot.phase * 2.4);
        tmp.e.set(.054*sway+.024*gust, slot.phase+t*.039+.17*gust, -.052+.071*Math.sin(.415*t+slot.phase)+.03*sway, 'ZXY');
        paper.setMatrixAt(visible, tmp.m.compose(tmp.p.set(slot.x, slot.y, slot.z), tmp.q.setFromEuler(tmp.e), tmp.s.setScalar(Math.max(.001, size * Math.min(1, gone * 4)))));
        lit.setX(visible, (origin ? 1.65 : 1) * (.25 + .75 * launch) * (.85 + .3 * glow) * (.4 + .6 * gone) * focus * flame);
        palette.setX(visible, LANTERN_COLOR_IDS.indexOf(w.color)); seed.setX(visible, slot.phase * 3);
        visible++;
      }
      hp.setXYZ(i, slot.x, slot.y + (Y_MIN + .33) * size, slot.z);
      hs.setX(i, size * (3.6 + 1.6 * glow) * focus);
      ha.setX(i, Math.min(1, (.18 + .7 * glow) * focus) * launch * gone * flame);
      tmp.c.set(LANTERN_COLORS[w.color].halo).lerp(tmp.warm, .55); hc.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b);
    });
    paper.count=visible;
    paper.instanceMatrix.needsUpdate = true;
    for (const a of [lit, palette, seed, hp, hs, ha, hc]) a.needsUpdate = true;
    // The lanterns still close to their rooftops light the city around them.
    const height = (i: number) => slots[i].wish ? slots[i].y - ((waterfront && riverLights[i]) || slots[i].wish!).base : Infinity;
    ranked.sort((a, b) => height(a) - height(b));
    for (let k = 0; k < MAX_LANTERN_LIGHTS; k++) {
      const slot = slots[ranked[k]]; if (!slot?.wish) { u.uLanterns.value[k].w = 0; continue; }
      const p = slot.age / slot.life;
      u.uLanterns.value[k].set(slot.x, slot.y, slot.z, burnerPower(t,slot.phase) * (.3 + .7 * glow) * THREE.MathUtils.smoothstep(p, 0, .05) * (1 - THREE.MathUtils.smoothstep(p, .3, .6)));
    }
  });

  return <><primitive object={paper} /><primitive object={halo} /></>;
}
