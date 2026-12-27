import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CITIES_3D, findCity3D } from '../src/lib/city3d';
import {
  buildCityStructuredData,
  buildHomeStructuredData,
  buildSiteVerification,
  curatedSitemapCities,
} from '../src/lib/geo-metadata';
import robots from '../src/app/robots';
import sitemap from '../src/app/sitemap';

const ROOT = process.cwd();

const ALLOWED_PUBLIC_URLS = [
  /^https:\/\/myskywish\.com(\/|$)/,
  /^https:\/\/github\.com\/BryceYuuu(\/myskywish(\.git)?)?$/,
  /^https:\/\/bryceyuuu\.github\.io\/myskywish\//,
  /^https:\/\/schema\.org$/,
  /^https:\/\/www\.gnu\.org\/licenses\/agpl-3\.0\.en\.html$/,
  /^https:\/\/www\.openstreetmap\.org\/copyright$/,
  /^https:\/\/github\.com\/tilezen\/joerd\/blob\/master\/docs\/attribution\.md$/,
  /^http:\/\/127\.0\.0\.1:3002(\/|$)/,
];

test('all 234 cities emit valid [latitude, longitude] GeoCoordinates in JSON-LD', () => {
  assert.equal(CITIES_3D.length, 234);
  for (const city of CITIES_3D) {
    const schema = buildCityStructuredData(city, 'https://myskywish.com');
    const { latitude, longitude } = schema.about.geo;
    assert.equal(latitude, city.center[0], `${city.id} latitude must match center[0]`);
    assert.equal(longitude, city.center[1], `${city.id} longitude must match center[1]`);
    assert.ok(
      Number.isFinite(latitude) && latitude >= -90 && latitude <= 90,
      `${city.id} latitude out of range: ${latitude}`,
    );
    assert.ok(
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180,
      `${city.id} longitude out of range: ${longitude}`,
    );
    assert.equal(schema.url, `https://myskywish.com/city-3d/${city.id}`);
  }

  const spotChecks: [string, number, number][] = [
    ['cn-nanjing', 32.072, 118.778],
    ['cn-hangzhou', 30.252, 120.162],
    ['cn-yangzhou', 32.4, 119.43],
    ['gb-edinburgh', 55.953, -3.19],
    ['us-new-york', 40.738, -73.99],
    ['au-sydney', -33.865, 151.215],
    ['eg-cairo', 30.013, 31.195],
  ];
  for (const [id, expectedLat, expectedLng] of spotChecks) {
    const city = findCity3D(id);
    assert.ok(city, `missing spot-check city ${id}`);
    const { latitude, longitude } = buildCityStructuredData(city, 'https://myskywish.com').about.geo;
    assert.equal(latitude, expectedLat);
    assert.equal(longitude, expectedLng);
  }
});

test('site verification reads optional env vars and layout avoids global canonical pollution', () => {
  assert.equal(buildSiteVerification({}), undefined);
  assert.deepEqual(buildSiteVerification({ GOOGLE_SITE_VERIFICATION: ' gsc-test ' }), {
    google: 'gsc-test',
  });
  assert.deepEqual(
    buildSiteVerification({
      GOOGLE_SITE_VERIFICATION: 'gsc-test',
      BING_SITE_VERIFICATION: 'bing-test',
    }),
    {
      google: 'gsc-test',
      other: { 'msvalidate.01': 'bing-test' },
    },
  );
  const layoutSource = readFileSync(join(ROOT, 'src/app/layout.tsx'), 'utf8');
  assert.doesNotMatch(layoutSource, /google\s*:\s*['"][A-Za-z0-9_-]{20,}['"]/);
  assert.doesNotMatch(layoutSource, /alternates\s*:/, 'RootLayout must not set a global canonical URL');
  assert.doesNotMatch(layoutSource, /creator\s*:\s*['"]@/, 'Twitter metadata must not attach personal handles');
});

test('robots allows search/AI retrieval bots and blocks training crawlers and private routes', () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
  const wildcard = rules.find(rule => rule.userAgent === '*');
  assert.ok(wildcard);
  assert.equal(wildcard.allow, '/');
  assert.ok(Array.isArray(wildcard.disallow) && wildcard.disallow.includes('/api/'));
  assert.ok(wildcard.disallow.includes('/admin') && wildcard.disallow.includes('/my'));

  const blocked = rules.find(
    rule => Array.isArray(rule.userAgent) && rule.userAgent.includes('GPTBot'),
  );
  assert.ok(blocked);
  assert.ok(Array.isArray(blocked.userAgent));
  assert.ok(blocked.userAgent.includes('ClaudeBot') && blocked.userAgent.includes('CCBot'));
  assert.equal(blocked.disallow, '/');
  assert.match(String(result.sitemap), /\/sitemap\.xml$/);
});

test('sitemap uses curated entries without fabricated lastModified timestamps or private routes', () => {
  const entries = sitemap();
  assert.equal(entries.length, 2 + curatedSitemapCities().length);
  assert.equal(curatedSitemapCities().length, 24);
  for (const entry of entries) {
    assert.equal(entry.lastModified, undefined);
    assert.doesNotMatch(entry.url, /\/(explore|admin|my|idea|design-preview)\b/);
  }
});

test('public metadata, llms.txt, VideoObject, and READMEs stay strictly product-scoped', () => {
  const home = buildHomeStructuredData('https://myskywish.com');
  const homeJson = JSON.stringify(home);
  assert.match(homeJson, /"VideoGame","WebApplication"/);
  assert.match(homeJson, /"SoftwareSourceCode"/);
  assert.match(homeJson, /"codeRepository":"https:\/\/github\.com\/BryceYuuu\/myskywish"/);

  for (const rel of [
    'public/llms.txt',
    'docs/index.html',
    'README.md',
    'README.en.md',
    'src/app/layout.tsx',
    'src/app/page.tsx',
    'src/lib/geo-metadata.ts',
  ]) {
    const content = readFileSync(join(ROOT, rel), 'utf8');
    const urls = content.match(/https?:\/\/[^\s"'<>)\]`]+/g) ?? [];
    for (const rawUrl of urls) {
      const cleaned = rawUrl.replace(/[.,;]+$/, '');
      assert.ok(
        ALLOWED_PUBLIC_URLS.some(pattern => pattern.test(cleaned)),
        `unexpected external URL in ${rel}: ${cleaned}`,
      );
    }
    assert.doesNotMatch(content, /twitter:creator/, `${rel} must not embed personal Twitter creator tags`);
  }

  const filmHtml = readFileSync(join(ROOT, 'docs/index.html'), 'utf8');
  const match = filmHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, 'docs/index.html must contain VideoObject JSON-LD');
  const video = JSON.parse(match[1]);
  assert.equal(video['@type'], 'VideoObject');
  assert.match(video.uploadDate, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
  assert.equal(video.embedUrl, undefined, 'embedUrl must not self-reference the watch page');
  assert.match(video.contentUrl, /\.mp4$/);
});

test('route metadata keeps canonicals scoped per page and protects user wish privacy', () => {
  const pageSrc = readFileSync(join(ROOT, 'src/app/page.tsx'), 'utf8');
  assert.match(pageSrc, /canonical:\s*'\/'/);

  const privacySrc = readFileSync(join(ROOT, 'src/app/privacy/page.tsx'), 'utf8');
  assert.match(privacySrc, /canonical:\s*'\/privacy'/);
  assert.doesNotMatch(privacySrc, /title:\s*'[^']*灵感星球/);

  const guidelinesSrc = readFileSync(join(ROOT, 'src/app/guidelines/page.tsx'), 'utf8');
  assert.match(guidelinesSrc, /canonical:\s*'\/guidelines'/);

  const exploreSrc = readFileSync(join(ROOT, 'src/app/explore/page.tsx'), 'utf8');
  assert.match(exploreSrc, /index:\s*false/);
  assert.match(exploreSrc, /follow:\s*false/);

  const ideaSrc = readFileSync(join(ROOT, 'src/app/idea/[id]/page.tsx'), 'utf8');
  assert.match(ideaSrc, /index:\s*false/);
  assert.match(ideaSrc, /follow:\s*false/);
  assert.doesNotMatch(ideaSrc, /idea\.body/, 'wish share metadata must not extract user wish body text');
});
