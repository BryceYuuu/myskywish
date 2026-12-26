/** Group by the city being visited. Transcontinental countries may need an
 * override for a particular city, independent of its publishing region. */
export const continents = [
  { id: 'asia', name: '亚洲', countries: 'AE CN HK ID IN JP KH KR KZ LK MM MN MO MV MY NP PH QA SG TH TW UZ VN' },
  { id: 'europe', name: '欧洲', countries: 'AT BE CH CZ DE DK ES FI FR GB GR HU IE IS IT NL NO PL PT RU SE TR' },
  { id: 'north-america', name: '北美洲', countries: 'CA CU MX US' },
  { id: 'south-america', name: '南美洲', countries: 'AR BR CL CO PE' },
  { id: 'africa', name: '非洲', countries: 'EG GH KE MA NG ZA' },
  { id: 'oceania', name: '大洋洲', countries: 'AU NZ' },
] as const;

export type Continent = typeof continents[number]['id'];
const byCountry = new Map<string, Continent>();
for (const group of continents) {
  for (const country of group.countries.split(' ')) byCountry.set(country, group.id);
}

// The Hawaiian archipelago belongs to Polynesia. Our Istanbul camera is in
// the historic peninsula, and the two Russian sites are west of the Urals.
export function cityContinent(id: string): Continent {
  if (id === 'us-honolulu') return 'oceania';
  const group = byCountry.get(id.split('-')[0].toUpperCase());
  if (!group) throw new Error('Missing continent for 3D city ' + id);
  return group;
}

// Winter pictures can change independently of the classic camera and ground masks.
export const WINTER_POSTER_VERSION = 17;
export const nightPoster = (id: string, portrait = false) =>
  `/assets/city3d/snow-night/${id}${portrait ? '-portrait' : ''}.webp?v=${WINTER_POSTER_VERSION}`;
