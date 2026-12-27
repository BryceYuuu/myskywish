import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const origin = (process.env.APP_ORIGIN || 'https://myskywish.com').replace(/\/+$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/my', '/api/', '/design-preview'],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
