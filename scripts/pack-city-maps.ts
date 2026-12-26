import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { cities } from '../src/lib/city3d-catalog.json';
import type { CityFile } from '../src/components/city3d/city-data';
import { decodePackedCity, packedCityMagic } from '../src/lib/city-map-codec';

// C3D1 stores the metadata verbatim, followed by separate columns for path
// sizes, anchor points, edge deltas and attributes. No vertex is simplified.
export function packCity(file: CityFile) {
  const { buildings, roads, rivers, water, green } = file;
  const paths: number[][] = [];
  const heights = new Map<number, number>();
  for (const b of buildings) {
    paths.push(b.p);
    // Imported heights can exceed the range of even an unsigned 32-bit int.
    if (!heights.has(b.h)) heights.set(b.h, heights.size);
  }
  for (const road of roads) paths.push(road.p);
  for (const river of rivers) paths.push(river.p);
  for (const polygon of water) for (const ring of polygon) paths.push(ring);
  for (const area of green) for (const ring of area.r) paths.push(ring);
  const header = { ...file, buildings: buildings.length, roads: roads.length,
    rivers: rivers.length, water: water.length, green: green.length };
  const metadata = Buffer.from(JSON.stringify([header, Array.from(heights.keys())]));

  const coords = paths.reduce((size, p) => size + p.length, 0);
  const attributes = buildings.length * 2 + roads.length + rivers.length + water.length + green.length;
  const bytes = Buffer.allocUnsafe(metadata.length + 4 * (2 + paths.length + coords + attributes));
  let cursor = 0;
  const write = (n: number) => {
    if (!Number.isInteger(n) || n < 0 || n >= 2 ** 28) throw new Error('C3D1 integer outside supported range');
    while (n >= 128) {
      bytes[cursor++] = n | 128;
      n >>>= 7;
    }
    bytes[cursor++] = n;
  };
  const signed = (n: number) => write(n < 0 ? -2 * n - 1 : 2 * n);

  write(metadata.length);
  cursor += metadata.copy(bytes, cursor);
  write(paths.length);
  for (const p of paths) write(p.length / 2);
  let x = 0, z = 0;
  for (const p of paths) {
    signed(p[0] - x);
    signed(p[1] - z);
    x = p[0];
    z = p[1];
  }
  for (const p of paths) {
    for (let j = 2; j < p.length; j++) signed(p[j] + (p.length === 8 && j >= 6 ? p[j - 4] : 0));
  }
  for (const b of buildings) write(heights.get(b.h)!);
  for (const b of buildings) write((b.r ?? 0) | ((b.f ?? 0) << 1));
  for (const road of roads) write(road.w);
  for (const river of rivers) write(river.w);
  for (const polygon of water) write(polygon.length);
  for (const area of green) write(area.r.length * 2 + (area.f ?? 0));
  return Buffer.concat([packedCityMagic, gzipSync(bytes.subarray(0, cursor))]);
}

const script = fileURLToPath(import.meta.url);
async function generate() {
  const root = join(dirname(script), '..');
  const assets = join(root, 'public/assets/city3d');
  const folder = join(assets, 'packed');
  const compare = process.argv.includes('--compare');
  const updated = Math.max(statSync(script).mtimeMs, statSync(join(root, 'src/lib/city-map-codec.ts')).mtimeMs);
  mkdirSync(folder, { recursive: true });
  const hash = createHash('sha256');
  let total = 0, baseline = 0, rebuilt = 0;
  const savings = (before: number, after: number) => (100 * (1 - after / before)).toFixed(1) + '%';
  for (const { id } of cities) {
    const source = join(assets, id + '.json');
    const target = join(folder, id + '.bin');
    const existing = statSync(target, { throwIfNoEntry: false });
    if (!compare && existing && existing.mtimeMs >= Math.max(updated, statSync(source).mtimeMs)) {
      total += existing.size;
      hash.update(readFileSync(target));
      continue;
    }
    const raw = readFileSync(source);
    const original: CityFile = JSON.parse(raw.toString('utf8'));
    const packed = packCity(original);
    const decoded = await decodePackedCity(new Blob([packed]));
    deepStrictEqual(decoded, original, id + ' failed lossless round trip');
    writeFileSync(target, packed);
    hash.update(packed);
    total += packed.length;
    rebuilt++;
    if (compare) {
      const before = gzipSync(raw).length;
      baseline += before;
      console.log(id, before, packed.length, savings(before, packed.length));
    }
  }
  const versionPath = join(folder, 'version.txt');
  const version = hash.digest('hex').slice(0, 16);
  if (!statSync(versionPath, { throwIfNoEntry: false }) || readFileSync(versionPath, 'utf8') !== version) {
    writeFileSync(versionPath, version);
  }
  console.log('C3D1 maps', cities.length, 'verified and written', rebuilt, 'bytes', total);
  if (compare) console.log('gzip JSON bytes', baseline, 'saved', savings(baseline, total));
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  generate().catch(error => { console.error(error); process.exitCode = 1; });
}
