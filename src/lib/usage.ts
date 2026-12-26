import { MAX_USAGE_BATCH, usagePage, type UsageEvent } from './usage-events';
import type { CityPerformanceSample } from './city-performance';

// Anonymous counts for the operations overview (see usage-events.ts). Events wait a few seconds so one request
// carries several; the request sends no cookie.
const queue: [UsageEvent, string][] = [];
let timer: ReturnType<typeof setTimeout> | undefined, listening = false;
const DAY_KEY = 'planet-usage-day';

function flush() {
  clearTimeout(timer); timer = undefined;
  const events = queue.splice(0, MAX_USAGE_BATCH);
  if (!events.length) return;
  void fetch('/api/usage', { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'inspiration-planet' }, body: JSON.stringify({ events }) }).catch(() => {});
  if (queue.length) timer = setTimeout(flush, 1000);
}

export function track(event: UsageEvent, key = '') {
  // Automated browsers (our own tests, crawlers that say so) are not visitors.
  if (typeof window === 'undefined' || navigator.webdriver) return;
  if (!listening) {
    listening = true;
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  }
  queue.push([event, key]);
  if (queue.length >= MAX_USAGE_BATCH) flush(); else timer ??= setTimeout(flush, 4000);
}

/** Quantize before enqueueing. No raw time, URL, frame history or device identifier leaves the browser. */
export function trackCityPerformance(sample: CityPerformanceSample) {
  const result = 'failure' in sample ? sample.failure :
    sample.readyMs <= 3000 ? '3s' : sample.readyMs <= 5000 ? '5s' : sample.readyMs <= 10000 ? '10s' : 'over';
  track('city3d-timing', sample.kind + '-' + result + (sample.retried ? '-retry' : ''));
}

/** One `view` per page shown, plus one `visit` the first time this browser opens the site on a given local day. */
export function trackPage(pathname: string) {
  const page = usagePage(pathname);
  if (!page) return;
  try {
    const now = new Date(), today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    if (localStorage.getItem(DAY_KEY) !== today) { localStorage.setItem(DAY_KEY, today); track('visit'); }
  } catch { /* storage blocked: views are still counted, the visit is not */ }
  track('view', page);
}
