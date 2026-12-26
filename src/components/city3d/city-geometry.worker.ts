import {
  paintGround,
  terrainFromElevation,
  type BuildingBuffers,
  type CityFile,
  type Terrain,
  type TerrainElevation,
} from './city-data';
import { cityGeometryBatches, decodeGeometrySource, packCityMap, type GeometrySource, type PackedCityMap } from './city-geometry-map';
import type { LandmarkCrown } from './city-theme';

export type CityGeometryInput = {
  cityId: string;
  bytes: GeometrySource;
  prepareLake?: boolean;
  progressive?: boolean;
} | {
  cityId?: string;
  file: CityFile;
  elevation?: TerrainElevation;
};
export type CityGeometryWorkerRequest = CityGeometryInput & { id: number; notifyReady?: boolean };
export type CityWorkerReady = { id: number; ready: true };

export type SerializedCityAnalysis = {
  maxH: number;
  tiers: Uint8Array;
  skylineCenter: [number, number];
  crowns: LandmarkCrown[];
  landmarkLabelIndices: number[];
};

export type LakeBitmaps = {
  images: ImageBitmap[];
  canopy: Float32Array<ArrayBuffer>;
};

export type CityGeometryWorkerResponse = {
  id: number;
  map: PackedCityMap;
} | {
  id: number;
  ok: true;
  infill: BuildingBuffers | null;
} | {
  id: number;
  ok: true;
  partial?: boolean;
  analysis: SerializedCityAnalysis;
  real: BuildingBuffers;
  filler: BuildingBuffers | null;
  elevation?: TerrainElevation;
  sea?: Terrain['sea'];
  lake?: LakeBitmaps;
} | {
  id: number;
  ok: false;
  error: string;
};

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<CityGeometryWorkerRequest>) => void) | null;
  postMessage: (message: CityGeometryWorkerResponse | CityWorkerReady, transfer?: Transferable[]) => void;
};

function collectTransferables(buffers: BuildingBuffers | null, list: Transferable[]) {
  if (!buffers) return;
  if (buffers.rangeEnds) list.push(buffers.rangeEnds.buffer);
  if (buffers.cells) list.push(buffers.cells.buffer);
  list.push(
    buffers.pos.buffer,
    buffers.nor.buffer,
    buffers.wall.buffer,
    buffers.seed.buffer,
    buffers.meta.buffer,
    buffers.index.buffer,
    buffers.roofs.buffer,
  );
}

// Hangzhou's three layers also determine the exact tree line and boat mask.
// Run the same painter as the fallback. Unsupported worker canvases leave
// geometry usable and defer only this optional preparation to the main thread.
function lakeBitmaps(file: CityFile, terrain: Terrain): LakeBitmaps | undefined {
  if (typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap) return;
  const images: ImageBitmap[] = [];
  try {
    const {day,night,mask,canopy}=paintGround(file,1024,terrain.sea,terrain,
      px=>new OffscreenCanvas(px,px));
    if (!canopy) return;
    for (const canvas of [day,night,mask]) {
      images.push(canvas.transferToImageBitmap());
      canvas.width=0;
    }
    return {images,canopy};
  } catch {
    for (const image of images) image.close();
    return;
  }
}

scope.onmessage = async (event: MessageEvent<CityGeometryWorkerRequest>) => {
  const input = event.data;
  const { id, cityId } = input;
  try {
    // Ack the first queued job before even decoding its map. Subsequent jobs
    // can use the same worker without an extra message or round trip.
    if (input.notifyReady) scope.postMessage({ id, ready: true });
    const { file, terrain } = 'bytes' in input
      ? await decodeGeometrySource(input.cityId, input.bytes)
      : { file: input.file, terrain: terrainFromElevation(input.elevation) };
    if ('bytes' in input) {
      // Rebuild the renderer's paths while this worker extrudes the buildings.
      const map = packCityMap(file);
      scope.postMessage({ id, map }, [map.paths.buffer, map.dimensions.buffer]);
    }
    const { analysis, real, infill } = cityGeometryBatches(file, terrain, cityId);
    // Infill still needs terrain and tiers. Clone those small arrays for the
    // early message only. Both large geometry batches transfer exactly once.
    const partial = 'bytes' in input && !!input.progressive && !input.prepareLake && file.buildings.some(b => b.f);
    const filler = partial ? null : infill();
    const transfer: Transferable[] = partial ? [] : [analysis.tiers.buffer];
    collectTransferables(real, transfer);
    collectTransferables(filler, transfer);
    const elevation = 'bytes' in input ? terrain.elevation : undefined;
    if (elevation && !partial) transfer.push(elevation.heights.buffer);
    if (terrain.sea && !partial) transfer.push(terrain.sea.cells.buffer);

    const result: CityGeometryWorkerResponse = {
      id,
      ok: true,
      partial,
      analysis: {
        maxH: analysis.maxH,
        tiers: analysis.tiers,
        skylineCenter: analysis.skylineCenter,
        crowns: analysis.crowns,
        landmarkLabelIndices: Array.from(analysis.landmarkLabelIndices),
      },
      real,
      filler,
      elevation,
      sea: terrain.sea,
    };
    const lake = cityId==='cn-hangzhou' && 'bytes' in input && input.prepareLake
      ? lakeBitmaps(file,terrain) : undefined;
    if (lake) {
      try {
        scope.postMessage({...result,lake},[...transfer,...lake.images,lake.canopy.buffer]);
        return;
      } catch {
        for (const image of lake.images) image.close();
      }
    }
    scope.postMessage(result,transfer);
    if (partial) {
      const extra = infill();
      const buffers: Transferable[] = [];
      collectTransferables(extra, buffers);
      scope.postMessage({id, ok: true, infill: extra}, buffers);
    }
  } catch (err) {
    scope.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
