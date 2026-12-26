// DEM1 + gzip(mode, low bytes, high bytes). Put the predictor inside gzip
// so the stream's checksum protects the interpretation as well as the data.
export const packedTerrainMagic = new Uint8Array([68, 69, 77, 49]);

export function isPackedTerrain(bytes: Uint8Array) {
  return packedTerrainMagic.every((value, index) => bytes[index] === value);
}

// Both predictors use only cells already reconstructed in row-major order.
// The second damps the diagonal term on rough ground. Never clamp heights:
// the residual is reversible modulo 65536, including abrupt shoreline edges.
export function predictHeight(heights: Uint16Array, i: number, grid: number, mode: 0 | 1) {
  if (i < grid) return i === 0 ? 0 : heights[i - 1];
  if (i % grid === 0) return heights[i - grid];
  const edges = heights[i - 1] + heights[i - grid];
  const diagonal = heights[i - grid - 1];
  return mode === 0 ? edges - diagonal : (3 * edges - 2 * diagonal) >> 2;
}

/** Return raw Uint16 decimetres, ready for makeTerrain just like readDem's result. */
export async function decodePackedTerrain(buffer: ArrayBuffer, grid?: number): Promise<ArrayBuffer> {
  if (!isPackedTerrain(new Uint8Array(buffer))) throw new Error('Invalid DEM1 terrain header');
  const payload = new Uint8Array(buffer, packedTerrainMagic.length);
  const bytes = typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(payload);
  const mode = bytes[0];
  const n = (bytes.length - 1) / 2;
  const side = grid ?? Math.sqrt(n);
  if ((mode !== 0 && mode !== 1) || !Number.isInteger(side) || side < 1 || side * side !== n) {
    throw new Error('Invalid DEM1 terrain grid');
  }
  const heights = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const code = bytes[i + 1] | (bytes[n + i + 1] << 8);
    const delta = (code >>> 1) ^ -(code & 1);
    heights[i] = predictHeight(heights, i, side, mode) + delta;
  }
  return heights.buffer;
}
