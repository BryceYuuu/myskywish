import { tau, type DistrictModel, type V } from '../landmarks/district-kit';

const leaves = [0x32776c, 0x466e55, 0x4a8468, 0x32645c, 0x567e68];

// An open fan leaves a narrow slit. Paired vertices either side of each
// radial vein make a raised crease without stacking decals on the leaf.
function pad(m: DistrictModel, x: number, y: number, z: number, r: number, turn: number, tone: number) {
  const center = m.point([x,y,z], 0x95ad6a, 17);
  const inner: number[] = [], rim: number[] = [];
  for (let i=0; i<=18; i++) {
    const rib = i%3 === 1;
    const a = turn + .17 + (tau-.34)*(i+[.37,0,-.37][i%3])/18;
    const dx = Math.cos(a), dz = .87*Math.sin(a);
    const edge = r*(1+.06*Math.sin(3*a)+.03*Math.cos(7*a));
    const h = .17*dx + .115*Math.cos(5*a) + (rib ? .068 : 0);
    inner.push(m.point([x+.57*r*dx, y+r*(.081+.35*h), z+.57*r*dz], rib?0x81a775:leaves[tone], 17));
    rim.push(m.point([x+edge*dx, y+r*(.183+h), z+edge*dz], leaves[tone], 17));
    if (i) m.ids.push(center, inner[i-1], inner[i]);
  }
  m.join(inner, rim, false);
  m.beam([x-.02,.006,z+.01],[x,y,z],.004,0x62774b);
}

function flower(m: DistrictModel, x: number, y: number, z: number, r: number, turn: number) {
  m.beam([x+.04,.006,z],[x,y,z],.005,0x577858);
  // Stagger a ring of upright petals over the flared, blush-tipped outer cup.
  for (const ring of [0,1]) {
    const count = ring ? 5 : 8;
    for (let i=0; i<count; i++) {
      const a = turn + i*tau/count + ring*.4, c=Math.cos(a), s=Math.sin(a);
      const length = r*(ring ? .65 : 1);
      const height = r*((ring ? .97 : .54) + .095*Math.cos(3*a));
      const point = (d:number, w:number, h:number, color:number) => m.point([
        x+length*d*c-w*r*s, y+height*h, z+length*d*s+w*r*c,
      ],color,17);
      const base = point(.08,0,0,0xf1be92);
      const row = (d:number, w:number, h:number):number[] => [
        point(d,-w,h+.12,0xf3c4bf), point(d,0,h,0xffecda), point(d,w,h+.12,0xf3c4bf),
      ];
      const lo=row(.46,.298,.13), hi=row(.79,.21,.49);
      const tip=point(1,0,1,ring ? 0xf3c4ca : 0xdd8b9f);
      m.ids.push(base,lo[0],lo[1],base,lo[1],lo[2],hi[0],tip,hi[1],hi[1],tip,hi[2]);
      m.join(lo,hi,false);
    }
  }
  m.lathe(x,z,[[y+.16*r,.21*r],[y+.57*r,.265*r],[y+.63*r,.026*r]],0xe6a750,17,8);
}

export function buildLotus(m: DistrictModel) {
  // Along the stone margins only, clear of the ferry tracks and landing.
  // Vary the arc, spacing and height to keep the clusters asymmetrical.
  const pockets: V[] = [
    [.55,1,8], [-4.35,1,5], [6.03,1,6], [-2.23,-1,7], [.63,-1,4], [6.13,-1,5],
  ];
  for (const [j,[x,bank,n]] of pockets.entries()) {
    for (let i=0; i<n; i++) {
      const angle = i*2.39+j*1.71;
      pad(m, x+(i-(n-1)/2)*.128, .023+.017*(1+Math.sin(angle)),
        bank*(3.143+.067*Math.cos(angle)), .081+.021*Math.sin(angle*1.3),angle,(j+i)%leaves.length);
    }
    flower(m,x-.042,.09+.014*Math.sin(j),bank*3.1,.084+.009*Math.cos(j),j);
    if (n>5) flower(m,x+.278,.074,bank*3.166,.069,j+.8);
    const bx=x-.172, bz=bank*3.18;
    m.beam([x-.14,.006,bz],[bx,.135,bz],.004,0x719361);
    m.lathe(bx,bz,[[.127,.01],[.152,.03],[.182,.022],[.213,.003]],0xe9a3b0,17,7);
    m.lathe(bx,bz,[[.119,.007],[.148,.031]],0x63905f,17,7);
  }
}
