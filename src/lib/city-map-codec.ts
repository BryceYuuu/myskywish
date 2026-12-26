import type { CityFile } from '../components/city3d/city-data';

// C3D1 + gzip. Keep the magic outside the stream so an original JSON response
// and a packed map can share the worker without decoding either twice.
export const packedCityMagic = new Uint8Array([67, 51, 68, 49]);
export function isPackedCity(bytes: Uint8Array) {
  return packedCityMagic.every((value, index) => bytes[index] === value);
}

type Layers = 'buildings' | 'roads' | 'rivers' | 'water' | 'green';
type Header = Omit<CityFile, Layers> & Record<Layers, number>;
function invalid(): never { throw new Error('Invalid C3D1 city map'); }

/** Recover the original file, including its coordinate unit and delta flag.
 * decodeCity is still responsible for expanding the map into world units. */
export async function decodePackedCity(blob: Blob): Promise<CityFile> {
  const offset = packedCityMagic.length;
  if (!isPackedCity(new Uint8Array(await blob.slice(0, offset).arrayBuffer()))) invalid();
  const data = blob.slice(offset);
  const bytes = typeof DecompressionStream === 'function'
    ? new Uint8Array(await new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(new Uint8Array(await data.arrayBuffer()));

  let cursor = 0;
  const read = () => {
    let value = 0;
    for (let shift = 0; shift < 28 && cursor < bytes.length; shift += 7) {
      const b = bytes[cursor++];
      value |= (b & 127) << shift;
      if (b < 128) return value;
    }
    return invalid();
  };
  const signed = () => {
    const n = read();
    return (n >>> 1) ^ -(n & 1);
  };

  const length = read();
  const [header, heights]: [Header, number[]] = JSON.parse(new TextDecoder().decode(bytes.subarray(cursor, cursor + length)));
  cursor += length;
  const count = read();
  if (count > bytes.length - cursor) invalid();
  const paths = new Array<number[]>(count);
  let remaining = bytes.length - cursor;
  for (let i = 0; i < count; i++) {
    const size = read() * 2;
    remaining -= size;
    if (size < 2 || remaining < 0) invalid();
    paths[i] = new Array<number>(size);
  }
  let x = 0, z = 0;
  for (const p of paths) {
    p[0] = x += signed();
    p[1] = z += signed();
  }
  for (const p of paths) {
    for (let j = 2; j < p.length; j++) p[j] = signed();
    // A rectangle's last encoded edge usually cancels the first. The
    // residual reproduces irregular footprints exactly, including rotated lots.
    if (p.length === 8) {
      p[6] -= p[2];
      p[7] -= p[3];
    }
  }

  let next = 0;
  const path = () => paths[next++] ?? invalid();
  const rings = (n: number) => {
    if (next + n > paths.length) invalid();
    const start = next;
    next += n;
    return paths.slice(start, next);
  };
  const buildings: CityFile['buildings'] = [];
  for (let i = 0; i < header.buildings; i++) buildings.push({ h: heights[read()] ?? invalid(), p: path() });
  for (const b of buildings) {
    const flags = read();
    if (flags & 1) b.r = 1;
    if (flags & 2) b.f = 1;
  }
  const lines = (n: number) => {
    const rows: CityFile['roads'] = [];
    for (let i = 0; i < n; i++) rows.push({ w: read(), p: path() });
    return rows;
  };
  const roads = lines(header.roads), rivers = lines(header.rivers);
  const water: CityFile['water'] = [], green: CityFile['green'] = [];
  for (let i = 0; i < header.water; i++) water.push(rings(read()));
  for (let i = 0; i < header.green; i++) {
    const code = read();
    const r = rings(code >>> 1);
    green.push(code & 1 ? { r, f: 1 } : { r });
  }
  if (next !== paths.length || cursor !== bytes.length) invalid();
  return { ...header, buildings, roads, rivers, water, green };
}
