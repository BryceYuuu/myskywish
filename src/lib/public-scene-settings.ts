'use client';
import type { CityScene } from './city-scenes';
import type { PublicSceneSettings } from './operations-types';
import { applySceneOverride } from './scene-presentation';

/** A fresh, bounded request on entry honors published time windows and never
 * remounts the background of an already-open visit. A failed admin service
 * leaves the built-in scenery available without turning a draft public. */
export async function configuredCityScene(base: CityScene): Promise<CityScene> {
  try {
    const response = await fetch('/api/operations?action=publicScenes', {
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(1800),
    });
    if (!response.ok) return base;
    const settings = await response.json() as PublicSceneSettings;
    if (!Array.isArray(settings.scenes)) return base;
    return applySceneOverride(base, settings.scenes.find(scene => scene.id === base.id));
  } catch { return base; }
}
