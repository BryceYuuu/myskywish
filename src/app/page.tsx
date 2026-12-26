import { Suspense } from 'react';
import CityHome, { ArrivalPreview } from './city-home';
import { RendererHint } from './city-3d/city-scene';
import { arrivalHints } from '@/lib/arrival-hints';

export default function HomePage() {
  return <Suspense fallback={<>
    <ArrivalPreview />
    <span hidden dangerouslySetInnerHTML={{__html:arrivalHints}}/>
    <Suspense fallback={null}><RendererHint /></Suspense>
  </>}><CityHome /></Suspense>;
}
