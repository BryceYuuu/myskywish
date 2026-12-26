import type { Map as MapLibreMap } from 'maplibre-gl';
import { cameraPadding } from './map-style';
import { PROJECTION_STATE_KEY } from './projection-transition';

// One camera operation changes scale and composition together. A second padding
// animation after every wheel gesture made the world slide sideways on arrival.
export function installMapWheel(map: MapLibreMap, options: {
  paused: () => boolean;
  reduced: () => boolean;
  onIntent: (direction: number) => void;
}) {
  const element = map.getCanvasContainer();
  let target = map.getZoom(), last = 0, direction = 0;
  const reset = () => { last = 0; };
  const wheel = (event: WheelEvent) => {
    if (options.paused() || !event.deltaY) return;
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
    const sign = Math.sign(delta), now = performance.now(), current = map.getZoom();
    // Reverse immediately from the current pose, rather than finishing an old
    // inward target before honoring the user's outward gesture.
    const base = now - last < 240 && sign === direction ? target : current;
    target = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), current + 1.6, Math.max(current - 1.6, base - Math.max(-1.15, Math.min(1.15, delta * .0025)))));
    last = now; direction = sign;
    options.onIntent(sign);
    const bounds = element.getBoundingClientRect();
    // Globe's camera helper cannot ease around a screen point. Keep its axis
    // stable until the actual projection has flattened, then use cursor zoom.
    const flat = Number(map.getGlobalState()[PROJECTION_STATE_KEY]) === 0;
    const around = flat && current > 3.2 ? map.unproject([event.clientX - bounds.left, event.clientY - bounds.top]) : undefined;
    map.easeTo({
      zoom: target, around, padding: cameraPadding(element.clientWidth, target),
      duration: options.reduced() ? 0 : 460,
      easing: t => 1 - Math.pow(1 - t, 3),
    }, { planetUserZoom: true });
  };
  map.scrollZoom.disable();
  element.addEventListener('wheel', wheel, { passive: false });
  element.addEventListener('pointerdown', reset, { passive: true });
  element.addEventListener('keydown', reset);
  return () => {
    element.removeEventListener('wheel', wheel);
    element.removeEventListener('pointerdown', reset);
    element.removeEventListener('keydown', reset);
  };
}

export const CITY_BLEND_START = 12.1;
export const CITY_BLEND_END = 13.5;
export const cityBlend = (zoom: number) => Math.max(0, Math.min(1, (zoom - CITY_BLEND_START) / (CITY_BLEND_END - CITY_BLEND_START)));
