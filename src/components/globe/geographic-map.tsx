'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronRight, Compass, Globe as Globe2, Layers, Map as MapIcon, MapPin, Minus, Plus, Search } from 'lucide-react';
import type { FeatureCollection, Point } from 'geojson';
import type { Map as MapLibreMap, GeoJSONSource, ExpressionSpecification } from 'maplibre-gl';
import type { Idea } from '@/lib/types';
import { fetchStaticAsset, retryStaticAsset } from '@/lib/static-asset';
import { useLocale } from '@/lib/i18n';
import { LANTERN_COLORS, normalizeLanternColor } from '@/lib/lantern-colors';
import { forgetOwnLantern, markOwnLanternFlown, OWN_LANTERN_EVENT, readOwnLantern, type OwnLantern } from '@/lib/own-lantern';
import { prepareSceneLighting } from './scenery-lighting';
import { solarEnvironment } from '@/lib/place-environment';
import { resolveCityScene } from '@/lib/city-scenes';
import { wishesInPlace } from '@/lib/place-wishes';
import { catalogPlace, containsLocation, EMPTY_MAP_COLLECTION, inverseMercatorY, loadCountryIndex, loadCountryMap, loadMapCountries, mapPlaceName, matchMapCity, mercatorY, wishesInCity } from '@/lib/map-geography';
import type { CountryMapData, MapCollection, MapFeature, MapPlace } from '@/lib/map-geography';
import { addDetailStyle, cameraPadding, CITY_APPROACH_ZOOM, CITY_REARM_ZOOM, CITY_RETURN_ZOOM, CITY_SELECTION_ZOOM, fetchDetailStyle, localEarthStyle, OVERVIEW_ZOOM, restoreLocalSurface, revealDetailSurface, WORLD_CENTER, worldZoom } from './map-style';
import { createGlobeSunlight, installGlobeRotation, smallEarthAssets, SUN_DIRECTION } from './globe-lighting';
import { installProjectionTransition } from './projection-transition';
import { CITY_BLEND_END, CITY_BLEND_START, cityBlend, installMapWheel } from './map-motion';
import 'maplibre-gl/dist/maplibre-gl.css';

/** Detail layers fade in from zoom 2.8; start fetching them a little before that. */
const DETAIL_START_ZOOM = 2.4;
import Link from 'next/link';
import { cityIntent, cityIntentHandlers } from '@/lib/city-intent';
import { readSceneView, rememberSceneView, threeDFor } from '@/lib/scene-view';
import './geographic-map.css';

type WishPeek = { x: number; y: number; count: number; place: Idea['location']; text: string; color: string };
/** Hover preview for a light: one representative public wish, or the size of a cluster. */
function peekAt(properties: Record<string, unknown>, ideas: Idea[], point: { x: number; y: number }, preselected = false): WishPeek {
  const count = Number(properties.count ?? properties.point_count ?? 1);
  const here = preselected ? ideas : properties.cluster ? [] : ideas.filter(idea => idea.location?.id === properties.id);
  const best = [...here].sort((a, b) => (b.supports + b.sameNeeds) - (a.supports + a.sameNeeds))[0];
  const body = best ? Array.from(best.body.trim()) : [];
  return { x: point.x, y: point.y, count: here.length || count, place: best?.location ?? null, text: body.length > 46 ? `${body.slice(0, 46).join('')}…` : body.join(''), color: LANTERN_COLORS[normalizeLanternColor(best?.lanternColor)].light[1] };
}

export interface GeographicMapProps {
  ideas: Idea[];
  reducedMotion: boolean;
  paused: boolean;
  onEnterCity: (city: MapPlace, ideas: Idea[]) => void;
  onEnterPlaceScene?: (place: MapPlace, ideas: Idea[]) => void;
  onApproachCity?: (city: MapPlace, ideas: Idea[]) => void;
  onRetreatCity?: () => void;
  onCityProgress?: (progress: number) => void;
  resumeZoomOutKey?: number;
  continuous?: boolean;
  onJourneyChange?: (active: boolean) => void;
  onReady?: (renderer: 'webgl' | 'static') => void;
  resetKey?: number;
  navigationRequest?: { id: number; country?: string; center?: { lat: number; lng: number } };
  initialCountry?: string;
  initialCenter?: { lat: number; lng: number };
  /** Compatibility only. World navigation now stays in this camera and canvas. */
  onBackToGlobe?: () => void;
}
const EMPTY_DATA: CountryMapData = { regions: EMPTY_MAP_COLLECTION, cities: [] };
const longitudeNear = (lng: number, reference: number) => lng + 360 * Math.round((reference - lng) / 360);
function setData(map: MapLibreMap, id: string, data: GeoJSON.GeoJSON) { (map.getSource(id) as GeoJSONSource | undefined)?.setData(data); }
function fitPlace(map: MapLibreMap, place: MapPlace, reduced: boolean) {
  const duration = reduced ? 0 : 850;
  const lng = longitudeNear(place.lng, map.getCenter().lng), shift = lng - place.lng;
  if (place.level === 'city') { map.easeTo({ center: [lng, place.lat], zoom: CITY_SELECTION_ZOOM, padding: { top: 90, bottom: 120, left: 0, right: 0 }, pitch: 0, bearing: 0, duration }); return; }
  const bounds = place.bounds;
  if (bounds && bounds[2] - bounds[0] < 125 && bounds[3] - bounds[1] < 100) {
    const small = map.getContainer().clientWidth < 768;
    map.fitBounds([[bounds[0] + shift, bounds[1]], [bounds[2] + shift, bounds[3]]], { absolutePadding: true, linear: true, padding: { top: small ? 155 : 135, bottom: small ? 160 : 95, left: small ? 30 : 75, right: small ? 30 : 75 }, duration, maxZoom: place.level === 'region' ? 9 : 6.7 });
  } else map.easeTo({ center: [lng, place.lat], zoom: place.level === 'region' ? 5.8 : 3.5, padding: 0, duration });
}

export default function GeographicMap({ initialCountry, initialCenter, ideas, reducedMotion, paused, onEnterCity, onEnterPlaceScene, onApproachCity, onRetreatCity, onCityProgress, resumeZoomOutKey = 0, onJourneyChange, onReady, resetKey = 0, navigationRequest }: GeographicMapProps) {
  const { locale, t, localizePlace } = useLocale();
  const container = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const applyingRotation = useRef(false);
  const map = useRef<MapLibreMap | null>(null);
  const projectionMotion = useRef<ReturnType<typeof installProjectionTransition> | null>(null);
  const projectionTarget = useRef<'globe' | 'mercator'>('globe');
  const [countries, setCountries] = useState<MapCollection>(EMPTY_MAP_COLLECTION);
  const [index, setIndex] = useState<MapPlace[]>([]);
  const [countryCode, setCountryCode] = useState(initialCountry);
  const [data, setCountryData] = useState<CountryMapData>(EMPTY_DATA);
  const [region, setRegion] = useState<MapPlace>();
  const [city, setCity] = useState<MapPlace>();
  const [query, setQuery] = useState('');
  const [browse, setBrowse] = useState(false);
  const [explicitExploration, setExplicitExploration] = useState(false);
  const [worldError, setWorldError] = useState(false);
  const [countryError, setCountryError] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [projection, setProjection] = useState<'globe' | 'mercator'>('globe');
  const [ready, setReady] = useState(false);
  const [earthReady, setEarthReady] = useState(false);
  const [details, setDetails] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [zoom, setZoom] = useState(() => worldZoom(1200));
  useLayoutEffect(() => { setZoom(worldZoom(container.current?.clientWidth || window.innerWidth)); }, []);
  const [center, setCenter] = useState(initialCenter ?? { lat: WORLD_CENTER[1], lng: WORLD_CENTER[0] });
  const [hoverName, setHoverName] = useState('');
  const [wishPeek, setWishPeek] = useState<WishPeek | null>(null);
  const peekCluster = useRef<number | null>(null);
  const [ownLantern, setOwnLantern] = useState<OwnLantern | null>(null);
  const [ownNotice, setOwnNotice] = useState<string | null>(null);
  const ownMarker = useRef<{ remove: () => void } | null>(null);
  const [sourceNames, setSourceNames] = useState<Record<string, MapPlace['names']>>({});
  const [retry, setRetry] = useState(0);
  const overview = zoom <= OVERVIEW_ZOOM && !explicitExploration;
  const country = index.find(place => place.country === countryCode);
  const current = overview ? undefined : city ?? region ?? country;
  const name = useCallback((place: MapPlace) => mapPlaceName({ ...place, names: { ...place.names, ...sourceNames[place.id] } }, locale, t), [locale, t, sourceNames]);
  const cityIdeas = useMemo(() => city ? wishesInCity(city, ideas) : [], [city, ideas]);
  const latest = useRef({ countries, data, country, region, city, ideas, locale, name, paused, reducedMotion, onReady, onJourneyChange, onApproachCity, onRetreatCity, onCityProgress, explicitExploration, fallback, earthReady, browse, hoverName });
  latest.current = { countries, data, country, region, city, ideas, locale, name, paused, reducedMotion, onReady, onJourneyChange, onApproachCity, onRetreatCity, onCityProgress, explicitExploration, fallback, earthReady, browse, hoverName };
  const svgGesture = useRef({ active: false, moved: false, resumeAfter: 0 });
  const activateStatic = useCallback(() => {
    if (latest.current.fallback) return;
    latest.current.fallback = true;
    setFallback(true); setReady(true); setDetails('unavailable');
  }, []);
  const revealStatic = useCallback(() => {
    if (latest.current.fallback) latest.current.onReady?.('static');
  }, []);
  const staticInput = useCallback(() => {
    if (latest.current.paused || (latest.current.earthReady && !latest.current.fallback)) return;
    activateStatic();
    svgGesture.current.moved = true;
    svgGesture.current.resumeAfter = performance.now() + 280;
  }, [activateStatic]);
  const explicitTarget = useRef<string | null>(null);
  // Cluster expansion runs in the map worker. A newer click, gesture or menu
  // selection must win if an earlier worker response arrives after it.
  const navigationVersion = useRef(0);
  const userZoomIntent = useRef(0);
  const fallbackView = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const rememberFallbackView = useCallback((position: { lat: number; lng: number }, level: number) => {
    const valid = { lng: ((position.lng + 180) % 360 + 360) % 360 - 180, lat: Math.max(-85.05112878, Math.min(85.05112878, position.lat)) };
    fallbackView.current = { center: [valid.lng, valid.lat], zoom: level };
    setCenter(valid);
  }, []);
  const changeProjection = useCallback((next: 'globe' | 'mercator') => {
    if (latest.current.paused || !map.current || fallback) return;
    navigationVersion.current++;
    projectionTarget.current = next;
    projectionMotion.current?.set(next, latest.current.reducedMotion);
    setProjection(next);
  }, [fallback]);
  useEffect(() => { if (reducedMotion) projectionMotion.current?.set(projection, true); }, [reducedMotion, projection, ready]);
  const approach = useRef({ activeCity: null as string | null, armed: true, blockedUntil: 0, peakZoom: 0 });
  const cancelApproach = useCallback(() => {
    if (!approach.current.activeCity) return;
    approach.current.activeCity = null;
    approach.current.armed = false;
    map.current?.setMaxZoom(18);
    latest.current.onCityProgress?.(0);
    latest.current.onRetreatCity?.();
  }, []);
  const reportCityProgress = useCallback((level: number) => {
    if (approach.current.activeCity) {
      latest.current.onCityProgress?.(latest.current.reducedMotion ? (level >= CITY_APPROACH_ZOOM ? 1 : 0) : cityBlend(level));
      if (level < CITY_BLEND_START - .08) cancelApproach();
    }
    // The return camera can land below the rearm boundary in a single reduced-
    // motion frame. Rearm there, not only on a later user zoom that may skip it.
    if (level <= CITY_REARM_ZOOM) approach.current.armed = true;
  }, [cancelApproach]);
  const inspectUserZoom = useCallback((level: number, previous: number, position: { lat: number; lng: number }) => {
    const state = latest.current, gate = approach.current;
    if (state.paused) return;
    if (gate.activeCity) return;
    if (performance.now() < gate.blockedUntil) return;
    if (level <= CITY_REARM_ZOOM) gate.armed = true;
    if (!gate.armed || !state.onApproachCity || level < (state.reducedMotion ? CITY_APPROACH_ZOOM : CITY_BLEND_START) || level <= previous + .0001) return;
    // A real known city must be near the camera; a street elsewhere does not
    // acquire an invented destination just because the camera is close enough.
    const distance = (place: MapPlace) => Math.hypot((place.lat - position.lat) * 111, (longitudeNear(place.lng, position.lng) - position.lng) * Math.cos(position.lat * Math.PI / 180) * 111);
    const nearby = state.city && distance(state.city) <= 8 ? state.city : state.data.cities.map(place => ({ place, distance: distance(place) })).filter(item => item.distance <= 8).sort((a, b) => a.distance - b.distance)[0]?.place;
    if (!nearby) return;
    gate.activeCity = nearby.id; gate.armed = false; gate.peakZoom = level;
    if (!state.fallback) map.current?.setMaxZoom(CITY_BLEND_END);
    setCity(nearby);
    state.onApproachCity(nearby, wishesInCity(nearby, state.ideas));
    reportCityProgress(level);
  }, [reportCityProgress]);

  const choose = useCallback((place: MapPlace, focus?: { center: [number, number]; zoom: number }) => {
    if (latest.current.paused) return;
    navigationVersion.current++;
    if (focus) map.current?.stop();
    cancelApproach(); approach.current.armed = true; userZoomIntent.current = 0;
    setQuery(''); setBrowse(false); setHoverName(''); setExplicitExploration(true);
    latest.current.explicitExploration = true;
    explicitTarget.current = place.id;
    if (place.level === 'country') { setCountryCode(place.country); setRegion(undefined); setCity(undefined); }
    else if (place.level === 'region') { setCountryCode(place.country); setRegion(place); setCity(undefined); }
    else {
      setCountryCode(place.country);
      setCity({ ...place, names: { ...place.names, ...sourceNames[place.id] } });
      setRegion(latest.current.data.regions.features.find(feature => feature.properties.id === place.regionId)?.properties);
      void prepareSceneLighting(resolveCityScene(place), solarEnvironment(place).daylight).catch(() => {});
    }
    if (map.current && !latest.current.fallback && latest.current.earthReady) {
      if (focus) map.current.easeTo({ center: focus.center, zoom: Math.max(map.current.getZoom(), focus.zoom), padding: 0, duration: latest.current.reducedMotion ? 0 : 800 });
      else fitPlace(map.current, place, latest.current.reducedMotion);
    }
    else {
      staticInput();
      const level = focus?.zoom ?? (place.level === 'country' ? 3.5 : place.level === 'region' ? 6 : CITY_SELECTION_ZOOM);
      // Record explicit intent before React commits the new SVG selection.
      rememberFallbackView({ lat: focus?.center[1] ?? place.lat, lng: focus?.center[0] ?? place.lng }, level);
      setZoom(level);
    }
  }, [sourceNames, cancelApproach, rememberFallbackView, staticInput]);
  const chooseRef = useRef(choose); chooseRef.current = choose;
  const world = useCallback(() => {
    navigationVersion.current++;
    approach.current.armed = true; userZoomIntent.current = 0;
    latest.current.explicitExploration = false;
    setCountryCode(undefined); setRegion(undefined); setCity(undefined); setCountryData(EMPTY_DATA); setQuery(''); setBrowse(false); setHoverName(''); setExplicitExploration(false); explicitTarget.current = null;
    const instance = map.current;
    projectionTarget.current = 'globe';
    if (instance && !fallback) { projectionMotion.current?.set('globe', latest.current.reducedMotion, { camera: false }); setProjection('globe'); const width = instance.getContainer().clientWidth; const level = worldZoom(width); instance.easeTo({ zoom: level, bearing: 0, pitch: 0, padding: cameraPadding(width, level), duration: latest.current.reducedMotion ? 0 : 1900, easing: t => t * t * (3 - 2 * t) }, { planetProjectionCamera: true }); }
    else { cancelApproach(); const level = worldZoom(container.current?.clientWidth ?? 1200); rememberFallbackView({ lat: WORLD_CENTER[1], lng: WORLD_CENTER[0] }, level); setZoom(level); }
  }, [fallback, cancelApproach, rememberFallbackView]);

  useEffect(() => {
    let active = true;
    setWorldError(false);
    // The small search index is useful even if the polygon download stalls.
    const failed = () => { if (active) setWorldError(true); };
    void loadCountryIndex().then(places => { if (active) setIndex(places); }, failed);
    void loadMapCountries().then(shapes => { if (active) setCountries(shapes); }, failed);
    return () => { active = false; };
  }, [retry]);
  useEffect(() => { let active = true; setCountryData(EMPTY_DATA); setCountryError(false); if (countryCode) loadCountryMap(countryCode).then(value => { if (active) setCountryData(value); }).catch(() => { if (active) setCountryError(true); }); return () => { active = false; }; }, [countryCode, retry]);
  useEffect(() => { onJourneyChange?.(!overview); }, [overview, onJourneyChange]);
  const priorReset = useRef(resetKey);
  useEffect(() => { if (priorReset.current !== resetKey) { priorReset.current = resetKey; world(); } }, [resetKey, world]);
  const appliedNavigation = useRef<number | string | undefined>(undefined);
  useEffect(() => {
    const request = navigationRequest ?? (initialCountry ? { id: `initial-${initialCountry}`, country: initialCountry, center: initialCenter } : undefined);
    if (!request || !ready || appliedNavigation.current === request.id) return;
    if (request.country) {
      const place = index.find(item => item.country === request.country);
      if (!place) return;
      appliedNavigation.current = request.id; choose(place);
    } else { appliedNavigation.current = request.id; navigationVersion.current++; if (request.center && map.current) map.current.easeTo({ center: [request.center.lng, request.center.lat], zoom: 4, padding: 0, duration: reducedMotion ? 0 : 800 }); else world(); }
  }, [navigationRequest, initialCountry, initialCenter, index, ready, reducedMotion, choose, world]);

  const readCamera = useCallback((infer: boolean) => {
    // Idle rotation belongs to the map camera. Do not commit React state or
    // infer a new selected country for each background animation frame.
    if (applyingRotation.current || latest.current.fallback) return;
    const instance = map.current; if (!instance) return;
    const level = instance.getZoom(), position = instance.getCenter();
    setZoom(level); setCenter({ lat: position.lat, lng: position.lng });
    if (!infer || latest.current.paused) return;
    if (explicitTarget.current) { explicitTarget.current = null; return; }
    if (level <= OVERVIEW_ZOOM) { if (!latest.current.explicitExploration) { setCountryCode(undefined); setRegion(undefined); setCity(undefined); } return; }
    const state = latest.current;
    const nation = state.countries.features.find(feature => containsLocation(feature, position.lat, position.lng))?.properties;
    if (!nation) return;
    if (nation.country !== state.country?.country) { setCountryCode(nation.country); setRegion(undefined); setCity(undefined); return; }
    const area = level >= 5 ? state.data.regions.features.find(feature => containsLocation(feature, position.lat, position.lng))?.properties : undefined;
    setRegion(previous => previous?.id === area?.id ? previous : area);
    const near = level >= 9 ? state.data.cities.map(place => ({ place, distance: Math.hypot((place.lat - position.lat) * 111, (longitudeNear(place.lng, position.lng) - position.lng) * Math.cos(position.lat * Math.PI / 180) * 111) })).filter(item => item.distance < (level > 11 ? 12 : 18)).sort((a, b) => a.distance - b.distance)[0]?.place : undefined;
    setCity(previous => previous?.id === near?.id ? previous : near);
  }, []);

  useEffect(() => {
    let disposed = false, resize: ResizeObserver | undefined, detailTimer: ReturnType<typeof setTimeout> | undefined, earthTimer: ReturnType<typeof setTimeout> | undefined, wheelElement: HTMLElement | undefined, stopRotation: (() => void) | undefined, stopWheel: (() => void) | undefined;
    const remote = new AbortController();
    // MapLibre's camera forwarding can omit originalEvent. Observe native input
    // too, while explicit navigation always clears this short intent window.
    const pinchIntent = (event: TouchEvent) => { if (!latest.current.paused && event.touches.length >= 2) { navigationVersion.current++; userZoomIntent.current = performance.now() + 900; } };
    const keyboardIntent = (event: KeyboardEvent) => { if (!latest.current.paused && ['+', '-', '=', '_'].includes(event.key)) { navigationVersion.current++; userZoomIntent.current = performance.now() + 900; } };
    let settleTimer: ReturnType<typeof setTimeout> | undefined, gestureTimer: ReturnType<typeof setTimeout> | undefined;
    const staticReady = () => { if (!disposed) activateStatic(); };
    if (new URLSearchParams(location.search).get('webgl') === 'off') { staticReady(); return; }
    // Start before the library request. A stalled chunk must not leave the
    // first-frame picture as the only map a visitor can see.
    earthTimer = setTimeout(staticReady, 1600);
    void (async () => {
      try {
        const gl = await retryStaticAsset(() => import('maplibre-gl'), { signal: remote.signal });
        if (disposed || !container.current) return;
        gl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());
        const width = container.current.clientWidth;
        // Keep MapLibre's own tile scheduler and cancellation. Only the local
        // NASA raster is retried, using exactly the same browser cache keys.
        gl.addProtocol('planet-earth', async ({ url }, { signal }) => {
          const path = url.slice('planet-earth://'.length);
          if (!/^\/assets\/earth-tiles\/\d+\/\d+\/\d+\.webp$/.test(path)) throw new Error('Invalid Earth tile');
          return fetchStaticAsset(path, async response => ({
            data: await response.arrayBuffer(), cacheControl: response.headers.get('cache-control') ?? undefined,
          }), { signal, timeoutMs: 8500 });
        });
        const style = localEarthStyle();
        const raster = style.sources['earth-surface'];
        if (raster.type === 'raster') raster.tiles = raster.tiles?.map(path => `planet-earth://${path}`);
        // Mercator wraps at the dateline so zooming out or panning never exposes
        // an empty side of the canvas. Native globe rendering remains one sphere.
        const instance = new gl.Map({ container: container.current, style, center: initialCenter ? [initialCenter.lng, initialCenter.lat] : WORLD_CENTER, zoom: worldZoom(width), minZoom: .2, maxZoom: 18, maxPitch: 60, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: true, fadeDuration: reducedMotion ? 0 : 180, maxTileCacheSize: 100, cancelPendingTileRequestsWhileZooming: false });
        map.current = instance; instance.setPadding(cameraPadding(width, worldZoom(width)));
        wheelElement = instance.getCanvasContainer();
        stopWheel = installMapWheel(instance, {
          paused: () => latest.current.paused || latest.current.fallback || !latest.current.earthReady,
          reduced: () => latest.current.reducedMotion,
          onIntent: () => { navigationVersion.current++; userZoomIntent.current = performance.now() + 900; settled = true; announceWebgl(); },
        });
        wheelElement.addEventListener('touchstart', pinchIntent, { passive: true });
        wheelElement.addEventListener('touchmove', pinchIntent, { passive: true });
        wheelElement.addEventListener('keydown', keyboardIntent);
        instance.addControl(new gl.AttributionControl({ compact: true, customAttribution: '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>' }), 'bottom-right');
        // Keep the native, expandable credits from covering the mobile footer.
        if (width < 768) {
          const credits = container.current.querySelector('details.maplibregl-ctrl-attrib');
          credits?.classList.remove('maplibregl-compact-show');
          credits?.removeAttribute('open');
        }
        instance.addControl(new gl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-left');
        let enhanced = false, currentDetailSurface = false, startedRemote = false, adjustingPadding = false, paintedEarth = false;
        // Give the decorative layers a short head start, never block input on them.
        let sunTextures = false, settled = false, announcedWebgl = false, failedSurface = false;
        const announceWebgl = () => {
          if (announcedWebgl || disposed || !paintedEarth || !(sunTextures || settled)) return;
          announcedWebgl = true; clearTimeout(settleTimer);
          if (root.current) root.current.dataset.firstFrame = 'ready';
          latest.current.onReady?.('webgl');
        };
        const enhance = async () => {
          if (startedRemote || disposed) return; startedRemote = true;
          detailTimer = setTimeout(() => { if (!disposed && !enhanced) { remote.abort(); setDetails('unavailable'); } }, 8500);
          try { const style = await fetchDetailStyle(remote.signal); if (disposed || remote.signal.aborted) return; addDetailStyle(instance, style); }
          catch { if (!disposed) setDetails('unavailable'); }
        };
        instance.on('style.load', () => {
          if (disposed) return;
          const mode = projectionMotion.current?.mode() ?? projectionTarget.current;
          projectionMotion.current?.destroy();
          projectionMotion.current = installProjectionTransition(instance, root.current!, {
            padding: level => cameraPadding(instance.getContainer().clientWidth, level),
            overviewZoom: () => worldZoom(instance.getContainer().clientWidth),
            onModeChange: next => { projectionTarget.current = next; setProjection(next); },
            paused: latest.current.paused,
          });
          projectionMotion.current.set(mode, true);
          // Install the light before earthReady removes the initial preview.
          // Interactive lights are deliberately above this custom sphere layer.
          if (!instance.getLayer('planet-sunlight')) instance.addLayer(createGlobeSunlight(active => { if (root.current) root.current.dataset.sunlight = active ? 'active' : 'off'; }, () => { sunTextures = true; announceWebgl(); }), 'planet-city-dot');
          setReady(true); readCamera(false);
        });
        stopRotation = installGlobeRotation(instance, root.current!, {
          enabled: () => {
            const state = latest.current;
            return !disposed && state.earthReady && !state.paused && !state.reducedMotion && !state.fallback && !state.explicitExploration && !state.browse && !state.hoverName && instance.getCanvas().style.cursor !== 'pointer' && instance.getZoom() <= OVERVIEW_ZOOM && projectionMotion.current?.mode() === 'globe' && !projectionMotion.current.transitioning();
          },
          beforeMove: () => { applyingRotation.current = true; },
          afterMove: () => { applyingRotation.current = false; },
          onState: state => { if (root.current) root.current.dataset.rotation = state; },
          onCamera: (lat, lng) => { if (root.current) { root.current.dataset.centerLat = lat.toFixed(6); root.current.dataset.centerLng = lng.toFixed(6); } },
        });
        let lastAlignedView: typeof fallbackView.current;
        instance.on('render', () => {
          if (disposed || paintedEarth || failedSurface || !instance.getSource('earth-surface') || !instance.isSourceLoaded('earth-surface')) return;
          const gesture = svgGesture.current;
          if (gesture.active || performance.now() < gesture.resumeAfter) {
            // Never remove the SVG in the middle of a captured pointer or wheel gesture.
            if (!gestureTimer) gestureTimer = setTimeout(() => { gestureTimer = undefined; if (!disposed) instance.triggerRepaint(); }, 150);
            return;
          }
          const savedView = gesture.moved ? fallbackView.current : null;
          if (savedView) {
            if (gesture.moved && projectionTarget.current !== 'mercator') {
              projectionTarget.current = 'mercator';
              projectionMotion.current?.set('mercator', true);
              setProjection('mercator');
              instance.triggerRepaint();
              return;
            }
            const position = instance.getCenter(), padding = instance.getPadding();
            const desired = cameraPadding(instance.getContainer().clientWidth, savedView.zoom);
            const longitudeDelta = ((position.lng - savedView.center[0] + 180) % 360 + 360) % 360 - 180;
            // Mercator clamps the camera near the poles. Accept that constraint
            // after one jump per saved pose instead of retrying on every frame.
            if (lastAlignedView !== savedView && (Math.abs(longitudeDelta) > .000001 || Math.abs(position.lat - savedView.center[1]) > .000001 || Math.abs(instance.getZoom() - savedView.zoom) > .001 || Math.abs((padding.left ?? 0) - desired.left) + Math.abs((padding.top ?? 0) - desired.top) + Math.abs((padding.bottom ?? 0) - desired.bottom) > .1)) {
              // The SVG may have moved while NASA tiles were pending. Align the
              // hidden camera before revealing it; moveend must retain the latest
              // explicit city, and this programmatic recovery is not a wheel gesture.
              userZoomIntent.current = 0;
              const target = explicitTarget.current ?? (latest.current.city ?? latest.current.region ?? latest.current.country)?.id ?? 'fallback-recovery';
              explicitTarget.current = target;
              instance.stop(); explicitTarget.current = target;
              lastAlignedView = savedView;
              instance.jumpTo({ center: savedView.center, zoom: savedView.zoom, padding: desired });
              return; // Wait for the destination viewport's local tiles to render.
            }
          }
          fallbackView.current = null;
          paintedEarth = true;
          // A slow local tile must not permanently downgrade a capable device.
          settled = latest.current.fallback;
          latest.current.fallback = false;
          if (settled) readCamera(false);
          setFallback(false); setEarthReady(true); clearTimeout(earthTimer);
          settleTimer = setTimeout(() => { settled = true; announceWebgl(); }, 550);
          announceWebgl();
          if (instance.getZoom() > DETAIL_START_ZOOM) void enhance();
        });
        // Street detail only shows once zoomed past the world view, so its ~5 MB of tiles waits until then.
        instance.on('zoom', () => { if (paintedEarth && instance.getZoom() > DETAIL_START_ZOOM) void enhance(); });
        instance.on('sourcedata', event => {
          if (disposed || event.sourceId !== 'openmaptiles' || !event.isSourceLoaded || !instance.getSource('openmaptiles')) return;
          if (instance.querySourceFeatures('openmaptiles', { sourceLayer: 'water' }).length || instance.querySourceFeatures('openmaptiles', { sourceLayer: 'place' }).length) {
            if (!currentDetailSurface) { currentDetailSurface = true; revealDetailSurface(instance); }
            if (!enhanced) { enhanced = true; clearTimeout(detailTimer); }
            setDetails('ready');
            const updates: Record<string, MapPlace['names']> = {};
            for (const feature of instance.querySourceFeatures('openmaptiles', { sourceLayer: 'place' })) {
              if (feature.geometry.type !== 'Point') continue;
              const [lng, lat] = feature.geometry.coordinates; const props = feature.properties;
              const known = matchMapCity(latest.current.data.cities, props, lat, lng, latest.current.country?.country); if (!known) continue;
              const zh = props['name:zh-Hans'] || props['name:zh'] || props.name_zh, ja = props['name:ja'] || props.name_ja;
              if (zh || ja) updates[known.id] = { ...(zh ? { 'zh-CN': String(zh), 'zh-TW': String(props['name:zh-Hant'] || zh) } : {}), ...(ja ? { ja: String(ja) } : {}) };
            }
            if (Object.keys(updates).length) setSourceNames(previous => { const next = { ...previous }; let changed = false; for (const [id, names] of Object.entries(updates)) if (JSON.stringify(previous[id]) !== JSON.stringify(names)) { next[id] = names; changed = true; } return changed ? next : previous; });
          }
        });
        instance.on('sourcedataloading', event => {
          if (disposed || event.sourceId !== 'openmaptiles') return;
          if (currentDetailSurface) { currentDetailSurface = false; restoreLocalSurface(instance); }
          if (enhanced) setDetails('loading');
        });
        instance.on('move', () => readCamera(false));
        instance.on('movestart', event => {
          if (event.originalEvent) { navigationVersion.current++; explicitTarget.current = null; }
          if (paintedEarth) { settled = true; announceWebgl(); }
        });
        instance.on('moveend', () => readCamera(true));
        // Padding is a camera animation, never a resize or replacement canvas. Wait
        // for native wheel/pinch to finish so a padding update cannot interrupt it.
        let userZoomStart: number | undefined, lastZoom = instance.getZoom();
        instance.on('zoomstart', event => { lastZoom = instance.getZoom(); if (event.originalEvent || (event as { planetUserZoom?: boolean }).planetUserZoom || performance.now() < userZoomIntent.current) userZoomStart = lastZoom; });
        instance.on('zoom', event => {
          const level = instance.getZoom(), previous = lastZoom; lastZoom = level;
          if (event.originalEvent || (event as { planetUserZoom?: boolean }).planetUserZoom || performance.now() < userZoomIntent.current) inspectUserZoom(level, previous, instance.getCenter());
          reportCityProgress(level);
        });
        instance.on('zoomend', event => {
          const hadUserZoom = userZoomStart !== undefined;
          if (userZoomStart !== undefined && instance.getZoom() < userZoomStart - .05 && instance.getZoom() <= OVERVIEW_ZOOM) { setExplicitExploration(false); setCountryCode(undefined); setRegion(undefined); setCity(undefined); }
          userZoomStart = undefined;
          if (!hadUserZoom || (event as { planetUserZoom?: boolean }).planetUserZoom || adjustingPadding || latest.current.paused) return;
          const desired = cameraPadding(instance.getContainer().clientWidth, instance.getZoom()); const prior = instance.getPadding();
          if (Math.abs((prior.left ?? 0) - desired.left) + Math.abs((prior.top ?? 0) - desired.top) + Math.abs((prior.bottom ?? 0) - desired.bottom) < 2) return;
          adjustingPadding = true;
          instance.easeTo({ padding: desired, duration: latest.current.reducedMotion ? 0 : 650 });
          instance.once('moveend', () => { adjustingPadding = false; });
        });
        instance.on('error', event => {
          if (disposed) return;
          const sourceId = (event as { sourceId?: string }).sourceId;
          if (sourceId === 'earth-surface') { failedSurface = true; staticReady(); return; }
          if (/webgl|context/i.test(event.error?.message ?? '')) { staticReady(); return; }
          if (sourceId !== 'planet-terrain' && /fetch|network|failed|404|403|CORS/i.test(event.error?.message ?? '')) setDetails('unavailable');
        });
        instance.on('webglcontextlost', () => { projectionMotion.current?.destroy(); projectionMotion.current = null; paintedEarth = false; announcedWebgl = false; staticReady(); });
        instance.on('click', event => {
          const state = latest.current; if (state.paused) return;
          const version = ++navigationVersion.current;
          const hits = instance.queryRenderedFeatures(event.point);
          // Give small light cores a 44px touch target without adding fake dots.
          // Query only rendered lights: native globe occlusion still hides the back.
          const wishHits = instance.queryRenderedFeatures([[event.point.x - 22, event.point.y - 22], [event.point.x + 22, event.point.y + 22]], { layers: ['planet-wish-dot'] });
          const wish = wishHits.filter(feature => feature.geometry.type === 'Point').map(feature => {
            const [lng, lat] = (feature.geometry as Point).coordinates;
            const point = instance.project([longitudeNear(lng, event.lngLat.lng), lat]);
            return { feature, distance: Math.hypot(point.x - event.point.x, point.y - event.point.y) };
          }).filter(item => item.distance <= 22).sort((a, b) => a.distance - b.distance)[0]?.feature;
          if (wish && wish.geometry.type === 'Point') {
            const [canonicalLng, lat] = wish.geometry.coordinates;
            const lng = longitudeNear(canonicalLng, event.lngLat.lng), startZoom = instance.getZoom();
            const source = instance.getSource('planet-wishes') as GeoJSONSource | undefined;
            void (async () => {
              // A geographic cluster is not a country selection. Expansion zoom
              // reveals its children around the actual clicked center, even when
              // the camera is already much closer than a country's fitted bounds.
              let expansion = startZoom + 1.5;
              if (wish.properties.cluster && source) {
                try { expansion = await source.getClusterExpansionZoom(Number(wish.properties.cluster_id)); }
                catch { /* A refreshed worker index can invalidate an old cluster. */ }
              }
              if (disposed || version !== navigationVersion.current || map.current !== instance || latest.current.paused || source !== instance.getSource('planet-wishes')) return;
              const location = !wish.properties.cluster ? latest.current.ideas.find(idea => idea.location?.id === wish.properties.id)?.location : undefined;
              const knownCity = location?.level === 'city' ? latest.current.data.cities.find(place => place.locationId === location.id || place.id === location.id) ?? { ...location, nameEn: location.name, locationId: location.id } as MapPlace : undefined;
              const target = Math.max(startZoom, instance.getZoom()) + 1.5;
              const focus = { center: [lng, lat] as [number, number], zoom: Math.min(instance.getMaxZoom(), Math.max(target, expansion, knownCity ? CITY_SELECTION_ZOOM : 0)) };
              const area = focus.zoom >= 5 ? latest.current.data.regions.features.find(feature => containsLocation(feature, lat, lng))?.properties : undefined;
              const nation = latest.current.countries.features.find(feature => containsLocation(feature, lat, lng))?.properties;
              if (knownCity || area || nation) chooseRef.current((knownCity ?? area ?? nation)!, focus);
              else {
                cancelApproach(); userZoomIntent.current = 0;
                instance.easeTo({ ...focus, padding: 0, duration: latest.current.reducedMotion ? 0 : 800 });
              }
            })();
            return;
          }
          const localCity = hits.find(feature => feature.layer.id === 'planet-city-dot' || feature.layer.id === 'planet-city-name');
          if (localCity) { const found = state.data.cities.find(place => place.id === localCity.properties.id); if (found) { chooseRef.current(found); return; } }
          const osm = hits.find(feature => feature.sourceLayer === 'place' && ['city', 'town', 'village'].includes(String(feature.properties.class)) && feature.geometry.type === 'Point');
          if (osm && osm.geometry.type === 'Point' && instance.getZoom() >= 5) {
            const [lng, lat] = osm.geometry.coordinates, props = osm.properties;
            const known = matchMapCity(state.data.cities, props, lat, lng, state.country?.country); if (known) { chooseRef.current(known); return; }
            const nation = state.countries.features.find(feature => containsLocation(feature, lat, lng))?.properties;
            if (nation) {
              const zhName = props['name:zh-Hans'] || props['name:zh'] || props.name_zh;
              const rawName = String(zhName || props.name || props['name:en'] || props.name_en || '');
              const picked: MapPlace = { id: `osm:${osm.id ?? `${lng.toFixed(5)}:${lat.toFixed(5)}`}`, name: rawName, nameEn: String(props['name:en'] || props.name_en || props.name || rawName), names: { 'zh-CN': zhName, 'zh-TW': props['name:zh-Hant'] || zhName, ja: props['name:ja'] || props.name_ja }, country: nation.country, level: 'city', lat, lng, source: 'openstreetmap' };
              picked.locationId = catalogPlace(picked)?.id; chooseRef.current(picked); return;
            }
          }
          const area = instance.getZoom() >= 4 ? state.data.regions.features.find(feature => containsLocation(feature, event.lngLat.lat, event.lngLat.lng))?.properties : undefined;
          if (area) { chooseRef.current(area); return; }
          const nation = state.countries.features.find(feature => containsLocation(feature, event.lngLat.lat, event.lngLat.lng))?.properties;
          if (nation) chooseRef.current(nation);
          else instance.easeTo({ center: event.lngLat, zoom: Math.min(18, instance.getZoom() + 1), padding: 0, duration: state.reducedMotion ? 0 : 700 });
        });
        instance.on('mousemove', event => {
          if (latest.current.paused) return;
          const hit = instance.queryRenderedFeatures(event.point).find(feature => ['planet-city-dot', 'planet-city-name', 'planet-wish-dot', 'planet-wish-glow', 'planet-wish-halo'].includes(feature.layer.id));
          const place = latest.current.data.cities.find(item => item.id === hit?.properties.id);
          // Only the visible core and inner glow count; the wide faint halo never opens a card on its own.
          const peek = hit && (hit.layer.id === 'planet-wish-dot' || hit.layer.id === 'planet-wish-glow') ? peekAt(hit.properties, latest.current.ideas, event.point) : null;
          const target = place?.locationId ?? (peek?.place?.level === 'city' ? peek.place.id : '');
          cityIntent.request(target, false, () =>
            !disposed && !latest.current.paused && !instance.isMoving() && readSceneView() === '3d');
          setWishPeek(peek); setHoverName(peek ? peek.place?.name || ' ' : place ? latest.current.name(place) : ''); instance.getCanvas().style.cursor = hit ? 'pointer' : 'grab';
          if (peek && hit?.properties.cluster) {
            // Show a real wish from inside the cluster once its leaves resolve; ignore if the pointer moved on.
            const clusterId = Number(hit.properties.cluster_id), source = instance.getSource('planet-wishes') as GeoJSONSource | undefined;
            peekCluster.current = clusterId;
            void source?.getClusterLeaves(clusterId, 50, 0).then(leaves => {
              if (peekCluster.current !== clusterId) return;
              const ids = new Set(leaves.map(leaf => leaf.properties?.id));
              const detail = peekAt({ id: '' }, latest.current.ideas.filter(idea => ids.has(idea.location?.id)), event.point, true);
              setWishPeek(current => current && { ...detail, place: null, x: current.x, y: current.y, count: peek.count });
            }).catch(() => {});
          } else peekCluster.current = null;
        });
        instance.on('mouseout', () => { cityIntent.cancel(); peekCluster.current = null; setHoverName(''); setWishPeek(null); instance.getCanvas().style.cursor = 'grab'; });
        resize = new ResizeObserver(() => { if (!disposed && container.current?.clientWidth) { instance.resize(); if (instance.getZoom() <= OVERVIEW_ZOOM && !instance.isMoving()) instance.setPadding(cameraPadding(container.current.clientWidth, instance.getZoom())); } }); resize.observe(container.current);
      } catch { staticReady(); }
    })();
    return () => { disposed = true; stopRotation?.(); stopWheel?.(); projectionMotion.current?.destroy(); projectionMotion.current = null; navigationVersion.current++; remote.abort(); clearTimeout(detailTimer); clearTimeout(earthTimer); clearTimeout(settleTimer); clearTimeout(gestureTimer); wheelElement?.removeEventListener('touchstart', pinchIntent); wheelElement?.removeEventListener('touchmove', pinchIntent); wheelElement?.removeEventListener('keydown', keyboardIntent); resize?.disconnect(); map.current?.remove(); map.current = null; };
    // One canvas survives country selection, zoom, language, details and city overlays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const instance = map.current; if (!instance || !ready || fallback) return;
    setData(instance, 'planet-countries', countries); setData(instance, 'planet-regions', data.regions);
    const points: FeatureCollection<Point> = { type: 'FeatureCollection', features: data.cities.map((place, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [place.lng, place.lat] }, properties: { id: place.id, label: name(place), sortRank: i } })) };
    setData(instance, 'planet-cities', points);
    const selected = region ? data.regions.features.find(feature => feature.properties.id === region.id) : countries.features.find(feature => feature.properties.country === countryCode);
    setData(instance, 'planet-selection', { type: 'FeatureCollection', features: selected ? [selected] : [] });
    const textField: ExpressionSpecification = locale === 'zh-CN'
      ? ['coalesce', ['get', 'name:zh-Hans'], ['get', 'name:zh'], ['get', 'name_zh'], ['get', 'name'], ['get', 'name:latin'], ['get', 'name_en']]
      : locale === 'zh-TW'
        ? ['coalesce', ['get', 'name:zh-Hant'], ['get', 'name:zh'], ['get', 'name_zh'], ['get', 'name'], ['get', 'name:latin'], ['get', 'name_en']]
        : ['coalesce', ['get', `name:${locale}`], ['get', `name_${locale}`], ['get', 'name:latin'], ['get', 'name_en'], ['get', 'name']];
    for (const layer of instance.getStyle().layers) if (layer.type === 'symbol' && layer.layout?.['text-field'] && !layer.id.startsWith('planet-') && ['place', 'transportation_name', 'water_name', 'poi'].includes(layer['source-layer'] ?? '')) instance.setLayoutProperty(layer.id, 'text-field', textField);
  }, [countries, data, region, countryCode, locale, name, ready, details, fallback]);
  useEffect(() => {
    if (!map.current || !ready || fallback) return;
    navigationVersion.current++;
    const grouped = new Map<string, { lat: number; lng: number; count: number; country: string }>();
    const seen = new Set<string>();
    for (const idea of ideas) { if (!idea.location || seen.has(idea.id)) continue; seen.add(idea.id); const place = idea.location; const prior = grouped.get(place.id); if (prior) prior.count++; else grouped.set(place.id, { lat: place.lat, lng: place.lng, count: 1, country: place.country }); }
    setData(map.current, 'planet-wishes', { type: 'FeatureCollection', features: [...grouped].map(([id, place]) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [place.lng, place.lat] }, properties: { id, count: place.count, country: place.country } })) });
  }, [ideas, ready, fallback]);
  // The author's own lantern: fly to where it went once the dialog closes, and
  // mark it privately until review makes it a real public light.
  useEffect(() => {
    const read = () => setOwnLantern(readOwnLantern());
    read(); window.addEventListener(OWN_LANTERN_EVENT, read);
    return () => window.removeEventListener(OWN_LANTERN_EVENT, read);
  }, []);
  useEffect(() => { if (ownLantern && ideas.some(idea => idea.id === ownLantern.id)) { forgetOwnLantern(); setOwnLantern(null); } }, [ideas, ownLantern]);
  useEffect(() => {
    const instance = map.current, place = ownLantern?.location;
    if (!instance || !ready || fallback || !place || city) return;
    let cancelled = false;
    void import('maplibre-gl').then(({ Marker }) => {
      if (cancelled || map.current !== instance) return;
      const element = document.createElement('div');
      element.className = 'own-lantern-marker'; element.setAttribute('aria-hidden', 'true');
      element.style.setProperty('--own-paper', LANTERN_COLORS[ownLantern.color].light[1]);
      const lamp = document.createElement('span'); lamp.className = 'own-lantern-lamp';
      const label = document.createElement('span'); label.className = 'own-lantern-label'; label.textContent = t('你的灯 · 审核中');
      element.append(lamp, label);
      ownMarker.current?.remove();
      ownMarker.current = new Marker({ element, anchor: 'top', offset: [0, -11] }).setLngLat([place.lng, place.lat]).addTo(instance);
    });
    return () => { cancelled = true; ownMarker.current?.remove(); ownMarker.current = null; };
  }, [ready, fallback, ownLantern?.id, ownLantern?.location, ownLantern?.color, city, t]);
  useEffect(() => {
    const instance = map.current;
    if (!ready || paused || !ownLantern || ownLantern.flown || city) return;
    markOwnLanternFlown(); setOwnLantern(value => value && { ...value, flown: true });
    const place = ownLantern.location;
    setOwnNotice(place ? t('你的灯正飞往 {place}，审核通过后会在那里亮起', { place: localizePlace(place) }) : t('你的灯已升空，审核通过后会在地球上亮起'));
    if (place && instance && !fallback) {
      navigationVersion.current++;
      instance.flyTo({ center: [place.lng, place.lat], zoom: Math.min(OVERVIEW_ZOOM - .15, Math.max(instance.getZoom(), 2.2)), duration: reducedMotion ? 0 : 2600, essential: true });
    }
  }, [ready, paused, ownLantern, city, fallback, reducedMotion, t, localizePlace]);
  useEffect(() => { if (!ownNotice) return; const timer = setTimeout(() => setOwnNotice(null), 7000); return () => clearTimeout(timer); }, [ownNotice]);
  // Lights breathe slowly (5 fps paint updates); still when paused or with reduced motion.
  useEffect(() => {
    const instance = map.current; if (!instance || !ready || fallback || reducedMotion || paused) return;
    let frame = 0, last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 200 || document.hidden) return; last = now;
      const breath = .5 + .5 * Math.sin(now / 1500);
      try { instance.setPaintProperty('planet-wish-halo', 'circle-opacity', .22 + .14 * breath); instance.setPaintProperty('planet-wish-glow', 'circle-opacity', .5 + .15 * breath); } catch { /* Style may be swapping. */ }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, fallback, reducedMotion, paused]);
  useEffect(() => { if (data.cities.length && !explicitTarget.current) readCamera(true); }, [data, readCamera]);
  // Decode the next scene while it is still only a city on the map.
  useEffect(() => { if (city) void prepareSceneLighting(resolveCityScene(city), solarEnvironment(city).daylight).catch(() => {}); }, [city?.id]);
  const priorPause = useRef(paused);
  useEffect(() => {
    if (priorPause.current && !paused) {
      approach.current.blockedUntil = performance.now() + 1200;
      userZoomIntent.current = 0;
    }
    priorPause.current = paused;
    const instance = map.current; if (!instance) return;
    [instance.dragPan, instance.boxZoom, instance.keyboard, instance.doubleClickZoom, instance.touchZoomRotate].forEach(control => paused ? control.disable() : control.enable()); instance.scrollZoom.disable(); instance.touchZoomRotate.disableRotation();
    projectionMotion.current?.pause(paused);
    if (paused) { navigationVersion.current++; instance.stop(); } else requestAnimationFrame(() => instance.resize());
  }, [paused, ready]);
  const priorResume = useRef(resumeZoomOutKey);
  useEffect(() => {
    if (priorResume.current === resumeZoomOutKey || !ready) return;
    priorResume.current = resumeZoomOutKey;
    navigationVersion.current++;
    // Residual wheel/pinch events from the sky must not reopen it during the
    // return dissolve. The same selected city and map instance remain alive.
    approach.current = { activeCity: approach.current.activeCity ?? latest.current.city?.id ?? null, armed: false, blockedUntil: performance.now() + 1200, peakZoom: 0 };
    userZoomIntent.current = 0;
    explicitTarget.current = latest.current.city?.id ?? null;
    if (map.current && !fallback) {
      map.current.stop();
      map.current.easeTo({ zoom: CITY_RETURN_ZOOM, padding: cameraPadding(map.current.getContainer().clientWidth, CITY_RETURN_ZOOM), duration: reducedMotion ? 0 : 1100, easing: t => t * t * (3 - 2 * t) });
    } else { reportCityProgress(CITY_RETURN_ZOOM); setZoom(CITY_RETURN_ZOOM); }
  }, [resumeZoomOutKey, ready, fallback, reducedMotion]);

  const localCities = useMemo(() => region ? data.cities.filter(place => place.regionId === region.id) : data.cities, [data.cities, region]);
  const candidates = useMemo(() => {
    const options = overview || !country ? index : query ? [...data.regions.features.map(feature => feature.properties), ...data.cities] : region ? localCities : data.regions.features.length ? data.regions.features.map(feature => feature.properties) : localCities;
    const normalized = query.trim().toLocaleLowerCase();
    return options.filter(place => !normalized || [name(place), place.name, place.nameEn, place.country, ...Object.values(place.names ?? {})].some(value => value?.toLocaleLowerCase().includes(normalized)));
  }, [overview, country, index, data, region, localCities, query, name]);
  const [limit, setLimit] = useState(30);
  useEffect(() => setLimit(30), [query, region?.id, countryCode]);
  const back = () => { if (city && region) choose(region); else if ((city || region) && country) choose(country); else world(); };
  const staticUserZoom = (level: number, position: { lat: number; lng: number }) => { staticInput(); rememberFallbackView(position, level); inspectUserZoom(level, zoom, position); reportCityProgress(level); setZoom(level); };
  // A selected city may also have a 3D scene; the last view chosen leads.
  const [preferred3D, setPreferred3D] = useState(false);
  useEffect(() => { setPreferred3D(readSceneView() === '3d'); }, [city?.id]);
  const city3D = city ? threeDFor(city.locationId ?? null) : null;
  const enterSelectedCity = () => {
    if (!city || paused) return;
    if (!map.current || fallback) { approach.current.activeCity = city.id; onEnterCity(city, cityIdeas); return; }
    navigationVersion.current++;
    const level = map.current.getZoom();
    approach.current = { activeCity: null, armed: true, blockedUntil: 0, peakZoom: level };
    if (level >= (reducedMotion ? CITY_APPROACH_ZOOM : CITY_BLEND_START)) {
      approach.current.activeCity = city.id;
      map.current.setMaxZoom(CITY_BLEND_END);
      onApproachCity?.(city, cityIdeas);
      reportCityProgress(level);
    }
    map.current.easeTo({ center: [longitudeNear(city.lng, map.current.getCenter().lng), city.lat], zoom: Math.max(level, CITY_BLEND_END), padding: 0, duration: reducedMotion ? 0 : 1400, easing: t => t * t * (3 - 2 * t) }, { planetUserZoom: true });
  };
  const enterCurrentScenery = () => {
    if (!current || paused || !onEnterPlaceScene) return;
    navigationVersion.current++;
    map.current?.stop();
    cancelApproach();
    onEnterPlaceScene(current, wishesInPlace(current, ideas, data.cities));
  };
  const zoomBy = (amount: number) => {
    navigationVersion.current++;
    if (map.current && earthReady && !fallback) {
      const target = Math.max(.2, Math.min(18, map.current.getZoom() + amount));
      if (amount < 0 && target <= OVERVIEW_ZOOM) { setExplicitExploration(false); setCountryCode(undefined); setRegion(undefined); setCity(undefined); }
      map.current.easeTo({ zoom: target, padding: cameraPadding(map.current.getContainer().clientWidth, target), duration: reducedMotion ? 0 : 350 }, { planetUserZoom: true });
    } else staticUserZoom(Math.max(.2, Math.min(14, zoom + amount)), center);
  };
  const search = <><div className="map-search"><Search size={15}/><input value={query} onFocus={() => setBrowse(true)} onChange={event => { setQuery(event.target.value); setBrowse(true); }} placeholder={t(overview || !country ? '搜索国家或地区' : '寻找省份或城市')} aria-label={t(overview ? '搜索国家或地区' : '搜索地图地点')} disabled={paused}/><button aria-label={t('地区与城市')} aria-expanded={browse} onClick={() => setBrowse(value => !value)} disabled={paused}><Layers size={17}/></button></div>{browse && <div className={`map-place-results ${overview ? 'world-place-menu' : ''}`} role="region" aria-label={t('地区与城市')}>{candidates.slice(0, limit).map(place => <button key={place.id} className="map-place-option" data-place-id={place.locationId ?? place.id} aria-label={place.level === 'country' ? t('探索{name}', { name: name(place) }) : undefined} onClick={() => choose(place)} disabled={paused}><span>{name(place)}</span><small>{t(place.level === 'country' ? '国家或地区' : place.level === 'region' ? '省份或区域' : '城市')}</small><ChevronRight size={13}/></button>)}{candidates.length === 0 && <p>{t('没有找到这个地点')}</p>}{candidates.length > limit && <button className="map-more" onClick={() => setLimit(value => value + 40)}>{t('显示更多地点')}</button>}</div>}</>;

  // In the world overview the view switch joins the bottom dock; while exploring it returns to the corner.
  const projectionSwitch = <div className="map-projection" role="group" aria-label={t('地图视图')}>
    <button type="button" aria-pressed={!fallback && projection === 'globe'} onClick={() => changeProjection('globe')} disabled={paused || fallback || !ready} title={fallback ? t('当前设备使用平面地图') : undefined}><Globe2 size={14} aria-hidden="true"/>{t('立体')}</button>
    <button type="button" aria-pressed={fallback || projection === 'mercator'} onClick={() => changeProjection('mercator')} disabled={paused || !ready}><MapIcon size={14} aria-hidden="true"/>{t('平面')}</button>
  </div>;
  return <section ref={root} className="geographic-map" data-testid="geographic-map" data-rotation="paused" data-sunlight="off" data-sun-direction={SUN_DIRECTION.join(',')} data-overview={overview} data-projection={fallback ? 'mercator' : projection} data-paused={paused || reducedMotion} data-wish-count={ideas.length} data-earth-ready={earthReady} data-local-ready={countries.features.length > 0} data-details={details} data-level={overview ? 'world' : current?.level ?? 'world'} data-country={countryCode ?? ''} data-region={region?.id ?? ''} data-city={city?.locationId ?? city?.id ?? ''} data-renderer={fallback ? 'svg' : ready ? 'maplibre' : 'loading'} data-basemap={details === 'ready' ? 'openfreemap' : 'local'} data-zoom={zoom.toFixed(2)} data-center-lat={center.lat.toFixed(6)} data-center-lng={center.lng.toFixed(6)} aria-label={t('地图探索')}>
    <div ref={container} className="geographic-map-canvas" style={{ opacity: earthReady && !fallback ? 1 : 0 }} aria-label={t('可拖动和缩放的地图')}/>
    {(fallback || !earthReady) && <StaticMap visible={fallback} onPaint={revealStatic} onDrag={active => { staticInput(); svgGesture.current.active = active; }}
      countries={countries} data={data} ideas={ideas} current={current} country={country} region={region} paused={paused} zoom={zoom}
      onUserZoom={staticUserZoom} onViewChange={rememberFallbackView} initialCenter={initialCenter} name={name} choose={choose}/>}
    <div className="map-color-mist" aria-hidden="true"/>
    {!overview && projectionSwitch}
    {fallback && <span className="map-projection-note" role="status">{t('当前设备使用平面地图')}</span>}
    {!ready && !fallback && <div className="map-loading" role="status">{t('正在展开地图')}</div>}
    {overview ? <>
      <div className="map-overview-search"><button className="map-overview-toggle" onClick={() => { setBrowse(value => !value); setQuery(''); }} aria-expanded={browse} disabled={paused}><MapPin size={14}/>{t('按地区寻找')}</button>{browse && <div className="map-overview-menu">{search}</div>}</div>
      <div className="map-overview-actions"><button aria-label={t('放大地图')} onClick={() => zoomBy(1)} disabled={paused}><Plus size={17}/></button><button aria-label={t('缩小地图')} onClick={() => zoomBy(-1)} disabled={paused}><Minus size={17}/></button><span className="map-dock-separator" aria-hidden="true"/>{projectionSwitch}</div>
    </> : <>
      <nav className="map-navigation" aria-label={t('地理探索路径')}><button onClick={back} disabled={paused} aria-label={t('返回上一级')}><ArrowLeft size={17}/></button><div className="map-breadcrumbs"><button onClick={world} disabled={paused} aria-label={t('回到地球')}>{t('地球')}</button>{country && <><ChevronRight size={12}/><button onClick={() => choose(country)} disabled={paused}>{name(country)}</button></>}{region && <><ChevronRight size={12}/><button onClick={() => choose(region)} disabled={paused}>{name(region)}</button></>}{city && <><ChevronRight size={12}/><span>{name(city)}</span></>}</div></nav>
      <div className="map-discovery">{search}</div>
      <div className="map-scale-actions"><button aria-label={t('放大地图')} onClick={() => zoomBy(1)} disabled={paused}><Plus size={18}/></button><button aria-label={t('缩小地图')} onClick={() => zoomBy(-1)} disabled={paused}><Minus size={18}/></button><button aria-label={t('回到所选地区')} onClick={() => current ? choose(current) : world()} disabled={paused}><Compass size={18}/></button></div>
      {city ? <div className="map-city-destination" data-testid="map-city-destination"><div><p>{t(cityIdeas.length ? '{count} 个愿望' : '这座城市还没有公开愿望', { count: cityIdeas.length })}</p></div>{(() => {
        const twoD = <button key="2d" onClick={() => { rememberSceneView('2d'); enterSelectedCity(); }} aria-label={t('走进城市夜空')} disabled={paused}>{t('走进城市夜空')}<ArrowUpRight size={17}/></button>;
        const threeD = city3D && <Link key="3d" {...cityIntentHandlers(city?.locationId ?? '')} prefetch={false} className={`map-3d-entry ${preferred3D ? 'is-preferred' : ''}`} href={city3D.href} onClick={() => rememberSceneView('3d')} data-testid="map-3d-entry">{t('3D 浮城')}<ArrowUpRight size={15}/></Link>;
        return preferred3D && threeD ? [threeD, twoD] : [twoD, threeD];
      })()}</div> : current && onEnterPlaceScene && <div className="map-context"><button className="map-scenery-entry" type="button" onClick={enterCurrentScenery} disabled={paused}>{t('看看这里的风景')}<ArrowUpRight size={15}/></button></div>}
    </>}
    {ownNotice && !city && <div className="own-lantern-notice" role="status"><span className="own-lantern-notice-lamp" aria-hidden="true" style={{ '--own-paper': LANTERN_COLORS[ownLantern?.color ?? 'amber'].light[1] } as React.CSSProperties}/>{ownNotice}</div>}
    {wishPeek && !city && !paused ? <div className="map-wish-peek" aria-hidden="true" data-below={wishPeek.y < 220} data-left={wishPeek.x > (root.current?.clientWidth ?? 1200) - 320} style={{ left: wishPeek.x, top: wishPeek.y }}>
      <span className="map-wish-peek-meta"><i style={{ background: wishPeek.color }}/>{wishPeek.place ? `${localizePlace(wishPeek.place)} · ` : ''}{t('{count} 盏灯', { count: wishPeek.count })}</span>
      {wishPeek.text ? <p>{wishPeek.text}</p> : <p>{t('这里聚着一片灯火')}</p>}
      <span className="map-wish-peek-cta">{t('点击靠近看看')}</span>
    </div> : hoverName.trim() && !city && <span className="map-hover-name" role="status">{hoverName}</span>}
    {!overview && (fallback || details === 'unavailable') && <div className="map-offline-note">{t(fallback ? '简化地图 · 可拖动、缩放与选择城市' : '详细底图暂未载入 · 地区与城市仍可探索')}</div>}
    {(worldError || countryError) && <button className="map-asset-error" onClick={() => setRetry(value => value + 1)}>{t('地区数据暂未载入，点击重试')}</button>}
    {fallback && <div className="map-local-attribution"><a href="https://visibleearth.nasa.gov/collection/1484/blue-marble" target="_blank" rel="noreferrer">NASA</a> · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a></div>}
  </section>;
}
type EarthTile = { id: string; url: string; x: number; y: number; size: number; level: number };
function StaticEarthTile({ tile, onBase }: { tile: EarthTile; onBase?: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [retried, setRetried] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const image = useRef<SVGImageElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!loaded || !onBase) return;
    let cancelled = false;
    const finish = () => { if (!cancelled) onBase(); };
    const node = image.current as (SVGImageElement & { decode?: () => Promise<void> }) | null;
    if (node?.decode) void node.decode().then(finish, finish);
    else finish();
    return () => { cancelled = true; };
  }, [loaded, onBase]);
  return <image ref={image} key={Number(retried)} data-testid="static-earth-tile" data-level={tile.level} data-loaded={loaded}
    href={tile.url} x={tile.x} y={tile.y} width={tile.size + .5} height={tile.size + .5}
    preserveAspectRatio="none" className="map-static-tile" opacity={loaded ? 1 : 0}
    onLoad={() => setLoaded(true)} onError={() => {
      if (!retried) timer.current = setTimeout(() => setRetried(true), 350);
      else onBase?.();
    }}/>;
}

// Keep paths in projected degrees. Dragging and zooming only changes the
// group's matrix, not the tens of thousands of coordinates in the world file.
function projectedPath(feature: MapFeature, longitude: number) {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return polygons.map(rings => rings.map(ring => {
    const points: number[][] = [];
    for (const [lng, lat] of ring) points.push([longitudeNear(lng, points.at(-1)?.[0] ?? lng), lat]);
    const middle = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const shift = Math.round((longitude - middle) / 360) * 360;
    return points.map(([lng, lat], i) => `${i ? 'L' : 'M'}${(lng + shift).toFixed(5)},${(-mercatorY(lat)).toFixed(5)}`).join('') + 'Z';
  }).join('')).join('');
}

function StaticMap({ visible, onPaint, onDrag, countries, data, ideas, current, country, region, paused, zoom, onUserZoom, onViewChange, initialCenter, name, choose }: {
  visible: boolean; onPaint: () => void; onDrag: (active: boolean) => void;
  countries: MapCollection; data: CountryMapData; ideas: Idea[]; current?: MapPlace; country?: MapPlace; region?: MapPlace;
  paused: boolean; zoom: number; onUserZoom: (zoom: number, center: { lat: number; lng: number }) => void;
  onViewChange: (center: { lat: number; lng: number }, zoom: number) => void; initialCenter?: { lat: number; lng: number };
  name: (place: MapPlace) => string; choose: (place: MapPlace, focus?: { center: [number, number]; zoom: number }) => void;
}) {
  const { t } = useLocale();
  const element = useRef<SVGSVGElement>(null);
  // This shell sits above the first-frame image. Keep its opaque rect out of
  // sight until the base has decoded, without disabling gesture capture.
  const [painted, setPainted] = useState(false);
  const showMap = useCallback(() => setPainted(true), []);
  useEffect(() => {
    if (!visible) return;
    if (painted) {
      const frame = requestAnimationFrame(onPaint);
      return () => cancelAnimationFrame(frame);
    }
    // If even the base request hangs, allow the vector layer to take over.
    const timeout = setTimeout(showMap, 4000);
    return () => clearTimeout(timeout);
  }, [visible, painted, onPaint, showMap]);
  const [size, setSize] = useState({ width: 1200, height: 800 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  useEffect(() => {
    if (!element.current) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width && contentRect.height) setSize({ width: contentRect.width, height: contentRect.height });
    });
    observer.observe(element.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => { setOffset({ x: 0, y: 0 }); }, [current?.id]);
  const bounds = current?.bounds;
  // Leave the China cluster below the two home actions on narrow screens.
  const center = { lng: current?.lng ?? initialCenter?.lng ?? WORLD_CENTER[0], lat: current?.lat ?? initialCenter?.lat ?? (size.width < 768 ? 38 : WORLD_CENTER[1]) };
  const span = current?.level === 'city' ? 2 : bounds ? Math.min(150, Math.max(bounds[2] - bounds[0], (mercatorY(bounds[3]) - mercatorY(bounds[1])) * size.width / size.height) * 1.36) : 60;
  const baseZoom = current?.level === 'city' ? CITY_SELECTION_ZOOM : current?.level === 'region' ? 6 : 3.5;
  const scale = current ? size.width / span * Math.pow(1.5, zoom - baseZoom) : 512 * 2 ** zoom / 360;
  const pan = { x: offset.x * scale, y: offset.y * scale };
  const view = { lng: center.lng - offset.x, lat: inverseMercatorY(mercatorY(center.lat) + offset.y) };
  useLayoutEffect(() => {
    if (visible) onViewChange({ lng: view.lng, lat: view.lat }, zoom);
  }, [visible, view.lng, view.lat, zoom, onViewChange]);
  const pad = cameraPadding(size.width, zoom);
  const origin = { x: (size.width + pad.left) / 2, y: (size.height + pad.top - pad.bottom) / 2 };
  const project = (lng: number, lat: number) => [
    origin.x + (longitudeNear(lng, center.lng) - center.lng) * scale + pan.x,
    origin.y + (mercatorY(center.lat) - mercatorY(lat)) * scale + pan.y,
  ];
  // A 25 KB world tile remains behind each higher-resolution level, aligned
  // in exactly the same Mercator coordinates, including dateline repeats.
  const small = visible && zoom <= 3.2 && smallEarthAssets(size.width);
  const detail = Math.max(0, Math.min(small ? 2 : 3, Math.ceil(Math.log2(360 * scale / (small ? 1024 : 512)))));
  const tiles: EarthTile[] = [];
  for (const level of visible ? (detail > 0 ? [0, detail] : [0]) : []) {
    const count = 2 ** level, span = 360 / count, pixels = span * scale;
    const left = Math.floor((view.lng - origin.x / scale + 180) / span);
    const right = Math.ceil((view.lng + (size.width - origin.x) / scale + 180) / span);
    for (let x = left; x < right; x++) for (let y = 0; y < count; y++) {
      const px = origin.x + (-180 + x * span - view.lng) * scale;
      const py = origin.y + (mercatorY(center.lat) + offset.y - 180 + y * span) * scale;
      if (py + pixels < 0 || py > size.height) continue;
      tiles.push({ id: `${level}/${x}/${y}`, level, url: `/assets/earth-tiles/${level}/${((x % count) + count) % count}/${y}.webp`, x: px, y: py, size: pixels });
    }
  }
  const paths = useMemo(() => visible && <>
    {countries.features.map(feature => <path key={feature.properties.id} d={projectedPath(feature, center.lng)} vectorEffect="non-scaling-stroke" className="map-static-country"/>)}
    {data.regions.features.map(feature => <path key={feature.properties.id} d={projectedPath(feature, center.lng)} vectorEffect="non-scaling-stroke" className={`map-static-region ${region?.id === feature.properties.id ? 'is-selected' : ''}`}/>)}
  </>, [visible, countries, data.regions, center.lng, region?.id]);
  const wishGroups=useMemo(()=>{
    if (!visible) return [];
    const groups=new Map<string,{place:MapPlace;count:number;example:boolean}>(),seen=new Set<string>();
    for(const idea of ideas){
      const location=idea.location;if(!location||seen.has(idea.id))continue;seen.add(idea.id);
      if(country&&location.country!==country.country)continue;
      const nation=!current?countries.features.find(feature=>feature.properties.country===location.country)?.properties:undefined;
      const place=nation??data.cities.find(item=>item.locationId===location.id)??{...location,nameEn:location.name,locationId:location.level==='city'?location.id:undefined};
      const prior=groups.get(place.id);if(prior){prior.count++;prior.example&&=idea.example;}else groups.set(place.id,{place,count:1,example:idea.example});
    }
    return [...groups.values()];
  },[visible,ideas,country,current,countries,data.cities]);
  const pickWish=(place:MapPlace)=>{if(!paused)choose(place,{center:[place.lng,place.lat],zoom:Math.max(zoom+1.5,place.level==='city'?CITY_SELECTION_ZOOM:3.5)});};
  const visibleCities=(region?data.cities.filter(place=>place.regionId===region.id):data.cities).filter((place,index)=>current?.level==='city'?Math.abs(place.lat-center.lat)<1&&Math.abs(place.lng-center.lng)<1:index<45);
  const pick=(event:React.MouseEvent<SVGSVGElement>)=>{if(paused||suppressClick.current)return;const rect=event.currentTarget.getBoundingClientRect();const lng=center.lng+(event.clientX-rect.left-origin.x-pan.x)/scale;const lat=inverseMercatorY(mercatorY(center.lat)-(event.clientY-rect.top-origin.y-pan.y)/scale);const area=data.regions.features.find(feature=>containsLocation(feature,lat,lng));if(area&&area.properties.id!==region?.id){choose(area.properties);return;}const nation=countries.features.find(feature=>containsLocation(feature,lat,lng));if(nation&&nation.properties.country!==country?.country)choose(nation.properties);};
  const endDrag = () => {
    if (!drag.current) return;
    suppressClick.current = drag.current.moved;
    drag.current = null;
    onDrag(false);
  };
  return <svg ref={element} className="map-static" aria-hidden={!visible} opacity={visible && painted ? 1 : 0}
    viewBox={`0 0 ${size.width} ${size.height}`} onClick={pick}
    onWheel={event => { if (!paused && event.deltaY) onUserZoom(Math.max(.2, Math.min(14, zoom - Math.sign(event.deltaY) * .25)), view); }}
    onPointerDown={event => {
      if (paused || !event.isPrimary) return;
      onDrag(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY, px: offset.x, py: offset.y, moved: false };
    }}
    onPointerMove={event => {
      if (!drag.current || paused || !event.isPrimary) return;
      const dx = event.clientX - drag.current.x, dy = event.clientY - drag.current.y;
      if (Math.hypot(dx, dy) > 5) drag.current.moved = true;
      const y = Math.min(180, Math.max(-180, mercatorY(center.lat) + drag.current.py + dy / scale));
      setOffset({ x: longitudeNear(drag.current.px + dx / scale, 0), y: y - mercatorY(center.lat) });
    }}
    onLostPointerCapture={endDrag} onPointerCancel={endDrag} onPointerUp={endDrag}>
    <rect width="100%" height="100%" fill="#0b1c2a"/>
    {tiles.map(tile => <StaticEarthTile key={tile.id} tile={tile} onBase={tile.level === 0 ? showMap : undefined}/>)}
    <g transform={`translate(${origin.x - view.lng * scale} ${origin.y + (mercatorY(center.lat) + offset.y) * scale}) scale(${scale})`}>{paths}</g>
    {visible && <>
    {data.regions.features.filter((_,i)=>i<90).map(feature=>{const [x,y]=project(feature.properties.lng,feature.properties.lat);return <text key={feature.properties.id} x={x} y={y} className="map-static-region-name">{name(feature.properties)}</text>;})}
    {visibleCities.map(place=>{const [x,y]=project(place.lng,place.lat);return <g key={place.id} className="map-static-city" onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();choose(place);}}><circle cx={x} cy={y} r={18} fill="transparent"/><circle cx={x} cy={y} r={3.8}/><text x={x} y={y+18}>{name(place)}</text></g>;})}
    {wishGroups.map(({place,count,example})=>{const [x,y]=project(place.lng,place.lat);if(x<22||x>size.width-22||y<22||y>size.height-22)return null;return <g key={place.id} className="map-static-wish" data-testid="static-wish-light" data-place-id={place.locationId??place.id} data-count={count} role="button" tabIndex={paused?-1:0} aria-label={t(example?'{name} · {count} 盏示例灯':'{name} · {count} 盏愿望灯',{name:name(place),count})} aria-disabled={paused} onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();pickWish(place);}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();pickWish(place);}}}><circle cx={x} cy={y} r={22} fill="transparent"/><circle className="static-wish-glow" cx={x} cy={y} r={count>1?19:14}/><circle className="static-wish-core" cx={x} cy={y} r={count>1?8:4}/>{count>1&&<text x={x} y={y+3}>{count}</text>}</g>;})}
    </>}
  </svg>;
}
