// Public binary payloads only. The tiny index is a preload hint, never an
// authority for the path or version to request. Both are chosen by the build.
const key = 'planet:city-packs:v1';
const pack = /^\/assets\/city3d\/packed\/(?:(terrain|surfaces)\/)?([a-z]{2}-[a-z0-9-]+|landmark-grain)\.bin\?v=([a-f0-9]{16})$/;
const maxBytes = 24 * 1024 * 1024;
const maxFile = 4 * 1024 * 1024;
type Item = [path: string, size: number];

function index(): Item[] {
  const value = JSON.parse(window.localStorage.getItem(key) || '[]');
  return Array.isArray(value) ? value.filter(item =>
    Array.isArray(item) && item.length === 2 && typeof item[0] === 'string' && pack.test(item[0]) &&
    Number.isSafeInteger(item[1]) && item[1] > 0 && item[1] <= maxFile) : [];
}

export function hasCachedCityAsset(path: string): boolean {
  if (typeof window === 'undefined' || !pack.test(path)) return false;
  try {
    return !!window.caches && index().some(([url]) => url === path);
  } catch { return false; }
}

function forget(path: string) {
  try {
    const items = index();
    if (items.some(([url]) => url === path)) {
      window.localStorage.setItem(key, JSON.stringify(items.filter(([url]) => url !== path)));
    }
  } catch { /* The hint is optional. */ }
}

// Use access order rather than rewriting cached blobs on a hit. Keep one
// version per file and at most six cities plus the shared material.
function recent(item: Item, previous: Item[]) {
  const cities = new Set<string>();
  const paths = new Set<string>();
  const items: Item[] = [];
  let bytes = 0;
  for (const entry of [item, ...previous]) {
    const path = entry[0].split('?')[0];
    if (paths.has(path)) continue;
    const city = pack.exec(entry[0])![2];
    if (city !== 'landmark-grain') cities.add(city);
    if (cities.size > 6 || bytes + entry[1] > maxBytes) break;
    bytes += entry[1];
    paths.add(path);
    items.push(entry);
  }
  return items;
}

// Serialized, bounded background writes. A stalled browser store cannot
// retain an unbounded number of old scenes during rapid navigation.
let pending = Promise.resolve();
let queued = 0;
function store(path: string, blob: Blob, signal: AbortSignal) {
  if (signal.aborted || queued >= 8 || blob.size < 16 || blob.size > maxFile) return;
  queued++;
  pending = pending.then(async () => {
    if (signal.aborted) return;
    const [, kind, city, stamp] = pack.exec(path)!;
    if (kind === 'surfaces' || city === 'landmark-grain') {
      // These two version stamps are the first eight bytes of the file hash.
      const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
      const actual = Array.from(new Uint8Array(hash, 0, 8), n => n.toString(16).padStart(2, '0')).join('');
      if (actual !== stamp) return;
    } else {
      const magic = kind === 'terrain' ? 'DEM1' : 'C3D1';
      if (await blob.slice(0, 4).text() !== magic) return;
    }
    if (signal.aborted) return;
    const write = async () => {
      const cache = await window.caches.open(key);
      const item: Item = [path, blob.size];
      const keep = new Set(recent(item, index()).map(([url]) => url));
      // Also prune interrupted writes and entries whose index was cleared.
      for (const request of await cache.keys()) {
        const url = new URL(request.url);
        if (!keep.has(url.pathname + url.search)) await cache.delete(request);
      }
      if (signal.aborted) return;
      await cache.put(path, new Response(blob));
      try {
        window.localStorage.setItem(key, JSON.stringify(recent(item, index())));
      } catch {
        await cache.delete(path);
      }
    };
    const locks = window.navigator?.locks;
    if (locks) await locks.request(key, { signal }, write);
    else await write();
  }).catch(() => { /* Disabled storage or exhausted quota. HTTP remains available. */ })
    .finally(() => { queued--; });
}

async function lookup(path: string, size: number) {
  const cache = await window.caches.open(key);
  const response = await cache.match(path);
  if (response?.status !== 200) return;
  const blob = await response.blob();
  if (blob.size === size) return blob;
}

export function cachedCityDownload(path: string, signal: AbortSignal, download: () => Promise<Blob>): Promise<Blob> {
  if (signal.aborted) return Promise.reject(signal.reason);
  if (typeof window === 'undefined' || !pack.test(path)) return download();
  let entry: Item | undefined;
  try {
    if (!window.caches) return download();
    entry = index().find(([url]) => url === path);
  } catch { return download(); }
  const network = () => download().then(blob => {
    store(path, blob, signal);
    return blob;
  });
  // No asynchronous storage operation precedes a cold download.
  if (!entry) return network();
  const hit = entry;
  // A fresh browser process can take well over 100 ms just to open the
  // backing store. Race one local read per file, never serial deadlines.
  let timer: ReturnType<typeof setTimeout>, timedOut=false;
  let cancel: () => void;
  const limit = new Promise<undefined>(resolve => {
    cancel = () => resolve(undefined);
    signal.addEventListener('abort', cancel, {once:true});
    timer = setTimeout(() => {timedOut=true;resolve(undefined);}, 600);
  });
  return Promise.race([lookup(path, hit[1]).catch(() => undefined), limit]).then(blob => {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    signal.throwIfAborted();
    if (!blob) {
      if (!timedOut) forget(path);
      return network();
    }
    try {
      const items = index();
      if (items[0]?.[0] !== path) window.localStorage.setItem(key, JSON.stringify(recent(hit, items)));
    } catch { /* A usable hit does not require a writable index. */ }
    return blob;
  });
}
