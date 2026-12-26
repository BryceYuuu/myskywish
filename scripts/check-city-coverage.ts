import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CITY_SCENES } from '../src/lib/city-scenes';

// Compare city IDs, not scene profiles: neutral fallbacks never count as coverage.
const catalog = JSON.parse(readFileSync(resolve('src/lib/city3d-catalog.json'), 'utf8')) as { cities: { id: string; name: string }[] };
const cities = [...new Map(catalog.cities.map(city => [city.id, city])).values()];
const hasArt = (id: string) => {
  const scene = CITY_SCENES[id];
  return Boolean(scene?.specific && scene.floatingProfile
    && [scene.image, scene.dayImage].every(url => existsSync(resolve('public', url.replace(/^\//, '')))));
};
const available = cities.filter(city => existsSync(resolve('public/assets/city3d', `${city.id}.json`)));
const missingModels = cities.filter(city => !available.includes(city));
const covered = available.filter(city => hasArt(city.id));
const remaining = available.filter(city => !hasArt(city.id));
console.log(JSON.stringify({
  catalogCities: cities.length,
  available3DCities: available.length,
  matched2DCities: covered.length,
  remainingCities: remaining.length,
  coveragePercent: Number((covered.length / (available.length || 1) * 100).toFixed(1)),
  missingModels: missingModels.map(({ id, name }) => ({ id, name })),
  remaining: remaining.map(({ id, name }) => ({ id, name })),
}, null, 2));
