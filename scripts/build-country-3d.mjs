#!/usr/bin/env node
/**
 * Builds a country's floating island: its real outline (Natural Earth 10m), its terrain (AWS Terrarium
 * tiles) and its cities as night lights (Natural Earth populated places, already in public/assets/map/cities).
 *
 * Usage:  node scripts/build-country-3d.mjs CC [NE_10M_ADMIN0.geojson] [TILE_CACHE]
 *         (CC from "countries" in src/lib/city3d-catalog.json)
 *
 * Writes public/assets/city3d/country-CC.json and country-CC-dem.bin. Coordinates are kilometres around
 * the bbox centre (x east, z south) scaled so the island's half-extent is HALF world units.
 * Natural Earth data is in the public domain.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const home = process.env.HOME ?? '/tmp';
const [cc, admin0 = join(home, '.cache/linggan-city3d/ne/ne_10m_admin_0_countries.geojson'), cache = join(home, '.cache/linggan-city3d/dem')] = process.argv.slice(2);
const country = JSON.parse(readFileSync(join(root, 'src/lib/city3d-catalog.json'), 'utf8')).countries.find(c => c.id === cc);
if (!country) { console.error('usage: build-country-3d.mjs CC  (CC from countries in src/lib/city3d-catalog.json)'); process.exit(1); }
const HALF = 800, GRID = 512;

const [w, s, e, n] = country.bbox, lat0 = (s + n) / 2, lng0 = (w + e) / 2, cos0 = Math.cos(lat0 * Math.PI / 180);
const km = (lat, lng) => [(lng - lng0) * cos0 * 111.32, -(lat - lat0) * 110.54];
const halfKm = Math.max((e - w) * cos0 * 111.32, (n - s) * 110.54) / 2 * 1.02;
const unitKm = halfKm / HALF;
const world = ([x, z]) => [x / unitKm, z / unitKm];

// Outline: the country's polygons inside the bbox that are big enough to read as islands.
const feature = JSON.parse(readFileSync(admin0, 'utf8')).features.find(f => f.properties.ADM0_A3 === country.a3);
const polygons = feature.geometry.type === 'MultiPolygon' ? feature.geometry.coordinates : [feature.geometry.coordinates];
const area = ring => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function simplify(points, tol) { // Ramer-Douglas-Peucker on an open ring
  if (points.length < 4) return points;
  const [ax, az] = points[0], [bx, bz] = points[points.length - 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1e-9;
  let best = 0, index = 0;
  for (let i = 1; i < points.length - 1; i++) { const d = Math.abs(dz * points[i][0] - dx * points[i][1] + bx * az - bz * ax) / len; if (d > best) { best = d; index = i; } }
  return best > tol ? [...simplify(points.slice(0, index + 1), tol).slice(0, -1), ...simplify(points.slice(index), tol)] : [points[0], points[points.length - 1]];
}
const land = [];
for (const polygon of polygons) {
  const rings = polygon.map(ring => ring.slice(0, -1).map(([lng, lat]) => km(lat, lng)));
  const outer = rings[0], cx = outer.reduce((a, p) => a + p[0], 0) / outer.length, cz = outer.reduce((a, p) => a + p[1], 0) / outer.length;
  const [cxl, czl] = [lng0 + cx / (cos0 * 111.32), lat0 - cz / 110.54];
  if (Math.abs(area(outer)) < country.minIslandKm2 || cxl < w || cxl > e || czl < s || czl > n) continue;
  land.push(rings.filter(r => Math.abs(area(r)) >= 20).map(r => simplify(r, .6).map(world)));
}
const inside = (x, z) => land.some(rings => rings.reduce((hit, ring) => {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ax + (z - az) / (bz - az) * (bx - ax)) hit = !hit;
  }
  return hit;
}, false));

// Cities: every Natural Earth place on the island becomes a light; catalog cities also get a label.
const places = JSON.parse(readFileSync(join(root, `public/assets/map/cities/${cc}.json`), 'utf8'));
const lights = [], labels = [];
for (const place of places) {
  const [x, z] = world(km(place.lat, place.lng)); if (!inside(x, z)) continue;
  lights.push(Math.round(x * 10), Math.round(z * 10), Math.max(1, Math.round((place.population ?? 0) / 1000)));
}
for (const [zh, en] of country.cities) {
  const place = places.find(p => p.name === en); if (!place) { console.warn(`no Natural Earth place named ${en}`); continue; }
  const [x, z] = world(km(place.lat, place.lng));
  labels.push({ name: zh, x: Math.round(x * 10), z: Math.round(z * 10), h: 0, city: 1 });
}
{ const [name, lat, lng] = country.peak, [x, z] = world(km(lat, lng)); labels.push({ name, x: Math.round(x * 10), z: Math.round(z * 10), h: 0, district: 1, peak: 1 }); }

// Terrain over the same square, at a tile zoom about twice as fine as the grid.
const cellKm = 2 * halfKm / GRID, Z = Math.max(5, Math.min(10, Math.round(Math.log2(40075 * cos0 / (256 * cellKm / 3)))));
const worldPx = 256 * 2 ** Z;
const toPixel = (lat, lng) => { const sn = Math.sin(lat * Math.PI / 180); return [(lng + 180) / 360 * worldPx, (.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * worldPx]; };
mkdirSync(cache, { recursive: true });
const tiles = new Map();
async function tile(tx, ty) {
  const key = `${tx}/${ty}`; if (tiles.has(key)) return tiles.get(key);
  const file = join(cache, `${Z}-${tx}-${ty}.png`);
  if (!existsSync(file)) execFileSync('curl', ['-sf', '--retry', '3', '-m', '60', '-o', file, `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`]);
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const h = new Float32Array(256 * 256);
  for (let i = 0; i < h.length; i++) h[i] = data[i * info.channels] * 256 + data[i * info.channels + 1] + data[i * info.channels + 2] / 256 - 32768;
  tiles.set(key, h); return h;
}
const heightAt = async (px, py) => { const x = Math.floor(px), y = Math.floor(py); return (await tile(x >> 8, y >> 8))[(y & 255) * 256 + (x & 255)]; };
const dem = new Uint16Array(GRID * GRID); let maxH = 0;
for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
  const xKm = -halfKm + i / (GRID - 1) * 2 * halfKm, zKm = -halfKm + j / (GRID - 1) * 2 * halfKm;
  const [px, py] = toPixel(lat0 - zKm / 110.54, lng0 + xKm / (cos0 * 111.32));
  const h = Math.max(0, await heightAt(px, py)); dem[j * GRID + i] = Math.min(65535, Math.round(h * 10)); maxH = Math.max(maxH, h);
}

const pack = ring => ring.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
const out = { id: cc, name: country.name, kind: 'country', center: [lat0, lng0], unitKm, half: HALF,
  attribution: 'Natural Earth (public domain); terrain: Mapzen Terrain Tiles (SRTM and others)',
  land: land.map(rings => rings.map(pack)), lights, labels, dem: { src: `country-${cc}-dem.bin`, grid: GRID, maxH: Math.round(maxH) } };
writeFileSync(join(root, `public/assets/city3d/country-${cc}.json`), JSON.stringify(out));
writeFileSync(join(root, `public/assets/city3d/country-${cc}-dem.bin`), Buffer.from(dem.buffer));
console.log(`${cc}: ${land.length} islands, ${lights.length / 3} lights, ${labels.length} labels, ${tiles.size} tiles at z${Z}, max ${Math.round(maxH)} m, 1 unit = ${(unitKm * 1000).toFixed(0)} m`);
