import { CITY_SCENES, DREAM_CITY, type CityScene } from './city-scenes';

const images = new Map<string, Promise<HTMLImageElement>>();

/** Prepare just the selected city's decoded image, and share it with its first canvas frame. */
export function prepareCityScene(city?: string | CityScene, variant: 'night' | 'day' = 'night'): Promise<HTMLImageElement> {
  const scene = typeof city === 'string' ? CITY_SCENES[city] ?? DREAM_CITY : city ?? DREAM_CITY;
  const url = variant === 'day' ? scene.dayImage : scene.image;
  const cached = images.get(url);
  if (cached) {
    images.delete(url); images.set(url, cached);
    return cached;
  }
  const pending = decodeSceneImage(url, 'high');
  images.set(url, pending);
  // A short cache preserves fast returns without retaining every decoded city artwork.
  while (images.size > 4) images.delete(images.keys().next().value!);
  void pending.catch(() => { if (images.get(url) === pending) images.delete(url); });
  return pending;
}

/** Give the upcoming destination priority over optional artwork. The deadline includes decoding. */
export function decodeSceneImage(url: string, priority: 'high' | 'low'): Promise<HTMLImageElement> {
  if (typeof Image === 'undefined') return Promise.reject(new Error('City images require a browser.'));
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const cleanup = () => { clearTimeout(timeout); image.onload = null; image.onerror = null; };
    const fail = (message: string) => {
      if (settled) return;
      settled = true; cleanup();
      image.src = '';
      reject(new Error(message));
    };
    const timeout = setTimeout(() => fail('City image preparation timed out.'), 10_000);
    image.fetchPriority = priority;
    image.loading = 'eager';
    image.decoding = 'async';
    image.onload = async () => {
      try { await image.decode(); }
      catch { if (!image.complete || !image.naturalWidth) { fail('City image could not be decoded.'); return; } }
      if (settled) return;
      if (!image.naturalWidth) { fail('City image could not be decoded.'); return; }
      settled = true; cleanup();
      resolve(image);
    };
    image.onerror = () => fail('City image could not be loaded.');
    image.src = url;
  });
}
