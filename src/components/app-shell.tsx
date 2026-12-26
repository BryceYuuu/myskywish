'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Menu, Pause, Play, Plus, Snowflake, X } from 'lucide-react';
import { api } from '@/lib/api';
import { communityApi } from '@/lib/community-api';
import './community/community.css';
import './christmas-theme.css';
import type { SessionInfo } from '@/lib/types';
import type { LanternColor } from '@/lib/lantern-colors';
import { isChristmasCity, isChristmasSeason, SNOW_EVENT, SNOW_STORAGE_KEY } from '@/lib/christmas-season';
import { LanternMark } from './logo';
import { retryStaticAsset } from '@/lib/static-asset';
import Captcha from './captcha';
import { LocaleProvider, useLocale } from '@/lib/i18n';
import LanguageSwitcher from './language-switcher';
import AmbientAtmosphere from './ambient-atmosphere';
import WinterSnowOverlay from './winter-snow-overlay';
import SceneMistTransition from './cloud-mist-veil';
import AmbientSounds from './ambient-sounds';
import type { CommunityNotification } from '@/lib/community-types';
import { detectDeviceTier } from '@/lib/device-tier';
import { track, trackPage } from '@/lib/usage';

const PublishDialog = dynamic(() => retryStaticAsset(() => import('./flows/publish-dialog')), { ssr: false });
const ChristmasTourDrawer = dynamic(() => retryStaticAsset(() => import('./christmas-tour-drawer')), { ssr: false });
const ReplyArrival = dynamic(() => retryStaticAsset(() => import('./journey/reply-arrival')), { ssr: false });

export type PublishLaunchOptions = { cityId?: string; lanternColor?: LanternColor };

const PlanetContext = createContext<{
  session: SessionInfo | null;
  reducedMotion: boolean;
  publishing: boolean;
  openPublish: (options?: PublishLaunchOptions | React.SyntheticEvent) => void;
  refreshSession: () => Promise<void>;
  revision: number;
  homeRevision: number;
  communityUnread: number;
  quietMode: boolean;
  setQuietMode: (quiet: boolean) => void;
  snowfall: boolean;
  setSnowfall: (on: boolean) => void;
  toggleSnowfall: () => void;
  openChristmasTour: (currentCityId?: string) => void;
}>({
  session: null, reducedMotion: false, publishing: false, openPublish: () => {}, refreshSession: async () => {},
  revision: 0, homeRevision: 0, communityUnread: 0, quietMode: false, setQuietMode: () => {},
  snowfall: false, setSnowfall: () => {}, toggleSnowfall: () => {}, openChristmasTour: () => {},
});
export const usePlanet = () => useContext(PlanetContext);
export default function AppShell({ children }: { children: React.ReactNode }) {
  const admin = usePathname() === '/admin';
  // The operations console needs the locale and sign-in challenge, but no
  // public animations, audio, notification polling or additional session read.
  return <LocaleProvider>{admin
    ? <><div id="main-content">{children}</div><Captcha/></>
    : <AppShellContent>{children}</AppShellContent>}
  </LocaleProvider>;
}
function AppShellContent({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const pathname = usePathname();
  // Keep unrelated routes off the same connection as the globe and city renderer.
  const sourceUrl = process.env.NEXT_PUBLIC_SOURCE_URL || 'https://github.com/BryceYuuu/myskywish';
  const navPrefetch = pathname === '/' || /^\/city-3d\/[a-z]{2}-[a-z0-9-]+$/.test(pathname) ? false : null;
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [manualReducedMotion, setManualReducedMotion] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const reducedMotion = manualReducedMotion || systemReducedMotion;
  const [snowfall, setSnowfallState] = useState(false);
  const [publish, setPublish] = useState(false);
  const [publishOptions, setPublishOptions] = useState<PublishLaunchOptions>({});
  const [tourOpen, setTourOpen] = useState(false);
  const [tourCityId, setTourCityId] = useState<string | undefined>(undefined);
  const [menu, setMenu] = useState(false);
  const [revision, setRevision] = useState(0);
  const [homeRevision, setHomeRevision] = useState(0);
  const [quietMode, setQuietMode] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [arrival, setArrival] = useState<CommunityNotification|null>(null);
  const communityRead = useRef(0), sessionRead = useRef(0);
  const [identityEpoch,setIdentityEpoch] = useState(0);
  const [communityUnread, setCommunityUnread] = useState(0);
  const active3DCityMatch = pathname.match(/^\/city-3d\/([a-z]{2}-[a-z0-9-]+)$/);
  const active3DCityId = active3DCityMatch?.[1];
  const is3DCityRoute = pathname === '/' || pathname.startsWith('/city-3d/');
  const snowNightRoute = pathname === '/city-3d' || !!active3DCityId;

  const setSnowfall = useCallback((next: boolean) => {
    setSnowfallState(next);
    try { localStorage.setItem(SNOW_STORAGE_KEY, String(next)); } catch {}
  }, []);
  const toggleSnowfall = useCallback(() => {
    setSnowfallState(prev => {
      const next = !prev;
      try { localStorage.setItem(SNOW_STORAGE_KEY, String(next)); } catch {}
      return next;
    });
  }, []);
  const openPublish = useCallback((options?: PublishLaunchOptions | React.SyntheticEvent) => {
    const isLaunchOptions = (value: unknown): value is PublishLaunchOptions =>
      typeof value === 'object' && value !== null && !('nativeEvent' in value) && ('cityId' in value || 'lanternColor' in value);
    const valid = isLaunchOptions(options)
      ? { cityId: typeof options.cityId === 'string' ? options.cityId : undefined, lanternColor: options.lanternColor }
      : active3DCityId
        ? { cityId: active3DCityId, ...(isChristmasCity(active3DCityId) && isChristmasSeason() ? { lanternColor: 'christmas' as LanternColor } : {}) }
        : {};
    setPublishOptions(valid);
    setPublish(true);
  }, [active3DCityId]);
  const openChristmasTour = useCallback((currentCityId?: string) => {
    setMenu(false);
    setTourCityId(typeof currentCityId === 'string' ? currentCityId : active3DCityId);
    setTourOpen(true);
  }, [active3DCityId]);

  const refreshCommunity = useCallback(async () => { const ticket=++communityRead.current; try { const value = await communityApi.notifications(); if(ticket!==communityRead.current)return; setCommunityUnread(value.unreadCount); setArrival(value.items.find(item=>!item.read&&item.available&&item.ideaId&&item.replyId)??null); } catch { /* Keep the last confirmed badge until the next read succeeds. */ } }, []);
  const refreshSession = useCallback(async () => { const ticket=++sessionRead.current; try { const next=await api.session(); if(ticket===sessionRead.current)setSession(next); } catch {if(ticket===sessionRead.current)setSession({mode:'maintenance',authenticated:false,admin:false,emailVerified:false,mailAvailable:false});} }, []);
  useEffect(() => {void refreshSession();}, [refreshSession,pathname,revision]);
  useEffect(() => { trackPage(pathname); }, [pathname]);
  useEffect(() => { if (publish) track('publish-open'); }, [publish]);
  useEffect(() => {
    if (!session?.authenticated) { communityRead.current++; setCommunityUnread(0); setArrival(null); return; }
    void refreshCommunity();
    const check = () => { if (document.visibilityState === 'visible') void refreshCommunity(); };
    const timer = setInterval(check, 45000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [session?.authenticated, pathname, revision, refreshCommunity]);
  useEffect(() => {
    const changed = () => { communityRead.current++; setArrival(null); void refreshSession(); void refreshCommunity(); };
    const identityChanged=()=>{communityRead.current++;setArrival(null);setCommunityUnread(0);setIdentityEpoch(value=>value+1);void refreshSession();void refreshCommunity();};
    window.addEventListener('planet:community', changed);window.addEventListener('planet:identity',identityChanged);
    return () => {window.removeEventListener('planet:community', changed);window.removeEventListener('planet:identity',identityChanged);};
  }, [refreshCommunity, refreshSession]);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReducedMotion(query.matches);
    try { setManualReducedMotion(localStorage.getItem('planet-reduce-motion') === 'true'); } catch { /* Device settings still apply when browser storage is unavailable. */ }
    update(); query.addEventListener('change', update); return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SNOW_STORAGE_KEY);
      if (saved === 'true' || saved === 'false') setSnowfallState(saved === 'true');
      else setSnowfallState(snowNightRoute || isChristmasSeason());
    } catch {
      setSnowfallState(snowNightRoute || isChristmasSeason());
    }
    const onSnowSet = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') setSnowfall(detail);
    };
    window.addEventListener('planet:snow-set', onSnowSet);
    return () => window.removeEventListener('planet:snow-set', onSnowSet);
  }, [setSnowfall, snowNightRoute]);
  useEffect(() => {
    document.documentElement.dataset.snow = String(snowfall);
    window.dispatchEvent(new Event(SNOW_EVENT));
  }, [snowfall]);
  useEffect(() => {document.documentElement.dataset.reducedMotion = String(reducedMotion); window.dispatchEvent(new Event('planet:motion'));},[reducedMotion]);
  useEffect(() => { document.documentElement.dataset.tier = detectDeviceTier(); }, []);
  useEffect(() => {setMenu(false);},[pathname]);
  useEffect(()=>{ document.documentElement.dataset.quiet=String(quietMode); return()=>{delete document.documentElement.dataset.quiet;}; },[quietMode]);
  useEffect(()=>{setQuietMode(false);},[pathname]);
  // A site-level choice cannot override the device's accessibility preference.
  const toggleMotion = () => {
    if (systemReducedMotion) return;
    const value = !manualReducedMotion; setManualReducedMotion(value);
    try { localStorage.setItem('planet-reduce-motion', String(value)); } catch { /* Keep this session's choice even without persistent storage. */ }
  };
  const motionLabel = t(systemReducedMotion ? '已按系统设置减少动态' : reducedMotion ? '开启动效' : '减少动态');
  const motionTitle = systemReducedMotion ? t('已按系统设置减少动态。关闭系统此设置后，可在这里开启动效。') : motionLabel;
  const snowLabel = t(snowfall ? '关闭冬夜飘雪' : '开启冬夜飘雪');
  return <PlanetContext.Provider value={{session,reducedMotion,publishing:publish||letterOpen||tourOpen,openPublish,refreshSession,revision,homeRevision,communityUnread,quietMode,setQuietMode,snowfall,setSnowfall,toggleSnowfall,openChristmasTour}}>
    <a className="skip-link" href="#main-content">{t("跳到主要内容")}</a>
    {!is3DCityRoute && <AmbientAtmosphere reducedMotion={reducedMotion} paused={publish||letterOpen||tourOpen} snowfall={snowfall}/>}
    <WinterSnowOverlay active={snowfall && !is3DCityRoute} reducedMotion={reducedMotion} paused={publish||letterOpen||tourOpen} density={pathname === '/' ? 1 : 0.72}/>
    <SceneMistTransition reducedMotion={reducedMotion}/>
    <header className="site-header" inert={quietMode} aria-hidden={quietMode}>
      <Link prefetch={false} className="brand" href="/" aria-label={t("灵感星球首页")} onNavigate={()=>{setHomeRevision(value=>value+1);setMenu(false);setQuietMode(false);}}><span className="brand-mark"><LanternMark/></span><span className="brand-word"><span className="brand-name">{t("灵感星球")}</span><span className="brand-en" aria-hidden="true">INSPIRATION PLANET</span></span></Link>
      {session?.mode==='demo' && <span className="mode-badge"><span/>{t("演示模式")}</span>}
      {session?.mode==='maintenance' && <span className="mode-badge">{t("服务尚未配置 · 只读")}</span>}
      <nav className="desktop-nav" aria-label={t("主导航")}><Link prefetch={navPrefetch} className={pathname==='/explore'?'active':''} href="/explore">{t("热榜")}<span className="nav-dot"/></Link><Link prefetch={navPrefetch} className={pathname.startsWith('/city-3d')?'active':''} href="/city-3d">{t("3D 浮城")}<span className="nav-dot"/></Link><Link prefetch={navPrefetch} data-reply-return className={pathname==='/my'?'active':''} href="/my">{t("我的灯")}{communityUnread > 0 && <span className="community-unread-badge" aria-label={t('{count} 条未读回应',{count:communityUnread})}>{Math.min(99,communityUnread)}{communityUnread>99?'+':''}</span>}</Link><a href={sourceUrl} rel="noopener noreferrer" target="_blank">GitHub</a><span className="nav-divider"/><button className="icon-button motion-toggle" onClick={toggleMotion} title={motionTitle} aria-label={motionLabel} aria-pressed={reducedMotion}>{systemReducedMotion?<Check size={17}/>:reducedMotion?<Play size={17}/>:<Pause size={17}/>}</button>{pathname!=='/'&&pathname!=='/my'&&<button className="button button-primary button-small" onClick={()=>openPublish()}><Plus size={16}/>{t("放飞想法")}</button>}</nav>
      {pathname==='/' && <div id="city-picker-slot" />}
      <div className="header-utilities"><button type="button" className="icon-button snow-toggle" data-testid="snow-toggle" aria-pressed={snowfall} aria-label={snowLabel} title={snowLabel} onClick={toggleSnowfall}><Snowflake size={17} aria-hidden="true"/></button><AmbientSounds onOpen={()=>setMenu(false)}/><LanguageSwitcher/><button data-reply-return className="icon-button mobile-menu-button" aria-label={menu?t("关闭导航"):t("打开导航")} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}{communityUnread>0&&<span className="community-unread-badge" aria-label={t('{count} 条未读回应',{count:communityUnread})}/>}</button></div>
    </header>
    {menu&&!quietMode&&<nav className="mobile-nav" aria-label={t("移动导航")}><Link prefetch={navPrefetch} href="/explore">{t("热榜")}<ArrowUpRight size={18}/></Link><Link prefetch={navPrefetch} href="/city-3d">{t("3D 浮城")}<ArrowUpRight size={18}/></Link><button type="button" onClick={()=>openChristmasTour()}>{t("圣诞雪夜巡礼")}<Snowflake size={17}/></button><Link prefetch={navPrefetch} href={communityUnread>0?'/my?view=responses':'/my'}>{t("我的灯")}{communityUnread>0&&<span className="community-count">{communityUnread}</span>}<ArrowUpRight size={18}/></Link>{pathname!=='/'&&pathname!=='/my'&&<button onClick={()=>{setMenu(false);openPublish();}}>{t("放飞想法")}<Plus size={18}/></button>}<a href={sourceUrl} rel="noopener noreferrer" target="_blank">GitHub<ArrowUpRight size={18}/></a><button onClick={toggleMotion} title={motionTitle} aria-label={motionLabel} aria-pressed={reducedMotion}>{systemReducedMotion?t("已按系统设置减少动态"):t("减少动态")}{reducedMotion?<Check size={18}/>:<Pause size={18}/>}</button></nav>}
    <div id="main-content">{children}</div>
    {publish && <PublishDialog open initialCityId={publishOptions.cityId} initialLanternColor={publishOptions.lanternColor} onClose={()=>setPublish(false)} onPublished={()=>{setRevision(v=>v+1);void refreshSession();}}/>}
    {tourOpen && <ChristmasTourDrawer key={tourCityId} open currentCityId={tourCityId} onClose={()=>setTourOpen(false)} onReleaseInCity={(cityId)=>{setTourOpen(false);openPublish({cityId,lanternColor:'christmas'});}}/>}
    {/* Reading a letter clears the notification while the reader is still open. */}
    {(arrival || letterOpen) && <ReplyArrival key={identityEpoch} notice={arrival} hidden={publish||quietMode||tourOpen||pathname!=='/'} onOpenChange={setLetterOpen}/>}
    <Captcha/>
  </PlanetContext.Provider>;
}
