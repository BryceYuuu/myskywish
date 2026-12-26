'use client';
import { cityIntentHandlers } from '@/lib/city-intent';
import Link from 'next/link';
import CityPoster from './city-poster';
import { useEffect, useMemo, useState } from 'react';
import { Flame, Snowflake } from 'lucide-react';
import Modal from './modal';
import { api } from '@/lib/api';
import { CITIES_3D, localHour } from '@/lib/city3d';
import { CitySearch, ContinentTabs, useCityDirectory } from './city-directory';
import { useLocale } from '@/lib/i18n';
import { DEFAULT_FILTERS, type Idea } from '@/lib/types';

const CITY_TIMEZONES = new Map(CITIES_3D.map(city => [city.id, city.timeZone]));

function formatCityTime(timeZone?: string) {
  if (!timeZone) return '';
  const hour = localHour(timeZone);
  return `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
}

export default function ChristmasTourDrawer({
  open,
  currentCityId,
  onClose,
  onReleaseInCity,
}: {
  open: boolean;
  currentCityId?: string;
  onClose: () => void;
  onReleaseInCity: (cityId: string) => void;
}) {
  const { t, locale } = useLocale();
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [clockTick, setClockTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setClockTick(v => v + 1);
    api.list(DEFAULT_FILTERS).then(result => {
      if (active) setIdeas(result.ideas);
    }).catch(() => { /* cards remain browsable without counts */ });
    const timer = window.setInterval(() => setClockTick(v => v + 1), 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [open]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const idea of ideas ?? []) {
      if (idea.location?.level === 'city') {
        map.set(idea.location.id, (map.get(idea.location.id) ?? 0) + 1);
      }
    }
    return map;
  }, [ideas]);

  const directory = useCityDirectory(currentCityId);
  const visible = directory.cities;
  const times = useMemo(() => {
    void clockTick;
    return new Map((open ? visible : []).map(city => [city.id, formatCityTime(CITY_TIMEZONES.get(city.id))]));
  }, [clockTick, open, visible]);

  if (!open) return null;

  return <Modal
    portal
    title={t('雪夜巡礼')}
    visibleTitle={<span className="christmas-drawer-title"><Snowflake size={17} aria-hidden="true"/>{t('雪夜巡礼')}</span>}
    onClose={onClose}
    className="christmas-drawer-panel"
    backdropClassName="christmas-drawer-backdrop"
    panelTestId="christmas-tour-drawer"
  >
    <CitySearch directory={directory} />
    <ContinentTabs directory={directory} />
    <ul className="christmas-drawer-grid">
      {visible.map((city, index) => {
        const lanternCount = counts.get(city.id) ?? 0;
        const localTime = times.get(city.id);
        const current = currentCityId === city.id;
        return <li key={city.id} className={`christmas-tour-card${current ? ' is-current' : ''}`}>
          <Link {...(!current && cityIntentHandlers(city.id))} className="christmas-tour-link" href={`/city-3d/${city.id}?season=christmas`} prefetch={false} onClick={onClose}>
            <div className="christmas-tour-media">
              <CityPoster id={city.id} firstRow={index < 3} drawer />
              <div className="christmas-tour-badges">
                {localTime && <span className="christmas-tour-time">{localTime}</span>}
              </div>
            </div>
            <div className="christmas-tour-body">
              <div className="christmas-tour-head">
                <strong>{locale === 'en' ? city.nameEn : t(city.name)}</strong>
                <span>{t(city.title)}</span>
              </div>
              <p className="christmas-tour-desc">{t(city.subtitle)}</p>
            </div>
          </Link>
          <div className="christmas-tour-foot">
            <span>{lanternCount > 0 ? t('{count} 盏愿望灯', { count: lanternCount }) : t('等待第一盏灯')}</span>
            <button
              type="button"
              className="christmas-tour-lantern-btn"
              onClick={() => onReleaseInCity(city.id)}
            >
              <Flame size={12} aria-hidden="true"/>{t('放盏圣诞灯')}
            </button>
          </div>
        </li>;
      })}
    </ul>
  </Modal>;
}
