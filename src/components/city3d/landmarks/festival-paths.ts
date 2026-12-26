import { type DistrictModel, type V, tau, signs } from './district-kit';
import { line } from './atelier';
import { trace } from './places';
import type { DistrictFinish } from './district-material';
import { festivalTours } from '../../../lib/festival-tours';
import { districts } from '../districts';

type Light = (p: V, color: number, size: number) => void;
type Tools = {
  fir: (m: DistrictModel, light: Light, x: number, z: number, h: number, snow: boolean, base: number, narrow?: boolean) => void;
  swag: (m: DistrictModel, light: Light, a: V, b: V, sag: number, c: number, size: number) => void;
  star: (m: DistrictModel, p: V, r: number, yaw: number, light: Light) => void;
  snowfall: (light: Light, width: number, depth: number, n: number) => void;
  frost: DistrictFinish;
};
const candle = 0xffb44f,
  blue = 0x79c7eb,
  ruby = 0xf87158;

function ornaments(m: DistrictModel, light: Light, tools: Tools, snow: boolean, narrow: boolean) {
  const curve = (path: V[], color = candle) => {
    trace(m, path, 0.014, 0x795338, 19, false);
    for (const p of path) light(p, color, 0.184);
  };
  const ray = (a: V, b: V, c = candle) =>
    curve(
      line(32, (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]),
      c,
    );
  const ring = (x: number, y: number, z: number, r: number, c = candle, aspect = 1) =>
    curve(
      line(40, (t) => [x + r * Math.cos(t * tau), y, z + aspect * r * Math.sin(t * tau)]),
      c,
    );
  const crown = (x: number, y: number, z: number, r: number, n: number, h: number) =>
    curve(
      line(n * 7, (t) => [
        x + r * Math.cos(t * tau),
        y + h * (0.5 + 0.5 * Math.cos(n * t * tau)),
        z + r * Math.sin(t * tau),
      ]),
    );
  const tree = (x: number, z: number, h: number, base = 0.24, compact = false) => {
    if (compact) {
      let points=0;
      const add:Light=(...args)=>{points++;light(...args)};
      m.measureFir(x,z,base,h*1.103+.31,()=>{
        // Lhasa's palace is already a large mesh. Build the snow-laden branches
        // as fluted strips and leave the warm string as a single point batch.
        m.lathe(
          x,
          z,
          [
            [base, 0.14],
            [base + h, 0.04],
          ],
          0x765043,
        );
        for (let j = 0; j < 10; j++) {
          const r = h * (0.29 - 0.024 * j),
            y = base + h * (0.07 + 0.084 * j);
          m.lathe(
            x,
            z,
            [
              [y, r, 0.075],
              [y + 0.11, r * 0.96, 0.076],
              [y + h * 0.26, 0],
            ],
            0x24584f,
            4,
            9,
            3,
          );
          m.lathe(
            x,
            z,
            [
              [y + 0.11, r * 0.97, 0.076],
              [y + 0.16, r * 0.92, 0.076],
            ],
            0xc0d4e2,
            0,
            9,
            3,
          );
          for (const p of line(26, (t) => [
            x + (r + 0.09) * Math.cos(t * tau),
            y + 0.07,
            z + (r + 0.09) * Math.sin(t * tau),
          ]))
            add(p, candle, h * 0.055);
        }
        tools.star(m, [x, base + h * 1.103, z], 0.31, 0.12, add);
      },()=>points);
      return;
    }
    tools.fir(m, light, x, z, h, snow, base, narrow);
  };
  const star = (x: number, y: number, z: number, r: number) => tools.star(m, [x, y, z], r, 0.05, light);
  const drape = (x: number, y: number, z: number, w: number, n: number, c = candle) => {
    for (let i = 0; i < n; i++) {
      const u = x + w * (i / n - 0.5);
      tools.swag(m, light, [u, y, z], [u + w / n, y, z], Math.min(0.37, (w / n) * 0.22), c, 0.151);
    }
  };
  const vault = (x: number, y: number, z: number, w: number, h: number, c = candle) =>
    curve(
      line(36, (t) => [x - 0.5 * w * Math.cos(t * Math.PI), y + h * Math.sin(t * Math.PI), z]),
      c,
    );
  const petal = (x: number, y: number, z: number, r: number, n: number) =>
    curve(
      line(9 * n, (t) => {
        const a = tau * t,
          b = r * (0.71 + 0.29 * Math.cos(n * a));
        return [x + Math.sin(a) * b, y + Math.cos(a) * b, z];
      }),
    );
  return { curve, ray, ring, crown, tree, star, drape, vault, petal };
}

// Hand-drawn paths in local space. They register to the eaves, cable stays and
// roof sections above the actual openings, never to a procedural lot index.
const routes: Record<string, (kit: ReturnType<typeof ornaments>) => void> = {
  'my-penang': ({ tree, drape, ring, crown }) => {
    tree(6.94, -4.3, 5.7315);
    ring(0, 24.55, 0, 1.75);
    crown(0, 23.1, 0, 2, 12, 1.2);
    drape(-1, 1.28, 4.4, 11, 9);
  },
  'my-johor-bahru': ({ tree, drape, ring }) => {
    tree(1.395, 4.095, 1.7777, 0.282);
    drape(0, 1.58, 1.53, 6.5, 9);
    for (const x of [-3.55, 3.55]) ring(x, 3.34, 1.2, 0.72, blue);
  },
  'my-malacca': ({ tree, drape, ring, petal }) => {
    tree(-1.035, 1.8, 1.4068);
    ring(0.42, 0.45, 2, 1);
    petal(-1.64, 2.25, 1.56, 0.37, 8);
    drape(-3.63, 1.97, -0.68, 5, 5);
  },
  'cn-guilin': ({ tree, ring, ray }) => {
    tree(-3.9, 4.534, 1.3718, 0.282);
    for (let j = 0; j < 5; j++) {
      ring(1.4, 1 + j * 0.66, 0.15, 1 - j * 0.083);
      ring(-1.76, 0.93 + j * 0.49, -1.38, 0.98 - j * 0.091, blue);
    }
    ray([-1.8, 0.73, -0.3], [1.2, 0.74, -0.3]);
  },
  'cn-hefei': ({ tree, ray, crown }) => {
    tree(9.09, -3.645, 7.9815);
    for (const s of signs) ray([s * 1.64, 1, 3.65], [s * 0.86, 34, 2.04], blue);
    crown(0, 32, 0, 2.86, 8, 2);
  },
  'cn-hohhot': ({ tree, drape, star }) => {
    tree(-1.04, 3.445, 1.1771);
    drape(0.1, 1.87, 0.52, 6.83, 7);
    for (const s of signs) star(2.96 * s, 1.93, 1.77, 0.21);
  },
  'cn-xining': ({ tree, drape, ring, crown }) => {
    tree(2.665, 0.845, 1.5111);
    ring(-0.82, 0.47, 0.94, 2.69, blue);
    crown(-0.82, 0.42, 0.94, 1.83, 10, 2.94);
    drape(-2, 1.59, -2.47, 8, 9);
  },
  'cn-yinchuan': ({ tree, drape, star }) => {
    tree(0.405, 4.095, 1.4852, 0.282);
    drape(0, 2.82, 1.97, 7.8, 5);
    drape(0, 1.51, 1.14, 5.51, 3);
    star(0, 4.2, 0, 0.45);
  },
  'eg-cairo': ({ tree, ring, petal, crown }) => {
    tree(2.835, -5.445, 4.5018);
    crown(0, 15, 0, 1.38, 14, 2);
    ring(0, 16.98, 0, 1.19, blue);
    petal(-3, 0.62, 3.15, 0.81, 6);
  },
  'gh-accra': ({ tree, drape, petal }) => {
    tree(-1.485, 1.935, 1.143);
    drape(0, 2.57, 0.94, 4.94, 3);
    for (const x of [-1.59, 1.59]) petal(x, 1.46, 0.88, 0.44, 5);
  },
  'ke-nairobi': ({ tree, ring, crown }) => {
    tree(4.545, 0.585, 3.2638);
    ring(-4.44, 1.38, 1.28, 2.23);
    crown(0, 8.92, 0, 2.49, 14, 0.95);
  },
  'nz-auckland': ({ tree, ring, ray, star }) => {
    tree(6.095, 1.143, 6.3017);
    ring(0, 17.56, 0, 2.64, blue);
    ring(0, 22.08, 0, 1.67);
    ray([0, 22.5, 0.61], [0, 32.7, 0.16]);
    star(0, 32.85, 0, 0.62);
  },
  'pe-lima': ({ tree, drape, ring, star }) => {
    tree(-1.36, 2.63, 2.3081);
    for (const s of signs) star(s * 2.88, 6.21, 0.64, 0.33);
    drape(0, 2.78, 1.7, 3.55, 5);
    ring(-2.5, 0.49, 4.44, 1.46);
  },
  'jp-fukuoka': ({ tree, ray, star }) => {
    tree(3.7, 1.1, 5.2288);
    for (let j = 0; j < 3; j++) {
      const t = (tau * (j + 0.5)) / 3;
      ray([2.1 * Math.cos(t), 1, 2.1 * Math.sin(t)], [2.1 * Math.cos(t), 15.92, 2.1 * Math.sin(t)], blue);
    }
    star(0, 23.6, 0, 0.69);
  },
  'th-phuket': ({ tree, drape, petal }) => {
    tree(-0.225, 2.88, 0.9142, 0.282);
    drape(-1.49, 1.83, 0.29, 8.91, 7);
    petal(3.98, 1.92, 0.34, 0.62, 6);
  },
  'vn-da-nang': ({ tree, drape, vault }) => {
    tree(0, 3.825, 1.0111, 0.282);
    vault(0, 1.89, 0.97, 6.8, 0.83);
    drape(0, 1.54, 1.39, 7, 8);
  },
  'id-bali': ({ tree, drape, petal }) => {
    tree(0.315, 3.33, 1.3644);
    for (const s of signs) petal(2.91 * s, 1.51, 2.49, 0.53, 8);
    drape(0, 0.92, 2.34, 5, 5);
  },
  'qa-doha': ({ tree, drape, ray }) => {
    tree(-0.36, 7.335, 2.0886);
    for (let j = 0; j < 4; j++) {
      const w = 8.84 - j * 1.68;
      ray([-w / 2, 1.45 + j * 1.17, w * 0.4], [w / 2, 1.45 + j * 1.17, w * 0.4]);
    }
    drape(0, 1.91, 4.07, 4, 5);
  },
  'us-washington': ({ tree, drape, ring, star }) => {
    tree(-3.645, 2.25, 3.1854);
    for (const x of [-7.4, 0, 7.4]) drape(x, 2.81, 3.01, 4.97, 7);
    ring(0, 4.55, -0.19, 2.29);
    star(0, 8.92, -0.19, 0.57);
  },
  'us-miami': ({ tree, ring, crown }) => {
    tree(4.598, -0.76, 6.572);
    crown(0.36, 22, -0.9, 2.98, 8, 2.24);
    ring(-6, 16, -2, 2.24, blue);
    ring(6.91, 19, -3.5, 2.52);
  },
  'us-las-vegas': ({ tree, ring, ray, star }) => {
    tree(8.145, -2.115, 7.0932);
    ring(0, 22.55, 0, 3.56);
    ring(0, 24.31, 0, 3.41, ruby);
    star(0, 35.2, 0, 0.85);
    ray([0, 26, 0.84], [0, 34, 0.14]);
  },
  'us-atlanta': ({ tree, drape, ring, petal }) => {
    tree(0.675, 2.925, 1.5978);
    drape(0, 1.65, 1.24, 6, 5);
    petal(-2.51, 3.73, 2.89, 0.61, 5);
    ring(3.09, 3.83, 0.67, 0.71);
  },
  'us-san-diego': ({ tree, drape, star }) => {
    tree(-1.26, 3.15, 1.2528);
    drape(0, 2.57, 2.33, 4.44, 2);
    star(0, 2.69, 2.36, 0.5);
    drape(-1.2, 2.1, -0.08, 10, 6);
  },
  'cn-sanya': ({ tree, ring, star }) => {
    tree(3.619, -3.316, 4.7804);
    for (let j = -2; j <= 2; j++) {
      const z = -1.85 + 0.53 * j * j,
        h = 10.48 - 0.79 * Math.abs(j);
      star(j * 5.26, h + 0.31, z, 0.43);
      ring(j * 5.26, h * 0.71, z, 2.28, j % 2 ? blue : candle, 0.74);
    }
  },
  'cn-yangzhou': ({ tree, drape }) => {
    tree(-3.15, 1.845, 1.5701);
    drape(0, 2.88, 1.32, 4.9, 5);
    for (const s of signs) drape(s * 5.25, 1.34, 0.48, 3.38, 3);
  },
  'cn-shaoxing': ({ tree, drape, vault }) => {
    tree(2.146, 3.534, 0.572, 0.282);
    vault(0, 0.51, 0.96, 5.58, 1.07);
    for (const x of [-4.13, 4.13]) drape(x, 1.52, 1.39, 3.21, 3);
  },
  'cn-luoyang': ({ tree, drape, star }) => {
    tree(3.645, 3.105, 2.453);
    drape(0, 3.87, 2.22, 9, 7);
    for (const s of signs) {
      star(9.65 * s, 4.99, 1.1, 0.48);
      drape(7.18 * s, 2.12, 2.78, 7, 4);
    }
  },
  'cn-dali': ({ tree, ring, star }) => {
    tree(2.475, -0.675, 2.4446);
    for (const x of [-3.68, 0, 3.68]) {
      const z = x ? 1.24 : -1.4;
      ring(x, 1.34, z, x ? 1 : 1.29);
      star(x, x ? 4.75 : 7.47, z, 0.28);
    }
  },
  'cn-yantai': ({ tree, star, crown }) => {
    tree(4.545, 0.135, 6.631);
    crown(-0.3, 27.2, 0, 2.89, 8, 4.9);
    for (const x of [-6.38, 6.38]) star(x, 14.39, -3, 0.59);
  },
  'cn-weihai': ({ tree, drape, star }) => {
    tree(-2.405, 1.885, 1.595);
    drape(0, 3.63, 1.08, 6.24, 6);
    for (let i = -3; i <= 3; i++) star(i, 3.52 - Math.cos(i) * 0.45, 1.12, 0.23);
  },
  'cn-dunhuang': ({ tree, drape }) => {
    tree(0.18, 2.61, 1.1208, 0.282);
    drape(0, 1.8, -0.47, 4.48, 3);
    for (const x of [-4.31, 4.31]) drape(x, 1.7, 1.63, 3.81, 3);
  },
  'cn-kashgar': ({ tree, drape, petal }) => {
    tree(-1.44, 2.745, 1.8413);
    for (const s of signs) {
      petal(s * 1.98, 2.27, 0.44, 0.43, 8);
      drape(s * 5.41, 0.97, 0.14, 5.81, 6);
    }
  },
  'cn-qinhuangdao': ({ tree, drape, star, vault }) => {
    tree(-2.18, -4.495, 1.9013);
    vault(2.81, 0.48, 0.56, 4.04, 0.5);
    drape(-0.76, 2.92, 0.91, 2.49, 3);
    star(-0.76, 3.94, -0.34, 0.35);
  },
  'cn-kaifeng': ({ tree, drape, ray }) => {
    tree(-0.765, 4.275, 1.6015);
    for (const s of signs) ray([s * 1.16, 0.61, 4.4], [s * 1.16, 2.06, 0.98]);
    drape(0, 3.53, 1.14, 5.7, 5);
  },
  'cn-jingdezhen': ({ tree, vault }) => {
    tree(0.606, 3.591, 1.3838);
    vault(-4, 0.26, 1.94, 2.36, 1.61);
    vault(-1.41, 0.26, 3.98, 2.36, 2.48);
    vault(1.1, 0.26, 1.79, 2.36, 2.14);
    vault(3.73, 0.26, 3.46, 2.36, 1.44);
  },
  'cn-beihai': ({ tree, drape, petal }) => {
    tree(2.025, 0.855, 1.0932);
    drape(-2.52, 1.45, -0.02, 7.04, 6);
    drape(3.77, 2.08, 0.58, 4.79, 4);
    petal(3.77, 1.66, 0.64, 0.44, 6);
  },
  'cn-zhangye': ({ tree, ring, star }) => {
    tree(1.215, -0.495, 1.3718);
    for (let i = 0; i < 9; i++) ring(-0.53, 0.47 + i * 0.395, 0, 1.09 - i * 0.053);
    star(-0.53, 4.38, 0, 0.27);
  },
  'cn-chengde': ({ tree, drape }) => {
    tree(-2.745, 2.7, 1.5867);
    for (const [y, w, z] of [
      [1.55, 5.65, 2.29],
      [3.36, 4.32, 1.97],
      [4.45, 3.03, 1.42],
    ])
      drape(0, y, z, w, 5);
  },
  'cn-datong': ({ tree, drape, star }) => {
    tree(-1.215, 1.845, 1.5111);
    drape(0, 2.12, 1.39, 8.06, 9);
    for (const x of [-2.61, 2.61]) star(x, 1.92, 2.48, 0.24);
  },
  'tw-taichung': ({ tree, ring, crown }) => {
    tree(-7.33, 1.23, 0.8155, 0.125);
    for (const x of [-1.41, 1.41]) {
      crown(x, 1.37, 0, 1.23, 8, 0.64);
      ring(x, 0.62, 0, 1.22, blue);
    }
  },
  'uz-samarkand': ({ tree, drape, ring, petal }) => {
    tree(3.14, 3.89, 2.1817);
    for (const s of signs) {
      petal(3.69 * s, 3.1, 0.07, 0.72, 8);
      ring(3.69 * s, 4.32, -2, 1.63, blue);
    }
    drape(0, 4.88, 0.27, 3.47, 3);
  },
  'au-perth': ({ tree, ray, star, vault }) => {
    tree(-1.395, -3.825, 2.7795, 0.46);
    for (const s of signs) ray([1.54 * s, 0.48, 1.7], [0.14 * s, 7.88, 0.07]);
    star(0, 8.41, 0, 0.46);
    vault(-3.94, 0.49, -0.31, 5.1, 0.84);
  },
  'mn-ulaanbaatar': ({ tree, drape, ring, petal }) => {
    tree(2.07, 2.475, 2.3109);
    drape(0, 3.31, 0.91, 6.12, 7);
    for (const s of signs) petal(6.51 * s, 2.99, 0.68, 0.49, 6);
    ring(0, 3.88, -1.36, 1.51, blue);
  },
  'kz-almaty': ({ tree, star, petal, crown }) => {
    tree(-1.935, 1.125, 1.9197);
    petal(0, 2.87, 1.88, 0.44, 6);
    crown(0, 3.91, -1.2, 1.17, 9, 1.34);
    for (const s of signs) star(s * 1.74, 4.41, 0.17, 0.29);
  },
  'lk-colombo': ({ tree, ray, star, crown }) => {
    tree(-6.885, -3.105, 7.3192);
    crown(0, 22.1, 0, 3.41, 15, 4.86);
    ray([0, 27, 0.44], [0, 35, 0.16]);
    star(0, 35.27, 0, 0.72);
  },
  'mv-male': ({ tree, drape, ring, petal }) => {
    tree(0.675, 1.575, 1.6384);
    drape(-0.63, 1.69, 1.26, 4.78, 5);
    ring(-0.63, 2.46, -1.01, 1.78);
    petal(2.81, 3.61, -0.13, 0.31, 8);
  },
  'cn-dongguan': ({ tree, ring, vault, petal }) => {
    tree(-2.44, 2.98, 0.9815);
    vault(0.42, 0.47, 1.32, 3.95, 0.52);
    petal(-3.64, 2.01, 0.69, 0.48, 5);
    ring(0.07, 0.54, 1, 1.82);
  },
  'cn-shantou': ({ tree, drape, crown }) => {
    tree(-1.517, -0.257, 1.5037);
    crown(0, 2.03, 1, 1.63, 8, 0.83);
    drape(-4, 2.26, -0.69, 6.55, 5);
    drape(3.71, 2.57, -0.96, 5.82, 4);
  },
  'cn-jiujiang': ({ tree, drape, star, vault }) => {
    tree(0.376, 1.838, 1.143, 0.494);
    vault(3, 0.47, 0.81, 5.39, 0.94);
    star(3, 1.54, 0.87, 0.28);
    drape(-1, 1.86, 0.89, 4.4, 5);
  },
  'cn-yichang': ({ tree, drape, ray, star }) => {
    tree(7.515, -1.755, 6.524);
    for (const s of signs) ray([s * 2 - 0.4, 3, 2.47], [s * 1.56 - 0.4, 23.9, 2], blue);
    drape(0, 1.8, 3.61, 9, 8);
    star(-0.4, 24.36, 0, 0.65);
  },
  'cn-zunyi': ({ tree, drape, star }) => {
    tree(-0.27, 3.015, 0.9354, 0.282);
    drape(0.07, 1.98, 0.98, 5.45, 9);
    drape(0.07, 1.12, 0.98, 5.45, 9, ruby);
    star(0.07, 2.58, -0.74, 0.32);
  },
  'cn-jiayuguan': ({ tree, drape, star }) => {
    tree(1.26, 2.475, 2.1162);
    drape(0, 2.86, 1.99, 5.74, 5);
    for (const s of signs) {
      star(s * 6.71, 3.86, 0, 0.34);
      drape(s * 4.5, 1.98, 1.08, 6.97, 4);
    }
  },
  'cn-turpan': ({ tree, ring, petal }) => {
    tree(1.43, 1.235, 1.619);
    for (const y of [0.9, 1.88, 2.86, 3.84]) ring(-1.74, y, 0, 1.17 - y * 0.15);
    petal(1.71, 2.11, 0.47, 0.37, 8);
  },
  'cn-taian': ({ tree, drape, ray, star }) => {
    tree(-0.585, 3.825, 1.3044, 0.282);
    drape(0.12, 2.16, 1.36, 7.91, 9);
    ray([-2.02, 3.27, -1], [2.26, 3.27, -1]);
    for (const s of signs) star(s * 4.83, 2.58, 0.47, 0.29);
  },
  'cn-zhenjiang': ({ tree, drape, ring }) => {
    tree(0.675, 2.295, 1.2565);
    ring(0, 2.16, -0.59, 0.56);
    drape(0, 1.8, 0.14, 2.19, 2);
    for (const s of signs) drape(s * 3.44, 1.51, 0.68, 3.79, 4);
  },
  'kh-siem-reap': ({ tree, drape, ring, star }) => {
    tree(-0.765, 5.94, 2.1107);
    for (const s of signs) for (const k of signs) ring(3.28 * s, 3.11, 1.77 * k, 1.19);
    drape(0, 1.26, 5.02, 14, 19);
    star(0, 6.95, 0, 0.42);
  },
  'mm-yangon': ({ tree, ring, star, crown }) => {
    tree(0.675, 4.815, 2.4059);
    crown(0, 1.93, 0, 3.01, 16, 1.17);
    ring(0, 6.29, 0, 0.99);
    star(0, 10.3, 0, 0.51);
  },
  'us-dallas': ({ tree, ring, petal }) => {
    tree(-0.675, 3.825, 1.7279, 0.282);
    petal(-1, 3.26, 1.28, 0.48, 6);
    for (const x of [-4.16, 2.16]) ring(x, 3.16, 0.61, 0.74);
  },
  'us-austin': ({ tree, drape, ring, star }) => {
    tree(3.332, 2.004, 3.0286);
    star(0, 9.37, -0.61, 0.68);
    ring(0, 4.86, -0.61, 2.12);
    drape(0, 3.25, 2.52, 4.8, 5);
    ring(-3.52, 0.49, 3.36, 1.45, blue);
  },
  'us-san-antonio': ({ tree, drape, curve }) => {
    tree(-1.04, 1.105, 0.8054);
    curve(
      line(43, (t) => [
        3.84 * (t - 0.5),
        1.57 + 0.09 * Math.cos(4 * tau * t) + 0.49 * Math.exp(-((t - 0.5) ** 2) * 23),
        0.59,
      ]),
      candle,
    );
    drape(-3.84, 0.99, 0.26, 4, 6);
  },
  'us-phoenix': ({ tree, drape, vault }) => {
    tree(0.286, 10.905, 2.6956);
    for (const x of [-5.36, 5.36]) vault(x, 3.93, 6.47, 9.6, 2.41);
    drape(0, 2.58, 7, 18, 14);
  },
  'us-portland': ({ tree, drape, ring }) => {
    tree(-2.115, 0.945, 1.7113);
    drape(0.21, 2.53, -0.47, 5.59, 6);
    drape(4.33, 2.05, 1.83, 3.68, 4);
    ring(2.01, 0.45, 3.52, 1.26);
  },
  'us-minneapolis': ({ tree, ray, star }) => {
    tree(-2.149, 6.137, 4.2103);
    ray([-9.11, 5.21, 5.22], [-3.7, 9.32, 5.22], blue);
    ray([-3.7, 9.32, 5.22], [10.34, 4.12, 5.22]);
    star(-3.7, 9.53, 5, 0.7);
  },
  'us-detroit': ({ tree, ring, crown }) => {
    tree(-8.37, -4.185, 7.2076);
    for (const x of [-4.03, 4.03]) for (const z of [-3.38, 3.38]) ring(x, 15.38, z, 2.04, blue);
    crown(0, 21.22, 0, 3, 16, 1.27);
  },
  'us-nashville': ({ tree, drape, ray, petal }) => {
    tree(2.16, 1.62, 1.1448);
    petal(-1.41, 1.76, 0.79, 0.53, 6);
    ray([-1.2, 2.12, 0.43], [-0.61, 3.17, 0.43]);
    drape(-0.65, 2.26, 0.07, 10.82, 7);
  },
  'us-orlando': ({ tree, ring, star, crown }) => {
    tree(10.95, -2.59, 1.9188, 0);
    ring(-0.3, 0.49, 0.31, 3, blue);
    crown(-0.3, 1.28, 0.31, 1.54, 12, 2.61);
    star(-0.3, 4.06, 0.31, 0.4);
  },
  'us-salt-lake-city': ({ tree, ring, star, crown }) => {
    tree(2.762, -0.945, 2.0535);
    for (const x of [-1.76, 0, 1.76]) {
      star(x, x ? 6.13 : 7.11, 2.4, 0.28);
      crown(x, x ? 4.16 : 4.8, 2.4, 0.84, 4, 1.43);
    }
    ring(3.91, 0.49, 2.33, 1.28, blue);
  },
  'us-pittsburgh': ({ tree, drape, ray, star }) => {
    tree(-3.375, -6.345, 5.3773);
    for (const s of signs) {
      ray([s * 1.57, 8.73, 1.59], [s * 1.57, 13.5, 1.59]);
      star(s * 0.72, 17.41, 0.65, 0.31);
    }
    drape(0, 2.13, 3.8, 4.64, 5);
  },
  'us-kansas-city': ({ tree, ring, vault }) => {
    tree(1.17, 5.985, 2.4723, 0.282);
    vault(-3.64, 1.24, 2.39, 6.93, 2.93);
    vault(3.64, 1.24, 2.39, 6.93, 2.57, blue);
    ring(-8, 0.49, 2.44, 1.52);
  },
  'us-charlotte': ({ tree, ring, star, crown }) => {
    tree(2.88, -6.345, 5.5701);
    crown(0, 21.16, 0, 2.72, 8, 5.36);
    star(0, 26.74, 0, 0.81);
    ring(3.66, 0.46, 3.6, 1.41, blue);
  },
  'us-cleveland': ({ tree, ring, ray, star }) => {
    tree(-2.97, 1.035, 1.9613);
    for (const s of signs) ray([s * 3.17 + 0.41, 0.37, 4.93], [0.41, 4.4, 1.41], blue);
    star(0.41, 4.68, 1.41, 0.44);
    ring(5.56, 2.49, -0.24, 1.7);
  },
  'us-san-jose': ({ tree, ring, petal }) => {
    tree(2.655, 2.115, 1.5212);
    ring(-2.37, 2.89, 0.38, 1.97, blue);
    petal(-2.37, 1.87, 2.34, 0.71, 8);
    ring(4.37, 0.44, 2.76, 1.46);
  },
  'us-sacramento': ({ tree, drape, ring, petal }) => {
    tree(-2.917, 1.828, 2.4207);
    ring(0, 4.31, -0.38, 1.58);
    for (const s of signs) drape(5.68 * s, 2.68, 2.13, 2.67, 3);
    petal(0, 3.24, 2.52, 0.39, 6);
  },
  'us-anchorage': ({ tree, ray, vault }) => {
    tree(-1.665, 2.7, 1.6891);
    vault(-3.85, 1.89, 2.72, 3.73, 1.96, blue);
    for (let i = 0; i < 7; i++) ray([i - 1.13, 0.29, 3.47], [i - 1.63, 3.95, 3.51], i % 2 ? blue : candle);
  },
  'us-tampa': ({ tree, drape, star }) => {
    tree(2.716, 1.906, 2.0784);
    drape(0, 1.71, 0.77, 12.44, 15);
    for (const x of [-5.81, -2.68, 0, 2.68, 5.81]) star(x, x ? 4.93 : 5.67, -0.48, 0.29);
  },
  'gb-newcastle': ({ tree, drape, ray, star }) => {
    tree(0.52, 2.665, 1.4446);
    for (const x of [-1.68, 1.68]) star(x, 3.84, 1.17, 0.27);
    drape(0, 2.87, 1.62, 3.39, 4);
    ray([-1.92, 0.56, 3.2], [-1.92, 1.88, 1.37]);
  },
  'us-indianapolis': ({ tree, ring, ray }) => {
    tree(1.305, -6.165, 2.5886);
    ring(0, 0.52, 0, 3.88);
    for (let j = 0; j < 12; j++) {
      const t = (tau * j) / 12;
      ray([3.56 * Math.cos(t), 0.52, 3.56 * Math.sin(t)], [0, 8.83, 0], j % 2 ? candle : blue);
    }
  },
  'us-milwaukee': ({ tree, curve, vault }) => {
    tree(1.89, 6.885, 2.4659);
    for (const s of signs)
      curve(
        line(44, (t) => [
          s * (3.17 + 7.81 * Math.sin(Math.PI * t)),
          2.85 + 2.74 * Math.sin(Math.PI * t),
          -5.67 + 10.8 * t,
        ]),
        blue,
      );
    vault(-5.56, 0.52, 4, 9.78, 1.52);
  },
  'us-memphis': ({ tree, drape, petal }) => {
    tree(0.675, 1.035, 0.9594);
    drape(-2.82, 2.14, 0.78, 6.08, 4, blue);
    drape(3.77, 1.37, 0.27, 5.64, 5);
    petal(-1.97, 2.03, 1.66, 0.24, 5);
  },
  'tw-taoyuan': ({ tree, drape, star }) => {
    tree(0.78, 2.665, 1.3607);
    for (const s of signs) star(2.48 * s, 3.45, -0.54, 0.31);
    drape(0, 1.57, 2.1, 6.31, 7);
  },
  'tw-hsinchu': ({ tree, drape, ring, vault }) => {
    tree(1.935, 2.25, 1.0683);
    drape(0, 2.37, 0.94, 3.41, 4);
    vault(0, 0.68, 0.88, 1.26, 0.7);
    ring(-3.9, 0.49, 1.33, 1.43);
  },
  'tw-keelung': ({ tree, drape, star }) => {
    tree(0.9, -0.72, 1.2906, 0.282);
    drape(-0.12, 2.21, -1.19, 14, 12);
    for (const [x, z] of [
      [-2.64, 1.94],
      [2.37, 2.76],
    ]) {
      star(x, 1.71, z, 0.21);
      drape(x, 1.29, z, 1.51, 2);
    }
  },
  'tw-yilan': ({ tree, drape, ring }) => {
    tree(0.585, 2.16, 0.8948);
    drape(-0.81, 1.54, 1.56, 1.88, 3);
    drape(3.37, 0.87, -0.29, 2.33, 3);
    ring(2.33, 0.47, 2.13, 1.16, blue);
  },
  'tw-chiayi': ({ tree, drape }) => {
    tree(1.485, 1.755, 0.7721);
    drape(0, 1.94, -0.32, 10.74, 9);
    for (const x of [-2.82, 2.82]) drape(x, 1.16, 1.58, 4.26, 3, ruby);
  },
  'tw-taitung': ({ tree, drape, star, vault }) => {
    tree(-1.665, 1.89, 0.8708);
    vault(-1.88, 0.26, 0.14, 4.13, 1.94);
    drape(-0.46, 1.86, 1.56, 7.08, 3);
    for (const x of [-4, -1.64, 0.72, 3.08]) star(x, 2.28, 1.51, 0.18);
  },
  'tw-nantou': ({ tree, drape, ring, petal }) => {
    tree(2.125, 2.62, 0.9068);
    ring(0.21, 0.49, 2.48, 1.64);
    petal(0.21, 1.93, 0.68, 0.28, 6);
    drape(0, 1.83, -0.25, 9.84, 10);
  },
  'tw-miaoli': ({ tree, drape, ray, vault }) => {
    tree(1.95, 1.365, 0.8755);
    vault(-2.45, 0.26, 0.93, 4.4, 2.12);
    drape(2.21, 1.77, 0.12, 4.31, 5);
    ray([-1.48, 0.737, 2.752], [1.53, 0.737, 2.752], ruby);
  },
  'cn-jilin': ({ tree, ring, curve }) => {
    tree(0.855, -5.94, 2.7851);
    ring(0, 0.49, 0, 3.56, blue);
    for (let i = 0; i < 4; i++)
      curve(
        line(33, (v) => {
          const r = 1.35 + 0.86 * Math.sin(tau * v);
          return [r * Math.cos(i * 1.57 + v), 0.37 + v * 5.02, r * Math.sin(i * 1.57 + v)];
        }),
        candle,
      );
  },
  'cn-luzhou': ({ tree, drape, ring }) => {
    tree(1.87, -0.27, 1.2915);
    for (let j = 0; j < 7; j++) ring(0.43, 0.53 + j * 0.45, -0.53, 1.16 - j * 0.074);
    drape(-3.17, 1.39, 0.74, 2.95, 3);
  },
  'cn-wuhan': ({ tree, drape, star }) => {
    tree(1.35, 5.985, 3.1144, 0.22);
    for (let j = 0; j < 5; j++) {
      const w = 6.29 - j * 0.56;
      drape(0, 2.54 + j * 1.54, w * 0.425 + 1.21, w + 2.16, 6);
    }
    star(0, 10.17, 0, 0.49);
  },
  'cn-huaian': ({ tree, drape, star }) => {
    tree(-0.159, 2.222, 1.7841, 0.32);
    for (const [w, y] of [
      [3.3, 2.84],
      [3.01, 3.79],
      [2.72, 4.78],
    ])
      drape(0, y, w * 0.5, w, 6);
    star(0, 5.94, 0, 0.27);
  },
  'cn-changsha': ({ tree, curve, star }) => {
    tree(3.71, 3.81, 2.4474, 0.36);
    curve(
      line(90, (t) => {
        const x = 25 * (t - 0.5);
        return [x, 2.93 + 0.21 * Math.cos(x * 3.55), 0.012 * x * x + 2.57];
      }),
      candle,
    );
    for (const s of signs) star(8.28 * s, 5.82, 0.77, 0.43);
  },
  'cn-dalian': ({ tree, curve, star }) => {
    tree(-2.15, -5.32, 2.0148, 0.44);
    for (const s of signs)
      curve(
        line(46, (t) => [s * t * 7.42, 0.74 + 0.34 * t + 2.86 * t ** 4 + 0.28 * t, 3.16]),
        s < 0 ? blue : candle,
      );
    star(-7.42, 4.51, 3, 0.33);
  },
  'cn-fuzhou': ({ tree, ring, star }) => {
    tree(0.81, 4.68, 2.5415, 0.17);
    for (let i = 0; i < 7; i++) ring(0, 1.54 + i * 0.91, 0, 2.38 - i * 0.14, i % 2 ? blue : candle);
    star(0, 8.91, 0, 0.45);
  },
  'cn-guiyang': ({ tree, ring, star, crown }) => {
    tree(-3.1, -6.4, 6.2731, 0.45);
    for (const s of signs) {
      ring(s * 5.22, 32.55, 0, 3.46, blue);
      crown(s * 5.22, 30.4, 0, 3.57, 12, 2.37);
      star(s * 5.22, 33.73, 0, 0.74);
    }
  },
  'cn-haikou': ({ tree, ray, star }) => {
    tree(7.75, 31.5, 5.7196, 0.4);
    for (const z of [-12.6, 12.6])
      for (const s of signs) {
        ray([s * 1.64, 2.18, z + 12.21], [s, 12.21, z]);
        star(0.95 * s, 12.64, z, 0.39);
      }
  },
  'cn-jinan': ({ tree, drape, star }) => {
    tree(4.59, 2.565, 3.0803, 0.61);
    for (let j = 0; j < 4; j++) drape(0, 2.46 + j * 1.42, 2.72 - j * 0.26, 7.16 - j * 0.74, 5);
    star(0, 7.8, 0, 0.34);
  },
  'cn-kunming': ({ tree, drape, petal }) => {
    tree(0, -2.45, 2.4446, 0.32);
    for (const s of signs) {
      drape(4.15 * s, 2.88, 1.46, 4.96, 5);
      petal(4.15 * s, 3.76, 1.42, 0.54, s > 0 ? 6 : 8);
    }
  },
  'cn-lanzhou': ({ tree, curve }) => {
    tree(1.8, -11.02, 1.4299, 0.169);
    for (const s of signs)
      for (let j = 0; j < 5; j++)
        curve(
          line(23, (t) => [s * 0.85, 2.08 + 0.84 * Math.sin(t * Math.PI), -11.35 + 4.54 * (j + t)]),
          j % 2 ? blue : candle,
        );
  },
  'cn-lhasa': ({ tree, drape, ray }) => {
    tree(10.44, 9.67, 3.4361, 2.1, true);
    for (let i = -2; i <= 2; i++) drape(i * 2.63, 12.11, 3.92, 2.56, 3);
    ray([-5.68, 10.94, 4.19], [5.68, 10.94, 4.19]);
  },
  'cn-nanchang': ({ tree, drape, star }) => {
    tree(-3.088, 7.136, 2.7306, 0.25);
    for (const s of signs) {
      drape(s * 9.51, 2.48, 2.42, 5.14, 4);
      star(s * 9.51, 4.78, 0, 0.44);
    }
    drape(0, 1.96, 5.43, 16.5, 11);
  },
  'cn-nanning': ({ tree, curve, petal }) => {
    tree(8.328, 3.768, 7.5369, 0.208);
    curve(
      line(78, (t) => [3.33 * Math.cos(t * tau), 38.91 + 1.21 * Math.cos(t * tau), 2.81 * Math.sin(t * tau)]),
      candle,
    );
    petal(0, 34.69, 3.51, 1.31, 5);
  },
  'cn-ningbo': ({ tree, ring, star, crown }) => {
    tree(-7.412, -4.908, 7.4539);
    crown(0, 38.67, 0, 3.89, 8, 1.99);
    ring(0, 40.53, 0, 3.4, blue);
    star(0, 41.65, 0, 0.84);
  },
  'cn-shenyang': ({ tree, star, crown }) => {
    tree(-2.07, 4.725, 2.4161, 0.17);
    crown(0, 3.12, 0, 4.24, 8, 1.16);
    for (const s of signs) for (let j = 0; j < 5; j++) star(s * (4.36 + j * 0.23), 1.91, -5.04 + j * 3.35, 0.23);
  },
  'cn-shijiazhuang': ({ tree, ring, ray, star }) => {
    tree(6.16, 6.14, 6.9649);
    ring(0, 18.96, 0, 2.62, blue);
    ray([0, 21, 0.39], [0, 27.97, 0.12]);
    star(0, 28.46, 0, 0.62);
  },
  'cn-suzhou': ({ tree, curve }) => {
    tree(-5.76, 6.48, 0.9843, 0.85);
    for (const s of signs)
      for (let j = 0; j < 3; j++)
        curve(
          line(22, (t) => [
            5.39 * s,
            2.04 - 0.39 * Math.sin(t * Math.PI),
            [-7.4, -3.2, 2.31][j] + t * [4.2, 5.51, 3.96][j],
          ]),
          candle,
        );
  },
  'cn-taiyuan': ({ tree, ring, star }) => {
    tree(1.98, -0.81, 3.179, 0.17);
    for (const s of signs) {
      star(s * 4.4, s < 0 ? 9.45 : 9.17, 0, 0.37);
      for (let i = 0; i < 6; i++) ring(s * 4.4, 1.28 + i * 1.12, 0, 1.76 - i * 0.121, s < 0 ? blue : candle);
    }
  },
  'cn-urumqi': ({ tree, drape, ring, petal }) => {
    tree(1.8, 3.69, 3.3238, 0.17);
    ring(0, 7.44, 0, 1.42, blue);
    petal(0, 5.7, 1.19, 0.74, 8);
    for (const s of signs) drape(s * 3.98, 1.26, 4.61, 2.93, 4);
  },
  'cn-xiamen': ({ tree, curve, star }) => {
    tree(2.367, -0.155, 9.1301, 0.57);
    for (const s of signs) {
      curve(
        line(72, (t) => [s * (3.99 + t * t * 3.46), 0.24 + 29.9 * t - 2.9 * t ** 5, 5.55 * s + 2.54 - 0.86 * t]),
        s < 0 ? blue : candle,
      );
      star(s * 6.69, 30.32, 5.55 * s, 0.62);
    }
  },
  'cn-zhengzhou': ({ tree, ring, curve }) => {
    tree(-0.539, -5.671, 8.6624, 0.22);
    for (let j = 0; j < 3; j++)
      curve(
        line(95, (u) => {
          const t = 3.14 * u + (tau * j) / 3,
            r = 2.61 + 1.42 * Math.sin(0.47 + u * 2.96) - 0.23 * u;
          return [r * Math.cos(t), 0.24 + u * 27.36, r * Math.sin(t)];
        }),
        candle,
      );
    ring(0, 27.65, 0, 2.17);
  },
  'mo-macau': ({ tree, ring, star, crown }) => {
    tree(-5.97, 5.07, 8.0443);
    crown(0, 20.71, 0, 2.94, 16, 1.82);
    ring(0, 22.42, 0, 2.31, blue);
    star(0, 34.09, 0, 0.87);
  },
  'cn-zhuhai': ({ tree, curve }) => {
    tree(-1.47, 7.29, 4.1292, 1.12);
    for (const [x, z, r] of [
      [-4.9, -0.6, 5.5],
      [5.83, 1.2, 3.67],
    ])
      curve(
        line(72, (t) => {
          const v = Math.sin(t * Math.PI);
          return [x + r * Math.cos(t * Math.PI) * (0.94 + 0.19 * v), 1.21 + r * (0.74 + v), z];
        }),
        x > 0 ? blue : candle,
      );
  },
  'cn-wuxi': ({ tree, drape, vault }) => {
    tree(-1.89, 2.05, 0.9105, 0.37);
    for (const z of [-0.34, 0.34]) vault(0, 0.56, z, 3.43, 1.35);
    drape(0, 1.72, 3.14, 4.18, 5);
  },
  'cn-quanzhou': ({ tree, ring, petal }) => {
    tree(1.305, 3.105, 2.964, 0.17);
    for (const s of signs) {
      for (let j = 0; j < 5; j++) ring(s * 5.5, 1.55 + j * (s > 0 ? 1.29 : 1.21), 0, 1.91 - j * 0.16);
      petal(s * 3.17, 1.94, 3, 0.36, 5);
    }
  },
  'tw-kaohsiung': ({ tree, drape, ray, star }) => {
    tree(-8.03, 6.83, 8.3487);
    for (const s of signs) ray([s * 5.47, 2.22, 3.56], [s * 5.47, 17.92, 3.56], blue);
    star(0, 32.57, 0, 0.9);
    drape(0, 1.87, 5.37, 6, 5);
  },
  'cn-foshan': ({ tree, drape, petal }) => {
    tree(-1.575, 5.535, 2.0784, 0.17);
    drape(0, 3.07, 3.47, 10.97, 11);
    for (const s of signs) petal(s * 2.29, 1.54, 3.11, 0.31, 5);
  },
};

export function festivalDisplays(tools: Tools) {
  return Object.fromEntries(
    festivalTours.map(({ id, snowy }) => {
      const district = districts[id]!,
        range = Math.max(1.23, Math.hypot(...district.opening[1]) / 21);
      const decorate = (m: DistrictModel, light: Light) => {
        routes[id](ornaments(m, light, tools, snowy, id === 'cn-nanning' || id === 'cn-ningbo'));
        if (snowy) tools.snowfall(light, district.site[2] * 2.4, district.site[3] * 2.4, 425);
      };
      return [id, { range, decorate, frosted: snowy, finish: snowy ? tools.frost : undefined }];
    }),
  );
}
