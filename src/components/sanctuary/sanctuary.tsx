'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Download, Headphones, MapPin, Moon, Pause, Play, Settings2, Snowflake, Sparkles, Stamp, X } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { useJourney } from '@/lib/use-journey';
import { CITY_SCENES, DREAM_CITY } from '@/lib/city-scenes';
import { AMBIENT_SOUNDS } from '@/lib/ambient-sounds';
import { getAmbientAudio } from '@/lib/ambient-audio';
import { DEFAULT_ISLAND_PROFILE, type IslandProfile, type JourneyKeepsake } from '@/lib/journey-types';
import FocusDialog from '../flows/focus-dialog';
import { exportPostcard } from './postcard-export';
import './sanctuary.css';

const cities = Object.entries(CITY_SCENES);
export function PersonalIsland({ onPublish }: { onPublish: () => void }) {
  const { t } = useLocale();
  const { journey, session, ready, error, refresh, profileSet } = useJourney();
  const profile = journey?.profile ?? DEFAULT_ISLAND_PROFILE;
  const [open, setOpen] = useState(false), [draft, setDraft] = useState<IslandProfile>(profile), [saving, setSaving] = useState(false), [message, setMessage] = useState('');
  const [playing, setPlaying] = useState(false);
  useEffect(() => { const engine = getAmbientAudio(); const sync = () => { const state = engine.getSnapshot(); setPlaying(state.playing || state.loading); }; sync(); return engine.subscribe(sync); }, []);
  const [cityId, scene] = cities.find(([, value]) => value.id === profile.sceneId) ?? cities.find(([key]) => key === 'cn-beijing')!;
  async function save() { setSaving(true); setMessage(''); try { await profileSet(draft); setOpen(false); } catch (cause) { setMessage((cause as Error).message); } finally { setSaving(false); } }
  function play() {
    const engine = getAmbientAudio();
    if (playing) { engine.pause(); return; }
    if (profile.soundId === 'silent') { setDraft(profile); setOpen(true); return; }
    setMessage(''); void engine.play(profile.soundId).catch(() => setMessage('声音暂时无法播放，请再试一次。'));
  }
  return <>
    <section className="personal-island" data-testid="personal-island" data-scene={profile.sceneId} data-ornament={profile.ornament} aria-label={t('我的云岛')}>
      <div className="island-art" aria-hidden="true"><div className="island-horizon"/>{profile.ornament === 'moon' && <span className="island-moon"/>}{profile.ornament === 'stars' && <div className="island-stars">{Array.from({ length: 22 }, (_, index) => <i key={index} style={{ left: `${(index * 37) % 96}%`, top: `${8 + (index * 19) % 53}%`, animationDelay: `${-(index % 7)}s` }}/>)}</div>}{profile.ornament === 'snow' && <div className="island-snow">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ left: `${(index * 29 + 5) % 96}%`, width: `${2 + (index % 3) * 1.4}px`, height: `${2 + (index % 3) * 1.4}px`, animationDelay: `${-((index * 1.37) % 9)}s`, animationDuration: `${6.2 + (index % 5) * 1.7}s` }}/>)}</div>}<img src={scene.image} alt=""/><div className="island-cloud island-cloud-far"/><div className="island-cloud island-cloud-near"/></div>
      <button className="island-settings" onClick={() => { setDraft(profile); setMessage(''); setOpen(true); }} aria-label={t('布置我的云岛')} disabled={!ready}><Settings2 size={18}/></button>
      <div className="island-copy"><h1>{t('我的云岛')}</h1><button className="island-publish" onClick={onPublish}>{t('放飞一个想法')}<ArrowUpRight size={16}/></button></div>
      <div className="island-foot"><Link href={`/?city=${cityId}`}><MapPin size={13}/>{t(scene.city)}<ArrowUpRight size={12}/></Link><button onClick={play} aria-label={t(playing ? '暂停声音' : '播放云岛声音')}><Headphones size={13}/>{t(playing ? '正在播放' : profile.soundId === 'silent' ? '给此刻一点声音' : AMBIENT_SOUNDS.find(sound => sound.id === profile.soundId)?.label ?? '自然声音')}{playing ? <Pause size={12}/> : <Play size={12}/>}</button></div>
    </section>
    {error && <p className="sanctuary-error" role="alert">{t(error)} <button onClick={() => void refresh()}>{t('重试')}</button></p>}
    {message && !open && <p className="sanctuary-error" role="alert">{t(message)}</p>}
    <FocusDialog open={open} onClose={() => { if (!saving) setOpen(false); }} closeDisabled={saving} title={t('布置我的云岛')} className="island-settings-dialog">
      <h2>{t('布置我的云岛')}</h2>
      <label className="island-field">{t('窗外的城市')}<select value={draft.sceneId} onChange={event => setDraft(current => ({ ...current, sceneId: event.target.value }))}>{cities.map(([id, item]) => <option value={item.id} key={id}>{t(item.city)}</option>)}</select></label>
      <label className="island-field">{t('喜欢的声音')}<select value={draft.soundId} onChange={event => setDraft(current => ({ ...current, soundId: event.target.value as IslandProfile['soundId'] }))}><option value="silent">{t('安静')}</option>{AMBIENT_SOUNDS.map(sound => <option value={sound.id} key={sound.id}>{t(sound.label)}</option>)}</select><small>{t('保存偏好后，点击播放才会响起。')}</small></label>
      <fieldset className="island-ornaments"><legend>{t('一点小装饰')}</legend>{([['none', '留白', X], ['stars', '星光', Sparkles], ['moon', '月亮', Moon], ['snow', '初雪', Snowflake]] as const).map(([value, label, Icon]) => <button key={value} onClick={() => setDraft(current => ({ ...current, ornament: value }))} aria-pressed={draft.ornament === value}><Icon size={18}/>{t(label)}</button>)}</fieldset>
      {session?.mode === 'demo' && <p className="island-sync-note">{t('演示空间 · 偏好保存在当前演示身份，不代表正式跨设备同步。')}</p>}
      {session?.mode === 'live' && !session.emailVerified && <p className="island-sync-note">{t('连接邮箱后，你的云岛和收藏就能跟随账号。')}</p>}
      {message && <p role="alert" className="sanctuary-error">{t(message)}</p>}<button className="button button-primary island-save" onClick={() => void save()} disabled={saving}>{saving ? t('正在保存…') : t('保存布置')}<Check size={16}/></button>
    </FocusDialog>
  </>;
}

export function JourneyKeepsakes() {
  const { t, formatDate } = useLocale(); const { journey, ready } = useJourney();
  const [selected, setSelected] = useState<JourneyKeepsake | null>(null), [limit, setLimit] = useState(6), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const keepsakes = journey?.keepsakes ?? [];
  const scene = selected?.cityId ? CITY_SCENES[selected.cityId] ?? DREAM_CITY : DREAM_CITY;
  async function download() { if (!selected) return; setBusy(true); setError(''); try { await exportPostcard({ image: scene.image, city: t(scene.city), caption: selected.kind === 'wish' ? selected.body : undefined, date: formatDate(selected.createdAt), title: t(selected.kind === 'wish' ? '愿望实现的那一天' : '我曾在这片天空停留'), filename: selected.id }); } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); } }
  return <section className="journey-keepsakes" aria-label={t('我的旅行纪念')} data-testid="journey-keepsakes">
    <header><h2>{t('旅行纪念')}</h2><span>{t('{count} 枚纪念', { count: keepsakes.length })}</span></header>
    {!ready ? <p className="keepsake-empty" role="status">{t('正在找回旅途…')}</p> : !keepsakes.length ? <div className="keepsake-empty"><p>{t(!journey?.identityKey ? '先布置云岛或连接邮箱，再去城市走走，新的旅途会留下明信片。' : '去一座城市看看，第一张明信片会在这里等你。')}</p><Link href="/?city=cn-huaian">{t('去淮安走走')}<ArrowUpRight size={14}/></Link></div> : <><div className="keepsake-grid">{keepsakes.slice(0, limit).map(item => { const art = item.cityId ? CITY_SCENES[item.cityId] ?? DREAM_CITY : DREAM_CITY; return <button className="keepsake-card" key={item.id} onClick={() => { setSelected(item); setError(''); }} aria-label={t('打开纪念：{city}', { city: t(art.city) })}><div className="keepsake-picture"><img loading="lazy" src={art.image} alt=""/><span>{item.kind === 'wish' ? <Sparkles size={15}/> : <Stamp size={15}/>}</span></div><div className="keepsake-caption"><strong>{t(item.kind === 'wish' ? '愿望成真' : art.city)}</strong><small>{formatDate(item.createdAt)}</small></div></button>; })}</div>{keepsakes.length > limit && <button className="keepsake-more" onClick={() => setLimit(value => value + 12)}>{t('展开更多旅途')}</button>}</>}
    <FocusDialog open={!!selected} onClose={() => { if (!busy) setSelected(null); }} closeDisabled={busy} title={t('旅行纪念')} className="keepsake-dialog">
      {selected && <><div className="keepsake-poster"><img src={scene.image} alt={t(scene.city)}/><span>{t(selected.kind === 'wish' ? '愿望实现的那一天' : '我曾在这片天空停留')}</span></div><div className="keepsake-dialog-copy"><h2>{t(scene.city)}</h2><time>{formatDate(selected.createdAt)}</time>{selected.kind === 'wish' && <p className="keepsake-wish">{selected.body}</p>}<div className="keepsake-actions"><button className="button button-primary" disabled={busy} onClick={() => void download()}><Download size={15}/>{t(busy ? '正在生成…' : '保存明信片')}</button>{selected.cityId && <Link className="button button-secondary" href={`/?city=${selected.cityId}`}>{t('再去看看')}<ArrowUpRight size={15}/></Link>}</div>{error && <p className="sanctuary-error" role="alert">{t(error)}</p>}</div></>}
    </FocusDialog>
  </section>;
}
