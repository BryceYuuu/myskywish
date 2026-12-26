import { DistrictModel, ivory, wood, gold, slate, signs, tau, type V } from './district-kit';
import { stone, brass, steel, trace, type Study } from './places';
import { hip, column, medallion } from './civic-squares';
import { pediment } from './city-arches';
import { arch } from './harbour-lights';
import { walkers } from './street-life';

// Local coordinates, in ten metres. Each drawing specifies a different street plan.
// Components are tessellated directly into the district's one indexed buffer.
export const tile = 0x99503b,
  jade = 0x367674,
  azure = 0x326584,
  chalk = 0xe8dfce,
  brick = 0x994233,
  ink = 0x323144;
export const line = (n: number, at: (t: number) => V) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
export const draw =
  (w: number, d: number, stonework: number, compose: (a: Atelier) => void): Study =>
  (m) => {
    m.box(0, -0.33, 0, w * 2, 0.52, d * 2, stonework, 14);
    m.box(0, 0.18, 0, w * 2, 0.06, d * 2, stonework, 8);
    compose(new Atelier(m));
  };
export class Atelier {
  constructor(readonly m: DistrictModel) {}
  // A shopfront has a shadow reveal, deep display window, fabric valance,
  // sash windows and an independently pitched or parapeted roof.
  shops(
    x: number,
    z: number,
    width: number,
    n: number,
    h: number,
    palette: number[],
    style: 'tile' | 'cornice' | 'arcade' | 'sign' = 'tile',
  ) {
    const m = this.m,
      b = width / n,
      d = Math.min(1.85, b * 1.37);
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) * 0.5) * b,
        wall = palette[i % palette.length],
        top = h * (1 + 0.083 * Math.sin(i * 4 + x)),
        f = z + d * 0.5;
      const shade = [jade, brick, 0xd7ad69, 0x364459][i % 4];
      m.box(u, 0.24, z, b - 0.018, top - 0.24, d, wall, 5);
      m.box(u, 0.25, f + 0.01, b * 0.9, 0.44, 0.06, ink);
      for (const s of signs) {
        m.sash(u + s * b * 0.279, 0.31, f + 0.04, b * 0.31, 0.32);
        m.box(u + s * b * 0.465, 0.24, f + 0.05, 0.061, top - 0.26, 0.102, chalk, 14);
      }
      m.box(u, 0.7, f + 0.06, b * 0.95, 0.096, 0.155, wood);
      if (style === 'arcade') arch(m, (a, y, v) => [u + a, 0.24 + y, f + 0.38 + v], b, 0.68, 0.22, wall);
      else {
        m.surface(
          [0, 1].map((t) => line(6, (v) => [u + b * (v - 0.5) * 0.92, 0.81 - t * 0.124, f + t * 0.33])),
          shade,
          0,
          false,
        );
        for (let j = -3; j <= 3; j++)
          m.box(u + j * b * 0.13, 0.61, f + 0.32, b * 0.128, 0.086, 0.026, j % 2 ? shade : ivory);
      }
      const floors = Math.max(1, Math.round((top - 0.84) / 0.45)),
        bays = Math.max(2, Math.round(b / 0.41));
      for (let j = 0; j < floors; j++)
        for (let l = 0; l < bays; l++) {
          const c = u + ((l + 0.5) / bays - 0.5) * b * 0.87,
            base = 0.85 + (j * (top - 0.85)) / floors,
            sash = ((top - 0.88) / floors) * 0.67,
            r = (b / bays) * 0.56;
          m.sash(c, base, f, r, sash);
          m.box(c, base - 0.025, f + 0.041, r + 0.074, 0.043, 0.095, ivory);
          m.box(c, base + sash, f + 0.04, r + 0.05, 0.032, 0.061, chalk);
          m.box(c, base, f + 0.045, 0.016, sash, 0.031, ivory);
        }
      m.box(u, top - 0.065, z, b + 0.02, 0.09, d + 0.18, chalk, 14);
      if (style === 'tile' || style === 'arcade') {
        hip(m, u, z, b, d + 0.1, top, 0.32, tile);
        if (style === 'tile') m.box(u - 0.28 * b, top + 0.09, z - 0.14, 0.134, 0.38, 0.17, wall, 5);
      } else {
        for (let j = 0; j < bays * 2; j++)
          m.box(u + ((j + 0.5) / (bays * 2) - 0.5) * b, top - 0.14, f + 0.06, 0.056, 0.1, 0.116, ivory);
        m.box(u, top, z, b - 0.1, 0.073, d - 0.12, slate);
        if (style === 'sign') {
          const y = 0.98 + (i % 2) * 0.17;
          m.box(u + b * 0.32, y, f + 0.27, 0.13, 0.87, 0.54, shade, 20);
          for (let j = 0; j < 4; j++)
            m.box(u + b * 0.32, y + 0.1 + j * 0.2, f + 0.55, 0.09, 0.085, 0.03, j % 2 ? brass : chalk, 17);
          m.beam([u + b * 0.32, y + 0.73, f], [u + b * 0.32, y + 0.73, f + 0.5], 0.025, ink);
        }
      }
      m.lamp(u, 0.59, f + 0.09, 0.043);
    }
  }
  // A boulevard can run along the quayside or down one side of a court.
  walk(
    x: number,
    z: number,
    len: number,
    n = 5,
    along = false,
    plant: 'tree' | 'willow' | 'blossom' | 'palm' | 'bare' = 'tree',
  ) {
    const m = this.m,
      v = (u: number, y: number, r: number): V => (along ? [x + r, y, z + u] : [x + u, y, z + r]);
    const slab = (r: number, w: number, h: number, c: number) =>
      m.box(...v(0, 0.239, r), along ? w : len, h, along ? len : w, c, 8);
    slab(0, 0.96, 0.043, 0xb4aa98);
    slab(0.47, 0.052, 0.065, chalk);
    slab(-0.47, 0.052, 0.065, chalk);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * len;
      if (i % 2 === 0) {
        const [px, , pz] = v(u, 0, 0.35);
        m.lathe(
          px,
          pz,
          [
            [0.26, 0.055],
            [0.37, 0.033],
            [0.67, 0.016],
            [0.71, 0.067],
            [0.72, 0],
          ],
          ink,
          19,
        );
        m.lamp(px, 0.781, pz, 0.057);
        m.lathe(
          px,
          pz,
          [
            [0.84, 0.086],
            [0.91, 0.015],
          ],
          slate,
        );
      }
      if (plant !== 'bare') {
        const [px, , pz] = v(u, 0, -0.31);
        if (plant === 'palm') this.palm(px, pz, 0.93 + 0.27 * Math.cos(i));
        else m[plant](px, 0.28, pz, 0.38 + 0.103 * Math.sin(i * 2 + x));
      }
    }
    walkers(
      m,
      0.284,
      [-0.187, -0.15, 0.215, 0.33].map((u, i) => {
        const [a, , b] = v(u * len, 0, 0.094 * Math.sin(i));
        return [a, b, [brick, ink, azure, ivory][i]];
      }),
    );
  }
  palm(x: number, z: number, h: number) {
    const m = this.m;
    m.beam([x, 0.23, z], [x + 0.074, h + 0.23, z], 0.042, 0x916443, 5, 0.024);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4;
      m.surface(
        [0, 0.34, 0.63, 1].map((t) =>
          [-1, 0, 1].map((s): V => {
            const b = a + s * 0.19 * Math.sin(t * Math.PI);
            return [
              x + 0.074 + Math.cos(b) * t * 0.49,
              h + 0.23 + t * (0.59 + 0.18 * Math.sin(j) - 0.73 * t) - 0.028 * Math.abs(s),
              z + Math.sin(b) * t * 0.49,
            ];
          }),
        ),
        j % 2 ? 0x4a683f : 0x7f934c,
        4,
        false,
      );
    }
  }
  arcade(x: number, z: number, w: number, h: number, n: number, c: number, y = 0.24, depth = 0.31) {
    for (let j = 0; j < n; j++) {
      const b = w / n,
        u = x - w * 0.5 + b * (j + 0.5);
      arch(this.m, (a, v, d) => [u + a, y + v, z + d], b, h, depth, c);
      this.m.box(u, y + h - 0.065, z + 0.02, 0.083, 0.087, 0.074, ivory);
    }
    this.m.box(x, y + h, z - depth / 2, w + 0.1, 0.068, depth + 0.11, ivory, 14);
  }
  palace(x: number, z: number, w: number, d: number, h: number, c = ivory, roof = slate, y = 0.24) {
    const m = this.m,
      f = z + d / 2;
    m.box(x, y, z, w, h, d, c, 14);
    const n = Math.ceil(w / 0.65),
      levels = Math.max(1, Math.round(h / 0.61));
    for (let l = 0; l < levels; l++) {
      const base = y + (h * l) / levels;
      m.box(x, base, z, w + 0.096, 0.083, d + 0.117, stone, 14);
      for (const s of signs) {
        for (let i = 0; i < n; i++) {
          const u = x + ((i + 0.5) / n - 0.5) * w,
            sh = (h / levels) * 0.62,
            b = (w / n) * 0.52;
          m.box(u, base + 0.16, z + s * d * 0.5, b, sh, 0.079, 0x394059, 3);
          m.box(u, base + 0.118, z + s * (d * 0.5 + 0.042), b + 0.074, 0.05, 0.105, chalk);
          m.box(u, base + 0.16, z + s * (d * 0.5 + 0.047), 0.024, sh, 0.018, ivory);
          if (l === levels - 1)
            pediment(m, u, z + s * (d * 0.5 + 0.076), base + sh + 0.17, b + 0.086, 0.081, 0.086, ivory);
        }
        for (let i = 1; i < d / 0.53; i++)
          m.box(x + s * w * 0.5, base + 0.16, f - 0.53 * i, 0.075, (h / levels) * 0.62, 0.29, ink, 3);
      }
    }
    m.box(x, y + h - 0.047, z, w + 0.21, 0.138, d + 0.22, chalk, 14);
    if (roof) hip(m, x, z, w + 0.16, d + 0.17, y + h + 0.09, 0.45, roof);
  }
  portico(x: number, z: number, w: number, h: number, n: number, c = ivory) {
    const m = this.m;
    for (let i = 0; i < 6; i++)
      m.box(x, 0.24 + i * 0.047, z + 0.46 - i * 0.099, w + 0.43 - 0.055 * i, 0.048, 0.92, c, 14);
    for (let j = 0; j < n; j++) column(m, x + ((j + 0.5) / n - 0.5) * w, z, 0.52, h, 0.086, c);
    m.box(x, h + 0.52, z - 0.17, w + 0.12, 0.25, 0.94, c, 14);
    pediment(m, x, z + 0.36, h + 0.77, w + 0.24, w * 0.178, 0.94, c);
    pediment(m, x, z + 0.39, h + 0.78, w * 0.77, w * 0.119, 0.075, stone);
  }
  dome(x: number, z: number, y: number, r: number, h: number, c: number, onion = false) {
    const m = this.m;
    m.lathe(
      x,
      z,
      [
        [y, r],
        [y + 0.08, r * 1.033],
        [y + 0.09, r * 0.84],
        [y + h * 0.31, r * 0.84],
        [y + 0.33 * h, r],
      ],
      chalk,
      14,
      24,
    );
    const curve = onion
      ? [
          [0.32, 0.76],
          [0.47, 1],
          [0.63, 0.93],
          [0.82, 0.41],
          [1, 0],
        ]
      : [
          [0.32, 1],
          [0.52, 0.93],
          [0.72, 0.75],
          [0.89, 0.42],
          [0.93, 0.16],
          [0.94, 0],
        ];
    m.lathe(
      x,
      z,
      curve.map(([v, b]) => [y + v * h, r * b]),
      c,
      15,
      36,
    );
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18,
        pt = (v: number, b: number): V => [x + r * b * Math.cos(a), y + h * v, z + r * b * Math.sin(a)];
      trace(
        m,
        curve.map(([v, b]) => pt(v, b)),
        r * 0.014,
        brass,
        19,
        false,
      );
      m.beam(pt(0.05, 0.87), pt(0.31, 0.87), r * 0.05, c, 14);
      m.beam(pt(0.085, 0.813), pt(0.27, 0.813), r * 0.094, ink, 3);
    }
    m.lathe(
      x,
      z,
      [
        [y + h * 0.9, 0.13 * r],
        [y + h, 0.115 * r],
        [y + h * 1.12, 0],
      ],
      brass,
      10,
    );
  }
  clock(x: number, z: number, w: number, h: number, c: number, cap = jade, face = true, y = 0.24) {
    const m = this.m;
    m.box(x, y, z, w, h, w, c, 14);
    for (const t of [0.04, 0.63, 0.72, 0.96]) m.box(x, y + t * h, z, w * 1.14, 0.065, w * 1.14, chalk, 14);
    if (face) medallion(m, y + h * 0.835, z + w * 0.5, 0.23 * w, true, x);
    for (const s of signs)
      for (const j of signs) {
        m.box(x + s * w * 0.45, y, z + j * w * 0.45, 0.13 * w, h, 0.13 * w, ivory);
        m.box(x + s * w * 0.21, y + 0.22 * h, z + j * w * 0.5, 0.22 * w, 0.33 * h, 0.06, ink, 3);
      }
    hip(m, x, z, 1.24 * w, 1.24 * w, h + y, w * 0.55, cap);
    m.lathe(
      x,
      z,
      [
        [h + y + 0.51 * w, 0.17 * w],
        [h + y + 0.83 * w, 0.075 * w],
        [h + y + w, 0],
      ],
      brass,
      19,
    );
  }
  hall(x: number, z: number, w: number, d: number, h: number, roof = slate, c = wood, y = 0.24) {
    const m = this.m,
      f = z + d * 0.5;
    m.box(x, y, z, w + 0.54, 0.17, d + 0.52, stone, 14);
    m.hall(x, y + 0.17, z, w, d, h, roof, c);
    for (let i = 0; i <= 8; i++) {
      const u = x + w * (i / 8 - 0.5);
      m.box(u, y + 0.17 + h * 0.79, f + 0.027, 0.127, 0.096, 0.247, jade, 20);
      m.box(u, y + 0.17 + h * 0.87, f + 0.08, 0.235, 0.068, 0.236, ivory, 20);
      if (i === 1 || i === 7) m.lamp(u, y + 0.17 + h * 0.56, f + 0.21, 0.097);
    }
    m.crest(x, y + 0.17 + h * 1.63, z, (w + h * 0.94) * 0.49, h * 0.33, roof);
    m.box(x, y + 0.17 + h * 0.63, f + 0.081, Math.min(w * 0.42, 1.24), 0.21, 0.056, ink, 20);
    for (let i = -1; i <= 1; i++)
      m.box(x + i * 0.156, y + 0.17 + h * 0.63 + 0.042, f + 0.117, 0.079, 0.12, 0.025, brass, 10);
  }
  pagoda(x: number, z: number, h: number, r: number, n: number, roof = slate, c = ivory, y = 0.24, sides = 8) {
    const m = this.m,
      step = (0.9 * h) / n;
    for (let i = 0; i < n; i++) {
      const b = y + i * step,
        w = r * (1 - (0.47 * i) / n);
      m.lathe(
        x,
        z,
        [
          [b, w * 0.71],
          [b + 0.63 * step, w * 0.69],
        ],
        c,
        14,
        sides,
      );
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides;
        m.beam(
          [x + 0.647 * w * Math.cos(a), b + 0.14 * step, z + 0.647 * w * Math.sin(a)],
          [x + 0.647 * w * Math.cos(a), b + 0.54 * step, z + 0.647 * w * Math.sin(a)],
          w * 0.108,
          wood,
          3,
        );
      }
      m.lathe(
        x,
        z,
        [
          [b + step * 0.52, w, 0.15 * step],
          [b + step * 0.59, w * 1.04, 0.16 * step],
          [b + step * 0.73, w * 0.83, 0.065 * step],
          [b + step, w * (i === n - 1 ? 0.12 : 0.6)],
        ],
        roof,
        2,
        sides,
        4,
      );
      m.lathe(
        x,
        z,
        [
          [b + step * 0.48, w, 0.15 * step],
          [b + step * 0.54, w, 0.15 * step],
        ],
        brass,
        10,
        sides,
        4,
      );
    }
    m.lathe(
      x,
      z,
      [
        [y + 0.88 * h, r * 0.12],
        [y + 0.935 * h, r * 0.11],
        [y + h, 0],
      ],
      gold,
      10,
    );
  }
  pool(x: number, z: number, r: number, h: number) {
    const m = this.m;
    m.lathe(
      x,
      z,
      [
        [0.21, r],
        [0.41, r],
        [0.41, 0.92 * r],
        [0.29, r * 0.91],
      ],
      stone,
      14,
      36,
    );
    m.lathe(
      x,
      z,
      [
        [0.34, r * 0.92],
        [0.34, 0],
      ],
      azure,
      7,
      36,
    );
    for (let j = 0; j < 16 && h; j++) {
      const a = (tau * j) / 16;
      trace(
        m,
        line(10, (t) => [
          x + r * (0.21 + t * 0.59) * Math.cos(a),
          0.35 + 4 * t * (1 - t) * h * (j % 2 ? 0.48 : 0.82),
          z + r * (0.21 + t * 0.59) * Math.sin(a),
        ]),
        0.016,
        0xa4dbde,
        7,
        false,
      );
    }
    if (h)
      m.lathe(
        x,
        z,
        [
          [0.24, r * 0.26],
          [0.61, r * 0.13],
          [0.74, r * 0.26],
          [0.81, 0],
        ],
        chalk,
        14,
        16,
      );
  }

  // Floors follow the drafted section, including setbacks, facets and turning fins.
  glass(x: number, z: number, profile: [number, number][], sides = 16, ratio = 1, c = azure, twist = 0) {
    const m = this.m;
    const at = (y: number, r: number, j: number): V => {
      const a = (tau * (j + 0.5)) / sides + twist * y;
      return [x + r * Math.cos(a), y, z + r * ratio * Math.sin(a)];
    };
    const ring = (y: number, r: number) => Array.from({ length: sides }, (_, j) => at(y, r, j));
    const rows: V[][] = [];
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = profile[i - 1],
        [h, r] = profile[i],
        n = Math.max(1, Math.ceil((h - a) / 0.82));
      for (let k = 0; k < n; k++) {
        const t = k / n,
          y = a + t * (h - a),
          w = b + t * (r - b);
        rows.push(ring(y, w));
        if (h - a > 0.16) m.surface([ring(y, w + 0.023), ring(y + 0.042, w + 0.023)], steel, 19);
      }
      for (let j = 0; j < sides; j++) m.beam(at(a, b, j), at(h, r, j), 0.031, steel, 19);
      if (i === profile.length - 1) {
        rows.push(ring(h, r));
        m.surface([ring(h, r), ring(h, 0)], slate, 19);
        trace(m, ring(h, r + 0.009), 0.046, brass, 17);
      }
    }
    m.surface(rows, c, 16);
  }
  spire(x: number, z: number, h: number, r: number, y = 0.24, c = chalk) {
    const m = this.m;
    m.lathe(
      x,
      z,
      [
        [y, 1.38 * r],
        [y + 0.08 * h, 1.16 * r],
        [y + 0.1 * h, r],
        [y + h * 0.72, 0.72 * r],
        [y + h * 0.75, 1.21 * r],
        [y + 0.79 * h, 1.21 * r],
        [y + h * 0.8, 0.63 * r],
        [y + h * 0.93, 0.62 * r],
        [y + h, 0],
      ],
      c,
      14,
      16,
    );
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10;
      m.beam(
        [x + r * Math.cos(a), y + 0.12 * h, z + r * Math.sin(a)],
        [x + r * 0.72 * Math.cos(a), y + 0.71 * h, z + r * 0.72 * Math.sin(a)],
        0.022,
        stone,
        19,
      );
    }
    m.lathe(
      x,
      z,
      [
        [y + 0.93 * h, 0.74 * r],
        [y + 0.955 * h, 0.72 * r],
        [y + h, 0],
      ],
      brass,
      10,
      16,
    );
    m.lamp(x, y + 0.99 * h, z, 0.043);
  }
  // Parallel vaults also form the translucent sails on the waterfront.
  vault(x: number, z: number, y: number, w: number, d: number, h: number, c: number, rake = 0) {
    const pt = (u: number, t: number): V => [
      x - w * 0.5 * Math.cos(u * Math.PI),
      y + h * Math.sin(u * Math.PI) * (1 + rake * (t - 0.5)),
      z + d * (t - 0.5),
    ];
    const section = (t: number) => line(20, (u) => pt(u, t));
    this.m.surface(
      Array.from({ length: 8 }, (_, i) => section(i / 7)),
      c,
      19,
      false,
    );
    for (let i = 0; i <= 7; i++) trace(this.m, section(i / 7), 0.029, chalk, 19, false);
    for (const t of [0, 1]) {
      this.m.surface([section(t), section(t).map(([u, , v]): V => [u, y, v])], azure, 6, false);
      for (let i = 1; i < 14; i++) {
        const a = pt(i / 14, t);
        this.m.beam(a, [a[0], y, a[2]], 0.027, steel, 19);
      }
    }
  }
  bridge(x: number, z: number, span: number, d: number, h: number) {
    const m = this.m;
    const curve = (a: number, b: number, r: number) =>
      line(20, (t) => [x + (t - 0.5) * span, 0.26 + b + 4 * t * (1 - t) * a, z + r]);
    m.surface([curve(h, 0, -d / 2), curve(h, 0, d / 2)], stone, 8, false);
    for (const s of signs) {
      const r = (s * d) / 2;
      m.surface([curve(h, 0, r), curve(h, -0.2, r)], ivory, 14, false);
      trace(m, curve(h, 0.2, r), 0.029, stone, 14, false);
      curve(h, 0, r).forEach((p, i) => {
        if (i % 2 === 0) m.beam(p, [p[0], p[1] + 0.26, p[2]], 0.033, chalk);
      });
    }
  }
}
