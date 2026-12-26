import type { CityScene } from './city-scenes';
import type { PublicSceneOverride, SceneSettings } from './operations-types';

/** Shared by the operations preview and the live panorama, beneath all UI. */
export const SCENE_THEME_OVERLAYS: Record<SceneSettings['theme'], string> = {
  original: 'transparent', warm: 'rgba(255,188,121,0.09)', cool: 'rgba(151,180,255,0.09)',
};
const safeAsset = (value: unknown): value is string => typeof value === 'string'
  && (/^\/assets\/cities\/[a-z0-9-]+\.webp$/.test(value)
    || /^\/api\/operations\/assets\/[a-zA-Z0-9-]+$/.test(value));

/** Keep a visit's configuration immutable; no repaint/reset while somebody reads. */
export function applySceneOverride(base: CityScene, settings?: PublicSceneOverride): CityScene {
  if (!settings || settings.id !== base.id) return base;
  let image = safeAsset(settings.nightSrc) ? settings.nightSrc : base.image;
  let dayImage = safeAsset(settings.daySrc) ? settings.daySrc : base.dayImage;
  const customArtwork = image !== base.image || dayImage !== base.dayImage;
  // A partial operations override leaves the other time of day at its full
  // panorama, not an isolated city cutout without its floating-world renderer.
  if (customArtwork && base.presentation === 'floating-city') {
    if (image === base.image) image = base.panoramaImage ?? image;
    if (dayImage === base.dayImage) dayImage = base.panoramaDayImage ?? dayImage;
  }
  return { ...base, image, dayImage, customArtwork,
    specific: customArtwork ? false : base.specific,
    // An uploaded skyline has not been measured. Never ripple a building or
    // slide it through an old city's sky mask; only detached mist may move.
    waterline: customArtwork ? 1 : base.waterline,
    theme: Object.hasOwn(SCENE_THEME_OVERLAYS, settings.theme) ? settings.theme : 'original',
    motionIntensity: Number.isFinite(settings.motionIntensity) ? Math.max(0, Math.min(1, settings.motionIntensity)) : 1,
    configurationRevision: settings.revision,
  };
}
