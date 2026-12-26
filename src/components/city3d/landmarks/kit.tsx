'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from '../city-shaders';
import type { CityFile, Terrain } from '../city-data';

export type SculptProps = {
  cityId: string;
  file?: CityFile;
  terrain: Terrain;
  u: Light;
  season?: 'christmas' | 'classic' | null;
};

const landmarkVertex = /* glsl */`
varying vec3 vN; varying vec3 vW; varying float vDist; varying float vLocalY;
void main() {
  vLocalY = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const landmarkFragment = /* glsl */`
${commonUniformsGLSL}
uniform vec3 uBaseColor;
uniform vec3 uNightGlow;
uniform float uGlowStrength;
uniform float uStripeFreq;
uniform float uMetallic;
varying vec3 vN; varying vec3 vW; varying float vDist; varying float vLocalY;
void main() {
  vec3 n = normalize(vN);
  vec3 view = normalize(cameraPosition - vW);
  float sun = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  float fres = pow(1.0 - max(dot(view, n), 0.0), 3.0);
  vec3 skyRefl = mix(uHorizon, uZenith, clamp(n.y * .5 + .5, 0.0, 1.0));
  float dayAmbScale = mix(1.0, .70, uDay);
  float daySunScale = mix(1.0, .64, uDay);
  vec3 col = uBaseColor * (amb * 1.02 * dayAmbScale + uSunColor * sun * uSunI * 1.08 * daySunScale);
  col = mix(col, skyRefl * (.56 + .24 * uDay), fres * uMetallic * (.22 + .24 * uDay + .22 * uDusk));
  vec3 halfVec = normalize(uSunDir + view);
  col += uSunColor * pow(max(dot(n, halfVec), 0.0), 44.0) * uSunI * uMetallic * .36;
  float band = uStripeFreq > 0.0 ? (.54 + .46 * smoothstep(.18, .85, sin(vLocalY * uStripeFreq))) : 1.0;
  float rim = pow(1.0 - max(dot(view, n), 0.0), 2.0);
  col += min(uNightGlow * uGlowStrength * band * uLit * (.54 + .68 * rim), vec3(1.32));
  col += uBaseColor * lanternLight(vW, n) * (.25 + 1.1 * uNight);
  col = cityAir(col,vW,vDist);
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

/** Shared PBR-like custom shader material for sculpted city landmarks (sun specular, sky Fresnel, striped night glow). */
export function useLandmarkMaterial(
  u: Light,
  baseHex: string,
  glowHex: string,
  glowStrength: number,
  stripeFreq = 0,
  metallic = 0.55,
) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: landmarkVertex,
    fragmentShader: landmarkFragment,
    uniforms: {
      ...u,
      uBaseColor: { value: new THREE.Color(baseHex) },
      uNightGlow: { value: new THREE.Color(glowHex) },
      uGlowStrength: { value: glowStrength },
      uStripeFreq: { value: stripeFreq },
      uMetallic: { value: metallic },
    },
  }), [u, baseHex, glowHex, glowStrength, stripeFreq, metallic]);
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

/** Computes midpoint, quaternion, and length for a cylindrical strut connecting point A to point B. */
export function strutTransform(a: [number, number, number], b: [number, number, number]) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return { position: [mid.x, mid.y, mid.z] as [number, number, number], quaternion: quat, length: len };
}

/** Multi-tier octagonal Chinese pagoda with flared eaves & illuminated golden trim (Leifeng, Liuhe, Yellow Crane, etc.). */
export function ChinesePagoda({
  u,
  x,
  y,
  z,
  tiers = 5,
  height = 8.2,
  baseRadius = 2.4,
  bodyHex = '#9b4438',
  roofHex = '#c89b44',
  glowHex = '#ffbe58',
}: {
  u: Light; x: number; y: number; z: number;
  tiers?: number; height?: number; baseRadius?: number;
  bodyHex?: string; roofHex?: string; glowHex?: string;
}) {
  const podiumMat = useLandmarkMaterial(u, '#d6ccb8', '#ffe0a8', 0.48, 0, 0.25);
  const bodyMat = useLandmarkMaterial(u, bodyHex, glowHex, 0.85, 0, 0.35);
  const roofMat = useLandmarkMaterial(u, roofHex, glowHex, 1.05, 0, 0.55);
  const spireMat = useLandmarkMaterial(u, '#e6c572', '#ffe28e', 1.25, 0, 0.8);

  const levels = useMemo(() => {
    const out: { y: number; h: number; r: number; eaveR: number }[] = [];
    let curY = 0.8;
    const bodyTotal = height * 0.78;
    for (let i = 0; i < tiers; i++) {
      const t = i / Math.max(1, tiers - 1);
      const h = (bodyTotal / tiers) * (1.12 - t * 0.24);
      const r = baseRadius * (1 - t * 0.42);
      out.push({ y: curY, h, r, eaveR: r * 1.44 });
      curY += h;
    }
    return { items: out, topY: curY };
  }, [tiers, height, baseRadius]);

  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.4, 0]} material={podiumMat}><cylinderGeometry args={[baseRadius * 1.25, baseRadius * 1.48, 0.85, 8]} /></mesh>
      {levels.items.map((lv, idx) => (
        <group key={idx} position={[0, lv.y, 0]}>
          <mesh position={[0, lv.h * 0.45, 0]} material={bodyMat}><cylinderGeometry args={[lv.r * 0.92, lv.r, lv.h * 0.9, 8]} /></mesh>
          <mesh position={[0, lv.h * 0.96, 0]} material={roofMat}><coneGeometry args={[lv.eaveR, lv.h * 0.58, 8]} /></mesh>
        </group>
      ))}
      <mesh position={[0, levels.topY + height * 0.14, 0]} material={spireMat}>
        <cylinderGeometry args={[0.05, 0.22, height * 0.26, 8]} />
      </mesh>
    </group>
  );
}

/** Multi-setback crystalline skyscraper with illuminated setback cornices & crown spire. */
export function TaperedPrismTower({
  u,
  x,
  y,
  z,
  height,
  width = 4.2,
  tiers = 4,
  sides = 4,
  rotationY = 0.3,
  baseHex = '#486a8c',
  glowHex = '#5eb6ff',
  trimHex = '#ffd68c',
  spireHeight = 0,
}: {
  u: Light; x: number; y: number; z: number;
  height: number; width?: number; tiers?: number; sides?: number; rotationY?: number;
  baseHex?: string; glowHex?: string; trimHex?: string; spireHeight?: number;
}) {
  const bodyMat = useLandmarkMaterial(u, baseHex, glowHex, 0.78, 3.0, 0.80);
  const trimMat = useLandmarkMaterial(u, '#c8d6e6', trimHex, 1.15, 0, 0.78);

  const segments = useMemo(() => {
    const out: { y: number; h: number; rTop: number; rBot: number }[] = [];
    const mainH = height - spireHeight;
    let curY = 0;
    for (let i = 0; i < tiers; i++) {
      const f0 = i / tiers;
      const f1 = (i + 1) / tiers;
      const h = mainH * (1 / tiers) * (1.18 - f0 * 0.36);
      const rBot = (width * 0.56) * (1 - f0 * 0.48);
      const rTop = (width * 0.56) * (1 - f1 * 0.54);
      out.push({ y: curY, h, rTop, rBot });
      curY += h;
    }
    return { items: out, topY: curY };
  }, [height, width, tiers, spireHeight]);

  return (
    <group position={[x, y, z]} rotation={[0, rotationY, 0]}>
      {segments.items.map((seg, idx) => (
        <group key={idx} position={[0, seg.y, 0]}>
          <mesh position={[0, seg.h / 2, 0]} material={bodyMat}>
            <cylinderGeometry args={[seg.rTop, seg.rBot, seg.h, sides]} />
          </mesh>
          <mesh position={[0, seg.h - 0.14, 0]} material={trimMat}>
            <cylinderGeometry args={[seg.rTop * 1.04, seg.rTop * 1.04, 0.28, sides]} />
          </mesh>
        </group>
      ))}
      {spireHeight > 0 && (
        <mesh position={[0, segments.topY + spireHeight / 2, 0]} material={trimMat}>
          <cylinderGeometry args={[0.05, 0.28, spireHeight, 8]} />
        </mesh>
      )}
    </group>
  );
}

/** Sculpted TV / Observation broadcast tower with tripod legs, glowing observation saucers, and needle spire. */
export function BroadcastTower({
  u,
  x,
  y,
  z,
  height,
  baseHex = '#a6b6ca',
  deckGlow = '#ff72a6',
  ringGlow = '#ffd078',
}: {
  u: Light; x: number; y: number; z: number; height: number;
  baseHex?: string; deckGlow?: string; ringGlow?: string;
}) {
  const shaftMat = useLandmarkMaterial(u, baseHex, '#7ab0ea', 0.34, 0, 0.45);
  const deckMat = useLandmarkMaterial(u, '#d6bec8', deckGlow, 1.08, 2.5, 0.75);
  const ringMat = useLandmarkMaterial(u, '#e4d4b8', ringGlow, 1.24, 0, 0.78);

  const deckY = height * 0.62;
  const upperDeckY = height * 0.71;
  const legSpread = Math.min(3.8, height * 0.11);

  const legs = useMemo(() => {
    const out: ReturnType<typeof strutTransform>[] = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      out.push(strutTransform(
        [Math.cos(a) * legSpread, 0.2, Math.sin(a) * legSpread],
        [Math.cos(a) * 0.45, deckY * 0.58, Math.sin(a) * 0.45],
      ));
    }
    return out;
  }, [legSpread, deckY]);

  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.4, 0]} material={shaftMat}><cylinderGeometry args={[legSpread * 1.05, legSpread * 1.22, 0.8, 18]} /></mesh>
      {legs.map((l, i) => (
        <mesh key={i} position={l.position} quaternion={l.quaternion} material={shaftMat}>
          <cylinderGeometry args={[0.26, 0.42, l.length, 8]} />
        </mesh>
      ))}
      <mesh position={[0, deckY * 0.54, 0]} material={shaftMat}><cylinderGeometry args={[0.55, 0.85, deckY * 1.08, 12]} /></mesh>
      {/* Main glowing observation saucer */}
      <mesh position={[0, deckY, 0]} material={deckMat}><cylinderGeometry args={[2.15, 1.55, 1.45, 24]} /></mesh>
      <mesh position={[0, deckY + 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={ringMat}><torusGeometry args={[2.22, 0.14, 8, 28]} /></mesh>
      {/* Secondary upper capsule */}
      <mesh position={[0, upperDeckY, 0]} material={deckMat}><cylinderGeometry args={[1.25, 1.05, 1.0, 20]} /></mesh>
      {/* Slender broadcast mast */}
      <mesh position={[0, upperDeckY + (height - upperDeckY) / 2, 0]} material={ringMat}>
        <cylinderGeometry args={[0.06, 0.34, height - upperDeckY, 10]} />
      </mesh>
    </group>
  );
}

/** Imperial Chinese / Civic monumental hall with marble terrace, crimson/white colonnade, and double-eave roof. */
export function ImperialHall({
  u,
  x,
  y,
  z,
  width = 10,
  depth = 6.5,
  height = 5.4,
  rotationY = 0,
  circular = false,
  wallHex = '#9e382e',
  roofHex = '#d4a238',
  glowHex = '#ffc458',
}: {
  u: Light; x: number; y: number; z: number;
  width?: number; depth?: number; height?: number; rotationY?: number; circular?: boolean;
  wallHex?: string; roofHex?: string; glowHex?: string;
}) {
  const marbleMat = useLandmarkMaterial(u, '#e6dfd0', '#ffe4b4', 0.52, 0, 0.25);
  const wallMat = useLandmarkMaterial(u, wallHex, glowHex, 0.72, 0, 0.30);
  const roofMat = useLandmarkMaterial(u, roofHex, glowHex, 1.02, 0, 0.62);

  if (circular) {
    const r = width * 0.5;
    return (
      <group position={[x, y, z]}>
        <mesh position={[0, 0.45, 0]} material={marbleMat}><cylinderGeometry args={[r * 1.42, r * 1.58, 0.9, 28]} /></mesh>
        <mesh position={[0, 1.05, 0]} material={marbleMat}><cylinderGeometry args={[r * 1.18, r * 1.32, 0.55, 28]} /></mesh>
        <mesh position={[0, 1.3 + height * 0.25, 0]} material={wallMat}><cylinderGeometry args={[r * 0.78, r * 0.84, height * 0.48, 24]} /></mesh>
        {/* 3-tier circular imperial roofs (Temple of Heaven style) */}
        <mesh position={[0, 1.3 + height * 0.46, 0]} material={roofMat}><coneGeometry args={[r * 1.06, height * 0.26, 24]} /></mesh>
        <mesh position={[0, 1.3 + height * 0.68, 0]} material={roofMat}><coneGeometry args={[r * 0.82, height * 0.28, 24]} /></mesh>
        <mesh position={[0, 1.3 + height * 0.92, 0]} material={roofMat}><coneGeometry args={[r * 0.54, height * 0.34, 24]} /></mesh>
      </group>
    );
  }

  return (
    <group position={[x, y, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.55, 0]} material={marbleMat}><boxGeometry args={[width * 1.24, 1.1, depth * 1.28]} /></mesh>
      <mesh position={[0, 1.1 + height * 0.26, 0]} material={wallMat}><boxGeometry args={[width * 0.92, height * 0.52, depth * 0.86]} /></mesh>
      {/* Lower & upper hip roofs */}
      <mesh position={[0, 1.1 + height * 0.56, 0]} rotation={[0, Math.PI / 4, 0]} material={roofMat}>
        <cylinderGeometry args={[width * 0.52, width * 0.78, height * 0.26, 4]} />
      </mesh>
      <mesh position={[0, 1.1 + height * 0.82, 0]} rotation={[0, Math.PI / 4, 0]} material={roofMat}>
        <cylinderGeometry args={[width * 0.16, width * 0.58, height * 0.34, 4]} />
      </mesh>
    </group>
  );
}

/** 4-legged curved iron/steel lattice tower (Eiffel Tower in wrought bronze-brown, Tokyo Tower in orange & white). */
export function LatticeTower({
  u,
  x,
  y,
  z,
  height = 33.0,
  baseSpread = 5.4,
  primaryHex = '#7a5b44',
  secondaryHex,
  glowHex = '#ffc868',
}: {
  u: Light; x: number; y: number; z: number; height?: number; baseSpread?: number;
  primaryHex?: string; secondaryHex?: string; glowHex?: string;
}) {
  const matA = useLandmarkMaterial(u, primaryHex, glowHex, 0.92, 0, 0.55);
  const matB = useLandmarkMaterial(u, secondaryHex || primaryHex, glowHex, 0.96, 0, 0.55);
  const beaconMat = useLandmarkMaterial(u, '#f2e4c2', '#ffe6a2', 1.32, 0, 0.8);

  const d1 = height * 0.18;
  const d2 = height * 0.36;
  const d3 = height * 0.84;

  const struts = useMemo(() => {
    const out: { t: ReturnType<typeof strutTransform>; alt: boolean; r: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sx = Math.cos(a), sz = Math.sin(a);
      out.push({ t: strutTransform([sx * baseSpread, 0, sz * baseSpread], [sx * baseSpread * 0.58, d1, sz * baseSpread * 0.58]), alt: false, r: 0.52 });
      out.push({ t: strutTransform([sx * baseSpread * 0.58, d1, sz * baseSpread * 0.58], [sx * baseSpread * 0.30, d2, sz * baseSpread * 0.30]), alt: true, r: 0.38 });
      out.push({ t: strutTransform([sx * baseSpread * 0.30, d2, sz * baseSpread * 0.30], [sx * 0.48, d3, sz * 0.48]), alt: false, r: 0.28 });
    }
    return out;
  }, [baseSpread, d1, d2, d3]);

  return (
    <group position={[x, y, z]}>
      {struts.map((s, idx) => (
        <mesh key={idx} position={s.t.position} quaternion={s.t.quaternion} material={s.alt ? matB : matA}>
          <cylinderGeometry args={[s.r * 0.72, s.r, s.t.length, 6]} />
        </mesh>
      ))}
      {/* First & second observation platforms */}
      <mesh position={[0, d1, 0]} material={matB}><boxGeometry args={[baseSpread * 1.02, 0.95, baseSpread * 1.02]} /></mesh>
      <mesh position={[0, d2, 0]} material={matA}><boxGeometry args={[baseSpread * 0.56, 0.82, baseSpread * 0.56]} /></mesh>
      {/* Top observation gallery & glowing broadcast spire */}
      <mesh position={[0, d3, 0]} material={matB}><cylinderGeometry args={[0.92, 0.76, 1.15, 12]} /></mesh>
      <mesh position={[0, d3 + (height - d3) / 2, 0]} material={beaconMat}>
        <cylinderGeometry args={[0.06, 0.28, height - d3, 8]} />
      </mesh>
    </group>
  );
}

/** Classical domed basilica / cathedral / mosque with realistic stone nave, drum, dome & optional minarets/flanking domes. */
export function DomedBasilica({
  u,
  x,
  y,
  z,
  scale = 1,
  rotationY = 0,
  wallHex = '#dfd7c6',
  domeHex = '#6c7a86',
  accentHex = '#dfb446',
  glowHex = '#ffca6e',
  minarets = 0,
  sideDomes = 0,
}: {
  u: Light; x: number; y: number; z: number; scale?: number; rotationY?: number;
  wallHex?: string; domeHex?: string; accentHex?: string; glowHex?: string;
  minarets?: number; sideDomes?: number;
}) {
  const wallMat = useLandmarkMaterial(u, wallHex, glowHex, 0.65, 0, 0.25);
  const domeMat = useLandmarkMaterial(u, domeHex, glowHex, 0.85, 0, 0.55);
  const goldMat = useLandmarkMaterial(u, accentHex, glowHex, 1.18, 0, 0.82);

  return (
    <group position={[x, y, z]} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Cruciform stone nave & podium */}
      <mesh position={[0, 1.8, 0]} material={wallMat}><boxGeometry args={[10.5, 3.6, 6.2]} /></mesh>
      <mesh position={[0, 1.8, 0]} material={wallMat}><boxGeometry args={[6.4, 3.6, 9.6]} /></mesh>
      {/* Cylindrical drum & primary dome */}
      <mesh position={[0, 4.6, 0]} material={wallMat}><cylinderGeometry args={[2.75, 2.9, 2.2, 24]} /></mesh>
      <mesh position={[0, 5.7, 0]} material={domeMat}><sphereGeometry args={[2.78, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
      <mesh position={[0, 8.7, 0]} material={goldMat}><cylinderGeometry args={[0.08, 0.42, 1.5, 10]} /></mesh>
      {/* Optional flanking smaller domes (Sacré-Cœur, Hagia Sophia, St. Basil) */}
      {sideDomes > 0 && [[-3.4, 0], [3.4, 0], [0, -3.2], [0, 3.2]].slice(0, sideDomes).map(([dx, dz], idx) => (
        <group key={idx} position={[dx, 3.8, dz]}>
          <mesh position={[0, 0.4, 0]} material={wallMat}><cylinderGeometry args={[1.25, 1.35, 1.0, 16]} /></mesh>
          <mesh position={[0, 0.9, 0]} material={domeMat}><sphereGeometry args={[1.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
        </group>
      ))}
      {/* Optional slender minarets (Hagia Sophia / Suleymaniye) */}
      {minarets > 0 && [[-5.6, -4.6], [5.6, -4.6], [-5.6, 4.6], [5.6, 4.6]].slice(0, minarets).map(([mx, mz], idx) => (
        <group key={idx} position={[mx, 0, mz]}>
          <mesh position={[0, 5.2, 0]} material={wallMat}><cylinderGeometry args={[0.26, 0.42, 10.4, 10]} /></mesh>
          <mesh position={[0, 11.1, 0]} material={domeMat}><coneGeometry args={[0.32, 1.6, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Monumental triumphal arch (Arc de Triomphe, Brandenburg Gate) in authentic limestone/sandstone. */
export function TriumphalArch({
  u,
  x,
  y,
  z,
  width = 6.2,
  height = 5.4,
  depth = 3.2,
  rotationY = 0,
  stoneHex = '#decba8',
  crownHex = '#cbb48c',
  glowHex = '#ffcb74',
}: {
  u: Light; x: number; y: number; z: number;
  width?: number; height?: number; depth?: number; rotationY?: number;
  stoneHex?: string; crownHex?: string; glowHex?: string;
}) {
  const stoneMat = useLandmarkMaterial(u, stoneHex, glowHex, 0.72, 0, 0.22);
  const crownMat = useLandmarkMaterial(u, crownHex, glowHex, 0.95, 0, 0.45);
  const pierW = width * 0.30;
  const legH = height * 0.68;

  return (
    <group position={[x, y, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[-width * 0.35, legH / 2, 0]} material={stoneMat}><boxGeometry args={[pierW, legH, depth]} /></mesh>
      <mesh position={[width * 0.35, legH / 2, 0]} material={stoneMat}><boxGeometry args={[pierW, legH, depth]} /></mesh>
      <mesh position={[0, legH + (height - legH) / 2, 0]} material={stoneMat}><boxGeometry args={[width, height - legH, depth * 1.04]} /></mesh>
      <mesh position={[0, height + 0.25, 0]} material={crownMat}><boxGeometry args={[width * 1.04, 0.55, depth * 1.08]} /></mesh>
    </group>
  );
}

/** Classic twin-tower suspension bridge (Golden Gate in International Orange, Tower Bridge, Brooklyn Bridge). */
export function SuspensionBridge({
  u,
  x,
  y,
  z,
  length = 42,
  towerHeight = 14.5,
  rotationY = 0,
  towerHex = '#c8462c',
  deckHex = '#6c727a',
  cableHex = '#d8664a',
  glowHex = '#ffc472',
}: {
  u: Light; x: number; y: number; z: number; length?: number; towerHeight?: number; rotationY?: number;
  towerHex?: string; deckHex?: string; cableHex?: string; glowHex?: string;
}) {
  const towerMat = useLandmarkMaterial(u, towerHex, glowHex, 0.85, 0, 0.45);
  const deckMat = useLandmarkMaterial(u, deckHex, glowHex, 0.55, 0, 0.25);
  const cableMat = useLandmarkMaterial(u, cableHex, glowHex, 0.98, 0, 0.55);

  const span = length * 0.28;
  const deckY = towerHeight * 0.28;

  const cableGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const pz = (f - 0.5) * length;
      const absZ = Math.abs(pz);
      let py: number;
      if (absZ <= span) {
        const t = absZ / span;
        py = deckY + 0.8 + t * t * (towerHeight - deckY - 1.2);
      } else {
        const t = Math.min(1, (absZ - span) / (length * 0.5 - span));
        py = towerHeight - 0.4 - t * (towerHeight - deckY - 0.8);
      }
      pts.push(new THREE.Vector3(0, py, pz));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.16, 6, false);
  }, [length, span, deckY, towerHeight]);
  useEffect(() => () => cableGeo.dispose(), [cableGeo]);

  return (
    <group position={[x, y, z]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, deckY, 0]} material={deckMat}><boxGeometry args={[2.6, 0.45, length]} /></mesh>
      {[-span, span].map((tz, i) => (
        <group key={i} position={[0, 0, tz]}>
          <mesh position={[-1.25, towerHeight / 2, 0]} material={towerMat}><boxGeometry args={[0.58, towerHeight, 0.82]} /></mesh>
          <mesh position={[1.25, towerHeight / 2, 0]} material={towerMat}><boxGeometry args={[0.58, towerHeight, 0.82]} /></mesh>
          <mesh position={[0, towerHeight * 0.92, 0]} material={towerMat}><boxGeometry args={[2.9, 0.6, 0.72]} /></mesh>
          <mesh position={[0, towerHeight * 0.64, 0]} material={towerMat}><boxGeometry args={[2.8, 0.5, 0.65]} /></mesh>
        </group>
      ))}
      <mesh position={[-1.25, 0, 0]} geometry={cableGeo} material={cableMat} />
      <mesh position={[1.25, 0, 0]} geometry={cableGeo} material={cableMat} />
    </group>
  );
}
