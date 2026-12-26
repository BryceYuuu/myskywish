import { DistrictModel, signs, type V } from '../landmarks/district-kit';
import { buildWendeBridge, buildMingWall } from './bridge';
import { buildPavilion } from './pavilion';
import { buildTeahouse } from './teahouse';
import { buildLotus } from './lotus';
import { qinhuai } from './river';

const slate = 0x35425b, timber = 0x683022, stone = 0xb3a499;
const gilded = 0xf5b056;
const lime = [0xeadac4, 0xc8b6a0, 0xf7ecd0, 0xd6cac4];

/** Place the central hall, including its lamps, in the same batch as the quays. */
function hall(m: DistrictModel) {
  buildPavilion(m);
  for (const list of [m.xyz, m.bulbs, m.trees, m.willows, m.blossoms]) {
    const stride = list === m.xyz || list === m.bulbs ? 3 : 4;
    for (let i = 0; i < list.length; i += stride) {
      list[i + 1] += .42;
      list[i + 2] -= 6.3;
    }
  }
}

/** Stagger the upper floors and make narrow, stepped gables along each fire wall. */
function teahouse(m: DistrictModel, x: number, z: number, w: number, i: number, far: boolean) {
  const facing = z < 0 ? 1 : -1;
  const h = (far ? 1.25 : .88) + (i % 3) * .26;
  const wall = lime[i % lime.length], y = .42, front = z + facing * .82;
  m.box(x, y, z, w, h, 1.64, wall);
  m.roof(x, y + h, z, w + .2, 1.96, .59, slate, .17, 4);
  if (far) return;
  const side = x + w * .489;
  for (let j = -2; j <= 2; j++) {
    const y0 = y + h + .76 - .19 * Math.abs(j);
    m.box(side, y + h - .18, z + j * .36, .09, y0 - y - h + .18, .36, wall);
    m.box(side, y0, z + j * .36, .138, .054, .434, slate);
  }
  const floors = h > 1.02 ? 2 : 1;
  for (let level = 0; level < floors; level++) {
    const base = y + h * level / floors, height = h / floors;
    const bays = Math.ceil(w / .48);
    m.box(x, base + .06, front, w - .18, height - .16, .045, timber, 23);
    m.box(x, base, front + .06 * facing, w, .055, .31, timber);
    for (let j = 0; j <= bays; j++)
      m.box(x + (j / bays - .5) * (w - .15), base, front + .051 * facing, .044, height, .065, timber);
    if (level > 0) m.box(x, base + .185, front + .19 * facing, w, .032, .03, timber);
  }
  for (const s of signs) {
    const u = x + s * w * .37;
    m.lamp(u, h + .18, front + facing * .185, .089);
    m.box(u, h + .026, front + facing * .185, .021, .073, .021, 0xc84526);
  }
}

function quay(m: DistrictModel, s: number) {
  const edge = qinhuai.bank * s;
  const end = s < 0 ? -qinhuai.north : qinhuai.south;
  m.box(0, -.32, (end * s + edge) / 2, 48, .732, end - qinhuai.bank, 0x928579, 5);
  m.box(0, .387, edge, 48, .033, .136, stone);
  // Walkway flush with both bridge heads. Break up the parapet at the landing.
  for (let n = -32; n <= 32; n++) {
    const x = n * .72, z = edge + s * .07;
    if (Math.abs(x + 6.3) < 1.22 || Math.abs(x - 3.5) < 1.12) continue;
    m.box(x, .42, z, .065, .206, .065, stone);
    m.box(x + .36, .51, z, .72, .038, .041, stone);
    if (n % 4 === 0) {
      m.box(x, .624, z, .103, .128, .103, gilded, 10);
      m.box(x, .752, z, .138, .038, .138, slate);
    }
  }
  for (let n = 0; n < 8; n++)
    m.box(3.39, -.1, edge - s * (.074 + n * .115), 1.54, .517 - n * .055, .12, stone, 5);
  for (let j = 0; j < 15; j++) {
    const x = (j - 7) * 3.07;
    if (s < 0 && x >= -6.3 && x <= 4) continue;
    if (s > 0 && (Math.abs(x + 6.3) < 1 || Math.abs(x - 4) < 5.5)) continue;
    const inset = s < 0 && j === 9 ? .19 : 0;
    teahouse(m, x + inset, s * (5.99 + .21 * (j % 2)), 2.97 - 2 * inset, j, false);
  }
  if (s < 0) for (let j = 0; j < 14; j++)
    teahouse(m, (j - 6.5) * 3.25, -10.6 + .45 * (j % 2), 3.11, j, true);
  for (const x of [-19.9, -13.86, -7.76, -4.61, 5.2, 10.76, 16.94, 19.98]) {
    m.willow(x, .42, s * 4.28, s < 0 ? .59 : .7);
    m.tree(x + .55, .42, s * 4.65, .375);
  }
  for (let j = 0; j < 29; j++) {
    const x = (j - 14) * 1.57;
    if (s > 0 && x > -5 && x < 10) continue;
    m.tree(x, .42, s * (8.3 + .38 * Math.sin(x)), .62 + .27 * Math.cos(x * 3.6));
    if (j % 4 === 0) m.blossom(x, .42, s * 7.61, .54);
  }
}

/** Small covered crossings hide the join with the lower-resolution river mask. */
function crossing(m: DistrictModel, side: number) {
  const x = 23.08 * side;
  m.box(x, -.16, 0, 1.54, .56, 7, 0x3a3845, 5);
  for (const s of signs) {
    m.box(x, -.16, s * 2.94, 1.62, .77, 1.12, stone, 5);
    for (let i = 0; i < 4; i++) {
      m.box(x, .125, s * (2.29 - .2 * i), 1.52, 1.02 - .2 * i, .205, stone, 5);
    }
    m.box(x, .41, s * 2.82, 1.41, .17, 1.58, slate);
    m.box(x, .56, s * 2.34, 1.41, .34, .66, slate);
    m.box(x, .89, s * 2, 1.41, .31, .68, slate);
  }
  m.box(x, 1.18, 0, 1.62, .16, 3.58, stone, 5);
  for (const s of signs) {
    const u = x + .66 * s;
    for (let j = -2; j <= 2; j++) {
      m.box(u, 1.34, j * .8, .066, .88, .066, timber);
      m.lamp(u, 2, j * .8, .071);
    }
    m.box(u, 1.55, 0, .062, .058, 3.45, timber);
  }
  m.roof(x, 2.2, 0, 1.8, 3.96, .48, slate, .22, 5);
}

function festoon(m: DistrictModel, a: number, b: number, z: number) {
  const at = (t: number): V => [a + (b - a) * t, 1.72 - .33 * Math.sin(t * Math.PI), z];
  for (const x of [a, b]) m.box(x, .42, z, .048, 1.43, .048, timber);
  for (let i = 1; i <= 10; i++) {
    const p = at(i / 10);
    m.beam(at((i - 1) / 10), p, .008, timber);
    if (i % 2) m.lamp(p[0], p[1] - .12, z, .082);
  }
}

export function buildQinhuai(m: DistrictModel) {
  hall(m);
  buildTeahouse(m);
  for (const bank of signs) {
    quay(m, bank);
    crossing(m, bank);
  }
  // A pair of lanterns at the near landing frame the water on narrow screens.
  for (const x of [-.11, 4.39]) {
    m.box(x, .42, 4.17, .18, .17, .18, stone, 5);
    m.box(x, .59, 4.17, .06, 1.17, .06, timber);
    m.box(x, 1.68, 4.17, .17, .036, .17, gilded, 10);
    m.lamp(x, 1.46, 4.06, .12);
  }
  m.blossom(-.36, .42, 5.16, .56);
  buildLotus(m);
  buildWendeBridge(m);
  buildMingWall(m);
  festoon(m, -12.9, -8.45, -4.1);
  festoon(m, 6.04, 10.08, -4.05);
}
