// The offline bake and the WebGL loader must keep the same sample order.
// Alpha is a fourth height field, so the result is raw RGBA, never an image.
export const grainSize = 256;

function blend(a: number, b: number, t: number) {
  return a + (b - a) * t * t * (3 - 2 * t);
}

const nextTask = () => new Promise<void>(resolve => setTimeout(resolve, 0));

export async function generateLandmarkGrain(signal?: AbortSignal) {
  // Let the scene mount before doing any CPU work. Only the offline baker
  // omits the signal and runs uninterrupted.
  if (signal) {
    signal.throwIfAborted();
    await nextTask();
    signal.throwIfAborted();
  }
  let deadline = performance.now() + 2;
  const bytes = new Uint8Array(grainSize * grainSize * 4);
  let state = 381;
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296 - .5);
  function field(w: number, h: number) {
    const values = new Float64Array(w * h);
    for (let k = 0; k < values.length; k++) values[k] = random();
    return (x: number, y: number) => {
      const u = x * w / grainSize, v = y * h / grainSize, i = Math.floor(u), j = Math.floor(v);
      const right = (i + 1) % w, top = j * w, bottom = ((j + 1) % h) * w;
      return blend(blend(values[top + i], values[top + right], u - i),
        blend(values[bottom + i], values[bottom + right], u - i), v - j);
    };
  }
  const cloud = field(6, 6), speckle = field(92, 92), vein = field(74, 4), brush = field(5, 256), bloom = field(18, 18);
  for (let y = 0; y < grainSize; y++) {
    if (signal && performance.now() >= deadline) {
      await nextTask();
      signal.throwIfAborted();
      deadline = performance.now() + 2;
    }
    for (let x = 0; x < grainSize; x++) {
      const i = (y * grainSize + x) * 4, c = cloud(x, y), f = speckle(x, y);
      bytes[i] = 127 + 71 * c + 98 * f + 70 * random();
      bytes[i + 1] = 127 + 112 * vein(x, y) + 32 * Math.sin(x * Math.PI * 1.25 + c * 15) + 51 * c;
      bytes[i + 2] = 127 + 166 * brush(x, y) + 48 * random();
      bytes[i + 3] = 127 + 105 * c + 99 * bloom(x, y) + 44 * f;
    }
  }
  return bytes;
}
