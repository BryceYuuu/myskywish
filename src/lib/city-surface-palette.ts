// Surface v2 uses byte-oriented range asymmetric numeral systems (rANS).
// Bake already quantizes vegetation, light and street masks to 0,16,...,240,255.
// Only those exact bytes are eligible. The 8-bit shoreline keeps its v1 layout.
export const levels = 17;
export const contexts = levels * levels * 4;
const bits = 9;
export const scale = 1 << bits;
const frequencyBits = bits + 1; // A single symbol can occupy all 512 slots.
export const seed = 65536;
export const side = 1024;
export const pixels = side * side;

// A lightweight check of the restored pixels, independent of gzip (the JS
// decompression fallback does not check its trailer). Read LE on every platform.
export function pixelChecksum(rgba: Uint8Array) {
  const view = new DataView(rgba.buffer, rgba.byteOffset, rgba.byteLength);
  let hash = 0x811c9dc5;
  for (let i = 0; i < rgba.length; i += 4) {
    hash = Math.imul(hash ^ view.getUint32(i, true), 0x01000193);
  }
  return hash >>> 0;
}

// Both sides have the previously decoded pixels. Identical left/upper-left
// and upper/upper-right pairs distinguish long straight lines from corners.
export function neighborhood(rgba: Uint8Array, i: number) {
  const stride = side * 4;
  if (i < stride + 4) return 0;
  const left = rgba[i - 4], above = rgba[i - stride];
  return (((left + 1) >> 4) * levels + ((above + 1) >> 4)) * 4
    + Number(left === rgba[i - stride - 4]) + 2 * Number(above === rgba[i - stride + 4]);
}

function invalid(): never {
  throw new Error('Invalid city surface palette');
}

async function yieldToPage() {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (scheduler?.yield) await scheduler.yield();
  else await new Promise<void>(resolve => setTimeout(resolve, 0));
}

// The caller has restored R. Decode directly into the remaining three planes.
// Reuse one lookup table across planes and let the browser render between slices.
export async function readSurfacePalette(bytes: Uint8Array, out: Uint8Array, signal?: AbortSignal) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Each slot holds its output byte, interval start and frequency. This avoids
  // dependent memory reads for every pixel. One 2.26 MiB table serves all planes.
  const table = new Uint32Array(contexts * scale);
  let pos = 1 + pixels;
  let deadline = 0;
  for (let c = 1; c < 4; c++) {
    if (pos + contexts * levels * 2 + 4 > bytes.length) invalid();
    if (performance.now() >= deadline) {
      await yieldToPage();
      signal?.throwIfAborted();
      deadline = performance.now() + 4;
    }
    table.fill(0);
    for (let k = 0; k < contexts; k++) {
      let sum = 0;
      for (let s = 0; s < levels; s++) {
        const n = view.getUint16(pos, true);
        pos += 2;
        if (sum + n > scale) invalid();
        if (n) {
          const value = s === 16 ? 255 : s * 16;
          const entry = ((value * scale + sum) << frequencyBits) | n;
          const offset = k * scale + sum;
          table.fill(entry, offset, offset + n);
        }
        sum += n;
      }
      if (sum !== 0 && sum !== scale) invalid();
    }
    let state = view.getUint32(pos, true);
    pos += 4;
    if (state < seed || state >= seed * 256) invalid();
    for (let i = c; i < out.length; i += 4) {
      const k = neighborhood(out, i);
      const slot = state & (scale - 1);
      const entry = table[k * scale + slot];
      if (!entry) invalid();
      const n = entry & ((1 << frequencyBits) - 1);
      const start = (entry >>> frequencyBits) & (scale - 1);
      out[i] = entry >>> (frequencyBits + bits);
      state = n * (state >>> bits) + slot - start;
      while (state < seed) {
        if (pos >= bytes.length) invalid();
        state = state * 256 + bytes[pos++];
      }
      if ((i & 0x3fff) === c && performance.now() >= deadline) {
        await yieldToPage();
        signal?.throwIfAborted();
        deadline = performance.now() + 4;
      }
    }
    if (state !== seed) invalid();
  }
  if (pos + 4 !== bytes.length || view.getUint32(pos, true) !== pixelChecksum(out)) invalid();
}
