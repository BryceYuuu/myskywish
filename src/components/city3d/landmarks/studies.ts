// Synchronous entry point for the offline model audit and geometry tests.
// Browser scenes use study-loader.ts to avoid pulling in this whole graph.
import type {Study} from './places';
import {refined, studyIndex} from './study-index';
import {refinements} from './street-details';
import {newStreets} from './new-streets';
import * as cityArcades from './city-arcades';
import * as cityLanes from './city-lanes';
import * as cityCourts from './city-courts';
import * as cityQuays from './city-quays';
import * as cityArches from './city-arches';
import * as winterSpires from './winter-spires';
import * as civicSquares from './civic-squares';
import * as harbourLights from './harbour-lights';
import * as sevenSkylines from './seven-skylines';
import * as winterMetropolises from './winter-metropolises';
import * as worldCentres from './world-centres';
import * as courtyards from './courtyards';
import * as waterfront from './waterfront';
import * as skyline from './skyline';
import * as metro from './metro';
import * as heritage from './heritage';
import * as balmoral from './balmoral';
import * as acropolis from './acropolis';
import * as hisayaPark from './hisaya-park';
import * as jacksonSquare from './jackson-square';
import * as victoriaSquare from './victoria-square';

const libraries = {
  cityArcades, cityLanes, cityCourts, cityQuays, cityArches,
  winterSpires, civicSquares, harbourLights, sevenSkylines, winterMetropolises,
  worldCentres, courtyards, waterfront, skyline, metro,
  heritage, balmoral, acropolis, hisayaPark, jacksonSquare,
  victoriaSquare,
};
export type StudyLibraries = typeof libraries;
export const secondaryStudies:Partial<Record<string,Study>> = {'gb-edinburgh': winterSpires.edinburgh};
export const studies:Record<string,Study> = {
  ...newStreets,
  ...studyIndex<Study>((pack, pick) => pick(libraries[pack])),
};
// The two animated canal scenes call their detail passes from their own builders.
for (const [id, detail] of Object.entries(refinements)) {
  if (studies[id]) studies[id] = refined(studies[id], detail);
}
