import {plans} from '../components/city3d/neighborhood/plans';
import { AssetHttpError, fetchStaticAsset } from './static-asset';
import type {CityFile} from '../components/city3d/city-data';
import { cityAuxUrl, cityMapUrl, cityTerrainUrl, cityTextureUrl } from './city-map-url';
import { cityDeliveryUrl, pauseCityCdn } from './city-cdn';
import { cachedCityDownload } from './city-cache';
import { cityByteStream } from './city-byte-stream';
import { noteCityRetry } from './city-performance';
import { decodeCityTexture } from './city-texture-codec';
import {decodePackedCity} from './city-map-codec';

const ROOT = '/assets/city3d/';

// A slow transfer is healthy as long as new bytes keep arriving. The scene's
// deadline remains the hard cap. Never change the URL or defeat the HTTP cache.
export function cityDownload(url: string, signal: AbortSignal, idleMs = 15_000, type = '', priority: RequestPriority = 'high') {
  return cachedCityDownload(url, signal, () => fetchCityBinary(url, signal, idleMs, type, priority));
}

function fetchCityBinary(url: string, signal: AbortSignal, idleMs: number, type: string, priority: RequestPriority) {
  const options = { type, priority, idle: true, onRetry: () => noteCityRetry(signal) };
  const original = () => cityByteStream(url, signal, idleMs, options);
  const edge = cityDeliveryUrl(url);
  if (edge === url) return original();
  // A short edge idle limit, not a limit on the duration of an active transfer.
  return cityByteStream(edge, signal, Math.min(idleMs, 3500), { ...options, edge: true }).catch(() => {
    signal.throwIfAborted();
    pauseCityCdn();
    options.onRetry();
    return original();
  });
}

// An older edge may be missing a new pack. Do not retry a permanent error
// or override a server cooldown, and never discard the other completed layer.
async function packedOrOriginal<T>(signal: AbortSignal, packed: () => Promise<T>, original: () => Promise<T>) {
  try {
    return await packed();
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof AssetHttpError) {
      const { status, headers } = error.response;
      if (headers.has('Retry-After') || (status < 500 && ![404, 408, 410].includes(status))) throw error;
    }
    noteCityRetry(signal);
    return original();
  }
}

export async function loadCityBytes(name: string, signal: AbortSignal, hasTerrain: boolean, forceJson = false) {
  if (forceJson) noteCityRetry(signal);
  const plain = ROOT + name + '.json';
  const url = forceJson ? plain : cityMapUrl(name);
  const loadPlain = () => cityDownload(plain, signal);
  const map = url === plain ? loadPlain() : packedOrOriginal(signal,
    () => cityDownload(url, signal, 11_000, 'application/x-city3d'), loadPlain);
  const legacy = cityAuxUrl(name + '-dem.bin');
  const heights = cityTerrainUrl(name);
  const original = async () => ({ terrain: await cityBinary(legacy, signal, 18_000), packedTerrain: false });
  const dem = !hasTerrain ? undefined : heights === legacy ? original() : packedOrOriginal(signal,
    async () => ({ terrain: await cityBinary(heights, signal, 18_000), packedTerrain: true }), original);
  const [json, grid] = await Promise.all([map, dem]);
  return { json, ...grid };
}

export async function decodeCityBlob(json:Blob):Promise<CityFile> {
  if(json.type==='application/x-city3d')return decodePackedCity(json);
  return JSON.parse(await json.text());
}

// Detail downloads may take longer than 15 s while making progress. Bound
// the entire operation, including a possible fallback to the legacy asset.
async function cityDetail<T>(signal: AbortSignal, read: (active: AbortSignal) => Promise<T>) {
  const limit = new AbortController();
  const stop = () => limit.abort(signal.reason);
  if (signal.aborted) stop();
  else signal.addEventListener('abort', stop, { once: true });
  const deadline = setTimeout(() => limit.abort(), 60_000);
  try {
    return await read(limit.signal);
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener('abort', stop);
  }
}

export function cityTexture(original: string, signal: AbortSignal, readLegacySurface?: (bytes: ArrayBuffer) => Promise<Uint8Array>) {
  return cityDetail(signal, active => {
    const url = cityTextureUrl(original);
    const download = (path: string) => cityDownload(path, active, 15_000, '', 'low').then(blob => blob.arrayBuffer());
    const legacy = async () => {
      const bytes = await download(original);
      return readLegacySurface ? readLegacySurface(bytes) : new Uint8Array(bytes);
    };
    if (url === original) return legacy();
    return packedOrOriginal(active, async () => {
      const bytes = await download(url);
      active.throwIfAborted();
      return decodeCityTexture(bytes, readLegacySurface ? 'surface' : 'grain', active);
    }, legacy);
  });
}

export function cityBinary(name: string, signal: AbortSignal, timeoutMs = 15_000) {
  const url = name.startsWith(ROOT) ? name : cityAuxUrl(name);
  const read = (active: AbortSignal, priority: RequestPriority) =>
    cityDownload(url, active, timeoutMs, '', priority).then(blob => blob.arrayBuffer());
  return url.includes('/lanes/') ? cityDetail(signal, active => read(active, 'low')) : read(signal, 'high');
}

/** Generated city and country DEMs are siblings of the map JSON. Start both on selection. */
export async function loadCityFiles<T extends { dem?: { src: string } }>(name: string, signal: AbortSignal, hasTerrain = true) {
  const terrainName = name + '-dem.bin';
  const [file, terrain] = await Promise.all([
    // Larger maps are several MB. Give a slow transfer room inside the 45-second scene deadline.
    fetchStaticAsset<T>(ROOT + name + '.json', response => response.json(), { signal, timeoutMs: 30_000 }),
    hasTerrain ? cityBinary(terrainName, signal) : undefined,
  ]);
  // Preserve the manifest as the authority for custom terrain or maps without elevation.
  const dem = !file.dem ? undefined : terrain && file.dem.src === terrainName
    ? terrain : await cityBinary(file.dem.src, signal);
  return { file, dem };
}

// Each eight-byte lot with zero width is a tree, not a building.
export function laneHouseCount(lots?: Uint8Array) {
  let houses = 0;
  if (lots) for (let i = 4; i < lots.length; i += 8) if (lots[i]) houses++;
  return houses;
}

// This optional layer loads independently of the base map.
export async function cityLanes(id:string,signal:AbortSignal) {
  if(!plans[id]||signal.aborted)return;
  // A congested first visit may queue this small file behind the main bundle.
  // It never blocks a frame. Keep it eligible until completion or navigation.
  try {
    const data = await cityBinary(cityAuxUrl('lanes/' + id + '.bin'), signal, 15_000);
    if(data.byteLength>0&&data.byteLength<=24*1024&&data.byteLength%8===0)return new Uint8Array(data);
  } catch {
    // Maps and landmark animations still work when this file is unavailable.
    return;
  }
}
