'use client';
import { track } from '@/lib/usage';
import { useLocale } from '@/lib/i18n';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Flame, Lightbulb, MapPin, MessageCircle, Search, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { communityApi } from '@/lib/community-api';
import { inferTag, type IdeaTag } from '@/lib/infer-tag';
import { TAGS, TYPES, TYPE_SHORT, type IdeaInput, type IdeaType, type OwnIdea, type Place, type SessionInfo } from '@/lib/types';
import FocusDialog from './focus-dialog';
import AccountPanel from './account-panel';
import LanternColorPicker from './lantern-color-picker';
import ShareDialog from '../share-dialog';
import { triggerSceneMist, useSceneMistWarmup } from '../cloud-mist-veil';
import { isChristmasSeason } from '@/lib/christmas-season';
import { LANTERN_COLORS, normalizeLanternColor, type LanternColor } from '@/lib/lantern-colors';
import { rememberOwnLantern } from '@/lib/own-lantern';
import { DEFAULT_NICKNAME, MAX_NICKNAME_LENGTH, readSavedNickname, writeSavedNickname } from '@/lib/nickname-storage';
import { LOCATIONS } from '@/lib/locations';
import { threeDFor, twoDHref } from '@/lib/scene-view';

const Lantern3D = dynamic(() => import('../lantern/lantern-3d'), { ssr: false });

const DRAFT_KEY = 'inspiration-planet:publish-draft:v1';
const empty = (): IdeaInput => ({ type: 'dream', body: '', lanternColor: 'amber', tags: [], intent: '希望得到建议', acceptsContact: false, consent: false });
const count = (text: string) => Array.from(text.trim()).length;
const isTag = (value: unknown): value is IdeaTag => typeof value === 'string' && (TAGS as readonly string[]).includes(value);
const kindIcons = { dream: Sparkles, idea: Lightbulb, need: MessageCircle };
type Placement = { location: Place | null; source: 'ip' | 'unavailable'; message?: string };
/** Only the city is ever recorded. The author's last explicit choice stays on this device, apart from the draft. */
const CITY_KEY = 'inspiration-planet:publish-city:v1';
const CITIES = LOCATIONS.filter(place => place.level === 'city').sort((a, b) => Number(b.country === 'CN') - Number(a.country === 'CN') || a.countryName.localeCompare(b.countryName, 'zh-Hans-CN'));
const findCity = (id: unknown) => CITIES.find(place => place.id === id) ?? null;

export default function PublishDialog({ open, onClose, onPublished, editIdea, initialCityId, initialLanternColor }: { open: boolean; onClose: () => void; onPublished?: () => void; editIdea?: OwnIdea; initialCityId?: string; initialLanternColor?: LanternColor }) {
  const { t, locale, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  const [input, setInput] = useState<IdeaInput>(empty);
  const [emailNotifications, setEmailNotifications] = useState(false), [preferenceReady, setPreferenceReady] = useState(false);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [manualTag, setManualTag] = useState<IdeaTag | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [city, setCity] = useState<Place | null>(null);
  const [cityOpen, setCityOpen] = useState(false), [cityQuery, setCityQuery] = useState('');
  const [phase, setPhase] = useState<'form' | 'fold' | 'flight' | 'complete'>('form');
  const [rising, setRising] = useState(false), [kindled, setKindled] = useState(false);
  const [savedStatus, setSavedStatus] = useState<OwnIdea['status']>('pending');
  const [savedIdea, setSavedIdea] = useState<OwnIdea | null>(null);
  const [sharing, setSharing] = useState(false);
  const shareTriggerRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [error, setError] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [reduced, setReduced] = useState(false);
  const systemReduced = useReducedMotion();
  const idempotency = useRef('');
  const saving = useRef(false);
  const accountPending = useRef(false);
  const initialized = useRef(false);
  const tag = manualTag ?? inferTag(input.body);
  const setAccountRequestBusy = (value: boolean) => { accountPending.current = value; setAccountBusy(value); };
  const update = <K extends keyof IdeaInput>(key: K, value: IdeaInput[K]) => setInput(previous => ({ ...previous, [key]: value }));
  const saveDraft = () => {
    // Public text, paper colour and the user's tag choice only; never copy account or location data.
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ type: input.type, body: input.body, manualTag, lanternColor: normalizeLanternColor(input.lanternColor), idempotencyKey: idempotency.current }));
  };

  useEffect(() => {
    const updateMotion = () => setReduced(document.documentElement.dataset.reducedMotion === 'true');
    updateMotion(); window.addEventListener('planet:motion', updateMotion);
    return () => window.removeEventListener('planet:motion', updateMotion);
  }, []);

  useLayoutEffect(() => {
    if (!open) { initialized.current = false; return; }
    setPhase('form'); setRising(false); setKindled(false); setSavedStatus('pending'); setSavedIdea(null); setSharing(false); setError(''); setDraftMessage(''); setBusy(false); setAccountRequestBusy(false); setTagsOpen(false); setCityOpen(false); setCityQuery(''); saving.current = false;
    setReduced(document.documentElement.dataset.reducedMotion === 'true');
    if (editIdea) {
      setInput({ type: editIdea.type, body: editIdea.body, lanternColor: normalizeLanternColor(editIdea.lanternColor), nickname: editIdea.nickname === DEFAULT_NICKNAME ? '' : editIdea.nickname, tags: [], intent: editIdea.intent, acceptsContact: false, consent: false });
      setManualTag(isTag(editIdea.tags[0]) ? editIdea.tags[0] : null);
    } else {
      let restored = empty(); let restoredTag: IdeaTag | null = null;
      idempotency.current = crypto.randomUUID();
      try {
        const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null');
        if (saved && typeof saved.body === 'string' && typeof saved.type === 'string' && Object.hasOwn(TYPES, saved.type)) {
          restored = { ...empty(), type: saved.type, body: saved.body, lanternColor: normalizeLanternColor(saved.lanternColor) };
          restoredTag = isTag(saved.manualTag) ? saved.manualTag : Array.isArray(saved.tags) && isTag(saved.tags[0]) ? saved.tags[0] : null;
          if (typeof saved.idempotencyKey === 'string') idempotency.current = saved.idempotencyKey;
          if (restored.body) setDraftMessage('已恢复草稿');
        }
      } catch { /* Draft storage may be disabled; publishing remains available. */ }
      const savedNickname = readSavedNickname();
      if (savedNickname) restored = { ...restored, nickname: savedNickname };
      if (initialLanternColor && !restored.body) {
        restored = { ...restored, lanternColor: normalizeLanternColor(initialLanternColor) };
      }
      setInput(restored); setManualTag(restoredTag);
      const explicitCity = initialCityId ? findCity(initialCityId) : null;
      if (explicitCity) {
        setCity(explicitCity);
      } else {
        try { setCity(findCity(localStorage.getItem(CITY_KEY))); } catch { setCity(null); }
      }
    }
    initialized.current = true;
  }, [open, editIdea, initialCityId, initialLanternColor]);

  useEffect(() => {
    if (!open) return;
    let active = true; setPlacement(null); setSession(null); setEmailNotifications(false); setPreferenceReady(false);
    communityApi.notificationPreferences().then(value => { if (active) { setEmailNotifications(value.emailNotifications); setPreferenceReady(true); } }).catch(error => { if (active) setError(error.message); });
    api.session().then(value => { if (active) setSession(value); }).catch(error => { if (active) setError(error.message); });
    api.placement().then(value => {
      if (!active) return; setPlacement(value);
      // A recognised network city is the starting suggestion; the author's own choice always wins.
      if (value.location?.level === 'city') setCity(current => current ?? findCity(value.location?.id));
    }).catch(() => { if (active) setPlacement({ location: null, source: 'unavailable' }); });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open || editIdea || phase !== 'form' || !initialized.current) return;
    const timer = setTimeout(() => {
      try { saveDraft(); }
      catch { setDraftMessage('此浏览器无法保存草稿'); }
    }, 350);
    return () => clearTimeout(timer);
  }, [input, manualTag, open, editIdea, phase]);

  useEffect(() => {
    if (phase === 'fold') { const timer = setTimeout(() => setPhase('flight'), 220); return () => clearTimeout(timer); }
    if (phase !== 'flight') return;
    // The lantern catches fire first, then rises out of the sky.
    const kindle = setTimeout(() => setKindled(true), 60);
    const ignite = setTimeout(() => setRising(true), reduced || systemReduced ? 0 : 750);
    const timer = setTimeout(() => setPhase('complete'), reduced || systemReduced ? 200 : 4300);
    return () => { clearTimeout(kindle); clearTimeout(ignite); clearTimeout(timer); };
  }, [phase, reduced, systemReduced]);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (saving.current || accountPending.current || phase !== 'form') return;
    setError('');
    if (count(input.body) < 5 || count(input.body) > 1000) { setError('写下 5–1000 个字符就好。'); return; }
    if (!input.consent) { setError('请确认审核后公开的授权。'); return; }
    if (!editIdea && emailNotifications && !session?.emailVerified) { setError('请先验证邮箱，或取消邮件提醒。'); return; }
    if (!editIdea && emailNotifications && !session?.mailAvailable) { setError('邮件提醒暂不可用，请取消提醒后放飞，或稍后重试。'); return; }
    const trimmedNickname = (input.nickname ?? '').trim();
    if (Array.from(trimmedNickname).length > MAX_NICKNAME_LENGTH) { setError('昵称最多填写 24 个字符'); return; }
    saving.current = true; setBusy(true);
    const payload: IdeaInput & {emailNotifications?:boolean} = { ...input, nickname: trimmedNickname || undefined, acceptsContact:false, title: undefined, tags: [tag], ...(!editIdea && city ? { locationId: city.id } : {}), ...(!editIdea && preferenceReady ? {emailNotifications} : {}) };
    try {
      // Only a city from the fixed list is sent; the server validates it, and without one it falls back to network-region placement.
      const saved = editIdea ? await api.edit(editIdea.id, payload) : await api.publish(payload, idempotency.current);
      writeSavedNickname(trimmedNickname);
      setSavedIdea(saved); setSavedStatus(saved.status); if (!editIdea) track('publish-done');
      if (!editIdea) { try { localStorage.removeItem(DRAFT_KEY); } catch {} rememberOwnLantern(saved.id, saved.location ?? city ?? placement?.location ?? null, saved.lanternColor ?? input.lanternColor); }
      setPhase(editIdea || reduced || systemReduced ? 'complete' : 'fold'); onPublished?.();
    } catch (error) { setError(error instanceof Error ? error.message : '没能保存，愿望还在这里，请再试一次。'); }
    finally { saving.current = false; setBusy(false); }
  }
  function close() {
    if (saving.current || accountPending.current || phase === 'fold' || sharing) return;
    if (!editIdea && phase === 'form') { try { saveDraft(); } catch {} }
    onClose();
  }
  const flyTarget = useMemo(() => {
    const loc = savedIdea?.location ?? city ?? placement?.location ?? null;
    if (!loc) return null;
    const threeD = threeDFor(loc.id);
    if (threeD) return { href: threeD.href, label: localizePlace(loc), is3d: true };
    if (loc.level === 'city') return { href: twoDHref(loc.id), label: localizePlace(loc), is3d: false };
    return null;
  }, [savedIdea, city, placement, localizePlace]);
  useSceneMistWarmup(open && !!flyTarget && phase === 'complete');
  const savedColorId = normalizeLanternColor(savedIdea?.lanternColor ?? input.lanternColor);
  const savedPalette = LANTERN_COLORS[savedColorId];
  const festiveComplete = savedColorId === 'christmas' || isChristmasSeason();
  const place = editIdea ? editIdea.location : placement?.location;
  const placementText = editIdea ? editIdea.location ? t('已放飞在 {place}',{place:localizePlace(editIdea.location)}) : t('未标注地区')
    : city ? t('放飞到 · {place}',{place:localizePlace(city)}) : placement === null ? t('正在辨认网络地区…') : placement.source === 'ip' && place ? t('按网络地区放飞 · {place}',{place:localizePlace(place)}) : t('选择城市 · 可不选');
  const chooseCity = (next: Place | null) => {
    setCity(next); setCityOpen(false); setCityQuery('');
    try { if (next) localStorage.setItem(CITY_KEY, next.id); else localStorage.removeItem(CITY_KEY); } catch { /* the choice still applies to this lantern */ }
  };
  const cityMatches = useMemo(() => {
    const q = cityQuery.trim().toLocaleLowerCase();
    return (q ? CITIES.filter(place => [place.name, place.countryName, localizePlace(place)].some(name => name.toLocaleLowerCase().includes(q))) : CITIES);
  }, [cityQuery, localizePlace]);

  return <>
  <FocusDialog open={open} onClose={close} closeDisabled={busy || accountBusy || phase === 'fold' || sharing} title={editIdea ? t("编辑我的灯") : t("放飞一个想法")} className={`publish-dialog publish-minimal ${phase !== 'form' && phase !== 'fold' ? 'publish-success-dialog' : ''}`}>
    {phase === 'form' || phase === 'fold' ? <motion.form onSubmit={submit} className="publish-form" aria-busy={busy || accountBusy || phase === 'fold'} initial={false} animate={phase === 'fold' ? { opacity: 0, scale: .9, clipPath: 'inset(16% 14% 24% 14% round 24px)' } : { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 0px)' }} transition={{ duration: reduced || systemReduced ? 0 : .22, ease: 'easeInOut' }} style={{ pointerEvents: phase === 'fold' ? 'none' : undefined }}>
      <header className="publish-minimal-heading"><h2>{editIdea ? t("编辑愿望") : t("写下愿望")}</h2></header>
      {editIdea?.status === 'approved' && <p className="publish-edit-note">{t("保存后暂时下线，重新审核后公开。")}</p>}
      <fieldset className="publish-kind"><legend className="sr-only">{t("内容类型")}</legend>{(Object.keys(TYPES) as IdeaType[]).map(type => { const Icon=kindIcons[type];return <label className={`${input.type === type ? 'selected' : ''} publish-kind-${type}`} key={type}><input type="radio" name="idea-type" aria-label={localizeType(type,true)} value={type} checked={input.type === type} onChange={() => update('type', type)} /><Icon size={15} aria-hidden="true"/><span>{localizeType(type)}</span></label>;})}</fieldset>
      <label className="sr-only" htmlFor="publish-body">{t("写下你的想法")}</label>
      <textarea className="publish-paper" id="publish-body" value={input.body} disabled={busy} onChange={event => update('body', event.target.value)} placeholder={input.type === 'dream' ? t("一直想做的那件事，是什么？") : input.type === 'idea' ? t("你有什么好的创意，可以是创业的想法，可以是你脑海中的发明，可以是让世界变得好一点的任何东西。") : t("说说那个还没被解决的问题。")} aria-describedby="publish-body-count" required />
      <div className="publish-wick" aria-hidden="true" data-ready={count(input.body) >= 5}><span className="publish-wick-bar"><i style={{ width: `${Math.min(count(input.body) / 5, 1) * 100}%` }}/></span><span>{count(input.body) >= 5 ? t('灯芯已经准备好了') : t('再写 {count} 个字，灯芯就能点燃', { count: 5 - count(input.body) })}</span></div>
      <div className="publish-paper-foot"><span>{t(draftMessage) || (input.body ? t("草稿留在这台设备") : '')}</span><span id="publish-body-count" className={count(input.body) > 1000 ? 'flow-error' : ''}>{count(input.body)} / 1000</span></div>
      <LanternColorPicker value={normalizeLanternColor(input.lanternColor)} onChange={color => update('lanternColor', color)} disabled={busy || accountBusy || phase === 'fold'} />
      <div className="publish-meta-row"><button className="publish-tag-chip" type="button" aria-expanded={tagsOpen} aria-controls="publish-tag-options" aria-label={`${t('选择一个领域')} · ${localizeTag(tag)}`} onClick={() => { setTagsOpen(!tagsOpen); setCityOpen(false); }} title={manualTag ? t("你选择的领域，不会随正文变化") : t("按正文关键词推荐，可自行修改")}><span>{localizeTag(tag)}</span><ChevronDown size={12} aria-hidden="true"/></button>{editIdea ? <span className="publish-placement" title={t("网络出口地区仅用于区域示意，不是实时或精确位置。")}><MapPin size={12} aria-hidden="true"/>{placementText}</span>
        : <button className="publish-placement publish-city-chip" type="button" aria-expanded={cityOpen} aria-controls="publish-city-options" aria-label={`${t('选择放飞的城市')} · ${placementText}`} onClick={() => { setCityOpen(!cityOpen); setTagsOpen(false); }} title={t('只记录城市，不记录具体位置')}><MapPin size={12} aria-hidden="true"/>{placementText}<ChevronDown size={12} aria-hidden="true"/></button>}</div>
      {cityOpen && !editIdea && <div id="publish-city-options" className="publish-city-options" role="group" aria-label={t('选择放飞的城市')}>
        <label className="publish-city-search"><Search size={13} aria-hidden="true"/><input type="search" value={cityQuery} onChange={event => setCityQuery(event.target.value)} placeholder={t('搜索城市')} aria-label={t('搜索城市')} autoFocus /></label>
        <p className="publish-city-note">{t('灯笼会出现在这座城市的天空，只记录城市，不记录具体位置。')}</p>
        <div className="publish-city-list">
          <button type="button" aria-pressed={!city} onClick={() => chooseCity(null)}>{t('不标注城市')}</button>
          {cityMatches.map(option => <button type="button" key={option.id} aria-pressed={city?.id === option.id} onClick={() => chooseCity(option)}>{localizePlace(option)}{option.country !== 'CN' && <small>{localizePlace(option.countryName)}</small>}</button>)}
          {!cityMatches.length && <p className="publish-city-empty">{t('没有找到这座城市')}</p>}
        </div>
      </div>}
      {tagsOpen && <div id="publish-tag-options" className="publish-tag-options" role="group" aria-label={t("选择一个领域")}>{TAGS.map(option => <button type="button" key={option} aria-pressed={tag === option} onClick={() => { setManualTag(option); setTagsOpen(false); }}>{localizeTag(option)}</button>)}</div>}
      <div className="publish-nickname-row">
        <label htmlFor="publish-nickname">{t('署名昵称（选填）')}</label>
        <input id="publish-nickname" type="text" maxLength={MAX_NICKNAME_LENGTH} value={input.nickname ?? ''} disabled={busy} onChange={event => { update('nickname', event.target.value); writeSavedNickname(event.target.value); }} placeholder={t('留空则显示“一位点灯的人”')} />
      </div>
      {!editIdea && <div className="publish-email-option">
        <label className="flow-check"><input type="checkbox" checked={emailNotifications} disabled={busy || accountBusy || !preferenceReady} aria-controls="publish-email-details" aria-expanded={emailNotifications} onChange={event => { setEmailNotifications(event.target.checked); setError(''); }} /><span>{t('有新回应时，用邮件提醒我')}</span></label>
        {emailNotifications && <div id="publish-email-details" className="publish-email-details">
          <p className="publish-email-privacy">{t('交流留在站内，邮箱只用于登录和可选提醒。')}</p>
          {!session ? <p role="status" className="flow-small">{t('正在读取身份状态…')}</p> : session.emailVerified ? <p className="publish-email-verified">{t('使用已验证邮箱')}<strong>{session.email ?? t('已验证')}</strong></p> : <AccountPanel compact allowRecovery={false} onBusyChange={setAccountRequestBusy} onChanged={identity => { setSession(identity); setError(''); }} />}
          {session && !session.mailAvailable && (session.emailVerified || session.authEmailAvailable) && <p className="notice publish-email-unavailable">{t('邮件提醒暂不可用，请取消提醒后放飞，或稍后重试。')}</p>}
        </div>}
      </div>}
      <div className="publish-minimal-footer"><label className="flow-check"><input type="checkbox" checked={input.consent} onChange={event => update('consent', event.target.checked)} required /><span>{t('同意按{rules}与{privacy}审核后公开').split(/(\{rules\}|\{privacy\})/).map((part,index)=>part==='{rules}'?<Link key={index} href="/guidelines" target="_blank">{t('社区规则')}</Link>:part==='{privacy}'?<Link key={index} href="/privacy" target="_blank">{t('隐私说明')}</Link>:part)}</span></label>{error && <p className="flow-error" role="alert">{t(error)}</p>}<button className={`button button-primary publish-flight-button ${busy ? 'is-igniting' : ''}`} type="submit" disabled={busy || accountBusy || session?.mode === 'maintenance'}>{!editIdea && <Flame size={17} aria-hidden="true"/>}{busy ? t("正在保存…") : editIdea ? t("保存并重新审核") : t("放飞愿望")}</button><p className="publish-simple-note">{session?.mode === 'demo' ? t("演示模式 · 审核为模拟") : t("请勿写下隐私或保密信息")}</p></div>
    </motion.form> : <div className={`flight-scene ${phase === 'complete' ? 'flight-complete' : ''} ${savedColorId === 'christmas' ? 'is-festive' : ''}`}>
      <div className="flight-orbit" aria-hidden="true" />
      {phase === 'complete' && !reduced && !systemReduced && <div className="flight-sparks" aria-hidden="true">{Array.from({ length: 10 }, (_, idx) => <i key={idx} style={{ left: `${14 + (idx * 17) % 74}%`, animationDelay: `${-(idx * 0.42)}s`, animationDuration: `${3.4 + (idx % 4) * 0.7}s` }} />)}</div>}
      <Lantern3D className="flight-lantern" color={savedColorId} lit={kindled || phase === 'complete' ? 1 : .1} launching={rising && !editIdea && !reduced && !systemReduced} ambient={phase === 'complete' ? 48 : 20} reducedMotion={reduced || !!systemReduced} />
      <div className="flight-copy" role="status" aria-live="polite">
        {phase === 'complete' && !editIdea && savedIdea && <div className="flight-summary-pill">
          <span className="flight-summary-dot" style={{ background: savedPalette.light[0], boxShadow: `0 0 10px ${savedPalette.halo}` }} aria-hidden="true" />
          <span>{t(savedPalette.label)}</span>
          {savedIdea.location && <><em>·</em><span>{localizePlace(savedIdea.location)}</span></>}
        </div>}
        <h2>{phase === 'flight' ? t("愿望，向远方。") : savedStatus === 'approved' ? t('愿望已点亮') : editIdea ? t("修改已保存。") : t("愿望已收好。")}</h2>
        <p>{t(savedStatus === 'approved' ? '已经公开，可以在星球上找到它。' : '审核通过后，就会在星球上亮起。')}</p>
      </div>
      {phase === 'flight'
        ? <button className="button button-secondary flight-skip" onClick={() => setPhase('complete')}>{t("跳过动画")}</button>
        : !editIdea && savedIdea
          ? <div className="flight-complete-actions">
              <button ref={shareTriggerRef} type="button" className="button button-primary flight-share-cta" data-testid="publish-share-card-btn" onClick={() => setSharing(true)}>
                <Sparkles size={16} aria-hidden="true" />
                {t(festiveComplete ? '生成圣诞流金贺卡' : '生成灯笼分享贺卡')}
              </button>
              <div className="flight-secondary-row">
                {flyTarget && <Link prefetch={false} className="button button-secondary flight-fly-cta" data-testid="publish-fly-city-btn" href={flyTarget.href} onClick={() => { triggerSceneMist(flyTarget.is3d ? 'to-3d' : 'to-2d'); onClose(); }}>
                  <MapPin size={14} aria-hidden="true" />
                  {t('飞往{city}看灯', { city: flyTarget.label })}
                </Link>}
                <Link className="button button-secondary" href="/my" onClick={onClose}>{t("去看我的灯")}</Link>
              </div>
              <button type="button" className="flight-dismiss-link" onClick={onClose}>{t("继续探索")}</button>
            </div>
          : <div className="flow-actions"><Link className="button button-primary" href="/my" onClick={onClose}>{t("去看我的灯")}</Link><button className="button button-secondary" onClick={onClose}>{t("继续探索")}</button></div>}
    </div>}
  </FocusDialog>
  {sharing && savedIdea && <ShareDialog idea={savedIdea} returnFocusRef={shareTriggerRef} pendingNotice={savedStatus !== 'approved'} onClose={() => setSharing(false)} />}
  </>;
}
