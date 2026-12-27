import type { MetadataRoute } from 'next';
import { CITIES_3D } from '@/lib/city3d';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = (process.env.APP_ORIGIN || 'https://myskywish.com').replace(/\/+$/, '');
  const now = new Date();
  return [
    { url: `${origin}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${origin}/city-3d`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${origin}/explore`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${origin}/guidelines`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${origin}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
    ...CITIES_3D.map(city => ({
      url: `${origin}/city-3d/${city.id}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
