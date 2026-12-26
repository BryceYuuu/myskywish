'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';
import { journeyApi } from './journey-api';
import { createJourneyStore, EMPTY_JOURNEY_SNAPSHOT } from './journey-store';
import type { IslandProfile } from './journey-types';

const store = createJourneyStore(async () => { const session = await api.session(); const journey = await journeyApi.read(); return { session, journey }; });
let listening = false;
const SYNC_KEY = 'planet-journey-revision';
function listen() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('planet:identity', () => { void store.refresh(true); });
  window.addEventListener('planet:community', () => { void store.refresh(); });
  window.addEventListener('focus', () => { void store.refresh(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void store.refresh(); });
  window.addEventListener('storage', event => { if (event.key === SYNC_KEY) void store.refresh(); });
}
async function mutate(action: Parameters<typeof store.mutate>[0]) {
  const result = await store.mutate(action);
  try { localStorage.setItem(SYNC_KEY, `${Date.now()}:${Math.random()}`); } catch { /* Cloud data has already committed; tab notifications are optional. */ }
  return result;
}
const actions = {
  refresh: () => store.refresh(),
  profileSet: (patch: Partial<IslandProfile>) => mutate(() => journeyApi.profileSet(patch)),
  visitCity: (cityId: string) => mutate(() => journeyApi.visitCity(cityId)),
  keepWish: (id: string) => mutate(() => journeyApi.keepWish(id)),
  bookmarkSet: (id: string, active: boolean) => mutate(() => journeyApi.bookmarkSet(id, active)),
  bookmarkImport: (ids: string[]) => mutate(() => journeyApi.bookmarkImport(ids)),
};
export function useJourney() {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => EMPTY_JOURNEY_SNAPSHOT);
  useEffect(() => { listen(); if (!store.getSnapshot().ready) void store.refresh(); }, []);
  return { ...snapshot, ...actions };
}
