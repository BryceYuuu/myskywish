import * as THREE from 'three';
import { UNIT, type CityFile, type Terrain } from './city-data';

export type CityThemeId =
  | 'cn-imperial'
  | 'east-asia'
  | 'euro-classic'
  | 'mediterranean'
  | 'north-america'
  | 'desert-gold'
  | 'tropical-vibrant';

export type CityPalette = {
  id: CityThemeId;
  /** 4 low/mid-rise facade wall tones (daylight architectural character). */
  walls: [string, string, string, string];
  /** 4 roof tones (terracotta, zinc-slate, charcoal tile, copper, etc.). */
  roofs: [string, string, string, string];
  /** Landmark heritage night floodlight warm tone & hero tower night accent tone. */
  landmarkWarm: string;
  landmarkCool: string;
  /** River/bay nighttime skyline reflection accent colors (warm shore + skyline core). */
  waterWarm: string;
  waterCool: string;
  /** 4 miniature 3D park tree canopy colors matched to regional climate. */
  trees: [string, string, string, string];
};

/**
 * Calm, museum-grade architectural maquette palettes for daytime (subtle harmonious stone & slate tones
 * so thousands of dense roofs never turn into noisy confetti), paired with vibrant curated landmark/night accents.
 */
const PALETTES: Record<CityThemeId, CityPalette> = {
  'cn-imperial': {
    id: 'cn-imperial',
    walls: ['#dcd4c6', '#d6cebe', '#cfc6b6', '#d9d0c0'],
    roofs: ['#9e9b94', '#a7a298', '#96948f', '#aba498'],
    landmarkWarm: '#ffb842',
    landmarkCool: '#46a8ff',
    waterWarm: '#ffb44c',
    waterCool: '#54a4ff',
    trees: ['#44743f', '#588c4d', '#346036', '#6d924d'],
  },
  'east-asia': {
    id: 'east-asia',
    walls: ['#dfd9ce', '#d8d5cc', '#d4d0c6', '#dcd8cf'],
    roofs: ['#9ea4aa', '#a6a8ac', '#969ea6', '#adaaa2'],
    landmarkWarm: '#ffbe4c',
    landmarkCool: '#3eb2ff',
    waterWarm: '#ffb250',
    waterCool: '#44b2ff',
    trees: ['#42783e', '#58924f', '#326237', '#6c9a52'],
  },
  'euro-classic': {
    id: 'euro-classic',
    walls: ['#e2d9c8', '#dcd2be', '#d6cbb6', '#e0d6c4'],
    roofs: ['#909ba6', '#9aa1a8', '#8994a0', '#a49e96'],
    landmarkWarm: '#ffbe52',
    landmarkCool: '#7eb6ff',
    waterWarm: '#ffba58',
    waterCool: '#68a6f5',
    trees: ['#3f6e3c', '#538247', '#688648', '#315634'],
  },
  mediterranean: {
    id: 'mediterranean',
    walls: ['#e6dac6', '#e0d1b8', '#d9c8ae', '#e2d4be'],
    roofs: ['#ba876e', '#c29278', '#b07e66', '#c69a82'],
    landmarkWarm: '#ffb84a',
    landmarkCool: '#6eb8ff',
    waterWarm: '#ffb04e',
    waterCool: '#60a0ee',
    trees: ['#457238', '#5e8644', '#355a30', '#74904d'],
  },
  'north-america': {
    id: 'north-america',
    walls: ['#dad4ca', '#d2cdc4', '#ccc8c0', '#ddd7ce'],
    roofs: ['#969ca4', '#9fa2a6', '#8e959e', '#a6a29c'],
    landmarkWarm: '#ffc45e',
    landmarkCool: '#44aeff',
    waterWarm: '#ffb856',
    waterCool: '#4caaff',
    trees: ['#42763d', '#568c48', '#346035', '#74924c'],
  },
  'desert-gold': {
    id: 'desert-gold',
    walls: ['#e5d6bc', '#decba8', '#d6c19e', '#e2d2b6'],
    roofs: ['#c8b596', '#bfa988', '#ccb99c', '#b8a484'],
    landmarkWarm: '#ffc248',
    landmarkCool: '#38d6e0',
    waterWarm: '#ffbe4c',
    waterCool: '#3cccd8',
    trees: ['#4c7838', '#628e44', '#3a6030', '#74924a'],
  },
  'tropical-vibrant': {
    id: 'tropical-vibrant',
    walls: ['#e2d8c6', '#dcd0bc', '#d6c8b2', '#dfd4c2'],
    roofs: ['#ad8876', '#a49386', '#b4927e', '#9c968e'],
    landmarkWarm: '#ffb444',
    landmarkCool: '#3ad6be',
    waterWarm: '#ffae48',
    waterCool: '#3cccbc',
    trees: ['#326e38', '#468844', '#265830', '#5c984b'],
  },
};

const CN_IMPERIAL_IDS = new Set([
  'cn-beijing', 'cn-xian', 'cn-nanjing', 'cn-luoyang', 'cn-kaifeng', 'cn-taiyuan', 'cn-datong',
  'cn-jinan', 'cn-shenyang', 'cn-harbin', 'cn-changchun', 'cn-tianjin', 'cn-zhengzhou',
  'cn-shijiazhuang', 'cn-lanzhou', 'cn-lhasa', 'cn-urumqi', 'cn-hohhot', 'cn-qingdao', 'cn-dalian',
  'cn-xining', 'cn-yinchuan', 'cn-baotou', 'cn-tangshan', 'cn-qinhuangdao', 'cn-yantai', 'cn-weifang',
]);

const MEDITERRANEAN_PREFIXES = new Set(['it', 'es', 'pt', 'gr', 'tr']);
const EURO_PREFIXES = new Set(['fr', 'gb', 'de', 'at', 'cz', 'hu', 'ch', 'nl', 'be', 'pl', 'dk', 'se', 'no', 'fi', 'ie', 'is', 'ru']);
const NORTH_AMERICA_PREFIXES = new Set(['us', 'ca', 'au', 'nz']);
const DESERT_PREFIXES = new Set(['ae', 'qa', 'eg', 'ma']);
const EAST_ASIA_PREFIXES = new Set(['cn', 'tw', 'hk', 'mo', 'jp', 'kr']);
const CN_IMPERIAL_PREFIXES = new Set(['mn', 'kz', 'uz']);

/** Selects a rich regional architectural & botanical color palette for any of the 234 3D cities. */
export function resolveCityPalette(cityId?: string): CityPalette {
  const id = (cityId || '').toLowerCase();
  if (id === 'fr-nice') return PALETTES.mediterranean;
  if (CN_IMPERIAL_IDS.has(id)) return PALETTES['cn-imperial'];
  const prefix = id.split('-')[0];
  if (CN_IMPERIAL_PREFIXES.has(prefix)) return PALETTES['cn-imperial'];
  if (EAST_ASIA_PREFIXES.has(prefix)) return PALETTES['east-asia'];
  if (MEDITERRANEAN_PREFIXES.has(prefix)) return PALETTES.mediterranean;
  if (EURO_PREFIXES.has(prefix)) return PALETTES['euro-classic'];
  if (NORTH_AMERICA_PREFIXES.has(prefix)) return PALETTES['north-america'];
  if (DESERT_PREFIXES.has(prefix)) return PALETTES['desert-gold'];
  return PALETTES['tropical-vibrant'];
}

export type LandmarkCrown = {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** 0 = warm architectural gold, 1 = cool skyscraper sapphire/cyan, 2 = rose-gold accent */
  tone: number;
};

export type CityAnalysis = {
  /** Maximum building height in decimetres (same unit as `b.h`). */
  maxH: number;
  /** Per-building architectural tier: 0 low, 1 mid, 2 high-rise glass, 3 heritage landmark, 4 hero tower landmark. */
  tiers: Uint8Array;
  /** Weighted skyline focus point (world units) for water reflections & smart camera framing. */
  skylineCenter: [number, number];
  /** Top landmark crowns for subtle glowing pinnacle rings/beacons. */
  crowns: LandmarkCrown[];
  /** Indices of labels that represent key architectural landmarks (prioritized in screen-space projection). */
  landmarkLabelIndices: Set<number>;
};

const HERITAGE_HINT = /宫|庙|寺|塔|坛|陵|城|阁|楼|殿|门|桥|馆|院|教堂|广场|大本钟|伦敦眼|歌剧院|凯旋门|铁塔|外滩|古|湖|街|巷|滩|园|岛|palace|cathedral|basilica|castle|temple|shrine|mosque|museum|opera|tower|abbey|forum|colosseum|acropolis|duomo|gate|arch|bridge|kremlin|alhambra|lake|bund|old town/i;
const CBD_HUB_HINT = /新城|国贸|陆家嘴|珠江|福田|南山|中环|铜锣湾|尖沙咀|旺角|武林|春熙|太古|新街口|解放碑|观音桥|五四|奥体|CBD|金融|商务|中心|广场|时代广场|新宿|涩谷|六本木|银座|丸之内|拉德芳斯|金丝雀|曼哈顿|midtown|downtown|financial|square|plaza|harbour|bay|marina|skyline|city center|centre/i;

function footprintStats(flat: number[]) {
  const n = flat.length / 2;
  let cx = 0, cz = 0, area2 = 0;
  for (let i = 0; i < flat.length; i += 2) {
    const x1 = flat[i] / UNIT, z1 = flat[i + 1] / UNIT;
    const j = (i + 2) % flat.length;
    const x2 = flat[j] / UNIT, z2 = flat[j + 1] / UNIT;
    cx += x1; cz += z1;
    area2 += x1 * z2 - x2 * z1;
  }
  return { cx: cx / Math.max(1, n), cz: cz / Math.max(1, n), area: Math.abs(area2) * 0.5 };
}

/** Builds a fast spatial grid of MAJOR shoreline/riverbank cells (~160 m promenade ribbon), skipping tiny ditches & ponds. */
function buildWaterfrontGrid(file: CityFile): Set<string> {
  const cell = 16;
  const grid = new Set<string>();
  const mark = (x: number, z: number) => {
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    grid.add(`${gx},${gz}`);
    grid.add(`${gx + 1},${gz}`);
    grid.add(`${gx - 1},${gz}`);
    grid.add(`${gx},${gz + 1}`);
    grid.add(`${gx},${gz - 1}`);
  };
  const markPolyline = (flat: number[]) => {
    for (let i = 0; i < flat.length; i += 2) {
      const x1 = flat[i] / UNIT, z1 = flat[i + 1] / UNIT;
      mark(x1, z1);
      if (i + 2 < flat.length) {
        const x2 = flat[i + 2] / UNIT, z2 = flat[i + 3] / UNIT;
        const dist = Math.hypot(x2 - x1, z2 - z1);
        if (dist > 14) {
          const steps = Math.min(28, Math.ceil(dist / 14));
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            mark(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t);
          }
        }
      }
    }
  };
  // Only major rivers (width >= 18 decimetres / 18 m+) and large lakes/harbors (> 22 world units across).
  for (const r of file.rivers) {
    if (r.w >= 18) markPolyline(r.p);
  }
  for (const poly of file.water) {
    const outer = poly[0];
    if (!outer || outer.length < 6) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < outer.length; i += 2) {
      const px = outer[i] / UNIT, pz = outer[i + 1] / UNIT;
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
    }
    if (Math.max(maxX - minX, maxZ - minZ) >= 22) markPolyline(outer);
  }
  return grid;
}

/**
 * Analyzes any 3D city file in a single fast pass (< 8 ms) to classify architectural tiers,
 * illuminate ALL famous labeled districts, waterfront promenades, and multi-center CBD skylines,
 * find the skyline center for water reflections, and place glowing crown beacons.
 */
export function analyzeCityScene(
  file: CityFile,
  terrain: Terrain,
  exclude?: (cx: number, cz: number, heightWorld: number) => boolean,
): CityAnalysis {
  const count = file.buildings.length;
  const tiers = new Uint8Array(count);
  const R = file.radius / 10;

  type Candidate = { idx: number; cx: number; cz: number; h: number; area: number; real: boolean };
  const candidates: Candidate[] = [];
  let maxH = 0;

  for (let i = 0; i < count; i++) {
    const b = file.buildings[i];
    const bh = Number.isFinite(b.h) && b.h > 0 && b.h <= 900 ? b.h : 12;
    if (bh > maxH) maxH = bh;
    if (b.p.length < 6) continue;
    const { cx, cz, area } = footprintStats(b.p);
    if (exclude && exclude(cx, cz, bh / 10)) continue;
    candidates.push({ idx: i, cx, cz, h: bh, area, real: !b.f && !!b.r });
  }

  // Adaptive thresholds so historic lower-rise cities (Florence, Kyoto, Prague) and megacities (NYC, Hangzhou) both shine.
  const towerCutoff = Math.max(42, Math.min(82, maxH * 0.28));
  const midCutoff = Math.max(18, Math.min(34, towerCutoff * 0.44));
  const heroFloor = Math.max(36, maxH * 0.36);

  for (let i = 0; i < count; i++) {
    const b = file.buildings[i];
    if (b.h >= towerCutoff && !b.f) tiers[i] = 2;
    else if (b.h >= midCutoff) tiers[i] = 1;
    else tiers[i] = 0;
  }

  const landmarkLabelIndices = new Set<number>();
  const heroIndices = new Set<number>();
  const crowns: LandmarkCrown[] = [];
  const crownPositions: [number, number][] = [];

  const pushCrown = (cand: Candidate, tone: number) => {
    if (crowns.length >= 32) return;
    for (const [px, pz] of crownPositions) {
      if (Math.hypot(cand.cx - px, cand.cz - pz) < 8.5) return;
    }
    crownPositions.push([cand.cx, cand.cz]);
    const approxR = Math.max(1.2, Math.min(4.2, Math.sqrt(Math.max(1, cand.area) / Math.PI) * 0.96));
    crowns.push({
      x: cand.cx,
      y: terrain.at(cand.cx, cand.cz) + cand.h / 10 + 0.38,
      z: cand.cz,
      radius: approxR,
      tone,
    });
  };

  // 1. Illuminate EVERY curated label in the city with generous district/scenic/CBD zone radii so no famous area is missed.
  file.labels.forEach((label, labelIdx) => {
    const lx = label.x / 10, lz = label.z / 10;
    const isNamedTower = !label.district && label.h > 0;
    const isCbdHub = CBD_HUB_HINT.test(label.name);
    const isHeritageSpot = !!label.district && HERITAGE_HINT.test(label.name);
    if (isNamedTower || isHeritageSpot || isCbdHub) landmarkLabelIndices.add(labelIdx);

    if (isNamedTower) {
      // Promote the named landmark tower itself PLUS the surrounding CBD cluster (~360 m radius).
      let best: Candidate | null = null;
      let bestScore = -Infinity;
      for (const c of candidates) {
        if (file.buildings[c.idx].f) continue;
        const d = Math.hypot(c.cx - lx, c.cz - lz);
        if (d > 36) continue;
        if (d < 6.5) {
          const score = c.h * (c.real ? 1.3 : 1) - d * 12;
          if (score > bestScore) { bestScore = score; best = c; }
        }
        if (c.h >= towerCutoff * 0.9) {
          tiers[c.idx] = 4;
          heroIndices.add(c.idx);
        } else if (d < 22 && c.h >= midCutoff) {
          if (tiers[c.idx] < 3) tiers[c.idx] = 3;
        }
      }
      if (best) {
        tiers[best.idx] = 4;
        heroIndices.add(best.idx);
        pushCrown(best, heroIndices.size % 3 === 0 ? 2 : heroIndices.size % 2);
      }
    } else if (isCbdHub) {
      // Major commercial / CBD districts (Qianjiang New City, Wulin Square, Guomao, Jiefangbei, Times Square, etc.):
      // illuminate the entire ~460 m district!
      for (const c of candidates) {
        if (file.buildings[c.idx].f) continue;
        const d = Math.hypot(c.cx - lx, c.cz - lz);
        if (d > 46) continue;
        if (c.h >= towerCutoff * 0.85) {
          tiers[c.idx] = 4;
          heroIndices.add(c.idx);
        } else if (c.h >= 16) {
          if (tiers[c.idx] < 3) tiers[c.idx] = 3;
        }
      }
    } else {
      // All other curated scenic, historic, lakeside, old-street, and bridge labels (West Lake, Hefang St, Leifeng Pagoda,
      // Forbidden City, Louvre, Colosseum, Hongyadong, etc.): warm multi-block cultural glow (~320 m radius).
      for (const c of candidates) {
        if (file.buildings[c.idx].f) continue;
        const d = Math.hypot(c.cx - lx, c.cz - lz);
        if (d > 32) continue;
        if (c.h >= towerCutoff) {
          tiers[c.idx] = 4;
          heroIndices.add(c.idx);
        } else if (c.h >= 10) {
          if (tiers[c.idx] < 3) tiers[c.idx] = 3;
        }
      }
    }
  });

  // 2. Automatic Major Waterfront Promenade Glow along wide rivers, major lakes, and harbors.
  const waterGrid = buildWaterfrontGrid(file);
  if (waterGrid.size > 0) {
    for (const c of candidates) {
      if (file.buildings[c.idx].f || c.h < 22) continue;
      const key = `${Math.floor(c.cx / 16)},${Math.floor(c.cz / 16)}`;
      if (!waterGrid.has(key)) continue;
      if (c.h >= towerCutoff * 0.9) {
        tiers[c.idx] = 4;
        heroIndices.add(c.idx);
      } else if (tiers[c.idx] < 3) {
        tiers[c.idx] = 3;
      }
    }
  }

  // 3. Automatically promote the city's Top signature tall skyline buildings across all urban sub-centers.
  const sorted = [...candidates]
    .filter(c => !file.buildings[c.idx].f)
    .sort((a, b) => (b.h * (b.real ? 1.12 : 0.92)) - (a.h * (a.real ? 1.12 : 0.92)));
  let autoCount = 0;
  for (const c of sorted) {
    if (autoCount >= 90) break;
    if (c.h < heroFloor && autoCount >= 18) break;
    if (c.h < 28) break;
    tiers[c.idx] = 4;
    if (!heroIndices.has(c.idx)) {
      heroIndices.add(c.idx);
      autoCount++;
    }
    pushCrown(c, crowns.length % 4 === 0 ? 2 : crowns.length % 2);
  }

  // Weighted skyline centroid for universal river/bay reflections and smart camera framing.
  let wx = 0, wz = 0, wSum = 0;
  const topForCenter = sorted.slice(0, Math.min(45, sorted.length));
  for (const c of topForCenter) {
    const dist = Math.hypot(c.cx, c.cz);
    if (dist > R * 0.72) continue;
    const weight = Math.pow(Math.max(1, c.h / 10), 1.6) * (tiers[c.idx] === 4 ? 2.4 : 1);
    wx += c.cx * weight;
    wz += c.cz * weight;
    wSum += weight;
  }
  let sx = wSum > 0 ? wx / wSum : 0;
  let sz = wSum > 0 ? wz / wSum : 0;
  const sr = Math.hypot(sx, sz);
  if (sr > R * 0.36) {
    const clampK = (R * 0.36) / sr;
    sx *= clampK;
    sz *= clampK;
  }

  return {
    maxH: Math.max(40, maxH),
    tiers,
    skylineCenter: [sx, sz],
    crowns,
    landmarkLabelIndices,
  };
}

/** Exact world coordinates (1 unit = 10 m) of Shanghai's sculpted hero landmarks. */
const SHANGHAI_HERO_SITES = [
  { x: 145.22, z: -153.56, r: 6.2 },
  { x: 203.25, z: -83.29, r: 5.8 },
  { x: 218.99, z: -94.57, r: 5.8 },
  { x: 203.68, z: -102.25, r: 5.2 },
] as const;

/** Suppress crude flat OSM extrusions right underneath Shanghai's sculpted hero towers. */
export function shanghaiBuildingExclude(cx: number, cz: number, heightWorld: number): boolean {
  if (heightWorld < 4) return false;
  for (const s of SHANGHAI_HERO_SITES) {
    if (Math.hypot(cx - s.x, cz - s.z) < s.r) return true;
  }
  return false;
}

/** Builds shader-ready THREE.Color uniforms for the resolved regional palette. */
export function paletteUniforms(palette: CityPalette, skylineCenter: [number, number], radiusWorld: number) {
  return {
    uWall0: { value: new THREE.Color(palette.walls[0]) },
    uWall1: { value: new THREE.Color(palette.walls[1]) },
    uWall2: { value: new THREE.Color(palette.walls[2]) },
    uWall3: { value: new THREE.Color(palette.walls[3]) },
    uRoof0: { value: new THREE.Color(palette.roofs[0]) },
    uRoof1: { value: new THREE.Color(palette.roofs[1]) },
    uRoof2: { value: new THREE.Color(palette.roofs[2]) },
    uRoof3: { value: new THREE.Color(palette.roofs[3]) },
    uLandmarkWarm: { value: new THREE.Color(palette.landmarkWarm) },
    uLandmarkCool: { value: new THREE.Color(palette.landmarkCool) },
    uWaterWarm: { value: new THREE.Color(palette.waterWarm) },
    uWaterCool: { value: new THREE.Color(palette.waterCool) },
    uSkylineCenter: { value: new THREE.Vector2(skylineCenter[0], skylineCenter[1]) },
    uCityRadius: { value: radiusWorld },
  };
}
