<div align="center">

# MySkyWish

**What would you write on a sky lantern tonight?**

Choose one of 234 cities, write a wish and send it into the night sky on a lantern.  
Or open a lantern drifting by and leave a few words for the stranger who lit it.

**[Play MySkyWish ↗](https://myskywish.com/)**　 ·　[234 Cities Atlas](https://myskywish.com/city-3d)　 ·　[60-Second Film](https://bryceyuuu.github.io/myskywish/)　 ·　[简体中文](README.md)

[![Watch the 60-second MySkyWish short film](docs/media/poster.jpg)](https://bryceyuuu.github.io/myskywish/)

</div>

## One sky, 234 cities

[![Releasing a glowing sky lantern in MySkyWish](docs/media/lantern.webp)](https://myskywish.com/)

[**Nanjing** · Follow a painted boat beneath the stone arches of the Qinhuai River.](https://myskywish.com/city-3d/cn-nanjing)

[![Nanjing at dusk](docs/media/cn-nanjing.jpg)](https://myskywish.com/city-3d/cn-nanjing)

[**Edinburgh** · Look down Princes Street from the clock tower as the first windows light up.](https://myskywish.com/city-3d/gb-edinburgh)

[![Princes Street in Edinburgh](docs/media/gb-edinburgh.jpg)](https://myskywish.com/city-3d/gb-edinburgh)

[**Shanghai** · Watch the skyline break into reflections on the Huangpu.](https://myskywish.com/city-3d/cn-shanghai)

[![Shanghai at sunset](docs/media/cn-shanghai.jpg)](https://myskywish.com/city-3d/cn-shanghai)

<sub>In-game captures · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Mapzen Terrain](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) · [Credits](THIRD_PARTY.md)</sub>

## Scale & reproducible asset metrics

All figures below come directly from this repository's tracked assets and runtime cache budgets and can be reproduced locally:

| Metric | Measured value | Source / Repro |
| :--- | :--- | :--- |
| 3D city coverage | **234 cities** (88 Greater China + 146 international) | [city3d-catalog.json](src/lib/city3d-catalog.json) |
| Raw city JSON source | 236 files, 520.66 MiB total, **2,459.7 KiB** median / city | `public/assets/city3d/*.json` |
| `C3D1` lossless map pack | Columnar quantized binary + gzip with lossless round-trip check | Run `npx tsx scripts/pack-city-maps.ts --compare` for per-city savings |
| `DEM1` lossless terrain | 236 files, 26.81 MiB total, **102.7 KiB** median / city (10.5–512.0 KiB) | [city-terrain-codec.ts](src/lib/city-terrain-codec.ts) |
| Surface & lane binaries | 233 surface packs (**367.6 KiB** median), 226 lane packs (**3.8 KiB** median) | `public/assets/city3d/surfaces/`, `lanes/` |
| City arrival posters (WebP) | 472 posters (**67.2 KiB** median); 470 snow-night posters (**46.1 KiB** median) | `public/assets/city3d/posters/`, `snow-night/` |
| Client versioned cache | **24 MiB** total budget, **4 MiB** max / file, up to 6 cities + shared material, 600 ms read timeout | [city-cache.ts](src/lib/city-cache.ts) |
| Geometry pipeline | Dedicated Web Worker with transferable buffers + `OffscreenCanvas` ground painting | [city-geometry.worker.ts](src/components/city3d/city-geometry.worker.ts) |

## Inside the renderer

The Next.js App Router connects a TypeScript and React client to server-side wish, reply and moderation services. Three.js, React Three Fiber and MapLibre GL JS power the different views of the world.

1. [City records](src/lib/city3d-catalog.json) define centers (`[latitude, longitude]`), sampling grids and local landmarks. [Opening compositions](src/components/city3d/opening-composition.ts) frame each arrival.
2. The build [packs map paths and attributes](scripts/pack-city-maps.ts) into C3D1, encodes [terrain](src/lib/city-terrain-codec.ts) with reversible 16-bit prediction residuals and rearranges [RGBA surfaces](src/lib/city-texture-codec.ts) into narrow strips for compression.
3. A [geometry worker](src/components/city3d/city-geometry.worker.ts) returns staged transferable buffers. Where available, `OffscreenCanvas` moves ground painting off the main thread. The [client cache](src/lib/city-cache.ts) budgets 24 MiB for versioned public assets with a 4 MiB cap per file.
4. Explore the [painted barges](src/components/city3d/nanjing/boats.tsx), [Princes Street façades](src/components/city3d/landmarks/princes-street.ts), [Huangpu reflections](src/components/city3d/huangpu-reflection.tsx) and [local motion paths](src/components/city3d/living/itineraries.ts). There is also a [2D floating city renderer](src/components/globe/floating-city.ts).
5. [Page-local performance samples](src/lib/city-performance.ts) label entries, switches, retries and failures. In DevTools, inspect `performance.getEntriesByType('measure').filter(e => e.name.startsWith('city3d:'))`.

## Run locally

Use Node.js 24 and npm. The repository includes map extracts and artwork.

```sh
git clone --depth 1 https://github.com/BryceYuuu/myskywish.git
cd myskywish
npm ci
cp .env.example .env.local
npm run dev -- --port 3002
```

Open [the local app](http://127.0.0.1:3002). Demo mode uses SQLite in `.data/demo.sqlite` and requires no cloud credentials. Some online map layers require Internet access.

Run `npm run typecheck`, `npm test`, `npx tsx scripts/pack-city-maps.ts --compare` and `npm run report:city3d` to verify your changes. Run `npm run build` to generate the asset packs and production build, then `npm start -- --port 3002`. Setting `SKIP_BUILD_CACHE=1` disables the Turbopack build disk cache.

For a live deployment use your own Supabase project, apply the [migrations](supabase/migrations/), configure an HTTPS origin and set `APP_MODE=live`. Review the [configuration template](.env.example) and use `npm run setup:check`. Configure email, challenges, moderation and optional search engine verification tokens (`GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`) via environment variables. The default asset path is same-origin. Replace the example CDN allowlist in the build, client, checks and tests before enabling your own CDN. Keep credentials, logs and database snapshots out of Git.

## Author and license

Created by **[Bryce Yu](https://github.com/BryceYuuu)** · [Play MySkyWish](https://myskywish.com/) · [60-Second Film](https://bryceyuuu.github.io/myskywish/)

Original code is released under [AGPL-3.0-only](LICENSE). If you operate a modified version over a network, prominently offer its users the corresponding source at no charge. Set `NEXT_PUBLIC_SOURCE_URL` at build time to point the navigation link at the source for your running version. [Branding, media, fonts and third-party data](THIRD_PARTY.md) have separate terms.

---

<div align="center">

[Watch the 60-second film ↗](https://bryceyuuu.github.io/myskywish/)

</div>
