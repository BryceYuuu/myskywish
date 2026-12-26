import type { AmbientSoundId } from './ambient-sounds';
import type { Idea } from './types';

export type IslandOrnament = 'none' | 'stars' | 'moon' | 'snow';
export interface IslandProfile { sceneId: string; soundId: AmbientSoundId | 'silent'; ornament: IslandOrnament; }
export interface CityVisit { cityId: string; visitedAt: string; }
export type JourneyKeepsake =
  | { kind: 'city'; id: string; cityId: string; createdAt: string }
  | { kind: 'wish'; id: string; ideaId: string; body: string; cityId: string | null; createdAt: string };
export interface Journey {
  /** A stable opaque identity, never an email or an authentication credential. */
  identityKey: string | null;
  revision: number;
  bookmarkIds: string[];
  profile: IslandProfile;
  visits: CityVisit[];
  keepsakes: JourneyKeepsake[];
}
export interface EncounterResult { idea: Idea | null; languageMatched: boolean; }
export const DEFAULT_ISLAND_PROFILE: IslandProfile = { sceneId: 'beijing', soundId: 'silent', ornament: 'stars' };
