import { isChristmasCity, isChristmasSeason } from './christmas-season';
import { nightPoster } from './city-continents';
import { cityPosterUrl } from './city3d';

export type CitySeason = 'christmas' | 'classic';
const seasonKey = 'planet:city-season';

/** A shared link overrides this tab's choice without overwriting it.
 * The dedicated tour historically opens in winter, except for Qinhuai. */
export function resolveCitySeason(requested: string | null, saved: string | null, standaloneId?: string, now = Date.now()): CitySeason {
  if (requested === 'classic' || requested === 'christmas') return requested;
  if (saved === 'classic' || saved === 'christmas') return saved;
  if (standaloneId) return standaloneId === 'cn-nanjing' ? 'classic' : 'christmas';
  return isChristmasSeason(now) ? 'christmas' : 'classic';
}

export function readCitySeason(standaloneId?: string, requested = new URLSearchParams(location.search).get('season')): CitySeason {
  let saved = null;
  try { saved = sessionStorage.getItem(seasonKey); } catch {}
  return resolveCitySeason(requested, saved, standaloneId);
}

export function rememberCitySeason(season: CitySeason) {
  try { sessionStorage.setItem(seasonKey, season); } catch {}
  try {
    const url = new URL(location.href);
    url.searchParams.set('season', season);
    // A theme change leaves the street close-up and returns to the landmark.
    if (url.searchParams.get('view') === 'street') url.searchParams.delete('view');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  } catch {}
}

export function journeyUrl(season: CitySeason, stop?: string) {
  const query = new URLSearchParams();
  if (stop) query.set('stop', stop);
  query.set('season', season);
  return '/?' + query.toString();
}

export function seasonalPoster(id: string, season: CitySeason, portrait = false) {
  return season === 'christmas' && isChristmasCity(id) ? nightPoster(id, portrait) : cityPosterUrl(id, portrait);
}

// Match the opening camera without changing the city picker panoramas.
export function arrivalPoster(id: string, season: CitySeason, portrait = false) {
  const url = seasonalPoster(id, season, portrait);
  return id === 'cn-nanjing' ? url.replace(/\/cn-nanjing(?:-river)?/, '/cn-nanjing-tea') : url;
}
