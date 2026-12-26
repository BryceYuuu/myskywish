import { messages } from '../../../lib/i18n-catalog.server';
import { LOCALES } from '../../../lib/i18n-types';

export const dynamic = 'force-static';
export const dynamicParams = false;

// Simplified Chinese is the source text and needs no network request.
const translated = LOCALES.filter(locale => locale !== 'zh-CN');

export function generateStaticParams() {
  return translated.map(locale => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const language = translated.find(code => code === locale);
  if (!language) return new Response(null, { status: 404 });
  const dictionary = Object.fromEntries(Object.entries(messages).map(([key, entry]) => [key, entry[language]]));
  return Response.json({ locale, dictionary }, {
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  });
}
