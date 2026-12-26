'use client';
import {
  DomedBasilica,
  SuspensionBridge,
  TaperedPrismTower,
  useLandmarkMaterial,
  type SculptProps,
} from './kit';
export default function WorldAmericasLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'us-new-york') {
    return (
      <group>
        {/* One World Trade Center (541 m) — chamfered crystal silver-blue glass */}
        <TaperedPrismTower u={u} x={-195.6} y={terrain.at(-195.6, 276.3)} z={276.3} height={54.1} width={5.2} tiers={2} sides={8} rotationY={0.2} baseHex="#6494be" glowHex="#72c6ff" trimHex="#e2f2ff" spireHeight={12.4} />
        {/* Brooklyn Bridge in historic Gothic limestone */}
        <SuspensionBridge u={u} x={-44.9} y={terrain.at(-44.9, 365.8)} z={365.8} length={38} towerHeight={9.6} rotationY={-0.68} towerHex="#c4b89e" deckHex="#5e646e" cableHex="#c6c2b8" glowHex="#ffd282" />
      </group>
    );
  }

  if (cityId === 'us-san-francisco') {
    return (
      <group>
        {/* Golden Gate Bridge in authentic International Orange (#c8462c) */}
        <SuspensionBridge u={u} x={-341.5} y={terrain.at(-341.5, -514.5)} z={-514.5} length={58} towerHeight={16.5} rotationY={0.18} towerHex="#c8462c" deckHex="#a83c26" cableHex="#d8583c" glowHex="#ff9e66" />
      </group>
    );
  }

  if (cityId === 'us-chicago') {
    const chromeMat = useLandmarkMaterial(u, '#d6e2ec', '#9cd4ff', 1.12, 0, 0.96);
    return (
      <group>
        {/* Cloud Gate ("The Bean") in mirror-polished chrome silver */}
        <mesh position={[97.0, terrain.at(97.0, 25.4) + 1.1, 25.4]} scale={[1.8, 0.95, 1.1]} material={chromeMat}>
          <sphereGeometry args={[1.45, 24, 18]} />
        </mesh>
      </group>
    );
  }

  if (cityId === 'us-los-angeles') {
    const steelMat = useLandmarkMaterial(u, '#cbd4de', '#b8dcff', 0.92, 0, 0.92);
    const yWalt = terrain.at(278.5, 217.8);
    return (
      <group>
        {/* Walt Disney Concert Hall in curved brushed stainless steel */}
        <group position={[278.5, yWalt, 217.8]}>
          <mesh position={[-1.6, 2.2, 0]} rotation={[0.18, 0.4, -0.22]} material={steelMat}><cylinderGeometry args={[2.2, 2.6, 4.2, 12, 1, false, 0, Math.PI]} /></mesh>
          <mesh position={[1.8, 2.5, 0.8]} rotation={[-0.14, -0.6, 0.25]} material={steelMat}><cylinderGeometry args={[2.0, 2.4, 4.6, 12, 1, false, 0, Math.PI]} /></mesh>
        </group>
        {/* Griffith Observatory: Art-Deco white concrete + triple oxidized copper domes */}
        <DomedBasilica u={u} x={-188.1} y={terrain.at(-188.1, -479.7)} z={-479.7} scale={0.78} wallHex="#e6dfd2" domeHex="#567e6e" accentHex="#7ab09a" sideDomes={2} />
      </group>
    );
  }

  return null;
}
