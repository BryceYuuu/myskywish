'use client';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ImperialHall, TaperedPrismTower, useLandmarkMaterial, type SculptProps } from './kit';
import type { Light } from '../city-shaders';


/** Shenzhen Civic Center ("大鹏展翅"): sweeping double-winged golden canopy roof. */
function ShenzhenCivicCenter({ u, y }: { u: Light; y: number }) {
  const wingGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12.5, 4.2, 0),
      new THREE.Vector3(-6.0, 2.2, 0),
      new THREE.Vector3(0, 3.8, 0),
      new THREE.Vector3(6.0, 2.2, 0),
      new THREE.Vector3(12.5, 4.2, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 1.1, 8, false);
  }, []);
  useEffect(() => () => wingGeo.dispose(), [wingGeo]);

  const wingMat = useLandmarkMaterial(u, '#d8a63c', '#ffbe44', 1.12, 0, 0.75);
  const baseMat = useLandmarkMaterial(u, '#8a98aa', '#62b4ff', 0.55, 0, 0.5);
  return (
    <group position={[-21.6, y, 53.1]}>
      <mesh position={[0, 1.3, 0]} material={baseMat}><boxGeometry args={[18.0, 2.6, 4.8]} /></mesh>
      <mesh geometry={wingGeo} scale={[1, 1, 2.4]} material={wingMat} />
    </group>
  );
}

/** Hong Kong Bank of China Tower (367 m -> 36.7u): iconic 4-prism asymmetric triangular crystal + twin spires. */
function BankOfChinaHK({ u, y }: { u: Light; y: number }) {
  const glassMat = useLandmarkMaterial(u, '#3e6288', '#68beff', 0.84, 3.2, 0.86);
  const frameMat = useLandmarkMaterial(u, '#e0eaf4', '#e8f6ff', 1.28, 0, 0.82);
  return (
    <group position={[-87.3, y, 175.6]} rotation={[0, 0.45, 0]}>
      {/* Four rising stepped quadrants */}
      <mesh position={[-1.0, 6.8, -1.0]} material={glassMat}><boxGeometry args={[2.0, 13.6, 2.0]} /></mesh>
      <mesh position={[1.0, 10.6, -1.0]} material={glassMat}><boxGeometry args={[2.0, 21.2, 2.0]} /></mesh>
      <mesh position={[-1.0, 13.8, 1.0]} material={glassMat}><boxGeometry args={[2.0, 27.6, 2.0]} /></mesh>
      <mesh position={[1.0, 15.8, 1.0]} material={glassMat}><boxGeometry args={[2.0, 31.6, 2.0]} /></mesh>
      {/* Luminous geometric framing edges */}
      <mesh position={[1.0, 31.7, 1.0]} material={frameMat}><boxGeometry args={[2.12, 0.32, 2.12]} /></mesh>
      <mesh position={[-1.0, 27.7, 1.0]} material={frameMat}><boxGeometry args={[2.12, 0.32, 2.12]} /></mesh>
      <mesh position={[1.0, 21.3, -1.0]} material={frameMat}><boxGeometry args={[2.12, 0.32, 2.12]} /></mesh>
      {/* Twin iconic needle spires */}
      <mesh position={[0.45, 34.2, 0.45]} material={frameMat}><cylinderGeometry args={[0.04, 0.14, 5.2, 6]} /></mesh>
      <mesh position={[1.55, 34.2, 1.55]} material={frameMat}><cylinderGeometry args={[0.04, 0.14, 5.2, 6]} /></mesh>
    </group>
  );
}

/** Batch 1 South China, Hong Kong & Taipei sculpted landmarks: Guangzhou, Shenzhen, Hong Kong, Taipei. */
export default function CnTier1SouthLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-guangzhou') {
    return (
      <group>
        {/* CTF Finance Centre (East Tower, 530 m) */}
        <TaperedPrismTower u={u} x={212.0} y={terrain.at(212.0, 105.6)} z={105.6} height={53.0} width={4.8} tiers={4} sides={4} rotationY={0.18} baseHex="#7c8ea2" glowHex="#ffd27c" trimHex="#ffe8b0" />
        {/* Guangzhou IFC (West Tower, 440 m) */}
        <TaperedPrismTower u={u} x={183.1} y={terrain.at(183.1, 107.3)} z={107.3} height={44.0} width={4.6} tiers={3} sides={3} rotationY={0.75} baseHex="#3c6690" glowHex="#52b8ff" trimHex="#bce4ff" />
      </group>
    );
  }

  if (cityId === 'cn-shenzhen') {
    return (
      <group>
        {/* KK100 (442 m) */}
        <TaperedPrismTower u={u} x={427.4} y={terrain.at(427.4, 25.9)} z={25.9} height={44.2} width={4.4} tiers={4} sides={6} rotationY={0.1} baseHex="#507090" glowHex="#76c4ff" trimHex="#ffe2a4" />
        {/* Futian Civic Center Golden Wings */}
        <ShenzhenCivicCenter u={u} y={terrain.at(-21.6, 53.1)} />
      </group>
    );
  }

  if (cityId === 'hk-hong-kong') {
    return (
      <group>
        {/* ICC (484 m) */}
        <TaperedPrismTower u={u} x={-100.7} y={terrain.at(-100.7, -92.6)} z={-92.6} height={48.4} width={5.0} tiers={4} sides={4} rotationY={0.35} baseHex="#40648a" glowHex="#5cb8ff" trimHex="#ffd88c" />
        {/* Bank of China Tower (367 m) */}
        <BankOfChinaHK u={u} y={terrain.at(-87.3, 175.6)} />
        {/* Central Plaza (374 m) */}
        <TaperedPrismTower u={u} x={37.5} y={terrain.at(37.5, 166.2)} z={166.2} height={37.4} width={4.2} tiers={3} sides={3} rotationY={0.4} baseHex="#70788a" glowHex="#ffc86e" trimHex="#ffe49e" spireHeight={5.8} />
      </group>
    );
  }

  if (cityId === 'tw-taipei') {
    return (
      <group>
        <ImperialHall u={u} x={-132.1} y={terrain.at(-132.1, 105.0)} z={105.0} width={8.4} depth={8.4} height={6.2} wallHex="#eae4d8" roofHex="#2452a6" glowHex="#7cc2ff" />
      </group>
    );
  }

  return null;
}
