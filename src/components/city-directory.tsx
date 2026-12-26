'use client';

import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CHRISTMAS_CITY_TOURS, CITY_TOUR_GROUPS as groups, getChristmasTour } from '@/lib/christmas-season';
import { cityContinent, type Continent } from '@/lib/city-continents';
import { useLocale } from '@/lib/i18n';
import './city-directory.css';

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export function useCityDirectory(currentCityId?: string, remember = false) {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Continent>(() =>
    currentCityId && getChristmasTour(currentCityId) ? cityContinent(currentCityId) : groups[0].id);

  useEffect(() => {
    if (!remember) return;
    const restore = () => {
      const key = window.location.hash.slice(1);
      setActive(groups.find(group => group.id === key)?.id ?? groups[0].id);
    };
    restore();
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, [remember]);

  const select = (id: Continent) => {
    setQuery('');
    setActive(id);
    if (remember) window.history.replaceState(window.history.state, '', '#' + id);
  };
  const term = normalize(query.trim());
  const cities = useMemo(() => {
    if (!term) return groups.find(group => group.id === active)!.cities;
    return CHRISTMAS_CITY_TOURS.filter(city =>
      [city.name, city.nameEn, city.id, t(city.name), city.title, t(city.title)]
        .some(text => normalize(text).includes(term)));
  }, [active, t, term]);

  return { query, setQuery, select, cities, active: term ? null : active };
}

export function CitySearch({ directory }: { directory: ReturnType<typeof useCityDirectory> }) {
  const { t } = useLocale();
  return <label className="city-directory-search">
    <Search aria-hidden="true" size={16} />
    <input type="search" placeholder={t('搜索城市')} aria-label={t('搜索城市')}
      value={directory.query} onChange={event => directory.setQuery(event.target.value)} />
  </label>;
}

export function ContinentTabs({ directory }: { directory: ReturnType<typeof useCityDirectory> }) {
  const { t } = useLocale();
  return <>
    <div className="city-continents" role="group" aria-label={t('按大洲浏览')}>
      {groups.map(({ id, name, cities }) => <button key={id} type="button"
        aria-pressed={directory.active === id} onClick={() => directory.select(id)}>
        {t(name)}<span>{cities.length}</span>
      </button>)}
    </div>
    {!directory.cities.length && <p className="city-directory-empty" role="status">{t('未找到城市')}</p>}
  </>;
}
