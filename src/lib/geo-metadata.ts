import type { Metadata } from 'next';
import { CITIES_3D, cityPosterUrl, type City3D } from './city3d';

export const DEFAULT_ORIGIN = 'https://myskywish.com';
export const REPO_URL = 'https://github.com/BryceYuuu/myskywish';
export const FILM_URL = 'https://bryceyuuu.github.io/myskywish/';
export const AUTHOR_URL = 'https://github.com/BryceYuuu';
export const AGPL_URL = 'https://www.gnu.org/licenses/agpl-3.0.en.html';

/** Representative cities included in the initial sitemap; remaining 234 cities stay crawlable via /city-3d. */
export const CURATED_SITEMAP_CITY_IDS = [
  'cn-nanjing',
  'cn-beijing',
  'cn-shanghai',
  'cn-hangzhou',
  'cn-yangzhou',
  'cn-suzhou',
  'cn-guangzhou',
  'cn-shenzhen',
  'cn-chengdu',
  'cn-chongqing',
  'cn-xian',
  'hk-hong-kong',
  'tw-taipei',
  'jp-tokyo',
  'jp-kyoto',
  'kr-seoul',
  'sg-singapore',
  'gb-edinburgh',
  'gb-london',
  'fr-paris',
  'it-venice',
  'us-new-york',
  'au-sydney',
  'eg-cairo',
] as const;

export function siteOriginUrl(rawOrigin = process.env.APP_ORIGIN): URL {
  try {
    return new URL(rawOrigin || DEFAULT_ORIGIN);
  } catch {
    return new URL(DEFAULT_ORIGIN);
  }
}

export function siteOriginString(rawOrigin = process.env.APP_ORIGIN): string {
  return siteOriginUrl(rawOrigin).origin;
}

export function buildSiteVerification(
  env: Record<string, string | undefined> = process.env,
): Metadata['verification'] {
  const google = env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = env.BING_SITE_VERIFICATION?.trim();
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { 'msvalidate.01': bing } } : {}),
  };
}

export function buildHomeStructuredData(rawOrigin = process.env.APP_ORIGIN) {
  const origin = siteOriginString(rawOrigin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: 'MySkyWish',
        alternateName: ['灵感星球', 'MySkyWish 灵感星球'],
        inLanguage: ['zh-CN', 'en'],
      },
      {
        '@type': ['VideoGame', 'WebApplication'],
        '@id': `${origin}/#game`,
        name: 'MySkyWish',
        alternateName: ['灵感星球', 'MySkyWish 灵感星球'],
        url: `${origin}/`,
        image: `${origin}/og.png`,
        description:
          'MySkyWish (灵感星球) is an open-source interactive 3D web experience spanning 234 cities worldwide. Explore procedural and handcrafted 3D night cities built with Three.js, React Three Fiber, and MapLibre, release a sky lantern carrying a wish, and reply to strangers across the globe.',
        isPartOf: { '@id': `${origin}/#website` },
        applicationCategory: 'GameApplication',
        genre: ['Interactive 3D Experience', 'Casual Web Game', 'Virtual Travel'],
        operatingSystem: 'Web',
        gamePlatform: 'Web browser',
        isAccessibleForFree: true,
        inLanguage: ['zh-CN', 'en'],
        license: AGPL_URL,
        offers: {
          '@type': 'Offer',
          price: 0,
          priceCurrency: 'USD',
        },
        author: {
          '@type': 'Person',
          name: 'Bryce Yu',
          url: AUTHOR_URL,
        },
        sameAs: [REPO_URL, FILM_URL],
      },
      {
        '@type': 'SoftwareSourceCode',
        '@id': `${origin}/#source`,
        name: 'BryceYuuu/myskywish',
        codeRepository: REPO_URL,
        programmingLanguage: ['TypeScript', 'React', 'GLSL'],
        runtimePlatform: 'Next.js, Three.js, React Three Fiber, MapLibre GL JS',
        license: AGPL_URL,
        author: {
          '@type': 'Person',
          name: 'Bryce Yu',
          url: AUTHOR_URL,
        },
        targetProduct: { '@id': `${origin}/#game` },
      },
    ],
  };
}

export function buildCityStructuredData(city: City3D, rawOrigin = process.env.APP_ORIGIN) {
  const origin = siteOriginString(rawOrigin);
  // city3d-catalog.json stores center as [latitude, longitude].
  const [latitude, longitude] = city.center;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `${origin}/city-3d/${city.id}`,
    name: `${city.name}（${city.nameEn}）· 3D 城市夜景 · MySkyWish 灵感星球`,
    description: `${city.tagline} Explore ${city.nameEn} in interactive 3D and release a sky lantern on MySkyWish.`,
    image: `${origin}${cityPosterUrl(city.id)}`,
    isPartOf: { '@id': `${origin}/#website` },
    about: {
      '@type': 'City',
      name: city.name,
      alternateName: city.nameEn,
      geo: {
        '@type': 'GeoCoordinates',
        latitude,
        longitude,
      },
    },
    mainEntity: { '@id': `${origin}/#game` },
  };
}

export function curatedSitemapCities(): City3D[] {
  const byId = new Map(CITIES_3D.map(city => [city.id, city]));
  return CURATED_SITEMAP_CITY_IDS.map(id => byId.get(id)).filter((city): city is City3D => !!city);
}
