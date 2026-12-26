import { CITIES_3D, findCity3D } from './city3d';

export type SceneView = '2d' | '3d';
export type ThreeDTarget = { href: string; kind: 'city'; name: string };

/**
 * The 3D scene for a city: only cities with their own 3D island are returned (no country-level fallbacks).
 */
export function threeDFor(id: string | undefined | null): ThreeDTarget | null {
  if (!id) return null;
  const city = findCity3D(id);
  return city ? { href: `/city-3d/${city.id}`, kind: 'city', name: city.name } : null;
}

/** The 2D city scene is the globe's own visit, opened through its ?city= shortcut. */
export const twoDHref = (cityId: string) => `/?city=${encodeURIComponent(cityId)}`;
export const hasAny3D = CITIES_3D.length > 0;

// The viewer's last choice stays on this device, so the next place opens in the same view.
const KEY = 'inspiration-planet:scene-view:v1';
export function readSceneView(): SceneView {
  try { return localStorage.getItem(KEY) === '3d' ? '3d' : '2d'; } catch { return '2d'; }
}
export function rememberSceneView(view: SceneView) {
  try { localStorage.setItem(KEY, view); } catch { /* the choice still applies to this visit */ }
}
