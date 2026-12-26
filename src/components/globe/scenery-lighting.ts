import type { CityScene } from '@/lib/city-scenes';
import { prepareCityScene } from '@/lib/city-transition';
import { retryStaticAsset } from '@/lib/static-asset';

export type LightingImages = Partial<Record<'night'|'day', HTMLImageElement>>;
export const clampDaylight = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;

/** Dawn/dusk needs both decoded images; full day and night load only their own artwork. */
export async function prepareSceneLighting(scene: CityScene, daylight: number, signal?: AbortSignal): Promise<LightingImages> {
  const mix = clampDaylight(daylight);
  const variants: Array<'night'|'day'> = mix === 0 ? ['night'] : mix === 1 ? ['day'] : ['night', 'day'];
  return Object.fromEntries(await Promise.all(variants.map(async variant => {
    const image = await retryStaticAsset(() => prepareCityScene(scene, variant), { signal });
    return [variant, image] as const;
  })));
}

export function canRenderLighting(images: LightingImages, daylight: number) {
  const mix = clampDaylight(daylight);
  return (mix === 1 || !!images.night) && (mix === 0 || !!images.day);
}
