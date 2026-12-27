import type { Metadata } from 'next';
import { Suspense } from 'react';
import CityHome, { ArrivalPreview } from './city-home';
import { RendererHint } from './city-3d/city-scene';
import { arrivalHints } from '@/lib/arrival-hints';
import { buildHomeStructuredData } from '@/lib/geo-metadata';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const structuredData = buildHomeStructuredData();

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
