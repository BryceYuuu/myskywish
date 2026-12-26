import {gild} from './lettering';
import { signs, type DistrictModel, type V } from '../landmarks/district-kit';

// A Qinhuai riverside theatre with two whitewashed galleries. The quay is at
// y = 0 and the main stair faces the water at +z. All coordinates are in 10 m.
const timber = 0x642b22, pillar = 0xc5462c, lacquer = 0x411e22, jade = 0x327c79;
const stone = 0xd4be9c, tile = 0x344059, ridge = 0x788391, gilding = 0xe99340;

// Inward-curled ceramic fish at each end of the ridge and a central finial.
function spine(m: DistrictModel, x:number, z:number, y:number, reach:number, size:number) {
  m.box(x,y-.026,z,2*reach,.172*size,.184*size,ridge,2);
  m.box(x,y+.102*size,z,2*reach,.035*size,.126*size,gilding,17);
  for (const side of signs) {
    const base=x+reach*side;
    const neck:V=[base+.135*size*side,y+.292*size,z];
    m.beam([base-.034*side*size,y,z],neck,.121*size,ridge,2,.09*size);
    m.beam(neck,[base-.067*size*side,y+.535*size,z],.093*size,ridge,2,.015*size);
    for (let j=1;j<=3;j++) {
      const a=base-j*.165*size*side;
      m.beam([a,y+.108*size,z],[a-.04*side*size,y+(.35-.039*j)*size,z],
        .071*size,gilding,17,.019*size);
    }
  }
  m.lathe(x,z,[[y+.054*size,.188*size],[y+.191*size,.091*size],
    [y+.29*size,.12*size],[y+.503*size,.006]],gilding,17);
}

/** The skirt roofs return into the next balcony. The upper roofs close at a
 * raised spine. All four eaves use the same sweep so there are no corner gaps. */
function tier(m: DistrictModel, x: number, z: number, y: number, rx: number, rz: number,
  height: number, crown: boolean) {
  const main = x === 0;
  const kick = main ? .256 : .155;
  const capX = crown ? rx - rz * .85 : rx * .66;
  const capZ = crown ? 0 : rz * .58;
  const edge = (u: number, v: number, t: number): V => [
    x + u * (rx + (capX-rx) * t),
    y + height * (.18*t + .82*t*t) + kick * (u*v)**6 * (1-t)**2,
    z + v * (rz + (capZ-rz) * t),
  ];
  const rows = crown ? [0,.22,.5,.77,1] : [0,.28,.64,1];
  const segments = main ? 14 : 10;
  for (const side of signs) {
    for (const direction of signs) {
      const corner = rows.map(t => edge(side,direction,t));
      for (let i=1; i<corner.length; i++) m.beam(corner[i-1],corner[i],.033,ridge);
      const [a,b,c] = corner[0];
      const horn: V = [a+.095*side,b+.115,c+.066*direction];
      m.beam([a-.04*side,b-.047,c-.04*direction],horn,.041,ridge,0,.015);
      m.beam(horn,[horn[0],horn[1]+.069,horn[2]],.02,gilding,17,.002);
    }
    for (const flank of [false,true]) {
      const count = flank ? 8 : segments;
      const sample = (fraction:number, t:number) =>
        flank ? edge(side,fraction,t) : edge(fraction,side,t);
      const roof = rows.map(t => Array.from({length:count+1},(_,i)=>sample(2*i/count-1,t)));
      // Keep the gable apex a single vertex rather than collapsing a row
      // of quads to degenerate faces.
      if (flank && crown) {
        roof.pop();
        const top = m.point(edge(side,1,1),tile,2);
        const edgeIds = roof[roof.length-1].map(p=>m.point(p,tile,2));
        for (let i=1; i<edgeIds.length; i++) m.ids.push(top,edgeIds[i-1],edgeIds[i]);
      }
      m.surface(roof,tile,2,false);
      // Stepped, painted soffit, shadow board, and a thin band of warm light
      // under the edge. Real fluted ridge tiles only on the upper front slope.
      const course = (drop:number, inset:number) => roof[0].map(([a,b,c]):V=>
        [x+(a-x)*(1-inset),b-drop,z+(c-z)*(1-inset)]);
      m.surface([roof[0],course(.044,0)],ridge,2,false);
      m.surface([course(.044,0),course(.064,.009)],gilding,17,false);
      const lower = roof[0].map(([a,,c]):V=>[x+(a-x)*.72,y-.107,z+(c-z)*.72]);
      m.surface([course(.064,.009),course(.076,.06),lower],timber,0,false);
      if (!flank && main && crown) {
        for (let i=-11;i<=11;i++) {
          const u=i/12;
          m.surface(rows.map(t=>[sample(u-.008,t),sample(u+.008,t)].map(
            ([a,b,c]):V=>[a,b+.008,c]
          )),ridge,2,false);
        }
      }
    }
  }
  if (crown) spine(m,x,z,y+height,capX,main ? .562 : .33);
}

function lantern(m: DistrictModel, x:number, y:number, z:number, radius:number) {
  // Ribbed red silk with brass collars, a suspension cord and a short tassel.
  const r=radius;
  m.lathe(x,z,[[y-r*.96,.55*r],[y-r*.62,r*.91],[y,r],
    [y+r*.62,r*.91],[y+r*.96,.55*r]],0xff5126,24,8);
  m.box(x,y+r*.95,z,r*.93,r*.29,r*.93,gilding,17);
  m.box(x,y-r*1.18,z,r*.89,r*.29,r*.89,gilding,17);
  m.box(x,y+r*1.19,z,.011,.136,.011,lacquer);
  m.box(x,y-r*1.99,z,r*.26,r*.9,r*.26,pillar,17);
}

// Two gilt characters 秦 and 淮. Keeping the strokes in the batch
// makes the plaque legible without loading a font or generating a texture.
function plaque(m: DistrictModel) {
  const y=2.846,z=1.062;
  for (const s of signs) m.box(s*.262,y+.083,z-.159,.063,.11,.258,lacquer);
  m.box(0,y-.201,z-.041,1.033,.402,.082,timber);
  m.box(0,y-.187,z,.998,.374,.053,gilding,17);
  m.box(0,y-.163,z+.036,.957,.326,.023,0x102b36);
  gild(m,['秦','淮'],.244,.306,(u,v)=>[u,y+v,z+.053],21);
}

function storey(m: DistrictModel, x:number, z:number, floor:number, eave:number,
  width:number, depth:number, bays:number, roofHeight:number, crown=false) {
  const main=x===0, h=eave-floor, gallery=floor>.25;
  const rx=width/2, rz=depth/2, spacing=width/bays;
  const screenDepth=rz-(main ? .228 : .14);
  const beam=eave-.19;
  m.box(x,floor-.066,z,width+.175,.079,depth+.177,main?timber:stone);
  m.box(x,floor,z,width-.089,h-.05,screenDepth*2,timber,23);
  m.box(x,floor,z,width-.077,.115,screenDepth*2+.028,main?lacquer:stone,main?0:14);
  m.box(x,beam,z,width+.133,.11,depth+.17,jade);
  m.box(x,beam+.079,z,width+.28,.113,depth+.32,lacquer);
  for (const side of signs) {
    const face=z+side*rz;
    const rail=face+side*.056;
    m.box(x,beam+.012,rail,width+.135,.022,.08,gilding,17);
    if (gallery) {
      for (const dy of [.038,.186]) {
        m.box(x,floor+dy,rail,width+.164,.032,.046,dy>.1?gilding:pillar,dy>.1?17:0);
        m.box(x+side*(rx+.055),floor+dy,z,.047,.034,depth+.14,pillar);
      }
    }
    for (let i=0;i<=bays;i++) {
      const a=x-rx+i*spacing;
      // Jamb, recessed paper doors, outer column, stone plinth and two tiers
      // of interlocking brackets under the curved cantilever.
      m.box(a,floor,z+side*screenDepth,.054,h-.15,.06,timber);
      m.box(a,floor,face,.072,h-.12,.074,pillar);
      m.box(a,floor,face,.107,.107,.107,stone,5);
      m.box(a,beam-.064,face,.144,.064,.14,gilding);
      m.box(a,beam-.022,rail,.212,.076,.157,pillar);
      m.box(a,beam+.049,rail+side*.057,.117,.085,.214,jade);
      m.box(a,beam+.099,rail+side*.103,.315,.054,.142,timber);
      m.box(a,beam+.066,rail+side*.144,.062,.049,.047,gilding,17);
      if (i===bays) continue;
      const centre=a+spacing*.5;
      if (gallery) {
        for (let j=1;j<5;j++)
          m.box(a+spacing*j/5,floor+.065,rail,.026,.131,.026,pillar);
      }
      if (main && (i===0 || i===bays-1 || (!gallery && i!==2))) {
        lantern(m,centre,beam-.198,rail+.046*side,.088);
      } else if (!main && !gallery && side>0 && i%2===0) {
        // Keep the middle tea-room window clear for the passing server.
        if (x<0 || i!==2) lantern(m,centre,beam-.163,rail+.046,.072);
      }
      if (main && !gallery && i===2) {
        m.box(centre,floor,z+side*screenDepth,spacing-.08,h-.2,.064,lacquer);
        for (const t of signs) {
          m.box(centre+t*spacing*.205,floor+.022,z+side*(screenDepth+.039),spacing*.4,h-.275,.034,pillar);
          m.box(centre+t*.041,floor+.302,z+side*(screenDepth+.059),.044,.062,.04,gilding,17);
          for (const u of [.085,.191]) for (const dy of [.139,.465,.572])
            m.box(centre+t*u,floor+dy,z+side*(screenDepth+.062),.023,.022,.019,gilding,17);
        }
      }
    }
    for (const dz of [-.44,0,.44]) {
      m.box(x+side*rx,floor,z+rz*dz,.071,h-.119,.073,pillar);
      m.box(x+side*(rx+.04),beam-.045,z+rz*dz,.164,.108,.135,timber);
    }
  }
  tier(m,x,z,eave,rx+(main ? .53 : .24),rz+(main ? .433 : .275),roofHeight,crown);
}

export function buildPavilion(m: DistrictModel) {
  m.box(0,-.072,0,3.875,.227,2.521,stone,5);
  m.box(0,.143,0,3.954,.048,2.594,stone,8);
  for (let i=0;i<6;i++) m.box(0,-.014,1.65-.069*i,1.24,.039+i*.028,.069,stone,5);
  for (const s of signs) {
    // Low lotus lamps beside the landing. Their reflections and flicker share
    // the river's lantern material and hold steady in reduced motion.
    const post=s*.816;
    m.lathe(post,1.146,[[.19,.09],[.235,.089],[.258,.05],[.312,.05],[.339,.085]],stone,5,8);
    m.orb(post,.39,1.146,.061,.089,0xffc269,1,8,4);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4, dx=Math.cos(a), dz=Math.sin(a);
      const petal:V=[post+.106*dx,.424,1.146+.106*dz];
      m.surface([[[post,.327,1.146],[post+.01*dx,.327,1.146+.01*dz]],
        [[post+.083*dx-.034*dz,.373,1.146+.083*dz+.034*dx],
         [post+.083*dx+.034*dz,.373,1.146+.083*dz-.034*dx]],
        [petal,[petal[0],.42,petal[2]]]],0xff7845,24,false);
    }
    m.beam([s*.65,.046,1.674],[s*.65,.217,1.26],.043,stone,5);
    m.box(s*1.785,.004,-.242,.794,1.46,1.045,0xffedce,14);
    m.box(s*3.284,-.06,-.29,2.865,.175,1.892,stone,5);
    storey(m,s*3.284,-.29,.12,.801,2.716,1.671,5,.264);
    storey(m,s*3.284,-.29,1.075,1.674,2.576,1.519,5,.416,true);
    // Stepped horse-head walls at the far ends of the Jiangnan galleries.
    const end=s*4.66;
    for (let j=-2;j<=2;j++) {
      const h=2.19-.188*Math.abs(j);
      m.box(end,.115,-.29+j*.396,.125,h-.115,.396,0xffedce,14);
      m.box(end,h,-.29+j*.396,.212,.054,.428,tile,2);
    }
    m.bulbs.push(s*1.369,.651,1.31);
  }
  storey(m,0,0,.184,1.024,3.412,2.212,5,.318);
  storey(m,0,0,1.361,2.116,2.992,1.892,5,.332);
  storey(m,0,0,2.47,3.239,2.618,1.609,5,.74,true);
  plaque(m);
}
