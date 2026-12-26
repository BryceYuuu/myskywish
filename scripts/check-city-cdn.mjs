// node scripts/check-city-cdn.mjs [--root public/assets/city3d] [--live]
// Offline by default. Live checks send 15 anonymous GETs and one OPTIONS, no retries.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const origin = 'https://example.invalid';
const cdn = 'https://cdn.example.invalid/assets/city3d/';
const assets = 'public/assets/city3d';
const usage = 'node scripts/check-city-cdn.mjs [--root public/assets/city3d] [--live]';

function check(ok, reason) {
  if (!ok) throw new Error(reason);
}

// Only fixed paths and validated version strings may enter an outbound URL.
function manifest(root, read, list) {
  const file = path => read(join(root, path));
  const maps = file('packed/version.txt').toString().trim();
  const terrain = file('packed/terrain/version.txt').toString().trim();
  const textures = JSON.parse(file('packed/textures.json').toString());
  // Match assetVersion('detail') in next.config.ts, including the original grain.
  const lanes = list(join(root, 'lanes')).filter(n => n.endsWith('.bin')).map(n => 'lanes/' + n);
  const hash = createHash('sha256');
  for (const name of ['landmark-grain.bin', ...lanes].sort()) {
    hash.update(name).update(createHash('sha256').update(file(name)).digest());
  }
  const detail = hash.digest('hex').slice(0, 16);
  const entries = [];
  function add(path, version, magic) {
    check(typeof version === 'string' && /^[0-9a-f]{16}$/.test(version), 'Invalid version for ' + path);
    const bytes = file(path);
    check(bytes.length > 0 && bytes.length <= 4 * 1024 * 1024, 'Unexpected size for ' + path);
    if (magic) check(bytes.subarray(0, 4).toString() === magic, 'Invalid format for ' + path);
    const digest = createHash('sha256').update(bytes).digest('hex');
    if (!magic && path.startsWith('packed/')) check(version === digest.slice(0, 16), 'Texture mismatch ' + path);
    entries.push({ path: path + '?v=' + version, bytes, digest });
  }
  for (const id of ['cn-nanjing', 'cn-hangzhou', 'cn-yangzhou', 'cn-shenzhen']) {
    add('packed/' + id + '.bin', maps, 'C3D1');
    add('packed/terrain/' + id + '.bin', terrain, 'DEM1');
    const surface = 'surfaces/' + id + '.bin';
    if (id === 'cn-hangzhou') add('lanes/' + id + '.bin', detail);
    else add('packed/' + surface, textures[surface]);
  }
  add('packed/landmark-grain.bin', textures['landmark-grain.bin']);
  return entries;
}

function allows(headers, key, required) {
  const names = (headers.get(key) || '').toLowerCase().split(',').map(s => s.trim());
  check(names.includes('*') || required.every(n => names.includes(n)), 'Incomplete ' + key);
}

async function verify(entries, request, log) {
  const deadline = AbortSignal.timeout(120_000);
  async function probe(entry, extra = {}, expected = 200, validator = '') {
    const method = extra['Access-Control-Request-Method'] ? 'OPTIONS' : 'GET';
    const start = performance.now();
    const res = await request(cdn + entry.path, {
      method, redirect: 'error', credentials: 'omit',
      headers: { Origin: origin, 'Accept-Encoding': 'identity', ...extra },
      signal: AbortSignal.any([deadline, AbortSignal.timeout(15_000)]),
    });
    const h = res.headers;
    try {
      check(!res.redirected, 'Unexpected redirect');
      check([origin, '*'].includes(h.get('access-control-allow-origin')), 'Missing or invalid CORS origin');
      if (method === 'OPTIONS') {
        check([200, 204].includes(res.status), 'Preflight HTTP ' + res.status);
        allows(h, 'access-control-allow-methods', ['get']);
        allows(h, 'access-control-allow-headers', ['range', 'if-range']);
        return;
      }
      check(res.status === expected, 'HTTP ' + res.status + ', expected ' + expected);
      allows(h, 'access-control-expose-headers', ['etag', 'accept-ranges', 'content-range', 'content-encoding', 'retry-after']);
      const tag = h.get('etag') || '';
      check(/^"[\x21\x23-\x7e]+"$/.test(tag) && (!validator || validator === tag), 'Missing, weak or changed ETag');
      check(h.get('accept-ranges') === 'bytes', 'No byte ranges');
      check((h.get('content-encoding') || 'identity') === 'identity', 'Transformed binary');
      const policy = h.get('cache-control') || '';
      check(/\bpublic\b/i.test(policy) && /(?:^|,)\s*max-age=[1-9]\d*\s*(?:,|$)/i.test(policy) &&
        !/\b(?:no-store|private|no-cache)\b/i.test(policy), 'Not publicly cacheable');
      const length = entry.bytes.length;
      const offset = expected === 206 ? Math.max(1, length - 4096) : 0;
      const range = expected === 206 ? `bytes ${offset}-${length - 1}/${length}` : null;
      check(h.get('content-range') === range, 'Invalid Content-Range');
      check(h.get('content-length') === String(length - offset), 'Invalid Content-Length');
      check(Buffer.from(await res.arrayBuffer()).equals(entry.bytes.subarray(offset)), 'Byte mismatch');
      log(`HTTP ${res.status} ${entry.path} ${Math.round(performance.now() - start)} ms`);
      return tag;
    } finally {
      if (!res.bodyUsed) await res.body?.cancel();
    }
  }
  for (const entry of entries) {
    try {
      const tag = await probe(entry);
      if (entry !== entries[0]) continue;
      await probe(entry, { 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'range,if-range' });
      const Range = 'bytes=' + Math.max(1, entry.bytes.length - 4096) + '-';
      await probe(entry, { Range, 'If-Range': tag }, 206, tag);
      await probe(entry, { Range, 'If-Range': tag.slice(0, -1) + '-stale"' }, 200, tag);
    } catch (error) {
      throw new Error(entry.path + ' — ' + error.message, { cause: error });
    }
  }
}

export async function checkCityCdn(args, {
  read = path => readFileSync(path), list = path => readdirSync(path),
  request = fetch, log = console.log,
} = {}) {
  const { values } = parseArgs({ args, options: {
    live: { type: 'boolean' }, root: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (values.help) return log(usage);
  const root = values.root ?? assets;
  log((values.live ? 'LIVE ' : 'OFFLINE ') + root);
  const entries = manifest(root, read, list);
  for (const { path, bytes, digest } of entries) log(`${cdn}${path} ${bytes.length} B sha256=${digest}`);
  if (values.live) await verify(entries, request, log);
  log(`Verified ${entries.length} ${values.live ? 'CDN' : 'local'} assets`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkCityCdn(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
