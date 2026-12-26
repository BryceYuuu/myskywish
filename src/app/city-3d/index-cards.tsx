'use client';

import { cityIntentHandlers } from '@/lib/city-intent';
import Link from 'next/link';
import CityPoster from '@/components/city-poster';
import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { CitySearch, ContinentTabs, useCityDirectory } from '@/components/city-directory';
import { CHRISTMAS_CITY_TOURS } from '@/lib/christmas-season';
import { useLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import { DEFAULT_FILTERS } from '@/lib/types';

export default function City3DCards() {
  const { t, locale } = useLocale();
  const directory = useCityDirectory(undefined, true);
  const [counts, setCounts] = useState(() => new Map<string, number>());
  useEffect(() => {
    let mounted = true;
    api.list(DEFAULT_FILTERS).then(({ ideas }) => {
      if (!mounted) return;
      const totals = new Map<string, number>();
      for (const { location } of ideas) {
        if (location?.level === 'city') totals.set(location.id, (totals.get(location.id) ?? 0) + 1);
      }
      setCounts(totals);
    }).catch(() => { /* The atlas is available even without wish counts. */ });
    return () => { mounted = false; };
  }, []);

  return <>
    <header className="city-directory-heading">
      <h1>{t('雪夜浮城')}<span>{t('{count} 城', { count: CHRISTMAS_CITY_TOURS.length })}</span></h1>
      <CitySearch directory={directory} />
    </header>
    <ContinentTabs directory={directory} />
    <ul className="city-night-grid" data-testid="city-directory">
      {directory.cities.map((city, index) => {
        const count = counts.get(city.id);
        return <li key={city.id}>
          <Link {...cityIntentHandlers(city.id)} href={`/city-3d/${city.id}?season=christmas`} prefetch={false}>
            <CityPoster id={city.id} firstRow={index < 4} />
            <span className="city-night-label">
              <strong>{locale === 'en' ? city.nameEn : t(city.name)}</strong>
              <span>{t(city.title)}</span>
            </span>
            {count && <span className="city-night-count" aria-label={t('{count} 盏愿望灯', { count })}>
              <Flame size={13} aria-hidden="true" />{count}
            </span>}
          </Link>
        </li>;
      })}
    </ul>
  </>;
}
