import {gild} from './lettering';
import { signs, type DistrictModel, type V } from '../landmarks/district-kit';

// Local units are ten metres, with the origin at the waterline in the canal.
const bridgeX = -6.3, halfDeck = .575, end = 4.7;
const granite = 0xaba8a2, limestone = 0xe0cdb0, sooty = 0x4a4b54;
const sandalwood = 0x81312a, brass = 0xe3ae66, tile = 0x314354;
const deck = (z: number) => .42 + 1.63 * (1 - (z / end) ** 2);

/** A stone lion in profile: crouching haunches, two paws, mane, snout and a ball. */
function guardian(m: DistrictModel, x: number, z: number, direction: number) {
  m.box(x, .42, z, .24, .19, .29, granite, 5);
  m.box(x, .61, z, .27, .04, .32, limestone);
  const front = z + direction * .07;
  m.orb(x, .728, z - direction * .046, .093, .11, granite, 0, 6, 3);
  m.orb(x, .854, front, .113, .123, granite, 0, 7, 4);
  m.orb(x, .846, front + direction * .073, .076, .062, limestone, 0, 6, 3);
  for (const s of signs) {
    m.box(x + s * .05, .65, front, .052, .142, .074, limestone);
    m.orb(x + s * .074, .939, front, .035, .041, limestone, 0, 5, 3);
  }
  m.orb(x + .038, .683, front + direction * .065, .042, .042, brass, 0, 5, 3);
}

// Silk, brass caps and a short knotted tassel. Register the emitter for the
// existing street-light atlas instead of adding a light per lantern.
function silk(m: DistrictModel, x: number, y: number, z: number) {
  m.bulbs.push(x, y, z);
  m.lathe(x, z, [[y - .131, .054], [y - .085, .1], [y, .116],
    [y + .085, .1], [y + .131, .054]], 0xeb532a, 24, 8);
  for (const s of signs) m.box(x, y + .13 * s - .014, z, .11, .028, .11, brass);
  m.box(x, y - .235, z, .026, .105, .026, sandalwood, 11);
}

function bracket(m: DistrictModel, x: number, y: number, z: number, side: number) {
  const hook = x + side * .258;
  m.box(x, y, z, .056, .986, .056, sandalwood);
  m.box(x + side * .128, y + .915, z, .4, .041, .048, sandalwood);
  m.beam([x, y + .723, z], [hook, y + .934, z], .019, sandalwood);
  m.box(hook, y + .84, z, .014, .09, .014, brass);
  m.box(x, y + .962, z, .08, .046, .08, brass);
  silk(m, hook, y + .711, z);
}

/** The opening runs along X. Shared sections form the barrel, deck and
 * masonry faces, while individual wedge stones stand proud of both faces. */
export function buildWendeBridge(m: DistrictModel) {
  const sections: V[][] = [];
  function section(z: number, low: number) {
    const left = bridgeX - halfDeck, right = bridgeX + halfDeck;
    sections.push([[left, low, z], [left, deck(z), z], [right, deck(z), z], [right, low, z]]);
  }
  function arch(center: number, r: number, spring: number, rise: number, n: number, rim: number) {
    const angle = (i: number) => Math.PI * (i / n - .5);
    section(center - r, -.18);
    for (let i = 0; i <= n; i++) {
      const a = angle(i);
      section(center + r * Math.sin(a), spring + rise * Math.cos(a));
    }
    section(center + r, -.18);
    for (const side of signs) {
      const x = bridgeX + side * halfDeck;
      const curve = (a: number, d: number, offset: number): V =>
        [x + side * offset, spring + (rise + d) * Math.cos(a), center + (r + d) * Math.sin(a)];
      const edging: V[][] = [];
      for (let i = 0; i <= n; i++) {
        const a = angle(i);
        edging.push([curve(a, 0, .044), curve(a, .024, .044)]);
        if (i === n) break;
        const key = i === (n - 1) / 2;
        const lip = key ? rim * 1.27 : rim;
        const wedge = (t: number): V[] =>
          [curve(t, 0, 0), curve(t, 0, .038), curve(t, lip, .038), curve(t, lip, 0)];
        const color = key ? brass : i % 3 === 0 ? 0xc5b79f : limestone;
        m.surface([wedge(a + .003), wedge(angle(i + 1) - .003)], color);
      }
      m.surface(edging, brass, 10, false);
    }
  }
  section(-end, -.18);
  arch(-2.99, .377, .19, .535, 9, .08);
  // 16.7 m at the crown and >13 m above the two ferry lanes at |z| <= 1.7.
  arch(0, 2.35, .71, .96, 29, .15);
  arch(2.99, .377, .19, .535, 9, .08);
  section(end, -.18);
  m.surface(sections, granite, 5);

  // The bridge name sits just above the central keystone. The strokes
  // face the incoming boat and are part of the same opaque stone batch.
  const panelX = bridgeX + halfDeck;
  m.box(panelX + .038, 1.819, 0, .08, .244, .87, brass, 17);
  m.box(panelX + .086, 1.835, 0, .021, .212, .839, 0x222237);
  gild(m,['文','德','桥'],.164,.226,(u,v)=>[panelX+.099,1.941+v,-u],17);

  for (const side of signs) {
    const z = side * 2.475;
    // Cutwaters finish the two piers flanking the boat channel.
    m.box(bridgeX, -.16, z, 1.46, .31, .26, sooty, 5);
    m.box(bridgeX, .15, z, 1.38, .155, .221, limestone);
    m.box(bridgeX, .305, z, 1.3, .432, .143, granite, 5);
    m.box(bridgeX, .737, z, 1.39, .045, .174, limestone);
    m.box(bridgeX, .376, side * 4.865, 1.65, .053, .37, granite, 8);
    // Short stair flights become a gently crowned path at midstream.
    for (let j = 0; j < 20; j++) {
      const a = 1.7 + j * .15;
      m.box(bridgeX, deck(a) - .118, side * (a + .075), 1.025, .127, .151, j % 3 ? 0xc8baa3 : 0xbeb29e);
    }
    const x = bridgeX + side * .547;
    const bays = 16;
    for (let j = 0; j <= bays; j++) {
      const t = end * (2 * j / bays - 1), y = deck(t);
      m.box(x, y - .046, t, .097, .36, .091, limestone);
      m.box(x, y + .285, t, .12, .048, .123, granite);
      if (j === 5 || j === 11) bracket(m, x, y, t, side);
      else m.orb(x, y + .355, t, .053, .064, limestone, 0, 5, 3);
      if (j % 2 === 0 && j > 1 && j < bays) {
        m.box(x + side * .057, y + .11, t, .028, .088, .057, brass, 10);
        m.bulbs.push(x + side * .074, y + .153, t);
      }
      if (j === bays) break;
      const to = t + 2 * end / bays;
      for (const [level, size] of [[.047, .056], [.143, .017], [.256, .03]]) {
        m.beam([x, y + level, t], [x, deck(to) + level, to], size, limestone);
      }
      m.beam([x + side * .057, y - .018, t], [x + side * .057, deck(to) - .018, to], .009, brass, 10);
      m.box(x, .5 * (y + deck(to)) + .086, (t + to) / 2, .043, .172, .041, granite);
    }
    for (const bank of signs) guardian(m, x + side * .126, bank * 4.876, bank);
  }
}

/** Silhouetted gatehouse on a battered brick rampart behind the roofscape. */
export function buildMingWall(m: DistrictModel) {
  const gateX = -12, wallZ = -14, height = 1.72;
  const brick = 0x76777b;
  const base: V[][] = [];
  function row(x: number, y: number) {
    const w = 1.02 - y * .12;
    base.push([[x, y, wallZ + w], [x, height, wallZ + .814],
      [x, height, wallZ - .814], [x, y, wallZ - w]]);
  }
  row(-22, -.39);
  row(gateX - .655, -.39);
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (i / 14 - .5);
    row(gateX + .655 * Math.sin(a), .695 + .625 * Math.cos(a));
  }
  row(gateX + .655, -.39);
  row(22, -.39);
  m.surface(base, brick, 5);
  m.box(gateX, -.27, wallZ, 1.35, 1.613, .26, sandalwood);
  for (const side of signs) {
    const [a, b, c, d] = base[side < 0 ? 0 : base.length - 1];
    m.surface([[a, b], [d, c]], brick, 5, false);
    const z = wallZ + side * .76;
    m.box(0, height, z, 44, .158, .175, brick, 5);
    m.box(0, height - .057, z, 44, .078, .24, granite);
    for (let i = 0; i < 70; i++) {
      const x = 44 * ((i + .5) / 70 - .5);
      if (Math.abs(x - gateX) < 2.25) continue;
      m.box(x, height + .158, z, .408, .203, .17, brick, 5);
      if (i % 5 === 1) {
        m.box(x, height + .361, z, .18, .052, .18, sooty);
        m.lamp(x, height + .498, z, .079);
      }
    }
    for (const s of signs) {
      m.box(gateX + s * .765, -.19, z + side * .195, .157, 1.583, .097, granite, 5);
      m.box(gateX + s * .884, 1.318, z + side * .187, .052, .052, .34, sandalwood);
      silk(m, gateX + s * .884, 1.174, z + side * .312);
    }
  }
  for (const level of [0, 1]) {
    const y = height + level * .892;
    const w = 4.38 - level * .99, d = 1.59 - level * .36;
    m.box(gateX, y, wallZ, w, .796, d, sandalwood, 23);
    for (const s of signs) {
      const z = wallZ + s * d * .505;
      m.box(gateX, y, z, w + .143, .181, .097, sandalwood);
      m.box(gateX, y + .648, z, w + .212, .128, .23, 0x285653, 20);
      for (let i = -3; i <= 3; i++) {
        const x = gateX + i * w / 6;
        m.box(x, y, z, .093, .767, .145, sandalwood);
        if (Math.abs(i) === 3) {
          m.box(x, y + .608, z + s * .139, .026, .119, .026, brass);
          silk(m, x, y + .476, z + s * .145);
        }
      }
    }
    m.roof(gateX, y + .79, wallZ, w + 1.07, d + .99, level ? .789 : .55, tile, .457);
  }
  m.crest(gateX, 4.146, wallZ, 2.45, .545, tile);
}
