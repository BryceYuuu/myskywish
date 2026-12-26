'use client';
import {
  ChinesePagoda,
  TaperedPrismTower,
  type SculptProps,
} from './kit';

export default function CnTier3SouthIslandsLandmarks({ cityId, terrain, u }: SculptProps) {
  if (cityId === 'cn-kunming') {
    return (
      <group>
        {/* Spring City 66 (350 m) & Wanda Twin Towers (317 m) */}
        <TaperedPrismTower u={u} x={111.0} y={terrain.at(111.0, 3.2)} z={3.2} height={35.0} width={4.6} tiers={4} baseHex="#4a7298" glowHex="#60beff" trimHex="#ffe098" />
        <TaperedPrismTower u={u} x={5.2} y={terrain.at(5.2, 329.8)} z={329.8} height={31.7} width={4.0} tiers={3} baseHex="#5c7896" glowHex="#ffd07c" trimHex="#ffe6a8" />
        <TaperedPrismTower u={u} x={4.8} y={terrain.at(4.8, 315.5)} z={315.5} height={31.7} width={4.0} tiers={3} baseHex="#5c7896" glowHex="#ffd07c" trimHex="#ffe6a8" />
        {/* Daguan Pavilion & East Pagoda */}
        <ChinesePagoda u={u} x={-389.7} y={terrain.at(-389.7, 153.0)} z={153.0} tiers={3} height={5.6} baseRadius={2.2} bodyHex="#a83e30" roofHex="#d8a238" glowHex="#ffc652" />
        <ChinesePagoda u={u} x={5.3} y={terrain.at(5.3, 89.0)} z={89.0} tiers={7} height={7.6} baseRadius={1.8} bodyHex="#c4a074" roofHex="#8a6e4c" glowHex="#ffc864" />
      </group>
    );
  }

  if (cityId === 'cn-nanning') {
    return (
      <group>
        <TaperedPrismTower u={u} x={655.9} y={terrain.at(655.9, 7.8)} z={7.8} height={32.5} width={4.2} tiers={3} baseHex="#4a7c82" glowHex="#4ed8c4" trimHex="#ffe29c" />
        {/* Qingxiu Mountain Longxiang Pagoda */}
        <ChinesePagoda u={u} x={354.0} y={terrain.at(354.0, 217.3)} z={217.3} tiers={9} height={8.8} baseRadius={2.0} bodyHex="#c48a54" roofHex="#38765c" glowHex="#ffc658" />
      </group>
    );
  }

  if (cityId === 'cn-guiyang') {
    return (
      <group>
        {/* Wenchang Pavilion */}
        <ChinesePagoda u={u} x={5.7} y={terrain.at(5.7, -24.3)} z={-24.3} tiers={3} height={5.6} baseRadius={2.0} bodyHex="#a63c2e" roofHex="#44525c" glowHex="#ffc458" />
      </group>
    );
  }

  if (cityId === 'cn-nanchang') {
    return (
      <group>
        {/* Greenland Central Plaza Twin Towers (303 m) */}
        <TaperedPrismTower u={u} x={-392.0} y={terrain.at(-392.0, -161.6)} z={-161.6} height={30.3} width={4.2} tiers={3} baseHex="#4c7298" glowHex="#5ec0ff" trimHex="#ffe098" />
        <TaperedPrismTower u={u} x={-395.7} y={terrain.at(-395.7, -151.5)} z={-151.5} height={30.3} width={4.2} tiers={3} baseHex="#4c7298" glowHex="#5ec0ff" trimHex="#ffe098" />
        {/* Shengjin Pagoda */}
        <ChinesePagoda u={u} x={48.4} y={terrain.at(48.4, 119.7)} z={119.7} tiers={7} height={7.8} baseRadius={1.9} bodyHex="#bc8656" roofHex="#7a5e44" glowHex="#ffc658" />
      </group>
    );
  }

  if (cityId === 'cn-haikou') {
    return (
      <group>
        <TaperedPrismTower u={u} x={-519.7} y={terrain.at(-519.7, 161.7)} z={161.7} height={28.8} width={4.2} tiers={3} baseHex="#3e7c8a" glowHex="#4ed8d0" trimHex="#ffe29c" />
      </group>
    );
  }

  if (cityId === 'cn-wenzhou') {
    return (
      <group>
        <TaperedPrismTower u={u} x={208.2} y={terrain.at(208.2, -117.7)} z={-117.7} height={38.9} width={4.6} tiers={4} baseHex="#4a729a" glowHex="#5ec0ff" trimHex="#ffe098" />
        {/* Jiangxin Island Twin Ancient Pagodas */}
        <ChinesePagoda u={u} x={-178.0} y={terrain.at(-178.0, -236.9)} z={-236.9} tiers={6} height={6.4} baseRadius={1.6} bodyHex="#b4865c" roofHex="#765c46" glowHex="#ffc45c" />
        <ChinesePagoda u={u} x={-167.5} y={terrain.at(-167.5, -236.9)} z={-236.9} tiers={6} height={6.4} baseRadius={1.6} bodyHex="#b4865c" roofHex="#765c46" glowHex="#ffc45c" />
      </group>
    );
  }

  if (cityId === 'cn-quanzhou') {
    return (
      <group>
        <TaperedPrismTower u={u} x={266.6} y={terrain.at(266.6, 201.8)} z={201.8} height={36.2} width={4.4} tiers={4} baseHex="#4a729a" glowHex="#5ec0ff" trimHex="#ffe098" />
      </group>
    );
  }


  if (cityId === 'tw-kaohsiung') {
    return (
      <group>
        {/* Lotus Pond Dragon & Tiger Twin Pagodas in crimson & gold */}
        <ChinesePagoda u={u} x={64.0} y={terrain.at(64.0, -637.8)} z={-637.8} tiers={7} height={6.8} baseRadius={1.6} bodyHex="#be3c30" roofHex="#e0ac34" glowHex="#ffc452" />
        <ChinesePagoda u={u} x={70.8} y={terrain.at(70.8, -637.8)} z={-637.8} tiers={7} height={6.8} baseRadius={1.6} bodyHex="#be3c30" roofHex="#e0ac34" glowHex="#ffc452" />
      </group>
    );
  }

  if (cityId === 'tw-taichung') {
    return (
      <group>
        {/* The two lakeside pavilions now belong to the Taichung district. */}
        <TaperedPrismTower u={u} x={-292.9} y={terrain.at(-292.9, -124.6)} z={-124.6} height={22.0} width={4.0} tiers={3} baseHex="#4c749a" glowHex="#60baff" trimHex="#ffe098" />
      </group>
    );
  }

  return null;
}
