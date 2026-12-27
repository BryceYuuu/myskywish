import { Suspense } from 'react';
import CityHome, { ArrivalPreview } from './city-home';
import { RendererHint } from './city-3d/city-scene';
import { arrivalHints } from '@/lib/arrival-hints';

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://myskywish.com/#website',
      url: 'https://myskywish.com/',
      name: 'MySkyWish 灵感星球',
      alternateName: ['MySkyWish', '灵感星球'],
      inLanguage: ['zh-CN', 'en'],
      publisher: { '@id': 'https://github.com/BryceYuuu#person' },
    },
    {
      '@type': 'Person',
      '@id': 'https://github.com/BryceYuuu#person',
      name: 'Bryce Yu',
      alternateName: ['野生Bryce', 'Humanpatch'],
      url: 'https://github.com/BryceYuuu',
      sameAs: [
        'https://github.com/BryceYuuu',
        'https://www.youtube.com/@humanpatch3',
        'https://x.com/humanpatch_',
        'https://www.threads.com/@bryceyzy',
        'https://dev.to/humanpatch',
        'https://bryceyu.hashnode.dev/',
      ],
    },
    {
      '@type': 'VideoGame',
      '@id': 'https://myskywish.com/#game',
      additionalType: 'https://schema.org/WebApplication',
      name: 'MySkyWish',
      alternateName: ['灵感星球', 'MySkyWish 灵感星球'],
      url: 'https://myskywish.com/',
      image: 'https://myskywish.com/og.png',
      description:
        'MySkyWish (灵感星球) is an open-source interactive 3D web experience and casual browser game spanning 234 cities worldwide. Visitors explore procedural 3D night cities built with Three.js, React Three Fiber, and MapLibre, release glowing sky lanterns carrying wishes, and reply to strangers across the globe.',
      applicationCategory: 'Game',
      genre: ['Interactive 3D Experience', 'Casual Web Game', 'Social Exploration'],
      operatingSystem: 'Web Browser (WebGL)',
      gamePlatform: 'Web Browser',
      isAccessibleForFree: true,
      inLanguage: ['zh-CN', 'en'],
      license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
      author: { '@id': 'https://github.com/BryceYuuu#person' },
      creator: { '@id': 'https://github.com/BryceYuuu#person' },
      sameAs: [
        'https://github.com/BryceYuuu/myskywish',
        'https://bryceyuuu.github.io/myskywish/',
      ],
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': 'https://myskywish.com/#source',
      name: 'BryceYuuu/myskywish',
      codeRepository: 'https://github.com/BryceYuuu/myskywish',
      programmingLanguage: ['TypeScript', 'React', 'GLSL'],
      runtimePlatform: 'Next.js, Three.js, React Three Fiber, MapLibre GL JS, Supabase',
      license: 'https://www.gnu.org/licenses/agpl-3.0.en.html',
      author: { '@id': 'https://github.com/BryceYuuu#person' },
      targetProduct: { '@id': 'https://myskywish.com/#game' },
    },
  ],
};

export default function HomePage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    <Suspense fallback={<>
      <ArrivalPreview />
      <span hidden dangerouslySetInnerHTML={{__html:arrivalHints}}/>
      <Suspense fallback={null}><RendererHint /></Suspense>
    </>}><CityHome /></Suspense>
  </>;
}
