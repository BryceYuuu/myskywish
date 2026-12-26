import type { ExpressionSpecification, Map as MapLibreMap, PaddingOptions } from 'maplibre-gl';

export type ProjectionMode = 'globe' | 'mercator';
export const PROJECTION_STATE_KEY = 'planet-projection-mix';
// One projection object and one canvas throughout. The state changes the actual
// vertex projection, including all raster, boundary and wish layers together.
export const PROJECTION_EXPRESSION: ExpressionSpecification = [
  'interpolate', ['linear'],
  ['number', ['global-state', PROJECTION_STATE_KEY], 1],
  0, 'mercator', 1, 'vertical-perspective',
];

/** Retain the native globe-to-street transition between zoom 11 and 12. */
export function projectionGlobeMix(zoom: number, requestedMix: number) {
  return Math.max(0, Math.min(1, requestedMix)) * Math.max(0, Math.min(1, 12 - zoom));
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
type Pose = { center: [number, number]; zoom: number; bearing: number; pitch: number; padding: PaddingOptions };
type CameraWork = { pose: Pose; duration: number; started: number };
type Options = {
  padding?: (zoom: number) => PaddingOptions;
  overviewZoom?: () => number;
  onModeChange?: (mode: ProjectionMode) => void;
  paused?: boolean;
};

/**
 * The native low-zoom pole caps cannot unfold into a Mercator rectangle. Move
 * close enough to keep those caps and the rear seam outside the viewport first.
 * Scale the margin with the viewport, and gently reframe polar views into the
 * Mercator range instead of allowing the transform to clamp them in one frame.
 */
export function projectionSafeView(width: number, height: number, latitude: number) {
  const zoom = Math.max(4, Math.log2(Math.max(width, height * 1.25, 512) / 512) + 2.8);
  const edgeY = clamp(height * .75 / (512 * 2 ** zoom), .02, .2);
  const latitudeLimit = Math.min(80, Math.atan(Math.sinh(Math.PI * (1 - 2 * edgeY))) * 180 / Math.PI);
  return { zoom, latitude: clamp(latitude, -latitudeLimit, latitudeLimit) };
}

export function installProjectionTransition(map: MapLibreMap, root: HTMLElement, options: Options = {}) {
  const element = map.getCanvasContainer();
  let target: ProjectionMode = 'globe', requestedMix = 1;
  let phase: 'idle' | 'approach' | 'morph' | 'retreat' = 'idle';
  let destroyed = false, paused = options.paused ?? false, frame = 0, lastTime = 0, elapsed = 0, duration = 850;
  let startMix = 1, endMix = 1, lastApplied = Number.NaN;
  let cameraWork: CameraWork | undefined, returnPose: Pose | undefined;
  let globePose: Pose | undefined, explored = false, writingCamera = false;
  let safeZoom = 4, safeLatitude = 0, allowCamera = true;

  const pose = (): Pose => {
    const center = map.getCenter();
    return { center: [center.lng, center.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), padding: { ...map.getPadding() } };
  };
  const padding = (zoom: number): PaddingOptions => options.padding?.(zoom) ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const publish = () => {
    const mix = projectionGlobeMix(map.getZoom(), requestedMix);
    if (mix !== lastApplied) {
      lastApplied = mix;
      map.setGlobalStateProperty(PROJECTION_STATE_KEY, mix);
    }
    const value = mix.toFixed(5);
    root.dataset.projectionMix = value;
    root.dataset.projectionGeometry = value;
    root.dataset.projectionTransition = phase === 'idle' ? 'idle' : 'running';
    root.dataset.projectionPhase = phase;
    root.style.setProperty('--projection-flat', (1 - mix).toFixed(5));
  };
  const stopCamera = () => {
    if (!cameraWork) return;
    const wasRunning = cameraWork.started > 0;
    cameraWork = undefined;
    if (!wasRunning) return;
    writingCamera = true;
    map.stop();
    writingCamera = false;
  };
  const camera = (destination: Pose, milliseconds: number) => {
    cameraWork = { pose: destination, duration: milliseconds, started: performance.now() };
    if (paused || document.visibilityState === 'hidden') { cameraWork.started = 0; return; }
    writingCamera = true;
    map.easeTo({ ...destination, duration: milliseconds, easing: smooth }, { planetProjectionCamera: true });
    writingCamera = false;
  };
  const schedule = () => {
    if (!frame && !destroyed && !paused && phase !== 'idle' && document.visibilityState !== 'hidden') frame = requestAnimationFrame(tick);
  };
  const settle = () => {
    cancelAnimationFrame(frame); frame = 0; lastTime = 0;
    phase = 'idle'; requestedMix = target === 'globe' ? 1 : 0;
    cameraWork = undefined; returnPose = undefined;
    publish();
  };
  const beginRetreat = () => {
    if (!returnPose || !allowCamera) { settle(); return; }
    const destination = returnPose; returnPose = undefined;
    const now = pose();
    const distance = Math.abs(now.zoom - destination.zoom) + Math.abs(now.center[1] - destination.center[1]) / 15;
    if (distance < .002 && Math.abs(now.center[0] - destination.center[0]) < .002) { settle(); return; }
    phase = 'retreat'; publish();
    camera(destination, clamp(850 + distance * 150, 850, 1500));
    schedule();
  };
  const beginMorph = (milliseconds = 850) => {
    phase = 'morph'; elapsed = 0; lastTime = 0;
    startMix = requestedMix; endMix = target === 'globe' ? 1 : 0;
    duration = Math.max(180, milliseconds * Math.abs(endMix - startMix));
    publish(); schedule();
  };
  function tick(now: number) {
    frame = 0;
    if (destroyed || paused || phase === 'idle' || document.visibilityState === 'hidden') { lastTime = 0; return; }
    if (cameraWork && !map.isMoving()) cameraWork = undefined;
    if (phase === 'approach') {
      // The final 0.3 zoom of the approach overlaps the actual mesh morph. There
      // is no stopped intermediate camera or replacement image between them.
      if (map.getZoom() >= safeZoom - .015 && Math.abs(map.getCenter().lat - safeLatitude) < .25) beginMorph();
      else if (!cameraWork) interrupt(false);
    } else if (phase === 'morph') {
      if (lastTime) elapsed += Math.min(64, now - lastTime);
      lastTime = now;
      const amount = Math.min(1, elapsed / duration);
      requestedMix = startMix + (endMix - startMix) * smooth(amount);
      publish();
      if (amount === 1) {
        if (target === 'globe') beginRetreat();
        else if (cameraWork) { phase = 'retreat'; publish(); }
        else settle();
      }
    } else if (phase === 'retreat' && !cameraWork) settle();
    schedule();
  }

  const interrupt = (stop: boolean, outward = false) => {
    if (destroyed || writingCamera) return;
    if (globePose) explored = true;
    if (phase === 'idle') return;
    if (stop) stopCamera();
    else cameraWork = undefined; // A new user ease already supersedes ours.
    returnPose = undefined; allowCamera = false;
    // Finish the short remaining shape motion while the user owns the camera.
    // An outward gesture rounds back to a globe before exposing its horizon.
    target = outward || requestedMix >= .5 ? 'globe' : 'mercator';
    options.onModeChange?.(target);
    if (Math.abs(requestedMix - (target === 'globe' ? 1 : 0)) < .00001) settle();
    else beginMorph(280);
  };
  const pointer = () => interrupt(true);
  const wheel = (event: WheelEvent) => interrupt(true, event.deltaY > 0);
  const key = (event: KeyboardEvent) => { if (['+', '-', '=', '_', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) interrupt(true, event.key === '-' || event.key === '_'); };
  const externalMove = (event: { originalEvent?: Event; planetProjectionCamera?: boolean }) => {
    if (!writingCamera && !event.planetProjectionCamera) interrupt(false);
  };
  const visibility = () => {
    if (paused || document.visibilityState === 'hidden') {
      cancelAnimationFrame(frame); frame = 0; lastTime = 0;
      if (cameraWork?.started) {
        const remaining = Math.max(120, cameraWork.duration - (performance.now() - cameraWork.started));
        const destination = cameraWork.pose;
        stopCamera(); cameraWork = { pose: destination, duration: remaining, started: 0 };
      }
    } else {
      if (cameraWork && !cameraWork.started) camera(cameraWork.pose, cameraWork.duration);
      schedule();
    }
  };
  const zoom = () => { if (!destroyed) publish(); };
  // Capture runs before the custom wheel handler starts its own camera ease.
  element.addEventListener('pointerdown', pointer, { passive: true, capture: true });
  element.addEventListener('wheel', wheel, { passive: true, capture: true });
  element.addEventListener('keydown', key, { capture: true });
  map.on('movestart', externalMove); map.on('zoom', zoom);
  document.addEventListener('visibilitychange', visibility);
  publish();

  return {
    set(next: ProjectionMode, reduced: boolean, settings: { camera?: boolean } = {}) {
      if (destroyed) return;
      if (next === target && !reduced && settings.camera !== false) return;
      const previousTarget = target, wasIdle = phase === 'idle';
      stopCamera(); cancelAnimationFrame(frame); frame = 0; lastTime = 0;
      target = next; allowCamera = settings.camera !== false;
      // Reduced motion switches in place. It needs no safety approach because
      // there are no intermediate meshes and must preserve the user's camera.
      if (reduced) { settle(); return; }
      const current = pose();
      if (!allowCamera) { returnPose = undefined; beginMorph(550); return; }
      if (next === 'mercator' && previousTarget === 'globe' && wasIdle) {
        globePose = current; explored = false;
      }
      if (next === 'globe') {
        returnPose = globePose && !explored ? globePose : {
          ...current,
          zoom: globePose && explored ? (options.overviewZoom?.() ?? Math.min(2.1, current.zoom)) : current.zoom,
          padding: padding(globePose && explored ? (options.overviewZoom?.() ?? Math.min(2.1, current.zoom)) : current.zoom),
        };
      } else returnPose = undefined;
      if (map.getZoom() >= 12 || Math.abs(requestedMix - (next === 'globe' ? 1 : 0)) < .00001) {
        requestedMix = next === 'globe' ? 1 : 0;
        if (next === 'globe') beginRetreat(); else settle();
        return;
      }
      const dimensions = map.getContainer();
      const safe = projectionSafeView(dimensions.clientWidth, dimensions.clientHeight, current.center[1]);
      safeZoom = Math.min(map.getMaxZoom(), safe.zoom); safeLatitude = safe.latitude;
      if (current.zoom < safeZoom || Math.abs(current.center[1] - safeLatitude) >= .25) {
        phase = 'approach'; publish();
        camera({ ...current, center: [current.center[0], safeLatitude], zoom: Math.max(current.zoom, Math.min(map.getMaxZoom(), safeZoom + .3)), pitch: 0, padding: padding(safeZoom + .3) }, 1450);
        schedule();
      } else beginMorph();
    },
    transitioning: () => phase !== 'idle',
    mode: (): ProjectionMode => target,
    pause(next: boolean) { paused = next; visibility(); },
    destroy() {
      destroyed = true; stopCamera(); cancelAnimationFrame(frame); frame = 0;
      element.removeEventListener('pointerdown', pointer, true);
      element.removeEventListener('wheel', wheel, true);
      element.removeEventListener('keydown', key, true);
      map.off('movestart', externalMove); map.off('zoom', zoom);
      document.removeEventListener('visibilitychange', visibility);
      root.dataset.projectionTransition = 'idle'; root.dataset.projectionPhase = 'idle';
    },
  };
}
