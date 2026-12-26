'use client';
import { request } from './api';
import type { EncounterResult, IslandProfile, Journey } from './journey-types';
export const journeyApi = {
  read: (signal?: AbortSignal) => request<Journey>('journey', {}, 'GET', false, signal),
  bookmarkSet: (id: string, active: boolean) => request<Journey>('bookmarkSet', { id, active }),
  bookmarkImport: (ids: string[]) => request<Journey>('bookmarkImport', { ids }),
  profileSet: (patch: Partial<IslandProfile>) => request<Journey>('profileSet', { patch }),
  visitCity: (cityId: string) => request<Journey>('visitCity', { cityId }),
  keepWish: (id: string) => request<Journey>('keepWish', { id }),
  encounter: (locale: string, excludeIds: string[] = []) => request<EncounterResult>('encounter', { locale, excludeIds }),
};
