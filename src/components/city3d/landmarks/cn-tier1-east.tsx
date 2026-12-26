'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { BroadcastTower, TaperedPrismTower, useLandmarkMaterial, type SculptProps } from './kit';
import type { Light } from '../city-shaders';

/** Aerodynamic bullet-curved tripod geometry for Wuhan Greenland Center (476 m -> 47.6u). */
function WuhanGreenland({ u, y }: { u: Light; y: number }) {
  const geo = useMemo(() => {
    const height = 47.6, segY = 32, segR = 24;
    const pos: number[] = [], idx: number[] = [];
    for (let iy = 0; iy <= segY; iy++) {
      const t = iy / segY;
      const rBase = 3.4 * Math.pow(1 - t * 0.78, 0.72);
      for (let ix = 0; ix <= segR; ix++) {
        const a = (ix / segR) * Math.PI * 2;
        const tri = 1 + 0.18 * Math.cos(3 * a);
        const r = rBase * tri;
        pos.push(Math.cos(a) * r, t * height, Math.sin(a) * r);
      }
    }
    const stride = segR + 1;
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segR; ix++) {
        const a = iy * stride + ix, b = a + 1, c = a + stride, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);

  const mat = useLandmarkMaterial(u, '#4c7094', '#5eb8ff', 0.82, 3.0, 0.84);
  const crownMat = useLandmarkMaterial(u, '#d8e4f0', '#ffe0a0', 1.22, 0, 0.8);
  return (
    <group position={[70.7, y, -285.4]}>
      <mesh geometry={geo} material={mat} />
      <mesh position={[0, 47.2, 0]} material={crownMat}><sphereGeometry args={[0.92, 16, 12]} /></mesh>
    </group>
  );
}

export default function CnTier1EastLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-nanjing') {
    return (
      <group>
        {/* Deji Plaza Phase II (338 m) */}
        <TaperedPrismTower u={u} x={18.4} y={terrain.at(18.4, 276.3)} z={276.3} height={33.8} width={4.2} tiers={3} sides={4} rotationY={0.25} baseHex="#5c6c82" glowHex="#ffd280" trimHex="#ffe6aa" spireHeight={2.5} />
        {/* Nanjing TV Tower (318 m) */}
        <BroadcastTower u={u} x={-309.5} y={terrain.at(-309.5, 47.0)} z={47.0} height={31.8} deckGlow="#ff6ca2" ringGlow="#ffd47e" />
      </group>
    );
  }

  if (cityId === 'cn-wuhan') {
    return (
      <group>
        {/* Wuhan Greenland Center (476 m) */}
        <WuhanGreenland u={u} y={terrain.at(70.7, -285.4)} />
        {/* Wuhan Center (438 m) */}
        <TaperedPrismTower u={u} x={-674.0} y={terrain.at(-674.0, -405.0)} z={-405.0} height={43.8} width={4.8} tiers={4} sides={6} rotationY={0.2} baseHex="#4a6c8e" glowHex="#56c6ff" trimHex="#ffd88c" spireHeight={2.8} />
      </group>
    );
  }

  return null;
}
