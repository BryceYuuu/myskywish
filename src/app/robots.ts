import type { MetadataRoute } from 'next';
import { siteOriginString } from '@/lib/geo-metadata';

export default function robots(): MetadataRoute.Robots {
  const origin = siteOriginString();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin', '/my', '/design-preview'],
      },
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'CCBot'],
        disallow: '/',
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
