import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packDem } from '../scripts/dem-pack.mjs';
import { readDem } from '../src/components/city3d/city-data';

test('a packed height grid reads back exactly, and plain grids still read as they are', async () => {
  const grid = 64, heights = new Uint16Array(grid * grid);
  for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) {
    // sea (0), a coastline, hills up to 6 km and a sharp cliff: every kind of jump between neighbours
    heights[j * grid + i] = i < 8 ? 0 : Math.min(65535, Math.round(1200 + 900 * Math.sin(i / 5) * Math.cos(j / 7) + (i > 40 ? 58000 : 0) + j * 3));
  }
  const packed = packDem(heights, grid);
  assert.ok(packed.length < heights.byteLength / 2, 'packing shrinks the grid');
  const unpacked = new Uint16Array(await readDem(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length), grid));
  assert.deepEqual([...unpacked], [...heights]);
  const plain = heights.buffer.slice(0);
  assert.equal(await readDem(plain, grid), plain, 'older uncompressed grids pass straight through');
});
