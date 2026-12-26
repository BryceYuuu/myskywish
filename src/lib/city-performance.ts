// Page-local User Timing entries. Inspect in DevTools with
// console.table(performance.getEntriesByType('measure').filter(m => m.name.startsWith('city3d:')).map(m => m.detail))
const failures = ['load', 'render', 'timeout', 'context-lost'] as const;
type Failure = typeof failures[number];
export type CityPerformanceSample = {
  kind: 'entry' | 'switch';
  retried: boolean;
} & ({ readyMs: number } | { failure: Failure });
let serial = 0;
let active: { sample: (delta: number) => void; end: () => void; retry: () => void } | undefined;
let documentVisited = false;

/** Count a visit with retries only once. A worker or an abandoned request has no active visit. */
export function noteCityRetry(signal?: AbortSignal) {
  if (!signal?.aborted) active?.retry();
}

// A client transition can mount a new CityScene long after navigation start.
// Strict Mode remounts effects in the same tick; only consume the document on commit.
function isDocumentEntry() {
  if (typeof window === 'undefined') return true;
  if (documentVisited) return false;
  queueMicrotask(() => { documentVisited = true; });
  try {
    const url = performance.getEntriesByType('navigation')[0]?.name;
    return !!url && new URL(url).pathname === window.location.pathname;
  } catch { return false; }
}

/** Feed the existing visible render loop. Ignore the first interval after a long suspension. */
export function sampleCityFrame(deltaSeconds: number) {
  active?.sample(deltaSeconds);
}

export function beginCityVisit(kind: 'entry' | 'switch', startMs = performance.now(), report?: (sample: CityPerformanceSample) => void) {
  active?.end();
  if (kind === 'entry' && startMs === 0 && !isDocumentEntry()) {
    kind = 'switch';
    startMs = performance.now();
  }
  const detail = {
    visit: 0, kind: kind === 'switch' ? 'switch' : 'entry',
    readyMs: null as number | null, failure: null as Failure | null,
    frames: 0, over50ms: 0, worstMs: 0,
  };
  let seconds = 0, ended = false;
  let retried = false;
  // Hidden tabs deliberately stop their render loops. Keep local diagnostics but
  // exclude these samples from real-user latency and failure rates.
  const visibility = () => { if (document.hidden) stopReporting(); };
  function stopReporting() {
    if (report && typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility);
    report = undefined;
  }
  if (report && typeof document !== 'undefined') {
    if (document.hidden) report = undefined;
    else document.addEventListener('visibilitychange', visibility);
  }
  function finish(result: { readyMs: number } | { failure: Failure }) {
    const send = report;
    stopReporting();
    try { send?.({ kind, retried, ...result }); } catch { /* Telemetry cannot block a frame. */ }
  }
  const elapsed = () => Math.max(0, Math.round(performance.now() - startMs));
  function publish() {
    if (!detail.visit) detail.visit = ++serial;
    const name = 'city3d:' + ((detail.visit - 1) % 8);
    try {
      performance.clearMeasures(name);
      performance.measure(name, { start: startMs, duration: detail.readyMs ?? elapsed(),
        detail: { ...detail, fps: seconds ? Math.round(detail.frames / seconds) : null } });
    } catch { /* Older User Timing implementations must never interrupt drawing. */ }
  }
  function sample(delta: number) {
    if (detail.readyMs === null || detail.frames >= 240 || !(delta > 0 && delta < 1)) return;
    seconds += delta;
    if (delta > .05) detail.over50ms++;
    detail.worstMs = Math.max(detail.worstMs, Math.round(delta * 1000));
    if (++detail.frames % 60 === 0) publish();
  }
  function end() {
    if (ended) return;
    ended = true;
    stopReporting();
    active = undefined;
    if (detail.failure || detail.frames % 60) publish();
  }
  active = { sample, end, retry: () => { retried = true; } };
  return {
    ready() {
      if (ended || detail.readyMs !== null) return;
      detail.readyMs = elapsed();
      publish();
      finish({ readyMs: detail.readyMs });
    },
    fail(reason: Failure) {
      if (ended) return;
      detail.failure = failures.includes(reason) ? reason : 'render';
      finish({ failure: detail.failure });
      end();
    },
    end,
  };
}
