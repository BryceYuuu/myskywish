import { RoofSites, type roofFocus } from './roof-sites';
import { westLakeCanopy } from './west-lake';
import {extents,footprintBand} from './street-ranges';
import {attachCells, BuildingCells} from './building-cells';
import { nearRiver } from './nanjing/river';
import * as THREE from 'three';

/** One world unit is 10 metres; the data file stores decimetres. */
export const UNIT = 100;

export type CityFile = {
  city: string; radius: number; attribution: string;
  buildings: { h: number; p: number[]; r?: 1; f?: 1 }[];
  roads: { w: number; p: number[] }[];
  /** Polygons as rings (first outer, then holes), filled even-odd. */
  water: number[][][]; rivers: { w: number; p: number[] }[]; green: { r: number[][]; f?: 1 }[];
  labels: { name: string; x: number; z: number; h: number; district?: 1 }[];
  /** `sea`: the DEM marks sea cells with 0 (coastal cities whose sea OSM only draws as a coastline). */
  dem?: { src: string; grid: number; sea?: 1; relief?: number };
  /** Coordinates stored as differences from the previous point; undone by decodeCity. */
  delta?: 1; unit?: 'decimetre' | 'metre';
};

export function decodeCity(file: CityFile): CityFile {
  if (!file.delta) return file;
  // Files in whole metres (scripts/city_metres.py) are scaled back to decimetres, which the rest uses.
  const scale = file.unit === 'metre' ? 10 : 1;
  const undo = (flat: number[]) => { for (let i = 2; i < flat.length; i++) flat[i] += flat[i - 2]; if (scale !== 1) for (let i = 0; i < flat.length; i++) flat[i] *= scale; };
  file.buildings.forEach(b => undo(b.p)); file.roads.forEach(r => undo(r.p)); file.rivers.forEach(r => undo(r.p));
  file.water.forEach(poly => poly.forEach(undo)); file.green.forEach(g => g.r.forEach(undo));
  delete file.delta; file.unit = 'decimetre'; return file;
}

/** A single GPU upload instead of painting the entire city on three large canvases at startup. */
export async function readDistrictSurface(buffer: ArrayBuffer) {
  const bytes = typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(new Uint8Array(buffer));
  if (bytes.length !== 1024 * 1024 * 4) throw new Error('Unexpected district surface size');
  return bytes;
}

export function districtSurface(data: Uint8Array, includeBoats = false) {
  const texture = new THREE.DataTexture(data, 1024, 1024);
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  // Generic boat routes need only the water channel, in north-to-south order.
  const waterGridSize = includeBoats ? 256 : 0;
  const waterMask = new Uint8Array(waterGridSize * waterGridSize);
  for (let y = 0; y < waterGridSize; y++) {
    for (let x = 0; x < waterGridSize; x++) {
      waterMask[y * waterGridSize + x] = data[((1023 - y * 4 - 2) * 1024 + x * 4 + 2) * 4];
    }
  }
  return { day: texture, night: texture, water: texture, canopy: undefined, waterMask, waterGridSize };
}

/**
 * A city's height grid as Uint16 decimetres. scripts/build-city-dem.mjs stores it gzipped as row deltas
 * split into low and high byte planes (New York 450 KB -> 150 KB); older grids are plain Uint16.
 */
export async function readDem(buffer: ArrayBuffer, grid: number): Promise<ArrayBuffer> {
  const packed = new Uint8Array(buffer);
  if (packed[0] !== 0x1f || packed[1] !== 0x8b) return buffer;
  const bytes = typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(packed);
  const n = bytes.length / 2, heights = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const delta = ((bytes[i] | bytes[n + i] << 8) << 16) >> 16;
    heights[i] = (i % grid ? heights[i - 1] : i >= grid ? heights[i - grid] : 0) + delta;
  }
  return heights.buffer;
}

/** Serializable elevation grid backing `Terrain`, enabling exact height sampling inside Web Workers. */
export type TerrainElevation = { grid: number; radiusWorld: number; heights: Float32Array };

/** Ground height in world units, sampled from a square DEM grid that spans the island's bounding square. */
export type Terrain = { at: (x: number, z: number) => number; sea?: { grid: number; cells: Uint8Array }; elevation?: TerrainElevation };
export const flatTerrain: Terrain = { at: () => 0 };

/** Reconstructs a `Terrain` sampler from a transferred elevation grid (used inside Web Workers). */
export function terrainFromElevation(elevation?: TerrainElevation): Terrain {
  if (!elevation) return flatTerrain;
  const { grid, radiusWorld, heights: h } = elevation;
  const scale = (grid - 1) / (2 * radiusWorld);
  return {
    elevation,
    at(x, z) {
      const gx = Math.min(grid - 1.001, Math.max(0, (x + radiusWorld) * scale)), gz = Math.min(grid - 1.001, Math.max(0, (z + radiusWorld) * scale));
      const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * grid + i;
      return (h[k] * (1 - fx) + h[k + 1] * fx) * (1 - fz) + (h[k + grid] * (1 - fx) + h[k + grid + 1] * fx) * fz;
    },
  };
}

/**
 * Turns the DEM (Uint16 decimetres) into world heights. The city floor is flattened (SRTM picks up
 * rooftops as bumps) while hills keep their shape, with a gentle vertical exaggeration. Heights count
 * from the city's own valley floor (lowest 2 % of the land), so plateau cities (Lhasa, 3,640 m) float
 * like the ones by the sea.
 */
export function makeTerrain(buffer: ArrayBuffer, grid: number, radiusWorld: number, exaggeration = 2.2, withSea = false): Terrain {
  const raw = new Uint16Array(buffer); const h = new Float32Array(grid * grid);
  const land = raw.filter(v => v > 0).sort(), floor = land.length ? land[Math.floor(land.length * .02)] / 10 : 0;
  for (let i = 0; i < h.length; i++) h[i] = Math.max(0, raw[i] / 10 - floor);
  const cells = withSea ? Uint8Array.from(raw, v => v === 0 ? 255 : 0) : null;
  for (let pass = 0; pass < 2; pass++) { // light box blur
    const src = h.slice();
    for (let j = 1; j < grid - 1; j++) for (let i = 1; i < grid - 1; i++) {
      let sum = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) sum += src[(j + dj) * grid + i + di];
      h[j * grid + i] = sum / 9;
    }
  }
  for (let i = 0; i < h.length; i++) { const rel = Math.max(0, h[i] - 8); h[i] = (rel < 20 ? rel * .3 : rel - 14) * exaggeration / 10; if (cells?.[i]) h[i] = -.4; }
  const elevation: TerrainElevation = { grid, radiusWorld, heights: h };
  const base = terrainFromElevation(elevation);
  return { ...base, sea: cells ? { grid, cells } : undefined };
}

const points = (flat: number[]) => { const out: THREE.Vector2[] = []; for (let i = 0; i < flat.length; i += 2) out.push(new THREE.Vector2(flat[i] / UNIT, flat[i + 1] / UNIT)); return out; };

function hash(n: number) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/** Transferable raw attribute buffers produced by `buildingGeometryBuffers` (usable inside Web Workers). */
export type BuildingBuffers = {
  pos: Float32Array;
  nor: Float32Array | Int8Array;
  wall: Float32Array | Uint16Array;
  seed: Float32Array | Uint16Array;
  meta: Float32Array | Uint16Array;
  index: Uint32Array;
  /** Exclusive ends of the near and complete index ranges, when available. */
  rangeEnds?: Uint32Array;
  cells?: Float32Array;
  roofs: Float32Array;
};

/**
 * Extrudes every footprint into raw transferable typed-array buffers (4 vertices per wall quad + shared roof vertices,
 * cutting GPU vertex count & VRAM by ~40%). Walls carry (perimeter metres, height metres) in `aWall`; roofs get aWall.y = -1.
 * `aMeta` carries (tier 0..4, building height in metres, independent roof/accent color seed).
 */
export function buildingGeometryBuffers(
  file: CityFile,
  filler: boolean,
  terrain: Terrain = flatTerrain,
  exclude?: (cx: number, cz: number, heightWorld: number, filler?:boolean) => boolean,
  tiers?: Uint8Array,
  focus?: ReturnType<typeof roofFocus>,
): BuildingBuffers {
  // Four wall corners and at most one roof vertex per footprint point.
  // Write directly into transferable buffers. Growing JS number arrays and
  // converting them after extrusion used to keep two full copies in memory.
  let capacity=0;
  for (const b of file.buildings) if (!!b.f===filler) capacity+=5*(b.p.length>>1);
  const pos=new Float32Array(3*capacity),nor=new Int8Array(3*capacity);
  const wall=new Uint16Array(2*capacity),seed=new Uint16Array(capacity),meta=new Uint16Array(3*capacity);
  const blocks:number[]=[];
  const half=THREE.DataUtils.toHalfFloat,roofFlag=half(-1);
  // Partition while building the index in the worker. All other attributes,
  // including roof placement, stay in their original footprint order.
  const near: number[] | undefined = file.city === '南京' ? [] : undefined;
  const bands = near ? [near,blocks] : focus?.cityId
    ? [...extents.map(():number[]=>[]),blocks] : [blocks];
  // Keep small meshes in one draw. There are at most nine indices per five
  // vertices; keep every cell end exactly representable in a float.
  const grid = bands.length>1 && capacity>=160000 && capacity*9/5<=2**24
    ? new BuildingCells(bands.length,file.radius/10) : undefined;
  const roofs = new RoofSites(filler, focus);
  let vertCount = 0;
  file.buildings.forEach((b, index) => {
    if (!!b.f !== filler) return;
    const ring = points(b.p); if (ring.length < 3) return;
    // Guard against occasional corrupt OSM height tags (e.g. an errant 1e16 m outlier in Bangkok).
    const safeH = Number.isFinite(b.h) && b.h > 0 && b.h <= 900 ? b.h : 12;
    const h = safeH / 10;
    if (exclude) {
      let cx = 0, cz = 0;
      for (const p of ring) { cx += p.x; cz += p.y; }
      if (exclude(cx / ring.length, cz / ring.length, h, filler)) return;
    }
    let base = Infinity;
    for (const p of ring) { const ty = terrain.at(p.x, p.y); if (ty < base) base = ty; }
    base -= .2; // sits on the lowest corner
    const tier = tiers ? tiers[index] : (safeH > 90 ? 2 : safeH > 30 ? 1 : 0);
    const isTower = tier === 2 || tier === 4 ? 1 : 0;
    const s = hash(index + 1) * .999 + isTower; // integer part flags glass towers
    const colorSeed2 = hash(index * 7.13 + 3.7);
    const packedHeight = Math.round(Math.max(3, safeH)*64);
    const packedTint = Math.round(colorSeed2*65535),packedSeed=Math.round(s*32768);
    const wallHeight=half(safeH);
    const topY = base + h;
    const band = near ? (nearRiver(ring,topY) ? 0 : 1)
      : focus?.cityId ? footprintBand(ring,focus,h) : 0;
    const indices = grid ? grid.indices(band,ring,base,topY,packedHeight/64) : bands[band];
    // Map and generated footprints can run in either direction. In the XZ
    // plane a bottom edge crossed with +Y faces left, inside a CCW ring.
    // Keep UVs, roof placement and vertex order stable, flip only the faces.
    const clockwise = THREE.ShapeUtils.isClockWise(ring);
    const normalScale = clockwise ? -127 : 127;
    let run = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const len = a.distanceTo(c); if (len < 1e-3) continue;
      const nx = Math.round(normalScale*(c.y - a.y) / len), nz = Math.round(-normalScale*(c.x - a.x) / len);
      const u0 = half(run * 10), u1 = half((run + len) * 10);
      const vBase = vertCount;
      // 4 shared vertices for this wall quad (instead of 6 unindexed vertices).
      for(let j=0;j<4;j++){
        const v=vBase+j,k=3*v,atA=j===0||j===3,p=atA?a:c;
        pos[k]=p.x;pos[k+1]=j<2?base:topY;pos[k+2]=p.y;
        nor[k]=nx;nor[k+2]=nz;
        wall[2*v]=atA?u0:u1;wall[2*v+1]=j<2?0:wallHeight;
        seed[v]=packedSeed;
        meta[k]=tier;meta[k+1]=packedHeight;meta[k+2]=packedTint;
      }
      if (clockwise) indices.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
      else indices.push(vBase, vBase + 2, vBase + 1, vBase, vBase + 3, vBase + 2);
      vertCount += 4;
      run += len;
    }
    // Datong's 2 km city wall encloses the whole old town. The source only
    // stores its outer ring. Capping it would bury Huayan Temple and its streets.
    if (file.city === '大同' && safeH === 48 && run > 700) return;
    const triangles = THREE.ShapeUtils.triangulateShape(ring, []);
    if (triangles.length) {
      roofs.add(ring, topY, safeH, tier, colorSeed2);
      const rBase = vertCount;
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i];
        const v=rBase+i,k=3*v;
        pos[k]=p.x;pos[k+1]=topY;pos[k+2]=p.y;
        nor[k+1]=127;wall[2*v+1]=roofFlag;
        seed[v]=packedSeed;
        meta[k]=tier;meta[k+1]=packedHeight;meta[k+2]=packedTint;
      }
      for (const tri of triangles) {
        indices.push(rBase + tri[0], rBase + tri[2], rBase + tri[1]);
      }
      vertCount += ring.length;
    }
  });
  const rangeEnds=new Uint32Array(bands.length);
  const packed=grid?.pack(rangeEnds,focus?.cityId);
  const index=packed?.index ?? new Uint32Array(bands.reduce((n,band)=>n+band.length,0));
  let offset=0;
  if(!packed)bands.forEach((band,i)=>{
    index.set(band,offset);
    offset+=band.length;
    rangeEnds[i]=offset;
  });
  return {
    pos: pos.subarray(0,vertCount*3),
    // Normalized signed bytes keep the original vertex layout. Positions stay full precision.
    nor: nor.subarray(0,vertCount*3),
    wall: vertCount===capacity?wall:wall.slice(0,vertCount*2),
    // The high bit stores the glass flag, leaving 15 bits for the tint.
    seed: seed.subarray(0,vertCount),
    meta: meta.subarray(0,vertCount*3),
    index,
    ...(packed && {cells:packed.cells}),
    ...(bands.length>1 && {rangeEnds}),
    roofs: roofs.pack(),
  };
}

// Keep tower selection, reflections and roof detailing in the same units
// as the shader. Heights retain 1/64 metre precision up to the 900 m cap.
class PackedFacade extends THREE.BufferAttribute {
  override getY(i:number){return super.getY(i)/64}
  override getZ(i:number){return super.getZ(i)/65535}
}

/** Instantiate the geometry without copying the worker's arrays. */
export function geometryFromBuffers(buffers: BuildingBuffers): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(buffers.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(buffers.nor, 3, buffers.nor instanceof Int8Array));
  const wall=buffers.wall;
  g.setAttribute('aWall', wall instanceof Uint16Array
    ? new THREE.Float16BufferAttribute(wall.buffer as ArrayBuffer, 2)
    : new THREE.BufferAttribute(wall, 2));
  g.setAttribute('aSeed', new THREE.BufferAttribute(buffers.seed, 1));
  g.setAttribute('aMeta', buffers.meta instanceof Uint16Array
    ? new PackedFacade(buffers.meta,3) : new THREE.BufferAttribute(buffers.meta, 3));
  g.setIndex(new THREE.BufferAttribute(buffers.index, 1));
  g.userData.roofs = buffers.roofs;
  if (buffers.rangeEnds) g.userData.rangeEnds = buffers.rangeEnds;
  if (buffers.cells) attachCells(g,buffers.cells);
  else g.computeBoundingSphere();
  return g;
}

/** Synchronous convenience wrapper for tests and main-thread fallback. */
export function buildingGeometry(
  file: CityFile,
  filler: boolean,
  terrain: Terrain = flatTerrain,
  exclude?: (cx: number, cz: number, heightWorld: number, filler?:boolean) => boolean,
  tiers?: Uint8Array,
  focus?: ReturnType<typeof roofFocus>,
) {
  return geometryFromBuffers(buildingGeometryBuffers(file, filler, terrain, exclude, tiers, focus));
}

/**
 * Paints the island top: land, parks, roads and building footprints (day), layered street glow (night), water mask.
 * Uses GPU-accelerated 2D canvases, batched path fills, and zero slow CPU canvas blur filters for 5-8x faster startup.
 */
type PaintContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type GroundCanvas = HTMLCanvasElement | OffscreenCanvas;

export function paintGround<T extends GroundCanvas>(
  file: CityFile, size: number, sea: Terrain['sea'], lakeTerrain: Terrain | undefined, canvas: (px: number) => T,
) {
  const R = file.radius / 10;
  const auxSize = Math.min(1024, size);
  const make = (px: number, readOften = false) => {
    const c = canvas(px);
    const ctx = c.getContext('2d', readOften ? { willReadFrequently: true } : undefined);
    if (!ctx || !('fillRect' in ctx)) throw new Error('Ground canvas unavailable');
    return [c, ctx] as const;
  };
  const makeCoord = (px: number) => (x: number, z: number) => [(x / R * .5 + .5) * px, (z / R * .5 + .5) * px] as const;
  const addRings = (ctx: PaintContext, polygon: number[][], toPx: (x: number, z: number) => readonly [number, number]) => {
    for (const r of polygon) {
      for (let i = 0; i < r.length; i += 2) { const [x, y] = toPx(r[i] / UNIT, r[i + 1] / UNIT); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.closePath();
    }
  };
  const addPoly = (ctx: PaintContext, flat: number[], toPx: (x: number, z: number) => readonly [number, number]) => {
    for (let i = 0; i < flat.length; i += 2) { const [x, y] = toPx(flat[i] / UNIT, flat[i + 1] / UNIT); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath();
  };
  const addLine = (ctx: PaintContext, flat: number[], toPx: (x: number, z: number) => readonly [number, number]) => {
    for (let i = 0; i < flat.length; i += 2) { const [x, y] = toPx(flat[i] / UNIT, flat[i + 1] / UNIT); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  };
  const clip = (ctx: PaintContext, px: number) => { ctx.beginPath(); ctx.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2); ctx.clip(); };

  const toDay = makeCoord(size);
  const dayScale = size / (2 * R);
  const [day, d] = make(size); clip(d, size);
  d.fillStyle = '#a7a08f'; d.fillRect(0, 0, size, size);
  // Subtle organic ground variation (lightweight count).
  for (let i = 0; i < 600; i++) {
    d.fillStyle = `rgba(${92 + hash(i) * 38},${88 + hash(i + 7) * 38},${72 + hash(i + 3) * 28},.07)`;
    const r = 12 + hash(i + 11) * 44;
    d.beginPath(); d.arc(hash(i + 5) * size, hash(i + 9) * size, r, 0, Math.PI * 2); d.fill();
  }
  // Batch parks & forests into just 2 fill calls.
  d.beginPath();
  for (const g of file.green) if (!g.f) addRings(d, g.r, toDay);
  d.fillStyle = '#6f8f5a'; d.fill('evenodd');
  d.beginPath();
  for (const g of file.green) if (g.f) addRings(d, g.r, toDay);
  d.fillStyle = '#4f6e43'; d.fill('evenodd');

  // Lightweight batched road strokes by width tier.
  d.lineCap = 'round'; d.lineJoin = 'round';
  d.strokeStyle = '#7d7a73';
  for (const r of file.roads) { d.lineWidth = Math.max(1.2, r.w / 10 * dayScale); d.beginPath(); addLine(d, r.p, toDay); d.stroke(); }
  d.strokeStyle = 'rgba(235,228,210,.52)';
  d.lineWidth = Math.max(.6, dayScale * .2);
  d.beginPath();
  for (const r of file.roads) if (r.w >= 14) addLine(d, r.p, toDay);
  d.stroke();

  // Keep paths short. Appending to a single city-sized path makes some
  // mobile canvas implementations repeatedly copy every preceding contour.
  d.fillStyle = 'rgba(42,38,32,.22)';
  d.beginPath();
  let paths=0;
  for (const b of file.buildings) if (b.p.length >= 6) {
    addPoly(d,b.p,toDay);
    if (++paths%192===0) { d.fill();d.beginPath(); }
  }
  d.fill();

  // Night road glow at 1024 px using fast dual-stroke halo + bright core (zero slow CPU blur!).
  const toAux = makeCoord(auxSize);
  const auxScale = auxSize / (2 * R);
  const [night, n] = make(auxSize); clip(n, auxSize);
  n.fillStyle = '#000'; n.fillRect(0, 0, auxSize, auxSize);
  n.lineCap = 'round'; n.lineJoin = 'round';
  // Pass 1: wide soft warm street halo
  n.strokeStyle = 'rgba(255,172,92,.22)';
  n.beginPath();
  for (const r of file.roads) if (r.w >= 10) addLine(n, r.p, toAux);
  n.lineWidth = Math.max(4.5, 2.2 * auxScale); n.stroke();
  // Pass 2: medium street warmth
  n.strokeStyle = 'rgba(255,186,112,.48)';
  n.beginPath();
  for (const r of file.roads) addLine(n, r.p, toAux);
  n.lineWidth = Math.max(1.4, .85 * auxScale); n.stroke();
  // Pass 3: crisp glowing major arterial core
  n.strokeStyle = 'rgba(255,205,136,.86)';
  n.beginPath();
  for (const r of file.roads) if (r.w >= 14) addLine(n, r.p, toAux);
  n.lineWidth = Math.max(1.6, 1.05 * auxScale); n.stroke();

  // Water mask at 1024 px (bilinear-sampled in shader -> crisp shorelines at 75% less memory).
  const [mask, m] = make(auxSize); clip(m, auxSize);
  m.fillStyle = '#000'; m.fillRect(0, 0, auxSize, auxSize); m.fillStyle = m.strokeStyle = lakeTerrain ? '#f00' : '#fff'; m.lineCap = 'round'; m.lineJoin = 'round';
  m.beginPath();
  for (const w of file.water) addRings(m, w, toAux);
  m.fill('evenodd');
  if (sea) {
    const [c,x] = make(sea.grid);
    const img = x.createImageData(sea.grid, sea.grid); sea.cells.forEach((v, i) => { img.data.set([v, v, v, v], i * 4); }); x.putImageData(img, 0, 0);
    m.save(); m.globalCompositeOperation = 'lighter'; m.imageSmoothingEnabled = true; m.drawImage(c, 0, 0, auxSize, auxSize); m.restore();
  }
  for (const r of file.rivers) { m.lineWidth = Math.max(1.2, r.w / 10 * auxScale); m.beginPath(); addLine(m, r.p, toAux); m.stroke(); }

  const canopy = lakeTerrain ? westLakeCanopy(file, lakeTerrain, d, m) : undefined;
  return { canopy, day, night, mask };
}

// Keep this small final sample on the browser's regular canvas path. Some
// offscreen implementations round shoreline pixels differently on downscale.
export function sampleGround(paint: ReturnType<typeof paintGround<HTMLCanvasElement>>) {
  // Downsample the exact water mask onto a lightweight 256x256 CPU grid (~64 KB) for open-water boats.
  const gridN = 256;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleCanvas.height = gridN;
  const sc = sampleCanvas.getContext('2d', {willReadFrequently:true})!;
  sc.drawImage(paint.mask, 0, 0, gridN, gridN);
  const rgba = sc.getImageData(0, 0, gridN, gridN).data;
  const waterMask = new Uint8Array(gridN * gridN);
  for (let i = 0; i < waterMask.length; i++) waterMask[i] = rgba[i * 4];
  sampleCanvas.width = 0;

  return { ...paint, waterMask, waterGridSize: gridN };
}

export type LakeGround = ReturnType<typeof sampleGround>;

export function groundTextures(file: CityFile, size = 1536, sea?: Terrain['sea'], lakeTerrain?: Terrain, ready?: LakeGround) {
  const { canopy, day, night, mask, waterMask, waterGridSize } = ready ?? sampleGround(paintGround(file,size,sea,lakeTerrain,px=>{
    const c = document.createElement('canvas');
    c.width = c.height = px;
    return c;
  }));
  const tex = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t; };
  return { canopy, day: tex(day, true), night: tex(night, true), water: tex(mask, false), waterMask, waterGridSize };
}

/** Major streets as polylines (world units) for the moving traffic. */
export function trafficRoutes(file: CityFile) {
  return file.roads.filter(r => r.w >= 11).map(r => {
    const pts = points(r.p); const lengths = [0];
    for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]));
    return { pts, lengths, total: lengths[lengths.length - 1], width: r.w / 10 };
  }).filter(r => r.total > 8);
}

export const cityHash = hash;
