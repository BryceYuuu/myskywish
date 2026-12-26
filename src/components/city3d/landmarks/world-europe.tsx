'use client';
import { useMemo } from 'react';
import {
  DomedBasilica,
  SuspensionBridge,
  TaperedPrismTower,
  TriumphalArch,
  useLandmarkMaterial,
  type SculptProps,
} from './kit';
import type { Light } from '../city-shaders';

/** Louvre Palace U-wings in Parisian sandstone & slate roofs framing the iconic crystalline Glass Pyramid. */
function LouvreComplex({ u, y }: { u: Light; y: number }) {
  const stoneMat = useLandmarkMaterial(u, '#d6c09a', '#ffca72', 0.62, 0, 0.25);
  const slateMat = useLandmarkMaterial(u, '#53606e', '#7aa8dc', 0.35, 0, 0.35);
  const glassMat = useLandmarkMaterial(u, '#7cb4dc', '#ffe29c', 1.24, 0, 0.92);
  return (
    <group position={[92.3, y, -6.6]} rotation={[0, -0.32, 0]}>
      {/* North, South & East limestone palace wings */}
      <mesh position={[0, 1.4, -4.6]} material={stoneMat}><boxGeometry args={[12.5, 2.8, 2.1]} /></mesh>
      <mesh position={[0, 3.0, -4.6]} material={slateMat}><boxGeometry args={[12.7, 0.55, 2.2]} /></mesh>
      <mesh position={[0, 1.4, 4.6]} material={stoneMat}><boxGeometry args={[12.5, 2.8, 2.1]} /></mesh>
      <mesh position={[0, 3.0, 4.6]} material={slateMat}><boxGeometry args={[12.7, 0.55, 2.2]} /></mesh>
      <mesh position={[5.4, 1.5, 0]} material={stoneMat}><boxGeometry args={[2.2, 3.0, 10.6]} /></mesh>
      <mesh position={[5.4, 3.2, 0]} material={slateMat}><boxGeometry args={[2.3, 0.55, 10.8]} /></mesh>
      {/* Iconic Glass Pyramid in Cour Napoléon */}
      <mesh position={[0.4, 1.55, 0]} rotation={[0, Math.PI / 4, 0]} material={glassMat}>
        <coneGeometry args={[2.65, 3.1, 4]} />
      </mesh>
    </group>
  );
}

/** Notre-Dame de Paris: gothic ochre limestone twin bell towers, slate nave roof, and slender central flèche spire. */
function NotreDame({ u, y }: { u: Light; y: number }) {
  const stoneMat = useLandmarkMaterial(u, '#cbb694', '#ffca72', 0.68, 0, 0.25);
  const roofMat = useLandmarkMaterial(u, '#4a5460', '#86a6cc', 0.35, 0, 0.35);
  return (
    <group position={[182.4, y, 77.4]} rotation={[0, -0.45, 0]}>
      <mesh position={[0.8, 2.2, 0]} material={stoneMat}><boxGeometry args={[8.4, 4.4, 3.8]} /></mesh>
      <mesh position={[0.8, 4.9, 0]} rotation={[0, 0, Math.PI / 2]} material={roofMat}><cylinderGeometry args={[1.6, 1.6, 8.2, 3]} /></mesh>
      {/* Iconic twin Gothic west facade towers */}
      <mesh position={[-3.2, 3.8, -1.35]} material={stoneMat}><boxGeometry args={[1.8, 7.6, 1.7]} /></mesh>
      <mesh position={[-3.2, 3.8, 1.35]} material={stoneMat}><boxGeometry args={[1.8, 7.6, 1.7]} /></mesh>
      {/* Slender reconstructed Gothic crossing spire (flèche) */}
      <mesh position={[1.1, 7.6, 0]} material={roofMat}><cylinderGeometry args={[0.05, 0.28, 5.2, 8]} /></mesh>
    </group>
  );
}

/** London Eye: crisp white cantilevered giant observation wheel beside the Thames. */
function LondonEye({ u, y }: { u: Light; y: number }) {
  const whiteMat = useLandmarkMaterial(u, '#e6ecf2', '#9cd4ff', 1.05, 0, 0.65);
  const podMat = useLandmarkMaterial(u, '#cfe4f6', '#ffe09c', 1.18, 0, 0.8);
  const spokes = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI), []);
  return (
    <group position={[-66.5, y, 40.9]} rotation={[0, 0.38, 0]}>
      <mesh position={[0, 7.2, 0]} material={whiteMat}><torusGeometry args={[6.2, 0.24, 8, 36]} /></mesh>
      {spokes.map((ang, i) => (
        <mesh key={i} position={[0, 7.2, 0]} rotation={[0, 0, ang]} material={whiteMat}>
          <cylinderGeometry args={[0.05, 0.05, 12.2, 6]} />
        </mesh>
      ))}
      <mesh position={[0, 7.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={podMat}><cylinderGeometry args={[0.45, 0.45, 1.2, 12]} /></mesh>
      {/* A-frame support legs */}
      <mesh position={[-2.1, 3.6, -1.6]} rotation={[0.24, 0, -0.32]} material={whiteMat}><cylinderGeometry args={[0.22, 0.32, 7.8, 8]} /></mesh>
      <mesh position={[2.1, 3.6, -1.6]} rotation={[0.24, 0, 0.32]} material={whiteMat}><cylinderGeometry args={[0.22, 0.32, 7.8, 8]} /></mesh>
    </group>
  );
}

/** St. Basil's Cathedral on Moscow Red Square: crimson brick + colorful fairy-tale onion domes. */
function StBasils({ u, y }: { u: Light; y: number }) {
  const brickMat = useLandmarkMaterial(u, '#a83c32', '#ff8e5a', 0.75, 0, 0.3);
  const goldMat = useLandmarkMaterial(u, '#e0b23c', '#ffd666', 1.18, 0, 0.82);
  const greenMat = useLandmarkMaterial(u, '#2e7e56', '#56d896', 0.95, 0, 0.65);
  const blueMat = useLandmarkMaterial(u, '#2c5ca4', '#64b2ff', 0.95, 0, 0.65);
  const redMat = useLandmarkMaterial(u, '#c43e38', '#ff7068', 0.95, 0, 0.65);
  const domes = [
    { pos: [-2.4, 4.2, -1.6] as [number, number, number], r: 1.1, mat: greenMat },
    { pos: [2.4, 4.2, -1.6] as [number, number, number], r: 1.1, mat: blueMat },
    { pos: [-2.4, 4.2, 1.6] as [number, number, number], r: 1.1, mat: redMat },
    { pos: [2.4, 4.2, 1.6] as [number, number, number], r: 1.1, mat: goldMat },
  ];
  return (
    <group position={[5.0, y, -21.0]}>
      <mesh position={[0, 1.6, 0]} material={brickMat}><boxGeometry args={[6.4, 3.2, 5.4]} /></mesh>
      <mesh position={[0, 4.5, 0]} material={brickMat}><coneGeometry args={[1.6, 4.8, 8]} /></mesh>
      <mesh position={[0, 7.2, 0]} material={goldMat}><sphereGeometry args={[0.72, 14, 12]} /></mesh>
      {domes.map((d, i) => (
        <group key={i} position={d.pos}>
          <mesh position={[0, -0.9, 0]} material={brickMat}><cylinderGeometry args={[0.75, 0.85, 1.8, 10]} /></mesh>
          <mesh material={d.mat}><sphereGeometry args={[d.r, 14, 12]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Batch 4A — European World Metros: Paris, London, Rome, Barcelona, Berlin, Istanbul, Moscow, Amsterdam. */
export default function WorldEuropeLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'fr-paris') {
    return (
      <group>
        {/* Arc de Triomphe in Parisian honey-cream limestone */}
        <TriumphalArch u={u} x={-219.7} y={terrain.at(-219.7, -152.5)} z={-152.5} width={5.6} height={5.2} depth={2.8} rotationY={0.42} stoneHex="#e0cda8" crownHex="#cfb88e" />
        {/* Louvre Palace & Glass Pyramid */}
        <LouvreComplex u={u} y={terrain.at(92.3, -6.6)} />
        {/* Notre-Dame Cathedral */}
        <NotreDame u={u} y={terrain.at(182.4, 77.4)} />
        {/* Sacré-Cœur Basilica in luminous white travertine */}
        <DomedBasilica u={u} x={132.6} y={terrain.at(132.6, -295.1)} z={-295.1} scale={0.82} wallHex="#eeeae0" domeHex="#ebe7de" accentHex="#e8d69a" glowHex="#fff0c8" sideDomes={4} />
        {/* Tour Montparnasse in dark bronze-obsidian */}
        <TaperedPrismTower u={u} x={-22.4} y={terrain.at(-22.4, 197.6)} z={197.6} height={21.0} width={3.6} tiers={1} baseHex="#3a3c44" glowHex="#ffca74" trimHex="#ffd88c" />
      </group>
    );
  }

  if (cityId === 'gb-london') {
    const shardMat = useLandmarkMaterial(u, '#7ea8cc', '#7ac8ff', 0.92, 3.0, 0.88);
    return (
      <group>
        <LondonEye u={u} y={terrain.at(-66.5, 40.9)} />
        {/* The Shard (310 m) — crystalline fractured icy-blue pyramid */}
        <mesh position={[162.8, terrain.at(162.8, 27.6) + 15.5, 27.6]} rotation={[0, 0.4, 0]} material={shardMat}>
          <coneGeometry args={[3.4, 31.0, 6]} />
        </mesh>
        {/* St. Paul's Cathedral */}
        <DomedBasilica u={u} x={80.4} y={terrain.at(80.4, -75.2)} z={-75.2} scale={0.95} wallHex="#e0d9cc" domeHex="#5c6874" accentHex="#e0b84c" />
        {/* Tower Bridge in Victorian granite & sky-blue steel */}
        <SuspensionBridge u={u} x={240.3} y={terrain.at(240.3, 15.8)} z={15.8} length={28} towerHeight={9.2} rotationY={0.45} towerHex="#c4b89e" deckHex="#5e6872" cableHex="#6ca8d6" glowHex="#ffd282" />
      </group>
    );
  }

  if (cityId === 'it-rome') {
    return (
      <group>
        <DomedBasilica u={u} x={-216.3} y={terrain.at(-216.3, -57.5)} z={-57.5} scale={1.38} wallHex="#e0cfb2" domeHex="#7a8b98" accentHex="#e0b848" />
        <DomedBasilica u={u} x={-25.7} y={terrain.at(-25.7, -17.7)} z={-17.7} scale={0.72} wallHex="#b87c5c" domeHex="#7c7872" accentHex="#d8b67c" />
      </group>
    );
  }

  if (cityId === 'de-berlin') {
    return (
      <group>
        {/* Brandenburg Gate in sandstone + bronze-patina green Quadriga */}
        <TriumphalArch u={u} x={-83.3} y={terrain.at(-83.3, -14.4)} z={-14.4} width={6.8} height={4.4} depth={2.2} rotationY={0.18} stoneHex="#d8c6a4" crownHex="#4c7d68" />
      </group>
    );
  }

  if (cityId === 'tr-istanbul') {
    const stoneMat = useLandmarkMaterial(u, '#bba88e', '#ffca72', 0.72, 0, 0.3);
    const roofMat = useLandmarkMaterial(u, '#4a5460', '#86a6cc', 0.45, 0, 0.4);
    const yGal = terrain.at(-133.5, -61.9);
    return (
      <group>
        {/* Suleymaniye Mosque in ivory limestone */}
        <DomedBasilica u={u} x={-218.4} y={terrain.at(-218.4, 42.0)} z={42.0} scale={0.95} wallHex="#ded4c2" domeHex="#727c88" accentHex="#e0b850" minarets={4} sideDomes={2} />
        {/* Galata Tower */}
        <group position={[-133.5, yGal, -61.9]}>
          <mesh position={[0, 3.6, 0]} material={stoneMat}><cylinderGeometry args={[1.15, 1.32, 7.2, 16]} /></mesh>
          <mesh position={[0, 8.4, 0]} material={roofMat}><coneGeometry args={[1.38, 2.6, 16]} /></mesh>
        </group>
      </group>
    );
  }

  if (cityId === 'ru-moscow') {
    return (
      <group>
        <StBasils u={u} y={terrain.at(5.0, -21.0)} />
        {/* Cathedral of Christ the Saviour: snow-white marble + golden domes */}
        <DomedBasilica u={u} x={-90.8} y={terrain.at(-90.8, 81.8)} z={81.8} scale={0.98} wallHex="#ece6da" domeHex="#e2b43c" accentHex="#ffe070" sideDomes={4} />
        {/* Moscow City Federation Tower */}
        <TaperedPrismTower u={u} x={-515.4} y={terrain.at(-515.4, 23.2)} z={23.2} height={37.4} width={4.8} tiers={3} baseHex="#4a6c94" glowHex="#60bcff" trimHex="#ffd888" />
      </group>
    );
  }

  if (cityId === 'nl-amsterdam') {
    const copperMat = useLandmarkMaterial(u, '#488c74', '#5cd8b4', 0.85, 0, 0.72);
    const yNemo = terrain.at(117.6, -45.3);
    return (
      <group>
        {/* NEMO Science Museum — oxidized copper-green ship hull */}
        <group position={[117.6, yNemo, -45.3]} rotation={[0, -0.5, 0]}>
          <mesh position={[0, 2.1, 0]} rotation={[0.18, 0, 0]} material={copperMat}><boxGeometry args={[4.2, 3.6, 8.8]} /></mesh>
        </group>
      </group>
    );
  }

  return null;
}
