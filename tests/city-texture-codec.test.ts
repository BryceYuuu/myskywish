import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { runInNewContext } from 'node:vm';
import { packCityTexture } from '../scripts/pack-city-textures';
import { decodeCityTexture } from '../src/lib/city-texture-codec';

const surface = 'surfaces/kr-seoul.bin';
const grain = 'landmark-grain.bin';
const root = '/assets/city3d/';

test('v2 restores the two large atlases exactly and keeps v1 for other or non-palette sources', async () => {
  for (const name of [surface, 'surfaces/gb-edinburgh.bin']) {
    const raw = Uint8Array.from(gunzipSync(readFileSync('public' + root + name)));
    const v1 = packCityTexture(raw, 'surface');
    const v2 = packCityTexture(raw, 'surface', name);
    assert.equal(gunzipSync(v2)[0], 2);
    assert.ok(v2.length < v1.length * .75, name);
    assert.deepEqual(await decodeCityTexture(Uint8Array.from(v2).buffer, 'surface'), raw);
    assert.deepEqual(packCityTexture(raw, 'surface', 'surfaces/cn-nanjing.bin'), v1);
  }
  const unusual = new Uint8Array(1024 * 1024 * 4);
  unusual[1] = 7;
  assert.equal(gunzipSync(packCityTexture(unusual, 'surface', surface))[0], 1);
});

test('v2 rejects damaged planes and stops decoding when the visit ends', async () => {
  const raw = Uint8Array.from(gunzipSync(readFileSync('public' + root + surface)));
  const packed = Uint8Array.from(packCityTexture(raw, 'surface', surface));
  const bytes = gunzipSync(packed);
  const decode = (data: Uint8Array) => decodeCityTexture(Uint8Array.from(gzipSync(data)).buffer, 'surface');
  await assert.rejects(decodeCityTexture(packed.slice(0, -10).buffer, 'surface'));
  await assert.rejects(decodeCityTexture(packed.buffer, 'grain'));
  await assert.rejects(decode(bytes.subarray(0, -8)), /Invalid/);
  await assert.rejects(decode(Buffer.concat([bytes, Buffer.of(0)])), /Invalid/);
  // Even with a freshly generated gzip checksum, the decoded pixels must match.
  bytes[1] ^= 1;
  await assert.rejects(decode(bytes), /Invalid/);
  bytes[1] ^= 1;
  bytes.writeUInt16LE(65535, 1 + 1024 * 1024);
  await assert.rejects(decode(bytes), /Invalid/);

  const controller = new AbortController();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'scheduler');
  try {
    Object.defineProperty(globalThis, 'scheduler', {
      configurable: true, value: { yield: async () => controller.abort() },
    });
    await assert.rejects(decodeCityTexture(packed.buffer, 'surface', controller.signal), { name: 'AbortError' });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'scheduler', previous);
    else Reflect.deleteProperty(globalThis, 'scheduler');
  }
});

test('focused cold starts restore all RGBA bytes and reject truncated or mismatched textures', async () => {
  for (const name of [surface, 'surfaces/gb-edinburgh.bin', grain]) {
    const file = readFileSync('public' + root + name);
    const kind = name === grain ? 'grain' : 'surface';
    const data = Uint8Array.from(kind === 'grain' ? file : gunzipSync(file));
    const packed = Uint8Array.from(packCityTexture(data, kind));
    assert.ok(packed.length < file.length * .8, name);
    assert.deepEqual(await decodeCityTexture(packed.buffer, kind), data);
    await assert.rejects(decodeCityTexture(packed.slice(0, -10).buffer, kind));
    await assert.rejects(decodeCityTexture(packed.buffer, kind === 'grain' ? 'surface' : 'grain'));
  }
});

test('intent, home and scene reuse the same URL and a bad pack falls back only once', async t => {
  const previous = process.env.NEXT_PUBLIC_CITY_TEXTURES;
  const version = '1234567890abcdef';
  process.env.NEXT_PUBLIC_CITY_TEXTURES = JSON.stringify({ [surface]: version, [grain]: version });
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_CITY_TEXTURES;
    else process.env.NEXT_PUBLIC_CITY_TEXTURES = previous;
  });
  const { cityTextureUrl } = await import('../src/lib/city-map-url');
  const { arrivalHints } = await import('../src/lib/arrival-hints');
  const { cityTexture } = await import('../src/lib/city3d-assets');
  const { citySurfacePath } = await import('../src/lib/city3d');
  const original = root + citySurfacePath('kr-seoul');
  const target = root + 'packed/' + surface + '?v=' + version;
  assert.equal(cityTextureUrl(original), target);
  const unrelated = root + citySurfacePath('cn-jinan');
  assert.equal(cityTextureUrl(unrelated), unrelated);
  const links: { href: string; fetchPriority: string }[] = [];
  runInNewContext(arrivalHints.slice(8,-9), {
    URLSearchParams, location: { search: '?stop=kr-seoul&season=classic' },
    matchMedia: () => ({ matches: false }),
    document: { querySelector: () => null, createElement: () => ({}), head: { appendChild: (link: typeof links[number]) => links.push(link) } },
  });
  assert.equal(links.at(-1)?.href, target);
  assert.equal(links.at(-1)?.fetchPriority, 'low');
  const calls: string[] = [];
  let response = () => new Response('broken');
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push(url);
    assert.equal(init.priority, 'low');
    return url === original ? new Response(Uint8Array.of(123)) : response();
  });
  const run = () => cityTexture(original, new AbortController().signal, async raw => new Uint8Array(raw));
  assert.deepEqual(await run(), Uint8Array.of(123));
  assert.deepEqual(calls, [target, original]);
  response = () => new Response(null, { status: 503, headers: { 'Retry-After': '30' } });
  calls.length = 0;
  await assert.rejects(run(), /503/);
  assert.deepEqual(calls, [target]);
});
