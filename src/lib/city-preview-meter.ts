// Imported only by the demo home. All values stay in this page's memory.
type Visit = {
  visit: number; kind: 'entry' | 'switch'; readyMs: number | null;
  frames: number; over50ms: number; worstMs: number;
};

function latestVisit() {
  let latest: { at: number; detail: Visit } | undefined;
  try {
    for (const entry of performance.getEntriesByType('measure')) {
      if (!entry.name.startsWith('city3d:')) continue;
      const detail = (entry as PerformanceMeasure).detail as Visit | undefined;
      if (detail && detail.visit > (latest?.detail.visit ?? 0)) {
        latest = { at: entry.startTime + entry.duration, detail };
      }
    }
  } catch { /* Older browsers can still time the visible scene event. */ }
  return latest;
}

export function installCityPreviewMeter() {
  if (typeof window === 'undefined' || new URLSearchParams(window.location.search).get('perf') !== '1') {
    return () => {};
  }
  const root = document.createElement('aside');
  root.id = 'city-preview-meter';
  root.style.cssText = 'position:fixed;z-index:100;top:calc(125px + env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));pointer-events:none;text-align:right;font:12px/1.7 system-ui;font-variant-numeric:tabular-nums;color:#fff4de';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.style.cssText = 'pointer-events:auto;touch-action:manipulation;background:#101925ec;color:inherit;font:inherit;border:1px solid #ffe0a84d;border-radius:16px;padding:6px 12px';
  const panel = document.createElement('div');
  panel.id = 'city-preview-results';
  panel.style.cssText = 'white-space:pre-line;text-align:left;max-width:195px;margin-top:4px;padding:6px 10px;border-radius:10px;background:#101925dd';
  toggle.setAttribute('aria-controls', panel.id);
  root.append(toggle, panel);

  const rows: string[] = [];
  const phases = new WeakMap<HTMLElement, string>();
  let closed = false, returns = 0, interrupted = document.hidden;
  let pending: { start: number; from?: string } | undefined;
  let currentVisit = 0, frames = '';
  function render() {
    toggle.textContent = `本机实测 · ${document.hidden ? '后台' : '前台'}${returns ? ' · 返回 ' + returns : ''} ${panel.hidden ? '+' : '−'}`;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    panel.textContent = [pending ? '切城中…' : !rows.length ? '等待首帧…' : '', ...rows, frames].filter(Boolean).join('\n');
  }
  toggle.onclick = () => { panel.hidden = !panel.hidden; render(); };

  function showFrames(detail?: Visit) {
    if (!detail?.frames || detail.visit !== currentVisit) return;
    frames = `前 ${detail.frames} 帧 · 超 50 ms 有 ${detail.over50ms} 帧\n最长 ${detail.worstMs} ms`;
  }
  const arrival = () => document.querySelector<HTMLElement>('main[data-arrival]');
  function record(at?: number) {
    if (closed) return;
    const main = arrival();
    const stage = main?.querySelector<HTMLElement>('.city3d-stage');
    const phase = stage?.dataset.phase;
    if (!main || !stage || (phase !== 'visible' && phase !== 'failed')) return;
    if (phases.get(stage) === phase) return;
    if (pending?.from && pending.from === main.dataset.arrival) return;
    const measure = latestVisit();
    const detail = measure?.detail;
    const city = main.querySelector('.journey-name h1')?.textContent || main.dataset.arrival;
    const label = pending ? '切城' : detail?.kind === 'switch' || rows.length ? '载入' : '首开';
    const end = at ?? measure?.at;
    const elapsed = pending && end !== undefined ? end - pending.start
      : label === '首开' ? end : detail?.readyMs;
    const result = phase === 'failed' ? '加载失败' : interrupted ? '转入后台，未计时'
      : elapsed == null ? '未计时' : Math.round(elapsed) + ' ms';
    rows.unshift(`${city} · ${label} ${result}`);
    rows.length = Math.min(4, rows.length);
    phases.set(stage, phase);
    currentVisit = detail?.visit ?? 0;
    pending = undefined;
    interrupted = document.hidden;
    frames = '';
    if (phase === 'visible') showFrames(detail);
    render();
  }
  function frame() {
    // CityScene publishes the timing measure immediately after its frame event.
    const at = performance.now();
    queueMicrotask(() => record(at));
  }
  function depart(event: Event) {
    if (event.type === 'click' && !(event.target instanceof Element &&
      event.target.closest('.journey-next, .journey-list button:not([aria-current]):not(.journey-more)'))) return;
    const from = arrival()?.dataset.arrival;
    if (event.type === 'popstate' && new URLSearchParams(window.location.search).get('stop') === from) return;
    const now = performance.now();
    const start = event.timeStamp > 0 && event.timeStamp <= now ? event.timeStamp : now;
    pending = { start, from };
    interrupted = document.hidden;
    frames = '';
    render();
  }
  function visibility() {
    if (document.hidden) interrupted = true;
    else returns++;
    render();
  }
  let observer: PerformanceObserver | undefined;
  try {
    observer = new PerformanceObserver(list => {
      if (closed || pending) return;
      const previous = frames;
      for (const measure of list.getEntries()) {
        if (measure.name.startsWith('city3d:')) showFrames((measure as PerformanceMeasure).detail);
      }
      if (frames !== previous) render();
    });
    observer.observe({ entryTypes: ['measure'] });
  } catch { /* The panel also works without post-ready frame statistics. */ }
  window.addEventListener('click', depart, { capture: true });
  window.addEventListener('popstate', depart);
  window.addEventListener('planet:city-frame', frame);
  document.addEventListener('visibilitychange', visibility);
  render();
  document.body.append(root);
  record(); // Dynamic imports can resolve after the first frame.
  return () => {
    closed = true;
    observer?.disconnect();
    window.removeEventListener('click', depart, { capture: true });
    window.removeEventListener('popstate', depart);
    window.removeEventListener('planet:city-frame', frame);
    document.removeEventListener('visibilitychange', visibility);
    root.remove();
  };
}
