import { DistrictModel, wood, ivory, slate, signs, tau } from './district-kit';
import { brass, steel, stone, trace, type Study } from './places';
import { walkers } from './street-life';
import { line, Atelier, jade, azure, brick } from './atelier';
import { stall } from './street-objects';
const ochre = 0xb88a4d;

function chime(m: DistrictModel, x: number, y: number, z: number, h: number) {
  m.lathe(
    x,
    z,
    [
      [y - h, 0.02],
      [y - 0.88 * h, 0.04],
      [y - 0.79 * h, 0.027],
      [y - 0.73 * h, 0.09],
      [y - 0.52 * h, 0.054],
      [y - 0.45 * h, 0.017],
      [y, 0.015],
    ],
    brass,
    10,
  );
  m.beam([x, y - h, z], [x, y - h - 0.14, z], 0.029, brick, 4, 0.045);
}
function lion(m: DistrictModel, x: number, y: number, z: number, k = 1) {
  m.box(x, y, z, 0.49 * k, 0.24 * k, 0.56 * k, stone, 14);
  m.orb(x, y + 0.46 * k, z, 0.17 * k, 0.25 * k, stone, 14);
  m.orb(x, y + 0.74 * k, z + 0.057 * k, 0.2 * k, 0.184 * k, stone, 14, 10, 5);
  for (const s of signs) {
    m.orb(x + s * 0.12 * k, y + 0.8 * k, z, 0.083 * k, 0.13 * k, brass, 19);
    m.orb(x + s * 0.08 * k, y + 0.76 * k, z + 0.21 * k, 0.03 * k, 0.03 * k, slate);
    m.beam([x + s * 0.12 * k, y + 0.26 * k, z + 0.18 * k], [x + s * 0.12 * k, y + 0.61 * k, z], 0.063 * k, stone, 14);
  }
}
function bench(m: DistrictModel, x: number, y: number, z: number) {
  for (const s of signs) m.box(x + s * 0.38, y, z, 0.06, 0.21, 0.31, slate);
  for (let j = 0; j < 4; j++) m.box(x, y + 0.21, z + 0.069 * j - 0.104, 1.04, 0.04, 0.058, wood);
  m.box(x, y + 0.32, z - 0.12, 1, 0.14, 0.04, wood);
}
function pierLamp(m: DistrictModel, x: number, y: number, z: number, h: number) {
  m.lathe(
    x,
    z,
    [
      [y, 0.06],
      [y + h * 0.21, 0.036],
      [y + h, 0.019],
    ],
    steel,
    19,
  );
  m.lamp(x, y + h, z, 0.073);
}
function pennant(m: DistrictModel, x: number, y: number, z: number, h: number, c: number) {
  m.beam([x, y, z], [x, y + h, z], 0.028, wood);
  m.surface(
    line(12, (t) => [x + t * h * 0.46, y + h - 0.09 * t * t, z]).map(([u, v, w]) => [
      [u, v, w],
      [u, v - 0.29 * h, w],
    ]),
    c,
    28,
    false,
  );
}
function lanternPost(m: DistrictModel, x: number, y: number, z: number, h: number) {
  m.box(x, y, z, 0.071, h, 0.071, wood);
  m.box(x, y + h, z, 0.14, 0.047, 0.48, wood);
  m.lamp(x, y + h - 0.16, z + 0.168, 0.119);
}
function canopy(m: DistrictModel, x: number, y: number, z: number, w: number) {
  m.box(x, y + 1.39, z, w, 0.074, 0.76, azure, 6);
  for (let j = 0; j < 11; j++) {
    const a = x + w * (j / 10 - 0.5);
    m.box(a, y + 1.46, z, 0.035, 0.042, 0.76, steel, 19);
    if (j % 5 === 0) m.box(a, y, z + 0.31, 0.058, 1.43, 0.058, steel, 19);
  }
  m.box(x, y + 1.38, z + 0.38, w, 0.044, 0.066, brass, 10);
}
function crowd(m: DistrictModel, y: number, x: number, z: number) {
  walkers(
    m,
    y,
    [
      [-0.28, 0.17, jade],
      [0.37, -0.19, brick],
      [0.11, 0.22, slate],
      [0.28, 0.2, ivory],
    ].map(([u, v, c]) => [x + u, z + v, c]),
  );
}

export const refinements: Record<string, Study> = {
  'cn-wuhan': (m) => {
    // A pair of gilded cranes on the forecourt. Fold the secondary feathers
    // under each primary fan so the silhouette holds from the side as well.
    for (const s of signs) {
      const x = s * 2.63,
        z = 5.81;
      m.lathe(
        x,
        z,
        [
          [0.19, 0.68],
          [0.34, 0.63],
          [0.45, 0.44],
          [0.7, 0.32],
          [0.72, 0],
        ],
        stone,
        14,
        10,
      );
      for (const k of signs) {
        m.beam([x + 0.1 * k, 0.68, z], [x + 0.05 * k, 1.31, z - 0.07], 0.024, brass, 19);
        for (let j = 0; j < 9; j++) {
          const t = j / 8;
          m.beam(
            [x + 0.08 * k, 1.38, z + 0.16 - t * 0.38],
            [x + k * (0.71 + 0.17 * t), 1.94 - 0.41 * t, z + 0.13 - t * 0.86],
            0.069,
            brass,
            19,
            0.014,
          );
        }
      }
      m.orb(x, 1.36, z, 0.26, 0.16, brass, 19, 10, 6);
      trace(
        m,
        [
          [x, 1.34, z],
          [x - 0.2 * s, 1.55, z + 0.04],
          [x - 0.14 * s, 1.76, z + 0.13],
          [x - 0.28 * s, 1.98, z + 0.16],
        ],
        0.041,
        brass,
        19,
        false,
      );
      m.orb(x - 0.28 * s, 1.98, z + 0.16, 0.086, 0.08, brass, 19);
      m.beam([x - 0.28 * s, 1.98, z + 0.16], [x - 0.57 * s, 1.94, z + 0.2], 0.046, slate, 19, 0.003);
    }
    for (let i = 0; i < 5; i++) {
      const w = 6.29 - i * 0.56;
      for (const s of signs) chime(m, s * (w * 0.5 + 0.94), 2.51 + 1.54 * i, w * 0.425 + 1.12, 0.47);
    }
    for (const x of [-3.17, 3.17]) lion(m, x, 1.09, 3.5);
    crowd(m, 1.09, 2.61, 3.91);
  },
  'cn-huaian': (m) => {
    for (const x of [-1.18, 1.18]) {
      chime(m, x, 2.83, 1.45, 0.37);
      chime(m, x, 3.77, 1.36, 0.31);
    }
    crowd(m, 0.56, -0.74, 1.16);
    for (const x of [-0.84, 0.84]) lion(m, x, 0.32, 1.63, 0.49);
  },
  'cn-changsha': (m) => {
    for (const x of [-11.76, -6.16, 6.16, 11.76]) pennant(m, x, 2.43, 0.012 * x * x + 1.92, 1.72, brick);
    for (const s of signs) chime(m, s * 2.2, 5.52, 1.61, 0.58);
  },
  'cn-dalian': (m) => {
    for (const s of signs) {
      for (let j = 1; j <= 6; j++)
        trace(
          m,
          line(21, (t) => [
            s * t * 7.42,
            0.69 + 0.34 * t + 2.86 * t ** 4 + 0.091 * t * (j * 0.46 - 1.63),
            j * 0.46 - 1.63,
          ]),
          0.018,
          brass,
          19,
          false,
        );
      bench(m, 4.31 * s, 0.44, 4.37);
    }
    crowd(m, 0.44, -2.2, 4.35);
  },
  'cn-fuzhou': (m) => {
    for (const x of [-3.42, 3.42]) {
      lanternPost(m, x, 0.19, 2.63, 1.66);
      bench(m, x, 0.19, 3.94);
    }
    for (let i = 0; i < 7; i++) chime(m, 0, 1.56 + i * 0.88, 2.3 - 0.139 * i, 0.26);
  },
  'cn-guiyang': (m) => {
    // Paired silver ribbons climb in opposite directions along the fluted glazing.
    for (const s of signs)
      for (let j = 0; j < 6; j++) {
        trace(
          m,
          line(36, (t) => {
            const u = tau * (j / 6 + s * (0.047 * Math.sin(t * Math.PI * 2)));
            const r = (4.02 - 0.73 * t * t) * (1 - 0.069 * Math.cos(4 * u));
            return [s * 5.22 + r * Math.cos(u), 1.83 + 30.63 * t, r * Math.sin(u)];
          }),
          0.059,
          steel,
          27,
          false,
        );
      }
    for (const s of signs) {
      for (let i = 0; i < 7; i++)
        trace(
          m,
          line(31, (t) => {
            const r = 3.91 - 0.73 * t * t,
              u = tau * (0.14 + i * 0.039);
            return [
              s * 5.22 + r * (1 - 0.069 * Math.cos(4 * u)) * Math.cos(u),
              1.48 + 31 * t,
              r * (1 - 0.069 * Math.cos(4 * u)) * Math.sin(u),
            ];
          }),
          0.032,
          steel,
          19,
          false,
        );
    }
    canopy(m, 0, 1.8, 3.79, 2.84);
    crowd(m, 1.8, 0, 4.41);
  },
  'cn-haikou': (m) => {
    for (const s of signs) for (let j = -9; j <= 9; j++) pierLamp(m, s * 1.63, 2.17, j * 2.39, 0.63);
    for (const z of [-12.6, 12.6]) for (const s of signs) m.beam([s * 1.66, 5.26, z], [0, 10.57, z], 0.052, steel, 19);
  },
  'cn-jinan': (m) => {
    for (let j = 0; j < 4; j++)
      for (const s of signs) chime(m, s * (3.42 - j * 0.37), 2.42 + j * 1.42, 2.64 - 0.26 * j, 0.42);
    for (const x of [-2.02, 2.02]) lion(m, x, 0.61, 3.24);
    crowd(m, 0.61, -0.41, 5.05);
  },
  'cn-kunming': (m) => {
    for (const s of signs) {
      lion(m, s * 2.31, 0.32, 1.95);
      lanternPost(m, s * 6.4, 0.32, 2.67, 1.96);
      bench(m, 6.39 * s, 0.32, 4.1);
    }
    crowd(m, 0.32, 1.61, 2.58);
  },
  'cn-lanzhou': (m) => {
    for (const s of signs)
      for (let j = 0; j <= 5; j++) {
        const z = -11.35 + 4.54 * j;
        pierLamp(m, s * 0.87, 1.04, z, 1.21);
        for (const y of [1.23, 1.48, 1.73]) m.box(s * 0.861, y, z, 0.045, 0.067, 0.16, brass, 19);
      }
  },
  'cn-lhasa': (m) => {
    const dyes = [azure, ivory, brick, jade, ochre];
    for (let j = 0; j < 4; j++) {
      const x = (j - 2) * 2.63;
      const cord = (t: number): [number, number, number] => [x + t * 2.63, 13.66 - 0.35 * Math.sin(t * Math.PI), 2.16];
      trace(m, line(14, cord), 0.016, wood, 0, false);
      for (let k = 0; k < 10; k++) {
        const [a, b, c] = cord(0.05 + 0.1 * k);
        m.box(a, b - 0.26, c, 0.198, 0.26, 0.021, dyes[(j + k) % 5], 28);
      }
    }
    for (let j = -2; j <= 2; j++) pennant(m, j * 2.63, 12.8, 2.12, 1.08, [ochre, brick, ivory, jade, azure][j + 2]);
  },
  'cn-nanchang': (m) => {
    for (const s of signs) {
      chime(m, s * 9.51, 2.51, 2.41, 0.62);
      lion(m, s * 4.97, 1.96, 4.03);
      for (let j = 0; j < 4; j++) lanternPost(m, s * (3 + j * 1.26), 0.25, 6.38, 1.09);
    }
    crowd(m, 0.26, -0.34, 7.16);
  },
  'cn-nanning': (m) => {
    for (let j = 0; j < 12; j++) {
      const t = (j * tau) / 12;
      trace(
        m,
        line(19, (u) => {
          const b = 0.8 + 0.2 * u,
            r = 4.17 + 0.42 * Math.sin(b * 3.6) - 0.89 * b ** 3;
          return [r * Math.cos(t), 2.25 + 36 * b + b ** 6 * (1.21 * Math.cos(t) + 0.57), r * 0.83 * Math.sin(t)];
        }),
        0.044,
        brass,
        19,
        false,
      );
    }
    canopy(m, 0, 0.24, 5.63, 4.51);
    crowd(m, 0.24, 1.23, 6.27);
  },
  'cn-ningbo': (m) => {
    // Narrow metallic spandrels follow the exact corner facets of the shaft.
    for (const y of [9, 17, 25, 33, 38]) {
      const t = (y - 2.5) / 37.96;
      for (const dy of [-0.12, 0.12])
        trace(
          m,
          line(64, (v) => {
            const a = tau * v,
              r = (4.61 - 0.36 * t - 0.94 * t ** 5) * (1 - 0.071 * Math.cos(a * 4) * Math.cos(t * 2.1));
            return [r * Math.cos(a), y + dy, r * Math.sin(a)];
          }),
          0.051,
          steel,
          dy > 0 ? 27 : 19,
          false,
        );
    }
    for (let j = 0; j < 8; j++) {
      const t = (tau * j) / 8;
      trace(
        m,
        line(17, (u) => {
          const b = 0.79 + u * 0.21,
            r = (4.62 - 0.36 * b - 0.94 * b ** 5) * (1 - 0.071 * Math.cos(t * 4) * Math.cos(b * 2.1));
          return [r * Math.cos(t), 2.5 + 37.96 * b, r * Math.sin(t)];
        }),
        0.044,
        steel,
        19,
        false,
      );
    }
    canopy(m, -0.28, 0.24, -5.56, 5.31);
  },
  'cn-shenyang': (m) => {
    for (const s of signs) {
      lion(m, 2.24 * s, 0.93, 3.06);
      for (let j = 0; j < 5; j++)
        pennant(m, s * (4.36 + j * 0.23), 0.19, -5.04 + j * 3.35, 1.59, [brick, ivory, jade, ochre, azure][j]);
    }
    crowd(m, 0.19, 1.51, 6.71);
  },
  'cn-shijiazhuang': (m) => {
    for (const [h, r, n] of [
      [6, 3.21, 36],
      [16.6, 2.32, 28],
      [19.3, 1.4, 16],
    ]) {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        m.beam(
          [r * Math.cos(a), h, r * Math.sin(a)],
          [0.93 * r * Math.cos(a), h + 0.87, 0.93 * r * Math.sin(a)],
          0.04,
          steel,
          19,
        );
      }
      m.lathe(
        0,
        0,
        [
          [h + 0.84, r * 0.95],
          [h + 0.94, r * 0.95],
          [h + 0.95, 0.83 * r],
        ],
        brass,
        27,
        n,
      );
    }
    for (let j = 0; j < 4; j++) {
      const t = (tau * j) / 4 + 0.785;
      for (let i = 1; i <= 6; i++) {
        const r = 0.56 + 4.5 * (1 - i / 20) ** 2;
        m.lamp(Math.cos(t) * r, 0.94 + i * 0.85, Math.sin(t) * r, 0.074);
      }
    }
    canopy(m, 0, 0.24, -5.02, 3.71);
    crowd(m, 0.24, -1, -5.46);
  },
  'cn-suzhou': (m) => {
    for (const s of signs)
      for (const z of [-7.4, -3.2, 2.31, 6.27]) {
        lanternPost(m, s * 5.39, 0.81, z, 1.27);
        chime(m, s * 5.39, 1.81, z + 0.14, 0.23);
      }
    crowd(m, 0.81, -5.81, -2.42);
  },
  'cn-taiyuan': (m) => {
    for (const s of signs) {
      for (let j = 0; j < 12; j++) chime(m, s * 4.4, 1.21 + j * 0.57, 1.68 - j * 0.058, 0.21);
      bench(m, s * 2.17, 0.2, 2.78);
    }
    crowd(m, 0.2, -0.52, 0.33);
  },
  'cn-urumqi': (m) => {
    for (const s of signs) {
      stall(m, s * 3.24, 4.11, s < 0 ? jade : brick);
      stall(m, s * 4.73, 4.11, ochre);
      lanternPost(m, 2.48 * s, 0.19, 3.02, 1.79);
    }
    crowd(m, 0.2, 2.21, 5.14);
  },
  'cn-xiamen': (m) => {
    const a = new Atelier(m);
    for (const s of signs)
      for (const k of signs)
        trace(
          m,
          line(37, (t) => [
            s * (3.99 + t * t * 3.46),
            0.21 + 29.9 * t - 2.9 * t ** 5,
            5.55 * s + k * (2.45 - 0.86 * t),
          ]),
          0.046,
          steel,
          19,
          false,
        );
    a.walk(-0.46, -0.94, 8, 6, false, 'palm');
  },
  'cn-zhengzhou': (m) => {
    const a = new Atelier(m);
    for (let j = 0; j < 8; j++) {
      const t = (tau * j) / 8;
      trace(
        m,
        line(33, (u) => {
          const r = 2.53 + 1.42 * Math.sin(0.47 + u * 2.96) - 0.23 * u;
          return [r * Math.cos(t), 0.24 + u * 27.36, r * Math.sin(t)];
        }),
        0.042,
        brass,
        19,
        false,
      );
    }
    a.pool(-4.27, -3.74, 1.37, 0.92);
    bench(m, -2.14, 0.24, -5.71);
  },
  'mo-macau': (m) => {
    for (let j = 0; j < 32; j++) {
      const t = (tau * j) / 32;
      m.beam(
        [Math.cos(t) * 2.77, 20.68, Math.sin(t) * 2.77],
        [Math.cos(t) * 2.53, 22.16, Math.sin(t) * 2.53],
        0.028,
        steel,
        19,
      );
    }
    canopy(m, 0, 0.24, 3.54, 4.02);
    crowd(m, 0.24, 1.11, 4);
  },
  'cn-zhuhai': (m) => {
    for (let j = -4; j <= 4; j++) pierLamp(m, j * 2.39, 1.12, 6.32 - 0.15 * j * j, 0.66);
    bench(m, 0.24, 1.12, 4.46);
    crowd(m, 1.12, -2.2, 4.87);
  },
  'cn-wuxi': (m) => {
    for (const s of signs)
      for (let j = -2; j <= 2; j++) {
        const z = j * 3.14;
        lanternPost(m, 2.09 * s, 0.37, z, 1.24);
        chime(m, 2.09 * s, 1.43, z + 0.18, 0.26);
      }
  },
  'cn-quanzhou': (m) => {
    for (const s of signs) {
      lion(m, 2.11 * s, 0.21, -1.73);
      lanternPost(m, 3.17 * s, 0.2, 2.81, 1.78);
      bench(m, 3 * s, 0.2, 4.37);
    }
    crowd(m, 0.21, -0.86, 3.76);
  },
  'tw-kaohsiung': (m) => {
    for (const s of signs)
      for (const k of signs) {
        for (let j = 0; j < 8; j++) {
          const x = s * (1.92 + 0.48 * j);
          const base = 14.1 - Math.max(0, Math.abs(x) - 2) * 0.98;
          m.beam([x, base, k * 3.49], [x + 0.41 * s, base - 0.41, k * 3.49], 0.076, steel, 27);
        }
        for (let j = 1; j < 8; j++) m.box(4 * s, 2.16 + j * 1.49, 3.46 * k, 4.23, 0.053, 0.091, steel, 19);
      }
    for (const s of signs)
      for (let j = 0; j < 12; j++) {
        const x = s * (2.13 + 0.34 * j);
        m.box(x, 2.14, 3.41, 0.054, 15.76, 0.154, steel, 19);
        m.box(x, 2.14, -3.41, 0.054, 15.76, 0.154, steel, 19);
      }
    canopy(m, 0.04, 0.24, 4.94, 6.08);
    crowd(m, 0.24, -0.9, 5.31);
  },
  'cn-foshan': (m) => {
    for (const s of signs) {
      lion(m, s * 2.29, 0.71, 2.95);
      chime(m, 4.97 * s, 3.03, 3.16, 0.58);
      lanternPost(m, 4.83 * s, 0.2, 4.59, 1.67);
    }
    crowd(m, 0.2, 1.32, 4.47);
  },
};
