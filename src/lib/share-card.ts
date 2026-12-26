import { LANTERN_COLORS, normalizeLanternColor, type LanternColor } from './lantern-colors';
import { isChristmasSeason } from './christmas-season';
import type { Idea } from './types';

/**
 * The picture people pass around: the wish, where it was released, and a code that leads back to it.
 * Drawn in the browser so the text uses the reader's own fonts (any language) and nothing is sent anywhere.
 */
export const CARD_WIDTH = 1080, CARD_HEIGHT = 1440;

export const SHARE_CARD_SKINS = ['christmas-foil', 'rice-paper', 'star-atlas'] as const;
export type ShareCardSkin = (typeof SHARE_CARD_SKINS)[number];

export type ShareCardSkinMeta = {
  id: ShareCardSkin;
  label: string;
  tagline: string;
  swatch: [string, string];
  foilTint: 'gold' | 'paper' | 'silver';
};

export const SHARE_CARD_SKIN_LIST: readonly ShareCardSkinMeta[] = [
  {
    id: 'christmas-foil',
    label: '冬夜流金',
    tagline: '绯金雪纹与火漆印章',
    swatch: ['#7e212e', '#f4d38d'],
    foilTint: 'gold',
  },
  {
    id: 'rice-paper',
    label: '宣纸手札',
    tagline: '暖纸细纹 · 书信诗笺与朱砂落款',
    swatch: ['#f6ebd4', '#b4483a'],
    foilTint: 'paper',
  },
  {
    id: 'star-atlas',
    label: '深空星图',
    tagline: '星轨罗盘 · 真实经纬与城市夜空',
    swatch: ['#0d183b', '#9bc6ff'],
    foilTint: 'silver',
  },
];

export type CardLabels = {
  kind: string;
  place: string;
  author: string;
  example: string;
  brand: string;
  slogan: string;
  scan: string;
  date?: string;
  edition?: string;
  seal?: string;
};

export function defaultShareCardSkin(idea: Pick<Idea, 'lanternColor'>, now = new Date()): ShareCardSkin {
  if (normalizeLanternColor(idea.lanternColor) === 'christmas') return 'christmas-foil';
  if (isChristmasSeason(now.getTime())) return 'christmas-foil';
  return 'star-atlas';
}

export function formatCoordinates(lat: number, lng: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${ns}  ·  ${Math.abs(lng).toFixed(2)}° ${ew}`;
}

/** Breaks text into lines no wider than `width`; Latin words stay whole, other scripts break anywhere. */
export function wrapLines(measure: (text: string) => number, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let cut = false;
  for (const paragraph of text.replace(/\r/g, '').split('\n').map(part => part.trim()).filter(Boolean)) {
    const tokens = paragraph.match(/[A-Za-z0-9À-ɏЀ-ӿ'’_-]+|\s+|[^]/gu) ?? [];
    let line = '';
    for (const token of tokens) {
      if (measure(line + token) <= width) { line += token; continue; }
      if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
      if (/^\s+$/.test(token)) continue;
      // A single word wider than the card is split by character.
      for (const char of measure(token) <= width ? [token] : Array.from(token)) {
        if (measure(line + char) > width && line) { lines.push(line); line = ''; }
        line += char;
      }
    }
    if (line.trim()) lines.push(line.trimEnd());
    if (lines.length > maxLines) break;
  }
  if (lines.length > maxLines) { lines.length = maxLines; cut = true; }
  if (cut) {
    let last = lines[maxLines - 1];
    while (last && measure(`${last}…`) > width) last = Array.from(last).slice(0, -1).join('');
    lines[maxLines - 1] = `${last.replace(/[，。、,.；;：:\s]+$/u, '')}…`;
  }
  return lines;
}

// Stars and dust sit in deterministic places for each wish so cards are reproducible.
function seeded(text: string) {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return ((state >>> 0) % 100000) / 100000; };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
  ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowCrystal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number, rot = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = Math.max(1.2, r * 0.085);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    ctx.lineWidth = Math.max(1, r * 0.065);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(-r * 0.26, -r * 0.84);
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(r * 0.26, -r * 0.84);
    ctx.moveTo(0, -r * 0.36);
    ctx.lineTo(-r * 0.17, -r * 0.50);
    ctx.moveTo(0, -r * 0.36);
    ctx.lineTo(r * 0.17, -r * 0.50);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.8, r * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLanternArtwork(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  colorId: LanternColor,
  surface: 'dark' | 'paper',
) {
  const colour = LANTERN_COLORS[colorId];
  const festive = colorId === 'christmas';

  // Soft outer candlelight bloom
  const halo = ctx.createRadialGradient(cx, top + 112, 18, cx, top + 112, surface === 'paper' ? 280 : 410);
  if (surface === 'paper') {
    halo.addColorStop(0, `${colour.halo}48`);
    halo.addColorStop(0.45, `${colour.paper[1]}1c`);
    halo.addColorStop(1, `${colour.halo}00`);
  } else {
    halo.addColorStop(0, `${colour.light[0]}66`);
    halo.addColorStop(0.36, `${colour.halo}2a`);
    halo.addColorStop(1, `${colour.halo}00`);
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, top + 112, surface === 'paper' ? 280 : 410, 0, Math.PI * 2);
  ctx.fill();

  const traceSilhouette = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 60, top);
    ctx.quadraticCurveTo(cx, top - 24, cx + 60, top);
    ctx.bezierCurveTo(cx + 94, top + 68, cx + 82, top + 156, cx + 50, top + 202);
    ctx.lineTo(cx - 50, top + 202);
    ctx.bezierCurveTo(cx - 82, top + 156, cx - 94, top + 68, cx - 60, top);
    ctx.closePath();
  };

  // Lantern body paper fill
  const paper = ctx.createLinearGradient(cx - 82, top, cx + 82, top + 180);
  if (festive) {
    paper.addColorStop(0, '#8d1a26');
    paper.addColorStop(0.32, '#cf3841');
    paper.addColorStop(0.58, '#ee784e');
    paper.addColorStop(1, '#751420');
  } else {
    paper.addColorStop(0, colour.paper[0]);
    paper.addColorStop(0.32, colour.light[1]);
    paper.addColorStop(0.58, colour.light[0]);
    paper.addColorStop(1, colour.paper[3]);
  }

  ctx.save();
  traceSilhouette();
  ctx.shadowColor = surface === 'paper' ? 'rgba(116, 68, 24, 0.24)' : colour.light[0];
  ctx.shadowBlur = surface === 'paper' ? 32 : 68;
  ctx.shadowOffsetY = surface === 'paper' ? 12 : 0;
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Clip interior details: vertical bamboo paper ribs + warm candlelight heart + festive filigree
  ctx.clip();

  // Translucent vertical bamboo ribs for genuine sculpted form
  ctx.strokeStyle = surface === 'paper' ? 'rgba(92, 54, 22, 0.14)' : 'rgba(66, 36, 16, 0.16)';
  ctx.lineWidth = 2;
  for (const offset of [-48, -22, 0, 22, 48]) {
    ctx.beginPath();
    ctx.moveTo(cx + offset * 0.72, top - 22);
    ctx.quadraticCurveTo(cx + offset * 1.28, top + 92, cx + offset * 0.72, top + 204);
    ctx.stroke();
  }

  // Soft warm inner candlelight (restrained on crimson festive lantern so ruby silk & gold snow filigree stay crisp)
  const flame = ctx.createRadialGradient(cx, top + 168, 4, cx, top + 148, 124);
  if (festive) {
    flame.addColorStop(0, '#fff4cc94');
    flame.addColorStop(0.46, '#ffd27a3a');
    flame.addColorStop(1, '#ffd58a00');
  } else {
    flame.addColorStop(0, '#fff9e2f2');
    flame.addColorStop(0.45, '#ffd78c62');
    flame.addColorStop(1, '#ffd58a00');
  }
  ctx.fillStyle = flame;
  ctx.fillRect(cx - 120, top - 30, 240, 250);

  if (festive) {
    // Gold filigree collar arcs & 6-fold snow medallion
    ctx.strokeStyle = 'rgba(255, 241, 196, 0.86)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 66, top + 18);
    ctx.quadraticCurveTo(cx, top + 36, cx + 66, top + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 58, top + 186);
    ctx.quadraticCurveTo(cx, top + 200, cx + 58, top + 186);
    ctx.stroke();

    // Fine scalloped dots along upper collar
    ctx.fillStyle = 'rgba(255, 241, 196, 0.8)';
    for (let k = -3; k <= 3; k++) {
      const dx = k * 17;
      const dy = 26 + (1 - Math.abs(k) / 4) * 9;
      ctx.beginPath();
      ctx.arc(cx + dx, top + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSnowCrystal(ctx, cx, top + 96, 28, '#fff4cf', 0.92, Math.PI / 6);
  }
  ctx.restore();

  // Crisp subtle edge stroke on light paper so pale lanterns stand out cleanly
  if (surface === 'paper') {
    ctx.save();
    traceSilhouette();
    ctx.strokeStyle = 'rgba(138, 92, 42, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Top crown cap & bottom metallic collar
  ctx.fillStyle = festive ? '#d2a352' : colour.shade;
  roundRect(ctx, cx - 54, top + 200, 108, 13, 5);
  ctx.fill();

  // Tiny warm ember wick glow beneath collar
  const wick = ctx.createRadialGradient(cx, top + 206, 1, cx, top + 206, 26);
  wick.addColorStop(0, 'rgba(255, 248, 214, 0.95)');
  wick.addColorStop(0.45, 'rgba(255, 204, 118, 0.48)');
  wick.addColorStop(1, 'rgba(255, 204, 118, 0)');
  ctx.fillStyle = wick;
  ctx.beginPath();
  ctx.arc(cx, top + 206, 26, 0, Math.PI * 2);
  ctx.fill();

  // Tiny rising candle sparks below the lantern
  const sparks = [
    [-26, 224, 2.4, 0.65],
    [18, 232, 2.0, 0.55],
    [-8, 244, 1.8, 0.45],
    [32, 218, 1.6, 0.4],
  ];
  ctx.save();
  for (const [dx, dy, r, a] of sparks) {
    ctx.globalAlpha = surface === 'paper' ? a * 0.7 : a;
    ctx.fillStyle = surface === 'paper' ? '#c87e30' : '#ffe3a6';
    ctx.beginPath();
    ctx.arc(cx + dx, top + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChristmasWaxSeal(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, label: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.15);

  // Organic pressed-wax silhouette
  const traceBlob = (r: number) => {
    ctx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 5 + 0.7) * 0.045 + Math.cos(a * 3 - 0.4) * 0.035;
      const px = Math.cos(a) * r * wobble;
      const py = Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const wax = ctx.createRadialGradient(-radius * 0.25, -radius * 0.28, radius * 0.1, 0, 0, radius * 1.1);
  wax.addColorStop(0, '#c23a46');
  wax.addColorStop(0.55, '#8a1c28');
  wax.addColorStop(1, '#520d16');
  traceBlob(radius);
  ctx.fillStyle = wax;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Embossed rim highlight & inner stamped circle
  ctx.strokeStyle = 'rgba(255, 224, 166, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 212, 140, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  // Tiny snow crystal crest + embossed seal word
  drawSnowCrystal(ctx, 0, -radius * 0.22, radius * 0.25, '#fde6b6', 0.9, 0);
  ctx.fillStyle = 'rgba(253, 232, 184, 0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 17px ${SERIF}`;
  ctx.fillText(label, 0, radius * 0.28);
  ctx.restore();
}

function drawVermilionSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, text: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.045);
  const half = size / 2;

  ctx.fillStyle = 'rgba(170, 48, 42, 0.9)';
  roundRect(ctx, -half, -half, size, size, 8);
  ctx.fill();

  ctx.strokeStyle = 'rgba(250, 240, 222, 0.78)';
  ctx.lineWidth = 1.8;
  roundRect(ctx, -half + 5, -half + 5, size - 10, size - 10, 4);
  ctx.stroke();

  ctx.fillStyle = '#faf0de';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 22px ${SERIF}`;
  const chars = Array.from(text).slice(0, 2);
  if (chars.length === 2) {
    ctx.fillText(chars[0], 0, -11);
    ctx.fillText(chars[1], 0, 13);
  } else {
    ctx.fillText(text, 0, 1);
  }
  ctx.restore();
}

function drawCornerFiligree(ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(0, 0);
  ctx.lineTo(24, 0);
  ctx.moveTo(8, 17);
  ctx.quadraticCurveTo(8, 8, 17, 8);
  ctx.stroke();
  drawFourPointStar(ctx, 9, 9, 5, color, 0.9);
  ctx.restore();
}

const SERIF = '"Songti SC","Noto Serif CJK SC","Noto Serif SC","Source Han Serif SC","STSong","SimSun",Georgia,serif';
const SANS = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

export async function drawShareCard(
  idea: Idea,
  url: string,
  labels: CardLabels,
  skin?: ShareCardSkin,
): Promise<Blob> {
  const { default: qrcode } = await import('qrcode-generator');
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const W = CARD_WIDTH, H = CARD_HEIGHT, cx = W / 2;
  const colorId = normalizeLanternColor(idea.lanternColor);
  const colour = LANTERN_COLORS[colorId];
  const activeSkin: ShareCardSkin = skin ?? defaultShareCardSkin(idea);
  const random = seeded(`${idea.id}:${activeSkin}`);
  const isPaper = activeSkin === 'rice-paper';

  // 1) Background & Atmospheric Texture
  if (activeSkin === 'christmas-foil') {
    const bg = ctx.createLinearGradient(0, 0, W * 0.25, H);
    bg.addColorStop(0, '#081226');
    bg.addColorStop(0.42, '#131834');
    bg.addColorStop(0.76, '#2b1428');
    bg.addColorStop(1, '#3c1824');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle frosted arctic sapphire glow at top + warm Christmas hearth glow at bottom
    const frostTop = ctx.createRadialGradient(W * 0.16, H * 0.08, 0, W * 0.16, H * 0.08, 560);
    frostTop.addColorStop(0, 'rgba(156, 206, 255, 0.15)');
    frostTop.addColorStop(1, 'rgba(156, 206, 255, 0)');
    ctx.fillStyle = frostTop;
    ctx.fillRect(0, 0, W, H);

    const hearthBottom = ctx.createRadialGradient(W * 0.82, H * 0.84, 0, W * 0.82, H * 0.84, 540);
    hearthBottom.addColorStop(0, 'rgba(255, 196, 118, 0.14)');
    hearthBottom.addColorStop(1, 'rgba(255, 196, 118, 0)');
    ctx.fillStyle = hearthBottom;
    ctx.fillRect(0, 0, W, H);

    // Fine starry shimmer dust
    for (let i = 0; i < 84; i++) {
      const x = random() * W;
      const y = random() * H * 0.82;
      const r = 0.7 + random() * 1.7;
      ctx.globalAlpha = 0.16 + random() * 0.48;
      ctx.fillStyle = i % 3 === 0 ? '#ffe7b3' : '#e6f0ff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Translucent snow bokeh orbs framing the edges
    for (let i = 0; i < 24; i++) {
      const x = random() * W;
      const y = random() * H * 0.88;
      const r = 4 + random() * 13;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const warm = i % 4 === 0;
      g.addColorStop(0, warm ? 'rgba(255, 232, 178, 0.42)' : 'rgba(232, 244, 255, 0.42)');
      g.addColorStop(1, 'rgba(232, 244, 255, 0)');
      ctx.globalAlpha = 0.28 + random() * 0.36;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Hand-placed delicate 6-fold snow crystals in margins (never crossing text)
    const crystals: Array<[number, number, number, number]> = [
      [146, 206, 20, 0.46],
      [932, 232, 24, 0.50],
      [120, 440, 14, 0.34],
      [958, 412, 16, 0.38],
      [112, 860, 15, 0.28],
      [956, 780, 18, 0.32],
    ];
    for (let i = 0; i < crystals.length; i++) {
      const [sx, sy, sr, sa] = crystals[i];
      drawSnowCrystal(ctx, sx, sy, sr, i % 2 === 0 ? '#f6e4ba' : '#dcecff', sa, i * 0.45);
    }

    // Metallic champagne-gold double border + 4 filigree corners
    const goldStroke = ctx.createLinearGradient(0, 0, W, H);
    goldStroke.addColorStop(0, 'rgba(249, 224, 160, 0.72)');
    goldStroke.addColorStop(0.35, 'rgba(196, 146, 68, 0.42)');
    goldStroke.addColorStop(0.68, 'rgba(255, 238, 188, 0.76)');
    goldStroke.addColorStop(1, 'rgba(184, 132, 56, 0.48)');
    ctx.strokeStyle = goldStroke;
    ctx.lineWidth = 2.5;
    roundRect(ctx, 40, 40, W - 80, H - 80, 26);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 232, 182, 0.22)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, 54, 54, W - 108, H - 108, 18);
    ctx.stroke();

    drawCornerFiligree(ctx, 68, 68, 1, 1, 'rgba(250, 224, 162, 0.65)');
    drawCornerFiligree(ctx, W - 68, 68, -1, 1, 'rgba(250, 224, 162, 0.65)');
    drawCornerFiligree(ctx, 68, H - 68, 1, -1, 'rgba(250, 224, 162, 0.65)');
    drawCornerFiligree(ctx, W - 68, H - 68, -1, -1, 'rgba(250, 224, 162, 0.65)');
  } else if (activeSkin === 'rice-paper') {
    const paperBg = ctx.createLinearGradient(0, 0, W * 0.2, H);
    paperBg.addColorStop(0, '#fbf3e2');
    paperBg.addColorStop(0.55, '#f5e8ce');
    paperBg.addColorStop(1, '#ebd9b8');
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm radial paper luminance
    const glow = ctx.createRadialGradient(cx, 260, 20, cx, 260, 560);
    glow.addColorStop(0, 'rgba(255, 250, 238, 0.78)');
    glow.addColorStop(1, 'rgba(255, 250, 238, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Organic fine xuan-paper horizontal fibers & warm flecks
    ctx.save();
    for (let i = 0; i < 160; i++) {
      const fx = random() * W;
      const fy = random() * H;
      const len = 18 + random() * 68;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(138, 96, 46, 0.055)' : 'rgba(255, 252, 242, 0.28)';
      ctx.lineWidth = 0.8 + random() * 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + len, fy + (random() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle letterpress double border
    ctx.strokeStyle = 'rgba(136, 94, 46, 0.34)';
    ctx.lineWidth = 2;
    roundRect(ctx, 42, 42, W - 84, H - 84, 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(136, 94, 46, 0.16)';
    ctx.lineWidth = 1;
    roundRect(ctx, 54, 54, W - 108, H - 108, 10);
    ctx.stroke();

    // Subtle warm letter guide rules behind wish block
    ctx.strokeStyle = 'rgba(146, 104, 56, 0.09)';
    ctx.lineWidth = 1.2;
    for (let ry = 556; ry <= 1004; ry += 74) {
      ctx.beginPath();
      ctx.moveTo(132, ry);
      ctx.lineTo(W - 132, ry);
      ctx.stroke();
    }
  } else {
    // 'star-atlas' — deep celestial navy + astrolabe rings + constellations
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#04091a');
    sky.addColorStop(0.5, '#0b1536');
    sky.addColorStop(1, '#181e46');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Delicate aurora veil across top-right
    const aurora = ctx.createRadialGradient(W * 0.78, H * 0.16, 10, W * 0.78, H * 0.16, 620);
    aurora.addColorStop(0, 'rgba(116, 178, 255, 0.16)');
    aurora.addColorStop(0.55, 'rgba(128, 144, 240, 0.06)');
    aurora.addColorStop(1, 'rgba(116, 178, 255, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, W, H);

    // Celestial astrolabe rings centered behind the lantern
    const acy = 264;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 214, 255, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, acy, 176, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 9]);
    ctx.strokeStyle = 'rgba(186, 214, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, acy, 214, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree tick marks around outer orbital ring
    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const major = deg % 45 === 0;
      const r0 = 214;
      const r1 = major ? 226 : 220;
      ctx.strokeStyle = major ? 'rgba(214, 232, 255, 0.36)' : 'rgba(186, 214, 255, 0.16)';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, acy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, acy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();

    // Seeded starfield + subtle constellation segments in upper corners
    const starPts: Array<[number, number]> = [];
    for (let i = 0; i < 110; i++) {
      const x = random() * W;
      const y = random() * H * 0.85;
      const r = 0.7 + random() * 1.9;
      ctx.globalAlpha = 0.18 + random() * 0.62;
      ctx.fillStyle = i % 5 === 0 ? '#ffe5b0' : '#dceaff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (i < 10 && y < 380 && Math.abs(x - cx) > 220) starPts.push([x, y]);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(182, 214, 255, 0.18)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < starPts.length - 1; i++) {
      const [x1, y1] = starPts[i];
      const [x2, y2] = starPts[i + 1];
      if (Math.hypot(x2 - x1, y2 - y1) < 260) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Crisp celestial silver-blue hairline frame
    ctx.strokeStyle = 'rgba(188, 214, 255, 0.24)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, 42, 42, W - 84, H - 84, 22);
    ctx.stroke();
  }

  // 2) Top Editorial Ribbon
  const defaultRibbon = activeSkin === 'christmas-foil'
    ? (labels.edition || 'WINTER EDITION · 2026')
    : activeSkin === 'star-atlas'
      ? (idea.location ? formatCoordinates(idea.location.lat, idea.location.lng) : (labels.edition || 'STAR ATLAS · 2026'))
      : (labels.date || labels.edition || '2026');

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `500 22px ${SANS}`;
  const ribbonText = defaultRibbon.toUpperCase();
  const ribbonW = ctx.measureText(ribbonText).width;
  const ribbonY = 98;
  const lineCol = isPaper
    ? 'rgba(138, 96, 46, 0.28)'
    : activeSkin === 'christmas-foil'
      ? 'rgba(248, 218, 152, 0.42)'
      : 'rgba(176, 210, 255, 0.34)';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1.4;
  const gap = ribbonW / 2 + 24;
  ctx.beginPath();
  ctx.moveTo(Math.max(120, cx - gap - 90), ribbonY);
  ctx.lineTo(cx - gap, ribbonY);
  ctx.moveTo(cx + gap, ribbonY);
  ctx.lineTo(Math.min(W - 120, cx + gap + 90), ribbonY);
  ctx.stroke();
  ctx.fillStyle = isPaper
    ? '#87633b'
    : activeSkin === 'christmas-foil'
      ? 'rgba(255, 230, 174, 0.88)'
      : 'rgba(196, 222, 255, 0.84)';
  ctx.fillText(ribbonText, cx, ribbonY + 1);
  ctx.restore();

  // 3) Hero Lantern Illustration
  drawLanternArtwork(ctx, cx, 156, colorId, isPaper ? 'paper' : 'dark');

  // 4) Metadata Frosted Pill ([示例] · 类型 · 城市)
  const metaText = [idea.example ? labels.example : '', labels.kind, labels.place].filter(Boolean).join('  ·  ');
  ctx.save();
  ctx.font = `500 26px ${SANS}`;
  const metaW = Math.min(820, ctx.measureText(metaText).width + 54);
  const pillY = 408;
  const pillH = 48;
  roundRect(ctx, cx - metaW / 2, pillY, metaW, pillH, 24);
  if (isPaper) {
    ctx.fillStyle = 'rgba(138, 92, 40, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 92, 40, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#7b5328';
  } else if (activeSkin === 'christmas-foil') {
    ctx.fillStyle = 'rgba(255, 218, 148, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 154, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffe5b0';
  } else {
    ctx.fillStyle = 'rgba(164, 204, 255, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(182, 216, 255, 0.30)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#d6e8ff';
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(wrapLines(t => ctx.measureText(t).width, metaText, metaW - 36, 1)[0] ?? metaText, cx, pillY + pillH / 2 + 1);
  ctx.restore();

  // 5) Wish Typography (vertically centered with crisp editorial rhythm)
  const short = Array.from(idea.body.trim()).length <= 38;
  const fontSize = short ? 60 : 45;
  const lineHeight = short ? 96 : 74;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${short ? 600 : 500} ${fontSize}px ${SERIF}`;
  const lines = wrapLines(text => ctx.measureText(text).width, idea.body, short ? 820 : 840, short ? 4 : 7);
  const zoneTop = 504;
  const zoneHeight = 514;
  const blockHeight = lines.length * lineHeight;
  let y = zoneTop + (zoneHeight - blockHeight) / 2 + fontSize * 0.85;

  if (isPaper) {
    ctx.fillStyle = '#2d2015';
  } else {
    ctx.fillStyle = activeSkin === 'christmas-foil' ? '#fbf1db' : '#f1f5ff';
    ctx.shadowColor = activeSkin === 'christmas-foil' ? 'rgba(255, 206, 128, 0.18)' : 'rgba(156, 200, 255, 0.18)';
    ctx.shadowBlur = 18;
  }
  for (const line of lines) {
    ctx.fillText(line, cx, y);
    y += lineHeight;
  }
  ctx.shadowBlur = 0;

  // Signature + Date row
  const sigY = Math.min(Math.max(y + 18, 1054), 1094);
  const authorClean = wrapLines(text => ctx.measureText(text).width, labels.author, 500, 1)[0] ?? '';
  ctx.font = `400 28px ${SANS}`;
  ctx.fillStyle = isPaper ? '#7d5c3a' : activeSkin === 'christmas-foil' ? 'rgba(244, 224, 188, 0.76)' : 'rgba(208, 220, 248, 0.74)';
  const sigLine = labels.date && activeSkin !== 'rice-paper'
    ? `—— ${authorClean}   ·   ${labels.date}`
    : `—— ${authorClean}`;
  ctx.fillText(sigLine, cx, sigY);
  ctx.restore();

  // Tactile Seal Stamp (positioned cleanly in lower-right signature margin)
  if (activeSkin === 'christmas-foil') {
    drawChristmasWaxSeal(ctx, 902, 1068, 52, labels.seal || '雪夜');
  } else if (activeSkin === 'rice-paper') {
    drawVermilionSeal(ctx, 906, 1072, 60, labels.seal || '点灯');
  }

  // 6) Footer Divider & Ornament
  const divY = 1146;
  ctx.save();
  ctx.strokeStyle = isPaper
    ? 'rgba(138, 96, 46, 0.22)'
    : activeSkin === 'christmas-foil'
      ? 'rgba(248, 218, 152, 0.28)'
      : 'rgba(182, 212, 255, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(92, divY);
  ctx.lineTo(cx - 22, divY);
  ctx.moveTo(cx + 22, divY);
  ctx.lineTo(W - 92, divY);
  ctx.stroke();
  drawFourPointStar(
    ctx,
    cx,
    divY,
    8,
    isPaper ? '#9a6d38' : activeSkin === 'christmas-foil' ? '#f6d48e' : '#a9ccff',
    0.85,
  );
  ctx.restore();

  // 7) Footer Brand Copy & Crisp QR Code
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 48px ${SERIF}`;
  ctx.fillStyle = isPaper ? '#2d2015' : activeSkin === 'christmas-foil' ? '#fbeed2' : '#f0f5ff';
  ctx.fillText(labels.brand, 104, 1236);

  ctx.font = `400 26px ${SANS}`;
  ctx.fillStyle = isPaper ? '#6e5236' : activeSkin === 'christmas-foil' ? 'rgba(244, 228, 198, 0.8)' : 'rgba(206, 220, 248, 0.8)';
  wrapLines(text => ctx.measureText(text).width, labels.slogan, 610, 2).forEach((line, index) => {
    ctx.fillText(line, 104, 1284 + index * 38);
  });

  // Tiny skin badge in footer bottom-left
  ctx.font = `400 20px ${SANS}`;
  ctx.fillStyle = isPaper ? 'rgba(130, 92, 52, 0.72)' : activeSkin === 'christmas-foil' ? 'rgba(255, 220, 154, 0.64)' : 'rgba(168, 206, 255, 0.62)';
  const skinMeta = SHARE_CARD_SKIN_LIST.find(item => item.id === activeSkin);
  if (skinMeta) ctx.fillText(`✦  ${labels.edition || skinMeta.label}`, 104, 1352);
  ctx.restore();

  // QR Code (padded well clear of corner filigree)
  const code = qrcode(0, 'M');
  code.addData(url);
  code.make();
  const count = code.getModuleCount();
  const box = 158;
  const cell = Math.floor((box - 18) / count);
  const inner = cell * count;
  const left = W - 112 - box;
  const upper = 1166;

  ctx.save();
  roundRect(ctx, left, upper, box, box, 14);
  ctx.fillStyle = isPaper ? '#fffbf2' : activeSkin === 'christmas-foil' ? '#fbf3e2' : '#eef4ff';
  ctx.fill();
  ctx.strokeStyle = isPaper
    ? 'rgba(154, 114, 68, 0.42)'
    : activeSkin === 'christmas-foil'
      ? 'rgba(222, 178, 98, 0.65)'
      : 'rgba(162, 202, 255, 0.48)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isPaper ? '#2d2015' : activeSkin === 'christmas-foil' ? '#241422' : '#0b1430';
  const offset = (box - inner) / 2;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) {
        ctx.fillRect(left + offset + col * cell, upper + offset + row * cell, cell, cell);
      }
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 20px ${SANS}`;
  ctx.fillStyle = isPaper ? '#7d5c3a' : activeSkin === 'christmas-foil' ? 'rgba(244, 224, 188, 0.78)' : 'rgba(202, 218, 248, 0.76)';
  ctx.fillText(wrapLines(text => ctx.measureText(text).width, labels.scan, 200, 1)[0] ?? '', left + box / 2, upper + box + 27);
  ctx.restore();

  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('card')), 'image/png'));
}
