import { CITIES_3D, findCity3D, type City3D } from './city3d';
import { DEFAULT_FILTERS } from './types';

const radians = Math.PI / 180;
const journalKey = 'planet:visited-cities:v1';
const supported = new Set(CITIES_3D.map(city => city.id));

/** Rank by great-circle distance, including across the international date line.
 * Never send, round-trip through a URL, or store a device's coordinates. */
function distanceKey(lat: number, lng: number, [y, x]: City3D['center']) {
  return Math.sin((y - lat) * radians / 2) ** 2 +
    Math.cos(lat * radians) * Math.cos(y * radians) * Math.sin((x - lng) * radians / 2) ** 2;
}

export function closestCity(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
  let pick: City3D | undefined, best = Infinity;
  for (const city of CITIES_3D) {
    const key = distanceKey(lat, lng, city.center);
    if (key < best) { best = key; pick = city; }
  }
  return pick;
}

// Browsers may pause the geolocation timeout while waiting for permission.
// Give the preview a wall-clock limit and commit exactly one destination.
export function requestArrival(
  browser: {geolocation?: Pick<Geolocation, 'getCurrentPosition'>}, refresh: boolean, done: (city?: City3D) => void,
) {
  const timeout = 4500;
  let active = true;
  const deadline = setTimeout(() => finish(), timeout);
  function cancel() {
    active = false;
    clearTimeout(deadline);
  }
  function finish(city?: City3D) {
    if (!active) return;
    cancel();
    done(city);
  }
  try {
    if (!browser.geolocation) finish();
    else browser.geolocation.getCurrentPosition(
      ({coords}) => finish(closestCity(coords.latitude, coords.longitude)),
      () => finish(),
      {enableHighAccuracy: false, maximumAge: refresh ? 0 : 180_000, timeout},
    );
  } catch { finish(); }
  return cancel;
}

export type CityConnection = { effectiveType?: string; type?: string; downlink?: number; saveData?: boolean };

// A small preview may be useful on a fast mobile connection. Only a known
// fast Wi-Fi or wired link should fetch an unselected city's map and elevation.
export function nextStopHint(link?: CityConnection) {
  const speed = link?.downlink ?? 0;
  if (!link || link.saveData || (link.effectiveType && link.effectiveType !== '4g') || speed < 5) return 'none';
  return (link.type === 'wifi' || link.type === 'ethernet') && speed >= 8 ? 'map' : 'poster';
}

export function journal(ids: unknown): string[] {
  return Array.isArray(ids) ? [...new Set(ids.filter((id): id is string => typeof id === 'string' && supported.has(id)))] : [];
}

export function readJourney() {
  try { return journal(JSON.parse(localStorage.getItem(journalKey) || '[]')); }
  catch { return []; }
}
export function recordVisit(id: string, previous: string[]) {
  const visited = journal([id, ...previous, ...readJourney()]);
  try { localStorage.setItem(journalKey, JSON.stringify(visited)); } catch { /* Private browsing */ }
  return visited;
}

// First discover neighbouring cities. Every fourth visit, cross to another region.
// An already-completed atlas offers its least recently visited stop.
export function nextCity(city: City3D, history: string[], passing: readonly string[] = []) {
  const seen = new Set([...history, city.id]);
  const recent = new Set(passing);
  const available = CITIES_3D.filter(item => !seen.has(item.id) && !recent.has(item.id));
  if (!available.length) {
    // This also covers the last few cities when they're all still loading.
    // A skipped city returns to the pool once it leaves the recent list.
    const oldest = [...history].reverse().find(id => id !== city.id && !recent.has(id))
      ?? [...passing].reverse().find(id => id !== city.id);
    return findCity3D(oldest!)!;
  }
  const abroad = seen.size % 4 === 0 && available.some(c => c.id.slice(0, 2) !== city.id.slice(0, 2));
  const [lat, lng] = city.center;
  let best = Infinity, next = available[0];
  for (const other of available) {
    if (abroad && other.id.slice(0, 2) === city.id.slice(0, 2)) continue;
    const key = distanceKey(lat, lng, other.center);
    if (key < best) { next = other; best = key; }
  }
  return next;
}

// Preserve existing map, 2D postcard and shared wish URLs.
export function opensGlobe(params: Pick<URLSearchParams, 'get' | 'has'>) {
  return params.get('view') === 'globe' ||
    ['city', 'idea', 'webgl', 'map', ...Object.keys(DEFAULT_FILTERS)].some(key => params.has(key));
}
