// Run after updating the city posters: node --import tsx scripts/build-city-thumbnails.ts
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { CITIES_3D } from '../src/lib/city3d';
import { seasonalPoster } from '../src/lib/city-season';
import { cityThumbnail, thumbnailWidths } from '../src/lib/city-thumbnails';

async function build() {
  const sizes = Object.keys(thumbnailWidths) as (keyof typeof thumbnailWidths)[];
  for (const season of ['classic', 'christmas'] as const) {
    const totals = { source: 0, card: 0, next: 0 };
    const firstPage = { source: 0, card: 0 };
    // Only one source and its two derivatives are in flight at a time.
    for (const [index, { id }] of CITIES_3D.entries()) {
      const poster = seasonalPoster(id, season);
      const source = await readFile(join('public', poster.split('?')[0]));
      totals.source += source.length;
      if (index < 12) firstPage.source += source.length;
      await Promise.all(sizes.map(async size => {
        const path = cityThumbnail(id, season, size);
        if (path === poster) throw new Error(`Unsupported poster path: ${poster}`);
        const output = join('public', path);
        const thumbnail = await sharp(source)
          .resize({ width: thumbnailWidths[size], withoutEnlargement: true })
          .webp({ quality: 74 })
          .toBuffer();
        await mkdir(dirname(output), { recursive: true });
        await writeFile(output, thumbnail);
        totals[size] += thumbnail.length;
        if (index < 12 && size === 'card') firstPage.card += thumbnail.length;
      }));
    }
    console.log(season, { cities: CITIES_3D.length, bytes: totals, firstPage });
  }
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
