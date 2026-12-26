'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const MIST_START_EVENT = 'planet:scene-mist-start';
const MIST_CLEAR_EVENT = 'planet:scene-mist-clear';

export type MistDirection = 'to-2d' | 'to-3d';

/** Trigger a brief, sheer cross-route Christmas cloud-mist wisp right before switching between 2D and 3D views. */
export function triggerSceneMist(direction: MistDirection = 'to-2d') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(MIST_START_EVENT, { detail: { direction } }));
}

/** Signal that the destination 2D or 3D scene has painted its first frame so the mist can drift apart. */
export function clearSceneMist() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(MIST_CLEAR_EVENT));
}

type CloudPuff = {
  /** Base normalized offset from screen center */
  ox: number;
  oy: number;
  /** Outward parting direction vector */
  dx: number;
  dy: number;
  /** Stratum: 0 = soft deep vapor, 1 = mid curling mist, 2 = gossamer foreground ribbon */
  layer: 0 | 1 | 2;
  sprite: number;
  scale: number;
  aspect: number;
  rotation: number;
  rotSpeed: number;
  windX: number;
  alpha: number;
  /** Edge wisps enter slightly first so the mist breathes in from the margins rather than flashing at center */
  inDelay: number;
  /** Center wisps clear first so the city opens immediately */
  outDelay: number;
};

type FestiveMote = {
  kind: 'crystal' | 'star' | 'warmBokeh' | 'frostBokeh';
  ox: number;
  oy: number;
  dx: number;
  dy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  windX: number;
  fallY: number;
  twinkleFreq: number;
  twinklePhase: number;
  alpha: number;
  inDelay: number;
  outDelay: number;
};

type MistSprites = {
  clouds: HTMLCanvasElement[];
  crystal: HTMLCanvasElement;
  star: HTMLCanvasElement;
  warmBokeh: HTMLCanvasElement;
  frostBokeh: HTMLCanvasElement;
};

const seeded = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function hash2(ix: number, iy: number, seed: number): number {
  const v = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return v - Math.floor(v);
}

function vnoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number): number {
  let val = 0, amp = 0.52, freq = 1;
  for (let o = 0; o < 4; o++) {
    val += amp * vnoise(x * freq, y * freq, seed + o * 17.3);
    freq *= 2.04;
    amp *= 0.48;
  }
  return val;
}

function makeCrystalSprite(): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const half = size / 2;

  // Soft icy frost aura
  const aura = ctx.createRadialGradient(half, half, 0, half, half, half);
  aura.addColorStop(0, 'rgba(242,249,255,0.65)');
  aura.addColorStop(0.38, 'rgba(186,220,255,0.22)');
  aura.addColorStop(1, 'rgba(186,220,255,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  // Delicate 6-fold snow crystal geometry
  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = 'rgba(238,247,255,0.92)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -15);
    ctx.stroke();

    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(-3.8, -13);
    ctx.moveTo(0, -9.5);
    ctx.lineTo(3.8, -13);
    ctx.moveTo(0, -5.5);
    ctx.lineTo(-2.4, -7.8);
    ctx.moveTo(0, -5.5);
    ctx.lineTo(2.4, -7.8);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,250,238,0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return c;
}

function makeStarSprite(): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const half = size / 2;

  // Warm champagne-gold candlelight halo
  const halo = ctx.createRadialGradient(half, half, 0, half, half, half);
  halo.addColorStop(0, 'rgba(255,248,224,0.92)');
  halo.addColorStop(0.24, 'rgba(255,218,146,0.48)');
  halo.addColorStop(0.56, 'rgba(255,186,112,0.12)');
  halo.addColorStop(1, 'rgba(255,186,112,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Slender 4-point Christmas starlight glint
  ctx.save();
  ctx.translate(half, half);
  const drawRay = (len: number, w: number, rot: number, alpha: number) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(255,246,216,${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(w, 0, 0, len);
    ctx.quadraticCurveTo(-w, 0, 0, -len);
    ctx.fill();
    ctx.restore();
  };
  drawRay(18, 1.7, 0, 0.92);
  drawRay(18, 1.7, Math.PI / 2, 0.92);
  drawRay(9, 1.0, Math.PI / 4, 0.45);
  drawRay(9, 1.0, -Math.PI / 4, 0.45);
  ctx.restore();
  return c;
}

function makeBokehSprite(inner: string, mid: string, outer: string): HTMLCanvasElement {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, inner);
  g.addColorStop(0.58, mid);
  g.addColorStop(0.84, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

let cachedSprites: MistSprites | null = null;

/**
 * Generates module-cached Christmas winter-night cloud sprites (frost-blue, pine-velvet,
 * warm champagne-berry dusk, and gossamer frost silk) plus micro snow crystals & starlight glints.
 */
function getMistSprites(): MistSprites {
  if (cachedSprites) return cachedSprites;
  const size = 128;
  const palettes: Array<{
    shadow: [number, number, number];
    mid: [number, number, number];
    lit: [number, number, number];
    warm: [number, number, number];
    freq: number;
    sheer: number;
  }> = [
    // Luminous winter snow-frost mist with silver crest & champagne-gold rim
    { shadow: [34, 54, 96], mid: [128, 162, 212], lit: [236, 245, 255], warm: [255, 228, 174], freq: 3.0, sheer: 0.68 },
    // Frosted evergreen pine-velvet mist with warm candlelight rim
    { shadow: [22, 52, 68], mid: [76, 124, 148], lit: [204, 230, 246], warm: [255, 216, 148], freq: 2.6, sheer: 0.68 },
    // Christmas candlelight & mulled-crimson rose dusk wisp (echoing 绯金雪灯)
    { shadow: [68, 34, 58], mid: [158, 106, 130], lit: [248, 232, 220], warm: [255, 210, 138], freq: 3.3, sheer: 0.62 },
    // Gossamer frost-silk snow-dust ribbon
    { shadow: [88, 114, 158], mid: [182, 206, 238], lit: [248, 251, 255], warm: [255, 236, 192], freq: 4.0, sheer: 0.48 },
  ];

  const clouds = palettes.map((pal, variant) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const seed = 13.7 + variant * 41.3;

    for (let y = 0; y < size; y++) {
      const ny = (y / (size - 1)) * 2 - 1;
      for (let x = 0; x < size; x++) {
        const nx = (x / (size - 1)) * 2 - 1;
        const r = Math.hypot(nx * 0.94, ny * 1.15);
        if (r >= 1.0) continue;
        const envelope = Math.pow(Math.max(0, 1 - r * r), 1.85);

        const ux = (nx + 1) * pal.freq;
        const uy = (ny + 1) * pal.freq * 1.12;
        const wx = fbm(ux + 1.7, uy + 9.2, seed + 3.1) - 0.5;
        const wy = fbm(ux + 8.3, uy + 2.8, seed + 7.9) - 0.5;
        const n = fbm(ux + wx * 1.32, uy + wy * 1.32, seed);
        const nLit = fbm(ux + wx * 1.32 - 0.18, uy + wy * 1.32 - 0.24, seed);

        const raw = n * 1.24 - 0.36;
        const density = Math.max(0, Math.min(1, raw * 1.55)) * envelope;
        if (density <= 0.004) continue;

        const relief = Math.max(0, Math.min(1, 0.54 + (n - nLit) * 2.9 - ny * 0.22));
        const rim = Math.pow(1 - density, 1.45) * Math.max(0, 0.48 + ny * 0.45);

        let cr: number, cg: number, cb: number;
        if (relief < 0.5) {
          const t = relief * 2;
          cr = pal.shadow[0] + (pal.mid[0] - pal.shadow[0]) * t;
          cg = pal.shadow[1] + (pal.mid[1] - pal.shadow[1]) * t;
          cb = pal.shadow[2] + (pal.mid[2] - pal.shadow[2]) * t;
        } else {
          const t = (relief - 0.5) * 2;
          cr = pal.mid[0] + (pal.lit[0] - pal.mid[0]) * t;
          cg = pal.mid[1] + (pal.lit[1] - pal.mid[1]) * t;
          cb = pal.mid[2] + (pal.lit[2] - pal.mid[2]) * t;
        }
        const warmAmt = Math.min(0.48, rim * 0.58);
        cr = cr * (1 - warmAmt) + pal.warm[0] * warmAmt;
        cg = cg * (1 - warmAmt) + pal.warm[1] * warmAmt;
        cb = cb * (1 - warmAmt) + pal.warm[2] * warmAmt;

        const idx = (y * size + x) * 4;
        data[idx] = Math.round(cr);
        data[idx + 1] = Math.round(cg);
        data[idx + 2] = Math.round(cb);
        data[idx + 3] = Math.round(Math.min(1, density * pal.sheer) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  });

  cachedSprites = {
    clouds,
    crystal: makeCrystalSprite(),
    star: makeStarSprite(),
    warmBokeh: makeBokehSprite('rgba(255,238,186,0.72)', 'rgba(255,194,116,0.36)', 'rgba(226,96,92,0.18)'),
    frostBokeh: makeBokehSprite('rgba(244,250,255,0.68)', 'rgba(196,226,255,0.30)', 'rgba(162,206,255,0.10)'),
  };
  return cachedSprites;
}

function createPuffs(): CloudPuff[] {
  const puffs: CloudPuff[] = [];
  const total = 22;
  for (let i = 0; i < total; i++) {
    const layer: 0 | 1 | 2 = i < 5 ? 0 : i < 16 ? 1 : 2;
    const golden = (i * 2.3999632297 + seeded(i * 13) * 0.42) % (Math.PI * 2);
    const radius = layer === 0
      ? 0.08 + seeded(i + 41) * 0.24
      : layer === 1
        ? 0.16 + seeded(i + 83) * 0.34
        : 0.12 + seeded(i + 127) * 0.42;
    const ox = Math.cos(golden) * radius * 1.22;
    const oy = Math.sin(golden) * radius * 0.84;
    const len = Math.hypot(ox, oy) || 1;
    const dx = (ox / len) * 1.15 + (ox >= 0 ? 0.26 : -0.26);
    const dy = (oy / len) * 0.68 + (layer === 2 ? -0.12 : 0.05);

    puffs.push({
      ox,
      oy,
      dx,
      dy,
      layer,
      sprite: layer === 2 ? 3 : (i % 3),
      scale: layer === 0 ? 0.48 + seeded(i + 19) * 0.18 : layer === 1 ? 0.30 + seeded(i + 29) * 0.16 : 0.24 + seeded(i + 53) * 0.14,
      aspect: 1.32 + seeded(i + 67) * 0.54,
      rotation: (seeded(i + 71) - 0.5) * 0.48,
      rotSpeed: (seeded(i + 79) - 0.5) * 0.14,
      windX: 0.032 + seeded(i + 89) * 0.038,
      alpha: layer === 0 ? 0.36 : layer === 1 ? 0.32 : 0.24,
      inDelay: Math.max(0, 1 - radius / 0.46) * 0.18,
      outDelay: Math.min(0.14, radius * 0.26),
    });
  }
  return puffs;
}

function createFestiveMotes(): FestiveMote[] {
  const motes: FestiveMote[] = [];
  const total = 34;
  for (let i = 0; i < total; i++) {
    const kind: FestiveMote['kind'] = i < 12 ? 'crystal' : i < 24 ? 'star' : i < 30 ? 'warmBokeh' : 'frostBokeh';
    const golden = (i * 2.3999632297 + seeded(i * 19 + 5) * 0.5) % (Math.PI * 2);
    // Keep bokeh and larger crystals gently framing the scene so the center city stays clear
    const radius = kind === 'warmBokeh' || kind === 'frostBokeh'
      ? 0.22 + seeded(i + 211) * 0.34
      : 0.11 + seeded(i + 173) * 0.42;
    const ox = Math.cos(golden) * radius * 1.14;
    const oy = Math.sin(golden) * radius * 0.86;
    const len = Math.hypot(ox, oy) || 1;
    const dx = (ox / len) * 1.05 + (ox >= 0 ? 0.20 : -0.20);
    const dy = (oy / len) * 0.65;

    motes.push({
      kind,
      ox,
      oy,
      dx,
      dy,
      size: kind === 'crystal'
        ? 16 + seeded(i + 301) * 15
        : kind === 'star'
          ? 18 + seeded(i + 317) * 18
          : 30 + seeded(i + 331) * 32,
      rotation: seeded(i + 349) * Math.PI * 2,
      rotSpeed: kind === 'crystal' ? (seeded(i + 359) - 0.5) * 1.15 : (seeded(i + 367) - 0.5) * 0.25,
      windX: 0.045 + seeded(i + 379) * 0.055,
      fallY: kind === 'crystal' ? 0.055 + seeded(i + 389) * 0.045 : (seeded(i + 397) - 0.5) * 0.025,
      twinkleFreq: 4.2 + seeded(i + 409) * 4.5,
      twinklePhase: seeded(i + 419) * Math.PI * 2,
      alpha: kind === 'crystal'
        ? 0.54 + seeded(i + 431) * 0.30
        : kind === 'star'
          ? 0.64 + seeded(i + 443) * 0.30
          : 0.28 + seeded(i + 457) * 0.16,
      inDelay: Math.max(0, 1 - radius / 0.52) * 0.20,
      outDelay: Math.min(0.16, radius * 0.26),
    });
  }
  return motes;
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Generate the optional transition art only where a scene switch is possible.
 * A click before the idle task runs still uses the same synchronous cache. */
export function useSceneMistWarmup(enabled = true) {
  useEffect(() => {
    if (!enabled || cachedSprites) return;
    const warm = () => { if (document.visibilityState === 'visible') getMistSprites(); };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm);
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 350);
    return () => window.clearTimeout(id);
  }, [enabled]);
}

/**
 * Persistent cross-route sheer Christmas winter-mist transition between 2D and 3D city scenes.
 * Pre-warms frost-blue / evergreen-velvet / champagne-dusk cloud textures, 6-fold snow crystals,
 * and warm starlight sparkles during idle time so entry is whisper-soft and parting stays brisk.
 */
export default function SceneMistTransition({ reducedMotion }: { reducedMotion: boolean }) {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const stateRef = useRef<{
    phase: 'idle' | 'gathering' | 'holding' | 'clearing';
    direction: MistDirection;
    originPath: string;
    routeSwapped: boolean;
    phaseStart: number;
    visualStart: number;
    currentCover: number;
    clearPeak: number;
    safetyTimer?: number;
  }>({
    phase: 'idle',
    direction: 'to-2d',
    originPath: '',
    routeSwapped: false,
    phaseStart: 0,
    visualStart: 0,
    currentCover: 0,
    clearPeak: 1,
  });

  const kickRef = useRef<(() => void) | null>(null);
  const clearFnRef = useRef<(() => void) | null>(null);

  // React to route swaps so the mist only bridges the actual view transition and never hangs on heavy WebGL loads.
  useEffect(() => {
    const st = stateRef.current;
    if (st.phase === 'idle' || st.phase === 'clearing') return;
    const isCityContext = pathname === '/' || pathname.startsWith('/city-3d/');
    if (!isCityContext) {
      clearFnRef.current?.();
      return;
    }
    if (pathname !== st.originPath && !st.routeSwapped) {
      st.routeSwapped = true;
      const elapsed = st.visualStart > 0 ? performance.now() - st.visualStart : 0;
      const targetHold = reducedRef.current ? 40 : (st.direction === 'to-3d' ? 320 : 460);
      const wait = Math.max(70, targetHold - elapsed);
      window.clearTimeout(st.safetyTimer);
      st.safetyTimer = window.setTimeout(() => clearFnRef.current?.(), wait);
    }
  }, [pathname]);

  useEffect(() => {
    const startClearing = () => {
      const st = stateRef.current;
      if (st.phase === 'idle' || st.phase === 'clearing') return;
      window.clearTimeout(st.safetyTimer);
      st.clearPeak = Math.max(0.18, st.currentCover);
      st.phase = 'clearing';
      st.phaseStart = 0;
      kickRef.current?.();
    };
    clearFnRef.current = startClearing;

    const onStart = (event: Event) => {
      const detail = (event as CustomEvent<{ direction?: MistDirection }>).detail;
      const st = stateRef.current;
      window.clearTimeout(st.safetyTimer);
      st.direction = detail?.direction ?? 'to-2d';
      st.originPath = pathnameRef.current;
      st.routeSwapped = false;
      st.phase = 'gathering';
      st.phaseStart = 0;
      st.visualStart = 0;
      st.currentCover = 0;
      st.clearPeak = 1;
      st.safetyTimer = window.setTimeout(startClearing, reducedRef.current ? 420 : 1250);
      setVisible(true);
      kickRef.current?.();
    };

    const onClear = () => {
      const st = stateRef.current;
      if (st.phase === 'idle' || st.phase === 'clearing') return;
      const elapsed = st.visualStart > 0 ? performance.now() - st.visualStart : 0;
      const wait = reducedRef.current ? 0 : Math.max(0, 200 - elapsed);
      if (wait > 0) {
        window.clearTimeout(st.safetyTimer);
        st.safetyTimer = window.setTimeout(startClearing, wait);
      } else {
        startClearing();
      }
    };

    window.addEventListener(MIST_START_EVENT, onStart);
    window.addEventListener(MIST_CLEAR_EVENT, onClear);
    return () => {
      clearFnRef.current = null;
      window.clearTimeout(stateRef.current.safetyTimer);
      window.removeEventListener(MIST_START_EVENT, onStart);
      window.removeEventListener(MIST_CLEAR_EVENT, onClear);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = getMistSprites();
    const puffs = createPuffs();
    const motes = createFestiveMotes();
    let width = innerWidth;
    let height = innerHeight;
    let raf = 0;
    let stopped = false;

    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = (now: number) => {
      raf = 0;
      if (stopped) return;
      const st = stateRef.current;
      if (st.phase === 'idle') {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      if (st.visualStart === 0) st.visualStart = now;
      if (st.phaseStart === 0) st.phaseStart = now;

      const reduced = reducedRef.current;
      const gatherDur = reduced ? 120 : 320;
      const clearDur = reduced ? 180 : 760;
      const elapsedPhase = Math.max(0, now - st.phaseStart);
      const totalSec = (now - st.visualStart) / 1000;

      let gatherT = 1;
      let cover = 1;
      let part = 0;

      if (st.phase === 'gathering') {
        gatherT = clamp01(elapsedPhase / gatherDur);
        cover = easeInOutSine(gatherT);
        st.currentCover = cover;
        if (gatherT >= 1) {
          st.phase = 'holding';
          st.phaseStart = now;
        }
      } else if (st.phase === 'holding') {
        cover = 1;
        st.currentCover = 1;
      } else if (st.phase === 'clearing') {
        const t = clamp01(elapsedPhase / clearDur);
        part = easeOutCubic(t);
        cover = (1 - easeOutCubic(Math.min(1, t * 1.15))) * st.clearPeak;
        st.currentCover = cover;
        if (t >= 1) {
          st.phase = 'idle';
          ctx.clearRect(0, 0, width, height);
          setVisible(false);
          return;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Whisper-light winter-night frost vignette + delicate champagne-crimson Christmas candlelight shimmer
      const baseAlpha = st.phase === 'clearing'
        ? Math.max(0, 1 - easeOutCubic(Math.min(1, (elapsedPhase / clearDur) * 1.65))) * 0.18 * st.clearPeak
        : cover * 0.18;

      if (baseAlpha > 0.004) {
        const cx = width * 0.5;
        const cy = height * 0.48;
        const maxR = Math.hypot(width, height) * 0.62;
        const innerR = maxR * (0.12 + part * 0.58);
        const veil = ctx.createRadialGradient(cx, cy, innerR, cx, cy, maxR);
        veil.addColorStop(0, `rgba(18,28,54,${(baseAlpha * (0.20 - part * 0.20)).toFixed(3)})`);
        veil.addColorStop(0.55, `rgba(18,32,56,${(baseAlpha * 0.54).toFixed(3)})`);
        veil.addColorStop(1, `rgba(10,18,34,${baseAlpha.toFixed(3)})`);
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, width, height);

        // Warm Christmas candlelight & subtle crimson-amber horizon bloom
        const glowAlpha = baseAlpha * (0.58 - part * 0.58);
        if (glowAlpha > 0.003) {
          const glow = ctx.createRadialGradient(cx, height * 0.56, 0, cx, height * 0.56, maxR * 0.68);
          glow.addColorStop(0, `rgba(255,220,152,${glowAlpha.toFixed(3)})`);
          glow.addColorStop(0.45, `rgba(234,136,120,${(glowAlpha * 0.44).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(255,216,148,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }
      }

      const diag = Math.hypot(width, height);
      const dirSign = st.direction === 'to-3d' ? 1 : -1;

      // 1) Sheer Christmas-tinted frost & candlelight clouds
      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        const localCover = st.phase === 'gathering'
          ? easeInOutSine(clamp01((gatherT - p.inDelay) / (1 - p.inDelay)))
          : 1;
        const localPart = st.phase === 'clearing'
          ? easeOutCubic(clamp01((elapsedPhase / clearDur - p.outDelay) / (1 - p.outDelay)))
          : 0;

        const gatherPull = st.phase === 'gathering' ? (1 - localCover) * 0.16 : 0;
        const partTravel = localPart * (p.layer === 2 ? 0.56 : p.layer === 1 ? 0.44 : 0.32);
        const drift = reduced ? 0 : totalSec * p.windX * dirSign;

        const x = width * (0.5 + p.ox + p.dx * (partTravel + gatherPull) + drift);
        const y = height * (0.48 + p.oy + p.dy * (partTravel + gatherPull) + (reduced ? 0 : Math.sin(totalSec * 0.95 + i) * 0.009));

        const gatherScale = st.phase === 'gathering' ? 0.92 + localCover * 0.08 : 1;
        const zoom = gatherScale + localPart * (p.layer === 2 ? 0.32 : p.layer === 1 ? 0.20 : 0.12);
        const w = diag * p.scale * p.aspect * zoom;
        const h = diag * p.scale * zoom;

        const opacityCurve = st.phase === 'clearing'
          ? Math.pow(1 - localPart, 1.55) * st.clearPeak
          : localCover;
        const alpha = p.alpha * opacityCurve;
        if (alpha < 0.006) continue;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rotation + (reduced ? 0 : totalSec * p.rotSpeed + localPart * 0.14 * (p.dx >= 0 ? 1 : -1)));
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(sprites.clouds[p.sprite], -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }

      // 2) Delicate swirling snow crystals, golden starlight sparkles & winter fairy-light bokeh carried in the mist
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const localCover = st.phase === 'gathering'
          ? easeInOutSine(clamp01((gatherT - m.inDelay) / (1 - m.inDelay)))
          : 1;
        const localPart = st.phase === 'clearing'
          ? easeOutCubic(clamp01((elapsedPhase / clearDur - m.outDelay) / (1 - m.outDelay)))
          : 0;

        const gatherPull = st.phase === 'gathering' ? (1 - localCover) * 0.14 : 0;
        const partTravel = localPart * (m.kind === 'crystal' ? 0.50 : 0.42);
        const driftX = reduced ? 0 : totalSec * m.windX * dirSign;
        const driftY = reduced ? 0 : totalSec * m.fallY;

        const x = width * (0.5 + m.ox + m.dx * (partTravel + gatherPull) + driftX);
        const y = height * (0.48 + m.oy + m.dy * (partTravel + gatherPull) + driftY);

        const opacityCurve = st.phase === 'clearing'
          ? Math.pow(1 - localPart, 1.45) * st.clearPeak
          : localCover;
        const twinkle = reduced
          ? 0.85
          : m.kind === 'star'
            ? 0.52 + 0.48 * Math.sin(totalSec * m.twinkleFreq + m.twinklePhase)
            : 0.78 + 0.22 * Math.sin(totalSec * (m.twinkleFreq * 0.5) + m.twinklePhase);
        const alpha = m.alpha * opacityCurve * twinkle;
        if (alpha < 0.01) continue;

        const scale = (st.phase === 'gathering' ? 0.86 + localCover * 0.14 : 1) + localPart * 0.28;
        const s = m.size * scale;
        const img = m.kind === 'crystal'
          ? sprites.crystal
          : m.kind === 'star'
            ? sprites.star
            : m.kind === 'warmBokeh'
              ? sprites.warmBokeh
              : sprites.frostBokeh;

        ctx.save();
        ctx.translate(x, y);
        if (m.kind === 'crystal' || m.kind === 'star') {
          ctx.rotate(m.rotation + (reduced ? 0 : totalSec * m.rotSpeed));
        }
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.drawImage(img, -s * 0.5, -s * 0.5, s, s);
        ctx.restore();
      }
      ctx.restore();

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    const kick = () => {
      if (!raf && !stopped) raf = requestAnimationFrame(draw);
    };
    kickRef.current = kick;
    kick();

    window.addEventListener('resize', resize);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      kickRef.current = null;
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  if (!visible) return null;
  return <canvas ref={canvasRef} className="scene-mist-canvas" data-testid="scene-mist-canvas" aria-hidden="true" />;
}
