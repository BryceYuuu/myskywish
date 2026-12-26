import type {Study} from './places';
import type {StudyLibraries} from './studies';
import {refined, studyIndex} from './study-index';

// One chunk for the hotel, its finish and the rest of Princes Street.
const edinburgh = () => import('./edinburgh');

// Literal paths keep each existing architectural family a separate chunk.
const libraries: {[K in keyof StudyLibraries]: () => Promise<StudyLibraries[K]>} = {
  cityArcades: () => import('./city-arcades'),
  cityLanes: () => import('./city-lanes'),
  cityCourts: () => import('./city-courts'),
  cityQuays: () => import('./city-quays'),
  cityArches: () => import('./city-arches'),
  winterSpires: () => import('./winter-spires'),
  civicSquares: () => import('./civic-squares'),
  harbourLights: () => import('./harbour-lights'),
  sevenSkylines: () => import('./seven-skylines'),
  winterMetropolises: () => import('./winter-metropolises'),
  worldCentres: () => import('./world-centres'),
  courtyards: () => import('./courtyards'),
  waterfront: () => import('./waterfront'),
  skyline: () => import('./skyline'),
  metro: () => import('./metro'),
  heritage: () => import('./heritage'),
  balmoral: edinburgh,
  acropolis: () => import('./acropolis'),
  hisayaPark: () => import('./hisaya-park'),
  jacksonSquare: () => import('./jackson-square'),
  victoriaSquare: () => import('./victoria-square'),
};

const builders: Partial<Record<string, () => Promise<Study>>> = studyIndex<() => Promise<Study>>(
  (pack, pick) => () => libraries[pack]().then(pick),
);

export async function loadStudy(cityId: string) {
  const load = builders[cityId];
  // Additional model passes are only authored for the older Chinese precincts.
  // Resolve them and Edinburgh's secondary scene alongside the main landmark.
  const [build, details, scotland] = await Promise.all([
    load ? load() : import('./new-streets').then(m => m.newStreets[cityId]),
    load && /^(cn|mo|tw)-/.test(cityId) ? import('./street-details') : undefined,
    cityId === 'gb-edinburgh' ? edinburgh() : undefined,
  ]);
  return {
    build: refined(build, details?.refinements[cityId]),
    second: scotland?.edinburgh,
    surrounds: scotland?.princesStreet,
    finish: scotland?.balmoralFinish,
  };
}
