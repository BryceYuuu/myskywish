'use client';
import { useEffect, useRef } from 'react';

type ForegroundFlake = {
  x: number; y: number; r: number; speed: number; drift: number; phase: number;
  depth: number; warmth: number; melt: number;
};

const hash = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Sparse foreground bokeh snow layer that drifts delicately across scene margins
 * (globe edges, 2D city skies, and 3D cities when winter snowfall is enabled).
 * Always pointer-events: none, capped at 20 fps, and completely still under reducedMotion.
 */
export default function WinterSnowOverlay({
  active,
  reducedMotion,
  paused = false,
  density = 1,
}: {
  active: boolean;
  reducedMotion: boolean;
  paused?: boolean;
  density?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ active, reducedMotion, paused, density });
  stateRef.current = { active, reducedMotion, paused, density };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = canvas.getContext('2d'); } catch { return; }
    if (!ctx) return;

    const makeSprite = (r: number, g: number, b: number, a: number) => {
      const s = document.createElement('canvas');
      s.width = s.height = 40;
      const c = s.getContext('2d');
      if (c) {
        const grad = c.createRadialGradient(20, 20, 0, 20, 20, 20);
        grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
        grad.addColorStop(0.42, `rgba(${r},${g},${b},${a * 0.48})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        c.fillStyle = grad;
        c.fillRect(0, 0, 40, 40);
      }
      return s;
    };

    const cold = makeSprite(238, 246, 255, 0.88);
    const warm = makeSprite(255, 224, 165, 0.94);

    const flakes: ForegroundFlake[] = Array.from({ length: 48 }, (_, i) => {
      const depth = 0.35 + hash(i + 41) * 0.65;
      return {
        x: hash(i + 7),
        y: hash(i + 193),
        r: 1.5 + depth * 3.2,
        speed: 0.022 + depth * 0.042,
        drift: (hash(i + 307) - 0.38) * 0.018,
        phase: hash(i + 499) * Math.PI * 2,
        depth,
        warmth: 0,
        melt: 0,
      };
    });

    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const systemReduced = matchMedia('(prefers-reduced-motion: reduce)');
    let width = innerWidth, height = innerHeight, raf = 0, last = 0, elapsed = 0;
    let px = -999, py = -999, pointerOn = false;
    let stopped = false;

    const resize = () => {
      width = innerWidth;
      height = innerHeight;
      canvas.width = Math.ceil(width);
      canvas.height = Math.ceil(height);
    };

    const shouldRun = () => {
      const s = stateRef.current;
      return s.active && !s.paused && !s.reducedMotion && !systemReduced.matches && !document.hidden && !document.querySelector('[role="dialog"]');
    };

    const drawFrame = (now: number) => {
      raf = 0;
      if (stopped) return;
      const s = stateRef.current;
      if (!s.active) {
        ctx!.clearRect(0, 0, width, height);
        return;
      }
      const running = shouldRun();
      if (running && last && now - last < 1000 / (width < 768 ? 16 : 20)) {
        raf = requestAnimationFrame(drawFrame);
        return;
      }
      const dt = running && last ? Math.min(0.08, (now - last) / 1000) : 0;
      last = now;
      if (running) elapsed += dt;

      ctx!.clearRect(0, 0, width, height);
      const count = Math.max(8, Math.round((width < 768 ? 22 : flakes.length) * Math.min(1.4, Math.max(0.25, s.density))));
      const hero = document.querySelector<HTMLElement>('.home-scene:not(.is-journey) .hero-copy')?.getBoundingClientRect() ?? null;

      for (let i = 0; i < count; i++) {
        const f = flakes[i];
        if (running && dt > 0) {
          f.y += f.speed * dt;
          f.x += (f.drift + Math.sin(elapsed * (0.7 + f.depth * 0.5) + f.phase) * 0.011) * dt;
          const fx = ((f.x % 1) + 1) % 1 * width;
          const fy = ((f.y % 1) + 1) % 1 * height;
          if (pointerOn && finePointer.matches) {
            const dx = fx - px, dy = fy - py, d = Math.hypot(dx, dy);
            if (d < 150 && d > 1) {
              const t = 1 - d / 150;
              f.x += (dx / d) * (t * t * 48 * dt / Math.max(width, 1));
              f.y += ((dy / d) * t * t * 38 - t * 18) * dt / Math.max(height, 1);
              f.warmth = Math.min(1, f.warmth + dt * 4.5);
              if (d < 46) f.melt = Math.min(1, f.melt + dt * 4.2);
            } else {
              f.warmth = Math.max(0, f.warmth - dt * 1.6);
              f.melt = Math.max(0, f.melt - dt * 2.2);
            }
          } else {
            f.warmth = Math.max(0, f.warmth - dt * 2);
            f.melt = Math.max(0, f.melt - dt * 2);
          }
          if (f.melt >= 0.98 || f.y > 1.04) {
            f.y = -0.03;
            f.x = hash(i * 19 + elapsed * 3);
            f.warmth = 0;
            f.melt = 0;
          }
          if (f.x < -0.04) f.x += 1.08;
          if (f.x > 1.04) f.x -= 1.08;
        }
        const x = (((f.x % 1) + 1) % 1) * width;
        const y = (((f.y % 1) + 1) % 1) * height;
        const inHero = hero && x > hero.left - 24 && x < hero.right + 24 && y > hero.top - 20 && y < hero.bottom + 20;
        const edge = Math.min(1, Math.max(0, y / 52), Math.max(0, (height - y) / 48));
        const alive = 1 - f.melt;
        const alpha = (0.16 + f.depth * 0.34) * edge * alive * (inHero ? 0.14 : 1);
        if (alpha < 0.012) continue;
        const size = f.r * (1 + f.warmth * 0.3) * (0.55 + alive * 0.45) * 2.6;
        if (f.warmth < 0.9) {
          ctx!.globalAlpha = alpha * (1 - f.warmth * 0.75);
          ctx!.drawImage(cold, x - size, y - size, size * 2, size * 2);
        }
        if (f.warmth > 0.05) {
          ctx!.globalAlpha = alpha * Math.min(1, f.warmth * 1.15);
          ctx!.drawImage(warm, x - size * 1.25, y - size * 1.25, size * 2.5, size * 2.5);
        }
      }
      ctx!.globalAlpha = 1;
      if (running) raf = requestAnimationFrame(drawFrame);
    };

    const kick = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      drawFrame(performance.now());
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !finePointer.matches) return;
      px = event.clientX;
      py = event.clientY;
      pointerOn = true;
    };
    const onLeave = () => { pointerOn = false; };

    const observer = new MutationObserver(() => kick());
    observer.observe(document.body, { childList: true, subtree: true });

    const onResize = () => { resize(); kick(); };
    resize();
    kick();
    addEventListener('resize', onResize);
    addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', kick);
    systemReduced.addEventListener('change', kick);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', kick);
      systemReduced.removeEventListener('change', kick);
    };
  }, [active, reducedMotion, paused, density]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="winter-snow-overlay" aria-hidden="true" data-testid="winter-snow-overlay" />;
}
