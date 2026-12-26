#!/usr/bin/env node
/**
 * Captures the WebGL globe's own first frame (opening camera, final lighting and clouds, no rotation) as the
 * loading picture, so swapping to the live globe is invisible. Run against a local server:
 *
 *   node scripts/capture-earth-first-frame.mjs [http://127.0.0.1:3002]
 *
 * Writes public/assets/earth-first-frame.webp (desktop) and earth-first-frame-mobile.webp: squares centred on
 * the globe, FIRST_FRAME.half disc radii wide, with transparent space so the page's own sky shows through.
 * Uses a throwaway Chrome profile that is always removed. Afterwards bump the `?v=` in FIRST_FRAME so cached
 * copies are not reused, and recapture whenever the globe's look changes (clouds, lighting, opening camera).
 */
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));
const { chromium } = require('playwright');
const sharp = require('sharp');
const base = process.argv[2] ?? 'http://127.0.0.1:3002';
const HALF = 1.08; // keep in step with FIRST_FRAME.half in src/components/globe/first-frame.tsx
const targets = [
  { name: 'earth-first-frame.webp', width: 1440, height: 900, scale: 2, size: 1400 },
  { name: 'earth-first-frame-mobile.webp', width: 390, height: 844, scale: 3, size: 1100 },
];

for (const target of targets) {
  // Device scale is per browser context, so each size gets its own throwaway profile.
  const profile = mkdtempSync(join(tmpdir(), 'earth-first-frame-'));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, reducedMotion: 'reduce', viewport: { width: target.width, height: target.height }, deviceScaleFactor: target.scale });
    const page = context.pages()[0] ?? await context.newPage();
    await page.route('https://tiles.openfreemap.org/**', route => route.abort()); // world view uses no street detail
    // Wish lights depend on live data, so the picture is taken with none.
    await page.route(url => url.pathname === '/api/app' && url.searchParams.get('action') === 'list', route => route.fulfill({ json: { ideas: [], total: 0, points: [], unlocated: 0 } }));
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelector('[data-testid=geographic-map]')?.dataset.firstFrame === 'ready', null, { timeout: 120000 });
    await page.waitForTimeout(800);
    await page.addStyleTag({ content: 'html,body,main,section,*{background:transparent!important;box-shadow:none!important} body *{visibility:hidden!important} .maplibregl-canvas{visibility:visible!important}' });
    await page.waitForTimeout(300);
    const shot = await sharp(await page.screenshot({ omitBackground: true, scale: 'device' })).ensureAlpha();
    const { data, info } = await shot.clone().raw().toBuffer({ resolveWithObject: true });
    let x0 = Infinity, x1 = -1, y0 = Infinity, y1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 240) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = (x1 - x0) / 2, half = Math.round(HALF * r);
    const left = Math.round(cx - half), top = Math.round(cy - half);
    const square = await sharp({ create: { width: 2 * half, height: 2 * half, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: await shot.clone().extract({ left: Math.max(0, left), top: Math.max(0, top), width: Math.min(info.width, left + 2 * half) - Math.max(0, left), height: Math.min(info.height, top + 2 * half) - Math.max(0, top) }).png().toBuffer(), left: Math.max(0, -left), top: Math.max(0, -top) }])
      .png().toBuffer();
    const out = join(root, 'public/assets', target.name);
    await sharp(square).resize(target.size, target.size).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(out);
    console.log(`${target.name}: disc r=${r / target.scale}px at (${cx / target.scale}, ${cy / target.scale}) in a ${target.width}x${target.height} page`);
  } finally {
    await context?.close();
    rmSync(profile, { recursive: true, force: true });
  }
}
