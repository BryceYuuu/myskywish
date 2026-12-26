'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ImperialHall, TaperedPrismTower, useLandmarkMaterial, type SculptProps } from './kit';
import type { Light } from '../city-shaders';
import type { Terrain } from '../city-data';

/** Beijing CITIC Tower ("中国尊", 528 m -> 52.8u): iconic flared waist-pinched Zun bronze-vessel silhouette. */
function ChinaZun({ u, y }: { u: Light; y: number }) {
  const geo = useMemo(() => {
    const height = 52.8, segY = 36, segR = 24;
    const pos: number[] = [], idx: number[] = [];
    for (let iy = 0; iy <= segY; iy++) {
      const t = iy / segY;
      // Wide base (1.0), gracefully pinched waist at t=0.68 (0.64), flared crown at t=1.0 (0.86)
      const waist = 1 - 0.36 * Math.sin(Math.min(1, t / 0.88) * Math.PI) + (t > 0.68 ? (t - 0.68) * 0.52 : 0);
      const rBase = 3.25 * waist;
      for (let ix = 0; ix <= segR; ix++) {
        const a = (ix / segR) * Math.PI * 2;
        // Rounded square cross-section
        const sq = 1 + 0.08 * Math.cos(4 * a);
        const r = rBase * sq;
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

  const bodyMat = useLandmarkMaterial(u, '#4d6f94', '#5eb6ff', 0.82, 3.2, 0.84);
  const crownMat = useLandmarkMaterial(u, '#d6c6a2', '#ffd278', 1.24, 0, 0.82);

  return (
    <group position={[428.8, y, 259.8]} rotation={[0, Math.PI / 4, 0]}>
      <mesh geometry={geo} material={bodyMat} />
      <mesh position={[0, 52.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={crownMat}>
        <torusGeometry args={[2.65, 0.24, 8, 28]} />
      </mesh>
    </group>
  );
}

/** Beijing Bird's Nest (National Stadium): woven saddle-curved steel bowl glowing warm crimson-gold. */
function BirdsNest({ u, y }: { u: Light; y: number }) {
  const steelMat = useLandmarkMaterial(u, '#9ca4ae', '#ff6452', 0.95, 0, 0.65);
  const coreMat = useLandmarkMaterial(u, '#b83c34', '#ff9e52', 1.12, 0, 0.45);
  return (
    <group position={[-115.2, y, -640.0]} scale={[1.25, 1, 0.95]}>
      <mesh position={[0, 1.8, 0]} material={coreMat}><cylinderGeometry args={[7.8, 6.8, 3.4, 28, 1, true]} /></mesh>
      <mesh position={[0, 3.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={steelMat}><torusGeometry args={[8.0, 0.72, 10, 32]} /></mesh>
      <mesh position={[0, 2.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={steelMat}><torusGeometry args={[7.4, 0.45, 8, 32]} /></mesh>
    </group>
  );
}

/** Chongqing Raffles City ("朝天扬帆"): curved waterfront sails crowned by the glowing horizontal Crystal skybridge. */
function ChongqingRaffles({ u, terrain }: { u: Light; terrain: Terrain }) {
  const sailMat = useLandmarkMaterial(u, '#54789c', '#5cbaff', 0.82, 3.2, 0.84);
  const crystalMat = useLandmarkMaterial(u, '#dce8f6', '#ffd682', 1.25, 0, 0.86);

  const frontSails: [number, number][] = [
    [219.7, -137.0],
    [226.6, -135.2],
    [232.7, -132.8],
    [239.0, -129.3],
  ];
  const rearSails: [number, number][] = [
    [228.4, -141.6],
    [235.9, -138.6],
  ];

  // Crystal skybridge spans across the 4 front waterfront sails
  const bx = (219.7 + 239.0) / 2;
  const bz = (-137.0 + -129.3) / 2;
  const bLen = Math.hypot(239.0 - 219.7, -129.3 - -137.0) + 4.5;
  const bYaw = Math.atan2(239.0 - 219.7, -129.3 - -137.0);
  const baseBridgeY = terrain.at(bx, bz);

  return (
    <group>
      {frontSails.map(([sx, sz], i) => {
        const sy = terrain.at(sx, sz);
        return (
          <group key={`f-${i}`} position={[sx, sy, sz]} rotation={[0.06, bYaw, 0]}>
            <mesh position={[0, 12.5, 0]} material={sailMat}><boxGeometry args={[2.1, 25.0, 3.2]} /></mesh>
          </group>
        );
      })}
      {rearSails.map(([sx, sz], i) => {
        const sy = terrain.at(sx, sz);
        return (
          <group key={`r-${i}`} position={[sx, sy, sz]} rotation={[0.05, bYaw, 0]}>
            <mesh position={[0, 17.5, 0]} material={sailMat}><boxGeometry args={[2.4, 35.0, 3.4]} /></mesh>
            <mesh position={[0, 35.1, 0]} material={crystalMat}><boxGeometry args={[2.5, 0.45, 3.5]} /></mesh>
          </group>
        );
      })}
      {/* Iconic horizontal glowing "Crystal" skybridge across the four front sails */}
      <group position={[bx, baseBridgeY + 25.6, bz]} rotation={[0, bYaw, 0]}>
        <mesh material={crystalMat}><boxGeometry args={[2.4, 1.9, bLen]} /></mesh>
      </group>
    </group>
  );
}

/** Batch 1 North & Southwest China sculpted landmarks: Beijing, Chongqing, and Chengdu. */
export default function CnTier1NorthWestLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-beijing') {
    return (
      <group>
        <ChinaZun u={u} y={terrain.at(428.8, 259.8)} />
        {/* China World Trade Center Tower III A & B */}
        <TaperedPrismTower u={u} x={361.6} y={terrain.at(361.6, 265.6)} z={265.6} height={33.0} width={4.2} tiers={3} baseHex="#4a6888" glowHex="#ffd27c" trimHex="#ffe6a8" />
        <TaperedPrismTower u={u} x={380.5} y={terrain.at(380.5, 259.6)} z={259.6} height={29.6} width={3.8} tiers={3} baseHex="#527090" glowHex="#6ec0ff" trimHex="#ffd892" />
        {/* Temple of Heaven — Hall of Prayer for Good Harvests */}
        <ImperialHall u={u} x={-29.0} y={terrain.at(-29.0, 583.7)} z={583.7} width={9.2} height={6.6} circular wallHex="#a6362c" roofHex="#244f9e" glowHex="#ffc85c" />
        {/* National Stadium (Bird's Nest) */}
        <BirdsNest u={u} y={terrain.at(-115.2, -640.0)} />
      </group>
    );
  }

  if (cityId === 'cn-chongqing') {
    return (
      <group>
        <ChongqingRaffles u={u} terrain={terrain} />
        <TaperedPrismTower u={u} x={-453.1} y={terrain.at(-453.1, 28.4)} z={28.4} height={45.8} width={4.8} tiers={4} sides={4} rotationY={0.4} baseHex="#426890" glowHex="#58b8ff" trimHex="#ffd886" spireHeight={3.2} />
        <TaperedPrismTower u={u} x={137.5} y={terrain.at(137.5, -65.3)} z={-65.3} height={34.0} width={4.0} tiers={4} sides={4} rotationY={0.2} baseHex="#566e8a" glowHex="#ffc86a" trimHex="#ffe4a4" spireHeight={2.5} />
      </group>
    );
  }

  if (cityId === 'cn-chengdu') {
    return (
      <group>
        <TaperedPrismTower u={u} x={88.6} y={terrain.at(88.6, 18.3)} z={18.3} height={24.8} width={3.8} tiers={3} baseHex="#547498" glowHex="#64baff" trimHex="#ffd888" />
        <TaperedPrismTower u={u} x={76.9} y={terrain.at(76.9, 36.7)} z={36.7} height={24.8} width={3.8} tiers={3} baseHex="#5c7694" glowHex="#ffd07c" trimHex="#ffe6a8" />
      </group>
    );
  }

  return null;
}
