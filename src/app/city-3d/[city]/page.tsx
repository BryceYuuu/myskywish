import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cityWorkerBoot } from '@/lib/city-worker-boot';
import CityScene from '../city-scene';
import { CITIES_3D, cityPosterUrl, findCity3D } from '@/lib/city3d';

/** Only cities whose 3D data has been built exist; anything else is a 404. */
export const dynamicParams = false;
export function generateStaticParams() {
  return CITIES_3D.map(city => ({ city: city.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const city = findCity3D((await params).city);
  if (!city) return { title: '3D 浮城', robots: { index: false, follow: false } };
  const title = `${city.name} (${city.nameEn}) · 3D 浮城`;
  const description = `在 MySkyWish 灵感星球的 ${city.name}（${city.nameEn}）3D 浮城夜空中放飞孔明灯，回应远方的愿望。${city.tagline} Release a sky lantern in ${city.nameEn} in interactive 3D on MySkyWish.`;
  const poster = cityPosterUrl(city.id);
  return {
    title,
    description,
    alternates: { canonical: `/city-3d/${city.id}` },
    openGraph: {
      title: `${title} · MySkyWish 灵感星球`,
      description,
      url: `/city-3d/${city.id}`,
      images: [{ url: poster, alt: `${city.name} (${city.nameEn}) 3D 浮城 · MySkyWish` }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · MySkyWish`,
      description,
      images: [poster],
    },
  };
}

export default async function City3DPage({ params }: { params: Promise<{ city: string }> }) {
  const city = findCity3D((await params).city);
  if (!city) notFound();
  const boot = cityWorkerBoot(process.env.NEXT_PUBLIC_CITY_WORKER_VERSION);
  const citySchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `https://myskywish.com/city-3d/${city.id}`,
    name: `${city.name} (${city.nameEn}) · 3D 浮城 · MySkyWish 灵感星球`,
    description: `${city.tagline} Explore ${city.nameEn} in interactive 3D and release a sky lantern on MySkyWish.`,
    isPartOf: { '@id': 'https://myskywish.com/#website' },
    about: {
      '@type': 'City',
      name: city.nameEn,
      alternateName: city.name,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: city.center[1],
        longitude: city.center[0],
      },
    },
    mainEntity: { '@id': 'https://myskywish.com/#game' },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(citySchema) }} />
    {boot && <script dangerouslySetInnerHTML={{ __html: boot }} />}
    <CityScene city={city} />
  </>;
}
