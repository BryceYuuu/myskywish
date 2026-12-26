'use client';
import { Suspense, lazy, type ComponentType } from 'react';
import type { BufferGeometry } from 'three';
import type { Light } from '../city-shaders';
import type { Terrain } from '../city-data';
import type { SculptProps } from './kit';

export { getSculptExclude, SCULPTED_CITY_IDS, SCULPT_EXCLUDES, type ExcludeSite } from './excludes';

const shanghai = () => import('../shanghai-landmarks');
const LazyShanghai = lazy(shanghai);

function sculpt(load: () => Promise<{default: ComponentType<SculptProps>}>) {
  return { load, View: lazy(load) };
}
const LazyHangzhou = sculpt(() => import('./hangzhou'));
const LazyCnEast = sculpt(() => import('./cn-tier1-east'));
const LazyCnNorthWest = sculpt(() => import('./cn-tier1-north-west'));
const LazyCnSouth = sculpt(() => import('./cn-tier1-south'));
const LazyWorldEurope = sculpt(() => import('./world-europe'));
const LazyWorldAmericas = sculpt(() => import('./world-americas'));
const LazyWorldApacMea = sculpt(() => import('./world-apac-mea'));
const LazyCnTier2East = sculpt(() => import('./cn-tier2-east'));
const LazyCnTier2NorthSouth = sculpt(() => import('./cn-tier2-north-south'));
const LazyCnTier3NorthWest = sculpt(() => import('./cn-tier3-north-west'));
const LazyCnTier3SouthIslands = sculpt(() => import('./cn-tier3-south-islands'));

const PACK_BY_CITY: Record<string, ReturnType<typeof sculpt>> = {
  'cn-hangzhou': LazyHangzhou,
  'cn-nanjing': LazyCnEast,
  'cn-wuhan': LazyCnEast,
  'cn-beijing': LazyCnNorthWest,
  'cn-chongqing': LazyCnNorthWest,
  'cn-chengdu': LazyCnNorthWest,
  'cn-guangzhou': LazyCnSouth,
  'cn-shenzhen': LazyCnSouth,
  'hk-hong-kong': LazyCnSouth,
  'tw-taipei': LazyCnSouth,
  'fr-paris': LazyWorldEurope,
  'gb-london': LazyWorldEurope,
  'it-rome': LazyWorldEurope,
  'de-berlin': LazyWorldEurope,
  'tr-istanbul': LazyWorldEurope,
  'ru-moscow': LazyWorldEurope,
  'nl-amsterdam': LazyWorldEurope,
  'us-new-york': LazyWorldAmericas,
  'us-san-francisco': LazyWorldAmericas,
  'us-chicago': LazyWorldAmericas,
  'us-los-angeles': LazyWorldAmericas,
  'jp-tokyo': LazyWorldApacMea,
  'jp-osaka': LazyWorldApacMea,
  'kr-seoul': LazyWorldApacMea,
  'sg-singapore': LazyWorldApacMea,
  'my-kuala-lumpur': LazyWorldApacMea,
  'ae-dubai': LazyWorldApacMea,
  'au-sydney': LazyWorldApacMea,
  'th-bangkok': LazyWorldApacMea,
  'cn-suzhou': LazyCnTier2East,
  'cn-qingdao': LazyCnTier2East,
  'cn-xiamen': LazyCnTier2East,
  'cn-ningbo': LazyCnTier2East,
  'cn-hefei': LazyCnTier2East,
  'cn-fuzhou': LazyCnTier2East,
  'cn-jinan': LazyCnTier2East,
  'cn-wuxi': LazyCnTier2East,
  'cn-xian': LazyCnTier2NorthSouth,
  'cn-tianjin': LazyCnTier2NorthSouth,
  'cn-changsha': LazyCnTier2NorthSouth,
  'cn-zhengzhou': LazyCnTier2NorthSouth,
  'cn-dalian': LazyCnTier2NorthSouth,
  'cn-shenyang': LazyCnTier2NorthSouth,
  'cn-foshan': LazyCnTier2NorthSouth,
  'cn-dongguan': LazyCnTier2NorthSouth,
  'mo-macau': LazyCnTier2NorthSouth,
  'cn-harbin': LazyCnTier3NorthWest,
  'cn-changchun': LazyCnTier3NorthWest,
  'cn-taiyuan': LazyCnTier3NorthWest,
  'cn-shijiazhuang': LazyCnTier3NorthWest,
  'cn-lanzhou': LazyCnTier3NorthWest,
  'cn-lhasa': LazyCnTier3NorthWest,
  'cn-urumqi': LazyCnTier3NorthWest,
  'cn-kunming': LazyCnTier3SouthIslands,
  'cn-nanning': LazyCnTier3SouthIslands,
  'cn-guiyang': LazyCnTier3SouthIslands,
  'cn-nanchang': LazyCnTier3SouthIslands,
  'cn-haikou': LazyCnTier3SouthIslands,
  'cn-wenzhou': LazyCnTier3SouthIslands,
  'cn-quanzhou': LazyCnTier3SouthIslands,
  'tw-kaohsiung': LazyCnTier3SouthIslands,
  'tw-taichung': LazyCnTier3SouthIslands,
};

// Share the exact same module paths for prefetch and the eventual lazy render.
export function prepareSculpt(cityId: string) {
  return cityId === 'cn-shanghai' ? shanghai() : PACK_BY_CITY[cityId]?.load();
}

/** Renders the lazy-loaded sculpted 3D landmark pack for the current city (zero bundle/memory cost on other cities). */
export function CitySculptedLandmarks({ cityId, terrain, u, buildings, season }: { buildings?: BufferGeometry; cityId?: string; terrain: Terrain; u: Light; season?: 'christmas' | 'classic' | null }) {
  if (!cityId) return null;
  if (cityId === 'cn-shanghai') {
    return <Suspense fallback={null}><LazyShanghai buildings={buildings} terrain={terrain} u={u} /></Suspense>;
  }
  const Pack = PACK_BY_CITY[cityId]?.View;
  if (!Pack) return null;
  return <Suspense fallback={null}><Pack cityId={cityId} terrain={terrain} u={u} season={season} /></Suspense>;
}
