import catalog from './city3d-catalog.json';

/** A city with a 3D scene. Built by scripts/extract-city-osm.py → build-city-3d.py and build-city-dem.mjs. */
export type City3D = {
  id: string; name: string; nameEn: string; timeZone: string; tagline: string;
  center: [number, number]; radius: number; demGrid: number; extract: string;
  seaFromDem?: boolean; seaSpeckle?: number; seaLevel?: number; extraExtracts?: string[]; relief?: number; peak?: string; skipLabels?: string[]; towerLabels?: number; bridges: [string, string][]; places: ([string] | [string, string] | [string, number, number])[];
};

/** A country shown as one floating island of its real outline and terrain (cities glow on it). */
export type Country3D = {
  id: string; a3: string; name: string; nameEn: string; timeZone: string; tagline: string;
  bbox: [number, number, number, number]; minIslandKm2: number; peak: [string, number, number];
  /** [Chinese label, Natural Earth name] for the cities that get labels. */
  cities: [string, string][];
};

export const CITY3D_ATTRIBUTION = catalog.attribution;
// JSON imports widen tuples to arrays; the catalog is checked by the build scripts that read it.
export const CITIES_3D = catalog.cities as unknown as City3D[];
export const COUNTRIES_3D = catalog.countries as unknown as Country3D[];
export const findCity3D = (id: string) => CITIES_3D.find(city => city.id === id);
export const findCountry3D = (id: string) => COUNTRIES_3D.find(country => country.id === id.toUpperCase());

/** Hours since local midnight in the city's own time zone (DST included). */
export function localHour(timeZone: string, at = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const value = (type: string) => Number(parts.find(part => part.type === type)?.value ?? 0);
  return (value('hour') + value('minute') / 60) % 24;
}

// Keep the baked ground masks cached when only the camera or model has changed.
export const CITY_SCENE_VERSION = 10;
const repairedShores = new Set(['se-stockholm','cn-zhenjiang','in-mumbai','gh-accra','us-anchorage']);
const districtShores=new Set(['us-boston','cn-haikou','hk-hong-kong','ca-vancouver','us-honolulu',
  'cn-sanya','it-venice','dk-copenhagen','no-oslo','mv-male','us-miami']);
// West Lake paints its layers in the map worker. Keep this small helper
// independent of the 3D district catalogue for directory and globe links.
export const citySurfaceVersion = (id: string) => id==='cn-hangzhou' ? 0
  : districtShores.has(id) ? 12 : repairedShores.has(id) ? 11 : CITY_SCENE_VERSION;
export const citySurfacePath = (id: string) =>
  `surfaces/${id}.bin?v=${citySurfaceVersion(id) || CITY_SCENE_VERSION}`;
export const cityPosterVersion = (_id: string) => 14;
export const cityPosterUrl = (id: string, portrait = false) =>
  `/assets/city3d/posters/${id === 'cn-nanjing' ? 'cn-nanjing-river' : id}${portrait ? '-portrait' : ''}.webp?v=${cityPosterVersion(id)}`;
