'use client';
import {
  ChinesePagoda,
  ImperialHall,
  LatticeTower,
  TaperedPrismTower,
  useLandmarkMaterial,
  type SculptProps,
} from './kit';


/** Batch 3A — North, Northeast & Northwest China Cities: Harbin, Changchun, Taiyuan, Shijiazhuang, Lanzhou, Lhasa, Urumqi. */
export default function CnTier3NorthWestLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-harbin') {
    const whiteMat = useLandmarkMaterial(u, '#ebe6dc', '#ffe2a4', 0.82, 0, 0.35);
    const yMem = terrain.at(-183.9, -151.3);
    return (
      <group>
        {/* Dragon Tower (龙塔, 336 m) — orange-white steel lattice broadcast tower */}
        <LatticeTower u={u} x={304.7} y={terrain.at(304.7, 208.8)} z={208.8} height={33.6} baseSpread={4.6} primaryHex="#d45630" secondaryHex="#e8ecf0" glowHex="#ffaa58" />
        {/* Flood Control Monument obelisk by Songhua River */}
        <mesh position={[-183.9, yMem + 2.4, -151.3]} material={whiteMat}><cylinderGeometry args={[0.35, 0.65, 4.8, 12]} /></mesh>
      </group>
    );
  }

  if (cityId === 'cn-changchun') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-78.9} y={terrain.at(-78.9, 80.7)} z={80.7} height={29.0} width={4.2} tiers={3} baseHex="#4a7098" glowHex="#60baff" trimHex="#ffd888" />
        {/* Puppet Emperor Palace Museum in ochre masonry & green glazed roof */}
        <ImperialHall u={u} x={97.9} y={terrain.at(97.9, -197.4)} z={-197.4} width={8.6} depth={5.4} height={4.4} wallHex="#cca66e" roofHex="#347258" glowHex="#ffc65c" />
      </group>
    );
  }

  if (cityId === 'cn-taiyuan') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-306.2} y={terrain.at(-306.2, 94.3)} z={94.3} height={26.6} width={4.0} tiers={3} baseHex="#4c7298" glowHex="#5ec0ff" trimHex="#ffe098" />
      </group>
    );
  }

  if (cityId === 'cn-shijiazhuang') {
    return (
      <group>
        <TaperedPrismTower u={u} x={78.1} y={terrain.at(78.1, 61.9)} z={61.9} height={24.8} width={4.0} tiers={3} baseHex="#4c7296" glowHex="#60baff" trimHex="#ffe098" />
      </group>
    );
  }

  if (cityId === 'cn-lanzhou') {
    return (
      <group>
        {/* White Pagoda Mountain (白塔山白塔) in snow-white plaster */}
        <ChinesePagoda u={u} x={6.4} y={terrain.at(6.4, -112.3)} z={-112.3} tiers={7} height={7.2} baseRadius={1.8} bodyHex="#eee9dd" roofHex="#ddd6c6" glowHex="#ffe4a0" />
        <TaperedPrismTower u={u} x={293.9} y={terrain.at(293.9, 65.8)} z={65.8} height={28.5} width={4.2} tiers={3} baseHex="#4a7098" glowHex="#5ec0ff" trimHex="#ffd888" />
      </group>
    );
  }

  if (cityId === 'cn-lhasa') {
    return (
      <group>
        {/* Jokhang Temple (大昭寺) in Tibetan white walls, burgundy frieze & golden roofs */}
        <ImperialHall u={u} x={99.3} y={terrain.at(99.3, -9.7)} z={-9.7} width={8.6} depth={7.4} height={4.4} wallHex="#ece6da" roofHex="#e2b436" glowHex="#ffd258" />
      </group>
    );
  }

  if (cityId === 'cn-urumqi') {
    return (
      <group>
        {/* Red Hill Pagoda (红山塔) in ochre brick */}
        <ChinesePagoda u={u} x={-65.5} y={terrain.at(-65.5, -130.1)} z={-130.1} tiers={7} height={7.2} baseRadius={1.8} bodyHex="#b87850" roofHex="#8a5a3c" glowHex="#ffc258" />
      </group>
    );
  }

  return null;
}
