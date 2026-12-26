import { pixels, readSurfacePalette } from './city-surface-palette';

// Same RGBA8 buffers as the original assets. V1 stores each atlas plane in
// narrow vertical strips to keep nearby pixels in gzip's window.
export type TextureKind = 'grain' | 'surface';
export const stripWidth = 128;

export async function decodeCityTexture(buffer: ArrayBuffer, kind: TextureKind, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const bytes = typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(new Uint8Array(buffer));
  signal?.throwIfAborted();
  const grain = kind === 'grain';
  const palette = !grain && bytes[0] === 2;
  const width = grain ? 256 : 1024;
  const size = width * width * 4;
  if (palette ? bytes.length <= pixels + 1 || bytes.length > size
    : bytes.length !== size + 1 || bytes[0] !== 1) throw new Error('Invalid city texture pack');
  const out = new Uint8Array(size);
  let pos = 1;
  if (grain) {
    // The fine grain uses vertical residuals for the strongly correlated
    // green channel and a two-dimensional predictor for the alpha channel.
    for (let c = 0; c < 4; c++) {
      for (let i = c; i < size; i += 4) {
        let value = bytes[pos++];
        if (c === 1 || c === 3) {
          const above = i - width * 4;
          if (above >= 0) value += out[above];
          if (c === 3 && i >= 4) value += out[i - 4] - (above >= 4 ? out[above - 4] : 0);
        }
        out[i] = value;
      }
    }
  } else {
    for (let c = 0; c < (palette ? 1 : 4); c++) {
      for (let x = 0; x < width; x += stripWidth) {
        for (let i = x * 4 + c; i < size; i += width * 4) {
          for (let j = i; j < i + stripWidth * 4; j += 4) out[j] = bytes[pos++];
        }
      }
    }
    if (palette) await readSurfacePalette(bytes, out, signal);
  }
  return out;
}
