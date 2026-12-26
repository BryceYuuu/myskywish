'use client';
import {
  BroadcastTower,
  ChinesePagoda,
  ImperialHall,
  TaperedPrismTower,
  TriumphalArch,
  type SculptProps,
} from './kit';



/** Batch 2B — North, Central & South Tier-2 Cities + Macau: Xi'an, Tianjin, Changsha, Zhengzhou, Dalian, Shenyang, Foshan, Dongguan, Macau. */
export default function CnTier2NorthSouthLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-xian') {
    return (
      <group>
        {/* Giant Wild Goose Pagoda (大雁塔) in authentic Tang loess-ochre brick */}
        <ChinesePagoda u={u} x={128.8} y={terrain.at(128.8, 390.2)} z={390.2} tiers={7} height={9.2} baseRadius={2.6} bodyHex="#bc8e5e" roofHex="#8a6846" glowHex="#ffc258" />
        {/* Xi'an Drum Tower in crimson & emerald-jade glazed roofs */}
        <ImperialHall u={u} x={-108.6} y={terrain.at(-108.6, -77.4)} z={-77.4} width={7.2} depth={5.4} height={4.8} wallHex="#a2382c" roofHex="#38645a" glowHex="#ffc658" />
        {/* Yongning South Gate */}
        <ImperialHall u={u} x={-64.4} y={terrain.at(-64.4, 44.2)} z={44.2} width={9.5} depth={4.8} height={4.6} wallHex="#8e4234" roofHex="#4b525c" glowHex="#ffc258" />
      </group>
    );
  }

  if (cityId === 'cn-tianjin') {
    return (
      <group>
        {/* Tianjin TV Tower (天塔, 415 m) */}
        <BroadcastTower u={u} x={-213.0} y={terrain.at(-213.0, 421.0)} z={421.0} height={41.5} baseHex="#c6ccd4" deckGlow="#64beff" ringGlow="#ffd886" />
        {/* Tianjin World Financial Center (津塔, 337 m) */}
        <TaperedPrismTower u={u} x={-31.5} y={terrain.at(-31.5, 14.5)} z={14.5} height={33.7} width={4.4} tiers={3} sides={6} baseHex="#587ea4" glowHex="#6ec2ff" trimHex="#e2f2ff" />
      </group>
    );
  }

  if (cityId === 'cn-changsha') {
    return (
      <group>
        {/* Changsha IFS Twin Towers (452 m & 315 m) */}
        <TaperedPrismTower u={u} x={83.6} y={terrain.at(83.6, -3.9)} z={-3.9} height={45.2} width={5.0} tiers={4} baseHex="#4a7098" glowHex="#5ec0ff" trimHex="#ffe098" />
        <TaperedPrismTower u={u} x={95.1} y={terrain.at(95.1, -12.2)} z={-12.2} height={31.5} width={4.2} tiers={3} baseHex="#587aa0" glowHex="#ffd282" trimHex="#ffe8b0" />
      </group>
    );
  }

  if (cityId === 'cn-zhengzhou') {
    return (
      <group>
        {/* Zhongyuan Tower (中原福塔, 388 m) */}
        <BroadcastTower u={u} x={300.3} y={terrain.at(300.3, 357.3)} z={357.3} height={38.8} baseHex="#c8beb0" deckGlow="#ffc652" ringGlow="#ffe28e" />
        {/* Erqi Memorial Twin Tower in white concrete & emerald eaves */}
        <ChinesePagoda u={u} x={-273.7} y={terrain.at(-273.7, 107.5)} z={107.5} tiers={6} height={7.8} baseRadius={1.9} bodyHex="#e6e2d8" roofHex="#367a5c" glowHex="#ffd278" />
      </group>
    );
  }

  if (cityId === 'cn-dalian') {
    return (
      <group>
        <TaperedPrismTower u={u} x={495.9} y={terrain.at(495.9, -161.3)} z={-161.3} height={24.0} width={4.2} tiers={3} baseHex="#4a749c" glowHex="#60c2ff" trimHex="#ffe098" />
      </group>
    );
  }

  if (cityId === 'cn-shenyang') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-92.3} y={terrain.at(-92.3, 313.5)} z={313.5} height={36.6} width={4.6} tiers={4} baseHex="#4a6e96" glowHex="#5ebcff" trimHex="#ffd888" />
      </group>
    );
  }

  if (cityId === 'cn-foshan') {
    return (
      <group>
        <BroadcastTower u={u} x={15.1} y={terrain.at(15.1, 182.4)} z={182.4} height={23.8} baseHex="#c0c8d2" deckGlow="#ff6ca2" ringGlow="#ffd47e" />
        <TaperedPrismTower u={u} x={53.6} y={terrain.at(53.6, 681.5)} z={681.5} height={25.0} width={4.0} tiers={3} baseHex="#4e749a" glowHex="#5ec0ff" trimHex="#ffe098" />
      </group>
    );
  }

  if (cityId === 'cn-dongguan') {
    return (
      <group>
        <TaperedPrismTower u={u} x={83.3} y={terrain.at(83.3, 174.8)} z={174.8} height={42.3} width={4.8} tiers={4} baseHex="#466e98" glowHex="#5cc0ff" trimHex="#ffe098" />
        <TaperedPrismTower u={u} x={-122.6} y={terrain.at(-122.6, 353.3)} z={353.3} height={45.0} width={4.8} tiers={4} baseHex="#587494" glowHex="#ffd07c" trimHex="#ffe6aa" />
      </group>
    );
  }

  if (cityId === 'mo-macau') {
    return (
      <group>
        {/* Ruins of St. Paul's (大三巴牌坊) in warm honey-granite Baroque facade */}
        <TriumphalArch u={u} x={-146.1} y={terrain.at(-146.1, -306.3)} z={-306.3} width={4.8} height={5.2} depth={1.4} rotationY={0.25} stoneHex="#d8c098" crownHex="#c8ae82" />
        {/* Hengqin IFC (339 m) across the channel */}
        <TaperedPrismTower u={u} x={-264.3} y={terrain.at(-264.3, 40.1)} z={40.1} height={33.9} width={4.4} tiers={4} baseHex="#4c749c" glowHex="#5ec2ff" trimHex="#ffe09c" />
      </group>
    );
  }

  return null;
}
