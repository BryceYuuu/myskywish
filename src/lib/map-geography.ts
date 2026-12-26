import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { Idea, Place } from './types';
import { LOCATIONS } from './locations';
import { CHINA_CITY_ZH_NAMES } from './china-city-names';
import type { Locale } from './i18n-types';
import { fetchStaticAsset } from './static-asset';

export type MapBounds = [number, number, number, number];
export interface MapPlace {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  level: 'country' | 'region' | 'city';
  lat: number;
  lng: number;
  bounds?: MapBounds;
  names?: Partial<Record<Locale, string>>;
  locationId?: string;
  regionId?: string;
  population?: number;
  rank?: number;
  source?: 'natural-earth' | 'openstreetmap';
}
export type MapFeature = Feature<Polygon | MultiPolygon, MapPlace>;
export type MapCollection = FeatureCollection<Polygon | MultiPolygon, MapPlace>;
export interface CountryMapData { regions: MapCollection; cities: MapPlace[] }
const resourceCache = new Map<string, Promise<unknown>>();
async function resource<T>(path: string): Promise<T> {
  if (!resourceCache.has(path)) resourceCache.set(path, fetchStaticAsset(path, response => response.json())
    .catch(error => { resourceCache.delete(path); throw error; }));
  return resourceCache.get(path)! as Promise<T>;
}
export const EMPTY_MAP_COLLECTION: MapCollection = { type: 'FeatureCollection', features: [] };

function normalizePlace(raw: MapPlace, level: MapPlace['level']): MapPlace {
  return { ...raw, level, name: raw.name || raw.nameEn, nameEn: raw.nameEn || raw.name, source: raw.source ?? 'natural-earth' };
}
export async function loadMapCountries(): Promise<MapCollection> {
  const collection = await resource<MapCollection>('/assets/map/countries.geojson');
  return { ...collection, features: collection.features.map(feature => ({ ...feature, properties: normalizePlace(feature.properties, 'country') })) };
}
export async function loadCountryIndex(): Promise<MapPlace[]> {
  return (await resource<MapPlace[]>('/assets/map/country-index.json')).map(place => normalizePlace(place, 'country'));
}

/** Ring coordinates are unwrapped together so islands at the dateline stay islands. */
function inRing(lat: number, lng: number, ring: number[][]) {
  if (ring.length < 4) return false;
  const points: number[][] = [[ring[0][0], ring[0][1]]];
  for (let i = 1; i < ring.length; i++) {
    let x = ring[i][0]; const prior = points[i - 1][0];
    while (x - prior > 180) x -= 360;
    while (x - prior < -180) x += 360;
    points.push([x, ring[i][1]]);
  }
  const middle = points.reduce((sum, point) => sum + point[0], 0) / points.length;
  const x = lng + Math.round((middle - lng) / 360) * 360;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if ((a[1] > lat) !== (b[1] > lat) && x < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
export function containsLocation(feature: MapFeature, lat: number, lng: number): boolean {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return polygons.some(rings => inRing(lat, lng, rings[0]) && !rings.slice(1).some(hole => inRing(lat, lng, hole)));
}
export async function findCountryAt(lat: number, lng: number): Promise<MapPlace | undefined> {
  return (await loadMapCountries()).features.find(feature => containsLocation(feature, lat, lng))?.properties;
}
const cityCatalog = LOCATIONS.filter(place => place.level === 'city');
export function catalogPlace(city: Pick<MapPlace, 'country' | 'lat' | 'lng' | 'name' | 'nameEn'>): Place | undefined {
  // Both catalogues use the same Natural Earth representative point. Avoid assigning
  // nearby towns to a large city merely because they are close to it.
  return cityCatalog.find(place => place.country === city.country && Math.abs(place.lat - city.lat) < .025 && Math.abs(place.lng - city.lng) < .025);
}
/** Match a unique named city within 20 km in the already selected country. */
export function matchMapCity(cities: MapPlace[], properties: Record<string, unknown>, lat: number, lng: number, country: string | undefined): MapPlace | undefined {
  if (!country) return undefined;
  const normalize = (value: string) => value.normalize('NFKC').trim().toLowerCase().replace(/[\s\p{P}]/gu, '');
  const aliases = new Set(Object.entries(properties)
    .filter(([key, value]) => (key === 'name' || key === 'name_int' || key.startsWith('name:') || key.startsWith('name_')) && typeof value === 'string' && value.trim())
    .map(([, value]) => normalize(value as string)));
  const matches = cities.filter(place => {
    if (place.country !== country || ![place.name, place.nameEn, ...Object.values(place.names ?? {})].some(value => value && aliases.has(normalize(value)))) return false;
    const radians = Math.PI / 180;
    const halfLatitude = (place.lat - lat) * radians / 2;
    const halfLongitude = (place.lng - lng) * radians / 2;
    const haversine = Math.sin(halfLatitude) ** 2 + Math.cos(lat * radians) * Math.cos(place.lat * radians) * Math.sin(halfLongitude) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, haversine))) <= 20;
  });
  // Nearby names can still be ambiguous (for example a city and its district).
  return matches.length === 1 ? matches[0] : undefined;
}
export async function loadCountryMap(country: string): Promise<CountryMapData> {
  if (!/^[A-Z]{2}$/.test(country)) return { regions: EMPTY_MAP_COLLECTION, cities: [] };
  const [rawRegions, rawCities] = await Promise.all([
    resource<MapCollection>(`/assets/map/admin1/${country}.geojson`),
    resource<MapPlace[]>(`/assets/map/cities/${country}.json`),
  ]);
  const regions = { ...rawRegions, features: rawRegions.features.map(feature => ({ ...feature, properties: normalizePlace(feature.properties, 'region') })) };
  const cities: MapPlace[] = rawCities.map(raw => {
    const place = normalizePlace(raw, 'city'); const known = catalogPlace(place);
    const zhName = known?.name ?? CHINA_CITY_ZH_NAMES[place.id];
    const names = zhName ? { ...place.names, 'zh-CN': place.names?.['zh-CN'] || zhName } : place.names;
    return { ...place, name: zhName ?? place.name, names, locationId: known?.id, regionId: place.regionId ?? regions.features.find(feature => containsLocation(feature, place.lat, place.lng))?.properties.id };
  });
  // Keep our explicitly supported city destinations available even if omitted from
  // the scale-limited Natural Earth populated-places layer.
  for (const known of cityCatalog.filter(place => place.country === country)) {
    if (!cities.some(city => city.locationId === known.id)) cities.push({ ...known, nameEn: known.name, level: 'city', locationId: known.id, source: 'natural-earth', regionId: regions.features.find(feature => containsLocation(feature, known.lat, known.lng))?.properties.id });
  }
  return { regions, cities: cities.sort((a, b) => (b.population ?? 0) - (a.population ?? 0) || (a.rank ?? 100) - (b.rank ?? 100) || a.nameEn.localeCompare(b.nameEn)) };
}
export function mapPlaceName(place: MapPlace, locale: Locale, translate: (key: string) => string): string {
  if (place.level === 'country') {
    try { return new Intl.DisplayNames([locale], { type: 'region', style: 'short' }).of(place.country) ?? place.name; } catch { return place.name; }
  }
  if (place.locationId) return translate(place.name);
  const zhFallback = CHINA_CITY_ZH_NAMES[place.id];
  return place.names?.[locale]
    || (locale === 'zh-TW' ? place.names?.['zh-CN'] || zhFallback : undefined)
    || (locale === 'zh-CN' ? zhFallback || place.name : place.nameEn)
    || place.name;
}
export function wishesInCity(city: MapPlace, ideas: Idea[]): Idea[] {
  if (!city.locationId) return [];
  const found = new Map<string, Idea>();
  for (const idea of ideas) if (idea.location?.level === 'city' && idea.location.id === city.locationId) found.set(idea.id, idea);
  return [...found.values()];
}
export const mercatorY = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, latitude)) * Math.PI / 360)) * 180 / Math.PI;
export const inverseMercatorY = (y: number) => (2 * Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI;
