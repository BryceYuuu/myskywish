'use client';
import { GreetingDialog, useHolidayLanterns } from '@/components/holiday-lanterns';
import { isGreetingId } from '@/lib/holiday/greetings';
import Link from 'next/link';
import { preload } from 'react-dom';
import { cityIntentHandlers } from '@/lib/city-intent';
import { hasCachedCityAsset } from '@/lib/city-cache';
import { cityDeliveryUrl } from '@/lib/city-cdn';
import { cityMapUrl, cityTerrainUrl, cityTextureUrl } from '@/lib/city-map-url';
import { cityStartup, initialStartup } from '@/components/city3d/city-startup';
import { Component, createElement, useImperativeHandle, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import {loadMoment} from '@/components/city3d/moments/loader';
import type {Moment} from '@/components/city3d/moments/types';
import {LOCALES} from '@/lib/i18n-types';
import { ArrowLeft, ArrowRight, Footprints, EyeOff, Flame, Snowflake, X } from 'lucide-react';
import { readDistrictSurface, type CityFile, type Terrain } from '@/components/city3d/city-data';
import { loadCityGeometryAsync, type CityGeometry, type PrebuiltCityGeometry } from '@/components/city3d/city-geometry-client';
import type { CanvasSlot, CityFrame, City3DQuality, CityWish, SceneCamera } from '@/components/city3d/city-3d';
import { usePlanet } from '@/components/app-shell';
import AmbientSounds from '@/components/ambient-sounds';
import WinterSnowOverlay from '@/components/winter-snow-overlay';
import { clearSceneMist } from '@/components/cloud-mist-veil';
import dynamic from 'next/dynamic';
import { readCitySeason, rememberCitySeason, arrivalPoster, type CitySeason } from '@/lib/city-season';
import { citySurfacePath, CITY3D_ATTRIBUTION, type City3D as CityEntry } from '@/lib/city3d';
import { cityTexture, cityLanes, laneHouseCount } from '@/lib/city3d-assets';
import { retryStaticAsset } from '@/lib/static-asset';
import { adjacentChristmasTours, isChristmasCity } from '@/lib/christmas-season';
import { districts } from '@/components/city3d/districts';
import { prepareDistrict } from '@/components/city3d/landmarks/districts';
import { loadCityEngine } from '@/components/city3d/warm-engine';
import { qinhuai } from '@/components/city3d/nanjing/river';
import { useLocale } from '@/lib/i18n';
import { ClockControls, useSceneClock, useSceneWishes } from './scene-state';
import SceneChrome from './scene-chrome';
import { findLocation } from '@/lib/locations';
import { twoDHref } from '@/lib/scene-view';
import { track, trackCityPerformance } from '@/lib/usage';
import { beginCityVisit, noteCityRetry } from '@/lib/city-performance';
import './city-3d.css';

// Direct URLs can start fetching the shared renderer with the page shell.
// next/dynamic emits the matching hashed script hints during prerender, while
// the visit below remains responsible for retries and creating the WebGL canvas.
function NoCanvas() { return null; }
export const RendererHint = dynamic(() => import('@/components/city3d/city-3d').then(() => NoCanvas, () => NoCanvas));

const DetailDrawer = dynamic(() => retryStaticAsset(() => import('@/components/detail-drawer')), { ssr: false });

export type HomeControls = {
  visible: boolean; season: CitySeason; toggleSeason: () => void; settings: ReactNode;
  street: string | undefined; inStreet: boolean; toggleStreet: () => void;
  publish: () => void; read?: () => void; quiet: () => void;
};
type Home = { controls: (props: HomeControls) => ReactNode; paused: boolean; requestedSeason: string | null };

class CanvasBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) {
    console.error('City canvas failed', error);
    this.props.onFailure();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

type LoadedCity = {
  file: CityFile; terrain: Terrain; prebuilt: PrebuiltCityGeometry;
  View: typeof import('@/components/city3d/city-3d').default;
};

const QUALITY_STORAGE_KEY = 'planet_city3d_quality';
function savedQuality():City3DQuality {
  try{return window.localStorage.getItem(QUALITY_STORAGE_KEY)==='standard'?'standard':'smooth';}
  catch{return 'smooth';}
}
type ShotKey = Parameters<SceneCamera>[0];

// The home route already hints the selected atlas in arrivalHints.
const earlyAtlas = (id: string) => id === 'gb-edinburgh' || id === 'kr-seoul';

// Keep a single WebGL context across the whole trip. The visit publishes a
// keyed tree into this sibling, so updating a frame cannot rerender its sender.
// An empty frame drops the previous models even while the next map is loading.
function JourneyCanvas({slot}: {slot: CanvasSlot}) {
  const [frame,setFrame]=useState<CityFrame|null>(null);
  useImperativeHandle(slot,()=>next=>setFrame(prev=>{
    if(next || !prev)return next;
    const {type,props}=prev.canvas;
    const blank=createElement(type,{gl:props.gl,dpr:props.dpr,frameloop:'demand'});
    return {canvas:blank,failed:()=>{},lightweight:prev.lightweight};
  }),[]);
  if(!frame)return null;
  return <div className="journey-renderer">
    <CanvasBoundary key={String(frame.lightweight)} onFailure={frame.failed}>
      <Suspense fallback={null}>{frame.canvas}</Suspense>
    </CanvasBoundary>
  </div>;
}

/** One city's 3D scene: its real map, its own local time, and its real wishes rising as lanterns. */
export default function CityScene({ city: entry, home }: { city: CityEntry; home?: Home }) {
  // Emit versioned fetch hints in the initial HTML, before React hydration.
  // Match fetch's credentials mode so each response is reused exactly once.
  if (!hasCachedCityAsset(cityMapUrl(entry.id))) preload(cityDeliveryUrl(cityMapUrl(entry.id)), { as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'high' });
  if (entry.demGrid > 0 && !hasCachedCityAsset(cityTerrainUrl(entry.id))) preload(cityDeliveryUrl(cityTerrainUrl(entry.id)), { as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'high' });
  if (!home && earlyAtlas(entry.id)) {
    const surface = cityTextureUrl('/assets/city3d/' + citySurfacePath(entry.id));
    if (!hasCachedCityAsset(surface)) preload(cityDeliveryUrl(surface), { as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'low' });
  }
  const [attempt, retry] = useReducer(n => n + 1, 0);
  const slot=useRef<CanvasSlot['current']>(null);
  const firstVisit=useRef(true);
  return <>
    {!home && <Suspense fallback={null}><RendererHint /></Suspense>}
    {home && <JourneyCanvas key={attempt} slot={slot}/>}
    <CityVisit key={entry.id + ':' + attempt} firstVisit={firstVisit} entry={entry} retry={retry} home={home} canvasSlot={home ? slot : undefined} />
  </>;
}

function CityVisit({ entry, retry, home, canvasSlot, firstVisit }: { entry: CityEntry; retry: () => void; home?: Home; canvasSlot?: CanvasSlot; firstVisit:{current:boolean} }) {
  const { t, locale } = useLocale();
  const { reducedMotion, publishing, openPublish, quietMode, setQuietMode, snowfall, openChristmasTour } = usePlanet();
  const [moment,setMoment]=useState<Moment>();
  const [city, setCity] = useState<LoadedCity | null>(null);
  const [lanes, setLanes] = useState<Uint8Array>();
  const [{ phase, lightweight, reason }, dispatch] = useReducer(cityStartup, initialStartup);
  const [configured, setConfigured] = useState<'standard' | 'lightweight' | null>(null);
  const mode = lightweight ? 'lightweight' : 'standard';
  const timing=useRef<ReturnType<typeof beginCityVisit>|null>(null);
  useEffect(()=>{
    const visit=firstVisit.current?beginCityVisit('entry',0,trackCityPerformance):beginCityVisit('switch',undefined,trackCityPerformance);
    timing.current=visit;
    queueMicrotask(()=>{firstVisit.current=false;});
    return visit.end;
  },[firstVisit]);
  const renderEvents = useMemo(() => ({
    onCreated: () => setConfigured(mode),
    onFrame: () => dispatch({ type: 'frame', lightweight }),
    onFailure: () => dispatch({ type: 'render-error', lightweight }),
  }), [lightweight, mode]);
  const district = districts[entry.id];
  const focus = district?.title ?? (entry.id === 'cn-hangzhou' ? '西湖近景' : null);
  const nanjing = entry.id === 'cn-nanjing';
  const [activeShot, setActiveShot] = useState<ShotKey>(nanjing ? 'tea' : 'focus');
  const [filler, setFiller] = useState(true), [labels, setLabels] = useState(!home && !nanjing), [rotate, setRotate] = useState(!home && !district?.secondary && !nanjing), [illustrative, setIllustrative] = useState(true);
  const [quality, setQuality] = useState<City3DQuality>('smooth');
  const [communityId, setSelected] = useState<string | null>(null);
  const holiday = useHolidayLanterns(entry.id);
  const selected = holiday.current?.id ?? communityId;
  const pickLantern = useCallback((id: string) => {
    if (isGreetingId(id)) holiday.open(id);
    else setSelected(id);
  }, [holiday.open]);
  const sceneCamera = useRef<SceneCamera | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState(nanjing);
  const christmasSupported = isChristmasCity(entry.id);
  const tour = useMemo(() => adjacentChristmasTours(entry.id), [entry.id]);
  const [visitSeason, setVisitSeason] = useState<CitySeason|undefined>(()=>
    home && typeof window!=='undefined' ? readCitySeason(undefined,home.requestedSeason) : undefined);
  const season: CitySeason = christmasSupported && visitSeason ? visitSeason : 'classic';
  const atHome = !!home;
  const requestedSeason = home?.requestedSeason;
  const [previewNext, setPreviewNext] = useState(false);
  const [posterRetry, setPosterRetry] = useState(false);
  const applySeason = useCallback((next: CitySeason) => {
    // Match the renderer's entry lens on both a cold visit and a season change.
    setVisitSeason(next);
    setActiveShot(nanjing ? 'tea' : 'focus');
    setReading(nanjing);
  }, [nanjing]);
  useEffect(() => {
    // On the home page Next tracks history and same-city URL changes via
    // useSearchParams. Standalone city pages are statically generated.
    if (atHome) {
      applySeason(readCitySeason(undefined, requestedSeason));
      return;
    }
    const restore = () => applySeason(readCitySeason(entry.id));
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [entry.id, atHome, requestedSeason, applySeason]);
  const riversideView = nanjing && (activeShot === 'water' || activeShot === 'plaque' || activeShot === 'bridge' || activeShot === 'tea');
  const clock = useSceneClock(entry.timeZone, season === 'christmas' ? 'night' : focus ? 'dusk' : 'live',
    riversideView ? qinhuai.dusk :
      activeShot === 'secondary' ? district?.secondary?.duskHour : district?.duskHour);
  const [seasonFlash, setSeasonFlash] = useState(0);
  const [posterGone, setPosterGone] = useState(false);
  const [chromeIdle, setChromeIdle] = useState(false);
  const idleTimer = useRef<number | undefined>(undefined);
  const quietExitRef = useRef<HTMLButtonElement>(null);

  const bumpIdle = useCallback(() => {
    setChromeIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setChromeIdle(true), 5500);
  }, []);

  useEffect(() => {
    if (atHome || quietMode || selected || publishing || phase !== 'visible') {
      setChromeIdle(false);
      window.clearTimeout(idleTimer.current);
      return;
    }
    bumpIdle();
    return () => window.clearTimeout(idleTimer.current);
  }, [quietMode, selected, publishing, phase, bumpIdle, atHome]);

  useEffect(() => () => setQuietMode(false), [setQuietMode]);
  useEffect(() => {
    if (!quietMode) return;
    quietExitRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault();
      setQuietMode(false);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [quietMode, setQuietMode]);

  const switchSeason = (next: CitySeason) => {
    if (next === season) return;
    applySeason(next);
    rememberCitySeason(next);
    if (!reducedMotion) setSeasonFlash(v => v + 1);
  };

  function frame(view: ShotKey, button?: HTMLButtonElement) {
    setActiveShot(view);
    setReading(view === 'plaque' || view === 'tea' || view === 'moment');
    sceneCamera.current?.(view);
    const settings = button?.closest('details');
    if (settings) settings.open = false;
  }
  const tip = useRef<HTMLDivElement>(null);
  const { wishes: ideas, rereadHidden } = useSceneWishes(location => location?.level === 'city' && location.id === entry.id, entry.id);
  const wishes = useMemo<CityWish[]>(() => [
    ...ideas.map(idea => ({ id: idea.id, title: idea.title, body: idea.body, lanternColor: idea.lanternColor, supports: idea.supports + idea.sameNeeds, own: idea.own })),
    ...holiday.previews.map(card => ({ id: card.id, title: card.body, body: card.body, lanternColor: card.lanternColor, supports: 0 })),
  ], [ideas, holiday.previews]);

  useEffect(() => {setQuality(savedQuality());}, []);

  const selectQuality = (next: City3DQuality) => {
    setQuality(next);
    try { window.localStorage.setItem(QUALITY_STORAGE_KEY, next); } catch {}
  };

  useEffect(() => {
    // React can reconnect effects after a suspended canvas becomes visible.
    // This keyed visit already owns its buffers. Never rebuild them on resume.
    if (city) return;
    const request = new AbortController();
    const timeout = window.setTimeout(() => {
      timing.current?.fail('timeout');
      request.abort();
      dispatch({ type: 'load-error' });
    }, 45000);
    // Strict Mode tears down its first effect in the same tick.
    queueMicrotask(() => {
      if (request.signal.aborted) return;
      track('city3d-open', entry.id);
      // Optional street details load independently. The city remains usable if a chunk fails.
      const openStreet=new URLSearchParams(window.location.search).get('view')==='street';
      const retryOptions = { signal: request.signal, onRetry: () => noteCityRetry(request.signal) };
      const details = !openStreet ? Promise.resolve(undefined) : retryStaticAsset(()=>loadMoment(entry.id),retryOptions)
        .then(scene=>{
          if(request.signal.aborted||!scene)return;
          setMoment(scene);
          return scene;
        }).catch(error=>{if(!request.signal.aborted)console.warn('Street unavailable',entry.id,error)});
      let mounted = false;
      const prepareLake=entry.id==='cn-hangzhou' && !lightweight && savedQuality()==='smooth';
      // Hand the real buildings to React while the worker finishes the infill.
      // If it wins the race against the renderer, mount the complete map once.
      let complete: CityGeometry | undefined;
      const geometry = new Promise<CityGeometry>((resolve, reject) => {
        loadCityGeometryAsync(entry.id, entry.demGrid > 0, request.signal, prepareLake, resolve)
          .then(full => {
            resolve(full);
            if (request.signal.aborted) return;
            if (!mounted) { complete = full; return; }
            setCity(prev => prev && ({
              ...prev, ...full, prebuilt: { ...full.prebuilt, surface: prev.prebuilt.surface },
            }));
          }, reject);
      });
      // Start the WebGL bundle and the worker in parallel. Never parse an abandoned visit twice.
      const bundle = retryStaticAsset(loadCityEngine, retryOptions);
      void retryStaticAsset(() => prepareDistrict(entry.id, request.signal, () => mounted), retryOptions)
        .catch(() => { /* React.lazy can still load the district on demand. */ });
      // Street infill must never hold the poster up or rebuild the base map.
      void cityLanes(entry.id, request.signal).then(lots => {
        if (lots && !request.signal.aborted) setLanes(lots);
      });
      const waterfront = entry.id === 'cn-nanjing'
        ? retryStaticAsset(() => import('@/components/city3d/nanjing/qinhuai'), retryOptions) : null;
      // Keep a slow atlas download alive, but bound its wait *after* the
      // mandatory map is ready. The vector map can paint the same streets.
      // Consume an existing low-priority preload immediately. Other direct
      // visits keep the full atlas behind the renderer on a cold cache.
      const surface = districts[entry.id]
        ? (atHome || earlyAtlas(entry.id) ? Promise.resolve() : bundle).then(() =>
            cityTexture('/assets/city3d/' + citySurfacePath(entry.id), request.signal, readDistrictSurface)
          ).catch(() => undefined)
        : Promise.resolve(undefined);
      Promise.all([bundle, geometry, waterfront])
        .then(async ([{ default: View }, map]) => {
          if(request.signal.aborted)return;
          // A slow optional model must not hold the entire map behind its poster.
          if(openStreet){
            let grace=0;
            const ready=await Promise.race([details,new Promise<null>(resolve=>{
              grace=window.setTimeout(()=>resolve(null),450);
            })]);
            window.clearTimeout(grace);
            if(ready&&!request.signal.aborted){setActiveShot('moment');setReading(true)}
          }
          if (request.signal.aborted) return;
          let timer=0;
          const atlas=await Promise.race([surface,new Promise<undefined>(resolve=>{
            timer=window.setTimeout(resolve,40);
          })]);
          window.clearTimeout(timer);
          if(request.signal.aborted)return;
          const initial = complete ?? map;
          mounted = true;
          setCity({ ...initial, prebuilt: { ...initial.prebuilt, surface: atlas }, View });
          dispatch({ type: 'loaded' });
          if(!atlas)void surface.then(data=>{
            if(data&&!request.signal.aborted) setCity(prev=>prev
              ? {...prev,prebuilt:{...prev.prebuilt,surface:data}}:prev);
          });
        }).catch(error => {
          if (request.signal.aborted) return;
          console.error('City resources failed', entry.id, error);
          request.abort();
          dispatch({ type: 'load-error' });
        }).finally(() => window.clearTimeout(timeout));
    });
    return () => { request.abort(); window.clearTimeout(timeout); };
  }, [entry.id, atHome]);

  // The first frame gets the connection and main thread to itself. Only the
  // current city's street pack is requested once the poster can fall away.
  useEffect(() => {
    if ((atHome && nanjing) || moment || phase !== 'visible' || new URLSearchParams(window.location.search).get('view') === 'street') return;
    const request = new AbortController();
    const timer = window.setTimeout(() => {
      void retryStaticAsset(() => loadMoment(entry.id), { signal: request.signal })
        .then(scene => { if (!request.signal.aborted) setMoment(scene); })
        .catch(() => { /* The landmark and full view remain available. */ });
    }, 150);
    return () => { window.clearTimeout(timer); request.abort(); };
  }, [entry.id, phase, atHome, nanjing, moment]);

  useEffect(() => {
    if (phase === 'visible' || phase === 'failed') window.dispatchEvent(new Event('planet:city-frame'));
    if (phase === 'visible') {
      timing.current?.ready();
      track('city3d-ready', entry.id);
      clearSceneMist();
      if (reducedMotion) { setPosterGone(true); return; }
      const timer = window.setTimeout(() => setPosterGone(true), 400);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'failed') {
      timing.current?.fail(configured ? 'render' : 'load');
      clearSceneMist();
    }
    setPosterGone(false);
  }, [phase, entry.id, reducedMotion]);

  useEffect(() => {
    const hasCanvas = configured === mode;
    if (process.env.NODE_ENV === 'development') {
      console.info('[city3d]', entry.id, phase, { configured: hasCanvas, mode, packedSurface: !!city?.prebuilt.surface });
    }
    if (phase !== 'drawing') return;
    if (lightweight) noteCityRetry();
    // A background tab may not get a single animation frame until it is shown.
    let timeout: number | undefined;
    const arm = () => {
      window.clearTimeout(timeout);
      if (!document.hidden) timeout = window.setTimeout(() => {
        console.warn('City 3D startup timed out', entry.id, hasCanvas ? 'first draw' : 'canvas setup', mode);
        if (lightweight) timing.current?.fail('timeout');
        renderEvents.onFailure();
      }, hasCanvas ? 25000 : 30000);
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => { document.removeEventListener('visibilitychange', arm); window.clearTimeout(timeout); };
  }, [phase, renderEvents, entry.id, configured, mode, lightweight, city]);

  const file = city?.file;
  const counts = useMemo(() => {
    if (!file) return null;
    const filler = file.buildings.filter(b => b.f).length;
    return { real: file.buildings.length - filler, filler: filler + laneHouseCount(lanes) };
  }, [file, lanes]);
  const christmasActive = christmasSupported && season === 'christmas';
  const riverSeason = nanjing && !christmasActive;
  const riverShot = riverSeason && riversideView;
  useEffect(() => {
    // The season switch is at the end of the horizontal toolbar on phones.
    if (riverSeason && dockRef.current) dockRef.current.scrollLeft = 0;
  }, [riverSeason]);
  const quietLabel = t(riverSeason ? '静赏夜景' : '静静看雪');
  const showSnowOverlay = phase !== 'failed' && christmasActive && snowfall;
  const cityLabel = locale === 'en' ? entry.nameEn : t(entry.name);
  const streetShot=(dock:boolean)=>moment && <button type="button" data-moment={entry.id}
    className={dock?'city3d-dock-btn':undefined} aria-pressed={activeShot==='moment'}
    onClick={event=>frame('moment',event.currentTarget)}>
    {dock && <Footprints aria-hidden="true" size={14}/>}
    {moment.title[LOCALES.indexOf(locale)]}
  </button>;
  const riverShots = (dock: boolean) => nanjing && <>
    {(['water','tea','bridge','plaque'] as const).map(view => <button type="button" key={view}
      className={dock ? 'city3d-dock-btn' : undefined}
      aria-pressed={activeShot === view} onClick={event => frame(view,event.currentTarget)}>
      {view === 'water' ? t('秦淮灯影') : view === 'tea' ? t('临河茶楼') : view === 'bridge' ? t('文德桥') : t('楼阁近赏')}
    </button>)}
  </>;

  const sceneOverlay = !atHome && <>
    {tour && !riverSeason && <div className="city3d-rail" data-testid="city3d-snow-rail" aria-label={t('圣诞雪夜巡礼导览')}>
      <button type="button" className="city3d-rail-tour" onClick={() => openChristmasTour(entry.id)}>
        <Snowflake size={13} aria-hidden="true"/>
        <span className="city3d-rail-label">{t('雪夜巡礼')}</span>
        <span className="city3d-rail-count">{tour.index + 1}/{tour.total}</span>
      </button>
      <Link {...cityIntentHandlers(tour.prev.id)} className="city3d-rail-nav" href={`/city-3d/${tour.prev.id}?season=${season}`} prefetch={false} aria-label={t('上一座雪城：{city}', { city: locale === 'en' ? tour.prev.nameEn : t(tour.prev.name) })} title={locale === 'en' ? tour.prev.nameEn : t(tour.prev.name)}>
        <ArrowLeft size={13} aria-hidden="true"/>
      </Link>
      <div className="city3d-rail-next-wrap">
        <Link className="city3d-rail-nav" href={`/city-3d/${tour.next.id}?season=${season}`} prefetch={false}
          {...cityIntentHandlers(tour.next.id, () => setPreviewNext(true))}>
          <span>{locale === 'en' ? tour.next.nameEn : t(tour.next.name)}</span>
          <ArrowRight size={13} aria-hidden="true"/>
        </Link>
        <div className="city3d-rail-preview" aria-hidden="true">
          {/* The hidden title can request several font shards before the map. */}
          {previewNext && <>
            <img src={arrivalPoster(tour.next.id,season)} alt="" decoding="async" />
            <div className="city3d-rail-preview-copy">
              <strong>{locale === 'en' ? tour.next.nameEn : t(tour.next.name)} · {t(tour.next.title)}</strong>
              <small>{t(tour.next.subtitle)}</small>
            </div>
          </>}
        </div>
      </div>
    </div>}

    <div ref={dockRef} className="city3d-dock" data-riverside={riverSeason || undefined} data-testid="city3d-floating-dock" role="toolbar" aria-label={t('场景快捷控制')}>
      {focus && <div className="city3d-dock-group" role="group" aria-label={entry.name + '取景'}>
        {riverShots(true)}
        <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'focus'} onClick={() => frame('focus')}>{district?.secondary ? t(focus) : focus}</button>
        {streetShot(true)}
        {!nanjing && <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'detail'} onClick={() => frame('detail')}>
          {t(entry.id === 'cn-huaian' ? '清江浦楼特写' : '建筑特写')}
        </button>}
        {district?.secondary && <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'secondary'} onClick={() => frame('secondary')}>{t(district.secondary.title)}</button>}
        {district?.plaqueView && <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'plaque'} onClick={() => frame('plaque')}>{t('匾额近赏')}</button>}
        {district?.waterView && <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'water'} onClick={() => frame('water')}>{t('舟上看桥')}</button>}
        <button type="button" className="city3d-dock-btn" aria-pressed={activeShot === 'full'} onClick={() => frame('full')}>{t('全景')}</button>
      </div>}
      {focus && <span className="city3d-dock-sep" aria-hidden="true"/>}
      {christmasSupported && <>
        <button
          type="button"
          className="city3d-dock-btn is-season"
          data-testid="city3d-season-toggle"
          aria-pressed={christmasActive}
          onClick={() => switchSeason(christmasActive ? 'classic' : 'christmas')}
        >
          <Snowflake size={14} aria-hidden="true"/>
          <span>{t(nanjing ? (christmasActive ? '回到秦淮' : '圣诞雪夜') : (christmasActive ? '圣诞雪夜' : '平日夜景'))}</span>
        </button>
        <span className="city3d-dock-sep" aria-hidden="true"/>
      </>}
      <button
        type="button"
        className="city3d-dock-btn is-release"
        data-testid="city3d-release-here"
        onClick={() => openPublish({ cityId: entry.id, ...(christmasActive ? { lanternColor: 'christmas' } : {}) })}
      >
        <Flame size={14} aria-hidden="true"/>
        <span>{t('在{city}放灯', { city: cityLabel })}</span>
      </button>
      <button
        type="button"
        className="city3d-dock-btn is-quiet"
        data-testid="city3d-quiet-toggle"
        aria-label={quietLabel}
        title={quietLabel}
        onClick={() => setQuietMode(true)}
      >
        <EyeOff size={14} aria-hidden="true"/>
        <span>{quietLabel}</span>
      </button>
    </div>
  </>;

  const settings = <>
      <p className="city3d-about"><span className="city3d-badge">3D 原型</span>{entry.tagline} · {nanjing ? '夫子庙附近的秦淮水街、文德桥与远景城墙为艺术化建模' : entry.id==='cn-huaian' ? '中洲岛与里运河实景布局，清江浦楼及沿岸街景为艺术化建模' : '由 OpenStreetMap 真实建筑、街道与地形生成，街头近景为艺术化建模'} · 拖动旋转，滚轮缩放，点击地标可飞近观赏</p>
      {focus && <div className="city3d-row" role="group" aria-label={entry.name+"取景"}>
        {riverShots(false)}
        <button type="button" aria-pressed={activeShot === 'focus'} onClick={() => frame('focus')}>{district?.secondary ? t(focus) : focus}</button>
        {streetShot(false)}
        <button type="button" aria-pressed={activeShot === 'detail'} onClick={event => frame('detail',event.currentTarget)}>
          {t(entry.id==='cn-huaian' ? '清江浦楼特写' : '建筑特写')}
        </button>
        {district?.secondary && <button type="button" aria-pressed={activeShot === 'secondary'} onClick={event => frame('secondary',event.currentTarget)}>{t(district.secondary.title)}</button>}
        {district?.plaqueView && <button type="button" aria-pressed={activeShot === 'plaque'} onClick={event => frame('plaque',event.currentTarget)}>{t('匾额近赏')}</button>}
        {district?.waterView && <button type="button" aria-pressed={activeShot === 'water'} onClick={event => frame('water',event.currentTarget)}>{t('舟上看桥')}</button>}
        <button type="button" aria-pressed={activeShot === 'full'} onClick={() => frame('full')}>{entry.name}全景</button>
      </div>}
      {home && <div className="city3d-row">
        <button type="button" onClick={()=>clock.choose('day')} aria-pressed={clock.mode==='day'}>{t('白天')}</button>
        <button type="button" onClick={()=>clock.choose('night')} aria-pressed={clock.mode==='night'}>{t('夜晚')}</button>
        <button type="button" onClick={()=>clock.choose('live')} aria-pressed={clock.mode==='live'}>{t('随当地日照')}</button>
      </div>}
      <ClockControls place={entry.name} clock={clock} />
      <div className="city3d-row" role="group" aria-label={t('画质模式')}>
        <button type="button" aria-pressed={quality === 'smooth'} onClick={() => selectQuality('smooth')}>{t('流畅画质')}</button>
        <button type="button" aria-pressed={quality === 'standard'} onClick={() => selectQuality('standard')}>{t('标准辉光')}</button>
      </div>
      <div className="city3d-row is-toggles">
        <label><input type="checkbox" checked={filler} onChange={event => setFiller(event.target.checked)} />{t('补全街区')}{counts && <small>（{counts.filler} 栋程序补全）</small>}</label>
        <label><input type="checkbox" checked={labels} onChange={event => setLabels(event.target.checked)} />{t('地名')}</label>
        <label><input type="checkbox" checked={rotate && !reading} onChange={event => { setReading(false); setRotate(event.target.checked); }} />{t('自动环绕')}</label>
        <label><input type="checkbox" checked={illustrative} onChange={event => setIllustrative(event.target.checked)} />{t('示意灯笼')}</label>
      </div>
      <p className="city3d-wishes">{ideas.length ? t('{count} 个愿望', { count: ideas.length }) : !holiday.cards.length && t('这里还没有灯 · 成为第一个点灯的人')}</p>
      {counts && <p className="city3d-note">真实建筑 {counts.real} 栋 · 愿望只记录城市，{riverSeason ? '灯笼在秦淮河畔和城中升起' : '灯笼从城中一处固定屋顶升起'}，不代表作者位置{illustrative ? ' · 其余为示意灯笼' : ''}</p>}
      <p className="city3d-credit-inline">地图数据 © OpenStreetMap contributors（ODbL）· 地形 Mapzen Terrain Tiles（SRTM 等）</p>
  </>;
  const paused = phase === 'visible' && (publishing || !!selected || !!home?.paused);
  return <main className="city3d-page" data-arrival={home ? entry.id : undefined} data-city-id={entry.id}
    onPointerMove={home ? undefined : bumpIdle} onPointerDown={home ? undefined : bumpIdle}>
    <div className="city3d-stage" data-phase={phase} data-season={visitSeason && season} aria-busy={phase === 'loading' || phase === 'drawing'}>
      {city && phase !== 'failed' && clock.hour !== null &&
        <CanvasBoundary key={String(lightweight)} onFailure={renderEvents.onFailure}>
          <Suspense fallback={null}><city.View canvasSlot={canvasSlot} cityId={entry.id} moment={moment} atStreet={activeShot==='moment'} season={christmasSupported ? season : 'classic'} sceneCamera={focus ? sceneCamera : undefined} quality={quality}
            file={city.file} lanes={lanes} terrain={city.terrain} prebuilt={city.prebuilt} hour={clock.hour}
            renderEvents={renderEvents} lightweight={lightweight}
            showFiller={filler} paused={paused} autoRotate={rotate && !paused && !reading} showLabels={labels && !quietMode && activeShot!=='moment'}
            wishes={wishes} showIllustrative={illustrative} selectedId={selected} onPick={pickLantern} tip={tip} /></Suspense>
        </CanvasBoundary>}
      {seasonFlash > 0 && <div key={seasonFlash} className="city3d-season-veil" aria-hidden="true"/>}
      {(!posterGone || phase !== 'visible') && <div className="city3d-start" data-leaving={phase === 'visible'} aria-hidden={phase === 'visible'}>
        {focus && visitSeason && <picture key={Number(posterRetry)}>
          {!posterRetry && <source media="(orientation: portrait)" srcSet={arrivalPoster(entry.id,season,true)} />}
          <img src={arrivalPoster(entry.id,season)} alt={entry.name + ' 3D 预览'} fetchPriority="high" onError={() => setPosterRetry(true)} />
        </picture>}
        {focus && visitSeason && phase !== 'failed' && !reducedMotion &&
          <span className="city3d-arrival-lights" aria-hidden="true"><i/><i/><i/></span>}
        {phase !== 'visible' && <div className="city3d-status" role="status">
          {phase === 'failed' ? <>
            <span>{reason}</span>
            <button type="button" onClick={retry}>重试 3D</button>
            <a href={twoDHref(entry.id)}>进入 2D</a>
          </> : <span>{phase === 'loading' ? '正在加载' + entry.name + '…' : lightweight ? '正在用低负载模式重试…' : '正在绘制 3D 场景…'}</span>}
        </div>}
      </div>}
    </div>
    <WinterSnowOverlay active={showSnowOverlay} reducedMotion={reducedMotion} paused={paused} density={tour?.current.snowy ? 0.42 : 0.78} />
    <div className="city3d-tip" ref={tip} aria-hidden />
    {home ? !quietMode && visitSeason && home.controls({
      visible: phase === 'visible', settings, season,
      toggleSeason: () => switchSeason(christmasActive ? 'classic' : 'christmas'),
      street: nanjing ? t('临河茶楼') : moment?.title[LOCALES.indexOf(locale)],
      inStreet: activeShot === 'tea' || activeShot === 'moment',
      toggleStreet: () => frame(activeShot === 'tea' || activeShot === 'moment'
        ? riverSeason ? 'water' : 'focus' : nanjing ? 'tea' : 'moment'),
      publish: () => openPublish({ cityId: entry.id, ...(christmasActive ? { lanternColor: 'christmas' } : {}) }),
      read: ideas.length ? () => setSelected(ideas[0].id) : holiday.cards.length ? () => holiday.open(holiday.cards[0].id) : undefined,
      quiet: () => setQuietMode(true),
    }) : <SceneChrome name={entry.name} country={findLocation(entry.id)?.country} wishCount={ideas.length} greeting={holiday.caption} subtitle={riverShot && !wishes.length ? t('今晚，想为谁点一盏灯？') : undefined} scenicLight={riverSeason} twoD={twoDHref(entry.id)} threeD={`/city-3d/${entry.id}`} clock={clock} idle={chromeIdle} quiet={quietMode} overlay={sceneOverlay}>{settings}</SceneChrome>}
    {quietMode && <div className="city3d-quiet-bar" data-testid="city3d-quiet-bar">
      <AmbientSounds />
      <button ref={quietExitRef} type="button" className="city3d-quiet-exit" onClick={() => setQuietMode(false)}>
        <X size={15} aria-hidden="true"/>{t('结束小憩')}
      </button>
    </div>}
    {holiday.current && <GreetingDialog city={locale === 'en' ? entry.nameEn : t(entry.name)} cards={holiday.cards} current={holiday.current} open={holiday.open}/>}
    {communityId && <DetailDrawer id={communityId} onClose={() => setSelected(null)} onHide={() => { rereadHidden(); setSelected(null); }} />}
    {!quietMode && <p className="city3d-credit" title={CITY3D_ATTRIBUTION}>地图数据 © OpenStreetMap contributors（ODbL）· 地形 Mapzen Terrain Tiles（SRTM 等）</p>}
  </main>;
}

