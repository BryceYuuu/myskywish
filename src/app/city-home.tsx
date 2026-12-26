'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight, Check, Compass, Earth, EyeOff, Feather, Footprints, LayoutGrid, MapPin, Navigation, Search, SlidersHorizontal, Snowflake, X} from 'lucide-react';
import {usePlanet} from '@/components/app-shell';
import {prepareDistrict} from '@/components/city3d/landmarks/districts';
import {warmCityEngine} from '@/components/city3d/warm-engine';
import {cityThumbnail,restoreCityPoster} from '@/lib/city-thumbnails';
import HomePreview from '@/components/home-preview';
import {useLocale} from '@/lib/i18n';
import {CITIES_3D, findCity3D, type City3D} from '@/lib/city3d';
import {cityIntent, cityIntentHandlers} from '@/lib/city-intent';
import {journeyUrl, readCitySeason, arrivalPoster, type CitySeason} from '@/lib/city-season';
import {nextCity, nextStopHint, opensGlobe, readJourney, recordVisit, requestArrival, type CityConnection} from '@/lib/city-journey';
import {earlyPosterCity, takeEarlyArrival} from '@/lib/arrival-boot';
import {cityInvitations} from '@/lib/city-invitations';
import {twoDHref} from '@/lib/scene-view';
import {retryStaticAsset} from '@/lib/static-asset';
import CityScene, { type HomeControls } from './city-3d/city-scene';
import './city-home.css';

const GlobeHome = dynamic(() => retryStaticAsset(() => import('@/components/globe-home')), {ssr:false, loading: HomePreview});
const fallback = findCity3D('cn-nanjing')!;
type Arrival = {city: City3D; source: 'near' | 'recent' | 'default' | 'manual'};

export function ArrivalPreview({city=fallback, skip}: {city?: City3D; skip?: () => void}) {
  const {t}=useLocale();
  const [season,setSeason]=useState<CitySeason>();
  const [early,setEarly]=useState<string>();
  const posterId=findCity3D(early ?? '')?.id ?? city.id;
  const {reducedMotion,snowfall}=usePlanet();
  // The static Suspense fallback knows neither the stop nor this tab's theme.
  const locating=!!skip;
  useEffect(()=>{if(locating){setEarly(earlyPosterCity());setSeason(readCitySeason());}},[locating]);
  return <main className="arrival-preview" data-motion={season&&!reducedMotion ? (season==='christmas'&&snowfall?'snow':'lights') : undefined}>
    {season && <picture>
      <source media="(orientation: portrait)" srcSet={arrivalPoster(posterId,season,true)} />
      <img src={arrivalPoster(posterId,season)} alt="" fetchPriority="high"/>
    </picture>}
    <div role="status"><span>{t('正在找离你最近的城市')}</span>
      <small>{t('位置只在本机用于选城')}</small>
      {skip && <button type="button" onClick={skip}>{t('先看{city}',{city:t(city.name)})}<ArrowRight size={15}/></button>}
    </div>
  </main>;
}

export default function CityHome() {
  const params=useSearchParams();
  const {homeRevision,session}=usePlanet();
  // A preview can measure the handset itself without sending samples back.
  // Keep the meter across city changes even when the next URL omits perf.
  useEffect(()=>{
    if(session?.mode!=='demo'||new URLSearchParams(location.search).get('perf')!=='1')return;
    let cancelled=false,dispose:(()=>void)|undefined;
    void import('@/lib/city-preview-meter').then(({installCityPreviewMeter})=>{
      if(!cancelled)dispose=installCityPreviewMeter();
    }).catch(()=>{ /* Optional diagnostics must not block the city. */ });
    return ()=>{cancelled=true;dispose?.();};
  },[session?.mode]);
  if(opensGlobe(params)) return <GlobeHome/>;
  return <ArrivalPage key={homeRevision} stop={params.get('stop')} requestedSeason={params.get('season')}/>;
}

function ArrivalPage({stop,requestedSeason}: {stop:string|null;requestedSeason:string|null}) {
  const manual=findCity3D(stop ?? '');
  const [arrival,setArrival]=useState<Arrival>();
  const [visits,setVisits]=useState<string[]>([]);
  const [passing,setPassing]=useState<string[]>([]);
  const [locate,setLocate]=useState(0);
  const [pending,setPending]=useState(false);
  const [panel,setPanel]=useState<'cities'|'settings'>();
  const {t,locale}=useLocale();
  const {publishing}=usePlanet();
  const ignore=useRef(false);
  const recent=findCity3D(visits[0]);
  const here:Arrival|undefined=manual ? {city:manual,source:'manual'} : arrival;
  const city=here?.city;
  const selectFallback=useCallback(()=>{
    const last=findCity3D(readJourney()[0]);
    setArrival({city:last ?? fallback,source:last ? 'recent':'default'});
  },[]);

  useEffect(()=>{setVisits(readJourney());},[]);
  useEffect(()=>{
    if(manual || arrival && !pending) return;
    ignore.current=false;
    // Only load the shared engine while locating. The skippable poster
    // stays in place until we have one final destination.
    let cancel:(()=>void)|undefined;
    const start=window.setTimeout(()=>{
      if(!arrival)void warmCityEngine();
      const accept=(match?:City3D)=>{
        setPending(false);
        if(ignore.current)return;
        if(match){
          void prepareDistrict(match.id).catch(()=>{});
          setArrival({city:match,source:'near'});
        } else if(!arrival)selectFallback();
      };
      if(!arrival&&!locate)cancel=takeEarlyArrival(id=>accept(id?findCity3D(id):undefined));
      if(!cancel)cancel=requestArrival(navigator,locate>0,accept);
    },0);
    return ()=>{window.clearTimeout(start);cancel?.();};
  },[manual,arrival,pending,locate,selectFallback]);

  useEffect(()=>{
    const interact=()=>{if(city)ignore.current=true;};
    window.addEventListener('pointerdown',interact,true);
    window.addEventListener('keydown',interact,true);
    return ()=>{window.removeEventListener('pointerdown',interact,true);window.removeEventListener('keydown',interact,true);};
  },[city]);
  useEffect(()=>{setPanel(undefined);},[stop]);

  if(!here || !city)return <ArrivalPreview city={recent} skip={()=>{ignore.current=true;selectFallback();}}/>;
  const go=(destination:City3D,season:CitySeason)=>{
    setPanel(undefined);
    ignore.current=true;
    setPending(false);
    // The URL can already point at the destination during a double tap
    // while the router is still rendering the previous stop.
    const from=new URL(window.location.href);
    if(destination.id===city.id || from.searchParams.get('stop')===destination.id)return;
    // Fetch the chosen district in parallel with the navigation. Construction
    // still waits for the active scene and its cancellation signal.
    void prepareDistrict(destination.id).catch(()=>{});
    // A departure can precede the first frame. Keep a bounded session-only
    // list for routing. The actual journal is updated only after visibility.
    setPassing(prior=>[city.id,...prior.filter(id=>id!==city.id)].slice(0,8));
    // A location fallback reads the most recent visit. Freeze the departure
    // before leaving so Back still returns here after a reload or a theme change.
    if(!manual || requestedSeason!==season){
      from.searchParams.set('stop',city.id);
      from.searchParams.set('season',season);
      window.history.replaceState(null,'',from.pathname+from.search+from.hash);
    }
    window.history.pushState(null,'',journeyUrl(season,destination.id));
  };
  const retry=(season:CitySeason)=>{
    setPanel(undefined);
    if(manual){
      setArrival({city:manual,source:'manual'});
      window.history.pushState(null,'',journeyUrl(season));
    }
    setPending(true);
    setLocate(n=>n+1);
  };
  const title=(place:City3D)=>locale==='en'?place.nameEn:t(place.name);
  const next=nextCity(city,visits,passing);
  const controls=(scene:HomeControls)=><Journey key={city.id} {...{city,scene,next,visits,title,panel,setPanel,pending}}
    go={destination=>go(destination,scene.season)} retry={()=>retry(scene.season)}
    source={here.source} onVisit={()=>setVisits(recordVisit(city.id,visits))}/>;
  return <CityScene city={city} home={{controls,paused:!!panel||publishing,requestedSeason}}/>;
}

type Panel='settings'|'cities'|undefined;

function warmNextStop(id:string,season:CitySeason) {
  const link=(navigator as Navigator & {connection?: CityConnection}).connection;
  const hint=nextStopHint(link);
  if(document.hidden || hint==='none')return;
  const poster=document.createElement('link');
  poster.rel='prefetch';
  poster.as='image';
  poster.fetchPriority='low';
  poster.href=arrivalPoster(id,season,window.matchMedia('(orientation: portrait)').matches);
  document.head.appendChild(poster);
  // Share the hover budget and duplicate protection. Disconnecting the
  // poster invalidates pending work without cancelling a user's selection.
  if(hint==='map')cityIntent.request(id,false,()=>poster.isConnected);
  const stop = cityIntent.district(id,'next',prepareDistrict);
  return ()=>{stop?.();poster.remove();};
}

type JourneyProps={
  city:City3D; next:City3D; scene:HomeControls; visits:string[]; title:(place:City3D)=>string;
  go:(destination:City3D)=>void; retry:()=>void; source:Arrival['source']; panel:Panel;
  setPanel:(value:Panel)=>void; onVisit:()=>void; pending:boolean;
};

function Journey({city,scene,next,visits,title,go,retry,source,panel,setPanel,onVisit,pending}:JourneyProps) {
  const {t,locale}=useLocale();
  const {session}=usePlanet();
  const [slot,setSlot]=useState<HTMLElement|null>(null);
  const visited=useRef(false);
  useEffect(()=>{setSlot(document.getElementById('city-picker-slot'));},[]);
  useEffect(()=>{
    if(!scene.visible || visited.current)return;
    visited.current=true;
    onVisit();
  },[scene.visible,onVisit]);
  useEffect(()=>{
    // The teahouse is Nanjing's default view. Apply the same idle and
    // connection limits as other arrivals while its next-stop button is visible.
    if(!scene.visible || (scene.inStreet && city.id!=='cn-nanjing') || panel || pending)return;
    let release:(()=>void)|undefined;
    const timer=window.setTimeout(()=>{release=warmNextStop(next.id,scene.season);},1200);
    return ()=>{window.clearTimeout(timer);release?.();};
  },[scene.visible,scene.inStreet,panel,pending,next.id,scene.season,city.id]);
  const status=pending ? t('正在定位') : source==='near'?t('离你最近') : source==='recent'?t('上次停留') : source==='default'?t('未定位，先看这里'):'';
  return <div className="journey" data-entry={source}>
    {slot && createPortal(<button type="button" className="journey-picker" onClick={()=>setPanel('cities')}>
      <LayoutGrid size={16}/>{t('选城市')}</button>,slot)}
    <div className="journey-caption">
      <div className="journey-kicker">
        {status && <><MapPin size={13}/>{status}<i/></>}
        <span>{t('已到访 {count} 座城',{count:visits.length})}</span>
      </div>
      <div className="journey-name"><h1>{title(city)}</h1>
        <span lang="en">{locale==='en'?city.name:city.nameEn}</span></div>
      <p>{locale==='zh-CN'?cityInvitations[city.id]:scene.street ?? title(city)}</p>
    </div>
    <div className="journey-buttons">
      <button className="journey-release" type="button" onClick={scene.publish}><Feather size={19}/>{t('放盏灯')}</button>
      <button {...cityIntentHandlers(next.id)} className="journey-next" type="button" onClick={()=>go(next)}>
        <img src={cityThumbnail(next.id,scene.season,'next')} alt="" decoding="async" fetchPriority="low"
          onError={e=>restoreCityPoster(e.currentTarget,next.id,scene.season)}/>
        <span><small>{t('下一站')}</small><b>{title(next)}</b></span><ArrowRight size={18}/>
      </button>
    </div>
    <div className="journey-tools" data-ready={scene.visible}>
      {scene.read && <button type="button" className="journey-read" onClick={scene.read}>
        <i/>{t(session?.mode==='demo'?'读示例灯':'读一盏灯')}</button>}
      {scene.street && scene.visible && <button type="button" onClick={scene.toggleStreet} aria-pressed={scene.inStreet}>
        <Footprints size={17}/>{scene.inStreet?t('回到地标'):scene.street}</button>}
      <button type="button" className="journey-settings" aria-label={t('场景设置')} onClick={()=>setPanel('settings')}><SlidersHorizontal size={17}/></button>
    </div>
    {panel && <Sheet title={t(panel==='cities'?'选城市':'场景设置')} close={()=>setPanel(undefined)}>
      {panel==='cities' ? <Destinations {...{city,visits,go,title,retry}} season={scene.season} ready={scene.visible && !pending}/> : <>
        <div className="journey-actions">
          <button aria-pressed={scene.season==='christmas'} onClick={()=>{scene.toggleSeason();setPanel(undefined);}}><Snowflake size={16}/>{t(scene.season==='christmas'?'平日夜景':'圣诞雪夜')}</button>
          <button onClick={()=>{setPanel(undefined);scene.quiet();}}><EyeOff size={16}/>{t('静赏夜景')}</button>
          <Link href={twoDHref(city.id)} prefetch={false}>2D</Link>
          <Link href="/?view=globe" prefetch={false}><Earth size={16}/>{t('地球')}</Link>
        </div>
        <div className="journey-adjust" onClick={event=>{
          if((event.target as HTMLElement).closest('button')?.closest('[aria-label$="取景"]'))setPanel(undefined);
        }}>{scene.settings}</div>
      </>}
    </Sheet>}
  </div>;
}

function Sheet({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const {t}=useLocale();
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog className="journey-sheet" aria-label={title} ref={dialog} onCancel={close}
    onClick={event=>{if(event.target===dialog.current)close();}}>
    <section><header><h2>{title}</h2><button type="button" onClick={close} aria-label={t('关闭')}><X size={20}/></button></header>
    {children}</section>
  </dialog>;
}

function Destinations({city,visits,title,go,retry,season,ready}:Pick<JourneyProps,'city'|'visits'|'title'|'go'|'retry'>&{season:CitySeason;ready:boolean}) {
  const {t}=useLocale();
  const [search,setSearch]=useState('');
  const [tab,setTab]=useState('全部');
  const [limit,setLimit]=useState(12);
  const [composing,setComposing]=useState(false);
  // Let a quick search or a tap bypass the initial dozen thumbnail transfers.
  // Names and tap targets never wait on images, including during IME input.
  const [gallery,setGallery]=useState(false);
  useEffect(()=>{
    const timer=window.setTimeout(()=>setGallery(true),180);
    return ()=>window.clearTimeout(timer);
  },[]);
  const term=search.trim().toLowerCase();
  const seen=new Set(visits);
  const list=tab==='已到访'?visits.map(id=>findCity3D(id)!):CITIES_3D;
  const cities=list.filter(c=>(tab!=='未到访'||!seen.has(c.id)) &&
    [c.name,c.nameEn,c.id,title(c)].some(n=>n.toLowerCase().includes(term)));
  const match = ready && !composing && term && cities.length===1 ? cities[0].id : undefined;
  useEffect(()=>{
    if(!match || match===city.id)return;
    const stop=cityIntent.district(match,'search',prepareDistrict);
    // Reuse the prefetch budget and defer large binaries to confirmed taps
    // unless the browser reports fast Wi-Fi or a wired connection.
    const link=(navigator as Navigator & {connection?:CityConnection}).connection;
    let active=true;
    if(nextStopHint(link)==='map')cityIntent.request(match,false,()=>active);
    return ()=>{active=false;stop?.();};
  },[city.id,match,term]);
  return <>
    <div className="journey-search"><Search size={17}/>
      <input type="search" aria-label={t('搜索城市')} placeholder={t('搜索城市')} value={search}
        onCompositionStart={()=>setComposing(true)} onCompositionEnd={()=>setComposing(false)}
        onChange={e=>{setSearch(e.target.value);setLimit(12);}}/>
      <button onClick={retry}><Navigation size={15}/>{t('重新定位')}</button>
    </div>
    <div className="journey-filter">
      {['全部','未到访','已到访'].map(item=><button key={item} aria-pressed={item===tab} onClick={()=>{setTab(item);setLimit(12);}}>{t(item)}</button>)}
      <span>{visits.length} / {CITIES_3D.length}</span>
    </div>
    <div className="journey-list" key={tab+term} onScroll={event=>{
      const el=event.currentTarget;
      if(el.scrollTop+el.clientHeight>el.scrollHeight-250 && limit<cities.length)setLimit(n=>n+12);
    }}>
      {!cities.length && <p>{t('没有匹配的城市')}</p>}
      {cities.slice(0,limit).map(c=><button key={c.id} {...(c.id!==city.id && cityIntentHandlers(c.id))} type="button" onClick={()=>go(c)} aria-current={c.id===city.id?'location':undefined}>
        {gallery && <img alt="" src={cityThumbnail(c.id,season)} loading="lazy" decoding="async" fetchPriority="low"
          onError={e=>restoreCityPoster(e.currentTarget,c.id,season)}/>}
        <b>{title(c)}</b>{seen.has(c.id)&&<Check size={16} aria-label={t('已到访')}/>}
      </button>)}
      {cities.length>limit && <button className="journey-more" type="button" onClick={()=>setLimit(n=>n+12)}>{t('加载更多')}</button>}
    </div>
    <Link className="journey-globe" prefetch={false} href="/?view=globe"><Compass size={16}/>{t('探索地球')}<ArrowRight size={15}/></Link>
  </>;
}
