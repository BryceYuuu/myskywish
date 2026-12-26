import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readDem } from '../src/components/city3d/city-data';
import { cities } from '../src/lib/city3d-catalog.json';
import { decodePackedTerrain, packedTerrainMagic, predictHeight } from '../src/lib/city-terrain-codec';

/** Input is the same decoded grid the renderer uses, never the source gzip. */
export function packCityTerrain(raw: ArrayBuffer, grid: number) {
  if (!Number.isInteger(grid) || grid < 1 || raw.byteLength !== 2 * grid * grid) {
    throw new Error('Unexpected source terrain grid');
  }
  const heights = new Uint16Array(raw);
  const n = heights.length;
  const bytes = Buffer.allocUnsafe(1 + 2 * n);
  function encode(mode: 0 | 1) {
    bytes[0] = mode;
    for (let i = 0; i < n; i++) {
      const prediction = predictHeight(heights, i, grid, mode);
      const delta = ((heights[i] - prediction) << 16) >> 16;
      const code = (delta << 1) ^ (delta >> 31);
      bytes[i + 1] = code;
      bytes[n + i + 1] = code >>> 8;
    }
    const gzip = gzipSync(bytes, { level: 6 });
    gzip[9] = 255; // Normalize the OS byte across macOS and Linux builds.
    return gzip;
  }
  const steep = encode(0), gentle = encode(1);
  return Buffer.concat([packedTerrainMagic, steep.length <= gentle.length ? steep : gentle]);
}

const script = fileURLToPath(import.meta.url);
async function generate() {
  const root = join(dirname(script), '..');
  const assets = join(root, 'public/assets/city3d');
  const folder = join(assets, 'packed/terrain');
  const updated = Math.max(statSync(script).mtimeMs, statSync(join(root, 'src/lib/city-terrain-codec.ts')).mtimeMs);
  mkdirSync(folder, { recursive: true });
  const hash = createHash('sha256');
  let before = 0, after = 0, rebuilt = 0;
  for (const { id, demGrid } of cities) {
    if (!demGrid) continue;
    const source = join(assets, id + '-dem.bin');
    const target = join(folder, id + '.bin');
    const original = readFileSync(source);
    const heights = await readDem(Uint8Array.from(original).buffer, demGrid);
    const existing = statSync(target, { throwIfNoEntry: false });
    const reuse = existing && existing.mtimeMs >= Math.max(updated, statSync(source).mtimeMs);
    const packed = reuse ? readFileSync(target) : packCityTerrain(heights, demGrid);
    const decoded = await decodePackedTerrain(Uint8Array.from(packed).buffer, demGrid);
    deepStrictEqual(decoded, heights, id + ' terrain failed lossless round trip');
    if (!reuse) {
      writeFileSync(target, packed);
      rebuilt++;
    }
    hash.update(id).update(packed);
    before += original.length;
    after += packed.length;
  }
  const versionPath = join(folder, 'version.txt');
  const version = hash.digest('hex').slice(0, 16);
  if (!statSync(versionPath, { throwIfNoEntry: false }) || readFileSync(versionPath, 'utf8') !== version) {
    writeFileSync(versionPath, version);
  }
  console.log('DEM1 terrain verified', cities.length, 'written', rebuilt, 'bytes', before, '->', after, 'version', version);
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  generate().catch(error => { console.error(error); process.exitCode = 1; });
}
