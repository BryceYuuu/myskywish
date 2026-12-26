import type { MapPlace } from './map-geography';

export type EnvironmentPlace = Pick<MapPlace, 'id' | 'country' | 'lat' | 'lng'>;
export type EnvironmentKind = 'temperate' | 'coast' | 'arid' | 'alpine' | 'tropical' | 'polar';
export type DayNightMode = 'auto' | 'day' | 'night';

export interface PlaceEnvironment {
  /** Collision-free identity; names and the active language never affect it. */
  key: string;
  /** Stable unsigned 32-bit rendering seed. Use key, not this hash, as identity. */
  seed: number;
  /** Coordinate-inspired art direction, not surveyed terrain or a real skyline. */
  kind: EnvironmentKind;
  latitude: number;
  longitude: number;
}

export interface SolarEnvironment {
  /** Geometric solar elevation in degrees, without atmospheric refraction. */
  elevation: number;
  /** Visual daylight blend: 0 = night, 1 = day. */
  daylight: number;
  night: number;
  mode: DayNightMode;
  /** The geometric sun stays above/below the horizon throughout this rotation. */
  polar: 'day' | 'night' | null;
}

const radians = Math.PI / 180;
const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

function coordinates(place: Pick<EnvironmentPlace, 'lat' | 'lng'>) {
  if (!Number.isFinite(place.lat) || Math.abs(place.lat) > 90 || !Number.isFinite(place.lng)) {
    throw new RangeError('Place coordinates must contain a latitude in [-90, 90] and a finite longitude.');
  }
  // MapLibre may supply a repeated-world longitude. ±180 denote the same meridian.
  return { latitude: place.lat === 0 ? 0 : place.lat, longitude: mod(place.lng + 180, 360) - 180 };
}

function hashSeed(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index++) hash = Math.imul(hash ^ key.charCodeAt(index), 16777619);
  // Avalanche nearby IDs so neighbouring places still have distinct compositions.
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

// Broad visual palettes only. This intentionally does not invent landmarks or
// claim that every point inside a box has that climate/elevation/coastline.
const maritimeIslands = new Set([
  'AG', 'AI', 'AS', 'AW', 'BB', 'BL', 'BM', 'BQ', 'BS', 'BV', 'CC', 'CK', 'CW', 'CX',
  'DM', 'FJ', 'FM', 'FO', 'GD', 'GG', 'GP', 'GU', 'HM', 'IM', 'IO', 'JE', 'KI', 'KM',
  'KN', 'KY', 'LC', 'MF', 'MH', 'MP', 'MQ', 'MS', 'MT', 'MU', 'MV', 'NC', 'NF', 'NR',
  'NU', 'PF', 'PM', 'PN', 'PW', 'RE', 'SB', 'SC', 'SG', 'SH', 'ST', 'SX', 'TC',
  'TF', 'TK', 'TO', 'TV', 'UM', 'VC', 'VG', 'VI', 'VU', 'WF', 'WS', 'YT',
]);

function environmentKind(latitude: number, longitude: number, country: string): EnvironmentKind {
  const within = (south: number, north: number, west: number, east: number) => latitude >= south && latitude <= north && longitude >= west && longitude <= east;
  if (Math.abs(latitude) >= 66.5) return 'polar';
  if (maritimeIslands.has(country)) return 'coast';
  if (within(27, 37, 73, 103) || within(44, 48.5, 5, 16) || within(35, 55, -119, -105)
    || within(-48, -15, -73, -67) || within(-8, 12, -79, -72)) return 'alpine';
  if (within(16, 32, -17, 35) || within(15, 32, 35, 60) || within(35, 46, 58, 105)
    || within(-32, -19, 115, 140) || within(-30, -15, 10, 25)
    || within(24, 37, -117, -103) || within(-28, -15, -71, -68)) return 'arid';
  if (Math.abs(latitude) <= 23.5) return 'tropical';
  return 'temperate';
}

/** Works for catalogued countries/regions/cities and dynamically selected OSM places. */
export function placeEnvironment(place: EnvironmentPlace): PlaceEnvironment {
  if (typeof place.id !== 'string' || !place.id.trim() || typeof place.country !== 'string') {
    throw new TypeError('A place needs a stable ID and country code.');
  }
  const { latitude, longitude } = coordinates(place);
  const country = place.country.trim().toUpperCase();
  // IDs define identity even if a catalog later refines its representative point.
  // JSON tuple encoding prevents ambiguous delimiters in OSM or caller-owned IDs.
  const key = JSON.stringify([country, place.id]);
  return { key, seed: hashSeed(key), kind: environmentKind(latitude, longitude, country), latitude, longitude };
}

/** Smooth artistic twilight; -6° is civil dusk, +6° avoids a harsh sunrise switch. */
export function daylightFromElevation(elevation: number): number {
  if (!Number.isFinite(elevation)) throw new RangeError('Solar elevation must be finite.');
  const progress = clamp((elevation + 6) / 12, 0, 1);
  return progress * progress * (3 - 2 * progress);
}

/**
 * NOAA/Meeus solar declination + equation of time, evaluated at the UTC instant.
 * https://gml.noaa.gov/grad/solcalc/main.js
 * https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 * https://gml.noaa.gov/grad/solcalc/calcdetails.html
 *
 * This drives an artistic sky, not weather, sunrise alerts or precision astronomy.
 * It uses neither the browser timezone nor a country's civil timezone. The Julian
 * day comes from epoch milliseconds, so leap days and UTC date-line crossings do
 * not reset the solar phase. Geometric elevation omits refraction and terrain.
 */
export function solarEnvironment(
  place: Pick<EnvironmentPlace, 'lat' | 'lng'>,
  date = new Date(),
  mode: DayNightMode = 'auto',
): SolarEnvironment {
  const { latitude, longitude } = coordinates(place);
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) throw new RangeError('Solar calculation requires a valid Date.');
  if (mode !== 'auto' && mode !== 'day' && mode !== 'night') throw new RangeError('Unknown day/night mode.');

  const century = (timestamp / 86_400_000 + 2440587.5 - 2451545) / 36525;
  const meanLongitude = mod(280.46646 + century * (36000.76983 + century * 0.0003032), 360) * radians;
  const meanAnomaly = (357.52911 + century * (35999.05029 - century * 0.0001537)) * radians;
  const eccentricity = 0.016708634 - century * (0.000042037 + century * 0.0000001267);
  const center = Math.sin(meanAnomaly) * (1.914602 - century * (0.004817 + century * 0.000014))
    + Math.sin(2 * meanAnomaly) * (0.019993 - century * 0.000101)
    + Math.sin(3 * meanAnomaly) * 0.000289;
  const omega = (125.04 - 1934.136 * century) * radians;
  const apparentLongitude = meanLongitude + (center - 0.00569 - 0.00478 * Math.sin(omega)) * radians;
  const obliquitySeconds = 21.448 - century * (46.815 + century * (0.00059 - century * 0.001813));
  const obliquity = (23 + (26 + obliquitySeconds / 60) / 60 + 0.00256 * Math.cos(omega)) * radians;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLongitude));
  const tangent = Math.tan(obliquity / 2) ** 2;
  const equationOfTime = 4 / radians * (
    tangent * Math.sin(2 * meanLongitude) - 2 * eccentricity * Math.sin(meanAnomaly)
    + 4 * eccentricity * tangent * Math.sin(meanAnomaly) * Math.cos(2 * meanLongitude)
    - 0.5 * tangent ** 2 * Math.sin(4 * meanLongitude)
    - 1.25 * eccentricity ** 2 * Math.sin(2 * meanAnomaly)
  );
  const utcMinutes = mod(timestamp, 86_400_000) / 60_000;
  const solarMinutes = mod(utcMinutes + 4 * longitude + equationOfTime, 1440);
  const hourAngle = (solarMinutes / 4 - 180) * radians;
  const latitudeRadians = latitude * radians;
  const baseline = Math.sin(latitudeRadians) * Math.sin(declination);
  const amplitude = Math.cos(latitudeRadians) * Math.cos(declination);
  const elevation = Math.asin(clamp(baseline + amplitude * Math.cos(hourAngle), -1, 1)) / radians;
  // Avoid division by cos(latitude) or acos of an impossible sunrise hour angle
  // at the poles. The daily extrema give a finite result at exactly ±90° too.
  const polar = baseline - amplitude > 0 ? 'day' : baseline + amplitude < 0 ? 'night' : null;
  const daylight = mode === 'day' ? 1 : mode === 'night' ? 0 : daylightFromElevation(elevation);
  return { elevation, daylight, night: 1 - daylight, mode, polar };
}
