// The packed height grid read by readDem (src/components/city3d/city-data.ts): Uint16 decimetres as row deltas
// (each cell minus its left neighbour; a row's first cell minus the one above), split into low and high
// byte planes, gzipped. Smooth terrain turns into long runs of tiny numbers: New York 450 KB -> 150 KB.
// Run directly to pack the grids already in public/assets/city3d (grids already packed are left alone).
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function packDem(heights, grid) {
  const n = heights.length, bytes = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    const before = i % grid ? heights[i - 1] : i >= grid ? heights[i - grid] : 0;
    const delta = (heights[i] - before) & 0xffff;
    bytes[i] = delta & 0xff; bytes[n + i] = delta >> 8;
  }
  return gzipSync(bytes, { level: 9 });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '../public/assets/city3d');
  let before = 0, after = 0, count = 0;
  for (const name of readdirSync(dir).filter(name => name.endsWith('-dem.bin') && !name.startsWith('country-'))) {
    const raw = readFileSync(join(dir, name));
    if (raw[0] === 0x1f && raw[1] === 0x8b) continue;
    const heights = new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2), grid = Math.round(Math.sqrt(heights.length));
    const packed = packDem(heights, grid);
    writeFileSync(join(dir, name), packed); before += raw.length; after += packed.length; count++;
  }
  console.log(`packed ${count} grids: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
}
