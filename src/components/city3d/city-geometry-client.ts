'use client';
import {
  terrainFromElevation,
  sampleGround,
  type BuildingBuffers,
  type CityFile,
  type LakeGround,
  type Terrain,
} from './city-data';
import { noteCityRetry } from '../../lib/city-performance';
import { loadCityBytes } from '../../lib/city3d-assets';
import { takeCityWorker } from '../../lib/city-worker-boot';
import { buildCityGeometry, decodeGeometrySource, unpackCityMap } from './city-geometry-map';
import type { CityAnalysis } from './city-theme';
import type {
  CityGeometryInput,
  CityGeometryWorkerRequest,
  CityGeometryWorkerResponse,
  CityWorkerReady,
  LakeBitmaps,
} from './city-geometry.worker';

export type PrebuiltCityGeometry = {
  surface?: Uint8Array;
  lake?: { painted?: LakeGround };
  analysis: CityAnalysis;
  real: BuildingBuffers;
  filler: BuildingBuffers | null;
};

// Transfer ownership to regular canvas elements so WebGL still applies the
// original CanvasTexture flipY and sRGB settings (unlike raw ImageBitmaps).
export function receiveLakeGround(lake: LakeBitmaps): LakeGround | undefined {
  let consumed=0;
  const layers: HTMLCanvasElement[]=[];
  try {
    for (const bitmap of lake.images) {
      if (bitmap.width!==1024 || bitmap.height!==1024) throw new Error('Invalid lake layer');
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('bitmaprenderer');
      if(!context)throw new Error('Canvas bitmap transfer unavailable');
      canvas.width=bitmap.width;
      canvas.height=bitmap.height;
      context.transferFromImageBitmap(bitmap);
      consumed++;
      layers.push(canvas);
    }
    if (layers.length!==3) throw new Error('Incomplete lake layers');
    const [day,night,mask]=layers;
    return sampleGround({day,night,mask,canopy:lake.canopy});
  } catch {
    for(const canvas of layers)canvas.width=0;
    for(let i=consumed;i<lake.images.length;i++)lake.images[i].close();
    return;
  }
}

export type CityGeometry = { prebuilt: PrebuiltCityGeometry; terrain: Terrain; file: CityFile };
type CoreReady = (core: CityGeometry) => void;
type GeometryResult = { prebuilt: PrebuiltCityGeometry; terrain: Terrain; file?: CityFile };
let sharedWorker: Worker | null = null;
let startingWorker: Worker | null = null;
let retryWorkerAt = 0;
const STARTUP_MS = 3_000;
const COMPUTE_MS = 15_000;
const RETRY_DELAY_MS = 15_000;
let workerDisabled = false;
let nextRequestId = 1;
const pending = new Map<number, {
  file?: CityFile;
  core?: CityGeometry;
  onCore?: CoreReady;
  started?: () => void;
  resolve: (value: GeometryResult) => void;
  reject: (reason?: unknown) => void;
}>();

function resetWorker(reason?: unknown) {
  startingWorker = null;
  if (sharedWorker) {
    try { sharedWorker.terminate(); } catch {}
    sharedWorker = null;
  }
  for (const [, waiter] of pending) waiter.reject(reason ?? new Error('Worker terminated'));
  pending.clear();
}

export function warmGeometryWorker(): Worker | null {
  if (workerDisabled || typeof Worker === 'undefined') return null;
  if (sharedWorker) return sharedWorker;
  if (Date.now() < retryWorkerAt) return null;
  const version = process.env.NEXT_PUBLIC_CITY_WORKER_VERSION;
  try {
    const url = '/assets/city3d/packed/geometry-' + version + '.js';
    const worker = version
      ? takeCityWorker(url) ?? new Worker(url)
      : new Worker(new URL('./city-geometry.worker.ts', import.meta.url), { type: 'module' });
    if (version) startingWorker = worker;
    worker.onmessage = (event: MessageEvent<CityGeometryWorkerResponse | CityWorkerReady>) => {
      const msg = event.data;
      // A normal response also proves the script is running, even without
      // an explicit acknowledgement. Ignore late events from a previous worker.
      if (worker === startingWorker) {
        startingWorker = null;
        for (const waiter of pending.values()) waiter.started?.();
      }
      if ('ready' in msg) return;
      const waiter = pending.get(msg.id);
      if (!waiter) {
        if ('lake' in msg) msg.lake?.images.forEach(image=>image.close());
        return;
      }
      if ('map' in msg) {
        try {
          waiter.file = unpackCityMap(msg.map);
        } catch (error) {
          pending.delete(msg.id);
          waiter.reject(error);
        }
        return;
      }
      if (!msg.ok) {
        pending.delete(msg.id);
        waiter.reject(new Error(msg.error));
        return;
      }
      if ('infill' in msg) {
        pending.delete(msg.id);
        const core = waiter.core;
        if (!core) return waiter.reject(new Error('City infill arrived before the base map'));
        waiter.resolve({ ...core, prebuilt: { ...core.prebuilt, filler: msg.infill } });
        return;
      }
      const terrain = terrainFromElevation(msg.elevation);
      if (msg.sea) terrain.sea = msg.sea;
      const painted=msg.lake && receiveLakeGround(msg.lake);
      const prebuilt: PrebuiltCityGeometry = {
          analysis: {
            ...msg.analysis,
            landmarkLabelIndices: new Set(msg.analysis.landmarkLabelIndices),
          },
          real: msg.real,
          filler: msg.filler,
          ...(painted && { lake: { painted } }),
      };
      if (msg.partial && waiter.file && waiter.onCore) {
        waiter.core = { file: waiter.file, terrain, prebuilt };
        waiter.onCore(waiter.core);
        return;
      }
      pending.delete(msg.id);
      waiter.resolve({ file: waiter.file, terrain, prebuilt });
    };
    worker.onerror = worker.onmessageerror = (err: Event) => {
      if (sharedWorker !== worker) return;
      if (version) retryWorkerAt = Date.now() + RETRY_DELAY_MS;
      else workerDisabled = true;
      resetWorker(err);
    };
    sharedWorker = worker;
    return worker;
  } catch {
    startingWorker = null;
    if (version) retryWorkerAt = Date.now() + RETRY_DELAY_MS;
    else workerDisabled = true;
    return null;
  }
}

/**
 * Computes scene analysis + indexed building buffers off the main thread in a Web Worker
 * (transferring typed arrays with zero copy), with automatic main-thread fallback.
 */
export async function buildCityGeometryAsync(
  file: CityFile,
  terrain: Terrain,
  cityId?: string,
  signal?: AbortSignal,
): Promise<PrebuiltCityGeometry> {
  signal?.throwIfAborted();
  const worker = warmGeometryWorker();
  if (!worker) return buildCityGeometry(file, terrain, cityId);
  try {
    const result = await runWorker(worker, { file, cityId, elevation: terrain.elevation }, signal);
    return result.prebuilt;
  } catch {
    signal?.throwIfAborted();
    return buildCityGeometry(file, terrain, cityId);
  }
}

/** Start network IO immediately. The worker can initialize during the fetch.
 * Blob cloning shares the read-only map bytes. Keep the small DEM available
 * for recovery if the worker fails or times out. */
export async function loadCityGeometryAsync(
  cityId: string, hasTerrain: boolean, signal: AbortSignal, prepareLake = false, onCore?: CoreReady,
): Promise<CityGeometry> {
  signal.throwIfAborted();
  const assets = loadCityBytes(cityId, signal, hasTerrain);
  warmGeometryWorker();
  const bytes = await assets;
  signal.throwIfAborted();
  const worker = warmGeometryWorker();
  if (worker) {
    try {
      const lake = prepareLake && cityId==='cn-hangzhou' && typeof ImageBitmapRenderingContext!=='undefined';
      const { file, terrain, prebuilt } = await runWorker(worker, {
        cityId, bytes, ...(lake && { prepareLake: true }), progressive: !!onCore,
      }, signal, onCore);
      signal.throwIfAborted();
      if (file) return { file, terrain, prebuilt };
    } catch {
      signal.throwIfAborted();
      noteCityRetry(signal);
    }
  }
  const { file, terrain } = await decodeGeometrySource(cityId, bytes, signal);
  signal.throwIfAborted();
  return { file, terrain, prebuilt: buildCityGeometry(file, terrain, cityId) };
}

async function runWorker(worker: Worker, input: CityGeometryInput, signal?: AbortSignal, onCore?: CoreReady) {
  const id = nextRequestId++;
  const expired = () => {
    const waiter = pending.get(id);
    if (worker !== sharedWorker || !waiter) return;
    pending.delete(id);
    waiter.reject(new Error('City geometry timed out'));
    if (!pending.size) {
      if (worker === startingWorker) retryWorkerAt = Date.now() + RETRY_DELAY_MS;
      resetWorker();
    }
  };
  // new Worker() returns before its script downloads. Only start this short
  // clock once all source bytes are in hand. Never interrupt another city
  // or a slow calculation. A stalled boot reuses those bytes locally.
  const notifyReady = worker === startingWorker && 'bytes' in input;
  let timeout = setTimeout(expired, COMPUTE_MS);
  const startup = notifyReady ? setTimeout(() => {
    if (worker === startingWorker && pending.size === 1) expired();
  }, STARTUP_MS) : undefined;
  const started = () => {
    clearTimeout(startup);
    clearTimeout(timeout);
    timeout = setTimeout(expired, COMPUTE_MS);
  };
  const cancel = () => {
    const waiter=pending.get(id);
    if(!waiter)return;
    pending.delete(id);
    waiter.reject(signal?.reason);
    // An abandoned city can occupy the extrusion worker for seconds. Release
    // its scratch arrays immediately without interrupting another live visit.
    if(worker===sharedWorker && !pending.size)resetWorker();
  };
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    return await new Promise<GeometryResult>((resolve, reject) => {
      pending.set(id, { resolve, reject, onCore, started: notifyReady ? started : undefined });
      const req: CityGeometryWorkerRequest = { id, ...input, ...(notifyReady && { notifyReady }) };
      worker.postMessage(req);
    });
  } finally {
    clearTimeout(startup);
    clearTimeout(timeout);
    signal?.removeEventListener('abort', cancel);
    pending.delete(id);
  }
}
