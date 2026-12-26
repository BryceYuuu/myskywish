import type { Terrain } from './city-data';
import { leifeng, leifengY } from './leifeng';

type Shot = { label: string; x: number; z: number; aim: number; radius: number; azimuth: number; rise: number; width: number; spire?: number };
export const hangzhouShots: Shot[] = [
  { label: '雷峰塔', x: leifeng.x, z: leifeng.z, aim: leifengY(6.25), spire: leifengY(11.66),
    radius: 24*leifeng.scale, azimuth: -.16, rise: 5.65*leifeng.scale, width: 11.8*leifeng.scale },
  { label: '断桥', x: -96.2, z: -77.4, aim: 1.45, radius: 20, azimuth: -.35, rise: 2.35, width: 23 },
  { label: '三潭印月', x: -142, z: 141, aim: 1.6, radius: 30, azimuth: .25, rise: 3.35, width: 28 },
  { label: '六和塔', x: -306.8, z: 591.4, aim: 6.4, spire: 13.12, radius: 25, azimuth: -.66, rise: 3, width: 12.5 },
  { label: '钱江新城', x: 461, z: 69, aim: 4, radius: 47, azimuth: .82, rise: 10, width: 55 },
  { label: '杭州之门', x: 678.55, z: 245.8, aim: 15, radius: 62, azimuth: .87, rise: 15, width: 31 },
];

export function hangzhouView(index: number, terrain: Terrain, aspect: number) {
  const shot = hangzhouShots[index];
  const { x, z, azimuth } = shot;
  const portrait = aspect < .85;
  const y = terrain.at(x, z) + shot.aim;
  const r = Math.max(shot.radius, shot.width / (.78 * Math.max(.32, aspect)));
  const lift = portrait ? r * .055 : 0;
  return {
    target: [x, y + lift, z] as [number, number, number],
    position: [x + Math.sin(azimuth) * r, y + shot.rise * r / shot.radius + (portrait ? r*.105 : 0), z + Math.cos(azimuth) * r] as [number, number, number],
  };
}

/** Frame the lake from the southwest, with the city still reachable by zooming out. */
export function westLakeView(aspect: number) {
  const portrait = Math.max(0, Math.min(1,(1.28-aspect)/.8));
  const reach = Math.max(1, Math.min(2.24, 1.28 / aspect));
  const x = -174 + portrait*10, z = 109;
  return {
    target: [x, 15, z] as [number, number, number],
    position: [x - (117-71*portrait) * reach, (78+14*portrait) * reach, z + 286 * reach] as [number, number, number],
  };
}

/** Fit the original 8 km radius map, including the near rim of the disc. */
export function cityOverview(aspect: number) {
  const reach = Math.min(3, Math.max(1, 1.18 / aspect));
  return {
    target: [0, 0, 0] as [number, number, number],
    position: [1250 * reach, 966 * reach, 1660 * reach] as [number, number, number],
  };
}
