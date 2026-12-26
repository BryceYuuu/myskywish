import { deepStrictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decodeCityTexture, stripWidth, type TextureKind } from '../src/lib/city-texture-codec';
import { contexts, levels, neighborhood, pixelChecksum, pixels, scale, seed } from '../src/lib/city-surface-palette';

function packPlane(raw: Uint8Array, c: number) {
  const counts = new Uint32Array(contexts * levels);
  const index = (i: number) => neighborhood(raw, i) * levels + ((raw[i] + 1) >> 4);
  for (let i = c; i < raw.length; i += 4) {
    // Do not round unexpected future mask values. Retain the v1 stream instead.
    if (raw[i] !== 255 && raw[i] % 16 !== 0) return;
    counts[index(i)]++;
  }
  const starts = new Uint16Array(counts.length);
  const header = Buffer.alloc(counts.length * 2);
  for (let first = 0; first < counts.length; first += levels) {
    let total = 0, peak = first;
    for (let j = first; j < first + levels; j++) {
      total += counts[j];
      if (counts[j] > counts[peak]) peak = j;
    }
    if (!total) continue;
    // Keep each observed symbol representable. Give rounding error to the mode.
    let remaining = scale;
    for (let j = first; j < first + levels; j++) {
      if (!counts[j]) continue;
      counts[j] = Math.max(1, Math.floor(counts[j] * scale / total));
      remaining -= counts[j];
    }
    counts[peak] += remaining;
    let start = 0;
    for (let j = first; j < first + levels; j++) {
      starts[j] = start;
      start += counts[j];
      header.writeUInt16LE(counts[j], 2 * j);
    }
  }
  // Reverse encoding makes the first pixel the first symbol decoded. The
  // normalized state stays below 2^24, emitting at most two bytes per pixel.
  const data = Buffer.allocUnsafe(pixels * 2 + 4);
  let pos = data.length, state = seed;
  for (let i = raw.length - 4 + c; i >= 0; i -= 4) {
    const j = index(i), n = counts[j];
    while (state >= n * (seed / scale) * 256) {
      data[--pos] = state;
      state >>>= 8;
    }
    state = Math.floor(state / n) * scale + (state % n) + starts[j];
  }
  data.writeUInt32LE(state, pos - 4);
  return Buffer.concat([header, data.subarray(pos - 4)]);
}

function compress(data: Buffer) {
  const gzip = gzipSync(data, { level: 8 });
  gzip[9] = 255;
  return gzip;
}

export function packCityTexture(raw: Uint8Array, kind: TextureKind, name?: string) {
  const grain = kind === 'grain';
  const width = grain ? 256 : 1024;
  if (raw.length !== width * width * 4) throw new Error('Unexpected texture resolution');
  const data = Buffer.allocUnsafe(raw.length + 1);
  data[0] = 1;
  let pos = 1;
  for (let c = 0; c < 4; c++) {
    if (grain) {
      for (let i = c; i < raw.length; i += 4) {
        const above = i - width * 4;
        let value = raw[i];
        if (c === 1 || c === 3) value -= raw[above] ?? 0;
        if (c === 3) value -= (raw[i - 4] ?? 0) - (raw[above - 4] ?? 0);
        data[pos++] = value;
      }
    } else {
      for (let x = 0; x < width; x += stripWidth) {
        for (let i = x * 4 + c; i < raw.length; i += width * 4) {
          for (let j = i; j < i + stripWidth * 4; j += 4) data[pos++] = raw[j];
        }
      }
    }
  }
  const gzip = compress(data);
  if (!grain && (name === 'surfaces/gb-edinburgh.bin' || name === 'surfaces/kr-seoul.bin')) {
    data[0] = 2;
    const parts = [data.subarray(0, pixels + 1)];
    for (let c = 1; c < 4; c++) {
      const plane = packPlane(raw, c);
      if (!plane) return gzip;
      parts.push(plane);
    }
    const checksum = Buffer.allocUnsafe(4);
    checksum.writeUInt32LE(pixelChecksum(raw));
    const palette = Buffer.concat([...parts, checksum]);
    if (palette.length <= raw.length) {
      const candidate = compress(palette);
      if (candidate.length < gzip.length) return candidate;
    }
  }
  return gzip;
}

const script = fileURLToPath(import.meta.url);
async function generate() {
  const root = join(dirname(script), '../public/assets/city3d');
  const dest = join(root, 'packed');
  mkdirSync(join(dest, 'surfaces'), { recursive: true });
  const versions: Record<string, string> = {};
  // Verify one city at a time. Keep the legacy atlas for old tabs and for
  // recovery, and advertise the compressed copy only if it saves bytes.
  const surfaces = readdirSync(join(root, 'surfaces'))
    .filter(name => /^[a-z]{2}-[a-z0-9-]+\.bin$/.test(name))
    .sort().map(name => 'surfaces/' + name);
  let before = 0, after = 0;
  for (const name of [...surfaces, 'landmark-grain.bin']) {
    const kind = name.startsWith('surfaces/') ? 'surface' : 'grain';
    const source = readFileSync(join(root, name));
    const raw = Uint8Array.from(kind === 'grain' ? source : gunzipSync(source));
    const packed = packCityTexture(raw, kind, name);
    deepStrictEqual(await decodeCityTexture(Uint8Array.from(packed).buffer, kind), raw, name);
    before += source.length;
    after += Math.min(packed.length, source.length);
    if (packed.length >= source.length) continue;
    versions[name] = createHash('sha256').update(packed).digest('hex').slice(0, 16);
    writeFileSync(join(dest, name), packed);
  }
  writeFileSync(join(dest, 'textures.json'), JSON.stringify(versions));
  console.log('RGBA verified', surfaces.length, 'surfaces + grain, packed', Object.keys(versions).length, before, '->', after);
}
if (process.argv[1] && resolve(process.argv[1]) === script) {
  generate().catch(error => { console.error(error); process.exitCode = 1; });
}
