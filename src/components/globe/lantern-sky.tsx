'use client';
import { GreetingDialog, useHolidayLanterns } from '@/components/holiday-lanterns';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUpRight, Clock3, Info, Minus, Moon, Plus, RotateCcw, Sun, X } from 'lucide-react';
import type { Idea } from '@/lib/types';
import type { GeographicGroup } from '@/lib/geographic-groups';
import { resolveCityScene, type CityScene } from '@/lib/city-scenes';
import type { MapPlace } from '@/lib/map-geography';
import { findLocation } from '@/lib/locations';
import { floatingProfileFor } from '@/lib/floating-city-default';
import { placeEnvironment, solarEnvironment, type DayNightMode } from '@/lib/place-environment';
import { useLocale } from '@/lib/i18n';
import { initialSkyCamera, clampSkyCamera, screenToSky, zoomSkyCamera, minimumSkyScale, SKY_MAX_SCALE, type SkyCamera, type SkyViewport } from '@/lib/sky-spatial';
import CityBackdrop from './city-backdrop';
import SceneViewToggle from '../scene-view-toggle';
import { threeDFor, twoDHref } from '@/lib/scene-view';
import CityCompanion from '../journey/city-companion';
import { floatingDetailMaxScale, floatingLandmarks, type FloatingCityResponse } from './floating-city';
import PaperLantern from './paper-lantern';
import { normalizeLanternColor } from '@/lib/lantern-colors';
import { useLanternFlow } from './use-lantern-flow';
import './journey.css';
import './city-panorama.css';
import './scenery-controls.css';
import './beijing-explore.css';

type Props = { onReady?:()=>void; onError?:(error:Error)=>void; onZoomOut?:()=>void; ideas: Idea[]; name: string; cityId?: string; place?: MapPlace; preparedScene?: CityScene; initialTime?: number; small: boolean; reducedMotion: boolean; paused: boolean; onSelect: (idea: Idea) => void; destinations?: GeographicGroup[]; onDestination?: (group: GeographicGroup) => void };
type Pointer = {x:number;y:number};
type Gesture = {camera:SkyCamera; origin:Pointer; distance:number; world:Pointer};
export default function LanternSky({ ideas, name, cityId, place, preparedScene, initialTime, small, reducedMotion, paused: outerPaused, onSelect, destinations = [], onDestination, onReady, onError, onZoomOut }: Props) {
  // The same place may also have a real-map 3D scene (its own city island, or its country's island).
  const threeD = useMemo(() => threeDFor(cityId), [cityId]);
  const [encounterOpen, setEncounterOpen] = useState(false);
  const holiday = useHolidayLanterns(threeD ? cityId : undefined);
  const paused = outerPaused || encounterOpen || !!holiday.current;
  const readLantern = (item: Idea | typeof holiday.previews[number]) => 'language' in item ? holiday.open(item.id) : onSelect(item);
  const { t, localizeType, localizePlace } = useLocale();
  const knownPlace = place ?? (cityId ? findLocation(cityId) : undefined) ?? ideas.find(idea => idea.location)?.location;
  const scene = useMemo(() => preparedScene ?? resolveCityScene(place ?? cityId ?? knownPlace?.id), [preparedScene, place, cityId, knownPlace?.id]);
  const motionIntensity = scene.motionIntensity ?? 1;
  const sceneStill = reducedMotion || motionIntensity === 0;
  const floating = scene.presentation === 'floating-city' && !scene.customArtwork;
  const floatingProfile = floatingProfileFor(scene);
  const hasCoordinates = !!knownPlace && Number.isFinite(knownPlace.lat) && Math.abs(knownPlace.lat) <= 90 && Number.isFinite(knownPlace.lng);
  // The neutral coordinate is only an artistic fallback. Local-sun mode stays
  // unavailable without a real place, so it never invents a location or weather.
  const environmentPlace = useMemo(() => hasCoordinates && knownPlace ? { id: knownPlace.id, country: knownPlace.country, lat: knownPlace.lat, lng: knownPlace.lng } : { id: 'unknown-scenery', country: '', lat: 0, lng: 0 }, [hasCoordinates, knownPlace?.id, knownPlace?.country, knownPlace?.lat, knownPlace?.lng]);
  const environment = useMemo(() => hasCoordinates ? placeEnvironment(environmentPlace) : undefined, [environmentPlace, hasCoordinates]);
  const [timeMode, setTimeMode] = useState<DayNightMode>('auto');
  const [lightingStatus, setLightingStatus] = useState<'loading'|'ready'|'error'>('ready');
  const [lightingRetryKey, setLightingRetryKey] = useState(0);
  const [clock, setClock] = useState(() => initialTime ?? Date.now());
  const effectiveTimeMode = timeMode === 'auto' && !hasCoordinates ? 'night' : timeMode;
  const sunlight = useMemo(() => solarEnvironment(environmentPlace, new Date(clock), effectiveTimeMode), [environmentPlace, clock, effectiveTimeMode]);
  useEffect(() => {
    if (effectiveTimeMode !== 'auto' || paused) return;
    const update = () => { if (document.visibilityState === 'visible') setClock(Date.now()); };
    update(); const interval = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', update); };
  }, [effectiveTimeMode, environmentPlace, paused]);
  const chooseTime = (mode: DayNightMode) => { if (!paused && (mode !== 'auto' || hasCoordinates)) { setClock(Date.now()); setTimeMode(mode); } };
  const displayName = t(name);
  const byId = useMemo(() => new Map([...ideas, ...holiday.previews].map(item => [item.id, item])), [ideas, holiday.previews]);
  const flowIds = useMemo(() => [...byId.keys()], [byId]);
  const container = useRef<HTMLElement>(null);
  const [viewport, setViewport] = useState<SkyViewport>({width:1000,height:800});
  const viewportRef = useRef(viewport), measuredViewport = useRef(false);
  const [camera, setCamera] = useState<SkyCamera>(()=>initialSkyCamera(viewport,scene.focus));
  const cameraRef = useRef(camera), cameraFrame = useRef(0);
  const lookRef = useRef<{x:number;y:number;held?:boolean;active?:boolean}>({x:0,y:0}), lookBounds = useRef<DOMRect|null>(null), pointerInside = useRef(false);
  const [landmarkFocus, setLandmarkFocus] = useState('overview');
  const wheelFrame = useRef(0), wheelTarget = useRef<SkyCamera | null>(null), wheelDirection = useRef(0);
  const [activeResponse, setActiveResponse] = useState<(FloatingCityResponse & { id: string }) | undefined>();
  const [active, setActive] = useState<string|null>(null), [dragging,setDragging] = useState(false), [pressing,setPressing] = useState(false);
  const pointers = useRef(new Map<number,Pointer>()), gesture = useRef<Gesture|null>(null);
  const lastPointer = useRef('mouse'), ignoreClickUntil = useRef(0), touchSelected = useRef<string|null>(null), leaveTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const exitGesture = useRef({ distance: 0, last: 0, leaving: false });
  const inputPaused = useRef(paused); inputPaused.current = paused;
  const exitCallback = useRef(onZoomOut); exitCallback.current = onZoomOut;
  function retreat() {
    if (!exitCallback.current || exitGesture.current.leaving) return;
    exitGesture.current.leaving = true; setCamera(cameraRef.current); clearPreview(); exitCallback.current();
  }
  const selected = active ? byId.get(active) : undefined;
  const [chromeIdle, setChromeIdle] = useState(false);
  const chromeIdleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const bumpChrome = useCallback(() => {
    setChromeIdle(false);
    if (chromeIdleTimer.current) clearTimeout(chromeIdleTimer.current);
    chromeIdleTimer.current = setTimeout(() => setChromeIdle(true), 4500);
  }, []);
  useEffect(() => {
    if (paused || selected || dragging || encounterOpen) {
      setChromeIdle(false);
      if (chromeIdleTimer.current) clearTimeout(chromeIdleTimer.current);
      return;
    }
    bumpChrome();
    return () => { if (chromeIdleTimer.current) clearTimeout(chromeIdleTimer.current); };
  }, [paused, selected, dragging, encounterOpen, bumpChrome]);
  const landmarks = useMemo(()=>floating ? floatingLandmarks(viewport,floatingProfile) : [],[floating,viewport,floatingProfile]);
  const maxScale = floating ? floatingDetailMaxScale(viewport,floatingProfile) : SKY_MAX_SCALE;
  const detailView = floating && camera.scale > minimumSkyScale(viewport)*1.22*1.4;
  function boundCamera(next: SkyCamera, view = viewportRef.current) {
    return clampSkyCamera({...next,scale:Math.min(next.scale,floating ? floatingDetailMaxScale(view,floatingProfile) : SKY_MAX_SCALE)},view);
  }
  function applyCamera(next: SkyCamera) {
    cameraRef.current = boundCamera(next);
    if (!cameraFrame.current) cameraFrame.current = requestAnimationFrame(()=> {cameraFrame.current=0;setCamera(cameraRef.current);});
  }
  function settleWheel(next: SkyCamera, onSettled?:()=>void, duration=240) {
    cancelAnimationFrame(wheelFrame.current);
    const target=boundCamera(next);wheelTarget.current=target;
    if(reducedMotion){applyCamera(target);wheelTarget.current=null;onSettled?.();return;}
    const from=cameraRef.current,start=performance.now();
    const step=(now:number)=>{
      if(inputPaused.current){wheelFrame.current=0;wheelTarget.current=null;return;}
      const progress=Math.min(1,(now-start)/duration),eased=1-Math.pow(1-progress,3);
      applyCamera({x:from.x+(target.x-from.x)*eased,y:from.y+(target.y-from.y)*eased,scale:from.scale+(target.scale-from.scale)*eased});
      if(progress<1)wheelFrame.current=requestAnimationFrame(step);else{wheelFrame.current=0;wheelTarget.current=null;onSettled?.();}
    };
    wheelFrame.current=requestAnimationFrame(step);
  }
  function clearPreview() {
    if(leaveTimer.current)clearTimeout(leaveTimer.current);
    // A dismissed keyboard preview must release the moving slot's focus lock.
    if(container.current?.contains(document.activeElement) && (document.activeElement as Element|null)?.closest('.sky-lantern')) container.current.focus({preventScroll:true});
    lookRef.current={...lookRef.current,held:false};setActive(null);touchSelected.current=null;
  }
  function focusLandmark(id: string) {
    if(inputPaused.current||!floating||id==='free')return;
    const landmark=floatingLandmarks(viewportRef.current,floatingProfile).find(item=>item.id===id);
    if(id!=='overview'&&!landmark)return;
    clearPreview();lookRef.current={x:0,y:0};wheelDirection.current=0;
    setLandmarkFocus(id);
    settleWheel(landmark ?? initialSkyCamera(viewportRef.current,scene.focus),undefined,620);
  }
  function doubleClickLandmark(event:ReactMouseEvent<HTMLElement>) {
    if(!floating||inputPaused.current||lastPointer.current==='touch'||performance.now()<ignoreClickUntil.current||(event.target as Element).closest('button,select,label,summary,.sky-wish'))return;
    const point=screenToSky(localPoint(event),cameraRef.current,viewportRef.current);
    const landmark=floatingLandmarks(viewportRef.current,floatingProfile).find(({bounds:b})=>point.x>=b.left&&point.x<=b.right&&point.y>=b.top&&point.y<=b.bottom);
    if(landmark){event.preventDefault();focusLandmark(landmark.id);}
  }
  function preview(id: string, element?: HTMLButtonElement) {
    lookRef.current={...lookRef.current,held:true};
    flow.hold();
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    if (scene.presentation === 'floating-city' && !scene.customArtwork) {
      // Flights use compositor transforms, so measure the actual held button once
      // at interaction time. The cloud response shares the panorama's world camera.
      const lamp = element ?? container.current?.querySelector<HTMLButtonElement>(`.sky-lantern[data-idea-id="${CSS.escape(id)}"]`);
      if (lamp) {
        const bounds = lamp.getBoundingClientRect();
        const point = screenToSky(localPoint({clientX:bounds.x+bounds.width/2, clientY:bounds.y+bounds.height/2}), cameraRef.current, viewportRef.current);
        setActiveResponse({id, ...point, strength:.85});
      }
    }
    setActive(id);
  }
  useEffect(() => {
    const element=container.current;if(!element)return;
    const observer=new ResizeObserver(([entry])=>{
      const view={width:Math.max(1,entry.contentRect.width),height:Math.max(1,entry.contentRect.height)};
      // Resize clamps the existing world camera; only the first measurement
      // chooses an initial composition. Browser chrome and orientation changes
      // must not take the user back to the center of a large panorama.
      cancelAnimationFrame(wheelFrame.current);wheelFrame.current=0;wheelTarget.current=null;wheelDirection.current=0;
      viewportRef.current=view;lookBounds.current=null;setViewport(view);
      cameraRef.current=measuredViewport.current?boundCamera(cameraRef.current,view):initialSkyCamera(view,scene.focus);
      measuredViewport.current=true;setCamera(cameraRef.current);
    });
    observer.observe(element);return()=>observer.disconnect();
  },[scene.focus,floating,floatingProfile]);
  useEffect(()=>{
    setActive(null);setActiveResponse(undefined);touchSelected.current=null;lookRef.current={x:0,y:0};setLandmarkFocus('overview');
    cameraRef.current=initialSkyCamera(viewportRef.current,scene.focus);setCamera(cameraRef.current);
  },[cityId,place?.id,scene.id,scene.focus,floatingProfile]);
  useEffect(()=>{if(!active)lookRef.current={...lookRef.current,held:false};if(sceneStill||!floating||(!active&&!pointerInside.current&&!paused))lookRef.current={x:0,y:0};},[sceneStill,floating,active,paused]);
  useEffect(()=>()=>{cancelAnimationFrame(cameraFrame.current);cancelAnimationFrame(wheelFrame.current);if(leaveTimer.current)clearTimeout(leaveTimer.current);},[]);
  useEffect(()=>{
    cancelAnimationFrame(wheelFrame.current);wheelFrame.current=0;wheelTarget.current=null;wheelDirection.current=0;
    if (paused) {
      const element=container.current;
      for(const id of pointers.current.keys())if(element?.hasPointerCapture(id))element.releasePointerCapture(id);
      pointers.current.clear();gesture.current=null;setDragging(false);setPressing(false);clearPreview();
    }
    exitGesture.current = { distance: 0, last: 0, leaving: false };
  },[paused]);
  useEffect(()=>{
    const element=container.current;if(!element)return;
    const wheel=(event:WheelEvent)=>{
      if(inputPaused.current||(event.target as Element).closest('.sky-wish,.city-scene-note,.sky-destinations,.scenery-time-controls,.scene-landmarks'))return;
      event.preventDefault();const anchor=localPoint(event);
      const delta=Math.max(-180,Math.min(180,event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?viewportRef.current.height:1)));
      const now=performance.now();lookRef.current={x:0,y:0};setLandmarkFocus('free');
      const direction=Math.sign(delta);if(!direction)return;
      // Reverse from what is on screen, never from an unfinished inward target.
      const reversing=wheelDirection.current!==0&&direction!==wheelDirection.current;
      const base=reversing?cameraRef.current:wheelTarget.current??cameraRef.current;
      wheelDirection.current=direction;
      const minimum=minimumSkyScale(viewportRef.current), current=base.scale;
      const factor=Math.exp(-delta*.0025);
      if(delta>0&&exitCallback.current){
        const used=Math.max(0,Math.log(current/minimum)/.0025);
        const overshoot=Math.max(0,delta-used);
        const previous=now-exitGesture.current.last<420?exitGesture.current.distance:0;
        exitGesture.current.distance=overshoot>0?previous+overshoot:0;exitGesture.current.last=now;
        if(exitGesture.current.distance>=72){
          clearPreview();
          // Finish consuming the sky's scale before handing the same outward
          // gesture back to the map. A reversing wheel cancels this completion.
          const complete=zoomSkyCamera(base,viewportRef.current,minimum,anchor);
          if(cameraRef.current.scale<=minimum*1.001){cancelAnimationFrame(wheelFrame.current);wheelFrame.current=0;wheelTarget.current=null;applyCamera(complete);retreat();}
          else settleWheel(complete,retreat);
          return;
        }
      }else exitGesture.current.distance=0;
      clearPreview();
      settleWheel(zoomSkyCamera(base,viewportRef.current,Math.min(current*factor,floating ? floatingDetailMaxScale(viewportRef.current,floatingProfile) : SKY_MAX_SCALE),anchor));
    };
    element.addEventListener('wheel',wheel,{passive:false});return()=>element.removeEventListener('wheel',wheel);
  },[paused,reducedMotion,floating,floatingProfile]);
  const flowStopped = sceneStill || paused || dragging || pressing || !!selected;
  const flow = useLanternFlow({ ids: flowIds, placeKey: place?.id ?? cityId ?? scene.id, small,
    camera, viewport, ready: measuredViewport.current, stopped: flowStopped, reduced: sceneStill, motionIntensity, root: container });
  function localPoint(event:{clientX:number;clientY:number}): Pointer {
    const rect=container.current!.getBoundingClientRect(),view=viewportRef.current;
    return {x:(event.clientX-rect.left)*view.width/Math.max(1,rect.width),y:(event.clientY-rect.top)*view.height/Math.max(1,rect.height)};
  }
  function beginGesture() {
    const points=[...pointers.current.values()],first=points[0];if(!first){gesture.current=null;return;}
    const origin=points.length>1?{x:(first.x+points[1].x)/2,y:(first.y+points[1].y)/2}:first;
    gesture.current={camera:cameraRef.current,origin,distance:points.length>1?Math.hypot(first.x-points[1].x,first.y-points[1].y):0,world:screenToSky(origin,cameraRef.current,viewportRef.current)};
  }
  function pointerDown(event:ReactPointerEvent<HTMLElement>) {
    if(inputPaused.current||event.button>0||(event.target as Element).closest('.city-companion,.panorama-controls,.city-scene-note,.sky-wish,.sky-destinations,.scenery-time-controls,.scene-landmarks'))return;
    if(!(event.target as Element).closest('.sky-lantern'))lookRef.current={x:0,y:0};
    flow.hold();setPressing(true);
    if(!pointers.current.size)ignoreClickUntil.current=0;
    cancelAnimationFrame(wheelFrame.current);wheelFrame.current=0;wheelTarget.current=null;wheelDirection.current=0;
    exitGesture.current={distance:0,last:0,leaving:false};
    lastPointer.current=event.pointerType;pointers.current.set(event.pointerId,localPoint(event));beginGesture();
    if(pointers.current.size>1){event.currentTarget.setPointerCapture(event.pointerId);clearPreview();setDragging(true);ignoreClickUntil.current=performance.now()+400;}
  }
  function pointerMove(event:ReactPointerEvent<HTMLElement>) {
    if(inputPaused.current||exitGesture.current.leaving)return;
    if(!pointers.current.has(event.pointerId)||!gesture.current){
      if(!floating||sceneStill||event.pointerType!=='mouse'||selected||(event.target as Element).closest('.sky-lantern,.sky-wish'))return;
      if((event.target as Element).closest('button,select,label,summary,.scenery-time-controls,.panorama-controls')){lookRef.current={x:0,y:0};return;}
      // The container does not move with its panorama camera. Cache its bounds
      // until entry/resize instead of reading layout on every pointer event.
      const rect=lookBounds.current??(lookBounds.current=event.currentTarget.getBoundingClientRect());
      lookRef.current={x:Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1)),y:Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1)),active:true};
      return;
    }
    pointers.current.set(event.pointerId,localPoint(event));
    const points=[...pointers.current.values()],start=gesture.current,view=viewportRef.current;
    if(points.length>1){
      const center={x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2};
      const distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
      const desired=start.camera.scale*distance/Math.max(1,start.distance);
      const scale=Math.max(minimumSkyScale(view),Math.min(floating ? floatingDetailMaxScale(view,floatingProfile) : SKY_MAX_SCALE,desired));
      applyCamera({scale,x:start.world.x-(center.x-view.width/2)/scale,y:start.world.y-(center.y-view.height/2)/scale});
      if(desired<minimumSkyScale(view)*.85&&exitCallback.current){retreat();return;}
    }else{
      const dx=points[0].x-start.origin.x,dy=points[0].y-start.origin.y;
      if(Math.hypot(dx,dy)<5&&!dragging)return;
      event.currentTarget.setPointerCapture(event.pointerId);
      applyCamera({...start.camera,x:start.camera.x-dx/start.camera.scale,y:start.camera.y-dy/start.camera.scale});
    }
    lookRef.current={x:0,y:0};clearPreview();setLandmarkFocus('free');setDragging(true);ignoreClickUntil.current=performance.now()+400;
  }
  function finishPointer(id: number) {
    if(!pointers.current.has(id))return;
    pointers.current.delete(id);if(container.current?.hasPointerCapture(id))container.current.releasePointerCapture(id);
    if(pointers.current.size)beginGesture();else{gesture.current=null;setDragging(false);setPressing(false);}
  }
  function pointerUp(event:ReactPointerEvent<HTMLElement>) { finishPointer(event.pointerId); }
  useEffect(()=>{
    // A press can leave the scene before crossing the drag/capture threshold.
    // Release it at window level too, otherwise the flight stays frozen forever.
    const end=(event:PointerEvent)=>finishPointer(event.pointerId);
    const cancel=()=>{for(const id of [...pointers.current.keys()])finishPointer(id);};
    window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);window.addEventListener('blur',cancel);
    return()=>{window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window.removeEventListener('blur',cancel);};
  },[]);
  function zoom(factor:number) {
    if(inputPaused.current)return;
    clearPreview();lookRef.current={x:0,y:0};setLandmarkFocus('free');const direction=factor<1?1:-1;
    const base=wheelDirection.current!==0&&wheelDirection.current!==direction?cameraRef.current:wheelTarget.current??cameraRef.current;
    wheelDirection.current=direction;
    const desired=base.scale*factor,minimum=minimumSkyScale(viewportRef.current);
    settleWheel(zoomSkyCamera(base,viewportRef.current,Math.min(desired,floating ? floatingDetailMaxScale(viewportRef.current,floatingProfile) : SKY_MAX_SCALE)),factor<1&&desired<minimum*.94&&exitCallback.current?retreat:undefined);
  }
  return <section ref={container} className="lantern-sky city-sky city-panorama" aria-label={t('{name}的愿望风景',{name:displayName})} style={{'--panorama-depth-blur':floating?'0px':`${Math.min(5,Math.max(0,camera.scale/minimumSkyScale(viewport)-3)*.4)}px`,'--scenery-daylight':sunlight.daylight} as CSSProperties} data-testid="lantern-sky" data-floating-city={floating} data-scene-id={scene.id} data-floating-profile={floating?floatingProfile.id:undefined} data-detail-view={detailView} data-landmark-focus={floating?landmarkFocus:undefined} data-chrome-idle={chromeIdle} data-camera-max-scale={maxScale.toFixed(5)} data-time-mode={effectiveTimeMode} data-lighting-state={lightingStatus} data-daylight={sunlight.daylight.toFixed(4)} data-solar-elevation={hasCoordinates?sunlight.elevation.toFixed(2):''} data-environment={environment?.kind??scene.environmentKind??'temperate'} data-still={sceneStill||paused} data-scene-theme={scene.theme??'original'} data-motion-intensity={motionIntensity} data-configuration-revision={scene.configurationRevision??0} data-preview={!!selected} data-dragging={dragging} data-camera-x={camera.x.toFixed(3)} data-camera-y={camera.y.toFixed(3)} data-camera-scale={camera.scale.toFixed(5)} data-total={flow.total} data-rendered={flow.slots.length} data-flow-capacity={flow.capacity} data-flow-state={flowStopped?'paused':'running'}
    onPointerDown={event=>{bumpChrome();pointerDown(event);}} onPointerMove={event=>{bumpChrome();pointerMove(event);}} onPointerUp={pointerUp} onPointerCancel={pointerUp}
    onPointerEnter={event=>{bumpChrome();pointerInside.current=true;lookBounds.current=event.currentTarget.getBoundingClientRect();}} onPointerLeave={()=>{pointerInside.current=false;if(!selected)lookRef.current={x:0,y:0};}} onDoubleClick={doubleClickLandmark}
    onClick={event=>{if(performance.now()<ignoreClickUntil.current){event.preventDefault();return;}if(!(event.target as Element).closest('button,select,label,summary,.sky-wish'))clearPreview();}}
    onKeyDown={event=>{
      if(paused)return;
      if(event.key==='Escape'&&active){event.preventDefault();event.stopPropagation();clearPreview();return;}
      if(event.target!==event.currentTarget&&!((event.target as Element).closest('.panorama-controls')))return;
      const shifts:Record<string,[number,number]>={ArrowLeft:[-150,0],ArrowRight:[150,0],ArrowUp:[0,-150],ArrowDown:[0,150]};
      if(shifts[event.key]){event.preventDefault();cancelAnimationFrame(wheelFrame.current);wheelFrame.current=0;wheelTarget.current=null;wheelDirection.current=0;clearPreview();lookRef.current={x:0,y:0};setLandmarkFocus('free');const [dx,dy]=shifts[event.key];applyCamera({...cameraRef.current,x:cameraRef.current.x+dx/cameraRef.current.scale,y:cameraRef.current.y+dy/cameraRef.current.scale});}
      if(event.key==='+'||event.key==='='){event.preventDefault();zoom(1.5);}if(event.key==='-'){event.preventDefault();zoom(1/1.5);}
    }} tabIndex={paused?-1:0} aria-description={t('风景全景，可用方向键移动，加减键缩放')}>
    <CityBackdrop scene={scene} lookRef={floating?lookRef:undefined} response={selected && activeResponse?.id === selected.id ? activeResponse : undefined} still={sceneStill||paused} paused={paused} camera={camera} viewport={viewport} daylight={sunlight.daylight} environment={environment} lightingRetryKey={lightingRetryKey} onLightingStatus={setLightingStatus} onReady={onReady} onError={onError}/>
    <div className="sky-caption" aria-hidden={detailView} inert={detailView}><span>{displayName}</span><p>{holiday.caption}{!!ideas.length && holiday.caption && ' · '}{!ideas.length && holiday.caption ? null : !ideas.length?t('这里还没有灯 · 成为第一个点灯的人'):t(ideas.length>0&&ideas.every(idea=>idea.example)?'{count} 个示例愿望':'{count} 个愿望',{count:ideas.length})}</p>{threeD&&<SceneViewToggle current="2d" twoD={twoDHref(cityId??'')} threeD={threeD.href} threeDLabel="3D"/>}</div>
    <div className="scenery-time-controls" role="group" aria-label={t('场景光照')} data-testid="scenery-time-controls" onPointerDown={event=>event.stopPropagation()}>
      <button type="button" onClick={()=>chooseTime('day')} aria-pressed={effectiveTimeMode==='day'} disabled={paused}><Sun size={14}/>{t('白天')}</button>
      <button type="button" onClick={()=>chooseTime('night')} aria-pressed={effectiveTimeMode==='night'} disabled={paused}><Moon size={14}/>{t('夜晚')}</button>
      <button type="button" onClick={()=>chooseTime('auto')} aria-pressed={effectiveTimeMode==='auto'} disabled={paused||!hasCoordinates} title={t(hasCoordinates?'自动光照按地点和当前时间估算，不代表实时天气。':'暂无地点坐标，暂不能估算当地日照')}><Clock3 size={14}/>{t('随当地日照')}</button>
      {lightingStatus!=='ready'&&<div className="scenery-lighting-status" role="status"><span>{t(lightingStatus==='loading'?'正在调整光线':'光线载入失败，当前画面已保留')}</span>{lightingStatus==='error'&&<button type="button" disabled={paused} onClick={()=>setLightingRetryKey(key=>key+1)}>{t('重试光照')}</button>}</div>}
    </div>
    {destinations.length>1&&onDestination&&<nav className="sky-destinations" aria-label={t('探索另一处风景')}>{destinations.map(destination=><button key={destination.id} onClick={()=>onDestination(destination)} disabled={paused}>{t(destination.name)}<ArrowUpRight size={12}/></button>)}</nav>}
    <div className="sky-swarm sky-flow" data-count={flow.slots.length}>
      {flow.slots.map(slot=>{
        const idea=byId.get(slot.id);
        if(!idea)return null;
        const style={'--lamp-duration':`${6.2+slot.variant%7*.55}s`,'--lamp-delay':`${-slot.variant*2.4}s`,'--lamp-opacity':'1','--lamp-tilt':`${(slot.variant%3-1)*3}deg`} as CSSProperties;
        return <button key={slot.key} ref={element=>flow.bind(slot.key,element)} type="button" className={`sky-lantern ${selected?.id===idea.id?'is-selected':''}`} style={style} disabled={paused} aria-haspopup="dialog" aria-label={'language' in idea ? holiday.title + ' · ' + idea.body : t('愿望：{body}',{body:idea.body.slice(0,100)+(idea.body.length>100?'…':'')})} aria-pressed={active===idea.id} data-idea-id={idea.id} data-flow-slot={slot.key} data-flow-generation={slot.generation}
          onPointerEnter={event=>{if(event.pointerType!=='touch'&&!pointers.current.size)preview(idea.id,event.currentTarget);}}
          onPointerLeave={event=>{if(event.pointerType!=='touch'&&document.activeElement!==event.currentTarget)leaveTimer.current=setTimeout(()=>setActive(value=>value===idea.id?null:value),180);}}
          onFocus={event=>preview(idea.id,event.currentTarget)} onBlur={event=>{if(touchSelected.current!==idea.id&&!(event.relatedTarget as Element|null)?.closest('.sky-wish'))setActive(value=>value===idea.id?null:value);}}
          onClick={event=>{if(performance.now()<ignoreClickUntil.current)return;preview(idea.id,event.currentTarget);if(event.detail===0||(!small&&lastPointer.current!=='touch')){readLantern(idea);return;}if(touchSelected.current===idea.id)readLantern(idea);else touchSelected.current=idea.id;}}>
          <span className="lantern-drift"><PaperLantern index={slot.variant} color={idea.lanternColor}/></span>
        </button>;
      })}
    </div>
    <div className="panorama-dimmer" aria-hidden="true"/>
    {selected&&<div className="sky-wish panorama-glass" data-lantern-color={normalizeLanternColor(selected.lanternColor)} aria-live="polite" data-testid="sky-wish">
      <p dir="auto" lang={'language' in selected ? selected.language : undefined}>{selected.body}</p><div className="sky-wish-meta"><span>{'language' in selected ? holiday.title : <>{selected.example?t('示例')+' · ':''}{localizeType(selected.type)} · {selected.location?localizePlace(selected.location):displayName}</>}</span>
        <button type="button" onPointerEnter={()=>{if(leaveTimer.current)clearTimeout(leaveTimer.current);}} onFocus={()=>preview(selected.id)} onClick={()=>readLantern(selected)} disabled={paused}>{'language' in selected ? holiday.read : t('走近这个愿望')}<ArrowUpRight size={15}/></button></div>
      {small&&<button className="panorama-preview-close" type="button" aria-label={t('收起愿望预览')} onClick={()=>{clearPreview();container.current?.focus({preventScroll:true});}}><X size={16}/></button>}
    </div>}
    {holiday.current && <GreetingDialog city={displayName} cards={holiday.cards} current={holiday.current} open={holiday.open}/>}
    <CityCompanion cityId={cityId} paused={outerPaused} onSelect={onSelect} onEncounterOpen={setEncounterOpen}/>
    <div className="panorama-bottom">
      {sceneStill&&flow.total>flow.slots.length&&<button type="button" className="lantern-flow-next" data-testid="lantern-flow-next" disabled={paused} onClick={()=>{clearPreview();flow.next();}}>{t('换一批灯')}<ArrowUpRight size={14}/></button>}
      <nav className="panorama-controls" aria-label={t('恢复全景视角')}><button type="button" aria-label={t('缩小场景')} disabled={paused||(!onZoomOut&&camera.scale<=minimumSkyScale(viewport)*1.001)} onClick={()=>zoom(1/1.5)}><Minus size={17}/></button><button type="button" aria-label={t('放大场景')} disabled={paused||camera.scale>=maxScale*.9999} onClick={()=>zoom(1.5)}><Plus size={17}/></button><button type="button" aria-label={t('恢复全景视角')} disabled={paused} onClick={()=>{if(floating)focusLandmark('overview');else{clearPreview();applyCamera(initialSkyCamera(viewportRef.current,scene.focus));}}}><RotateCcw size={15}/></button></nav>
    </div>
    <details className="city-scene-note"><summary aria-label={t('场景说明')} title={t('场景说明')}><Info size={16} aria-hidden="true"/></summary><p><span>{t(floating&&landmarks.length?(small?'拖动探看，双指放大细节':'拖动探看，双击建筑看细节'):onZoomOut?'拖动看四周，缩小返回地图':small?'拖动看四周，双指缩放':'拖动看四周，滚轮缩放')}</span><span>{t('风景为艺术演绎，并非实时实景。纸灯与数字对应当前公开愿望。')}</span>{!scene.specific&&<span>{t('这是地区氛围的艺术意境，并非该地点专属地标。')}</span>}<span>{t('自动光照按地点和当前时间估算，不代表实时天气。')}</span></p></details>
  </section>;
}
