'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { BellRing, Check, ChevronDown, CloudLightning, CloudRain, Droplets, Flame, Headphones, LoaderCircle, Moon, Music, Pause, Play, Snowflake, Trees, Volume2, VolumeX, Waves, Wind, type LucideIcon } from 'lucide-react';
import { getAmbientAudio, type AmbientAudio } from '@/lib/ambient-audio';
import { AMBIENT_SOUNDS, pickInitialAmbientSound, type AmbientSoundId } from '@/lib/ambient-sounds';
import { useLocale } from '@/lib/i18n';
import Modal from './modal';
import './ambient-sounds.css';

const STORAGE_KEY = 'planet-ambient-audio';
const restored = new WeakSet<AmbientAudio>();
type AudioState = ReturnType<AmbientAudio['getSnapshot']>;
const icons: Record<AmbientSoundId, LucideIcon> = {christmas:Music,'christmas-sleigh':BellRing,'christmas-snow':Snowflake,rain:CloudRain,ocean:Waves,stream:Droplets,forest:Trees,wind:Wind,night:Moon,fire:Flame,thunder:CloudLightning};
const christmasSounds = AMBIENT_SOUNDS.filter(sound => sound.seasonal);
const natureSounds = AMBIENT_SOUNDS.filter(sound => !sound.seasonal);

export default function AmbientSounds({ onOpen }: { onOpen?:()=>void }) {
  const { t } = useLocale();
  const pathname = usePathname();
  const trigger = useRef<HTMLButtonElement>(null);
  const engine = useRef<AmbientAudio | null>(null);
  const [open,setOpen] = useState(false);
  const [audio,setAudio] = useState<AudioState>({selectedId:'rain',playing:false,volume:.22,loading:false,error:null,status:'idle'});

  useEffect(() => {
    const player = getAmbientAudio(); engine.current = player;
    if (!restored.has(player)) {
      restored.add(player);
      let previousId: unknown;
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as {selectedId?:unknown;volume?:unknown} | null;
        previousId = saved?.selectedId;
        if (typeof saved?.volume === 'number' && Number.isFinite(saved.volume)) player.setVolume(Math.max(0,Math.min(1,saved.volume)));
      } catch { /* A blocked or malformed preference never prevents manual playback. */ }
      player.startVisit(pickInitialAmbientSound(previousId));
    }
    let previous = '';
    const sync = () => {
      const value = player.getSnapshot(); setAudio(value);
      const preference = JSON.stringify({selectedId:value.selectedId,volume:value.volume});
      if (preference !== previous) {
        previous = preference;
        try { localStorage.setItem(STORAGE_KEY,preference); } catch { /* Keep the current session's settings. */ }
      }
    };
    sync();
    // This singleton lives above client routes. StrictMode cleanup only removes
    // the listener; it must not pause or dispose a user-started sound.
    return player.subscribe(sync);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);

  const play = (id?:AmbientSoundId) => { void engine.current?.play(id).catch(() => { /* The engine exposes a retryable error state below. */ }); };
  const selected = AMBIENT_SOUNDS.find(sound => sound.id === audio.selectedId) ?? AMBIENT_SOUNDS[0];
  const active = audio.playing || audio.loading || audio.status === 'waiting';
  const playbackActive = audio.playing || audio.loading;
  return <div className="ambient-sounds" data-ambient-control data-testid="ambient-audio" data-selected={audio.selectedId} data-playing={audio.playing} data-status={audio.status} data-loading={audio.loading} data-volume={audio.volume}>
    <button type="button" className="icon-button ambient-quick-mute" data-testid="ambient-quick-mute" aria-label={t(active?'关闭声音':'播放声音')} title={t(active?'关闭声音':'播放声音')} onClick={()=>active?engine.current?.pause():play()}>
      {active?<Volume2 size={18} aria-hidden="true"/>:<VolumeX size={18} aria-hidden="true"/>}
      {audio.playing&&<span className="ambient-sound-playing" aria-hidden="true"><i/><i/><i/></span>}
    </button>
    <button ref={trigger} type="button" className="icon-button ambient-sound-toggle" data-testid="ambient-sound-toggle" aria-label={t('音乐与自然声')} title={t('音乐与自然声')} aria-haspopup="dialog" aria-expanded={open} onClick={()=>{if(!open)onOpen?.();setOpen(value=>!value);}}>
      <ChevronDown size={13} aria-hidden="true"/>
      {audio.playing&&<span className="sr-only">{audio.loading?t('正在准备声音'):t('正在播放：{sound}',{sound:t(selected.label)})}</span>}
    </button>
    {open&&<Modal title={t('音乐与自然声')} visibleTitle={<span className="ambient-sound-title"><Headphones size={19}/>{t('音乐与自然声')}</span>} onClose={()=>setOpen(false)} returnFocusRef={trigger} className="ambient-sound-panel ui-light" backdropClassName="ambient-sound-backdrop" panelTestId="ambient-sound-panel" portal>
      <div className="ambient-christmas-shelf" data-ambient-control role="group" aria-label={t('圣诞限定')}>
        <div className="ambient-christmas-heading" aria-hidden="true"><Snowflake size={13}/>{t('圣诞限定')}</div>
        {christmasSounds.map(sound => {
          const Icon = icons[sound.id];
          const chosen = audio.selectedId === sound.id;
          const playing = chosen && audio.status === 'playing';
          return <button key={sound.id} type="button" className={`ambient-christmas-bgm${playing ? ' is-playing' : ''}`}
            data-sound-id={sound.id} data-testid={sound.id === 'christmas' ? 'christmas-bgm-choice' : sound.id}
            aria-label={t(sound.label)} aria-pressed={chosen}
            onClick={() => chosen && playbackActive ? engine.current?.pause() : play(sound.id)}>
            <span className="ambient-christmas-bgm-icon" aria-hidden="true"><Icon size={17}/></span>
            <span className="ambient-christmas-bgm-copy">
              <strong>{t(sound.label)}</strong>
              {sound.description && <small>{t(sound.description)}</small>}
            </span>
            <span className="ambient-christmas-bgm-tag" aria-hidden="true">
              {chosen && audio.loading ? <LoaderCircle size={15} className="ambient-sound-loading"/> :
                playing ? <span className="ambient-bgm-bars"><i/><i/><i/></span> : <Play size={12} fill="currentColor"/>}
            </span>
          </button>;
        })}
      </div>
      <div className="ambient-sound-grid" data-ambient-control role="group" aria-label={t('选择自然声音')}>
        {natureSounds.map(sound=>{
          const Icon=icons[sound.id]; const chosen=audio.selectedId===sound.id;
          return <button key={sound.id} type="button" className="ambient-sound-choice" data-sound-id={sound.id} aria-label={t(sound.label)} aria-pressed={chosen} onClick={()=>play(sound.id)}>
            <span className={`ambient-sound-art sound-${sound.id}`}><Icon size={24} aria-hidden="true"/></span>
            <span>{t(sound.label)}</span>{chosen&&<Check size={11} className="ambient-sound-check" aria-hidden="true"/>}
          </button>;
        })}
      </div>
      <div className="ambient-sound-player">
        <div className="ambient-sound-now"><strong>{t(selected.label)}</strong><span role="status" aria-live="polite">{t(audio.loading?'正在准备声音':audio.playing?'正在播放':audio.status==='waiting'?'轻触后播放':audio.status==='idle'?'尚未播放':'已暂停')}</span></div>
        <button type="button" className="ambient-audio-playback" data-ambient-control data-testid="ambient-audio-playback" aria-label={t(playbackActive?'暂停声音':'播放声音')} onClick={()=>playbackActive?engine.current?.pause():play()}>
          {audio.loading?<LoaderCircle size={19} className="ambient-sound-loading" aria-hidden="true"/>:playbackActive?<Pause size={19} fill="currentColor" aria-hidden="true"/>:<Play size={19} fill="currentColor" aria-hidden="true"/>}
        </button>
      </div>
      <label className="ambient-sound-volume"><Volume2 size={17} aria-hidden="true"/><span className="sr-only">{t('音量')}</span><input data-testid="ambient-audio-volume" type="range" min="0" max="100" step="1" value={Math.round(audio.volume*100)} style={{'--sound-volume':`${Math.round(audio.volume*100)}%`} as CSSProperties} aria-label={t('音量')} aria-valuetext={`${Math.round(audio.volume*100)}%`} onChange={event=>engine.current?.setVolume(Number(event.target.value)/100)}/><output>{Math.round(audio.volume*100)}%</output></label>
      {audio.error&&<p className="ambient-sound-error" role="alert">{t('声音暂时无法播放，请再试一次。')}</p>}
      <a className="ambient-sound-credits" href="/audio/credits.txt" target="_blank" rel="noopener noreferrer">{t('声音来源与许可')}</a>
    </Modal>}
  </div>;
}
