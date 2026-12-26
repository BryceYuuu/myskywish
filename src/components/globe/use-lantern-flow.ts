'use client';

import { useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import type { RefObject } from 'react';
import { advanceLanternFlow, createLanternFlow, nextLanternFlow, sampleLanternFlight } from '@/lib/lantern-flow';
import { screenToSky, skyToScreen, type SkyCamera, type SkyViewport } from '@/lib/sky-spatial';

type Anchor = { left: number; top: number; width: number; height: number; scale: number; generation: number };
type Presentation = {
  element: HTMLButtonElement; transform?: string; opacity?: string;
  hidden?: boolean; tabIndex?: number; progress?: string;
};
// Keep layout fixed; camera/depth changes scale the composited button and hit area.
const LAYOUT_WIDTH = 56;
const LAYOUT_HEIGHT = LAYOUT_WIDTH * 1.28;
type Options = {
  ids: string[]; placeKey: string; small: boolean; camera: SkyCamera; viewport: SkyViewport;
  ready: boolean; stopped: boolean; reduced: boolean; motionIntensity?: number; root: RefObject<HTMLElement | null>;
};

/** A bounded set of real wishes. Only recycling a transparent slot renders React;
 * position updates move the button and its hit area together outside React. */
export function useLanternFlow(options: Options) {
  const signature = useMemo(() => JSON.stringify([...new Set(options.ids)].sort()), [options.ids]);
  const capacity = options.small ? 8 : 14;
  const flow = useMemo(() => createLanternFlow(JSON.parse(signature), capacity), [signature, capacity, options.placeKey]);
  const anchors = useMemo(() => new Map<number, Anchor>(), [flow]);
  const presentations = useMemo(() => new Map<number, Presentation>(), [flow]);
  const elements = useRef(new Map<number, HTMLButtonElement>());
  const metadataTime = useRef(-Infinity);
  const current = useRef(options); current.current = options;
  const held = useRef(false); held.current = options.stopped;
  const [, render] = useReducer(value => value + 1, 0);

  function anchor(generation: number): Anchor {
    const { camera, viewport, small } = current.current;
    const top = Math.min(viewport.height * .36, small || viewport.width <= 1000 ? 208 : 164);
    const bottom = Math.max(top + 90, viewport.height - (small ? 116 : 96));
    const start = screenToSky({ x: 36, y: top }, camera, viewport);
    return { left: start.x, top: start.y, width: Math.max(60, viewport.width - 72) / camera.scale,
      height: (bottom - top) / camera.scale, scale: camera.scale, generation };
  }

  function paint(forceMetadata = false, now = performance.now()) {
    const { camera, viewport, ready, root, stopped } = current.current;
    if (!ready) return;
    const updateMetadata = forceMetadata || now - metadataTime.current >= 100;
    if (updateMetadata) metadataTime.current = now;
    const reading = root.current?.dataset.preview === 'true';
    for (const slot of flow.slots) {
      const element = elements.current.get(slot.key);
      if (!element) continue;
      let presentation = presentations.get(slot.key);
      if (!presentation || presentation.element !== element) {
        presentation = { element }; presentations.set(slot.key, presentation);
      }
      let origin = anchors.get(slot.key);
      if (!origin || origin.generation !== slot.generation) { origin = anchor(slot.generation); anchors.set(slot.key, origin); }
      let flight = sampleLanternFlight(slot);
      let point = skyToScreen({ x: origin.left + flight.x * origin.width, y: origin.top + flight.y * origin.height }, camera, viewport);
      // After panning to a different part of the panorama, an off-screen light
      // starts a new, transparent ascent in the new view, retaining its wish.
      if (!held.current && !stopped && (point.x < -100 || point.x > viewport.width + 100 || point.y < -100 || point.y > viewport.height + 100)) {
        slot.age = 0; origin = anchor(slot.generation); anchors.set(slot.key, origin);
        flight = sampleLanternFlight(slot);
        point = skyToScreen({ x: origin.left + flight.x * origin.width, y: origin.top + flight.y * origin.height }, camera, viewport);
      }
      const depthScale = 0.8 + (slot.variant % 5) * 0.06;
      const size = Math.max(38, Math.min(86, (current.current.small ? 46 : 54) * depthScale * flight.scale * camera.scale / origin.scale));
      const transform = `translate3d(${(point.x - LAYOUT_WIDTH / 2).toFixed(3)}px,${(point.y - LAYOUT_HEIGHT / 2).toFixed(3)}px,0) rotate(${flight.tilt.toFixed(3)}deg) scale(${(size / LAYOUT_WIDTH).toFixed(5)})`;
      if (presentation.transform !== transform) {
        element.style.transform = transform; presentation.transform = transform;
      }
      // Still mode must keep the faded end-of-flight wishes reachable as well.
      const opacity = current.current.reduced ? 1 : flight.opacity;
      const displayedOpacity = (opacity * (reading && !element.classList.contains('is-selected') ? .3 : 1)).toFixed(4);
      if (presentation.opacity !== displayedOpacity) {
        element.style.opacity = displayedOpacity; presentation.opacity = displayedOpacity;
      }
      const hidden = opacity < .12 || point.x < size / 2 || point.x > viewport.width - size / 2
        || point.y < size * .7 || point.y > viewport.height - size * .7;
      if (presentation.hidden !== hidden) {
        element.style.pointerEvents = hidden ? 'none' : '';
        element.setAttribute('aria-hidden', String(hidden)); presentation.hidden = hidden;
      }
      const tabIndex = hidden || stopped && element.disabled ? -1 : 0;
      if (presentation.tabIndex !== tabIndex) { element.tabIndex = tabIndex; presentation.tabIndex = tabIndex; }
      // Diagnostic metadata is not the clock: sample it at 10 Hz and pause/recycle
      // boundaries rather than changing every slot's DOM attributes on every RAF.
      if (updateMetadata || slot.age === 0 || slot.age >= slot.duration || presentation.progress === undefined) {
        const progress = (slot.age / slot.duration).toFixed(4);
        if (presentation.progress !== progress) { element.dataset.flowProgress = progress; presentation.progress = progress; }
      }
    }
    if (root.current) {
      const state = held.current || stopped || document.hidden ? 'paused' : 'running';
      if (root.current.dataset.flowState !== state) root.current.dataset.flowState = state;
    }
  }

  useLayoutEffect(() => { paint(true); });

  useEffect(() => {
    let frame = 0, last = 0;
    const tick = (time: number) => {
      frame = 0;
      if (document.hidden) { last = 0; return; }
      if (!held.current && !current.current.stopped && current.current.ready) {
        const delta = last ? Math.min(.08, (time - last) / 1000) : 0;
        if (advanceLanternFlow(flow, delta * (current.current.motionIntensity ?? 1))) render();
      }
      last = time;
      paint(false, time);
      if (!current.current.stopped) frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      cancelAnimationFrame(frame); frame = 0; last = 0;
      paint(true);
      if (!document.hidden && !current.current.stopped) frame = requestAnimationFrame(tick);
    };
    resume(); document.addEventListener('visibilitychange', resume);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', resume); };
  }, [flow, options.stopped, options.ready]);

  return {
    slots: flow.slots, total: flow.total, capacity,
    bind: (key: number, element: HTMLButtonElement | null) => {
      if (element) elements.current.set(key, element);
      else { elements.current.delete(key); presentations.delete(key); }
    },
    hold: () => { held.current = true; if (current.current.root.current) current.current.root.current.dataset.flowState = 'paused'; },
    next: () => { nextLanternFlow(flow); anchors.clear(); render(); },
  };
}
