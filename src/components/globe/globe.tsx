'use client';
import { useSearchParams } from 'next/navigation';
import EarthFirstFrame from './first-frame';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import type { GlobePoint, Idea } from '@/lib/types';
import { mapPlaceName, wishesInCity } from '@/lib/map-geography';
import type { MapPlace } from '@/lib/map-geography';
import { resolveCityScene, type CityScene } from '@/lib/city-scenes';
import { findLocation } from '@/lib/locations';
import { configuredCityScene } from '@/lib/public-scene-settings';
import { solarEnvironment } from '@/lib/place-environment';
import { retryStaticAsset } from '@/lib/static-asset';
import { prepareSceneLighting } from './scenery-lighting';
import { useLocale } from '@/lib/i18n';
import { clearSceneMist } from '../cloud-mist-veil';
import GeographicMap from './geographic-map';
import { shouldStartShortcutMap, type MapConnection } from './map-demand';
import './journey.css';
import './earth-explorer.css';
import './city-arrival.css';

export interface GlobeProps {
  points: GlobePoint[];
  reducedMotion: boolean;
  paused: boolean;
  onSelect: (idea: Idea) => void;
  onRegionSelect?: (point: GlobePoint) => void;
  onJourneyChange?: (active: boolean) => void;
  resetKey?: number;
}
// Retained for the isolated Three.js scene module; the explorer uses one globe map.
export interface HoverPoint { point: GlobePoint; x: number; y: number }
const absolute: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' };
const mapChromeSelector = '.geographic-map > :is(.map-navigation,.map-discovery,.map-scale-actions,.map-projection,.map-projection-note,.map-overview-actions,.map-overview-search,.map-city-destination,.map-context,.map-offline-note,.map-hover-name,.map-loading,.map-asset-error,.map-local-attribution), .geographic-map .maplibregl-control-container';
type VisitSource = 'camera' | 'explicit';
type CityVisit = { Sky: typeof import('./lantern-sky').default; place: MapPlace; scene: CityScene; source: VisitSource; initialTime: number; wishIds: Set<string>; ticket: number; ready: boolean; phase: 'preparing' | 'visible' | 'leaving' };
/** The ?city= shortcut (the 2D side of a 3D scene, a postcard link): only catalogued cities with real coordinates. */
function shortcutPlace(id: string | null): MapPlace | null {
  const place = id ? findLocation(id) : undefined;
  return place?.level === 'city' ? { ...place, level:'city', locationId:place.id, nameEn:place.name } : null;
}
const arrivalArt = (scene: CityScene, daylight: number) => daylight >= .5 ? scene.dayImage : scene.image;

export default function Globe({ points, reducedMotion, paused, onSelect, onJourneyChange, resetKey = 0 }: GlobeProps) {
  const { locale, t } = useLocale();
  const requestedPreview = useSearchParams().get('city');
  const previewOpened = useRef<string | null>(null);
  // Opened straight at a city, the page is that city from its first frame: its artwork behind clouds
  // covers the home page, and the world map only loads once the scene is up (or the visit is left).
  const [shortcut] = useState(() => shortcutPlace(requestedPreview));
  const [mapWanted, setMapWanted] = useState(!shortcut);
  const root = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  const priorReset = useRef(resetKey);
  const progressFrame = useRef(0);
  const progress = useRef(0), target = useRef(0);
  const catchup = useRef<{from:number; started:number; duration:number} | null>(null);
  const catchupPausedAt = useRef<number | null>(null);
  const chromeHidden = useRef(false), inertChrome = useRef(new Set<HTMLElement>());
  const cityRef = useRef<CityVisit | null>(null);
  const requestedCity = useRef<{place: MapPlace; source: VisitSource; ticket: number} | null>(null);
  const visitSource = useRef<VisitSource>(shortcut ? 'explicit' : 'camera');
  const sceneReturnFocus = useRef<HTMLElement | null>(null);
  const discardAtZero = useRef(false);
  const readyFrame = useRef(0);
  const [renderer, setRenderer] = useState<'loading' | 'webgl' | 'static'>('loading');
  const [visible, setVisible] = useState(true);
  const [small, setSmall] = useState(true);
  const [mapJourney, setMapJourney] = useState(false);
  const [city, setCity] = useState<CityVisit | null>(null);
  const [preparing, setPreparing] = useState(Boolean(shortcut));
  // Render only the veil on the server. A cached page must not request artwork
  // for the server's time of day before the visitor's clock is available.
  const [arrival, setArrival] = useState<{ image?: string; leaving: boolean; instant?: boolean } | null>(shortcut ? { leaving: false, instant: true } : null);
  const [cityError, setCityError] = useState(false);
  const [mapReset, setMapReset] = useState(0);
  const [resumeZoomOut, setResumeZoomOut] = useState(0);
  const ideas = useMemo(() => [...new Map(points.flatMap(point => point.ideas).map(idea => [idea.id, idea])).values()], [points]);
  const cityIdeas = useMemo(() => !city ? [] : city.place.level === 'city' ? wishesInCity(city.place, ideas) : city.place.level === 'country' ? ideas.filter(idea => idea.location?.country === city.place.country) : ideas.filter(idea => city.wishIds.has(idea.id)), [city, ideas]);
  const countryNames = useMemo(() => new Intl.DisplayNames([locale], { type: 'region', style: 'short' }), [locale]);
  const cityVisible = city?.phase === 'visible';
  const motion = useRef({ reducedMotion, suspended: paused || !visible });
  motion.current = { reducedMotion, suspended: paused || !visible };
  const commitCity = useCallback((value: CityVisit | null) => { cityRef.current = value; setCity(value); }, []);
  const syncMapChrome = useCallback((hidden: boolean) => {
    chromeHidden.current = hidden;
    if (hidden) {
      root.current?.querySelectorAll<HTMLElement>(mapChromeSelector).forEach(element => {
        if (!element.inert) { element.inert = true; inertChrome.current.add(element); }
      });
    } else {
      inertChrome.current.forEach(element => { element.inert = false; });
      inertChrome.current.clear();
    }
  }, []);
  const paintProgress = useCallback((value: number) => {
    progress.current = value;
    if (!root.current) return;
    root.current.style.setProperty('--city-progress', String(value));
    root.current.dataset.cityProgress = value.toFixed(4);
    root.current.dataset.cityTarget = target.current.toFixed(4);
    const hidden = value >= .5;
    root.current.dataset.mapChromeHidden = String(hidden);
    if (hidden !== chromeHidden.current) syncMapChrome(hidden);
  }, [syncMapChrome]);
  const followProgress = useCallback(() => {
    if (progressFrame.current || motion.current.suspended) return;
    const frame = (now: number) => {
      progressFrame.current = 0;
      if (motion.current.suspended) return;
      const visit = cityRef.current;
      // A decoded image and its first painted frame are both required. A late
      // image catches up from the current dissolve, never from a timed CSS reset.
      const destination = visit?.ready && requestedCity.current?.place.id === visit.place.id ? target.current : 0;
      // The map already eases its camera. Follow that actual zoom directly,
      // reserving a short, bounded catch-up for an image whose first frame is late.
      const chase = catchup.current;
      const elapsed = chase ? Math.min(1, Math.max(0, (now - chase.started) / chase.duration)) : 1;
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const value = motion.current.reducedMotion || !chase || elapsed === 1 ? destination : chase.from + (destination - chase.from) * eased;
      if (elapsed === 1 || motion.current.reducedMotion) catchup.current = null;
      paintProgress(value);
      if (visit) {
        if (value === 0 && destination === 0 && discardAtZero.current) {
          commitCity(null);
          if (visit.source === 'explicit') requestAnimationFrame(() => { if (sceneReturnFocus.current?.isConnected) sceneReturnFocus.current.focus({preventScroll:true}); });
        }
        else if (value === 1 && destination === 1 && visit.phase !== 'leaving' && visit.phase !== 'visible') commitCity({...visit, phase:'visible'});
        else if (value < 1 && visit.phase === 'visible') commitCity({...visit, phase:'preparing'});
      }
      if (catchup.current) progressFrame.current = requestAnimationFrame(frame);
    };
    progressFrame.current = requestAnimationFrame(frame);
  }, [commitCity, paintProgress]);
  const cityProgress = useCallback((value: number) => {
    if (!requestedCity.current || requestedCity.current.source === 'explicit') return;
    const next = Math.max(0, Math.min(1, value)), previous = target.current;
    target.current = next;
    if (catchup.current && next < previous) {
      const remaining = catchup.current.started + catchup.current.duration - performance.now();
      catchup.current = remaining > 0 ? {from:progress.current, started:performance.now(), duration:remaining} : null;
    }
    const visit = cityRef.current;
    // Reversing the map's return ease belongs to the same visit and sky camera.
    if (visit?.phase === 'leaving' && next > previous + .00001) commitCity({...visit, phase:'preparing'});
    paintProgress(progress.current); followProgress();
  }, [commitCity, followProgress, paintProgress]);
  const cancelPreparation = useCallback((duration = 180) => {
    requestId.current++; requestedCity.current = null; discardAtZero.current = true;
    target.current = 0;
    catchup.current = progress.current > 0 ? {from:progress.current, started:performance.now(), duration} : null;
    setPreparing(false); setCityError(false);
    const visit = cityRef.current;
    if (visit) commitCity({...visit, phase:'leaving'});
    paintProgress(progress.current); followProgress();
  }, [commitCity, followProgress, paintProgress]);
  const beginReturn = useCallback(() => {
    setPreparing(false); setCityError(false);
    const visit = cityRef.current;
    // Do not let an abandoned image request reveal a city after the user leaves.
    if (!visit?.ready) cancelPreparation();
    else commitCity({...visit, phase:'leaving'});
  }, [cancelPreparation, commitCity]);
  const retreatToMap = useCallback(() => {
    if (visitSource.current === 'explicit') {
      const waitingForImage = !cityRef.current;
      cancelPreparation(420);
      if (waitingForImage) requestAnimationFrame(() => { if (sceneReturnFocus.current?.isConnected) sceneReturnFocus.current.focus({preventScroll:true}); });
    }
    else { beginReturn(); setResumeZoomOut(value => value + 1); }
  }, [beginReturn, cancelPreparation]);
  const returnWorld = useCallback(() => {
    if (visitSource.current === 'explicit') cancelPreparation(420); else beginReturn();
    setMapReset(value => value + 1);
  }, [beginReturn, cancelPreparation]);
  const prepareVisit = useCallback(async (place: MapPlace, wishes: Idea[], source: VisitSource) => {
    const existing = cityRef.current;
    visitSource.current = source;
    discardAtZero.current = false; setCityError(false);
    if (source === 'explicit') target.current = 1;
    if (existing?.place.id === place.id && existing.source === source) {
      requestedCity.current = {place, source, ticket:existing.ticket};
      if (existing.phase === 'leaving') commitCity({...existing, phase:'preparing'});
      if (source === 'explicit' && existing.ready) catchup.current = {from:progress.current, started:performance.now(), duration:420};
      followProgress(); return;
    }
    if (requestedCity.current?.place.id === place.id && requestedCity.current.source === source) return;
    const ticket = ++requestId.current;
    requestedCity.current = {place, source, ticket}; setPreparing(true);
    try {
      const initialTime = Date.now();
      const initialLight = solarEnvironment(place, new Date(initialTime), 'auto');
      const baseScene = resolveCityScene(place);
      if (source === 'explicit') {
        const image = arrivalArt(baseScene, initialLight.daylight);
        setArrival(value => ({ image, leaving: false, instant: value?.instant && (!value.image || value.image === image) }));
      }
      // The sky code and the chosen city's artwork can load in parallel. Both
      // must be ready before revealing the scene over the interactive globe.
      const [{ default: Sky }, scene] = await Promise.all([
        retryStaticAsset(() => import('./lantern-sky')),
        configuredCityScene(baseScene).then(async scene => {
          if (ticket === requestId.current && requestedCity.current?.ticket === ticket) {
            await prepareSceneLighting(scene, initialLight.daylight);
          }
          return scene;
        }),
      ]);
      if (ticket !== requestId.current || requestedCity.current?.ticket !== ticket) return;
      // A different destination begins over a complete map frame.
      if (cityRef.current?.place.id !== place.id) { catchup.current = null; paintProgress(0); }
      commitCity({Sky, place, scene, source, initialTime, wishIds:new Set(wishes.map(idea => idea.id)), ticket, ready:false, phase:'preparing'});
    } catch {
      if (ticket === requestId.current) { requestedCity.current = null; target.current = 0; setPreparing(false); setCityError(true); paintProgress(progress.current); followProgress(); }
    }
  }, [commitCity, followProgress, paintProgress]);
  useEffect(() => {
    if (cityVisible) {
      clearSceneMist();
      setArrival(value => value && { ...value, leaving: true });
      const timer = setTimeout(() => setArrival(null), 400);
      return () => clearTimeout(timer);
    }
    if (!preparing) {
      clearSceneMist();
      setArrival(null);
    }
  }, [cityVisible, preparing]);
  const approachCity = useCallback((place: MapPlace, wishes: Idea[]) => { void prepareVisit(place, wishes, 'camera'); }, [prepareVisit]);
  const enterPlaceScene = useCallback((place: MapPlace, wishes: Idea[]) => {
    sceneReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void prepareVisit(place, wishes, 'explicit');
  }, [prepareVisit]);
  useEffect(() => {
    // This is an explicit shortcut into the same visit lifecycle, not another
    // scene route. Returning does not reopen it while the query remains present.
    if (!requestedPreview) { previewOpened.current = null; return; }
    if (previewOpened.current === requestedPreview || paused) return;
    // Only catalogued cities with real coordinates may be shortcut destinations.
    // A country ID or arbitrary query never invents a city or its wishes.
    const place = shortcutPlace(requestedPreview);
    if (!place) return;
    previewOpened.current = requestedPreview;
    enterPlaceScene(place, []);
  }, [requestedPreview, paused, enterPlaceScene]);
  // A direct city link need not download a hidden world on a metered link.
  // Start on the first return frame (also on errors), and never tear down a live map.
  useEffect(() => {
    if (mapWanted) return;
    const connection = (navigator as Navigator & { connection?: MapConnection }).connection;
    const staticMap = new URLSearchParams(location.search).get('webgl') === 'off';
    if (shouldStartShortcutMap(city?.phase, preparing, staticMap, connection)) setMapWanted(true);
  }, [mapWanted, city?.phase, preparing]);
  const cancelExplicitOnMapInput = useCallback(() => {
    if (requestedCity.current?.source === 'explicit') { sceneReturnFocus.current = null; cancelPreparation(); }
  }, [cancelPreparation]);
  const enterCity = useCallback((place: MapPlace, wishes: Idea[]) => {
    approachCity(place, wishes);
    cityProgress(1); // Static-map fallback has no camera zoom stream.
  }, [approachCity, cityProgress]);
  const skyReady = useCallback((ticket: number) => {
    cancelAnimationFrame(readyFrame.current);
    readyFrame.current = requestAnimationFrame(() => {
      readyFrame.current = requestAnimationFrame(() => {
        const visit = cityRef.current;
        if (!visit || visit.ticket !== ticket) return;
        if (!visit.ready && target.current > progress.current + .035 && !motion.current.reducedMotion) catchup.current = {from:progress.current, started:performance.now(), duration:visit.source === 'explicit' ? 420 : 240};
        commitCity({...visit, ready:true}); setPreparing(false); followProgress();
      });
    });
  }, [commitCity, followProgress]);
  const skyError = useCallback((ticket: number) => {
    if (cityRef.current?.ticket !== ticket) return;
    cancelPreparation(); setCityError(true);
  }, [cancelPreparation]);
  useEffect(() => {
    if (paused || !visible) {
      cancelAnimationFrame(progressFrame.current); progressFrame.current = 0;
      catchupPausedAt.current ??= performance.now();
    } else {
      if (catchup.current && catchupPausedAt.current !== null) catchup.current.started += performance.now() - Math.max(catchup.current.started, catchupPausedAt.current);
      catchupPausedAt.current = null; followProgress();
    }
  }, [paused, visible, reducedMotion, followProgress]);
  useEffect(() => {
    const element = root.current?.querySelector('.geographic-map-shell'); if (!element) return;
    // Map controls may mount while a city image is entering. Keep newly added
    // invisible controls out of keyboard navigation as well as pointer hit testing.
    const observer = new MutationObserver(() => { if (chromeHidden.current) syncMapChrome(true); });
    observer.observe(element, {childList:true, subtree:true});
    return () => { observer.disconnect(); syncMapChrome(false); };
  }, [syncMapChrome]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const resize = () => setSmall(media.matches); resize(); media.addEventListener('change', resize);
    let intersecting = true;
    const update = () => setVisible(intersecting && document.visibilityState === 'visible');
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; update(); }, { threshold: .04 });
    if (root.current) observer.observe(root.current);
    document.addEventListener('visibilitychange', update); update();
    return () => { observer.disconnect(); media.removeEventListener('change', resize); document.removeEventListener('visibilitychange', update); };
  }, []);
  useEffect(() => { onJourneyChange?.(mapJourney || Boolean(city) || Boolean(arrival)); }, [mapJourney, city, arrival, onJourneyChange]);
  useEffect(() => {
    if (resetKey === priorReset.current) return;
    priorReset.current = resetKey;
    returnWorld();
  }, [resetKey, returnWorld]);
  useEffect(() => () => {
    requestId.current++;
    // A replayed mount (StrictMode) opens a ?city= shortcut again rather than finding it already taken.
    requestedCity.current = null; previewOpened.current = null;
    cancelAnimationFrame(readyFrame.current); readyFrame.current = 0;
    // StrictMode replays effects with the same refs. A cancelled nonzero handle
    // would otherwise make followProgress believe a frame is still scheduled.
    cancelAnimationFrame(progressFrame.current); progressFrame.current = 0;
  }, []);

  return <div ref={root} className="globe-journey continuous-earth" style={{...absolute, isolation:'isolate'}} data-testid="globe" data-renderer={renderer} data-journey={cityVisible ? 'sky' : mapJourney ? 'map' : 'world'} data-still={reducedMotion} data-city-progress={progress.current.toFixed(4)} data-city-target={target.current.toFixed(4)} data-map-chrome-hidden={progress.current >= .5}>
    {/* The globe picture stands in for the loading map; a city visit covers the map, so it waits until the visit ends. */}
    {!arrival && (!city || city.phase === 'leaving') && <EarthFirstFrame className="earth-first-frame" ready={renderer !== 'loading'} alt={t('深空中的地球，亚洲朝向画面')}/>}
    <div className="geographic-map-shell" data-city-visible={cityVisible} inert={Boolean(cityVisible)} aria-hidden={Boolean(cityVisible)} onPointerDownCapture={cancelExplicitOnMapInput} onWheelCapture={cancelExplicitOnMapInput} onKeyDownCapture={event => { if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','+','-'].includes(event.key)) cancelExplicitOnMapInput(); }}>
      {mapWanted && <GeographicMap ideas={ideas} reducedMotion={reducedMotion} paused={paused || !visible || Boolean(cityVisible)} onEnterCity={enterCity} onEnterPlaceScene={enterPlaceScene} onApproachCity={approachCity} onRetreatCity={cancelPreparation} onCityProgress={cityProgress} resumeZoomOutKey={resumeZoomOut} onJourneyChange={setMapJourney} onReady={setRenderer} resetKey={mapReset}/>}
    </div>
    {arrival && <div className="city-arrival" data-leaving={arrival.leaving} data-instant={Boolean(arrival.instant)} data-still={reducedMotion} aria-hidden="true" style={arrival.image ? { '--arrival-image': `url("${arrival.image}")` } as CSSProperties : undefined}><i className="city-arrival-art"/><i className="city-arrival-veil"/><i className="city-arrival-iris"/></div>}
    {city && <div key={city.place.id} className="city-transition-layer" data-phase={city.phase} data-source={city.source} data-testid="city-transition" inert={city.phase !== 'visible'} aria-hidden={city.phase !== 'visible'}>
      <city.Sky ideas={cityIdeas} name={mapPlaceName(city.place,locale,t)} preparedScene={city.scene} place={city.place} cityId={city.place.locationId ?? city.place.id} initialTime={city.initialTime} small={small} reducedMotion={reducedMotion} paused={paused || !visible || city.phase !== 'visible'} onSelect={onSelect} onReady={()=>skyReady(city.ticket)} onError={()=>skyError(city.ticket)} onZoomOut={retreatToMap}/>
      <nav className="journey-navigation" aria-label={t('地理探索路径')}>
        <button className="journey-back" onClick={retreatToMap} disabled={paused} aria-label={t('返回地图')}><ArrowLeft size={16}/>{t('返回地图')}</button>
        <div className="journey-breadcrumbs"><button onClick={returnWorld} disabled={paused} aria-label={t('回到地球')}>{t('地球')}</button>{city.place.level !== 'country' && <><ChevronRight size={11}/><span>{countryNames.of(city.place.country) || city.place.country}</span></>}</div>
      </nav>
    </div>}
    {(preparing || cityError) && <div className="earth-city-status" role="status"><span>{t(preparing ? visitSource.current === 'explicit' ? '正在准备这里的风景' : '正在走近这座城市' : '风景暂未载入，请再试一次')}</span><button onClick={retreatToMap} aria-label={t('关闭')}><X size={15}/></button></div>}
  </div>;
}
