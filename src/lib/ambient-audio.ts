import { AMBIENT_SOUNDS, isDecemberMusicMonth, type AmbientSoundId } from './ambient-sounds';

export type AmbientAudioState = Readonly<{
  selectedId: AmbientSoundId;
  status: 'idle' | 'waiting' | 'loading' | 'playing' | 'paused' | 'error';
  playing: boolean;
  loading: boolean;
  volume: number;
  error: string | null;
}>;

type Voice = { source: AudioBufferSourceNode; gain: GainNode; id: AmbientSoundId; timer?: ReturnType<typeof setTimeout> };
const FADE_IN = 1.8;
const CROSSFADE = .85;
const FADE_OUT = .3;
const MAX_ENCODED_BYTES = 4 * 1024 * 1024;
const abortError = () => new DOMException('Cancelled', 'AbortError');

function waitFor<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const abort = () => reject(abortError());
    signal.addEventListener('abort', abort, { once:true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/** One shared player per document; a blocked welcome waits for a real gesture. */
export class AmbientAudio {
  private state: AmbientAudioState = Object.freeze({ selectedId: isDecemberMusicMonth() ? 'christmas' : 'rain', status:'idle', playing:false, loading:false, volume:.22, error:null });
  private listeners = new Set<() => void>();
  private context?: AudioContext;
  private master?: GainNode;
  private voices = new Set<Voice>();
  private current?: Voice;
  private cache = new Map<AmbientSoundId, AudioBuffer>();
  private decoding?: Promise<AudioBuffer>;
  private request?: { controller:AbortController; promise:Promise<void>; id:AmbientSoundId; automatic:boolean };
  private expediteWelcome?:()=>void;
  private generation = 0;
  private suspendTimer?: ReturnType<typeof setTimeout>;
  private destroyed = false;
  private visitStarted = false;
  private removeInteraction?: () => void;

  get disposed() { return this.destroyed; }
  getSnapshot = (): AmbientAudioState => this.state;
  subscribe = (listener:() => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };

  private update(patch: Partial<AmbientAudioState>) {
    const next = { ...this.state, ...patch };
    if (Object.keys(next).every(key => next[key as keyof AmbientAudioState] === this.state[key as keyof AmbientAudioState])) return;
    this.state = Object.freeze(next);
    for (const listener of this.listeners) listener();
  }

  select(id: AmbientSoundId) {
    if (!AMBIENT_SOUNDS.some(sound => sound.id === id)) throw new Error('请选择一种自然声音。');
    if (id === this.state.selectedId) return;
    if (this.state.playing || this.state.loading || this.state.status === 'waiting') this.pause();
    this.update({ selectedId:id, error:null });
  }

  startVisit(id: AmbientSoundId) {
    if (this.visitStarted || this.destroyed) return;
    this.visitStarted = true;
    // The welcome sound (up to ~0.7 MB) must not compete with the globe on first load: start once the page
    // has loaded and the browser is idle. A sound the visitor picks themselves still starts immediately.
    const begin = () => { if (!this.destroyed && this.generation === 0) void this.play(id, true).catch(() => { /* Retry remains available in the sound controls. */ }); };
    if (typeof window === 'undefined') return begin();
    const idle = () => 'requestIdleCallback' in window ? window.requestIdleCallback(begin, { timeout: 2500 }) : setTimeout(begin, 1200);
    if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
  }

  private waitForInteraction() {
    if (this.removeInteraction || typeof document === 'undefined') return;
    const resume = (event: Event) => {
      // Sound controls manage their own gesture. In particular, muting must not
      // briefly start a pending welcome before its click handler can cancel it.
      if (!event.isTrusted || (event.target instanceof Element && event.target.closest('[data-ambient-control]'))) return;
      if (event instanceof KeyboardEvent && (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.key === 'Escape')) return;
      if (this.state.status !== 'waiting') { this.removeInteraction?.(); return; }
      void this.play(this.state.selectedId, true).catch(() => {});
    };
    // Touch activation is granted on pointerup; starting on touch pointerdown
    // can be denied even though the visitor has begun interacting.
    document.addEventListener('pointerup', resume);
    document.addEventListener('keydown', resume);
    this.removeInteraction = () => {
      document.removeEventListener('pointerup', resume);
      document.removeEventListener('keydown', resume);
      this.removeInteraction = undefined;
    };
  }

  setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    const volume = Math.max(0, Math.min(1, value));
    if (this.master && this.context) this.ramp(this.master.gain, volume, .12);
    this.update({ volume });
  }

  private ramp(param: AudioParam, value:number, duration:number) {
    const now = this.context!.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else { const held = param.value; param.cancelScheduledValues(now); param.setValueAtTime(held, now); }
    param.linearRampToValueAtTime(value, now + duration);
  }

  private remove(voice: Voice) {
    if (!this.voices.delete(voice)) return;
    if (voice.timer) clearTimeout(voice.timer);
    voice.source.onended = null;
    try { voice.source.stop(); } catch { /* Already ended. */ }
    voice.source.disconnect(); voice.gain.disconnect();
    if (this.current === voice) this.current = undefined;
  }

  private retire(voice: Voice, duration:number) {
    if (voice.timer) clearTimeout(voice.timer);
    this.ramp(voice.gain.gain, 0, duration);
    // A wall-clock cleanup also disconnects resources if the audio context is interrupted.
    voice.timer = setTimeout(() => this.remove(voice), duration * 1000 + 35);
  }

  // Keep the browser's gesture activation, then let a pending click, the
  // first frame, or the next selection settle before starting a welcome track.
  private waitForCity(signal:AbortSignal) {
    return new Promise<void>(resolve=>{
      let settle:ReturnType<typeof setTimeout>;
      const finish=()=>{
        clearTimeout(deadline);
        clearTimeout(settle);
        window.removeEventListener('planet:city-frame',schedule);
        signal.removeEventListener('abort',finish);
        this.expediteWelcome=undefined;
        resolve();
      };
      const schedule=()=>{
        clearTimeout(settle);
        settle=setTimeout(()=>{
          if(document.querySelector('.arrival-preview, [data-arrival] .city3d-stage:is([data-phase=loading],[data-phase=drawing]), .journey-sheet[open]')) {
            schedule();
          } else finish();
        },500);
      };
      const deadline=setTimeout(finish,10_000);
      this.expediteWelcome=finish;
      signal.addEventListener('abort',finish,{once:true});
      window.addEventListener('planet:city-frame',schedule);
      schedule();
    });
  }

  private async buffer(id:AmbientSoundId, signal:AbortSignal): Promise<AudioBuffer> {
    const cached = this.cache.get(id);
    if (cached) { this.cache.delete(id); this.cache.set(id, cached); return cached; }
    // decodeAudioData cannot be aborted: serialize decodes, even after a cancelled request.
    while (this.decoding) {
      try { await waitFor(this.decoding, signal); } catch (error) { if (signal.aborted) throw error; }
    }
    const sound = AMBIENT_SOUNDS.find(item => item.id === id)!;
    const priority = this.request?.automatic ? 'low' : 'high';
    const response = await fetch(sound.src, { signal, credentials:'same-origin', priority });
    if (!response.ok || Number(response.headers.get('content-length')) > MAX_ENCODED_BYTES) throw new Error('声音暂时无法加载，请重试。');
    const bytes = await response.arrayBuffer();
    if (signal.aborted) throw abortError();
    if (!bytes.byteLength || bytes.byteLength > MAX_ENCODED_BYTES) throw new Error('声音暂时无法加载，请重试。');
    const decoding = this.context!.decodeAudioData(bytes);
    this.decoding = decoding;
    void decoding.finally(() => { if (this.decoding === decoding) this.decoding = undefined; }).catch(() => {});
    const decoded = await waitFor(decoding, signal);
    if (signal.aborted) throw abortError();
    this.cache.set(id, decoded);
    while (this.cache.size > 2) this.cache.delete(this.cache.keys().next().value!);
    return decoded;
  }

  play(id:AmbientSoundId = this.state.selectedId, automatic = false): Promise<void> {
    if (this.destroyed) return Promise.reject(new Error('声音播放器已关闭，请重新打开。'));
    if (!AMBIENT_SOUNDS.some(sound => sound.id === id)) return Promise.reject(new Error('请选择一种自然声音。'));
    if (this.request?.id === id && (this.state.loading || this.state.status === 'waiting')) {
      if (!automatic) {
        this.request.automatic=false;
        this.expediteWelcome?.();
      }
      if (this.state.status === 'waiting') void this.context?.resume().catch(() => {});
      return this.request.promise;
    }
    if (this.current?.id === id && this.state.status === 'playing' && this.context?.state === 'running') return Promise.resolve();
    // Before the visitor's first gesture the browser keeps audio suspended anyway, so the welcome sound
    // waits for that gesture without building the audio graph: creating an AudioContext blocked the main
    // thread for ~0.4 s while the globe or a 3D city was still loading.
    if (automatic && !this.context && typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      this.update({ selectedId:id, status:'waiting', playing:false, loading:false, error:null });
      this.waitForInteraction();
      return Promise.resolve();
    }
    const generation = ++this.generation;
    this.removeInteraction?.();
    this.request?.controller.abort();
    if (this.suspendTimer) clearTimeout(this.suspendTimer);
    const controller = new AbortController();
    const { signal } = controller;
    let resume: Promise<void>;
    try {
      if (!this.context) {
        const Constructor = typeof window !== 'undefined' ? (window.AudioContext || (window as Window & { webkitAudioContext?:typeof AudioContext }).webkitAudioContext) : undefined;
        if (!Constructor) throw new Error('当前浏览器无法播放自然声音。');
        this.context = new Constructor({ latencyHint:'playback', sampleRate:32000 });
        this.master = this.context.createGain();
        this.master.gain.value = this.state.volume;
        this.master.connect(this.context.destination);
        this.context.onstatechange = () => {
          // OS/browser interruptions must not leave a silent "playing" label or
          // resume by themselves. A fresh user play() is required afterwards.
          if (!this.destroyed && this.context?.state !== 'running' && (this.state.playing || this.state.loading)) this.pause();
        };
      }
      // Browser policy may leave this pending until a real user gesture. Keep
      // resume before any fetch/await so explicit play retains user activation.
      resume = this.context.resume();
    } catch (error) {
      const message = error instanceof Error ? error.message : '当前浏览器无法播放自然声音。';
      this.update({ selectedId:id, status:'error', playing:false, loading:false, error:message });
      return Promise.reject(new Error(message));
    }
    const waiting = automatic && this.context.state !== 'running';
    this.update({ selectedId:id, status:waiting ? 'waiting' : 'loading', loading:!waiting, error:null });
    if (waiting) this.waitForInteraction();
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const promise = (async () => {
      try {
        await waitFor(resume, signal);
        if (generation !== this.generation || signal.aborted) return;
        this.removeInteraction?.();
        this.update({ status:'loading', loading:true });
        if (this.request?.automatic && !this.cache.has(id) && typeof document!=='undefined' &&
            document.querySelector('.arrival-preview, [data-arrival]')) {
          await this.waitForCity(signal);
          if (generation !== this.generation || signal.aborted) return;
        }
        timeout = setTimeout(() => controller.abort(), 18000);
        const buffer = await this.buffer(id, signal);
        if (generation !== this.generation || signal.aborted) return;
        // Rapid switching never accumulates more than two connected sources.
        const retiring = [...this.voices].filter(voice => voice !== this.current);
        for (const voice of retiring) this.retire(voice, .04);
        if (retiring.length) await waitFor(new Promise<void>(resolve => setTimeout(resolve, 80)), signal);
        if (generation !== this.generation || signal.aborted) return;
        const context = this.context!;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer; source.loop = true;
        gain.gain.value = 0; source.connect(gain); gain.connect(this.master!);
        const voice:Voice = { source, gain, id };
        source.onended = () => this.remove(voice);
        const previous = this.current;
        this.voices.add(voice); this.current = voice;
        source.start();
        this.ramp(gain.gain, 1, previous ? CROSSFADE : FADE_IN);
        if (previous) this.retire(previous, CROSSFADE);
        this.update({ status:'playing', playing:true, loading:false, error:null });
      } catch (error) {
        if (generation !== this.generation || this.destroyed) return;
        if (automatic && error instanceof DOMException && error.name === 'NotAllowedError') {
          this.update({ status:'waiting', playing:false, loading:false, error:null });
          this.waitForInteraction();
          return;
        }
        for (const voice of this.voices) this.retire(voice, FADE_OUT);
        this.current = undefined;
        const message = signal.aborted ? '声音加载超时，请重试。' : error instanceof Error && /[\u4e00-\u9fff]/.test(error.message) ? error.message : '声音暂时无法播放，请重试。';
        this.update({ status:'error', playing:false, loading:false, error:message });
        this.scheduleSuspend(generation);
        throw new Error(message);
      } finally {
        if (timeout) clearTimeout(timeout);
        if (this.request?.controller === controller) this.request = undefined;
      }
    })();
    this.request = { id, controller, promise, automatic };
    return promise;
  }

  private scheduleSuspend(generation:number) {
    this.suspendTimer = setTimeout(() => {
      if (this.generation === generation && this.context?.state === 'running') void this.context.suspend().catch(() => {});
    }, FADE_OUT * 1000 + 80);
  }

  pause() {
    const generation = ++this.generation;
    this.removeInteraction?.();
    this.request?.controller.abort(); this.request = undefined;
    if (this.suspendTimer) clearTimeout(this.suspendTimer);
    for (const voice of this.voices) this.retire(voice, FADE_OUT);
    this.current = undefined;
    this.update({ status:'paused', playing:false, loading:false, error:null });
    this.scheduleSuspend(generation);
  }

  dispose() {
    if (this.destroyed) return;
    this.destroyed = true; ++this.generation;
    this.removeInteraction?.();
    this.request?.controller.abort(); this.request = undefined;
    if (this.suspendTimer) clearTimeout(this.suspendTimer);
    for (const voice of [...this.voices]) this.remove(voice);
    this.cache.clear(); this.master?.disconnect();
    if (this.context) { this.context.onstatechange = null; void this.context.close().catch(() => {}); }
    this.update({ status:'idle', playing:false, loading:false, error:null });
    this.listeners.clear();
  }
}

let shared: AmbientAudio | undefined;
export function getAmbientAudio(): AmbientAudio {
  if (!shared || shared.disposed) shared = new AmbientAudio();
  return shared;
}
