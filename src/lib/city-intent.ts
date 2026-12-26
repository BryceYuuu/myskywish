import { citySurfacePath, citySurfaceVersion, findCity3D } from './city3d';
import { hasCachedCityAsset } from './city-cache';
import { cityDeliveryUrl } from './city-cdn';
import { cityMapUrl, cityPackVersion, cityTerrainUrl, cityTextureUrl } from './city-map-url';

type Connection = { effectiveType?: string; type?: string; downlink?: number; saveData?: boolean };
export function allowCityHint(connection: Connection | undefined, selected: boolean) {
  if (connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '')) return false;
  return selected || (connection?.type !== 'cellular' && (connection?.downlink ?? 10) >= 5);
}

// A pointer crossing the directory must not download a trail of cities.
// Let the browser share in-flight preloads with the visit's regular GETs.
// No speculative scene, credentials, worker, persistent JS cache or GPU work.
export function createCityIntent(warm: (id: string, selected: boolean) => boolean) {
  let pending = '', last = '', lastAt = -Infinity, confirmed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function cancel(id?: string) {
    if (id && pending !== id) return;
    clearTimeout(timer);
    pending = '';
  }
  function request(id: string, selected = false, connected?: () => boolean) {
    if (id && pending === id && !selected) return;
    cancel();
    if (!id) return;
    const run = () => {
      pending = '';
      const elapsed = Date.now() - lastAt;
      // A click after a completed hover may add the optional surface once.
      // Existing map/DEM preload links are shared by both paths.
      if (elapsed < 10000 && (!selected || (last === id && confirmed))) return;
      if (connected && !connected()) return;
      if (warm(id, selected)) {
        last = id;
        confirmed = selected;
        lastAt = Date.now();
      }
    };
    if (selected) run();
    else {
      pending = id;
      timer = setTimeout(run, 350);
    }
  }
  return { request, cancel };
}

type DistrictIntent = 'next' | 'search';
type HintBrowser = { connection?: Connection; deviceMemory?: number; hardwareConcurrency?: number };

export function allowDistrictHint(browser:HintBrowser, reason:DistrictIntent) {
  const link = browser.connection;
  if ((browser.deviceMemory ?? 4) <= 2 || (browser.hardwareConcurrency ?? 4) <= 2) return false;
  if (!allowCityHint(link, false) || link?.type === 'none') return false;
  // A unique search is a stronger signal on phones without network telemetry.
  // Never infer permission for a map download from missing connection data.
  return reason === 'search' || (link?.downlink ?? 0) >= 8;
}

// Imports cannot be unloaded or cancelled once started. At most two unused
// destinations can enter the module cache over a visit, one download at a time.
export function createDistrictHints() {
  const unused = new Set<string>();
  let loading = false;
  let cancel: (()=>void) | undefined;
  function confirm(id:string) {
    cancel?.();
    unused.delete(id);
  }
  function district(id:string, reason:DistrictIntent, load:(id:string)=>Promise<unknown>) {
    cancel?.();
    const allowed = () => !document.hidden && allowDistrictHint(navigator, reason)
      && !loading && !unused.has(id) && unused.size < 2;
    if (!id || !allowed()) return;
    let idle:number | undefined;
    const run = () => {
      if (cancel !== stop) return;
      cancel = undefined;
      if (!allowed()) return;
      unused.add(id);
      loading = true;
      // No AbortSignal is passed: prepareDistrict only loads the shared code.
      void load(id).catch(() => unused.delete(id)).finally(() => {loading=false;});
    };
    const timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(run);
      else run();
    }, reason === 'search' ? 350 : 250);
    const stop = () => {
      if (cancel !== stop) return;
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      cancel = undefined;
    };
    cancel = stop;
    return stop;
  }
  return { district, confirm };
}

const hints = createDistrictHints();
const filesIntent = createCityIntent((id, selected) => {
  if (typeof document === 'undefined' || document.hidden || !cityPackVersion) return false;
  const city = findCity3D(id);
  if (!city || !allowCityHint((navigator as Navigator & { connection?: Connection }).connection, selected)) return false;
  const files = [cityMapUrl(id)];
  if (city.demGrid) files.push(cityTerrainUrl(id));
  // A large baked surface is useful only after explicit selection. Never
  // include it in the idle next-stop or pointer-hover budget.
  const surface = selected && citySurfaceVersion(id) ? cityTextureUrl('/assets/city3d/'+citySurfacePath(id)) : undefined;
  if(surface)files.push(surface);
  for (const path of files) {
    if (hasCachedCityAsset(path)) continue;
    const url = cityDeliveryUrl(path);
    if (document.querySelector('link[as="fetch"][href="'+url+'"]')) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'fetch';
    link.crossOrigin = 'anonymous';
    link.fetchPriority = selected && path!==surface ? 'high' : 'low';
    link.href = url;
    document.head.appendChild(link);
    setTimeout(() => link.remove(), 20000);
  }
  return true;
});

export const cityIntent = {
  ...filesIntent,
  district: hints.district,
  request(id:string, selected=false, connected?:()=>boolean) {
    if (selected) hints.confirm(id);
    filesIntent.request(id, selected, connected);
  },
};

export function cityIntentHandlers(id: string, preview?: () => void) {
  const leave = () => cityIntent.cancel(id);
  return {
    onPointerEnter({pointerType, currentTarget}: React.PointerEvent<HTMLElement>) {
      if (pointerType !== 'touch') {
        preview?.();
        cityIntent.request(id, false, () => currentTarget.isConnected);
      }
    },
    onPointerLeave: leave,
    onPointerCancel: leave,
    onFocus({currentTarget}: React.FocusEvent<HTMLElement>) {
      if (currentTarget.matches(':focus-visible')) {
        preview?.();
        cityIntent.request(id, false, () => currentTarget.isConnected);
      }
    },
    onBlur: leave,
    // A touch scroll generates pointercancel rather than a click.
    onClickCapture() { cityIntent.request(id, true); },
  };
}
