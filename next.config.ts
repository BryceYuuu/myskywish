import type { NextConfig } from 'next';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// A new translation must invalidate saved dictionaries, including on a rolling release.
const library = join(process.cwd(), 'src/lib');
const catalog = createHash('sha256');
for (const file of readdirSync(library).filter(name => /^i18n-.*\.ts$/.test(name)).sort()) {
  catalog.update(file).update(readFileSync(join(library, file)));
}
const packStamp = join(process.cwd(), 'public/assets/city3d/packed/version.txt');
// Separate hashes keep a lane-only edit from invalidating terrain or maps.
const cityAssets = join(process.cwd(), 'public/assets/city3d');
function assetVersion(group: 'terrain' | 'detail') {
  if (process.env.NODE_ENV !== 'production' || !existsSync(cityAssets)) return '';
  const files = group === 'terrain'
    ? readdirSync(cityAssets).filter(name => name.endsWith('-dem.bin'))
    : ['landmark-grain.bin', ...(existsSync(join(cityAssets,'lanes'))
      ? readdirSync(join(cityAssets,'lanes')).filter(name => name.endsWith('.bin')).map(name => 'lanes/'+name) : [])];
  const digest = createHash('sha256');
  for (const name of files.sort()) {
    const path = join(cityAssets, name);
    if (existsSync(path)) digest.update(name).update(createHash('sha256').update(readFileSync(path)).digest());
  }
  return digest.digest('hex').slice(0,16);
}
const workerStamp = join(cityAssets, 'packed/geometry-version.txt');
const workerVersion = process.env.NODE_ENV === 'production' && existsSync(workerStamp)
  ? readFileSync(workerStamp, 'utf8').trim() : '';
const terrainVersion = assetVersion('terrain');
const terrainPackStamp = join(cityAssets, 'packed/terrain/version.txt');
const terrainPack = process.env.NODE_ENV === 'production' && existsSync(terrainPackStamp)
  ? readFileSync(terrainPackStamp, 'utf8').trim() : '';
const textureStamp = join(cityAssets, 'packed/textures.json');
const textureVersions: Record<string, string> = process.env.NODE_ENV === 'production' && existsSync(textureStamp)
  ? JSON.parse(readFileSync(textureStamp, 'utf8')) : {};
const detailVersion = assetVersion('detail');
const packVersion = process.env.NODE_ENV === 'production' && existsSync(packStamp)
  ? readFileSync(packStamp, 'utf8').trim() : '';

// Next's default weak ETags cannot validate If-Range. Only immutable files
// whose query matches this build may advertise a strong representation tag.
// On a rolling deploy, a request carrying another release's stamp stays weak.
function binaryHeaders(path: string, version: string, tag: string) {
  if (!/^[0-9a-f]{16}$/.test(version)) return [];
  return [{
    source: '/assets/city3d/' + path,
    has: [{ type: 'query' as const, key: 'v', value: version }],
    headers: [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable, no-transform' },
      { key: 'ETag', value: '"' + version + '-' + tag + '"' },
    ],
  }];
}
// Only enable after the custom domain, certificate, CORS and cache checks pass.
const cityCdn = process.env.CITY_CDN_ENABLED === '1' ? 'https://cdn.example.invalid' : '';
const config: NextConfig = {
  env: {
    NEXT_PUBLIC_I18N_VERSION: catalog.digest('hex').slice(0, 16),
    NEXT_PUBLIC_CITY_WORKER_VERSION: workerVersion,
    NEXT_PUBLIC_CITY_CDN: cityCdn,
    NEXT_PUBLIC_CITY_TERRAIN_VERSION: terrainVersion,
    NEXT_PUBLIC_CITY_PACKED_TERRAIN: terrainPack,
    NEXT_PUBLIC_CITY_TEXTURES: JSON.stringify(textureVersions),
    NEXT_PUBLIC_CITY_DETAIL_VERSION: detailVersion,
    NEXT_PUBLIC_CITY_PACK_VERSION: packVersion,
  },
  // Isolated checks must not replace the running preview's compiler output.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  turbopack: { root: process.cwd() },
  serverExternalPackages: ['node:sqlite'],
  images: {
    localPatterns: [
      { pathname: '/**', search: '' },
      { pathname: '/assets/city3d/posters/*.webp', search: '?v=11' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=11' },
      { pathname: '/assets/city3d/posters/*.webp', search: '?v=12' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=12' },
      { pathname: '/assets/city3d/posters/*.webp', search: '?v=14' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=14' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=15' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=16' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=17' },
      { pathname: '/assets/city3d/posters/*.webp', search: '?v=13' },
      { pathname: '/assets/city3d/snow-night/*.webp', search: '?v=13' },
    ],
  },
  poweredByHeader: false,
  devIndicators: false,
  experimental: { agentUpgrade: 'security', turbopackFileSystemCacheForBuild: process.env.SKIP_BUILD_CACHE !== '1' },
  async headers() { return [
  // Earth imagery, map data and 3D city files change rarely; let browsers reuse them for a day and
  // refresh in the background afterwards instead of re-checking every file on every visit.
  { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
  // Only versioned public artwork gets a longer browser lifetime. Never match HTML or API routes.
  { source: '/assets/:path*', has: [{ type: 'query', key: 'v', value: '[0-9a-zA-Z_-]+' }],
    headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800, stale-if-error=604800' }] },
  { source: '/assets/city3d/packed/geometry-:stamp([0-9a-f]{16}).js',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ...binaryHeaders('packed/:city([a-z0-9-]+).bin', packVersion, 'map-:city'),
  ...binaryHeaders('packed/terrain/:city([a-z0-9-]+).bin', terrainPack, 'height-:city'),
  ...binaryHeaders(':city([a-zA-Z0-9-]+)-dem.bin', terrainVersion, 'dem-:city'),
  ...binaryHeaders('lanes/:city([a-z0-9-]+).bin', detailVersion, 'lanes-:city'),
  ...Object.entries(textureVersions).flatMap(([name, version]) =>
    binaryHeaders('packed/' + name, version, 'texture')),
  ...binaryHeaders('landmark-grain.bin', detailVersion, 'grain'),
  { source: '/:path*', headers: [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
    { key: 'Content-Security-Policy', value: `default-src 'self'; script-src 'self' 'unsafe-inline' ${process.env.NODE_ENV==='development'?"'unsafe-eval' ":''}https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tiles.openfreemap.org https://s3.amazonaws.com/elevation-tiles-prod/; font-src 'self'; connect-src 'self'${cityCdn ? ' ' + cityCdn : ''} https://*.supabase.co https://challenges.cloudflare.com https://tiles.openfreemap.org https://s3.amazonaws.com/elevation-tiles-prod/; frame-src https://challenges.cloudflare.com; worker-src 'self' blob:; object-src 'none'; script-src-attr 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` }
  ]}]; }
};
export default config;
