<div align="center">

# MySkyWish

**What would you write on a sky lantern tonight?**

Choose one of 234 cities, write a wish and send it into the night sky on a lantern.  
Or open a lantern drifting by and leave a few words for the stranger who lit it.

**[Release a lantern ↗](https://myskywish.com/)**　 ·　[Explore cities](https://myskywish.com/city-3d)　 ·　[简体中文](README.md)

</div>

## One sky, 234 cities

[**Nanjing** · Follow a painted boat beneath the stone arches of the Qinhuai River.](https://myskywish.com/city-3d/cn-nanjing)

[![Nanjing at dusk](docs/media/cn-nanjing.jpg)](https://myskywish.com/city-3d/cn-nanjing)

[**Edinburgh** · Look down Princes Street from the clock tower as the first windows light up.](https://myskywish.com/city-3d/gb-edinburgh)

[![Princes Street in Edinburgh](docs/media/gb-edinburgh.jpg)](https://myskywish.com/city-3d/gb-edinburgh)

[**Shanghai** · Watch the skyline break into reflections on the Huangpu.](https://myskywish.com/city-3d/cn-shanghai)

[![Shanghai at sunset](docs/media/cn-shanghai.jpg)](https://myskywish.com/city-3d/cn-shanghai)

<sub>In-game captures · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Mapzen Terrain](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) · [Credits](THIRD_PARTY.md)</sub>

## Inside the renderer

The Next.js App Router connects a TypeScript and React client to server-side wish, reply and moderation services. Three.js, React Three Fiber and MapLibre GL JS power the different views of the world.

1. [City records](src/lib/city3d-catalog.json) define centers, sampling grids and local landmarks. [Opening compositions](src/components/city3d/opening-composition.ts) frame each arrival.
2. The build [packs map paths and attributes](scripts/pack-city-maps.ts) into C3D1, encodes [terrain](src/lib/city-terrain-codec.ts) with reversible 16-bit prediction residuals and rearranges [RGBA surfaces](src/lib/city-texture-codec.ts) into narrow strips for compression.
3. A [geometry worker](src/components/city3d/city-geometry.worker.ts) returns staged transferable buffers. Where available, OffscreenCanvas moves ground painting off the main thread. The [client cache](src/lib/city-cache.ts) budgets 24 MiB for versioned public assets with a 4 MiB cap per file.
4. Explore the [painted barges](src/components/city3d/nanjing/boats.tsx), [Princes Street façades](src/components/city3d/landmarks/princes-street.ts), [Huangpu reflections](src/components/city3d/huangpu-reflection.tsx) and [local motion paths](src/components/city3d/living/itineraries.ts). There is also a [2D floating city renderer](src/components/globe/floating-city.ts).
5. [Page-local performance samples](src/lib/city-performance.ts) label entries, switches, retries and failures. In DevTools, filter User Timing measures by the `city3d:` prefix.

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

Run `npm run typecheck`, `npm test` and `npm run report:city3d` to check your changes. Run `npm run build` to generate the asset packs and production build, then `npm start -- --port 3002`. Setting `SKIP_BUILD_CACHE=1` disables the Turbopack build disk cache.

For a live deployment use your own Supabase project, apply the [migrations](supabase/migrations/), configure an HTTPS origin and set `APP_MODE=live`. Review the [configuration template](.env.example) and use `npm run setup:check`. Configure email, challenges and moderation separately. The default asset path is same-origin. Replace the example CDN allowlist in the build, client, checks and tests before enabling your own CDN. Keep credentials, logs and database snapshots out of Git.

## Author and license

Created by **[Bryce Yu (野生Bryce)](https://github.com/BryceYuuu)** · [Play MySkyWish](https://myskywish.com/) · [YouTube](https://www.youtube.com/@humanpatch3) · [X](https://x.com/humanpatch_) · [Threads](https://www.threads.com/@bryceyzy)

Original code is released under [AGPL-3.0-only](LICENSE). If you operate a modified version over a network, prominently offer its users the corresponding source at no charge. Set `NEXT_PUBLIC_SOURCE_URL` at build time to point the navigation link at the source for your running version. [Branding, media, fonts and third-party data](THIRD_PARTY.md) have separate terms.

---

<div align="center">

[观看 60 秒短片 · Watch the 60-second film ↗](https://bryceyuuu.github.io/myskywish/)

</div>
