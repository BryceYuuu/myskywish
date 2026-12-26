#!/usr/bin/env node
/**
 * Samples elevation for a 3D city island from AWS Terrarium DEM tiles (Mapzen terrain, mostly SRTM).
 *
 * Usage:  node scripts/build-city-dem.mjs CITY_ID [CACHE_DIR]
 *
 * Reads the city's centre, radius and grid size from src/lib/city3d-catalog.json and writes
 * public/assets/city3d/CITY_ID-dem.bin: GRID x GRID little-endian Uint16 heights in decimetres
 * (row-major, z from north to south, x from west to east), covering the square [-RADIUS, RADIUS]
 * in the same local metres as build-city-3d.py. For coastal cities (`seaFromDem`) the value 0 is
 * reserved for the sea, taken from the tiles' bathymetry, and land is kept at 0.1 m or more.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { packDem } from './dem-pack.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [cityId, cache = join(process.env.HOME ?? '/tmp', '.cache/linggan-city3d/dem')] = process.argv.slice(2);
const city = JSON.parse(readFileSync(join(root, 'src/lib/city3d-catalog.json'), 'utf8')).cities.find(c => c.id === cityId);
if (!city) { console.error('usage: build-city-dem.mjs CITY_ID [CACHE_DIR]  (CITY_ID from src/lib/city3d-catalog.json)'); process.exit(1); }
const CENTER = city.center, R = city.radius, N = city.demGrid, Z = 13, sea = !!city.seaFromDem;
const out = join(root, 'public/assets/city3d', `${cityId}-dem.bin`);
mkdirSync(cache, { recursive: true });

const cosLat = Math.cos(CENTER[0] * Math.PI / 180);
const toLatLng = (x, z) => [CENTER[0] - z / 110540, CENTER[1] + x / (cosLat * 111320)];
const world = 256 * 2 ** Z;
const toPixel = (lat, lng) => {
  const s = Math.sin(lat * Math.PI / 180);
  return [(lng + 180) / 360 * world, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world];
};

const tiles = new Map();
async function tile(tx, ty) {
  const key = `${tx}/${ty}`;
  if (tiles.has(key)) return tiles.get(key);
  const file = join(cache, `${Z}-${tx}-${ty}.png`);
  if (!existsSync(file)) {
    // Retried, and kept only once complete: a broken connection used to leave a partial tile in the cache.
    execFileSync('curl', ['-sf', '-m', '60', '--retry', '5', '--retry-all-errors', '--retry-delay', '3', '-o', `${file}.part`, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`]);
    renameSync(`${file}.part`, file);
  }
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const heights = new Float32Array(256 * 256);
  for (let i = 0; i < heights.length; i++) heights[i] = data[i * info.channels] * 256 + data[i * info.channels + 1] + data[i * info.channels + 2] / 256 - 32768;
  tiles.set(key, heights);
  return heights;
}
async function heightAt(px, py) {
  const x = Math.floor(px), y = Math.floor(py);
  const t = await tile(Math.floor(x / 256), Math.floor(y / 256));
  return t[(y & 255) * 256 + (x & 255)];
}
async function sample(px, py) { // bilinear across tile borders
  const x = Math.floor(px - .5), y = Math.floor(py - .5), fx = px - .5 - x, fy = py - .5 - y;
  const [a, b, c, d] = await Promise.all([heightAt(x, y), heightAt(x + 1, y), heightAt(x, y + 1), heightAt(x + 1, y + 1)]);
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
}

const result = new Uint16Array(N * N);
let min = Infinity, max = -Infinity;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = -R + (i / (N - 1)) * 2 * R, z = -R + (j / (N - 1)) * 2 * R;
  // `demOffset`: north of 60° the tiles leave SRTM for a source on another datum, and the sea reads ~17 m (Helsinki).
  const raw = await sample(...toPixel(...toLatLng(x, z))) - (city.demOffset ?? 0), h = Math.max(0, raw);
  result[j * N + i] = sea ? (raw <= 0 ? 0 : Math.max(1, Math.round(h * 10))) : Math.round(h * 10); min = Math.min(min, h); max = Math.max(max, h);
}
// `seaSpeckle`: land blobs smaller than this many cells, surrounded by sea, are ships at anchor that the
// radar survey measured (Singapore Strait) or sea-level strips from resampling, not islands; they go back to sea.
let specks = 0;
if (sea && city.seaSpeckle) {
  const seen = new Uint8Array(N * N);
  for (let s = 0; s < N * N; s++) {
    if (!result[s] || seen[s]) continue;
    const blob = [s]; seen[s] = 1;
    for (let k = 0; k < blob.length; k++) {
      const p = blob[k], x = p % N, y = (p / N) | 0;
      for (const q of [x > 0 && p - 1, x < N - 1 && p + 1, y > 0 && p - N, y < N - 1 && p + N]) if (q !== false && result[q] && !seen[q]) { seen[q] = 1; blob.push(q); }
    }
    if (blob.length < city.seaSpeckle) { for (const p of blob) result[p] = 0; specks++; }
  }
}
// `seaLevel` (metres): the survey measures harbour water and the resampled coastline a little above 0
// (Victoria Harbour comes out as sandy blotches and stripes), so land cells up to this height that are
// reached from the sea through such cells become sea. Low wetland (Hengqin) measured below 0 comes out
// as a web of one- or two-cell "sea" threads and pools; threads narrower than three cells become land
// (rivers and ponds are drawn from OpenStreetMap anyway), as do pools under 5,000 cells cut off from
// the main sea.
let flooded = 0, pools = 0;
if (sea && city.seaLevel) {
  const level = city.seaLevel * 10, queue = [];
  for (let p = 0; p < N * N; p++) if (!result[p]) queue.push(p);
  const around = p => { const x = p % N, y = (p / N) | 0; return [x > 0 && p - 1, x < N - 1 && p + 1, y > 0 && p - N, y < N - 1 && p + N].filter(q => q !== false); };
  for (let k = 0; k < queue.length; k++) for (const q of around(queue[k])) if (result[q] && result[q] <= level) { result[q] = 0; flooded++; queue.push(q); }
  const core = new Uint8Array(N * N); // morphological opening of the sea: erode, then grow back
  for (let p = 0; p < N * N; p++) core[p] = !result[p] && around(p).every(q => !result[q]) ? 1 : 0;
  for (let p = 0; p < N * N; p++) if (!result[p] && !core[p] && !around(p).some(q => core[q])) result[p] = 1;
  const seen = new Uint8Array(N * N), bodies = [];
  for (let s = 0; s < N * N; s++) {
    if (result[s] || seen[s]) continue;
    const blob = [s]; seen[s] = 1;
    for (let k = 0; k < blob.length; k++) for (const q of around(blob[k])) if (!result[q] && !seen[q]) { seen[q] = 1; blob.push(q); }
    bodies.push(blob);
  }
  const main = Math.max(...bodies.map(b => b.length));
  for (const blob of bodies) if (blob.length < Math.min(main, 5000)) { for (const p of blob) result[p] = 1; pools++; }
}
writeFileSync(out, packDem(result, N)); // gzipped row deltas, read by readDem in city-data.ts
console.log(`grid ${N}x${N}, ${tiles.size} tiles,${specks ? ` ${specks} sea specks removed,` : ''}${flooded ? ` ${flooded} cells flooded, ${pools} inland pools filled,` : ''} height ${min.toFixed(1)}..${max.toFixed(1)} m -> ${out}`);
