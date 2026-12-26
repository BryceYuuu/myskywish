import { CITIES_3D } from '@/lib/city3d';
import { greetingsFor } from '@/lib/holiday/catalog.server';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => CITIES_3D.map(({ id }) => ({ city: id }));

// Static, public and per city. No account, translation API or database request.
export async function GET(_request: Request, { params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const cards = greetingsFor(city);
  if (!cards) return new Response(null, { status: 404 });
  return Response.json(cards, { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } });
}
