'use client';
import { useLayoutEffect, useRef } from 'react';

/**
 * The picture shown while the WebGL globe loads is a capture of the globe's own first frame
 * (scripts/capture-earth-first-frame.mjs), placed exactly where MapLibre will draw it, so the hand-over
 * to the live globe is invisible. Each image is a square centred on the globe, HALF disc radii wide.
 */
// Bump `v` whenever the pictures are recaptured: /assets files are cached for a day.
export const FIRST_FRAME = { desktop: '/assets/earth-first-frame.webp?v=3', mobile: '/assets/earth-first-frame-mobile.webp?v=3', half: 1.08 };

/**
 * Where MapLibre draws the globe at the opening camera, for a container of this size: the padded view
 * centre and the on-screen radius of a sphere seen in perspective. Self-contained (no outside names) so the
 * same source also runs as an inline script before hydration. Mirrors worldZoom / cameraPadding in
 * map-style.ts; tests/first-frame.test.ts keeps the two in step.
 */
export function firstFrameBox(width: number, height: number) {
  const mobile = width < 768;
  const zoom = mobile ? 1.28 : 2.1 + .15 * Math.max(0, Math.min(1, (width - 1024) / 256));
  const pad = mobile ? { top: 240, bottom: 70, left: 0, right: 0 } : { top: 0, bottom: 0, left: width * .38, right: 0 };
  const surface = 87.8 * Math.pow(2, zoom), distance = 1.5 * height; // MapLibre: camera distance = 1.5 x viewport height
  const r = distance * surface / Math.sqrt(distance * distance + 2 * distance * surface);
  return { cx: pad.left + (width - pad.left - pad.right) / 2, cy: pad.top + (height - pad.top - pad.bottom) / 2, r };
}

function place(img: HTMLImageElement | null, half: number, box: typeof firstFrameBox) {
  const frame = img?.parentElement?.parentElement; if (!img || !frame) return;
  const { cx, cy, r } = box(frame.clientWidth, frame.clientHeight), size = 2 * half * r;
  img.style.cssText = `position:absolute;left:${cx - size / 2}px;top:${cy - size / 2}px;width:${size}px;height:${size}px;visibility:visible`;
}

/**
 * Runs while the server HTML is parsed, so the picture is in place on the very first paint. It is markup
 * inside a container rather than a React <script> element: React never runs scripts it renders itself,
 * and on the client the layout effect below does the same job.
 */
const inline = `<script>(${place.toString()})(document.currentScript.parentElement.previousElementSibling.querySelector('img'),${FIRST_FRAME.half},${firstFrameBox.toString()})</script>`;

export default function EarthFirstFrame({ className, ready = false, alt }: { className: string; ready?: boolean; alt: string }) {
  const img = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const frame = img.current?.parentElement?.parentElement; if (!frame) return;
    const update = () => place(img.current, FIRST_FRAME.half, firstFrameBox);
    update(); const observer = new ResizeObserver(update); observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  return <div className={className} aria-hidden={ready} data-ready={ready}>
    <picture><source media="(max-width: 767px)" srcSet={FIRST_FRAME.mobile} /><img ref={img} src={FIRST_FRAME.desktop} alt={alt} decoding="async" fetchPriority="high" suppressHydrationWarning /></picture>
    <span hidden dangerouslySetInnerHTML={{ __html: inline }} suppressHydrationWarning />
  </div>;
}
