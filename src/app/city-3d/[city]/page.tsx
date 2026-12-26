import { notFound } from 'next/navigation';
import { cityWorkerBoot } from '@/lib/city-worker-boot';
import CityScene from '../city-scene';
import { CITIES_3D, findCity3D } from '@/lib/city3d';

/** Only cities whose 3D data has been built exist; anything else is a 404. */
export const dynamicParams = false;
export function generateStaticParams() {
  return CITIES_3D.map(city => ({ city: city.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const city = findCity3D((await params).city);
  return { title: city ? `${city.name} · 3D 浮城` : '3D 浮城', robots: { index: false, follow: false } };
}

export default async function City3DPage({ params }: { params: Promise<{ city: string }> }) {
  const city = findCity3D((await params).city);
  if (!city) notFound();
  const boot = cityWorkerBoot(process.env.NEXT_PUBLIC_CITY_WORKER_VERSION);
  return <>
    {boot && <script dangerouslySetInnerHTML={{ __html: boot }} />}
    <CityScene city={city} />
  </>;
}
