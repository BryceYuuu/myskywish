import { decodePackedTerrain } from '../../lib/city-terrain-codec';
import { cityBinary, decodeCityBlob, loadCityBytes } from '../../lib/city3d-assets';
import { buildingGeometryBuffers, decodeCity, flatTerrain, makeTerrain, readDem, type CityFile, type Terrain } from './city-data';
import { analyzeCityScene } from './city-theme';
import { getSculptExclude } from './landmarks/excludes';
import { levelQuays } from './nanjing/river';
import { roofFocus } from './roof-sites';

export type GeometrySource = { json: Blob; terrain?: ArrayBuffer; packedTerrain?: boolean };

// Both paths use the same exclusions, facade tiers, roof sites and fill layers.
export function cityGeometryBatches(file: CityFile, terrain: Terrain, cityId?: string) {
  const exclude = getSculptExclude(cityId);
  const analysis = analyzeCityScene(file, terrain, exclude);
  const focus = roofFocus(cityId, analysis.skylineCenter);
  const real = buildingGeometryBuffers(file, false, terrain, exclude, analysis.tiers, focus);
  // This second pass never changes a real footprint or its index-based
  // facade seed. The worker can hand off the first batch while building it.
  const infill = () => file.buildings.some(b => b.f)
    ? buildingGeometryBuffers(file, true, terrain, exclude, analysis.tiers, focus)
    : null;
  return { analysis, real, infill };
}

export function buildCityGeometry(file: CityFile, terrain: Terrain, cityId?: string) {
  const { analysis, real, infill } = cityGeometryBatches(file, terrain, cityId);
  return { analysis, real, filler: infill() };
}

async function readSource(cityId: string, json: Blob, signal?: AbortSignal) {
  try {
    return await decodeCityBlob(json);
  } catch (error) {
    // Only the active visit owns network retries. The worker reports a decode
    // failure to the caller, which can recover using the original map and DEM.
    if (!signal || json.type !== 'application/x-city3d') throw error;
    signal.throwIfAborted();
    const original = await loadCityBytes(cityId, signal, false, true);
    signal.throwIfAborted();
    return decodeCityBlob(original.json);
  }
}

export async function decodeGeometrySource(cityId: string, bytes: GeometrySource, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const raw = await readSource(cityId, bytes.json, signal);
  signal?.throwIfAborted();
  const file = decodeCity(raw);
  const manifest = file.dem;
  if (!manifest) return { file, terrain: flatTerrain };
  const supplied = bytes.terrain && manifest.src === cityId + '-dem.bin' ? bytes.terrain : undefined;
  const original = async () => readDem(await cityBinary(manifest.src, signal ?? new AbortController().signal), manifest.grid);
  let elevation: ArrayBuffer;
  if (supplied && bytes.packedTerrain) {
    try {
      elevation = await decodePackedTerrain(supplied, manifest.grid);
    } catch (error) {
      // Only the live visit (not the worker) may request the old format.
      if (!signal) throw error;
      signal.throwIfAborted();
      elevation = await original();
    }
  } else {
    elevation = supplied ? await readDem(supplied, manifest.grid) : await original();
  }
  signal?.throwIfAborted();
  const terrain = makeTerrain(elevation, manifest.grid, file.radius / 10,
    2.2 * (manifest.relief ?? 1), !!manifest.sea);
  if (cityId === 'cn-nanjing') levelQuays(terrain.elevation);
  return { file, terrain };
}

// The renderer still uses original footprints for lanterns, traffic, vegetation
// and the surface fallback. Transfer them in two contiguous buffers instead of
// asking structured clone to walk tens of thousands of small nested arrays.
// Each path and polygon starts with its length. Flags retain the optional
// building and green-space attributes. Heights/widths keep full JS precision.
export type PackedCityMap = {
  metadata: Omit<CityFile, 'buildings' | 'roads' | 'rivers' | 'water' | 'green'>;
  paths: Int32Array;
  dimensions: Float64Array;
};

export function packCityMap(file: CityFile): PackedCityMap {
  const { buildings, roads, rivers, water, green, ...metadata } = file;
  let count = 5;
  for (const b of buildings) count += 2 + b.p.length;
  for (const layer of [roads, rivers]) for (const r of layer) count += 1 + r.p.length;
  for (const poly of water) {
    count++;
    for (const ring of poly) count += 1 + ring.length;
  }
  for (const g of green) {
    count += 2;
    for (const ring of g.r) count += 1 + ring.length;
  }
  const paths = new Int32Array(count);
  const dimensions = new Float64Array(buildings.length + roads.length + rivers.length);
  let i = 0, j = 0;
  function path(p: number[]) {
    paths[i++] = p.length;
    for (const value of p) {
      // A future non-integer coordinate format must take the exact fallback.
      if ((value | 0) !== value) throw new Error('Unsupported map coordinate');
      paths[i++] = value;
    }
  }
  function polygon(rings: number[][]) {
    paths[i++] = rings.length;
    for (const ring of rings) path(ring);
  }
  paths[i++] = buildings.length;
  for (const b of buildings) {
    dimensions[j++] = b.h;
    paths[i++] = (b.f ? 1 : 0) | (b.r ? 2 : 0);
    path(b.p);
  }
  for (const layer of [roads, rivers]) {
    paths[i++] = layer.length;
    for (const r of layer) {
      dimensions[j++] = r.w;
      path(r.p);
    }
  }
  paths[i++] = water.length;
  for (const poly of water) polygon(poly);
  paths[i++] = green.length;
  for (const g of green) {
    paths[i++] = g.f ?? 0;
    polygon(g.r);
  }
  return { metadata, paths, dimensions };
}

export function unpackCityMap({ metadata, paths, dimensions }: PackedCityMap): CityFile {
  let i = 0, j = 0;
  function path() {
    const p = new Array<number>(paths[i++]);
    for (let k = 0; k < p.length; k++) p[k] = paths[i++];
    return p;
  }
  function polygon() {
    const rings = new Array<number[]>(paths[i++]);
    for (let k = 0; k < rings.length; k++) rings[k] = path();
    return rings;
  }
  function lines() {
    const entries = new Array<CityFile['roads'][number]>(paths[i++]);
    for (let k = 0; k < entries.length; k++) entries[k] = { w: dimensions[j++], p: path() };
    return entries;
  }
  const buildings: CityFile['buildings'] = new Array(paths[i++]);
  for (let k = 0; k < buildings.length; k++) {
    const flags = paths[i++];
    buildings[k] = { h: dimensions[j++], p: path() };
    if (flags & 1) buildings[k].f = 1;
    if (flags & 2) buildings[k].r = 1;
  }
  const roads = lines(), rivers = lines();
  const water: CityFile['water'] = new Array(paths[i++]);
  for (let k = 0; k < water.length; k++) water[k] = polygon();
  const green: CityFile['green'] = new Array(paths[i++]);
  for (let k = 0; k < green.length; k++) {
    const filler = paths[i++];
    green[k] = { r: polygon() };
    if (filler) green[k].f = 1;
  }
  return { ...metadata, buildings, roads, rivers, water, green };
}
