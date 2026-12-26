'use client';
import {
  BroadcastTower,
  ChinesePagoda,
  ImperialHall,
  TaperedPrismTower,
  useLandmarkMaterial,
  type SculptProps,
} from './kit';
import type { Light } from '../city-shaders';

/** Osaka Castle Keep (天守閣): white plaster walls, patina jade-green tiered roofs, and imperial gold trim. */
function OsakaCastle({ u, y }: { u: Light; y: number }) {
  const stoneMat = useLandmarkMaterial(u, '#7c8288', '#ffd898', 0.35, 0, 0.25);
  return (
    <group position={[194.1, y, -80.7]}>
      <mesh position={[0, 1.1, 0]} material={stoneMat}><cylinderGeometry args={[3.4, 4.4, 2.2, 4]} /></mesh>
      <ChinesePagoda u={u} x={0} y={2.1} z={0} tiers={5} height={6.6} baseRadius={2.4} bodyHex="#ede8de" roofHex="#3d7e6b" glowHex="#ffd272" />
    </group>
  );
}

/** Batch 4C — Asia-Pacific & Middle East Metros: Tokyo, Osaka, Seoul, Singapore, KL, Dubai, Sydney, Bangkok. */
export default function WorldApacMeaLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'jp-tokyo') {
    return (
      <group>
        {/* Tokyo Skytree (634 m) in traditional Skytree White (藍白) */}
        <BroadcastTower u={u} x={503.6} y={terrain.at(503.6, -299.6)} z={-299.6} height={63.4} baseHex="#dce4ec" deckGlow="#62beff" ringGlow="#d8eeff" />
        {/* Senso-ji Vermilion 5-Tier Pagoda */}
        <ChinesePagoda u={u} x={377.1} y={terrain.at(377.1, -351.5)} z={-351.5} tiers={5} height={6.4} baseRadius={1.8} bodyHex="#ba3628" roofHex="#444c56" glowHex="#ffb858" />
      </group>
    );
  }

  if (cityId === 'jp-osaka') {
    return (
      <group>
        <OsakaCastle u={u} y={terrain.at(194.1, -80.7)} />
        <BroadcastTower u={u} x={11.9} y={terrain.at(11.9, 304.0)} z={304.0} height={14.5} baseHex="#a8c2dc" deckGlow="#5ec2ff" ringGlow="#ffd886" />
        <TaperedPrismTower u={u} x={76.7} y={terrain.at(76.7, 375.8)} z={375.8} height={30.0} width={4.6} tiers={3} baseHex="#5c88b2" glowHex="#70c4ff" trimHex="#e2f2ff" />
      </group>
    );
  }

  if (cityId === 'kr-seoul') {
    return (
      <group>
        {/* Gyeongbokgung Palace Hall */}
        <ImperialHall u={u} x={-70.6} y={terrain.at(-70.6, -271.9)} z={-271.9} width={10.2} depth={6.4} height={5.2} wallHex="#a63e32" roofHex="#48525e" glowHex="#ffc864" />
      </group>
    );
  }

  if (cityId === 'sg-singapore') {
    const trunkMat = useLandmarkMaterial(u, '#7c528e', '#ff64b8', 1.15, 0, 0.55);
    const canopyMat = useLandmarkMaterial(u, '#387c4a', '#52e098', 0.92, 0, 0.4);
    const yGarden = terrain.at(207.0, 115.0);
    return (
      <group>
        {/* Gardens by the Bay Supertree Grove */}
        <group position={[207.0, yGarden, 115.0]}>
          {[[-4.5, -2.0, 5.2], [0, 0, 6.4], [4.2, 1.8, 4.8], [-1.8, 3.6, 4.6]].map(([sx, sz, sh], i) => (
            <group key={i} position={[sx, 0, sz]}>
              <mesh position={[0, sh / 2, 0]} material={trunkMat}><cylinderGeometry args={[0.38, 0.82, sh, 10]} /></mesh>
              <mesh position={[0, sh, 0]} material={canopyMat}><cylinderGeometry args={[2.2, 0.55, 0.9, 14]} /></mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }

  if (cityId === 'my-kuala-lumpur') {
    return (
      <group>
        {/* Merdeka 118 (679 m) — faceted diamond-blue mega-spire */}
        <TaperedPrismTower u={u} x={8.5} y={terrain.at(8.5, 91.3)} z={91.3} height={67.9} width={5.2} tiers={4} sides={5} rotationY={0.4} baseHex="#4a749c" glowHex="#58c2ff" trimHex="#e6f4ff" spireHeight={14.5} />
        {/* KL Tower */}
        <BroadcastTower u={u} x={42.2} y={terrain.at(42.2, -31.0)} z={-31.0} height={42.1} baseHex="#d8dce2" deckGlow="#4ed8d2" ringGlow="#ffd87c" />
      </group>
    );
  }

  if (cityId === 'ae-dubai') {
    const frameMat = useLandmarkMaterial(u, '#e0b038', '#ffd052', 1.24, 0, 0.88);
    const yFrame = terrain.at(154.1, -115.0);
    return (
      <group>
        {/* Dubai Frame (150 m) — radiant golden giant picture frame */}
        <group position={[154.1, yFrame, -115.0]} rotation={[0, 0.5, 0]}>
          <mesh position={[-4.6, 7.5, 0]} material={frameMat}><boxGeometry args={[1.2, 15.0, 1.4]} /></mesh>
          <mesh position={[4.6, 7.5, 0]} material={frameMat}><boxGeometry args={[1.2, 15.0, 1.4]} /></mesh>
          <mesh position={[0, 14.5, 0]} material={frameMat}><boxGeometry args={[10.4, 1.35, 1.5]} /></mesh>
          <mesh position={[0, 0.65, 0]} material={frameMat}><boxGeometry args={[10.4, 1.3, 1.5]} /></mesh>
        </group>
      </group>
    );
  }

  if (cityId === 'au-sydney') {
    return (
      <group>
        {/* Sydney Tower Eye (309 m) — golden turret basket */}
        <BroadcastTower u={u} x={-54.2} y={terrain.at(-54.2, 55.5)} z={55.5} height={30.9} baseHex="#c6ccd4" deckGlow="#e0ae42" ringGlow="#ffd878" />
      </group>
    );
  }

  if (cityId === 'th-bangkok') {
    const goldMat = useLandmarkMaterial(u, '#e4b636', '#ffd24e', 1.25, 0, 0.88);
    const whiteMat = useLandmarkMaterial(u, '#ede8dc', '#ffe4a8', 0.65, 0, 0.3);
    const yPalace = terrain.at(-256.3, -55.3);
    return (
      <group>
        {/* Grand Palace & Wat Phra Kaew glittering golden chedi */}
        <group position={[-256.3, yPalace, -55.3]}>
          <mesh position={[0, 1.4, 0]} material={whiteMat}><boxGeometry args={[10.5, 2.8, 8.2]} /></mesh>
          <mesh position={[-2.2, 4.8, 0]} material={goldMat}><coneGeometry args={[1.8, 6.2, 16]} /></mesh>
          <mesh position={[2.2, 3.8, 1.2]} material={goldMat}><coneGeometry args={[1.4, 4.6, 12]} /></mesh>
        </group>
        {/* King Power Mahanakhon (314 m) */}
        <TaperedPrismTower u={u} x={-48.4} y={terrain.at(-48.4, 193.4)} z={193.4} height={31.4} width={4.2} tiers={5} baseHex="#3e628a" glowHex="#5ec2ff" trimHex="#ffd882" />
      </group>
    );
  }

  return null;
}
