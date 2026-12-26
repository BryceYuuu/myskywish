import type { BufferGeometry } from 'three';
import { DistrictModel, signs, tau, type V } from './district-kit';
import type { Terrain } from '../city-data';

const steel = 0xb9cadb, bronze = 0xd19a54, ice = 0x97daff, champagne = 0xffc873;
const glass = 1, pearl = 2, strip = 3, beacon = 4, goldGlass = 5, pearlDeck = 6;

function ring(y: number, r: number, sides: number, phase = 0): V[] {
  return Array.from({length:sides}, (_, i) => {
    const a = phase + i * tau / sides;
    return [Math.cos(a)*r, y, Math.sin(a)*r];
  });
}

function pearlTower(m: DistrictModel) {
  const rose = 0xf64476;
  m.lathe(0,0,[[0,7.9],[.45,7.9],[.52,6.9],[1.15,6.5],[1.16,0]],steel,0,36);
  m.lathe(0,0,[[.48,7.02],[.71,6.98]],champagne,strip,36);
  for (let i=0;i<3;i++) {
    const a = i*tau/3+.35;
    const at = (r:number,y:number):V => [Math.cos(a)*r,y,Math.sin(a)*r];
    m.beam(at(6.7,.53),at(1.56,10.85),.69,steel,0,.45);
    m.beam(at(7.29,.62),at(2.13,10.85),.082,champagne,strip);
    const [x,,z] = at(1.73,0);
    m.lathe(x,z,[[.7,.63],[9,.58],[31,.45]],steel,0,10);
    m.beam(at(2.32,9),at(2.18,31),.058,ice,strip);
    for(const h of [16.3,19.9,23.5,27]) {
      m.lathe(x,z,[[h,.58],[h+.18,.58]],champagne,strip,10);
    }
  }
  // Five suspended cabins between the observation decks.
  for(let i=0;i<5;i++){
    const a=i*tau/5, x=2.06*Math.cos(a), z=2.06*Math.sin(a), y=17+i*2.21;
    // Tie each suspended pearl to the nearest pair of concrete shafts.
    // Approach the underside on diagonals, keeping the equator clear.
    const near=Math.round((a-.35)*3/tau);
    for(const j of [near,near+(a>.35+near*tau/3?1:-1)]){
      const t=.35+j*tau/3,bx=1.73*Math.cos(t),bz=1.73*Math.sin(t);
      m.beam([bx,y-1.24,bz],[x,y-.47,z],.102,steel,0,.069);
      m.beam([bx,y-.46,bz],[x,y-.46,z],.087,steel);
    }
    m.orb(x,y,z,.82,.72,rose,pearl,12,7);
    m.lathe(x,z,[[y-.12,.84],[y+.12,.84]],champagne,strip,14);
  }
  m.lathe(0,0,[[29,.89],[40.95,.59],[42,.39]],steel,0,16);
  for(const [y,r] of [[10.76,4.04],[30.77,3.46],[40.95,1.45]]) {
    m.orb(0,y,0,r,r*.92,rose,pearl,32,18);
    // Separate glazed gallery, cantilevered balcony and gold parapets.
    m.lathe(0,0,[[y-r*.21,r],[y-r*.16,r*1.13],[y+r*.12,r*1.13],[y+r*.19,r]],0x262650,pearlDeck,40);
    // Uprights and split glazing on the Oriental Pearl observation rings.
    for(let j=0;j<40;j++){
      const a=j*tau/40,x=r*1.131*Math.cos(a),z=r*1.131*Math.sin(a);
      m.beam([x,y-r*.16,z],[x,y+r*.12,z],.034,steel,j%5===0?strip:0);
    }
    m.lathe(0,0,[[y-r*.046,r*1.145],[y-r*.025,r*1.145]],champagne,strip,40);
    for(const dy of [-.16,.12]) m.lathe(0,0,[[y+r*dy-.052,r*1.15],[y+r*dy+.052,r*1.15]],champagne,strip,40);
    for(const dy of [-.56,.56]) m.lathe(0,0,[[y+r*dy-.06,r*.813],[y+r*dy+.06,r*.813]],0xff87ab,strip,32);
    if(r>3){
      // Inset panoramic walkway under the sphere, held by radial knees.
      const y0=y-r*.43;
      m.lathe(0,0,[[y0-.067,r*.858],[y0,r*.991],[y0+.126,r*.991],[y0+.143,r*.883]],steel,0,32);
      m.lathe(0,0,[[y0+.126,r*.984],[y0+.384,r*.994]],0x435980,pearlDeck,32);
      m.lathe(0,0,[[y0+.384,r*.994],[y0+.413,r*.919]],steel,0,32);
      for(let j=0;j<16;j++){
        const a=j*tau/16;
        const at=(reach:number,h:number):V=>[r*reach*Math.cos(a),y0+h,r*reach*Math.sin(a)];
        m.beam(at(.853,-.254),at(.984,.018),.045,bronze);
        m.beam(at(.986,.096),at(.995,.39),.032,steel);
      }
    }
  }
  for(const y of [34.7,35.6,36.5,38.2,39.15]) {
    m.lathe(0,0,[[y,.78],[y+.13,.79],[y+.17,.64]],champagne,strip,16);
  }
  m.lathe(0,0,[[41,.46],[45,.35],[49,.23],[54.88,.074]],steel,0,12);
  for (let j=0;j<8;j++) {
    const y=42.9+j*1.53, r=.46-.042*j;
    m.lathe(0,0,[[y,r],[y+.43,r-.013]],j%2?0xff3459:ice,strip,10);
  }
  m.orb(0,54.92,0,.21,.26,0xff2849,beacon,10);
}

function shanghaiTower(m: DistrictModel) {
  // The seam and the three glass lobes rotate together. Keep the crown open around a recessed roof.
  const at = (t:number,a:number):V => {
    const turn=a+t*tau/3;
    const r=(4.93-2.07*t)*(1+.13*Math.cos(3*a)-.068*Math.cos(6*a));
    const cut=Math.max(0,(t-.88)/.12)*(1+Math.sin(a+.6))*1.13;
    return [r*Math.cos(turn),63.2*t-cut,r*Math.sin(turn)];
  };
  const row=(t:number) => Array.from({length:48},(_,i)=>at(t,tau*i/48));
  m.surface(Array.from({length:37},(_,i)=>row(i/36)),0x417ca8,glass);
  for (let i=0;i<12;i++){
    const a=i*tau/12;
    const seam=Array.from({length:37},(_,j)=>{
      const [x,y,z]=at(j/36,a);
      return [x*1.012,y,z*1.012] as V;
    });
    for(let j=1;j<seam.length;j++)m.beam(seam[j-1],seam[j],i%4===0?.088:.036,i%4===0?ice:steel,i%4===0?strip:0);
  }
  for(const t of [.104,.216,.325,.432,.538,.64,.742,.841,.92,.966,1]) {
    const belt=row(t).map(([x,y,z]):V=>[x*1.025,y,z*1.025]);
    const thickness=t===1?.4:t>.91?.18:.091;
    m.surface([belt,belt.map(([x,y,z])=>[x,y-thickness,z])], t===1?champagne:ice,strip);
  }
  m.lathe(0,0,[[59.4,3.09],[60,2.96],[60,0]],0x355372,0,32);
  m.lathe(0,0,[[60,1.78],[61.1,1.78],[61.12,0]],ice,strip,24);
  m.orb(0,61.42,0,.21,.21,0xff4259,beacon);
  m.lathe(0,0,[[0,6.68],[1.5,6.5],[2.31,4.6]],steel,glass,24);
}

function financialCenter(m: DistrictModel) {
  // Taper the piers independently so the sky is visible through the trapezoid from either bank.
  const slab=(x0:number,x1:number,y:number,d:number):V[] => [[x0,y,-d],[x1,y,-d],[x1,y,d],[x0,y,d]];
  m.surface([slab(-4,4,0,3.8),slab(-3.74,3.74,12,2.94),slab(-3.06,3.06,40.2,1.15)],0x336584,glass);
  m.box(0,40.1,0,6.12,.24,2.32,ice,strip);
  m.box(0,47.91,0,5.55,1.29,1.85,0x4473af,glass);
  m.box(0,49,0,5.72,.21,2.06,ice,strip);
  m.box(0,47.86,0,5.55,.15,2.05,champagne,strip);
  for (const s of signs) {
    m.surface([slab(s*1.35,s*3.06,40.2,1.15),slab(s*2.06,s*2.77,48,.93)],0x42648e,glass);
    for(const f of signs) {
      m.beam([s*1.35,40.22,f*1.15],[s*2.06,47.93,f*.93],.083,ice,strip);
      m.beam([s*4,0,f*3.8],[s*3.74,12,f*2.94],.067,steel);
      m.beam([s*3.74,12,f*2.94],[s*3.06,40.2,f*1.15],.082,ice,strip);
      m.beam([s*3.06,40.2,f*1.15],[s*2.77,49,f*.93],.082,ice,strip);
      m.beam([s*3.98,.2,f*3.84],[0,40,f*1.19],.045,steel);
    }
    m.orb(2.65*s,49.29,0,.14,.16,0xff4762,beacon);
  }
}

function jinMao(m: DistrictModel) {
  const levels=[0,6.5,12,16.8,21,24.6,27.7,30.3,32.5,34.3,35.8,37.1];
  for(let i=1;i<levels.length;i++) {
    const y=levels[i-1], top=levels[i], r=3.95-i*.288;
    const edge=ring(top,r,8,Math.PI/8);
    m.surface([ring(y,r,8,Math.PI/8),edge],0x81643e,goldGlass);
    m.lathe(0,0,[[top-.37,r],[top-.26,r+.23],[top-.09,r+.23],[top,r-.06],[top,r-.39]],bronze,0,8);
    m.lathe(0,0,[[top-.19,r+.24],[top-.07,r+.24]],champagne,strip,8);
    for(const [x,,z] of edge) {
      m.beam([x,y,z],[x,top+.18,z],.113,bronze);
      m.beam([1.025*x,y,z*1.025],[1.025*x,top+.1,z*1.025],.048,champagne,strip);
    }
  }
  m.lathe(0,0,[[37,.91],[38,.46],[38.3,.23],[42.05,.043]],champagne,strip);
  for(let i=0;i<5;i++)m.lathe(0,0,[[37.4+i*.45,.8-i*.118],[37.55+i*.45,.79-i*.118]],bronze);
  m.orb(0,42.12,0,.16,.2,0xff3636,beacon);
}

// Read the top edge of each mapped wall quad, grouped by the perimeter distance
// written by buildingGeometryBuffers. Roof equipment follows the actual footprint.
function rooflines(m:DistrictModel,city:BufferGeometry) {
  const pos=city.getAttribute('position'),wall=city.getAttribute('aWall'),meta=city.getAttribute('aMeta');
  for(let i=0;i+3<pos.count;i++) {
    if(meta.getY(i)<105 || wall.getX(i)!==0 || wall.getY(i)!==0) continue;
    const x=pos.getX(i),z=pos.getZ(i);
    if(x<5 || x>260 || z< -250 || z> -16) continue;
    const ring:V[]=[];
    let cx=0,cz=0;
    for(let j=i;j+3<pos.count && wall.getY(j)===0 && (j===i || wall.getX(j)>0);j+=4) {
      const px=pos.getX(j),pz=pos.getZ(j);
      cx+=px;cz+=pz;
      ring.push([px,pos.getY(j+3),pz]);
    }
    if(ring.length<3) continue;
    cx/=ring.length;cz/=ring.length;
    const seed=meta.getZ(i),y=ring[0][1],h=.41+seed*.92;
    const edge=(r:number,dy:number)=>ring.map(([a,b,c]):V=>[cx+(a-cx)*r,b+dy,cz+(c-cz)*r]);
    const light=seed>.67?0xe3a665:0x6096c2;
    m.surface([edge(1.012,-.13),edge(1.012,.06),edge(.9,.06)],0x54687c);
    m.surface([edge(.78,0),edge(.78,h*.76),edge(.68,h),edge(0,h)],0x344458);
    m.surface([edge(.79,h*.57),edge(.79,h*.69)],light,strip);
    if(seed>.46) {
      m.beam([cx,y+h,cz],[cx,y+h+seed*1.89,cz],.048,steel);
      m.orb(cx,y+h+seed*1.89,cz,.088,.11,0xff352d,beacon,5,3);
    }
    if(seed<.45 && ring.length<10) {
      for(const [a,b,c] of edge(1.013,0))m.beam([a,b*.14,c],[a,b,c],.041,light,strip);
    }
  }
}

// Share all four architectural finishes and draw the skyline as one indexed mesh.
export function buildShanghaiSkyline(terrain:Terrain,city?:BufferGeometry) {
  const m=new DistrictModel();
  function place(build:(model:DistrictModel)=>void,x:number,z:number,yaw=0) {
    const start=m.xyz.length, base=terrain.at(x,z), c=Math.cos(yaw), s=Math.sin(yaw);
    build(m);
    for(let i=start;i<m.xyz.length;i+=3) {
      const dx=m.xyz[i], dz=m.xyz[i+2];
      m.xyz[i]=x+dx*c+dz*s;
      m.xyz[i+1]+=base;
      m.xyz[i+2]=z-dx*s+dz*c;
    }
  }
  place(pearlTower,145.22,-153.56);
  place(shanghaiTower,203.25,-83.29);
  place(financialCenter,218.99,-94.57,-1.18);
  place(jinMao,203.68,-102.25,.35);
  if(city)rooflines(m,city);
  return m.finish();
}
