import type { GlobePoint } from '@/lib/types';

export const GLOBE_RADIUS = 1.8;
export const INITIAL_LAT = 22;
export const INITIAL_LNG = 105;

/** Matches Three SphereGeometry UVs and the equirectangular Earth texture. */
export function latLngPosition(lat: number, lng: number, radius = GLOBE_RADIUS): [number, number, number] {
  const phi = lat * Math.PI / 180;
  const theta = lng * Math.PI / 180;
  return [radius * Math.cos(phi) * Math.cos(theta), radius * Math.sin(phi), -radius * Math.cos(phi) * Math.sin(theta)];
}

/** Geographic cells use only public-content counts; reaction counts never affect luminance. */
export function aggregatePoints(points: GlobePoint[], cellSize: number): GlobePoint[] {
  if (!cellSize) return points;
  const cells = new Map<string, GlobePoint>();
  for (const point of points) {
    const key = `${Math.floor((point.lat + 90) / cellSize)}:${Math.floor((point.lng + 180) / cellSize)}`;
    const cell = cells.get(key);
    if (!cell) { cells.set(key, { ...point, id: `cell-${cellSize}-${key}`, ideas: [...point.ideas] }); continue; }
    const count = cell.count + point.count;
    cell.lat = (cell.lat * cell.count + point.lat * point.count) / count;
    cell.lng = (cell.lng * cell.count + point.lng * point.count) / count;
    cell.count = count;
    if (cell.name !== point.name) cell.name = '附近的灯火';
    cell.ideas.push(...point.ideas);
  }
  return [...cells.values()];
}

export function pointBrightness(count: number) {
  return Math.min(1, .3 + Math.log1p(Math.max(0, count)) / Math.log(35) * .7);
}

export function staticProjection(lat: number, lng: number) {
  const p = lat * Math.PI / 180;
  const center = INITIAL_LAT * Math.PI / 180;
  const d = (lng - INITIAL_LNG) * Math.PI / 180;
  const z = Math.sin(center) * Math.sin(p) + Math.cos(center) * Math.cos(p) * Math.cos(d);
  // Same perspective and horizon as the local preview (camera 6.1, 40° FOV).
  const perspective = 50 * GLOBE_RADIUS / (Math.tan(20 * Math.PI / 180) * (6.1 - GLOBE_RADIUS * z));
  return { x: 50 + perspective * Math.cos(p) * Math.sin(d), y: 50 - perspective * (Math.cos(center) * Math.sin(p) - Math.sin(center) * Math.cos(p) * Math.cos(d)), visible: z > GLOBE_RADIUS / 6.1 * 1.007 };
}
