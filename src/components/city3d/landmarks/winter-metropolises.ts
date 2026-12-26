import {DistrictModel, ivory, signs, tau, type V} from './district-kit';
import {brass, ice, plaza, steel, trace} from './places';
import {galleryRail} from './metro';

const glass=16, glow=17, amber=0xffbd61, iron=0x73503d, dark=0x263246;
const radial=(a:number,r:number,h:number):V=>[r*Math.cos(a),h,r*Math.sin(a)];

// Four open iron legs. Interpolate the inner and outer edge separately, so the
// piers form a single shaft only above the second public observation gallery.
export const eiffelSections=[
  [.25,6.22,4.31],[1.83,5.54,3.85],[3.28,4.86,3.27],[4.46,4.31,2.86],[5.71,3.79,2.44],
  [6.62,3.41,2.18],[7.81,3.03,1.82],[9.1,2.62,1.44],[10.41,2.18,1.06],[11.59,1.87,.82],
  [12.45,1.67,.68],[13.62,1.46,.52],[14.94,1.26,.39],[16.18,1.11,.26],[17.42,.99,.17],
  [18.63,.86,.081],[20.01,.76,0],[21.6,.68,0],[23,.62,0],[24.5,.57,0],[26,.52,0],[27.6,.47,0],
];
export function eiffel(m:DistrictModel){
  m.box(0,-1,0,19.9,1.21,23.9,0xb5977b,8);
  for(const s of signs){
    for(const t of signs){
      m.box(5.26*s,.21,5.26*t,2.43,.45,2.43,0xa29178,5);
      m.box(s*6.1,.215,t*9.74,6.99,.077,3.44,0x546337);
    }
    for(let j=-10;j<=10;j++){
      m.tree(9*s,.21,j*1.05,.86+.15*Math.cos(j*2));
      if(j%2===0){
        m.beam([7.71*s,.21,j],[7.71*s,1.12,j],.03,dark);
        m.lamp(7.71*s,1.19,j,.084);
      }
    }
  }
  for(let face=0;face<4;face++){
    const at=(x:number,y:number,z:number):V=>[[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][face] as V;
    for(let j=1;j<eiffelSections.length;j++){
      const [y,a,b]=eiffelSections[j-1],[h,c,d]=eiffelSections[j];
      for(const side of signs){
        const p=(u:number)=>at(side*(b+u*(a-b)),y,a);
        const q=(u:number)=>at(side*(d+u*(c-d)),h,c);
        m.beam(p(1),q(1),.05+.013*a,iron,0,.05+.013*c);
        m.beam(p(0),q(0),.046+.01*a,iron);
        m.beam(p(.5),q(.5),.027,brass);
        m.beam(p(0),p(1),.046,iron);
        m.beam(p(0),q(1),.043,brass,glow);
        m.beam(p(1),q(0),.038,iron);
        if(b>0){
          m.beam(at(side*b,y,b),at(side*d,h,d),.068,iron);
          m.beam(at(side*b,y,b),q(0),.042,iron);
          m.beam(p(0),at(side*d,h,d),.036,brass);
        }
      }
      if(j>=10&&j<=16)m.beam(at(-d,h,c),at(d,h,c),.039,iron);
    }
    // The decorative arch hangs from the first floor on short vertical struts.
    const arch=Array.from({length:33},(_,k)=>{
      const t=(k-16)/16,h=1.36+3.55*Math.sqrt(1-t*t);
      const x=t*4.49,z=6.29-.44*h;
      m.beam(at(x,h,z),at(t*3.68,5.71,3.83),.026,brass);
      return at(x,h,z);
    });
    trace(m,arch,.116,iron,0,false);
    trace(m,arch.map(([x,y,z]):V=>[x,y+.2,z]),.046,amber,glow,false);
    for(const [y,r,h] of [[5.61,3.85,.71],[11.42,2.05,.86],[27.52,.98,1.22]]){
      for(let k=-12;k<=12;k++){
        const x=k*r/12;
        m.beam(at(x,y,r),at(x,y+h,r),.025,iron);
        if(k%2===0)m.beam(at(x,y+h,r),at(x,y+h+.22,r),.018,brass);
      }
      m.beam(at(-r,y+h+.21,r),at(r,y+h+.21,r),.023,brass);
    }
  }
  for(const [y,r,h] of [[5.61,3.85,.71],[11.42,2.05,.86],[27.52,.98,1.22]]){
    m.box(0,y,0,r*1.96,h,r*1.96,0x573c2b,3);
    for(const v of [y,y+h])m.box(0,v,0,r*2.04,.094,r*2.04,amber,glow);
  }
  m.lathe(0,0,[[28.7,.71],[29.53,.49],[29.68,.6],[30.01,.27],[32.98,.044]],brass,0,12);
  m.orb(0,32.96,0,.095,.15,0xff3926,11);
}

// The SkyPark is swept along a shallow curve, with a rounded cantilever and
// different profiles for the brushed-metal belly, illuminated lip and planting.
export const parkZ=(x:number)=>.0058*x*x-.34;
export function skyEdge(t:number):V{
  const x=1+17.46*Math.cos(t);
  return [x,20.94+.005*Math.max(0,x-11)**2,parkZ(x)+2.38*Math.sin(t)];
}
export function marina(m:DistrictModel){
  m.box(0,-1,0,38.6,1.23,14.8,0x938878,8);
  for(const x of [-10.7,0,10.7]){
    for(const s of signs){
      const wall=(t:number,u:number,r:number):V=>{
        const px=x+u*(3.21+.61*t);
        return [px,.24+19.84*t,parkZ(px)+s*(r+.75+2.95*(1-t)**3)];
      };
      const loops=Array.from({length:13},(_,j)=>[wall(j/12,-1,0),wall(j/12,1,0),wall(j/12,1,-1.38),wall(j/12,-1,-1.38)]);
      m.surface(loops,0x457895,glass);
      for(let j=-9;j<=9;j++)trace(m,loops.map((_,i)=>wall(i/12,j/9,.047)),j%9===0 ? .105 : .032,ivory,0,false);
      for(let j=1;j<55;j++){
        const t=j/55;
        m.beam(wall(t,-1,.049),wall(t,1,.049),.028,j%11?steel:ice,j%11?0:glow);
      }
      for(const u of signs){
        trace(m,loops.map((_,i)=>wall(i/12,u,-1.3)),.094,ivory,0,false);
        m.beam(wall(.03,u,-.68),wall(.65,u,-.68),.105,steel);
      }
    }
    m.box(x,.24,parkZ(x),6.5,3.14,5.76,0x795039,3);
    m.box(x,1.12,parkZ(x)-4.3,7.58,.2,2.21,ivory);
    for(let j=-3;j<=3;j++)m.lamp(x+j,1.11,parkZ(x)-5.4,.093);
  }
  // Barrel-vaulted skylights span the existing low-rise waterfront mall roofs.
  for(const [x0,x1,z] of [[-32,-14,-15.2],[-6,5.45,-14.1],[9.3,18.3,-15.5]]){
    const vault=Array.from({length:23},(_,i)=>{
      const x=x0+(x1-x0)*i/22;
      return Array.from({length:13},(_,k):V=>{
        const a=k*Math.PI/12;
        return [x,2.32+1.58*Math.sin(a),z+3.16*Math.cos(a)-.002*x*x];
      });
    });
    m.surface(vault,0x386d7d,glass,false);
    for(const arch of vault)trace(m,arch,.055,ivory,0,false);
    for(const k of [1,6,11])trace(m,vault.map(row=>row[k]),.062,amber,glow,false);
    for(const row of [vault[0],vault[22]])
      m.surface([row,row.map(([x,,z]):V=>[x,2.26,z])],0x3c646f,glass,false);
  }
  const ring=Array.from({length:96},(_,j)=>skyEdge(j*tau/96));
  m.surface([[-1.43,.61],[-.81,.88],[-.41,.99],[0,1]].map(([dy,k])=>ring.map(([x,y,z]):V=>[x*k,y+dy,z*k])),0xb1c3ce);
  m.surface([ring,ring.map(():V=>[1,20.94,0])],0x637657);
  for(const h of [-.43,0,.29])trace(m,ring.map(([x,y,z]):V=>[x,y+h,z]),h===0 ? .082 : .04,h===0?amber:ivory,glow);
  for(const [x,y,z] of ring)m.beam([x,y,z],[x,y+.3,z],.021,steel);
  for(let j=-14;j<15;j++){
    if(j%3!==1)m.tree(j,21,parkZ(j)+.82,.37+.21*Math.cos(j*2));
    m.tree(j,.23,6.16,.69+.23*Math.sin(j));
    if(Math.abs(j)<10)m.box(j,20.96,parkZ(j)-.82,1.02,.06,1.02,0x32afc7,glow);
  }
}

// Each wing steps back independently, revolving round the triangular spine.
export const burjSteps=[13.7,18.4,23.1,27.8,32.5,37.2,41.9,46.6,51.3,56,60.7,65.4];
export function burjWing(i:number,u:number,y:number):V{
  const a=i*tau/3,r=7.32-1.61*Math.floor(i/3),w=1.54-.064*i;
  return [r*Math.cos(a)+w*Math.cos(a+u),y,r*Math.sin(a)+w*Math.sin(a+u)];
}
export function burj(m:DistrictModel){
  plaza(m,11.85);
  for(let i=0;i<burjSteps.length;i++){
    const top=burjSteps[i],base=i<3 ? .23 : burjSteps[i-3];
    const section=(j:number,y:number)=>burjWing(i,(j/12-.5)*Math.PI,y);
    const outline=(y:number):V[]=>[radial(i*tau/3-Math.PI/2,1.63-.06*i,y),
      ...Array.from({length:13},(_,j)=>section(j,y)),radial(i*tau/3+Math.PI/2,1.63-.06*i,y)];
    const rim=outline(top);
    m.surface([outline(base),rim],0x49809c,glass);
    m.surface([rim,rim.map(():V=>[0,top,0])],steel);
    for(let j=0;j<=12;j++)m.beam(section(j,base),section(j,top),j%3===0 ? .055 : .021,ivory);
    for(let j=1;j<=24;j++){
      const y=base+j*(top-base)/24;
      trace(m,outline(y),j===24 ? .074 : .024,j===24?amber:steel,j===24?glow:0);
    }
    for(const s of signs){
      const a=i*tau/3,side=(h:number,r:number):V=>[r*Math.cos(a)-s*(1.57-.061*i)*Math.sin(a),h,r*Math.sin(a)+s*(1.57-.061*i)*Math.cos(a)];
      for(let j=1;j<=6-Math.floor(i/3);j++)m.beam(side(base,j),side(top,j),.047,ivory);
    }
  }
  m.lathe(0,0,[[.24,2.4],[24,2.14],[47,1.59],[61,1.14],[68,.78],[72,.53],[74,.32],[82.8,.057]],0x87afc9,glass,24);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    trace(m,[radial(a,1.2,60),radial(a,.82,68),radial(a,.59,72),radial(a,.31,74)],.056,ivory,glow,false);
  }
  for(let j=0;j<10;j++)m.lathe(0,0,[[73+j*.88,.38-.029*j],[73.32+j*.88,.38-.029*j]],ivory,glow,12);
  m.orb(0,82.85,0,.127,.19,0xff3745,11);
  for(let j=0;j<3;j++){
    const a=(j+.5)*tau/3,[x,,z]=radial(a,6,0);
    m.lathe(x,z,[[.25,2.76],[1.23,2.39],[1.36,2.65],[1.42,0]],0x2c6275,glass,24);
    galleryRail(m,x,1.42,z,2.35,.22,24,amber);
  }
}

// Concentric drum and four overlapping roof panels on the adjacent stadium.
function rogersCentre(m:DistrictModel){
  const ring=(t:number,r:number,h:number):V=>[-16.35+11.1*r*Math.cos(t),h,11.8+9.36*r*Math.sin(t)];
  const row=(r:number,h:number)=>Array.from({length:64},(_,i)=>ring(i*tau/64,r,h));
  m.surface([row(.99,-.66),row(1,2.49),row(.98,3.55),row(.93,4.29)],0x677887,glass);
  for(const h of [1.1,2.29,3.28,4])trace(m,row(h<3?1.01:.99,h),.074,h===3.28?amber:steel,h===3.28?glow:0);
  for(let j=0;j<64;j++)m.beam(ring(tau*j/64,1.01,.03),ring(tau*j/64,.962,4.29),.105,ivory);
  for(let i=0;i<4;i++){
    const panel=Array.from({length:10},(_,j)=>{
      const angle=(i+j/9)*Math.PI/4-Math.PI/2;
      return Array.from({length:33},(_,k)=>{
        const cross=Math.PI*k/32;
        const x=Math.cos(cross)*Math.cos(angle),z=Math.sin(angle);
        const y=4.31+3.98*Math.sin(cross)*Math.cos(angle)+.19*(i%2);
        return [-16.35+10.74*x,y,11.8+9.04*z] as V;
      });
    });
    m.surface(panel,i%2?0xced4dd:0xa4b4c5,0,false);
    for(let j=0;j<9;j++)trace(m,panel[j],j===0 ? .106 : .037,j===0?steel:ivory,0,false);
  }
}

// Tapered Y-shaped slipform shaft with three recessed elevator channels.
export function cnTower(m:DistrictModel){
  plaza(m,7.88);
  rogersCentre(m);
  m.lathe(0,0,[[.24,4.8],[1.27,4.5],[1.34,4.9],[1.54,4.05],[1.54,0]],0x3f657c,glass,36);
  m.lathe(0,0,[[1.27,4.86],[1.37,4.91]],amber,glow,36);
  for(let k=0;k<3;k++){
    const a=k*tau/3;
    const shaft=(y:number,r:number)=>[[-.6,.46],[.6,.46],[.32,1],[-.32,1]].map(([s,t]):V=>
      [r*(t*Math.cos(a)-s*Math.sin(a)),y,r*(t*Math.sin(a)+s*Math.cos(a))]);
    const levels=[[.23,3.12],[3.4,2.45],[13,1.83],[27,1.28],[33.4,1.11]];
    const rows=levels.map(([y,r])=>shaft(y,r));
    m.surface(rows,0xc5b59e,5);
    for(const i of [2,3])trace(m,rows.map(row=>row[i]),.041,ivory,glow,false);
    const channel=levels.map(([y,r])=>radial(a+Math.PI/3,r*.76,y));
    trace(m,channel,.24,dark,0,false);
    trace(m,levels.map(([y,r])=>radial(a+Math.PI/3,r*.76+.24,y)),.058,ice,glow,false);
  }
  m.lathe(0,0,[[.24,1.66],[33.2,.64],[43.55,.59],[45.5,.41]],ivory,0,24);
  m.lathe(0,0,[[31.7,1.12],[33.29,2.81],[33.7,3.08],[34.08,3.23],[35.35,2.94],[35.82,2.19],[36.76,1.46],[37.25,.61]],0x436c88,glass,48);
  for(const [h,r] of [[33.41,3.02],[34.03,3.26],[34.77,3.15],[35.39,3.01],[36.05,2.07],[36.55,1.74],[37,1.27]]){
    m.lathe(0,0,[[h,r],[h+.094,r]],h===34.77?0xff4333:ivory,glow,48);
  }
  for(let j=0;j<48;j++){
    const a=tau*j/48;
    m.beam(radial(a,3.24,34.09),radial(a,2.98,35.38),.033,ivory);
    m.beam(radial(a,1.11,31.67),radial(a,2.92,33.46),.032,steel);
  }
  galleryRail(m,0,35.54,0,2.76,.29,48,steel);
  m.lathe(0,0,[[43.31,.6],[44.42,1.27],[44.91,1.27],[45.14,1.46],[45.46,.4]],steel,glass,32);
  for(let j=0;j<14;j++){
    const y=45.36+j*.708,r=.46-.028*j;
    m.lathe(0,0,[[y,r],[y+.71,r-.028]],j%2?0xdd422a:ivory,glow,12);
  }
  m.orb(0,55.31,0,.13,.17,0xff4227,11);
}

// Nine bundled tubes. Only exposed walls receive glazing bars and service floors.
export const willisHeights=[[20.1,35.8,26.4],[35.8,44.2,35.8],[26.4,44.2,20.1]];
export function willis(m:DistrictModel){
  const pitch=2.51;
  m.box(0,-.42,0,14.65,.64,14.65,0x948b80,8);
  for(const s of signs){
    for(let j=-6;j<=6;j++){
      m.tree(s*6.27,.22,j,.66+.12*Math.sin(j));
      if(j%2===0)m.lamp(j,.71,6.41*s,.085);
    }
    m.box(0,1.22,s*4.26,6.88,.2,1.95,dark);
    m.box(0,1.16,s*4.26,6.75,.065,1.91,amber,glow);
    for(let j=-3;j<=3;j++)m.box(j,.24,s*4.99,.092,.96,.098,steel);
  }
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x=(i-1)*pitch,z=(j-1)*pitch,h=willisHeights[i][j];
    m.box(x,.22,z,pitch,h-.22,pitch,0x1d3348,glass);
    m.box(x,h-.27,z,pitch+.029,.29,pitch+.029,dark);
    m.box(x,h+.02,z,1.72,.35,1.65,0x384856);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const low=willisHeights[i+dx]?.[j+dz]??.22;
      if(low>=h)continue;
      const side=(t:number,y:number):V=>[x+pitch*(dx*.508+dz*t),y,z+pitch*(dz*.508-dx*t)];
      for(let k=-5;k<=5;k++)m.beam(side(k/10,low),side(k/10,h),Math.abs(k)===5 ? .069 : .035,dark);
      for(let k=low+.39;k<h;k+=.401)m.beam(side(-.5,k),side(.5,k),.026,0x24303e);
      for(const y of [11.65,19.65,25.86,35.15,h-.45]){
        if(y<low||y>=h)continue;
        for(let k=0;k<4;k++)m.beam(side(-.5,y+k*.091),side(.5,y+k*.091),.055,0x141e31);
        m.beam(side(-.5,y+.38),side(.5,y+.38),.024,ice,glow);
      }
    }
    if(h===44.2){
      m.lathe(x,z,[[44.2,.36],[45.5,.31],[46,.2],[50,.14],[52.7,.063]],ivory,glow,12);
      for(let k=0;k<7;k++)m.lathe(x,z,[[45+k,.26-k*.016],[45.18+k,.26-k*.016]],steel,0,8);
      m.orb(x,52.7,z,.115,.16,0xff3926,11);
    }
  }
}
