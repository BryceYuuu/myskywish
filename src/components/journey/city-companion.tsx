'use client';
import { track } from '@/lib/usage';
import { useEffect, useRef } from 'react';
import { Coffee, X } from 'lucide-react';
import { CITY_SCENES } from '@/lib/city-scenes';
import { useJourney } from '@/lib/use-journey';
import { useLocale } from '@/lib/i18n';
import type { Idea } from '@/lib/types';
import { usePlanet } from '../app-shell';
import AmbientSounds from '../ambient-sounds';
import EncounterButton from './encounter';

export default function CityCompanion({ cityId, paused, onSelect, onEncounterOpen }: { cityId?:string; paused:boolean; onSelect:(idea:Idea)=>void; onEncounterOpen:(open:boolean)=>void }) {
  const { t } = useLocale();
  const { quietMode, setQuietMode } = usePlanet();
  const { journey, ready, visitCity } = useJourney();
  const visited = useRef('');
  const quietTrigger = useRef<HTMLButtonElement>(null), exit = useRef<HTMLButtonElement>(null);
  useEffect(()=>()=>setQuietMode(false),[setQuietMode]);
  useEffect(()=>{ if(cityId) track('scene',cityId); },[cityId]);
  useEffect(()=>{
    if(!quietMode)return;
    exit.current?.focus({preventScroll:true});
    const close=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||document.querySelector('[aria-modal="true"]'))return;
      event.preventDefault();event.stopImmediatePropagation();setQuietMode(false);requestAnimationFrame(()=>quietTrigger.current?.focus({preventScroll:true}));
    };
    document.addEventListener('keydown',close,true);return()=>document.removeEventListener('keydown',close,true);
  },[quietMode,setQuietMode]);
  const identity = journey?.identityKey;
  const hasVisited = journey?.visits.some(visit=>visit.cityId===cityId);
  useEffect(()=>{
    if(!ready||!identity||paused||!cityId||!CITY_SCENES[cityId]||hasVisited)return;
    const key=`${identity}:${cityId}`;
    if(visited.current===key)return;
    // An entered, settled city counts as a visit; preloaded transition frames do not.
    let stopped=false,pending=false,attempt=0;
    let timer:ReturnType<typeof setTimeout>;
    const save=async()=>{
      if(stopped||pending||visited.current===key||document.visibilityState!=='visible')return;
      pending=true;attempt++;
      try { await visitCity(cityId);visited.current=key; }
      catch { if(!stopped&&attempt<3)timer=setTimeout(()=>void save(),3000*attempt); }
      finally { pending=false; }
    };
    const resume=()=>{if(!stopped&&document.visibilityState==='visible'){clearTimeout(timer);attempt=0;timer=setTimeout(()=>void save(),1800);}};
    timer=setTimeout(()=>void save(),1800);
    window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
    return()=>{stopped=true;clearTimeout(timer);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume);};
  },[ready,identity,paused,cityId,hasVisited,visitCity]);
  return <div className="city-companion" data-quiet={quietMode} onPointerDown={event=>event.stopPropagation()}>
    {!quietMode&&<><EncounterButton onSelect={onSelect} onOpenChange={onEncounterOpen} disabled={paused}/><button ref={quietTrigger} type="button" className="quiet-trigger" disabled={paused} onClick={()=>setQuietMode(true)}><Coffee size={16}/>{t('在这里待一会儿')}</button></>}
    {quietMode&&<div className="quiet-tools"><AmbientSounds/><button ref={exit} type="button" className="quiet-exit" onClick={()=>{setQuietMode(false);requestAnimationFrame(()=>quietTrigger.current?.focus({preventScroll:true}));}}><X size={16}/>{t('结束小憩')}</button></div>}
  </div>;
}
