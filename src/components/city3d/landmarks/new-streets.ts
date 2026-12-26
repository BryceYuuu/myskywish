import { draw, line, tile, jade, azure, chalk, brick, ink } from './atelier';
import { ivory, wood, gold, slate, signs, tau, type V } from './district-kit';
import { stone, brass, steel, trace, steps, type Study } from './places';
import { column } from './civic-squares';
import { pediment } from './city-arches';
import { starSlab, khmer, fishingBoat, stall, shore, garden, poles, steamEngine } from './street-objects';

const ochre = 0xd0a46d,
  salmon = 0xc18168;
export const newStreets: Record<string, Study> = {
  // 光大天台
  'my-penang': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -0.6, 8, 4, 1.7, chalk, 0);
    a.glass(
      0,
      0,
      [
        [1.94, 2.3],
        [2.6, 1.67],
        [22.9, 1.67],
        [23.1, 1.91],
        [24, 1.91],
        [24.4, 1.57],
        [24.9, 1.57],
      ],
      24,
      1,
      0x74919a,
    );
    m.lathe(
      0,
      0,
      [
        [24.9, 1.4],
        [25.14, 1.22],
        [25.15, 0],
      ],
      chalk,
      19,
      24,
    );
    a.shops(-1, 3.46, 11, 9, 1.27, [ochre, chalk, jade], 'arcade');
    a.walk(6, 0, 9, 6, true, 'palm');
  }),
  // 柔佛海峡礼拜堂
  'my-johor-bahru': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -0.5, 7.2, 3, 1.7, chalk, azure);
    a.arcade(0, 1.43, 6.6, 1.27, 9, chalk);
    for (const x of [-3.55, 3.55])
      for (const z of [-2, 1.2]) {
        a.clock(x, z, 0.92, 2.89, chalk, slate, false);
        a.dome(x, z, 3.35, 0.56, 0.96, slate, true);
      }
    a.portico(0, 1.91, 2.4, 1.32, 4);
    a.walk(0, 3.9, 13, 8, false, 'palm');
    for (const x of [-5.4, 5.3]) {
      a.palm(x, -0.81, 1.74);
      garden(m, x, -2.51, 2.05, 1.01, 1);
    }
    a.pool(2.64, 2.57, 0.67, 0.56);
  }),
  // 红屋钟影
  'my-malacca': draw(8, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-3.63, -1.83, 5, 2, 1.69, brick, tile);
    a.palace(1.7, -1.45, 3.4, 2.57, 1.61, brick, tile);
    pediment(m, 1.7, 0.01, 1.9, 3.57, 0.92, 0.36, brick);
    a.clock(1.7, -0.18, 0.56, 0.76, brick, tile, false, 2.45);
    a.clock(-1.64, 1.12, 0.71, 2.41, brick, tile);
    a.pool(0.42, 2, 1.07, 0.64);
    a.walk(-6, 1, 6, 4, true, 'palm');
  }),
  // 杉湖日月
  'cn-guilin': draw(7, 6, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.245, 0, 13, 0.042, 8, azure, 7);
    for (const [x, z, h, c] of [
      [-1.76, -1.38, 3.2, steel],
      [1.4, 0.15, 4.18, brass],
    ]) {
      m.lathe(
        x,
        z,
        [
          [0.16, 1.33],
          [0.44, 1.25],
          [0.445, 0],
        ],
        stone,
        14,
        16,
      );
      a.pagoda(x, z, h, 0.95, h > 4 ? 9 : 7, c, h > 4 ? brick : chalk, 0.44);
    }
    a.bridge(-0.29, -0.55, 3.68, 0.41, 0.41);
    a.walk(0, 4.33, 11, 7, false, 'willow');
    for (const s of signs) {
      shore(m, 6.06 * s, 0, 7.9, 1.06, 2.34);
      m.willow(s * 5.8, 0.5, -0.86, 1.12);
      m.willow(s * 5.68, 0.44, -2.76, 0.79);
    }
    fishingBoat(m, -2.42, 1.84, wood);
  }),
  // 天鹅湖畔
  'cn-hefei': draw(10, 9, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0,
      0,
      [
        [0.24, 4.3],
        [2, 3.93],
        [6, 3.48],
        [27, 3.1],
        [30, 2.97],
        [32, 2.6],
        [34, 2.4],
      ],
      8,
      0.88,
    );
    for (const s of signs) m.beam([s * 1.64, 0.24, 3.51], [s * 0.86, 34, 1.95], 0.115, steel, 19);
    a.glass(
      -6,
      -3,
      [
        [0.24, 2.1],
        [13, 2.1],
        [14, 1.93],
      ],
      4,
    );
    a.pool(-3, 5, 1.39, 1.2);
    a.walk(6, 0, 14, 9, true);
  }),
  // 大召山门
  'cn-hohhot': draw(8, 6, 0xac866a, (a) => {
    a.hall(0.1, -1.39, 5.7, 2.85, 1.39, gold, brick);
    a.hall(-0.3, 1.65, 2.59, 1.24, 0.76, jade);
    for (const s of signs) {
      a.palace(s * 4.7, -0.7, 1.67, 4.46, 1.06, brick, slate);
      a.pagoda(2.96 * s, 1.77, 1.58, 0.43, 3, gold, chalk);
    }
    a.walk(0, 4.35, 12, 7, false, 'bare');
  }),
  // 湟水喷泉
  'cn-xining': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.pool(-0.82, 0.94, 2.61, 3.41);
    a.palace(-2, -3.88, 8, 1.8, 2.53, ochre, slate);
    a.arcade(-2, -2.58, 8, 1.28, 9, ivory);
    for (const j of [0, 1, 2]) a.spire(3.51 + j * 0.78, 1.43 - j * 0.72, 3.7 - j * 0.56, 0.16, 0.24, steel);
    a.walk(-6, 1, 7, 6, true);
    garden(m, 4.09, 3.06, 3.71, 1.38, 3);
    garden(m, -4.95, 4.63, 4.81, 1.52, 4);
    a.walk(6.87, 0, 8, 6, true);
  }),
  // 南薰门
  'cn-yinchuan': draw(9, 6, 0xac866a, (a) => {
    const { m } = a;
    a.arcade(0, 1, 5.52, 1.32, 3, brick, 0.24, 2.18);
    for (const s of signs) {
      m.box(4.92 * s, 0.24, -0.09, 4.33, 1.36, 2.18, brick, 5);
      m.box(4.92 * s, 1.53, -0.09, 4.34, 0.16, 2.4, chalk);
    }
    a.hall(0, -0.05, 5.55, 2, 1.36, gold, brick, 1.55);
    m.roof(0, 2.7, 0, 7.85, 3.99, 0.51, jade);
    a.walk(0, 3.94, 14, 8);
  }),
  // 尼罗莲花
  'eg-cairo': draw(7, 6, 0xb7ab97, (a) => {
    const { m } = a;
    m.lathe(
      0,
      0,
      [
        [0.23, 1.7],
        [1, 1.01],
        [4, 0.68],
        [13, 0.61],
        [15, 1],
        [16.2, 1.15],
        [16.5, 1.25],
        [17, 1.02],
        [17, 0],
      ],
      ochre,
      14,
      24,
    );
    for (const s of signs)
      for (let j = 0; j < 14; j++)
        trace(
          m,
          line(24, (t) => {
            const b = t * 5 * s + (j * tau) / 14,
              r = 0.674 + 0.59 * Math.pow(2 * t - 1, 4);
            return [r * Math.cos(b), 0.76 + t * 15.7, r * Math.sin(b)];
          }),
          0.036,
          ivory,
          19,
          false,
        );
    a.glass(
      0,
      0,
      [
        [16.2, 1.22],
        [16.8, 1.2],
        [17.2, 0.77],
      ],
      24,
    );
    a.spire(0, 0, 1.57, 0.19, 17.2);
    a.pool(-3, 2, 1.16, 0.66);
    a.walk(0, 4, 11, 8, false, 'palm');
  }),
  // 黑星之门
  'gh-accra': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    for (const s of signs) a.palace(1.59 * s, 0, 1.23, 1.4, 1.91, chalk, 0);
    m.box(0, 2.17, 0, 4.97, 0.39, 1.61, ivory, 14);
    for (const y of [1.7, 2.1, 2.53]) m.box(0, y, 0, 5.04, 0.087, 1.7, stone);
    // The white stepped arch frames the approach beneath the black star.
    for (const s of signs) {
      for (const d of signs) {
        m.box(1.59*s, 0.25, 0.73*d, 1.38, 0.18, 0.083, stone, 5);
        m.box(1.59*s, 1.96, 0.759*d, 1.42, 0.11, 0.08, ivory, 14);
        for (let j = -2; j <= 2; j++) {
          m.box(1.59*s+j*0.223, 0.43, d*0.774, 0.081, 1.52, 0.063, chalk, 14);
        }
        m.lamp(s*1.57, 0.47, d*0.88, 0.051);
      }
    }
    m.box(0, 2.57, 0, 1.31, 0.065, 0.67, stone, 5);
    starSlab(m, 0, 3.08, 0, 0.64, ink);
    a.arcade(-5, -2.47, 5, 1, 7, chalk);
    a.walk(6, 0, 9, 5, true, 'palm');
    for (const s of signs) {
      poles(m, s * 4.63, 0.57, 3, 1.54, s > 0 ? jade : brick);
      garden(m, 5.48 * s, 2.37, 3.14, 1.32, 3);
    }
  }),
  // 肯雅塔圆厅
  'ke-nairobi': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0,
      0,
      [
        [0.24, 1.97],
        [8.84, 1.97],
        [9.1, 2.36],
        [9.66, 2.36],
        [9.78, 2.09],
        [10.19, 2.09],
      ],
      28,
      1,
      0x985741,
    );
    for (let j = 1; j <= 25; j++)
      m.lathe(
        0,
        0,
        [
          [j * 0.34, 2.03],
          [j * 0.34 + 0.081, 2.03],
        ],
        tile,
        5,
        28,
      );
    m.lathe(
      -4.44,
      1.28,
      [
        [0.24, 1.65],
        [1.3, 2.18],
        [2.31, 0.68],
        [2.31, 0],
      ],
      tile,
      5,
      24,
    );
    a.palace(3.7, -2.3, 2.79, 4.3, 1.42, ochre, 0);
    a.walk(0, 4.77, 14, 9, false, 'palm');
  }),
  // 奥克兰天际
  'nz-auckland': draw(9, 8, 0xb7ab97, (a) => {
    const { m } = a;
    a.spire(0, 0, 24, 0.93, 0.24, stone);
    a.glass(
      0,
      0,
      [
        [16, 1],
        [17.5, 2.54],
        [18.9, 2.4],
        [19.8, 1.58],
        [21.8, 1.26],
        [22, 1.51],
        [22.3, 0.92],
      ],
      32,
    );
    m.lathe(
      0,
      0,
      [
        [22, 0.59],
        [26, 0.5],
        [27, 0.32],
        [31, 0.13],
        [32.8, 0.05],
      ],
      steel,
      19,
      16,
    );
    for (const x of [-4.37, 4.56]) {
      a.palace(x, -2.3, 4.21, 4, 3.7, ivory, 0);
      a.glass(
        x,
        -2.3,
        [
          [4, 2.26],
          [7, 2.26],
        ],
        8,
      );
    }
    a.walk(0, 4.74, 13, 8);
  }),
  // 武器广场双钟
  'pe-lima': draw(10, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1.2, 6.42, 3.5, 2.92, ochre, slate);
    for (const s of signs) {
      a.clock(s * 2.88, 0.64, 1.04, 4.56, ochre, slate);
      a.dome(s * 2.88, 0.64, 5.06, 0.64, 0.92, slate);
      a.shops(s * 6.1, -1.8, 4, 3, 2.2, [ochre, chalk], 'arcade');
    }
    a.portico(0, 1.21, 3.48, 2.11, 6);
    a.pool(-2.5, 4.44, 1.39, 1.1);
    a.walk(6, 3, 5, 4, true, 'palm');
    poles(m, 0, 2.66, 1, 1.93, brick);
    garden(m, 2.22, 4.96, 3.72, 1.13, 4);
    a.palm(-5.47, 3.04, 1.97);
  }),
  // 百道镜帆
  'jp-fukuoka': draw(8, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0,
      0,
      [
        [0.24, 2.02],
        [11.22, 2.02],
        [12.1, 2.28],
        [12.54, 2.12],
        [15.83, 2.12],
        [16.17, 1.68],
      ],
      3,
      0.98,
    );
    for (let j = 0; j < 3; j++) {
      const r = (tau * (j + 0.5)) / 3;
      m.beam(
        [2.06 * Math.cos(r), 0.24, 2.06 * Math.sin(r)],
        [2.06 * Math.cos(r), 15.87, 2.06 * Math.sin(r)],
        0.073,
        chalk,
        19,
      );
    }
    a.spire(0, 0, 7.22, 0.3, 16.16, steel);
    a.palace(-4.45, -0.76, 3.4, 4.2, 2.34, chalk, 0);
    a.walk(0, 4, 14, 8);
  }),
  // 老城五脚基
  'th-phuket': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(-1.49, -0.83, 8.91, 7, 1.96, [jade, ivory, salmon, chalk, ochre], 'arcade');
    a.clock(3.98, -0.72, 1.7, 1.96, ivory, tile);
    a.palace(5.6, -1, 1.35, 1.62, 1.59, ochre, tile);
    a.walk(-0.71, 2.86, 11, 6, false, 'palm');
    stall(m, -3.61, 1.37, tile);
    stall(m, 3.56, 1.34, jade);
    poles(m, -0.83, 0.81, 3, 1.36, azure);
  }),
  // 韩市场
  'vn-da-nang': draw(8, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1, 6.6, 3.53, 1.56, ochre, 0);
    a.vault(0, -1, 1.88, 6.79, 3.6, 0.78, jade);
    a.arcade(0, 1.26, 7, 1.21, 8, ivory);
    a.shops(-5.41, 0.62, 2.89, 3, 2.41, [jade, chalk, tile], 'sign');
    a.walk(5.03, 0, 7, 5, true, 'palm');
    for (let i = 0; i < 5; i++) stall(m, -2.72 + 1.35 * i, 2.16, i % 2 ? jade : tile);
    a.walk(-0.27, 3.81, 11, 6, false, 'bare');
  }),
  // 巴厘石莲
  'id-bali': draw(8, 7, 0xb7ab97, (a) => {
    const { m } = a;
    for (let j = 0; j < 4; j++) m.box(0, 0.24 + j * 0.23, 0, 7 - j * 0.93, 0.23, 4.88 - 0.55 * j, slate, 14);
    for (const s of signs) for (const k of signs) a.pagoda(s * 2.91, k * 1.84, 1.63, 0.59, 4, slate, stone, 0.47, 4);
    // Bajra Sandhi's central ritual bell rises out of a carved volcanic-stone drum.
    const lava = 0x605957;
    m.lathe(
      0,
      0,
      [
        [1.16, 1.52],
        [1.37, 1.63],
        [1.61, 1.29],
        [2.29, 1.26],
        [2.42, 1.41],
        [2.54, 1.16],
        [3.41, 0.71],
        [3.54, 0.77],
        [3.94, 0.44],
        [4.18, 0.34],
        [4.7, 0],
      ],
      lava,
      14,
      16,
    );
    for (let j = 0; j < 16; j++) {
      const angle = (tau * j) / 16;
      const pt = (r: number, h: number): V => [r * Math.cos(angle), h, r * Math.sin(angle)];
      m.beam(pt(1.43, 1.28), pt(1.31, 2.39), 0.093, stone, 14, 0.054);
      trace(m, [pt(1.4, 2.37), pt(0.78, 3.42), pt(0.43, 3.94)], 0.046, stone, 14, false);
      const [x, , z] = pt(1.62, 1.2);
      m.lathe(
        x,
        z,
        [
          [1.19, 0.17],
          [1.54, 0.16],
          [1.62, 0.19],
          [1.94, 0],
        ],
        lava,
        14,
        6,
      );
    }
    for (const s of signs) {
      for (let i = 0; i < 6; i++) m.box(1.29 * s, 0.31 + i * 0.215, 2.04, 1.02 - i * 0.136, 0.22, 0.59, lava, 14);
      m.box(1.28 * s, 0.35, 2.47, 0.48, 0.23, 0.43, stone, 14);
    }
    steps(m, 0, 3.52, 1.48, 1.17, 13, 0.154);
    a.walk(0, 5, 13, 7, false, 'bare');
    for (const s of signs) {
      garden(m, s * 4.51, 2.48, 2.86, 2.31, 3);
      a.palm(s * 5.74, -1.88, 1.97);
      poles(m, s * 1.94, 2.56, 1, 1.34, ivory);
    }
  }),
  // 海湾光井
  'qa-doha': draw(10, 8, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.22, 0.61, 18, 0.055, 13, azure, 7);
    for (let j = 0; j < 4; j++) {
      const r = 8.84 - j * 1.68;
      m.box(0, 0.27 + j * 1.17, 0, r, 1.17, r * 0.77, ivory, 14);
      m.box(0, 1.36 + j * 1.17, 0, r + 0.09, 0.096, r * 0.77 + 0.09, chalk);
    }
    m.box(0, 4.91, 0, 2.68, 1.68, 2.68, ivory, 14);
    for (const s of signs) m.box(0.61 * s, 5.72, 1.374, 0.89, 0.29, 0.12, ink, 6);
    a.arcade(0, 3.98, 4, 1.6, 5, ivory);
    a.walk(0, 5.73, 15, 9, false, 'palm');
    for (const s of signs) {
      m.box(s * 5.67, 0.27, 2.91, 1.18, 0.11, 5.03, stone, 8);
      for (let j = 0; j < 6; j++) m.lamp(s * 6.19, 0.51, 1.17 + j * 0.73, 0.087);
    }
    fishingBoat(m, -7.66, 2.48, chalk);
  }),
  // 国会山西阶
  'us-washington': draw(13, 9, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1, 18, 5, 2.6, chalk, slate);
    a.portico(0, 2.34, 5.68, 2.21, 10, chalk);
    for (const s of signs) {
      a.palace(s * 7.4, -0.8, 5.44, 5.49, 3.17, chalk, slate);
      a.portico(s * 7.4, 2.52, 4.93, 2.11, 8, chalk);
    }
    a.dome(0, -0.19, 2.91, 2.13, 5.18, chalk);
    m.lathe(
      0,
      -0.19,
      [
        [8.54, 0.12],
        [8.92, 0.16],
        [9.15, 0.077],
        [9.26, 0.12],
        [9.35, 0],
      ],
      jade,
      15,
    );
    for (const x of [-5.72, 5.72]) {
      garden(m, x, 4.8, 3.72, 1.49, 4);
      poles(m, x, 3.48, 1, 2.16, brick);
    }
    a.walk(0, 6.58, 20, 11);
  }),
  // 布里克尔河岸
  'us-miami': draw(12, 8, 0xb7ab97, (a) => {
    const { m } = a;
    for (const [x, z, h, r] of [
      [-6, -2, 16, 2.57],
      [0.36, -0.9, 24, 3.08],
      [6.91, -3.5, 19, 2.91],
      [-3.66, 3, 9, 1.71],
    ]) {
      a.glass(
        x,
        z,
        [
          [0.24, r],
          [h * 0.72, r],
          [h, r * 0.83],
        ],
        8,
        0.71,
        0x498094,
      );
      for (let j = 1; j < h * 0.71; j += 0.46)
        m.surface(
          [0, 0.066].map((d) =>
            Array.from({ length: 8 }, (_, i): V => [
              x + (r + 0.09) * Math.cos((tau * (i + 0.5)) / 8),
              j + d,
              z + 0.71 * (r + 0.09) * Math.sin((tau * (i + 0.5)) / 8),
            ]),
          ),
          chalk,
          19,
        );
    }
    a.walk(0, 6.32, 19, 12, false, 'palm');
  }),
  // 云霄三足
  'us-las-vegas': draw(9, 8, 0xb7ab97, (a) => {
    const { m } = a;
    for (let j = 0; j < 3; j++) {
      const t = (tau * j) / 3;
      m.beam([Math.sin(t) * 3.77, 0.24, Math.cos(t) * 3.77], [0, 22, 0], 0.61, chalk, 14, 0.34);
    }
    a.spire(0, 0, 23, 1.07);
    a.glass(
      0,
      0,
      [
        [21, 1.22],
        [22.33, 3.43],
        [24.4, 3.26],
        [25.38, 1.47],
      ],
      24,
      1,
      slate,
    );
    a.spire(0, 0, 9.65, 0.61, 25.36, steel);
    a.shops(0, -5, 12, 7, 2.41, [ochre, tile, jade], 'sign');
    a.walk(-6, 0, 9, 7, true, 'palm');
  }),
  // 福克斯剧院
  'us-atlanta': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-0.27, -1.52, 7.6, 4.45, 2.24, brick, 0);
    a.arcade(0, 1.09, 6, 1.47, 5, ochre);
    a.dome(-0.44, -0.81, 2.56, 1.53, 1.74, jade, true);
    a.spire(3.09, 0.67, 4.73, 0.47, 0.24, ochre);
    m.box(-2.51, 1.61, 1.8, 1.7, 0.33, 2.16, brick, 20);
    m.box(-2.51, 1.77, 2.69, 0.29, 2.11, 0.21, brick, 17);
    a.shops(-5.92, -1, 3.11, 2, 2.41, [ochre, tile]);
    a.walk(0.49, 4, 12, 6, false, 'bare');
    garden(m, -4.65, 2.91, 2.74, 0.83, 3);
    poles(m, 1.23, 1.74, 2, 1.37, brick);
  }),
  // 煤气灯街
  'us-san-diego': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(-1.2, -1.14, 10, 6, 2.84, [brick, ochre, ivory, slate], 'cornice');
    a.clock(4.81, -1.04, 1.62, 2.53, brick, jade);
    a.arcade(4.84, 0.39, 3, 1.19, 3, ochre);
    for (const s of signs) m.box(2.22 * s, 0.24, 2.26, 0.11, 2.34, 0.11, ink, 19);
    m.beam([-2.22, 2.58, 2.26], [2.22, 2.58, 2.26], 0.069, brass);
    a.walk(0, 4, 12, 7, false, 'palm');
    for (const s of signs) {
      stall(m, 3.21 * s, 1.64, s > 0 ? ochre : jade);
      poles(m, 4.55 * s, 2.11, 1, 1.64, brick);
    }
  }),
  // 凤凰岛风帆
  'cn-sanya': draw(15, 8, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.226, 3, 29, 0.03, 9, azure, 7);
    for (let j = -2; j <= 2; j++) {
      const x = j * 5.26,
        z = -1.85 + 0.53 * j * j,
        h = 10.48 - 0.79 * Math.abs(j);
      a.glass(
        x,
        z,
        [
          [0.24, 1.04],
          [h * 0.35, 1.94],
          [h * 0.71, 2.2],
          [h * 0.92, 1.72],
          [h, 0.38],
        ],
        16,
        0.59,
        0x5597a1,
        0.049,
      );
    }
    a.walk(0, 3.86, 26, 14, false, 'palm');
  }),
  // 东关街
  'cn-yangzhou': draw(8, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.arcade(0, 0.88, 2.38, 1.36, 1, stone, 0.24, 2.2);
    for (const s of signs) {
      m.box(s * 2.34, 0.24, -0.16, 2.34, 1.41, 2.16, stone, 5);
      a.shops(s * 5.25, -0.5, 3.38, 3, 1.41, [chalk, stone]);
    }
    a.hall(0, -0.19, 3.82, 1.86, 1.03, slate, wood, 1.62);
    a.walk(0.62, 3.46, 11, 7, false, 'willow');
    m.box(0, 0.26, 2.04, 4.84, 0.04, 0.58, stone, 8);
    stall(m, -4.16, 1.55, brick);
    stall(m, 4.45, 1.41, wood);
  }),
  // 仓桥水巷
  'cn-shaoxing': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    m.box(0, 0.246, 0, 3.8, 0.045, 11, azure, 7);
    for (const s of signs)
      for (let j = -1; j <= 1; j++) a.hall(4.13 * s, j * 3.3, 2.36, 1.56, 1.06 + j * 0.14, slate, chalk);
    a.bridge(0, 0.31, 5.6, 1.19, 1.06);
    a.walk(-2.25, -3, 4, 4, true, 'willow');
    a.walk(2.25, 3, 4, 3, true, 'bare');
    for (const s of signs) {
      for (let j = -6; j <= 6; j++) {
        m.box(s * 1.87, 0.28, j * 0.78, 0.15, 0.22, 0.77, stone, 14);
        if (j % 3 === 0) m.lamp(s * 1.91, 0.69, j * 0.78, 0.077);
      }
    }
  }),
  // 应天阙
  'cn-luoyang': draw(14, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.arcade(0, 1.41, 7.8, 1.72, 3, brick, 0.24, 3.57);
    a.hall(0, -0.25, 7.4, 3, 1.73, slate, brick, 2);
    for (const s of signs) {
      m.box(s * 7.32, 0.24, 0, 6.92, 1.76, 2, brick, 5);
      a.hall(s * 6.21, 0, 3.86, 1.72, 0.93, slate, brick, 2);
      a.hall(s * 9.65, 1.1, 2.47, 2.47, 1.37, slate, brick, 2);
      m.box(s * 9.65, 0.24, 1.12, 3.1, 1.77, 3.17, brick, 5);
    }
    a.walk(0, 5.25, 21, 11, false, 'bare');
    for (const s of signs) {
      poles(m, 6.23 * s, 3.23, 4, 2.49, brick);
      garden(m, 2.49 * s, 3.91, 2.18, 0.82, 2);
    }
  }),
  // 苍山三塔
  'cn-dali': draw(9, 7, 0xb7ab97, (a) => {
    a.pagoda(0, -1.4, 6.96, 1.34, 16, ochre, ivory, 0.24, 4);
    for (const s of signs) {
      a.pagoda(s * 3.68, 1.24, 4.23, 1.05, 10, slate, ivory);
      a.hall(s * 5.46, -3.36, 2.83, 1.78, 0.84);
    }
    a.walk(0, 4.46, 14, 9, false, 'blossom');
  }),
  // 烟台世贸
  'cn-yantai': draw(10, 8, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      -0.3,
      0,
      [
        [0.24, 3.4],
        [2.91, 3.31],
        [3.1, 2.72],
        [27, 2.72],
        [29.56, 2.18],
        [31.36, 1.24],
        [32.36, 0.41],
      ],
      8,
      1.04,
      0x58788c,
    );
    for (const s of signs) {
      m.beam([s * 2.5 - 0.3, 2, 1.17], [s * 2.5 - 0.3, 27, 1.17], 0.146, steel, 19);
      a.glass(
        6.38 * s,
        -3,
        [
          [0.24, 2.54],
          [13, 2.54],
          [14, 1.79],
        ],
        4,
        1.1,
      );
    }
    a.walk(0, 5.21, 16, 9);
    a.palace(0, -4.91, 9.62, 2.35, 1.96, chalk, 0);
    garden(m, 3.58, 3.23, 4.29, 1.13, 5);
    a.arcade(-2.26, 2.94, 5.67, 1.76, 6, chalk);
  }),
  // 幸福之门
  'cn-weihai': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    for (const s of signs) {
      a.glass(
        3.14 * s,
        0,
        [
          [0.24, 1.16],
          [4.33, 1.16],
        ],
        4,
        1.16,
        0x496676,
      );
      m.box(3.14 * s, 0.24, 1, 0.45, 4.11, 0.18, steel, 19);
    }
    m.box(0, 3.57, 0, 7.87, 0.79, 1.85, azure, 16);
    m.box(0, 4.35, 0, 8.1, 0.19, 2.1, steel, 19);
    a.pool(0, 2.34, 1.14, 0.62);
    a.walk(-5.52, 0, 9, 5, true);
    for (const s of signs) {
      garden(m, s * 4.11, 3.36, 4.12, 1.16, 4);
      poles(m, s * 5.96, 0.42, 2, 2.28, azure);
    }
    a.walk(1, 5, 10, 7, false, 'bare');
  }),
  // 沙州夜市
  'cn-dunhuang': draw(8, 5, 0xac866a, (a) => {
    const { m } = a;
    a.hall(0, -1.94, 4.38, 1.57, 1.37, slate, brick);
    a.arcade(0, -0.65, 4.42, 1.38, 3, ochre);
    for (const s of signs) {
      a.shops(s * 4.31, 0.57, 3.81, 3, 1.62, [ochre, brick, ivory], 'sign');
      a.shops(s * 3.65, 3.02, 2.95, 3, 1.18, [tile, ochre], 'cornice');
    }
    a.walk(0, 1.65, 5.7, 4, true, 'bare');
    for (const s of signs)
      for (let j = 0; j < 3; j++) {
        m.lamp(s * (1.42 + j * 0.24), 1.82, 2.28, 0.12);
        m.box(s * (1.42 + j * 0.24), 1.91, 2.28, 0.011, 0.32, 0.011, wood);
      }
    m.box(0, 2.23, 2.28, 3.91, 0.04, 0.04, wood);
  }),
  // 艾提尕尔门庭
  'cn-kashgar': draw(10, 6, 0xac866a, (a) => {
    const { m } = a;
    a.arcade(0, 0.51, 2.48, 2.73, 1, ochre, 0.24, 1.4);
    m.box(0, 2.85, 0, 2.65, 0.24, 1.45, jade, 20);
    for (const s of signs) {
      a.spire(s * 1.98, -0.11, 3.53, 0.4, 0.24, ochre);
      a.arcade(s * 5.41, 0, 5.81, 1.26, 6, ochre);
      a.dome(s * 1.98, -0.11, 3.24, 0.37, 0.57, jade, true);
    }
    a.walk(0, 3.92, 16, 9);
  }),
  // 鹰角亭
  'cn-qinhuangdao': draw(7, 6, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.217, 2.24, 13.9, 0.036, 7.1, azure, 7);
    for (let i = 0; i < 5; i++)
      m.lathe(
        -0.76,
        -0.34,
        [
          [0.24 + i * 0.28, 3.32 - i * 0.36],
          [0.53 + i * 0.28, 3.11 - i * 0.33],
          [0.54 + i * 0.28, 0],
        ],
        stone,
        14,
        7,
      );
    a.hall(-0.76, -0.34, 1.52, 1.36, 1.02, slate, brick, 1.65);
    a.bridge(2.81, 0.23, 4.04, 0.56, 0.49);
    a.walk(5, 0, 8, 5, true);
    shore(m, -4.38, 0.95, 6.76, 1.51, 3.49);
    m.tree(-2.01, 1.36, 0.73, 0.68);
    m.tree(-2.28, 1.34, -0.36, 0.56);
    fishingBoat(m, 3.53, 3.42, slate);
  }),
  // 龙亭丹陛
  'cn-kaifeng': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    for (let j = 0; j < 7; j++) m.box(0, 0.24 + j * 0.22, -1, 7.3 - j * 0.29, 0.22, 5.74 - j * 0.34, brick, 5);
    a.hall(0, -1, 4.21, 2.79, 1.45, gold, brick, 1.78);
    steps(m, 0, 4.38, 2.32, 1.78, 18, 0.197);
    for (const s of signs) {
      a.hall(s * 5.5, -1, 2.73, 1.6, 0.88, gold);
      a.walk(s * 4.25, 2.47, 5.17, 5, true);
    }
  }),
  // 御窑拱壳
  'cn-jingdezhen': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    for (const [x, z, h, d] of [
      [-4, -0.97, 1.28, 5.7],
      [-1.41, 0.69, 2, 6.41],
      [1.1, -0.83, 1.71, 5.1],
      [3.73, 0.14, 1.13, 6.48],
    ]) {
      // The exposed fired-brick ring follows the rake of each kiln vault.
      a.vault(x, z, 0.26, 2.36, d, h, tile, 0.46);
      for (const side of signs) {
        const arch = (u: number, depth: number, inset: number): V => [
          x - (1.18 - inset) * Math.cos(Math.PI * u),
          0.26 + (h * (1 + side * 0.23) - inset) * Math.sin(Math.PI * u),
          z + side * (d / 2 + depth),
        ];
        for (let i = 0; i < 28; i++) {
          m.surface([i / 28, (i + 0.965) / 28].map(u => [
            arch(u, -0.018, 0), arch(u, 0.067, 0), arch(u, 0.067, 0.136), arch(u, -0.012, 0.136),
          ]), [tile, 0xaf6344, 0x804e41, 0xb97854][i % 4], 5, false);
        }
        for (const v of [0.31, 0.62]) {
          const height = (h * (1 + side * 0.23) - 0.14) * v;
          const radius = 1.04 * Math.sqrt(1 - v * v);
          m.box(x, 0.26 + height, z + side * (d / 2 + 0.034), radius * 2, 0.036, 0.06, ink);
        }
        // Vertical glazing bars terminate at the inner face of the sloping vault.
        for (let j = -3; j <= 3; j++) {
          const u = Math.acos(j * -0.25) / Math.PI;
          const head = arch(u, 0.049, 0.136);
          m.beam([head[0], 0.26, head[2]], head, j === 0 ? 0.03 : 0.017, slate);
        }
      }
    }
    a.walk(-6, 0, 9, 6, true, 'willow');
    a.walk(2, 4.49, 9, 5, false, 'bare');
    poles(m, 4.93, 3.41, 2, 1.29, tile);
    for (const x of [-3.37, -3.01, -2.65])
      m.lathe(
        x,
        2.68,
        [
          [0.24, 0.12],
          [0.46, 0.17],
          [0.6, 0.08],
          [0.64, 0.09],
        ],
        chalk,
        19,
        12,
      );
  }),
  // 珠海路骑楼
  'cn-beihai': draw(8, 5, 0xb7ab97, (a) => {
    a.shops(-2.52, -1.32, 7.04, 6, 2.26, [stone, ivory, ochre], 'arcade');
    a.shops(3.77, -0.82, 4.79, 4, 1.92, [salmon, jade, chalk], 'arcade');
    a.arcade(3.77, 0.46, 4.79, 1, 4, chalk, 1.04, 0.2);
    a.walk(0.34, 2.74, 12, 7, false, 'palm');
  }),
  // 木塔九级
  'cn-zhangye': draw(7, 6, 0xb7ab97, (a) => {
    a.pagoda(-0.53, 0, 3.95, 0.97, 9, slate, wood);
    a.hall(-0.48, -3.45, 4.02, 1.16, 1.15, jade, brick);
    for (const s of signs) a.hall(s * 3.56, -0.48, 1.58, 2.16, 0.83);
    a.walk(0, 3.54, 11, 7, false, 'bare');
  }),
  // 普宁重阁
  'cn-chengde': draw(8, 7, 0xb7ab97, (a) => {
    a.hall(0, 0, 4.6, 3.32, 1.15, gold, brick);
    a.hall(0, 0, 3.09, 2.45, 1.39, jade, wood, 1.81);
    a.hall(0, 0, 2.15, 1.65, 0.98, gold, brick, 3.18);
    for (const x of [-4.68, 4.68]) {
      a.palace(x, -1.4, 2.02, 3.11, 1.52, chalk, 0);
      a.pagoda(x, -1.4, 1.51, 0.76, 3, brick, chalk, 1.84, 4);
    }
    a.walk(0, 4.96, 13, 9);
  }),
  // 华严大殿
  'cn-datong': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.hall(0, -1.18, 6.69, 3.16, 1.67, slate, brick);
    for (const s of signs) {
      a.hall(5.44 * s, -0.26, 1.83, 3.42, 0.96);
      a.spire(s * 2.61, 2.48, 1.53, 0.16);
    }
    steps(m, 0, 1.96, 3.42, 0.51, 6, 0.136);
    a.walk(0, 3.97, 11, 7, false, 'bare');
    for (const s of signs) {
      garden(m, s * 3.62, 2.31, 2.31, 0.94, 2);
      a.pagoda(s * 2.27, 1.93, 1.24, 0.31, 3, stone, ivory);
    }
  }),
  // 湖心双亭
  'tw-taichung': draw(7, 5, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.244, 0, 13, 0.032, 8, azure, 7);
    a.bridge(0, 0, 5, 0.79, 0.43);
    for (const x of [-1.41, 1.41]) {
      m.lathe(
        x,
        0,
        [
          [0.21, 1.2],
          [0.58, 1.21],
          [0.59, 0],
        ],
        stone,
        14,
        8,
      );
      for (let i = 0; i < 8; i++)
        m.box(x + 0.76 * Math.sin((i * tau) / 8), 0.59, 0.76 * Math.cos((i * tau) / 8), 0.09, 0.79, 0.09, chalk);
      m.lathe(
        x,
        0,
        [
          [1.32, 1.2],
          [1.41, 1.19],
          [1.56, 0.94],
          [1.98, 0.3],
          [2.29, 0],
        ],
        tile,
        2,
        8,
      );
      for (let j = 0; j < 8; j++) {
        const t = (tau * j) / 8;
        const cap = (r: number, y: number): V => [x + r * Math.cos(t), y, r * Math.sin(t)];
        // Raised stone plinths and painted capitals wrap the white pavilion posts.
        const [px, , pz] = cap(0.76, 0);
        m.lathe(px, pz, [[0.59, 0.096], [0.65, 0.096], [0.68, 0.076], [0.71, 0.049]], stone, 5, 8);
        m.lathe(px, pz, [[1.19, 0.05], [1.23, 0.093], [1.32, 0.118]], jade, 0, 8);
        trace(m, [cap(1.11, 1.38), cap(0.88, 1.57), cap(0.285, 1.99), cap(0, 2.29)], 0.025, wood, 0, false);
        // Painted knee braces and the scalloped valance of each lake pavilion.
        const next = t + tau / 8;
        const lintel = (u: number, y: number): V => [
          x + 0.76 * ((1-u)*Math.cos(t) + u*Math.cos(next)), y,
          0.76 * ((1-u)*Math.sin(t) + u*Math.sin(next)),
        ];
        m.beam(lintel(0, 1.29), lintel(1, 1.29), 0.04, chalk);
        for (const u of [0, 1]) m.beam(lintel(u, 1.07), lintel(0.32 + 0.36 * u, 1.29), 0.022, chalk);
        for (let k = 0; k < 5; k++) m.beam(lintel(k/5, 1.24), lintel((k+1)/5, 1.24), 0.031, k%2 ? gold : tile);
        if (j % 4 === 0) continue;
        const rail = (i: number, y: number): V => [
          x + 0.79 * Math.cos((i * tau) / 8),
          y,
          0.79 * Math.sin((i * tau) / 8),
        ];
        m.beam(rail(j, 0.83), rail(j + 1, 0.83), 0.024, chalk);
        for (let k = 1; k <= 4; k++) m.beam(rail(j + k / 5, 0.59), rail(j + k / 5, 0.83), 0.013, chalk);
      }
      m.lamp(x, 1.32, 0, 0.083);
    }
    a.walk(4.44, 0, 8.2, 5, true, 'willow');
  }),
  // 雷吉斯坦蓝拱
  'uz-samarkand': draw(11, 8, 0xb7ab97, (a) => {
    a.palace(0, -3, 12, 3.1, 2.92, ochre, 0);
    a.arcade(0, -0.82, 12, 2.17, 8, ivory);
    a.arcade(0, 0.16, 3.47, 4.59, 1, jade, 0.24, 1.46);
    for (const s of signs) {
      a.dome(s * 3.69, -2, 3.21, 1.55, 2.23, jade, true);
      a.spire(s * 6.57, -1, 5.29, 0.54, 0.24, ochre);
      a.arcade(s * 7.89, 3.55, 3.41, 3.32, 1, azure, 0.24, 3.1);
      a.walk(s * 5.41, 3.61, 5, 4, true, 'bare');
    }
  }),
  // 天鹅钟塔
  'au-perth': draw(7, 6, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.22, 0, 13.7, 0.03, 11, azure, 7);
    m.box(0, 0.24, 0, 5.7, 0.22, 8.31, stone, 8);
    a.glass(
      0,
      0,
      [
        [0.46, 1.36],
        [2.3, 1.58],
        [6.41, 0.51],
        [8.32, 0.05],
      ],
      6,
      1,
      jade,
    );
    for (const s of signs)
      for (let i = 0; i < 9; i++)
        m.beam([s * (0.37 + i * 0.14), 0.42, 1.63], [s * 0.13, 8 - i * 0.44, 0], 0.046, brass, 19);
    a.bridge(-3.94, -0.82, 5.1, 0.84, 0.84);
    a.walk(3.4, 0.42, 9, 5, true, 'palm');
    fishingBoat(m, 5.72, 2.46, slate);
    fishingBoat(m, -3.98, 3.31, azure);
    poles(m, 1.96, -1.94, 2, 2.13, azure);
  }),
  // 白石宫阶
  'mn-ulaanbaatar': draw(12, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1.9, 17, 3.17, 2.97, chalk, 0);
    a.portico(0, 0.4, 6.12, 2.59, 8, chalk);
    a.dome(0, -1.36, 3.31, 1.41, 1.52, azure);
    for (const s of signs) a.portico(6.51 * s, 0.12, 3.62, 1.9, 6);
    m.box(-1, 0.24, 3.78, 1.38, 0.86, 0.76, brick, 14);
    m.orb(-1, 1.43, 3.78, 0.33, 0.51, slate, 19);
    a.walk(0, 5.34, 18, 10, false, 'bare');
    for (const s of signs) {
      garden(m, s * 6.72, 3.17, 4.27, 1.69, 5);
      poles(m, 3.53 * s, 1.41, 2, 2.52, brick);
    }
  }),
  // 彩木圣堂
  'kz-almaty': draw(7, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1.1, 3.21, 3.6, 2.24, ochre, jade);
    a.dome(0, -1.2, 2.96, 1.03, 2.26, gold, true);
    for (const s of signs)
      for (const k of signs) {
        a.clock(s * 1.74, k * 1.16 - 0.99, 0.83, 2.63, ivory, tile, false);
        a.dome(s * 1.74, k * 1.16 - 0.99, 3.23, 0.45, 0.89, k > 0 ? jade : gold, true);
      }
    a.clock(0, 1.21, 0.93, 3.12, ochre, tile);
    a.walk(0, 3.42, 11, 8);
    for (const s of signs) {
      garden(m, 4.27 * s, 0.74, 2.57, 2.46, 3);
      a.walk(4.88 * s, -2.27, 3.32, 4, true);
    }
  }),
  // 莲花塔
  'lk-colombo': draw(9, 8, 0xb7ab97, (a) => {
    const { m } = a;
    a.spire(0, 0, 24.27, 1.07, 0.24, jade);
    a.glass(
      0,
      0,
      [
        [21, 1.18],
        [23, 2.89],
        [25.26, 2.89],
        [27, 0.97],
      ],
      24,
    );
    for (let j = 0; j < 15; j++) {
      const t = (tau * j) / 15;
      m.surface(
        line(10, (u) => [u, 0, 0]).map(([u]) =>
          [-1, 0, 1].map((s): V => {
            const r = 1.07 + 2.18 * Math.sin(u * 2.46),
              v = t + s * 0.23 * Math.sin(u * Math.PI);
            return [r * Math.cos(v), 20.8 + 6.2 * u - 0.82 * Math.abs(s), r * Math.sin(v)];
          }),
        ),
        salmon,
        19,
        false,
      );
    }
    a.spire(0, 0, 8, 0.33, 27, steel);
    a.pool(0, 3.87, 1.81, 1.7);
    a.walk(-5, 0, 12, 8, true, 'palm');
  }),
  // 金顶港湾
  'mv-male': draw(7, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-0.63, -1.12, 4.74, 3.4, 1.39, chalk, 0);
    a.dome(-0.63, -1.01, 1.72, 1.72, 2.02, brass);
    a.arcade(-0.63, 1.12, 4.78, 1.39, 5, chalk);
    a.spire(2.81, -0.71, 4.5, 0.31);
    a.walk(-4.72, 0.24, 7, 4, true, 'palm');
    a.walk(0, 4.36, 10, 7, false, 'palm');
    a.pool(-1.52, 2.87, 1.09, 0.79);
    garden(m, 2.14, 2.76, 1.42, 1.12, 2);
  }),
  // 可园邀山
  'cn-dongguan': draw(7, 5, 0xb7ab97, (a) => {
    a.pool(0.07, 1, 1.82, 0);
    a.hall(-0.49, -2.36, 3.37, 1.15, 0.91, jade, chalk);
    a.hall(-3.64, -0.46, 1.56, 1.66, 1.26, slate, brick);
    a.hall(3.21, 0.77, 1.67, 1.2, 0.88, jade);
    a.bridge(0.42, 1, 3.93, 0.49, 0.52);
    a.walk(0, 3.64, 11, 6, false, 'willow');
  }),
  // 小公园放射街
  'cn-shantou': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(-4, -2, 6.55, 5, 2.55, [chalk, ochre, salmon], 'arcade');
    a.shops(3.71, -2.29, 5.82, 4, 2.93, [ivory, stone], 'arcade');
    m.lathe(
      0,
      1,
      [
        [0.21, 1.43],
        [0.6, 1.31],
        [0.61, 0],
      ],
      stone,
      14,
      8,
    );
    for (let j = 0; j < 8; j++)
      column(m, Math.cos((j * tau) / 8), 1 + Math.sin((j * tau) / 8), 0.61, 1.34, 0.079, brick);
    m.lathe(
      0,
      1,
      [
        [1.92, 1.57, 0.25],
        [2.47, 0.69],
        [2.62, 1.1, 0.17],
        [3.16, 0],
      ],
      jade,
      2,
      8,
      4,
    );
    a.walk(0, 4.31, 12, 7, false, 'bare');
    for (const s of signs) {
      stall(m, 3.67 * s, 0.63, s > 0 ? ochre : jade);
      a.palm(5.91 * s, 2.12, 1.36);
    }
  }),
  // 甘棠烟水
  'cn-jiujiang': draw(8, 5, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.238, 0, 15, 0.034, 9, azure, 7);
    m.lathe(
      -1,
      0,
      [
        [0.21, 3.16],
        [0.49, 2.87],
        [0.51, 0],
      ],
      stone,
      14,
      14,
    );
    a.hall(-1, -0.59, 3.38, 1.72, 1.06, slate, wood, 0.51);
    a.hall(-3.04, 0.21, 1.35, 1.06, 0.77, slate, brick, 0.47);
    a.bridge(3, 0.39, 5.39, 0.74, 0.92);
    a.walk(6, 0, 8, 5, true, 'willow');
  }),
  // 峡江之冠
  'cn-yichang': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      -0.4,
      0,
      [
        [0.24, 3.32],
        [3.14, 3.32],
        [3.54, 2.77],
        [20, 2.77],
        [23.86, 2.21],
      ],
      4,
      1.16,
      0x537389,
    );
    for (const s of signs) {
      a.glass(
        4.72 * s,
        -2,
        [
          [0.24, 1.69],
          [8, 1.69],
        ],
        8,
      );
      m.beam([s * 2 - 0.4, 3, 2.31], [s * 1.56 - 0.4, 23.9, 1.86], 0.124, steel, 19);
    }
    a.arcade(0, 3.48, 9, 1.47, 8, stone);
    a.walk(0, 5.42, 15, 8, false, 'willow');
  }),
  // 红楼回廊
  'cn-zunyi': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0.07, -0.74, 5.14, 2.11, 1.71, brick, slate);
    for (let i = 0; i < 2; i++) a.arcade(0.07, 0.84, 5.45, 0.79, 9, ivory, 0.24 + i * 0.86, 0.37);
    m.box(0.07, 1.09, 0.92, 5.39, 0.14, 0.09, wood, 20);
    a.hall(-4.27, -0.77, 1.68, 1.71, 0.89, slate, chalk);
    a.walk(0.4, 3, 10, 6);
    garden(m, -2.62, 1.88, 2.67, 0.99, 3);
    poles(m, 2.14, 1.32, 1, 1.67, brick);
  }),
  // 河西雄关
  'cn-jiayuguan': draw(10, 7, 0xac866a, (a) => {
    const { m } = a;
    a.arcade(0, 0.92, 1.94, 1.35, 1, ochre, 0.24, 2);
    for (const s of signs) {
      m.box(s * 4.47, 0.24, 0, 7, 1.39, 1.94, ochre, 5);
      for (let j = 0; j < 16; j++) m.box(s * (1.13 + j * 0.45), 1.63, 0.87, 0.25, 0.28, 0.29, ochre, 5);
      a.hall(s * 6.71, 0, 1.68, 1.31, 0.85, slate, brick, 1.65);
    }
    a.hall(0, 0, 3.74, 2.09, 1.38, slate, wood, 1.64);
    m.roof(0, 2.66, 0, 5.79, 3.58, 0.62, slate);
    a.walk(0, 4.4, 15, 9, false, 'bare');
    for (const s of signs) poles(m, 5.11 * s, 2.74, 4, 1.41, brick);
  }),
  // 苏公砖塔
  'cn-turpan': draw(8, 6, 0xac866a, (a) => {
    const { m } = a;
    m.lathe(
      -1.74,
      0,
      [
        [0.24, 0.99],
        [0.43, 0.95],
        [3.82, 0.42],
        [4.1, 0.47],
        [4.34, 0.29],
        [4.62, 0],
      ],
      ochre,
      5,
      32,
    );
    for (let i = 0; i < 17; i++) {
      const y = 0.48 + i * 0.19,
        r = 1.04 - y * 0.15;
      m.lathe(
        -1.74,
        0,
        [
          [y, r],
          [y + 0.067, r],
        ],
        i % 2 ? tile : ivory,
        20,
        32,
      );
    }
    a.palace(1.71, -1.33, 4.1, 2.27, 1.24, ochre, 0);
    a.arcade(1.71, 0.34, 2.4, 2.12, 1, ochre, 0.24, 0.95);
    a.walk(0, 3.29, 12, 6, false, 'bare');
    a.arcade(5.47, -1.45, 2.47, 1.11, 3, ochre);
    garden(m, -4.83, -1.14, 2.46, 1.27, 3);
  }),
  // 岱庙天贶
  'cn-taian': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.hall(0.12, -1.01, 6.31, 2.94, 1.71, gold, brick);
    steps(m, 0.12, 1.97, 3.41, 0.55, 6, 0.16);
    for (const s of signs) {
      a.spire(4.83 * s, 0.47, 2.1, 0.21);
      m.box(s * 4.83, 0.24, 0.47, 0.91, 0.27, 0.73, stone, 14);
    }
    a.walk(0.13, 4.16, 12, 9, false, 'tree');
  }),
  // 西津石塔
  'cn-zhenjiang': draw(7, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.arcade(0, 0, 2.11, 1.48, 1, stone, 0.24, 1.36);
    m.lathe(
      0,
      -0.59,
      [
        [1.72, 0.51],
        [1.88, 0.41],
        [2.14, 0.49],
        [2.57, 0.21],
        [2.65, 0.32],
        [3.27, 0],
      ],
      ivory,
      14,
      12,
    );
    for (const s of signs) a.hall(3.44 * s, -0.88, 3.27, 1.66, s > 0 ? 1.25 : 0.94, slate, chalk);
    steps(m, 0, 2.09, 1.81, 0.37, 8, 0.23);
    a.walk(0, 3.54, 9, 6, false, 'bare');
  }),
  // 吴哥五峰
  'kh-siem-reap': draw(12, 8, 0xac866a, (a) => {
    const { m } = a;
    for (let i = 0; i < 4; i++) m.box(0, 0.24 + i * 0.33, 0, 15 - i * 2, 0.33, 8.6 - i * 1.21, stone, 14);
    for (const s of signs) for (const k of signs) khmer(m, 3.28 * s, 1.77 * k, 1.52, 3.57, 1.03);
    khmer(m, 0, 0, 1.52, 5.1, 1.42);
    a.arcade(0, 4.89, 14, 0.95, 19, stone);
    steps(m, 0, 6.26, 2.57, 1.6, 18, 0.24);
    a.walk(-9, 0, 13, 8, true, 'palm');
    for (const x of [-7.86, 7.86]) {
      garden(m, x, -0.74, 1.32, 4.81, 1);
      a.palm(x, 1.84, 2.32);
    }
    m.box(0, 0.248, -5.42, 18, 0.042, 2.12, azure, 7);
  }),
  // 仰光金塔
  'mm-yangon': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    m.lathe(
      0,
      0,
      [
        [0.24, 3.47],
        [0.89, 3.02],
        [1.81, 2.96],
        [2.56, 2.32],
        [3.05, 1.94],
        [4.12, 1.65],
        [5.76, 0.62],
        [6.21, 0.86],
        [8.3, 0.26],
        [10, 0],
      ],
      gold,
      15,
      40,
    );
    for (let i = 0; i < 16; i++) {
      const t = (i * tau) / 16;
      a.spire(Math.cos(t) * 4.26, Math.sin(t) * 4.26, i % 4 ? 1.66 : 3.29, 0.31, 0.24, brass);
    }
    for (let j = 0; j < 9; j++)
      m.lathe(
        0,
        0,
        [
          [6.21 + j * 0.21, 0.95 - j * 0.068],
          [6.28 + j * 0.21, 0.96 - j * 0.068],
        ],
        brass,
        10,
        24,
      );
    a.hall(-6.4, -1, 2.14, 1.82, 1.39, gold);
    a.walk(0, 5.91, 15, 9, false, 'bare');
  }),
  // 迪利广场红砖楼
  'us-dallas': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-1, -1, 6.68, 3.48, 2.59, brick, slate);
    a.clock(-1, 0.36, 1.34, 3.41, brick, slate);
    for (const x of [-4.16, 2.16])
      for (const z of [-2.51, 0.61]) {
        m.lathe(
          x,
          z,
          [
            [0.24, 0.55],
            [3.14, 0.55],
          ],
          brick,
          5,
          14,
        );
        // The courthouse turrets have paired arched windows below a slate cap.
        for (const level of [0.87, 1.65, 2.43, 3.07]) {
          m.lathe(x,z,[[level-0.038,0.55],[level,0.595],[level+0.045,0.595],[level+0.061,0.55]],ochre,14,14);
        }
        for (let j = 0; j < 14; j++) {
          const a = tau*j/14;
          if ((x+1)*Math.cos(a)<0 && (z+1)*Math.sin(a)<0) continue;
          const at = (u:number, y:number, r:number):V => [
            x + r*Math.cos(a) - u*Math.sin(a), y, z + r*Math.sin(a) + u*Math.cos(a),
          ];
          for (const base of [1.04, 1.82, 2.55]) {
            const head = line(4, t=>at(0.074*Math.cos(Math.PI*t),base+0.288+0.096*Math.sin(Math.PI*t),0.543));
            m.surface([head.map(([u,,v]):V=>[u,base,v]),head],ink,3,false);
            m.beam(at(-0.09,base,0.55),at(0.09,base,0.55),0.015,ochre);
          }
          if (j%2===0) m.beam(at(0,3.14,0.672),[x,4.28,z],0.02,steel,0,0.006);
        }
        m.lathe(
          x,
          z,
          [
            [3.14, 0.68],
            [4.28, 0],
          ],
          slate,
          2,
          14,
        );
      }
    a.palace(5, -1.6, 3.34, 4.21, 3.33, tile, 0);
    a.walk(0.3, 3.74, 13, 9);
  }),
  // 得州红穹
  'us-austin': draw(12, 8, 0xb7ab97, (a) => {
    a.palace(0, -0.89, 15.38, 4.22, 2.67, salmon, jade);
    a.portico(0, 1.99, 4.9, 2.47, 6, salmon);
    a.dome(0, -0.61, 3.04, 1.97, 5.39, salmon);
    for (const x of [-6.44, 6.44]) a.palace(x, 0.8, 2.73, 2, 2.96, salmon, jade);
    a.walk(0, 5.43, 19, 13);
    a.pool(-3.52, 3.36, 1.36, 0.86);
  }),
  // 阿拉莫山墙
  'us-san-antonio': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    m.box(0, 0.24, -0.91, 3.81, 1.29, 2.74, ochre, 14);
    const gable = line(48, (t) => [
      3.84 * (t - 0.5),
      1.54 + 0.09 * Math.cos(4 * tau * t) + 0.49 * Math.exp(-((t - 0.5) ** 2) * 23),
      0.51,
    ]);
    m.surface([gable, gable.map(([x, , z]) => [x, 1.46, z])], ochre, 14, false);
    trace(m, gable, 0.046, ivory, 14, false);
    m.box(0, 0.24, 0.48, 0.72, 0.83, 0.08, wood, 3);
    a.arcade(0, 0.76, 1.18, 1.03, 1, ivory);
    for (const x of [-0.86, 0.86]) column(m, x, 0.58, 0.24, 0.97, 0.083);
    a.arcade(-3.84, 0.11, 4, 0.81, 6, ochre);
    a.walk(3.37, -0.26, 6.72, 5, true);
    garden(m, -3.12, 2.24, 3.71, 1.49, 4);
    garden(m, 3.29, 3.64, 2.92, 0.77, 3);
    poles(m, 2.34, 1.27, 1, 1.88, azure);
  }),
  // 响尾蛇球场
  'us-phoenix': draw(15, 12, 0xb7ab97, (a) => {
    a.palace(0, -0.33, 19.7, 13, 3.62, brick, 0);
    a.arcade(0, 6.82, 18, 2.18, 14, chalk);
    for (const x of [-5.36, 5.36]) a.vault(x, -0.33, 3.92, 9.6, 13.21, 2.36, jade);
    for (const x of [-10.52, 10.52])
      a.glass(
        x,
        4.37,
        [
          [0.24, 1.71],
          [5, 1.71],
        ],
        4,
      );
    a.walk(0, 9.31, 25, 16, false, 'palm');
  }),
  // 先锋法院阶梯
  'us-portland': draw(8, 6, 0xac866a, (a) => {
    const { m } = a;
    a.palace(0.21, -1.74, 5.59, 2.29, 2.26, ochre, slate);
    a.clock(0.21, -1.59, 0.86, 1.08, ivory, jade, false, 2.69);
    for (let j = 0; j < 7; j++) m.box(-3.41, 0.24 + j * 0.067, 0.61 - j * 0.28, 4.37 - j * 0.18, 0.071, 0.31, tile, 5);
    a.arcade(4.33, 1.69, 3.68, 1.76, 4, tile, 0.24, 0.65);
    a.pool(2.01, 3.52, 1.24, 0.59);
    a.walk(-0.44, 4.78, 11, 7, false, 'bare');
  }),
  // 北境折帆
  'us-minneapolis': draw(15, 11, 0xb7ab97, (a) => {
    const { m } = a;
    m.box(0, 0.24, -1, 19, 13 * 0.22, 12, ink, 16);
    const end = (z: number): V[] => [
      [-10.3, 2, z],
      [-9.11, 5.1, z],
      [-3.7, 8.62 + z * 0.12, z],
      [10.34, 3.91, z],
      [9.39, 1.7, z],
    ];
    m.surface([end(-7), end(5)], slate, 19);
    m.surface([end(5), end(5).map(([x, , z]) => [x, 0.31, z])], azure, 16, false);
    for (const p of end(5)) m.beam(p, [p[0] * 0.87, 0.24, 5.78], 0.16, steel, 19);
    trace(m, end(5), 0.17, chalk, 19, false);
    a.walk(0, 8, 24, 15);
    a.glass(
      -11.51,
      -4,
      [
        [0.24, 1.32],
        [4.3, 1.32],
      ],
      8,
    );
  }),
  // 复兴五塔
  'us-detroit': draw(13, 10, 0xb7ab97, (a) => {
    a.glass(
      0,
      0,
      [
        [0.24, 2.61],
        [21.1, 2.61],
        [21.3, 2.91],
        [22.21, 2.91],
      ],
      32,
      1,
      0x37495b,
    );
    for (const x of [-4.03, 4.03])
      for (const z of [-3.38, 3.38]) {
        a.glass(
          x,
          z,
          [
            [0.24, 1.92],
            [15.31, 1.92],
            [15.7, 1.77],
          ],
          24,
          1,
          0x425666,
        );
        a.spire(x * 1.47, z, 14.44, 0.38, 0.24, stone);
      }
    a.vault(0, 3.68, 0.24, 3.48, 2.36, 2.6, steel);
    a.walk(0, 7.32, 21, 12);
  }),
  // 百老汇琴行
  'us-nashville': draw(8, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(-0.65, -1.41, 10.82, 7, 2.28, [brick, tile, ivory, slate], 'sign');
    a.clock(5.7, -1.29, 1.6, 1.95, brick, jade, false);
    m.orb(-1.41, 1.76, 0.29, 0.43, 0.58, brick, 20);
    m.beam([-1.2, 2.12, 0.29], [-0.61, 3.16, 0.29], 0.081, wood);
    m.orb(-1.41, 1.76, 0.69, 0.1, 0.1, ink);
    a.walk(0.18, 2.56, 11, 7, false, 'bare');
    stall(m, 4.29, 0.89, tile);
    poles(m, -4.39, 0.61, 3, 1.46, azure);
  }),
  // 伊奥拉湖光
  'us-orlando': draw(10, 7, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.242, 0, 19.7, 0.056, 13.7, azure, 7);
    a.pool(-0.3, 0.31, 2.94, 4.15);
    m.lathe(
      -0.3,
      0.31,
      [
        [0.29, 1.56],
        [0.74, 1.54],
        [1.28, 0.93],
        [1.38, 0],
      ],
      jade,
      19,
      28,
    );
    a.walk(-5.85, 0, 12, 8, true, 'palm');
    a.walk(1, -5.18, 15, 9, false, 'willow');
    a.hall(4.72, -3.58, 1.73, 1.24, 0.86, tile, chalk);
    shore(m, -7.23, 0.14, 11.87, 1.91, 2.81);
    shore(m, 8.44, 0.21, 11.9, 1.73, 3.29);
    fishingBoat(m, 5.18, 1.36, chalk);
  }),
  // 圣殿六尖
  'us-salt-lake-city': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -0.21, 4.42, 5.73, 3.24, stone, slate);
    for (const z of [-2.7, 2.4])
      for (let i = -1; i <= 1; i++) {
        const h = 6.91 - 0.94 * Math.abs(i) + (z < 0 ? -0.6 : 0),
          x = i * 1.76;
        a.palace(x, z, 1.18, 1.31, h * 0.65, chalk, 0);
        m.lathe(
          x,
          z,
          [
            [h * 0.65 + 0.27, 0.74],
            [h * 0.84, 0.4],
            [h, 0],
          ],
          chalk,
          14,
          4,
        );
      }
    a.pool(3.91, 2.33, 1.24, 0.85);
    a.walk(0, 4.85, 14, 10);
    a.walk(-4.73, -1.28, 8.69, 8, true);
    garden(m, 5.59, -1.74, 4.26, 3.31, 4);
  }),
  // 学府石冠
  'us-pittsburgh': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    let base = 0.24;
    for (const [w, h] of [
      [6.32, 3.42],
      [4.39, 8.21],
      [3.11, 12.7],
      [2.21, 15.2],
      [1.47, 16.04],
    ]) {
      a.palace(0, 0, w, w * 0.94, h - base + 0.24, stone, 0, base);
      for (const s of signs)
        for (const k of signs) {
          const x = s * w * 0.48,
            z = k * w * 0.44;
          m.box(x, base, z, 0.22, h + 0.81 - base, 0.22, chalk, 14);
          m.lathe(
            x,
            z,
            [
              [h + 0.81, 0.18],
              [h + 1.14, 0],
            ],
            stone,
            14,
            4,
          );
        }
      base = h + 0.24;
    }
    a.arcade(0, 3.63, 4.64, 1.81, 5, ivory);
    a.walk(0, 5.43, 15, 9);
  }),
  // 考夫曼双贝
  'us-kansas-city': draw(11, 8, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, 0, 14, 6, 0.91, stone, 0);
    for (const s of signs) {
      a.vault(3.64 * s, -0.68, 1.24, 6.93, 5.88, s < 0 ? 4.07 : 3.56, steel, -0.56);
      for (let j = 0; j < 8; j++)
        m.beam(
          [3.64 * s + (j - 3.5) * 0.83, 1.21, 4.14],
          [3.64 * s + (j - 3.5) * 0.83, 4.29 - Math.abs(j - 3.5) * 0.49, 2.26],
          0.039,
          chalk,
          19,
        );
    }
    a.walk(0, 5.9, 17, 9);
    a.pool(-8, 2.44, 1.44, 1.14);
  }),
  // 银行塔银冠
  'us-charlotte': draw(10, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0,
      0,
      [
        [0.24, 3.13],
        [3.47, 3.13],
        [4.1, 2.92],
        [19, 2.92],
        [20, 2.51],
        [22, 2.51],
        [23, 1.86],
        [24.43, 1.11],
        [26.52, 0],
      ],
      8,
      0.92,
      0x577789,
    );
    for (let i = 0; i < 8; i++) {
      const t = (tau * (i + 0.5)) / 8;
      m.beam(
        [2.59 * Math.cos(t), 21, 2.38 * Math.sin(t)],
        [0.16 * Math.cos(t), 26.5, 0.16 * Math.sin(t)],
        0.098,
        steel,
        19,
      );
    }
    a.palace(-5.68, -1.9, 3.49, 4.72, 4.6, salmon, 0);
    a.pool(3.66, 3.6, 1.37, 1.03);
    a.walk(0, 5.71, 16, 9);
  }),
  // 摇滚玻璃金字塔
  'us-cleveland': draw(10, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0.41,
      1.41,
      [
        [0.24, 4.42],
        [4.35, 0.01],
      ],
      4,
      1.11,
      0x4983a1,
    );
    a.palace(-3.64, -1.56, 2.06, 2.56, 4.73, chalk, 0);
    a.palace(2.48, -2.71, 6.91, 1.96, 2.76, chalk, 0);
    m.lathe(
      5.56,
      -0.24,
      [
        [0.24, 1.63],
        [2.42, 1.63],
        [2.63, 0],
      ],
      chalk,
      14,
      24,
    );
    a.walk(0, 5.63, 16, 9);
    poles(m, 5.71, 2.94, 3, 1.93, slate);
    garden(m, -5.81, 3.47, 4.56, 1.13, 4);
  }),
  // 科技馆圆厅
  'us-san-jose': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1.37, 8.58, 3.87, 1.96, salmon, 0);
    m.lathe(
      -2.37,
      0.38,
      [
        [0.24, 1.89],
        [2.8, 1.89],
        [2.81, 0],
      ],
      ochre,
      5,
      32,
    );
    a.dome(-2.37, 0.38, 2.82, 1.58, 0.87, azure);
    a.glass(
      1.57,
      0.97,
      [
        [0.24, 1.31],
        [2.74, 1.31],
      ],
      8,
    );
    a.pool(4.37, 2.76, 1.43, 1.21);
    a.walk(-5.67, 0, 9, 6, true, 'palm');
  }),
  // 加州议会花园
  'us-sacramento': draw(11, 7, 0xb7ab97, (a) => {
    a.palace(0, -0.86, 13.77, 4.04, 2.64, chalk, jade);
    a.portico(0, 2.01, 4.48, 2.14, 8, chalk);
    a.dome(0, -0.38, 3.19, 1.52, 3.54, slate);
    for (const s of signs) {
      a.portico(5.68 * s, 1.63, 2.67, 1.89, 4, chalk);
      a.walk(8.13 * s, 0, 10, 6, true, 'palm');
    }
    a.walk(0.26, 5.56, 15, 7, false, 'blossom');
  }),
  // 北极光会堂
  'us-anchorage': draw(9, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-0.6, -0.74, 9.32, 4.81, 2.67, brick, 0);
    a.glass(
      2.01,
      1.57,
      [
        [0.24, 3.11],
        [3.57, 3.77],
      ],
      4,
      0.62,
    );
    for (let i = 0; i < 7; i++) m.beam([i - 1.13, 0.24, 3.36], [i - 1.63, 3.97, 3.38], 0.064, steel, 19);
    a.vault(-3.85, 1.32, 1.89, 3.73, 2.64, 1.93, steel);
    a.walk(0, 4.67, 14, 9);
    garden(m, 5.74, 1.52, 3.78, 2.47, 4);
    poles(m, -6.11, 2.17, 3, 2.08, azure);
  }),
  // 普兰特银尖
  'us-tampa': draw(10, 7, 0xb7ab97, (a) => {
    a.palace(0, -1.03, 13.42, 2.43, 2.24, brick, slate);
    a.arcade(0, 0.59, 12.46, 1.39, 15, brick);
    for (const x of [-5.81, -2.68, 0, 2.68, 5.81]) {
      const h = x ? 2.8 : 3.55;
      a.clock(x, -0.48, 0.86, h, brick, slate, false);
      a.dome(x, -0.48, h + 0.73, 0.54, 1.21, steel, true);
    }
    a.walk(0, 3.88, 17, 10, false, 'palm');
  }),
  // 泰恩石堡
  'gb-newcastle': draw(7, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -0.34, 3.61, 3.42, 2.46, stone, 0);
    for (const s of signs)
      for (const k of signs) {
        m.box(s * 1.68, 0.24, k * 1.51 - 0.34, 0.74, 3.14, 0.74, stone, 5);
        for (let j = -1; j <= 1; j++) m.box(s * 1.68 + j * 0.29, 3.38, k * 1.51 - 0.34, 0.14, 0.22, 0.74, stone);
      }
    steps(m, -1.46, 3.19, 0.89, 1.56, 14, 0.13);
    a.shops(4.34, -1.69, 3.78, 3, 1.73, [brick, stone]);
    a.walk(-3.92, 0, 8, 6, true);
    garden(m, 3.87, 2, 3.11, 2.21, 4);
    poles(m, 1.36, 2.37, 1, 1.92, brick);
  }),
  // 胜利女神环广场
  'us-indianapolis': draw(9, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.pool(0, 0, 3.82, 1.18);
    m.lathe(
      0,
      0,
      [
        [0.29, 2.32],
        [0.97, 2.13],
        [1.44, 1.47],
        [2, 1.06],
        [2.35, 0.85],
        [7.13, 0.56],
        [7.23, 0.79],
        [7.58, 0.49],
        [7.73, 0],
      ],
      stone,
      14,
      4,
    );
    m.lathe(
      0,
      0,
      [
        [7.58, 0.28],
        [8.17, 0.14],
        [8.43, 0.2],
        [8.54, 0],
      ],
      jade,
      15,
    );
    m.orb(0, 8.62, 0, 0.14, 0.19, jade, 15);
    for (const s of signs) {
      for (let j = 0; j < 11; j++) m.box(0, 0.24, s * (4.06 - 0.21 * j), 2.04, 0.114 * (j + 1), 0.22, stone, 14);
      a.palace(s * 6.51, -2.31, 2.57, 3.62, 3.33, s > 0 ? brick : stone, slate);
    }
    a.walk(0, 5.54, 14, 8);
  }),
  // 密歇根湖白翼
  'us-milwaukee': draw(13, 8, 0xb7ab97, (a) => {
    const { m } = a;
    a.glass(
      0,
      0,
      [
        [0.24, 2.12],
        [2.61, 4.38],
      ],
      4,
      1.47,
    );
    m.beam([0, 0.24, 2.64], [0, 6.58, -3.64], 0.16, chalk, 19, 0.07);
    // Tapered white mullions trace the sloping glass atrium under the wings.
    for (const s of signs) {
      for (let j = -7; j <= 7; j++) {
        const t = j / 7;
        m.beam([t*1.50, 0.24, s*2.21], [t*3.10, 2.61, s*4.57], 0.037, chalk, 0, 0.024);
        m.beam([s*1.50, 0.24, t*2.21], [s*3.10, 2.61, t*4.57], 0.032, chalk);
      }
      // Wrap each recessed rail around all four slopes, with a deeper lintel
      // transferring the loads from the base of the movable sun screen.
      for (const u of [0.32, 0.64, 0.98]) {
        const x = 1.5 + 1.6*u, z = 2.21 + 2.36*u, y = 0.24 + 2.37*u;
        const radius = u > 0.9 ? 0.054 : 0.02;
        m.beam([-x, y, s*z], [x, y, s*z], radius, steel);
        m.beam([s*x, y, -z], [s*x, y, z], radius, steel);
      }
      m.beam([0, 2.54, -3.11], [s*0.13, 2.54, 3.11], 0.102, steel, 19);
      for (let j = 0; j < 6; j++) {
        m.beam([0, 6.53-j*0.18, -3.59+j*0.18], [s*0.1, 2.56, 3.03-j*0.68], 0.021, steel);
      }
    }
    for (const s of signs)
      for (let j = 0; j < 31; j++) {
        const t = j / 30;
        m.beam(
          [0, 2.42, -3.12 + t * 6.17],
          [s * (3.17 + 7.81 * Math.sin(Math.PI * t)), 2.77 + 2.74 * Math.sin(Math.PI * t), -5.67 + 10.8 * t],
          0.062,
          chalk,
          19,
          0.031,
        );
      }
    a.bridge(-5.56, 3.61, 9.78, 0.66, 1.53);
    a.walk(0, 5.88, 19, 11, false, 'bare');
  }),
  // 比尔街蓝调
  'us-memphis': draw(8, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(-2.82, -0.52, 6.08, 4, 2.21, [brick, azure, ochre], 'sign');
    a.shops(3.77, -1.23, 5.72, 4, 1.64, [jade, chalk, tile], 'cornice');
    a.arcade(3.77, 0.14, 5.64, 1.07, 5, brick); // The music hall marquee projects from the blue brick bay on Beale.
    m.box(-1.97, 1.43, 0.91, 1.38, 0.39, 1.38, ink, 19);
    for (const y of [1.46, 1.79]) {
      m.box(-1.97, y, 0.92, 1.42, 0.035, 1.4, azure, 17);
      for (let j = 0; j < 16; j++) m.lamp(-2.61 + j * 0.085, y, 1.62, 0.023);
    }
    for (let j = 0; j < 3; j++) {
      const u = -2.41 + 0.42 * j;
      m.orb(u, 1.56, 1.613, 0.063, 0.041, ivory, 21);
      m.beam([u + 0.06, 1.56, 1.614], [u + 0.06, 1.72, 1.614], 0.014, brass, 17);
      m.beam([u + 0.06, 1.72, 1.614], [u + 0.15, 1.66, 1.614], 0.014, brass, 17);
    }
    a.walk(0.28, 2.84, 12, 8, false, 'bare');
  }),
  // 景福燕尾
  'tw-taoyuan': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.hall(0, -0.54, 4.36, 2.57, 1.28, tile, brick);
    m.roof(0, 1.41, -0.33, 6.29, 4.64, 0.47, jade, 0.36, 16);
    for (const s of signs) {
      a.hall(s * 4.44, -0.72, 2.03, 2.07, 1.02, tile, wood);
      trace(
        m,
        line(9, (t) => [s * (1.14 + t * 1.33), 2.51 + 0.83 * t * t, -0.54]),
        0.059,
        brass,
        10,
        false,
      );
    }
    a.walk(0, 3.82, 12, 7, false, 'bare');
  }),
  // 迎曦城楼
  'tw-hsinchu': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.arcade(0, 0.79, 1.59, 1.21, 1, stone, 0.24, 1.69);
    for (const s of signs) m.box(s * 1.54, 0.24, -0.06, 1.51, 1.22, 1.71, brick, 5);
    a.hall(0, -0.11, 2.71, 1.13, 0.74, tile, wood, 1.46);
    a.pool(-3.9, 1.33, 1.34, 0.56);
    a.walk(0, 3.47, 11, 7, false, 'palm');
    poles(m, -2.88, -1.53, 3, 1.37, tile);
    garden(m, 4.74, 0.58, 2.5, 2.21, 3);
  }),
  // 正滨彩屋
  'tw-keelung': draw(8, 6, 0x7e9591, (a) => {
    const { m } = a;
    m.box(0, 0.24, 2.11, 15.8, 0.036, 7.11, azure, 7);
    a.shops(-0.12, -2.21, 14, 12, 2.34, [salmon, jade, ochre, azure, ivory, brick], 'cornice');
    a.walk(0, -0.47, 14.36, 9, false, 'bare');
    fishingBoat(m, -2.64, 1.94, azure);
    fishingBoat(m, 2.37, 2.76, tile);
    shore(m, -6.66, 2.84, 5.16, 1.4, 2.43);
    for (let i = 0; i < 7; i++) m.box(i * 1.76 - 5.29, 0.3, 0.06, 0.093, 0.35, 0.086, wood);
  }),
  // 宜兰旧厅
  'tw-yilan': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(-0.81, -0.79, 5.82, 2.67, 1.29, stone, tile);
    a.portico(-0.81, 1.12, 1.88, 0.84, 4);
    a.arcade(3.37, -0.42, 2.33, 0.97, 3, brick);
    a.pool(2.33, 2.13, 1.13, 0);
    a.walk(-4.39, 0, 8, 7, true, 'willow');
    garden(m, -2.02, 2.87, 3.24, 1.23, 4);
    a.walk(5.19, -0.57, 6.78, 5, true, 'blossom');
  }),
  // 文化路灯市
  'tw-chiayi': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.shops(0, -1.54, 10.74, 9, 2.03, [ochre, brick, chalk, stone], 'sign');
    for (const s of signs)
      for (let j = 0; j < 3; j++) stall(m, s * (1.39 + j * 1.43), 1.06, (j + s) % 2 ? tile : jade);
    a.walk(0, 2.96, 10, 6, false, 'bare');
  }),
  // 铁花音乐村
  'tw-taitung': draw(7, 5, 0xb7ab97, (a) => {
    const { m } = a;
    a.vault(-1.88, -1.27, 0.24, 4.12, 2.62, 1.91, wood);
    a.shops(2.54, -0.8, 3.88, 3, 1.26, [tile, wood, ochre]);
    for (const x of [-4, -1.64, 0.72, 3.08]) {
      m.box(x, 0.24, 1.51, 0.065, 1.55, 0.064, wood);
      m.lamp(x, 1.89, 1.51, 0.174);
    }
    a.walk(-0.47, 3.4, 10, 6, false, 'palm');
    garden(m, -4.64, 1.76, 1.34, 1.61, 2);
    stall(m, 4.32, 0.81, ochre);
  }),
  // 中兴绿廊
  'tw-nantou': draw(8, 6, 0xb7ab97, (a) => {
    const { m } = a;
    a.palace(0, -1.69, 9.84, 2.52, 1.49, ivory, tile);
    a.portico(0.21, 0.08, 3.11, 0.95, 6);
    a.pool(0.21, 2.48, 1.59, 1.09);
    for (const x of [-5.74, 5.74]) a.walk(x, -0.43, 9, 7, true, 'palm');
    garden(m, 3.78, 2.14, 2.78, 1.63, 3);
    garden(m, -3.97, 1.71, 2.41, 1.82, 2);
    a.walk(0.12, 4.76, 12, 8, false, 'bare');
  }),
  // 苗栗机车库
  'tw-miaoli': draw(8, 6, 0xac866a, (a) => {
    const { m } = a;
    a.vault(-2.45, -1.29, 0.24, 4.4, 4.26, 2.09, slate);
    a.palace(2.21, -1.37, 4.31, 2.57, 1.43, brick, tile);
    for (const z of [2.12, 2.51]) m.box(0, 0.24, z, 12, 0.063, 0.041, steel, 19);
    steamEngine(m);
    a.walk(0, 4.19, 11, 6, false, 'bare');
    for (let i = -12; i <= 12; i++) m.box(i * 0.48, 0.247, 2.32, 0.13, 0.03, 0.91, wood);
    poles(m, 4.85, 0.24, 2, 1.39, jade);
  }),
  // 松江世纪广场
  'cn-jilin': draw(10, 7, 0xb7ab97, (a) => {
    const { m } = a;
    a.pool(0, 0, 3.49, 1.2);
    for (let j = 0; j < 8; j++) {
      const t = (tau * j) / 8;
      trace(
        m,
        line(26, (v) => {
          const r = 1.2 + 0.86 * Math.sin(tau * v);
          return [r * Math.cos(t + v), 0.33 + v * 5.02, r * Math.sin(t + v)];
        }),
        0.105,
        steel,
        19,
        false,
      );
    }
    m.orb(0, 5.06, 0, 0.91, 0.91, brass, 19, 24, 12);
    // The sphere is seated in the eight fins. Fine bronze meridians follow its curvature.
    for (let j = 0; j < 12; j++) {
      const a = tau * j / 12;
      trace(m, line(14, t => [
        0.914 * Math.cos(a) * Math.sin(t * Math.PI),
        5.06 + 0.914 * Math.cos(t * Math.PI),
        0.914 * Math.sin(a) * Math.sin(t * Math.PI),
      ]), 0.012, ochre, 0, false);
    }
    for (const h of [-0.39, 0, 0.39]) {
      const r = Math.sqrt(0.914 ** 2 - h*h);
      m.lathe(0, 0, [[5.047+h,r],[5.073+h,r]], 0xc28539, 0, 32);
    }
    m.lathe(0, 0, [[0.27,1.61],[0.39,1.55],[0.42,1.45],[0.42,1.02]], steel, 19, 32);
    // Each flared shoe follows the centreline of the first tilted steel rib.
    for (let j = 0; j < 8; j++) {
      const a = j*tau/8, r = 1.2 + 0.86*Math.sin(tau/26);
      m.beam([1.2*Math.cos(a), 0.33, 1.2*Math.sin(a)],
        [r*Math.cos(a+1/26), 0.33+5.02/26, r*Math.sin(a+1/26)], 0.202, brass, 19, 0.119);
    }
    for (const s of signs) a.walk(5.83 * s, 0, 12, 9, true, 'tree');
  }),
  // 江阳报恩塔
  'cn-luzhou': draw(7, 6, 0xb7ab97, (a) => {
    a.pagoda(0.43, -0.53, 3.48, 1.09, 7, stone, chalk);
    a.hall(-3.17, -0.72, 2.06, 1.78, 0.89, slate, wood);
    a.shops(3.93, -1.42, 3.41, 3, 1.47, [ivory, tile]);
    a.walk(-0.26, 2.82, 11, 8, false, 'willow');
  }),
};
