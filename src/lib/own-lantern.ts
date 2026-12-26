import type { Place } from './types';
import { normalizeLanternColor, type LanternColor } from './lantern-colors';

/**
 * The author's own just-released lantern, kept only in this tab. It lets the
 * globe fly to where the lantern went and mark it for its author while it
 * waits for review; nothing here is shared with anyone else.
 */
export type OwnLantern = { id: string; location: Place | null; color: LanternColor; at: number; flown: boolean };
export const OWN_LANTERN_EVENT = 'planet:own-lantern';
const KEY = 'planet:own-lantern:v1';
const LIFETIME = 30 * 60 * 1000;

export function rememberOwnLantern(id: string, location: Place | null, color?: LanternColor) {
  const value: OwnLantern = { id, location, color: normalizeLanternColor(color), at: Date.now(), flown: false };
  try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch { /* Private mode: the flight is simply skipped. */ }
  window.dispatchEvent(new Event(OWN_LANTERN_EVENT));
}

export function readOwnLantern(): OwnLantern | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as OwnLantern | null;
    if (!value || typeof value.id !== 'string' || Date.now() - value.at > LIFETIME) return null;
    return { ...value, color: normalizeLanternColor(value.color) };
  } catch { return null; }
}

export function markOwnLanternFlown() {
  const value = readOwnLantern(); if (!value) return;
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...value, flown: true })); } catch { /* Harmless: it may fly once more. */ }
}

export function forgetOwnLantern() {
  try { sessionStorage.removeItem(KEY); } catch { /* Nothing stored. */ }
}
