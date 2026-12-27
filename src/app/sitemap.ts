import type { MetadataRoute } from 'next';
import { curatedSitemapCities, siteOriginString } from '@/lib/geo-metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOriginString();
  return [
    { url: `${origin}/` },
    { url: `${origin}/city-3d` },
    ...curatedSitemapCities().map(city => ({
      url: `${origin}/city-3d/${city.id}`,
    })),
  ];
}
