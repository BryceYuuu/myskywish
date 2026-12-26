'use client';
import { CHRISTMAS_CITY_TOURS } from '@/lib/christmas-season';
import { useLocale } from '@/lib/i18n';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Info, RotateCcw, Snowflake } from 'lucide-react';
import { api } from '@/lib/api';
import { type Idea, type PublicResult } from '@/lib/types';
import { readFilters } from '@/lib/filters';
import { retryStaticAsset } from '@/lib/static-asset';
import { usePlanet } from './app-shell';
import Globe from './globe/globe';
import HomeHero from './home-hero';
import EncounterButton from './journey/encounter';

const DetailDrawer = dynamic(() => retryStaticAsset(() => import('./detail-drawer')), { ssr: false });
const EMPTY:PublicResult={ideas:[],total:0,points:[],unlocated:0};
export default function Explorer() {
  const { t, locale } = useLocale();
  const {session,reducedMotion,publishing,openPublish,revision,homeRevision,openChristmasTour}=usePlanet();const router=useRouter();const pathname=usePathname();const params=useSearchParams();
  const serialized=params.toString();const filters=useMemo(()=>readFilters(new URLSearchParams(serialized)),[serialized]);const selected=params.get('idea');
  const [data,setData]=useState<PublicResult>(EMPTY);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [reset,setReset]=useState(0);const [hidden,setHidden]=useState<string[]>([]);const [journey,setJourney]=useState(()=>params.has('city'));/* a ?city= link opens on that city, never on the home page first */
  const [encounterOpen,setEncounterOpen]=useState(false);
  const [documentVisible,setDocumentVisible]=useState(true);
  useEffect(()=>{const update=()=>setDocumentVisible(document.visibilityState==='visible');update();document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
  const heroMotion=reducedMotion?'still':selected||publishing||encounterOpen||journey||!documentVisible?'paused':'running';
  const filterKey=JSON.stringify(filters);const scrollRef=useRef(0);
  const load=useCallback(async()=>{setLoading(true);setError('');try{setData(await api.list(JSON.parse(filterKey)));}catch(e){setError((e as Error).message);}finally{setLoading(false);}},[filterKey]);
  useEffect(()=>{let active=true;const timer=setTimeout(()=>{setLoading(true);api.list(JSON.parse(filterKey)).then(v=>{if(active){setData(v);setError('');}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});},filters.q?220:0);return()=>{active=false;clearTimeout(timer);};},[filterKey,revision,filters.q]);
  const refreshHidden=()=>{try{setHidden(JSON.parse(localStorage.getItem('planet-hidden')||'[]'));}catch{setHidden([]);}};
  useEffect(refreshHidden,[]);
  const select=(idea:Idea)=>{scrollRef.current=window.scrollY;const next=new URLSearchParams(serialized);next.set('idea',idea.id);router.push(`${pathname}?${next}`,{scroll:false});};
  const close=()=>{const next=new URLSearchParams(serialized);next.delete('idea');router.replace(pathname+(next.size?`?${next}`:''),{scroll:false});requestAnimationFrame(()=>window.scrollTo(0,scrollRef.current));};
  const hiddenIds=useMemo(()=>new Set(hidden),[hidden]);
  const points=useMemo(()=>data.points.map(p=>{const ideas=p.ideas.filter(i=>!hiddenIds.has(i.id));return {...p,ideas,count:ideas.length};}).filter(p=>p.count),[data.points,hiddenIds]);
  return <main className={`home-scene${journey?' is-journey':''}`}>
    <>
      <div className="space-grain" aria-hidden="true"/><div className="space-stars" aria-hidden="true"/>
      <HomeHero motion={heroMotion} hidden={journey} actions={<><button className="button button-primary launch-button" onClick={()=>openPublish()}>{t("放飞一个想法")}</button><EncounterButton onSelect={select} onOpenChange={setEncounterOpen} disabled={publishing}/></>} extra={<button type="button" className="christmas-home-pill" data-testid="christmas-home-pill" onClick={()=>openChristmasTour()}><span className="christmas-home-pill-icon" aria-hidden="true"><Snowflake size={14}/></span><span className="christmas-home-pill-copy"><strong>{t('圣诞雪夜巡礼')}</strong><span>{t('{count} 座城已点亮', { count: CHRISTMAS_CITY_TOURS.length })}</span></span><ArrowRight size={14} className="christmas-home-pill-arrow" aria-hidden="true"/></button>}/>
      <div className="globe-stage"><Globe points={points} reducedMotion={reducedMotion} paused={!!selected||publishing||encounterOpen} onSelect={select} onJourneyChange={setJourney} resetKey={reset+homeRevision}/></div>
      {<div className="world-chrome" aria-hidden={journey} inert={journey}>
        <div className="scene-bottom"><div className="globe-help"><span>{t("拖动地球，滚轮靠近城市")}</span><button className="icon-button" aria-label={t("恢复视角")} title={t("恢复视角")} onClick={()=>setReset(v=>v+1)}><RotateCcw size={16}/></button></div><div className="scene-count">{loading?t("连接中…"):t(session?.mode==='demo'?'{count} 盏示例的灯':'{count} 盏公开的灯',{count:data.total})}<details className="scene-info"><summary aria-label={t("光点说明")}><Info size={15}/></summary><p>{t(session?.mode==='demo'?'每一盏灯对应一条明确标记的示例内容。亮度仅表示当前筛选后的数量，位置为区域示意。':'每一盏灯对应一条已审核的公开内容。亮度仅表示当前筛选后的数量，位置为区域示意。')}<Link href="/guidelines">{t("了解这颗星球 ↗")}</Link></p></details></div></div>
      </div>}
      {error&&<div className="scene-error notice error" role="alert">{t(error)}<button onClick={load}>{t("重试")}</button></div>}
    </>
    {selected&&<DetailDrawer id={selected} onClose={close} onHide={()=>{close();refreshHidden();}}/>}
  </main>;
}
