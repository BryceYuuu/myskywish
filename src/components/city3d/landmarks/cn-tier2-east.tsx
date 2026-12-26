'use client';
import {
  ChinesePagoda,
  ImperialHall,
  TaperedPrismTower,
  useLandmarkMaterial,
  type SculptProps,
} from './kit';
import type { Light } from '../city-shaders';

/** Suzhou Gate of the Orient ("东方之门", 302 m -> 30.2u): silver-blue glass twin legs joined by a pointed arch. */
function GateOfTheOrient({ u, y }: { u: Light; y: number }) {
  const glassMat = useLandmarkMaterial(u, '#50789e', '#5cbaff', 0.84, 3.2, 0.84);
  const trimMat = useLandmarkMaterial(u, '#d6e2ee', '#ffd888', 1.18, 0, 0.82);
  return (
    <group position={[235.3, y, -98.3]} rotation={[0, 0.18, 0]}>
      <mesh position={[-3.2, 11.2, 0]} rotation={[0, 0, -0.05]} material={glassMat}><boxGeometry args={[3.2, 22.4, 2.8]} /></mesh>
      <mesh position={[3.2, 11.2, 0]} rotation={[0, 0, 0.05]} material={glassMat}><boxGeometry args={[3.2, 22.4, 2.8]} /></mesh>
      <mesh position={[0, 26.2, 0]} material={glassMat}><boxGeometry args={[9.2, 8.0, 2.9]} /></mesh>
      <mesh position={[0, 30.3, 0]} material={trimMat}><boxGeometry args={[9.5, 0.55, 3.1]} /></mesh>
    </group>
  );
}



/** Batch 2A — East China Strong Tier-2 Cities: Suzhou, Qingdao, Xiamen, Ningbo, Hefei, Fuzhou, Jinan, Wuxi. */
export default function CnTier2EastLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-suzhou') {
    return (
      <group>
        <GateOfTheOrient u={u} y={terrain.at(235.3, -98.3)} />
        <TaperedPrismTower u={u} x={595.2} y={terrain.at(595.2, -156.8)} z={-156.8} height={45.0} width={4.8} tiers={4} baseHex="#4a729a" glowHex="#5ec0ff" trimHex="#e2f2ff" spireHeight={3.2} />
        {/* Tiger Hill Ancient Leaning Pagoda in warm Song brick */}
        <group position={[-711.6, terrain.at(-711.6, -244.5), -244.5]} rotation={[0.04, 0, 0.03]}>
          <ChinesePagoda u={u} x={0} y={0} z={0} tiers={7} height={7.6} baseRadius={1.85} bodyHex="#b4865c" roofHex="#7a5e48" glowHex="#ffc462" />
        </group>
      </group>
    );
  }

  if (cityId === 'cn-qingdao') {
    return (
      <group>
        <TaperedPrismTower u={u} x={41.4} y={terrain.at(41.4, 149.6)} z={149.6} height={36.9} width={4.4} tiers={4} sides={6} baseHex="#4a749c" glowHex="#60beff" trimHex="#ffe098" />
        {/* Zhanqiao Pier Huilan Octagonal Yellow-Roof Pavilion */}
        <ChinesePagoda u={u} x={-416.9} y={terrain.at(-416.9, 91.4)} z={91.4} tiers={2} height={4.4} baseRadius={1.9} bodyHex="#b64234" roofHex="#e0ac34" glowHex="#ffc652" />
      </group>
    );
  }

  if (cityId === 'cn-xiamen') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-197.1} y={terrain.at(-197.1, -28.2)} z={-28.2} height={34.0} width={4.4} tiers={3} baseHex="#46729c" glowHex="#5ac2ff" trimHex="#ffd888" />
        {/* Gulangyu Sunlight Rock red-roofed Minnan pavilion */}
        <ChinesePagoda u={u} x={-277.9} y={terrain.at(-277.9, 221.2)} z={221.2} tiers={2} height={4.2} baseRadius={1.8} bodyHex="#e2d6c2" roofHex="#c24634" glowHex="#ffbe58" />
      </group>
    );
  }

  if (cityId === 'cn-ningbo') {
    return (
      <group>
        <TaperedPrismTower u={u} x={105.0} y={terrain.at(105.0, 53.6)} z={53.6} height={24.9} width={3.6} tiers={3} baseHex="#5e7c98" glowHex="#ffd07c" trimHex="#ffe6a8" />
        <ImperialHall u={u} x={-52.1} y={terrain.at(-52.1, -6.7)} z={-6.7} width={6.8} depth={4.8} height={4.6} wallHex="#8e4a3e" roofHex="#444e5a" glowHex="#ffc45c" />
      </group>
    );
  }

  if (cityId === 'cn-hefei') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-414.0} y={terrain.at(-414.0, 584.6)} z={584.6} height={28.3} width={4.2} tiers={3} baseHex="#4a7096" glowHex="#5ebcff" trimHex="#ffd88c" />
        <ChinesePagoda u={u} x={162.5} y={terrain.at(162.5, -44.8)} z={-44.8} tiers={5} height={6.8} baseRadius={2.0} bodyHex="#9e4436" roofHex="#46505c" glowHex="#ffc258" />
      </group>
    );
  }

  if (cityId === 'cn-fuzhou') {
    return (
      <group>
        {/* Wushan Black Pagoda (乌塔) in dark basalt stone */}
        <ChinesePagoda u={u} x={-89.7} y={terrain.at(-89.7, -35.5)} z={-35.5} tiers={7} height={7.4} baseRadius={1.8} bodyHex="#4c5058" roofHex="#3c4048" glowHex="#ffc462" />
      </group>
    );
  }

  if (cityId === 'cn-jinan') {
    const springMat = useLandmarkMaterial(u, '#2c7ac8', '#54b8ff', 1.15, 0, 0.78);
    const ySpring = terrain.at(-13.3, 37.8);
    return (
      <group>
        <TaperedPrismTower u={u} x={695.1} y={terrain.at(695.1, -50.6)} z={-50.6} height={42.8} width={4.8} tiers={4} baseHex="#4a7096" glowHex="#5ec0ff" trimHex="#ffd88c" />
        {/* Quancheng Square Blue Spring Monument (泉标) */}
        <mesh position={[-13.3, ySpring + 3.4, 37.8]} material={springMat}><torusKnotGeometry args={[1.4, 0.34, 48, 8, 2, 3]} /></mesh>
      </group>
    );
  }

  if (cityId === 'cn-wuxi') {
    return (
      <group>
        <TaperedPrismTower u={u} x={80.2} y={terrain.at(80.2, -254.8)} z={-254.8} height={32.8} width={4.4} tiers={4} baseHex="#4c7298" glowHex="#60baff" trimHex="#ffd888" />
      </group>
    );
  }

  return null;
}
