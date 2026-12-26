'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ChevronRight, Clock3, Moon, SlidersHorizontal, Sun, Sunset } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import SceneViewToggle from '@/components/scene-view-toggle';
import type { useSceneClock } from './scene-state';

/**
 * The frame around a 3D scene, laid out like the 2D city scene so switching views keeps everything in
 * place: the way back at the top left with the place name, its wish count and the 2D / 3D switch under it,
 * the light at the top right, the middle left to the scene. The 3D-only settings fold into a panel at the
 * bottom right.
 */
export default function SceneChrome({ name, country, wishCount, greeting, subtitle, scenicLight, twoD, threeD, threeDLabel, clock, idle = false, quiet = false, overlay, children }: {
  name: string; country?: string; wishCount: number; greeting?: ReactNode; subtitle?: string; scenicLight?: boolean; twoD: string; threeD: string; threeDLabel?: string;
  clock: ReturnType<typeof useSceneClock>; idle?: boolean; quiet?: boolean; overlay?: ReactNode; children: ReactNode;
}) {
  const { t, locale } = useLocale();
  const frame = useRef<HTMLDivElement>(null);
  const countryName = useMemo(() => { try { return country ? new Intl.DisplayNames([locale], { type: 'region', style: 'short' }).of(country) : undefined; } catch { return country; } }, [country, locale]);
  // The 2D scene starts under the site header; this frame does too, whatever height the header has.
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('.site-header');
    if (!header || !frame.current) return;
    const place = () => frame.current?.style.setProperty('--scene-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
    const observer = new ResizeObserver(place); observer.observe(header); place();
    return () => observer.disconnect();
  }, []);
  const { hour, mode, choose } = clock;
  // Like the 2D scene, the frame's words turn dark against a daytime sky.
  const daylight = hour === null ? 0 : Math.max(0, Math.min(1, Math.sin((hour - 6) / 12 * Math.PI) * 2.5));
  return <div className="city3d-frame" data-scenic={scenicLight || undefined} ref={frame} data-idle={idle} data-quiet={quiet} style={{ '--rendered-daylight': daylight.toFixed(3) } as CSSProperties}>
    <nav className="city3d-nav" aria-label={t('地理探索路径')}>
      <Link className="city3d-back" href="/?view=globe" prefetch={false} aria-label={t('返回地图')}><ArrowLeft size={16}/>{t('返回地图')}</Link>
      <div className="city3d-crumbs"><Link href="/?view=globe" prefetch={false}>{t('地球')}</Link>{countryName && <><ChevronRight size={11}/><span>{countryName}</span></>}</div>
    </nav>
    <div className="city3d-caption">
      <h1>{name}</h1>
      <p>{greeting}{greeting && wishCount > 0 && ' · '}{!greeting || wishCount > 0 ? subtitle ?? t('{count} 个愿望', { count: wishCount }) : null}</p>
      <SceneViewToggle current="3d" twoD={twoD} threeD={threeD} threeDLabel={threeDLabel}/>
    </div>
    <div className="city3d-light" role="group" aria-label={t('场景光照')}>
      {scenicLight && <button type="button" title={t('暮色')} onClick={() => choose('dusk')} aria-pressed={mode === 'dusk'}><Sunset size={14}/>{t('暮色')}</button>}
      <button type="button" title={t('白天')} onClick={() => choose('day')} aria-pressed={mode === 'day'}><Sun size={14}/>{t('白天')}</button>
      <button type="button" title={t('夜晚')} onClick={() => choose('night')} aria-pressed={mode === 'night'}><Moon size={14}/>{t('夜晚')}</button>
      <button type="button" title={t('随当地日照')} onClick={() => choose('live')} aria-pressed={mode === 'live'}><Clock3 size={14}/>{t('随当地日照')}</button>
    </div>
    {overlay}
    <details className="city3d-settings">
      <summary aria-label={t('场景设置')} title={t('场景设置')}><SlidersHorizontal size={14} aria-hidden="true"/>{t('场景设置')}</summary>
      <div className="city3d-settings-body">{children}</div>
    </details>
  </div>;
}
