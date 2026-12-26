import { seasonalPoster, type CitySeason } from './city-season';

export const thumbnailWidths = { card: 240, next: 144 } as const;
type Size = keyof typeof thumbnailWidths;

// Keep the season, Nanjing's river view and the source revision in the filename.
// A new poster revision must never select an older thumbnail during a rollout.
export function cityThumbnail(id: string, season: CitySeason, size: Size = 'card') {
  const source = seasonalPoster(id, season);
  return source.replace(
    /^\/assets\/city3d\/(posters|snow-night)\/([a-z0-9-]+)\.webp\?v=(\d+)$/,
    `/assets/city3d/thumbnails/${size}/$1/$2.v$3.webp`,
  );
}

// Fall back once if an updated source is available before its derivatives.
export function restoreCityPoster(image: Pick<HTMLImageElement, 'getAttribute' | 'src'>, id: string, season: CitySeason) {
  const src = image.getAttribute('src');
  if (src === cityThumbnail(id, season) || src === cityThumbnail(id, season, 'next')) {
    const source = seasonalPoster(id, season);
    if (src !== source) image.src = source;
  }
}
