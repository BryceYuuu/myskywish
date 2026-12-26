import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { relative } from 'node:path';
import { test } from 'node:test';
import { checkCityCdn } from '../scripts/check-city-cdn.mjs';

// Entirely in-memory. Even the live command path receives a fake transport.
const root = 'fixtures';
const args = ['--root', root];
const origin = 'https://example.invalid';
const cdn = 'https://cdn.example.invalid/assets/city3d/';
const texture = Buffer.from('texture');
const version = createHash('sha256').update(texture).digest('hex').slice(0, 16);
const names = ['landmark-grain.bin', ...['nanjing', 'yangzhou', 'shenzhen'].map(id => 'surfaces/cn-' + id + '.bin')];
const stamps = Object.fromEntries(names.map(name => [name, version]));

function read(path: string) {
  const file = relative(root, path).replaceAll('\\', '/');
  if (file === 'packed/version.txt') return Buffer.from('0123456789abcdef');
  if (file === 'packed/terrain/version.txt') return Buffer.from('fedcba9876543210');
  if (file === 'packed/textures.json') return Buffer.from(JSON.stringify(stamps));
  if (file === 'landmark-grain.bin' || file === 'lanes/cn-hangzhou.bin') return Buffer.from(file);
  if (file.startsWith('packed/terrain/')) return Buffer.from('DEM1' + file);
  if (file.startsWith('packed/cn-')) return Buffer.from('C3D1' + file);
  assert(names.includes(file.slice('packed/'.length)), file);
  return texture;
}

const files = { read, list: () => ['cn-hangzhou.bin'] };
test('offline manifest enumerates the four cities and shared grain without opening a connection', async () => {
  const lines: string[] = [];
  await checkCityCdn(args, { ...files, request: async () => assert.fail('network'), log: line => lines.push(line) });
  const urls = lines.filter(line => line.startsWith(cdn));
  assert.equal(urls.length, 13);
  assert.equal(new Set(urls).size, 13);
  for (const city of ['nanjing', 'hangzhou', 'yangzhou', 'shenzhen']) {
    assert(urls.some(line => line.includes('packed/cn-' + city + '.bin?v=0123456789abcdef ')));
    assert(urls.some(line => line.includes('terrain/cn-' + city + '.bin?v=fedcba9876543210 ')));
  }
  assert(urls.some(line => line.includes('lanes/cn-hangzhou.bin?v=')));
  assert(urls.some(line => line.includes('landmark-grain.bin?v=' + version + ' 7 B')));
  assert(!urls.some(line => line.includes('surfaces/cn-hangzhou')));
});

test('unknown targets and invalid local data fail before any request', async () => {
  const options = { ...files, log: () => {}, request: async () => assert.fail('network') };
  await assert.rejects(checkCityCdn([...args, '--live', '--url', 'https://example.org'], options), /Unknown option/);
  for (const [file, reason] of [
    ['version.txt', /Invalid version/], ['terrain/cn-shenzhen.bin', /Invalid format/],
    ['surfaces/cn-yangzhou.bin', /Texture mismatch/],
  ] as const) {
    await assert.rejects(checkCityCdn([...args, '--live'], {
      ...options, read: (path: string) => path.endsWith(file) ? Buffer.from('../other') : read(path),
    }), reason);
  }
});

function runFake(change?: (step: number, headers: Headers, body?: Uint8Array) => void | Response) {
  const calls: string[] = [];
  const request: typeof fetch = async (url, init) => {
    assert(String(url).startsWith(cdn));
    assert.equal(init?.redirect, 'error');
    assert.equal(init?.credentials, 'omit');
    const sent = new Headers(init?.headers);
    assert.equal(sent.get('origin'), origin);
    const headers = new Headers({ 'Access-Control-Allow-Origin': origin });
    const step = calls.push(String(init?.method));
    if (step === 2) {
      assert.equal(sent.get('access-control-request-method'), 'GET');
      assert.equal(sent.get('access-control-request-headers'), 'range,if-range');
      headers.set('Access-Control-Allow-Methods', 'HEAD, GET, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'If-Range, Range');
      change?.(step, headers);
      return new Response(null, { status: 204, headers });
    }
    const bytes = read(root + '/' + String(url).slice(cdn.length).split('?')[0]);
    const start = Math.max(1, bytes.length - 4096);
    const tag = '"test"';
    if (step === 3 || step === 4) {
      assert.equal(sent.get('range'), 'bytes=' + start + '-');
      assert.equal(sent.get('if-range'), step === 3 ? tag : '"test-stale"');
    } else assert.equal(sent.get('range'), null);
    const partial = step === 3;
    if (partial) headers.set('Content-Range', `bytes ${start}-${bytes.length - 1}/${bytes.length}`);
    const body = Uint8Array.from(partial ? bytes.subarray(start) : bytes);
    headers.set('Access-Control-Expose-Headers', 'ETag, Content-Range, Accept-Ranges, Content-Encoding, Retry-After');
    headers.set('ETag', tag);
    headers.set('Content-Length', String(body.length));
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable, no-transform');
    return change?.(step, headers, body) ?? new Response(body, { status: partial ? 206 : 200, headers });
  };
  return checkCityCdn([...args, '--live'], { ...files, request, log: () => {} }).then(() => calls);
}

test('bounded anonymous probes require a successful preflight, resume, and stale validator fallback', async () => {
  assert.deepEqual(await runFake(), ['GET', 'OPTIONS', ...Array(14).fill('GET')]);
});

test('redirects, stale partial replies and same-size corruption do not pass', async () => {
  await assert.rejects(runFake((n, headers) => {
    if (n === 1) return new Response(null, { status: 302, headers });
  }), /HTTP 302/);
  await assert.rejects(runFake((n, headers) => {
    if (n === 4) return new Response(null, { status: 206, headers });
  }), /HTTP 206, expected 200/);
  for (const step of [1, 3, 4, 16]) {
    await assert.rejects(runFake((n, _, bytes) => {
      if (n === step && bytes) bytes[0] ^= 1;
    }), /Byte mismatch/);
  }
});

test('rejects missing CORS, transformed bytes, weak or inconsistent validators and broken partial responses', async () => {
  for (const [step, key, value, error] of [
    [1, 'Access-Control-Allow-Origin', 'https://example.org', /CORS origin/],
    [1, 'Content-Encoding', 'gzip', /Transformed/],
    [1, 'ETag', 'W/"test"', /ETag/],
    [2, 'Access-Control-Allow-Headers', 'Range', /allow-headers/],
    [3, 'Access-Control-Expose-Headers', 'ETag', /expose-headers/],
    [3, 'ETag', '"changed"', /ETag/],
    [3, 'Content-Range', 'bytes 0-0/10', /Content-Range/],
    [4, 'Content-Length', '1', /Content-Length/],
  ] as const) {
    await assert.rejects(runFake((n, headers) => { if (n === step) headers.set(key, value); }), error);
  }
});
