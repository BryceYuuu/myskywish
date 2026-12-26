/**
 * A coarse quality tier for decorative effects only (bloom, twinkle, 3D lantern
 * resolution). It never changes content or interaction. Stored on <html> as
 * data-tier so canvas renderers outside React can read it cheaply.
 */
export type DeviceTier = 'high' | 'low';

export function detectDeviceTier(): DeviceTier {
  if (typeof window === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency || 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const smallTouch = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 768;
  return cores <= 4 || memory <= 4 || smallTouch ? 'low' : 'high';
}

export function deviceTier(): DeviceTier {
  if (typeof document === 'undefined') return 'high';
  return document.documentElement.dataset.tier === 'low' ? 'low' : 'high';
}
