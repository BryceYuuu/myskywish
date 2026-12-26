'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Flame, Info, MapPin, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { useLocale } from '@/lib/i18n';
import type { DailyRankingResult, Idea } from '@/lib/types';
import { usePlanet } from './app-shell';
import DetailDrawer from './detail-drawer';
import { LANTERN_COLORS, normalizeLanternColor, type LanternColor } from '@/lib/lantern-colors';
import './daily-ranking.css';

const lampStyle = (color?: LanternColor) => { const palette = LANTERN_COLORS[normalizeLanternColor(color)]; return { '--lamp-paper': palette.light[1], '--lamp-halo': palette.halo } as CSSProperties; };

export default function DailyRanking() {
  const { t, locale, localizePlace } = useLocale();
  const { revision } = usePlanet();
  const router = useRouter(), params = useSearchParams();
  const selected = params.get('idea');
  const [ranking, setRanking] = useState<DailyRankingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hidden, setHidden] = useState<string[]>([]);
  const mounted = useRef(true), generation = useRef(0), selectedRef = useRef(selected);
  const heading = useRef<HTMLHeadingElement>(null), lastTrigger = useRef<HTMLElement | null>(null);
  selectedRef.current = selected;
  const load = useCallback(async () => {
    const ticket = ++generation.current;
    setLoading(true); setError('');
    try {
      const next = await api.ranking();
      if (mounted.current && ticket === generation.current) {
        setRanking(next);
        if (lastTrigger.current && !next.items.some(item => item.idea.id === lastTrigger.current?.dataset.ideaId)) {
          requestAnimationFrame(() => { if (!selectedRef.current && document.activeElement === document.body) heading.current?.focus({ preventScroll: true }); });
        }
      }
    } catch (cause) { if (mounted.current && ticket === generation.current) setError((cause as Error).message); }
    finally { if (mounted.current && ticket === generation.current) setLoading(false); }
  }, []);
  const readHidden = useCallback(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem('planet-hidden') || '[]'); setHidden(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []); } catch { setHidden([]); }
  }, []);
  useEffect(() => { mounted.current = true; readHidden(); return () => { mounted.current = false; generation.current++; }; }, [readHidden]);
  useEffect(() => { if (!selected || !ranking) void load(); }, [selected, revision, load]);
  useEffect(() => {
    const changed = () => { if (!selectedRef.current) void load(); };
    window.addEventListener('planet:reaction', changed);
    return () => window.removeEventListener('planet:reaction', changed);
  }, [load]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible' && !selectedRef.current) void load(); };
    const interval = setInterval(refresh, 60_000);
    const midnight = ranking ? setTimeout(refresh, Math.max(500, Date.parse(ranking.endsAt) - Date.now() + 150)) : undefined;
    window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(interval); clearTimeout(midnight); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [ranking?.endsAt, load]);
  const hiddenIds = useMemo(() => new Set(hidden), [hidden]);
  const items = ranking?.items.filter(item => !hiddenIds.has(item.idea.id)) ?? [];
  const open = (idea: Idea, trigger: HTMLElement) => { lastTrigger.current = trigger; router.push(`/explore?idea=${encodeURIComponent(idea.id)}`, { scroll: false }); };
  const close = () => router.replace('/explore', { scroll: false });
  const date = ranking ? new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date(ranking.startsAt)) : '';

  return <main className="page-shell ranking-page explore-page">
    <header className="ranking-heading">
      <h1 ref={heading} tabIndex={-1}>{t('今夜最亮')}</h1>
    </header>
    <div className="ranking-toolbar">
      <div className="ranking-date"><span>{date || t('今天')}</span><span className="ranking-timezone">{t('北京时间')}</span>{ranking?.hasDemoBaseline && <span className="ranking-demo">{t('演示热度')}</span>}</div>
      <div className="ranking-tools"><details className="ranking-rules"><summary><Info size={15}/>{t('榜单规则')}</summary><p>{t('每天北京时间零点重新计算。今日热度 = 今日支持 + 今日同需求 − 今日踩，仅展示热度为正的公开愿望，最多 50 条。')}{ranking?.hasDemoBaseline && <span>{t('演示热度包含明确标记的模拟互动，不代表真实用户反馈。')}</span>}</p></details><button className="icon-button" onClick={() => void load()} disabled={loading} aria-label={t('刷新热榜')}><RefreshCw size={16}/></button></div>
    </div>
    {hidden.length > 0 && <div className="ranking-hidden"><span>{t('已隐藏 {count} 个愿望', { count: hidden.length })}</span><button onClick={() => { try { localStorage.removeItem('planet-hidden'); } catch {} readHidden(); }}>{t('恢复显示')}</button></div>}
    {error ? <div className="ranking-empty" role="alert"><h2>{t('暂时没能读到热榜')}</h2><p>{t(error)}</p><button className="button button-secondary" onClick={() => void load()}>{t('重试')}</button></div>
      : !ranking ? <div className="ranking-skeleton" role="status" aria-label={t('正在寻找今天的热门愿望…')}>{[1,2,3,4].map(value => <div key={value}><span/><i/><i/></div>)}</div>
        : !items.length ? <div className="ranking-empty"><span className="ranking-empty-icon"><Flame size={28}/></span><h2>{t(ranking.total && hidden.length ? '这些愿望已被你隐藏' : '今天的热榜，等你点亮。')}</h2><div><Link className="button button-primary" href="/">{t('去看看地球')}<ArrowUpRight size={16}/></Link></div></div>
          : <ol className="ranking-list" aria-label={t('今日愿望排名')} aria-busy={loading}>{items.map(item => <li key={item.idea.id}>
            <button className={`ranking-row idea-card rank-${item.rank}`} style={lampStyle(item.idea.lanternColor)} data-idea-id={item.idea.id} data-rank={item.rank} onClick={event => open(item.idea, event.currentTarget)}>
              <span className="ranking-number" aria-label={t('第 {rank} 名', { rank: item.rank })}>{String(item.rank).padStart(2, '0')}</span>
              <span className="ranking-lamp" aria-hidden="true" style={lampStyle(item.idea.lanternColor)}/>
              <span className="ranking-content"><span className="wish-excerpt">{item.idea.body}</span><span className="ranking-meta">{item.idea.location && <span><MapPin size={12}/>{localizePlace(item.idea.location)}</span>}{item.idea.example && <span>{t('示例')}</span>}</span></span>
              <span className="ranking-score" aria-label={t('今日热度 {score}', { score: item.score })}><Flame size={17}/><strong>{item.score.toLocaleString(locale)}</strong></span>
            </button>
          </li>)}</ol>}
    <footer className="page-footer"><div><Link href="/guidelines">{t('社区规则')}</Link><Link href="/privacy">{t('隐私说明')}</Link></div></footer>
    {selected && <DetailDrawer id={selected} onClose={close} onHide={() => { readHidden(); close(); }}/>}
  </main>;
}
