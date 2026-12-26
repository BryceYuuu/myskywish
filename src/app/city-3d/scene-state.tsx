'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { localHour } from '@/lib/city3d';
import { OWN_LANTERN_EVENT, readOwnLantern } from '@/lib/own-lantern';
import { DEFAULT_FILTERS, type Idea, type Place } from '@/lib/types';

const PRESET_HOURS = { day: 11.5, dusk: 17.7, night: 21.5 } as const;
type Mode = 'live' | keyof typeof PRESET_HOURS | 'manual' | 'play';
const label = (hour: number) => `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;

/** The scene's clock in its own time zone; read in the browser only so server and client never disagree. */
export function useSceneClock(timeZone: string, initial: 'live' | 'dusk' | 'night' = 'live', dusk: number = PRESET_HOURS.dusk) {
  const now = useCallback(() => localHour(timeZone), [timeZone]);
  const [hour, setHour] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>(initial);
  const last = useRef(0);
  useEffect(() => { setMode(initial); }, [initial, now]);
  useEffect(() => {
    if (mode === 'night') setHour(PRESET_HOURS.night);
    else if (mode === 'dusk') setHour(dusk);
    else if (mode === 'live') setHour(now());
  }, [mode, now, dusk]);
  useEffect(() => {
    if (mode !== 'live' && mode !== 'play') return;
    let frame = 0;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (mode === 'live') { if (time - last.current > 30000) { last.current = time; setHour(now()); } return; }
      const dt = last.current ? (time - last.current) / 1000 : 0; last.current = time;
      setHour(value => ((value ?? now()) + dt * .6) % 24); // one day in 40 seconds
    };
    last.current = 0; frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mode, now]);
  const choose = (next: Mode) => { setMode(next); if (next === 'live') setHour(now()); else if (next in PRESET_HOURS) setHour(next==='dusk' ? dusk : PRESET_HOURS[next as keyof typeof PRESET_HOURS]); };
  return { hour, mode, choose, setManual: (value: number) => { setMode('manual'); setHour(value); }, togglePlay: () => setMode(mode === 'play' ? 'manual' : 'play') };
}

export function ClockControls({ place, clock }: { place: string; clock: ReturnType<typeof useSceneClock> }) {
  const { hour, mode, choose, setManual, togglePlay } = clock;
  return <>
    <div className="city3d-time"><span>{place}时间</span><strong>{hour === null ? '--:--' : label(hour)}</strong></div>
    <input className="city3d-slider" type="range" min={0} max={23.99} step={0.05} value={hour ?? 12} aria-label="调整时间" onChange={event => setManual(Number(event.target.value))} />
    <div className="city3d-row">
      {/* Day, night and live light sit with the scene's other light buttons at the top right. */}
      <button type="button" aria-pressed={mode === 'dusk'} onClick={() => choose('dusk')}>黄昏</button>
      <button type="button" aria-pressed={mode === 'play'} onClick={togglePlay}>{mode === 'play' ? '暂停' : '播放一天'}</button>
    </div>
  </>;
}

const readHidden = () => { try { const v: unknown = JSON.parse(localStorage.getItem('planet-hidden') || '[]'); return new Set(Array.isArray(v) ? v.filter(id => typeof id === 'string') : []); } catch { return new Set<string>(); } };
/** Release priority: your own just-released lantern, then a blend of fresh and well-supported wishes. */
const priority = (idea: Idea) => idea.supports + idea.sameNeeds + (idea.publishedAt && Date.now() - Date.parse(idea.publishedAt) < 3 * 86400000 ? 8 : 0);

type SceneMatch = (location: Place | null) => boolean;

/** One visit owns its request, timer and release listener, even when the scene stays mounted. */
export function watchSceneWishes(cityId: string | undefined, belongs: SceneMatch, onIdeas: (ideas: Idea[]) => void, onOwn: (id: string | null) => void) {
  let pending: AbortController | undefined;
  const load = async () => {
    pending?.abort();
    const current = new AbortController();
    pending = current;
    try {
      const ideas = cityId === undefined
        ? (await api.list(DEFAULT_FILTERS)).ideas
        : await api.cityWishes(cityId, current.signal);
      // Older servers can still send an unscoped list.
      if (!current.signal.aborted) onIdeas(ideas.filter(idea => belongs(idea.location)));
    } catch { /* Keep this scene's previous or illustrative lanterns. */ }
    finally { if (pending === current) pending = undefined; }
  };
  const readOwn = () => {
    const mine = readOwnLantern();
    const here = mine && belongs(mine.location);
    onOwn(here ? mine.id : null);
    return !mine || here;
  };
  const initial = window.setTimeout(() => { readOwn(); void load(); }, 0);
  const released = () => {
    if (!readOwn()) return;
    window.clearTimeout(initial);
    void load();
  };
  const timer = window.setInterval(() => { if (!document.hidden && !pending) void load(); }, 60000);
  window.addEventListener(OWN_LANTERN_EVENT, released);
  return () => {
    window.clearTimeout(initial);
    window.clearInterval(timer);
    window.removeEventListener(OWN_LANTERN_EVENT, released);
    pending?.abort();
  };
}

/** Public wishes minus hidden ones, your own just-released lantern first. */
export function useSceneWishes(belongs: SceneMatch, cityId?: string) {
  const [result, setResult] = useState<{ cityId?: string; ideas: Idea[] }>({ ideas: [] });
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [own, setOwn] = useState<string | null>(null);
  const match = useRef(belongs); match.current = belongs;
  useEffect(() => {
    setHidden(readHidden());
    return watchSceneWishes(cityId, location => match.current(location), ideas => setResult({ cityId, ideas }), setOwn);
  }, [cityId]);
  // Never paint a previous city's wishes while the next city's request starts.
  const wishes = useMemo(() => result.cityId !== cityId ? [] : result.ideas.filter(idea => !hidden.has(idea.id))
    .sort((a, b) => Number(b.id === own) - Number(a.id === own) || priority(b) - priority(a))
    .map(idea => ({ ...idea, own: idea.id === own })), [result, cityId, hidden, own]);
  return { wishes, rereadHidden: () => setHidden(readHidden()) };
}
