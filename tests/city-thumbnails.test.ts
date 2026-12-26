import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { CITIES_3D } from '../src/lib/city3d';
import { seasonalPoster } from '../src/lib/city-season';
import { cityThumbnail, restoreCityPoster, thumbnailWidths } from '../src/lib/city-thumbnails';

test('each city has smaller card and next-stop images for the current versions of both seasons', async () => {
  for (const season of ['classic', 'christmas'] as const) {
    for (const { id } of CITIES_3D) {
      const [source, version] = seasonalPoster(id, season).split('?v=');
      const bytes = statSync(join('public', source)).size;
      for (const size of ['card', 'next'] as const) {
        const thumbnail = cityThumbnail(id, season, size);
        assert.ok(thumbnail.endsWith(`.v${version}.webp`), thumbnail);
        const data = readFileSync(join('public', thumbnail));
        assert.ok(data.length < bytes, thumbnail);
        const metadata = await sharp(data).metadata();
        assert.equal(metadata.width, thumbnailWidths[size], thumbnail);
        assert.equal(metadata.format, 'webp', thumbnail);
      }
    }
  }
  assert.match(cityThumbnail('cn-nanjing', 'classic'), /\/posters\/cn-nanjing-river\./);
  assert.match(cityThumbnail('cn-nanjing', 'christmas'), /\/snow-night\/cn-nanjing\./);
});

test('a missing thumbnail falls back once, without overwriting a different city', () => {
  const id = 'cn-hangzhou';
  for (const size of ['card', 'next'] as const) {
    let src = cityThumbnail(id, 'christmas', size);
    let changes = 0;
    const image = {
      getAttribute: () => src,
      set src(url: string) { changes++; src = url; },
    };
    restoreCityPoster(image, 'cn-nanjing', 'christmas');
    assert.equal(changes, 0);
    restoreCityPoster(image, id, 'christmas');
    restoreCityPoster(image, id, 'christmas');
    assert.equal(src, seasonalPoster(id, 'christmas'));
    assert.equal(changes, 1);
  }
});
