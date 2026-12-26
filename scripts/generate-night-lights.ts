/**
 * Builds an artistic night-lights texture for the globe from Natural Earth
 * populated places already in public/assets/map/cities. It is not satellite
 * imagery: every glow sits on a real city, sized by its population, and the
 * land mask keeps lights off the open ocean.
 *
 *   npx tsx scripts/generate-night-lights.ts
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const W = 2048, H = 1024;
const root = process.cwd();
const out = join(root, 'public/assets/earth-night-lights-2k.webp');

type City = { lat: number; lng: number; population?: number };
let seed = 20261020;
const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

async function main() {
  const files = (await readdir(join(root, 'public/assets/map/cities'))).filter(name => name.endsWith('.json'));
  const cities: City[] = [];
  for (const file of files) {
    const data = JSON.parse(await readFile(join(root, 'public/assets/map/cities', file), 'utf8'));
    for (const city of Array.isArray(data) ? data : []) if (Number.isFinite(city.lat) && Number.isFinite(city.lng)) cities.push(city);
  }

  // Slightly widened land mask so coastal cities keep their light.
  const mask = await sharp(join(root, 'public/assets/earth-land-mask.png')).resize(W, H).blur(2.5).greyscale().raw().toBuffer();
  const light = new Float32Array(W * H);
  const splat = (cx: number, cy: number, radius: number, amount: number, stretch: number) => {
    const rx = radius * stretch, ry = radius, reach = 3;
    for (let y = Math.max(0, Math.floor(cy - ry * reach)); y <= Math.min(H - 1, Math.ceil(cy + ry * reach)); y++) {
      for (let dx = -Math.ceil(rx * reach); dx <= Math.ceil(rx * reach); dx++) {
        const x = ((Math.round(cx) + dx) % W + W) % W;
        const d2 = (dx / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d2 < reach * reach) light[y * W + x] += amount * Math.exp(-d2 * 1.4);
      }
    }
  };

  for (const city of cities) {
    const population = city.population && city.population > 0 ? city.population : 40000;
    const size = Math.max(.15, Math.min(1, (Math.log10(population) - 4) / 3));
    // Sparse on purpose: most small towns stay dark so the continents still read at night.
    if (size < .32 && random() > .28) continue;
    const x = (city.lng + 180) / 360 * W, y = (90 - city.lat) / 180 * H;
    const stretch = 1 / Math.max(.25, Math.cos(city.lat * Math.PI / 180));
    const polar = Math.abs(city.lat) > 64 ? .3 : 1;
    splat(x, y, .7 + 1.9 * size, (.05 + .95 * size ** 2) * polar, stretch);
    // Only real metros spread into suburbs.
    const specks = size < .55 ? 0 : Math.round(9 * size * size);
    for (let i = 0; i < specks; i++) {
      const angle = random() * Math.PI * 2, distance = (1.5 + random() * 4.5) * (.6 + size);
      splat(x + Math.cos(angle) * distance * stretch, y + Math.sin(angle) * distance, .5 + random() * .4, (.04 + random() * .14 * size) * polar, stretch);
    }
  }

  const pixels = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) {
    const land = mask[i] / 255;
    const value = (1 - Math.exp(-light[i] * 1.3)) * Math.min(1, land * 1.6);
    pixels[i] = Math.round(255 * Math.pow(value, .85));
  }
  await sharp(pixels, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 88, effort: 5 }).toFile(out);
  await writeFile(join(root, 'public/assets/earth-night-lights-sources.json'), JSON.stringify({
    generator: 'scripts/generate-night-lights.ts',
    note: 'Artistic night lights derived from Natural Earth populated places (public domain) in public/assets/map/cities, masked by earth-land-mask.png. Not satellite imagery.',
    cities: cities.length, width: W, height: H,
  }, null, 2) + '\n');
  console.log(`night lights: ${cities.length} places → ${out}`);
}
void main();
