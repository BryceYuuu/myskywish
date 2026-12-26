import { DistrictModel, ivory, slate, wood, signs, tau, type V } from './district-kit';
import { brass, steel, stone, trace } from './places';

export function starSlab(m: DistrictModel, x: number, y: number, z: number, r: number, c: number) {
  const ring = (d: number) =>
    Array.from({ length: 10 }, (_, j): V => {
      const a = (j * tau) / 10,
        b = j % 2 ? 0.43 * r : r;
      return [x + Math.sin(a) * b, y + Math.cos(a) * b, z + d];
    });
  m.surface([ring(-0.083), ring(0.083)], c, 19);
  for (const s of signs) m.surface([ring(s * 0.083), ring(0).map((): V => [x, y, z + s * 0.19])], c, 19);
}

export function khmer(m: DistrictModel, x: number, z: number, y: number, h: number, w: number) {
  m.lathe(
    x,
    z,
    [
      [y, w],
      [y + 0.31 * h, w],
      [y + 0.41 * h, w * 0.87],
      [y + 0.78 * h, w * 0.57],
      [y + h, 0],
    ],
    stone,
    14,
    12,
  );
  for (let j = 0; j < 9; j++) {
    const b = y + h * (0.29 + j * 0.072),
      r = w * (1.03 - j * 0.076);
    m.lathe(
      x,
      z,
      [
        [b, r * 0.9],
        [b + 0.018 * h, r],
        [b + 0.059 * h, r * 0.84],
      ],
      j % 2 ? 0x8b725d : stone,
      5,
      12,
    );
    for (let k = 0; k < 8; k++) {
      const u = x + r * Math.cos((k * tau) / 8),
        v = z + r * Math.sin((k * tau) / 8);
      m.lathe(
        u,
        v,
        [
          [b, 0.118 * r],
          [b + 0.101 * h, 0],
        ],
        stone,
        14,
        5,
      );
    }
  }
  for (const s of signs)
    m.box(x, y, z + 0.93 * w + s * 0.025, 0.39 * w, 0.25 * h, 0.14, s > 0 ? slate : stone, 14);
}

export function fishingBoat(m: DistrictModel, x: number, z: number, c: number) {
  const hull = (r: number, y: number) =>
    Array.from({ length: 16 }, (_, j): V => [
      x + Math.sin((j * tau) / 16) * r,
      y,
      z + 0.32 * r * Math.cos((j * tau) / 16),
    ]);
  m.surface([hull(0.79, 0.19), hull(1.08, 0.53), hull(1.08, 0.61), hull(0, 0.61)], c, 19);
  trace(m, hull(1.08, 0.58), 0.037, ivory);
  m.box(x + 0.31, 0.61, z, 0.59, 0.35, 0.51, ivory);
  m.box(x + 0.31, 0.73, z, 0.62, 0.12, 0.54, slate, 6);
  m.beam([x, 0.59, z], [x, 1.64, z], 0.028, steel);
  m.beam([x - 0.8, 1.27, z], [x + 0.8, 1.27, z], 0.022, steel);
  for (const s of signs) m.beam([x, 1.56, z], [x + s, 0.61, z], 0.008, wood);
}

export function stall(m: DistrictModel, x: number, z: number, c: number, y = 0.24) {
  m.box(x, y, z, 1.17, 0.39, 0.63, wood, 5);
  for (const s of signs) m.box(x + 0.53 * s, y, z, 0.04, 0.92, 0.04, wood);
  for (let i = -4; i <= 4; i++) {
    const u = x + i * 0.133;
    m.beam([u, y + 0.99, z - 0.36], [u, y + 0.86, z + 0.48], 0.069, i % 2 ? ivory : c);
    m.orb(u, y + 0.46, z + 0.1, 0.064, 0.071, i % 3 ? brass : c);
  }
  m.lamp(x, y + 0.73, z, 0.055);
}

export function shore(m: DistrictModel, x: number, z: number, length: number, r: number, offset: number) {
  for (let i = 0; i < 21; i++) {
    const u = x + r * Math.sin(offset + i * 0.32) * 0.43,
      v = z + length * (i / 20 - 0.5),
      k = 0.7 + 0.24 * Math.cos(i * 2.41);
    m.orb(u, 0.19, v, r * k, 0.24 + 0.18 * k, i % 3 ? stone : slate, 14, 7, 4);
    if (i % 3 === 0) m.willow(u, 0.45, v, 0.63 * k);
  }
}
export function garden(m: DistrictModel, x: number, z: number, w: number, d: number, n: number) {
  m.box(x, 0.24, z, w, 0.14, d, stone, 14);
  m.box(x, 0.38, z, w - 0.1, 0.04, d - 0.11, 0x577045);
  for (let j = 0; j < n; j++) {
    const u = x + ((j + 0.5) / n - 0.5) * w;
    const r = Math.min(w / n, d) * 0.39;
    m.orb(u, 0.43, z, r, r * 0.58, 0x48653e, 4, 8, 4);
    for (const s of signs)
      m.orb(u + s * 0.61 * r, 0.43, z + 0.17 * r, r * 0.53, r * 0.37, s < 0 ? 0x889754 : 0x667840, 4);
  }
}
export function poles(m: DistrictModel, x: number, z: number, n: number, h: number, c: number) {
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) * 0.5) * 0.79;
    m.beam([u, 0.24, z], [u, h + 0.24, z], 0.023, steel, 19);
    m.surface(
      Array.from({ length: 11 }, (_, k): V[] =>
        [0, 1].map((v): V => [
          u + k * 0.041,
          h + 0.19 - 0.59 * v - 0.05 * Math.sin(k * 0.3),
          z + 0.041 * Math.sin(k * 0.87),
        ]),
      ),
      j % 2 ? ivory : c,
      4,
      false,
    );
    m.orb(u, h + 0.24, z, 0.041, 0.046, brass, 10);
  }
}

/** Stationary steam exhibit at the Miaoli Railway Park. Rail head y = 0.303.
 * Build the boiler and wheel flanges directly into the street's indexed mesh. */
export function steamEngine(m: DistrictModel) {
  const iron = 0x263136,
    coal = 0x1c2229,
    vermilion = 0x9c3b28,
    rim = 0xada89a;
  const z = 2.315,
    y = 1.003;
  const boiler = (sections: [number, number][], color: number) =>
    m.surface(
      sections.map(([x, r]) =>
        Array.from({ length: 16 }, (_, j): V => [
          x,
          y + r * Math.sin((tau * j) / 16),
          z + r * Math.cos((tau * j) / 16),
        ]),
      ),
      color,
      19,
    );
  boiler(
    [
      [-1.43, 0],
      [-1.43, 0.235],
      [-1.37, 0.29],
      [0.65, 0.29],
    ],
    iron,
  );
  boiler(
    [
      [-1.49, 0],
      [-1.47, 0.188],
      [-1.43, 0.207],
    ],
    coal,
  );
  for (const x of [-1.34, -0.97, -0.49, 0.03, 0.48])
    boiler(
      [
        [x - 0.022, 0.289],
        [x, 0.305],
        [x + 0.022, 0.289],
      ],
      x < -1 ? brass : 0x5a6264,
    );
  m.box(0, 0.533, z, 3.16, 0.122, 0.39, coal, 19);
  m.box(0, 0.698, z, 3.14, 0.058, 0.83, iron, 19);
  m.box(-1.524, 0.465, z, 0.114, 0.18, 0.92, vermilion);
  m.box(-1.62, 0.496, z, 0.15, 0.091, 0.102, coal);
  m.lathe(
    -1.1,
    z,
    [
      [1.25, 0.146],
      [1.34, 0.087],
      [1.58, 0.106],
      [1.65, 0.149],
      [1.688, 0.149],
      [1.688, 0.107],
      [1.58, 0.08],
    ],
    coal,
    19,
    12,
  );
  m.lathe(
    -1.1,
    z,
    [
      [1.643, 0.15],
      [1.674, 0.15],
    ],
    brass,
    19,
    12,
  );
  for (const x of [-0.34, 0.24])
    m.lathe(
      x,
      z,
      [
        [1.254, 0.144],
        [1.417, 0.134],
        [1.463, 0.093],
        [1.472, 0],
      ],
      iron,
      19,
      10,
    );
  m.lamp(-1.4, 1.307, z, 0.063);
  m.box(1.014, 0.75, z, 0.83, 0.727, 0.773, 0x274039);
  m.box(1.014, 1.477, z, 1.031, 0.059, 0.966, coal);
  m.box(1.014, 1.536, z, 0.662, 0.067, 0.477, iron);
  for (const side of signs) {
    const at = (d: number) => z + side * d;
    m.box(1.014, 0.864, at(0.388), 0.785, 0.023, 0.014, brass);
    for (const x of [0.839, 1.185]) {
      m.box(x, 1.081, at(0.39), 0.294, 0.332, 0.016, brass);
      m.box(x, 1.104, at(0.4), 0.25, 0.291, 0.013, 0x354853, 3);
    }
    for (const x of [-1.236, -0.643, -0.062, 0.519, 1.166]) {
      const r = Math.abs(x) > 1 ? 0.159 : 0.242,
        cy = 0.303 + r;
      const wheel = (d: number, radius: number): V[] =>
        Array.from({ length: 16 }, (_, j) => [
          x + radius * Math.cos((tau * j) / 16),
          cy + radius * Math.sin((tau * j) / 16),
          at(d),
        ]);
      m.surface([wheel(0.171, r), wheel(0.238, r), wheel(0.239, r * 0.84)], rim, 19);
      m.surface([wheel(0.239, r * 0.84), wheel(0.174, r * 0.84)], coal);
      for (const p of wheel(0.211, r * 0.89).filter((_, j) => j % 2 === 0))
        m.beam([x, cy, at(0.211)], p, 0.014, vermilion);
      m.orb(x, cy, at(0.222), 0.054, 0.054, iron, 19);
      if (r > 0.2) m.orb(x, cy - 0.08, at(0.287), 0.033, 0.033, brass, 19);
    }
    m.box(-0.061, 0.438, at(0.277), 1.269, 0.048, 0.03, rim, 19);
    m.beam([-1.248, 0.565, at(0.322)], [-0.062, 0.465, at(0.322)], 0.028, steel, 19);
    m.box(-1.219, 0.491, at(0.32), 0.31, 0.143, 0.166, iron, 19);
    m.box(-0.485, 0.714, at(0.417), 2.165, 0.026, 0.016, vermilion);
    m.box(-0.344, 1.03, at(0.314), 1.937, 0.025, 0.024, brass, 19);
  }
}
