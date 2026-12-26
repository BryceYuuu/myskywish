import {DistrictModel, signs, tau, ivory, type V} from './district-kit';
import {brass, ice, steel, trace} from './places';
import {aerial, envelope, galleryRail} from './metro';

import {bambooClouds,exchangeCrown} from './eastern-details';

const glass=16, led=17, alloy=0xc7d6dc, teal=0x45cab6;

// Raised concourse, perimeter paving, curtain wall entrances and recessed light strips.
function concourse(m:DistrictModel,w:number,d:number,h:number,accent:number,[extendX,extendZ]:[number,number]=[0,0]){
  // Widen only the street-facing edges of the paving. Signed extensions
  // keep the opposite curb, the podium and its entrances in place.
  m.box(extendX/2,-2,extendZ/2,w+2.2+Math.abs(extendX),2.24,d+2.2+Math.abs(extendZ),0x898483,8);
  m.box(0,.24,0,w,h,d,0x223d4b,glass);
  for(const s of signs){
    for(let j=-6;j<=6;j++){
      m.box(j*w/12,.24,s*d*.501,.089,h,.15,alloy);
      m.box(s*w*.501,.24,j*d/12,.15,h,.089,alloy);
    }
    for(let j=-2;j<=2;j++){
      m.tree(w*j*.21,.22,s*(d*.5+.63),.43+.19*Math.abs(j));
      m.lamp(s*(w*.5+.66),.73,j*d*.21,.066);
    }
    m.box(0,.92,s*(d*.5+.29),w*.31,.11,1.1,alloy);
    m.box(0,.88,s*(d*.5+.84),w*.31,.042,.05,brass,10);
  }
  for(let j=1;j<=4;j++)m.box(0,.19+h*j/4,0,w+.21,.102,d+.21,j===4?accent:steel,j===4?led:0);
  m.box(0,h+.25,0,w,.038,d,0x384657,8);
}

// Two IFC. The ribs split into separate silver fins above the last occupied level.
export function ifc(m:DistrictModel){
  concourse(m,11,8,1.47,ice,[1.39,-1.24]);
  const point=(t:number,a:number):V=>{
    const r=(4.06-.48*t-.82*t**5)*(1.-.046*Math.cos(4*a));
    return [r*Math.cos(a),1.6+36.68*t,r*.85*Math.sin(a)];
  };
  envelope(m,point,40,24,0x24648a,0x8be5ff,10);
  for(let j=0;j<40;j++){
    const a=tau*j/40,[x,y,z]=point(1,a),rise=1.23+2.12*Math.abs(Math.sin(a*2))**1.55;
    const q:V=[x*.86,y+rise,z*.86];
    m.beam([x,y-.2,z],q,.105,alloy,0,.068);
    m.beam([x*1.02,y,z*1.02],q,.038,ice,led);
  }
  for(const t of [.24,.49,.73,.94])for(const step of [0,.005,.01])
    trace(m,Array.from({length:40},(_,i)=>point(t+step,tau*i/40)),.061,step===0?ice:steel,step===0?led:0);
  m.lathe(0,0,[[38,2.45],[39.5,2.08],[39.5,0]],0x58abcf,glass,24);
  galleryRail(m,0,39.52,0,1.96,.39,24,ice);
  exchangeCrown(m,point);
}

export function taipei(m:DistrictModel){
  concourse(m,12.4,10.2,2.3,teal,[.64,1.73]);
  // Four chamfered corners and eight splayed bamboo sections with a recessed collar.
  function tier(y:number,h:number,lo:number,hi:number){
    const loop=(t:number):V[]=>{
      const a=lo+(hi-lo)*t,b=a*.8,v=y+h*t;
      return [[a,v,b],[b,v,a],[-b,v,a],[-a,v,b],[-a,v,-b],[-b,v,-a],[b,v,-a],[a,v,-b]];
    };
    const top=loop(1);
    m.surface([loop(0),top,top.map(()=>[0,y+h,0])],0x11655f,glass);
    for(const s of signs)for(let i=-5;i<=5;i++){
      const t=i*.159;
      for(const k of [true,false]){
        const p=(v:number,r:number):V=>k?[s*r,v,r*t]:[r*t,v,s*r];
        m.beam(p(y,lo),p(y+h,hi),.036,0x3e9088);
      }
      if(i===0){
        m.orb(s*(hi+.015),y+h-.45,0,.201,.215,brass,10);
        m.orb(0,y+h-.45,s*(hi+.015),.201,.215,brass,10);
      }
    }
    trace(m,loop(.94),.083,0x539c93);
    trace(m,top,.049,teal,led);
    trace(m,loop(.09),.041,brass,10);
  }
  tier(2.34,8.88,3.68,2.22);
  for(let i=0;i<8;i++)tier(11.22+i*3.6,3.6,2.18,2.87);
  tier(40,3.65,1.82,1.34);
  bambooClouds(m);
  m.lathe(0,0,[[43.65,1.38],[44.6,1.32],[45.5,.64],[46,.29],[50.8,.045]],brass,10,12);
  for(let i=0;i<6;i++)m.lathe(0,0,[[46+.62*i,.36-.032*i],[46.17+.62*i,.36-.032*i]],teal,led,12);
}

export function macau(m:DistrictModel){
  concourse(m,9,6.2,1.15,0xe0c08a,[-1.17,1.69]);
  m.lathe(0,0,[[0,1.67],[5,1.04],[18.9,.74],[20.8,.73],[25,.52],[29,.24]],0xd2c8b7,5,36);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    m.beam([1.56*Math.cos(a),.72,1.56*Math.sin(a)],[.73*Math.cos(a),19.4,.73*Math.sin(a)],.041,ivory,0,.026);
    m.beam([.69*Math.cos(a),18.5,.69*Math.sin(a)],[2.71*Math.cos(a),20.9,2.71*Math.sin(a)],.085,alloy);
  }
  m.lathe(0,0,[[19,.83],[20.48,2.65],[20.71,2.78],[22.12,2.54],[22.42,2.13],[23,1.78],[23.43,.71]],0x175677,glass,48);
  for(const [y,r] of [[20.46,2.76],[20.71,2.82],[21.3,2.74],[22.11,2.62],[22.46,2.24],[23,1.9]]){
    m.lathe(0,0,[[y,r],[y+.064,r]],ivory,10,48);
    galleryRail(m,0,y,0,r,.12,32,0xe2995b);
  }
  for(let i=0;i<5;i++)m.lathe(0,0,[[24+i*.73,.87-.09*i],[24.18+i*.73,.81-.09*i]],0xee5962,led,24);
  aerial(m,0,27,0,6.8);
}

export function kaohsiung(m:DistrictModel){
  concourse(m,14,9.2,1.9,ice,[-.78,2]);
  // The two lower shafts leave the central arch open through the full depth.
  for(const s of signs){
    const x=s*4;
    m.box(x,2,0,4.26,15.4,6.65,0x18424d,glass);
    for(let j=0;j<5;j++)m.box(x-s*j*.46,14.5+j*.48,0,4.29,1.69,6.48,0x165965,glass);
    for(const k of signs){
      for(let i=-3;i<=3;i++)m.box(x+i*.64,2,k*3.34,.072,15.7,.12,i===0?ice:steel,i===0?led:0);
      m.beam([x*.48,14.1,k*3.37],[0,16.6,k*3.37],.086,ice,led);
    }
    for(let i=0;i<4;i++)m.box(x,16+i*.41,0,4.52-.32*i,.44,6.8-.23*i,steel,i===3?led:0);
  }
  for(let i=0;i<4;i++){
    const y=16.7+i*3.37,w=7.9-i*1.02;
    m.box(0,y,0,w,3.39,w*.91,0x0f485a,glass);
    for(let j=0;j<3;j++)m.box(0,y+2.82+j*.23,0,w+.12,.11,w*.91+.12,alloy,j===2?led:0);
    for(const s of signs)for(let k=-4;k<=4;k++)m.box(k*w/8,y,s*w*.46,.084,3.38,.12,steel);
  }
  m.lathe(0,0,[[30,3.32],[31,2.43],[32.2,.53]],0x5997b3,glass,4);
  aerial(m,0,31,0,3.8);
}

export function ningbo(m:DistrictModel){
  concourse(m,11.8,10.6,2.27,alloy,[-1,0]);
  // The chamfered corner facets widen towards the lantern.
  const point=(t:number,a:number):V=>{
    const r=(4.54-.36*t-.94*t**5)*(1-.071*Math.cos(a*4)*Math.cos(t*2.1));
    return [r*Math.cos(a),2.5+37.96*t,r*Math.sin(a)];
  };
  envelope(m,point,32,32,0x467591,0x9fdafa,8);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    for(const s of signs)trace(m,Array.from({length:25},(_,j)=>point(j/24,a+s*(.011+.2*(j/24)**4))),.052,ivory,0,false);
  }
  for(let j=0;j<8;j++)trace(m,Array.from({length:32},(_,i)=>point(.947+j*.007,i*tau/32)),.047,ice,j%2?led:0);
  galleryRail(m,0,40.5,0,2.88,.38,32,ice);
}

export function nanning(m:DistrictModel){
  concourse(m,12,11,2.08,brass);
  const point=(t:number,a:number):V=>{
    const r=4.13+.42*Math.sin(t*3.6)-.89*t**3;
    return [r*Math.cos(a),2.25+36*t+t**6*(1.21*Math.cos(a)+.57),r*.83*Math.sin(a)];
  };
  envelope(m,point,36,29,0x396579,0xffc379,6);
  for(let i=0;i<12;i++)for(const s of signs){
    const curve=Array.from({length:18},(_,j)=>point(j/17,i*tau/12+s*.137*(1-j/17)));
    trace(m,curve,.051,alloy,0,false);
  }
  for(let j=0;j<12;j++)trace(m,Array.from({length:36},(_,i)=>point(.885+j*.01,i*tau/36)),.048,brass,j%3===0?10:0);
}

export function twinTowers(m:DistrictModel){
  m.box(0,-4,0,18.4,5.8,10.65,0x74767b,5);
  // The street falls from west to east across the front of the towers.
  // Join its two flights with a level pedestrian forecourt at the hillside.
  m.box(-2.63,-1.6,-6.44,3.1,2.05,2.24,0xa59e91,8);
  for(let i=0;i<9;i++){
    const rise=(i+1)*.15;
    m.box(-4.36-i*.36,-1.6,-6.44,.36,2.05+rise,2.24,0xa59e91,8);
    m.box(-.9+i*.36,-2.6,-6.44,.36,3.05-(i+1)*.218,2.24,0xa59e91,8);
  }
  // Blend the foot of the stairs into the downhill verge.
  const bank=[[-7.42,1.8,.64],[-4.18,.45,-.69],[-1.08,.45,-1.56],[2.16,-1.512,-2.51]];
  m.surface(bank.map(([x,y,foot]):V[]=>[
    [x,y-.08,-7.56],[x,y-.16,-7.88],[x,foot,-9.72],
  ]),0x586850,4,false);
  for(const x of [-3.93,-1.33]){
    m.box(x,.45,-7.31,.14,.33,.14,steel);
    m.lamp(x,.84,-7.31,.079);
  }
  for(const s of signs){
    const x=s*5.22;
    const point=(t:number,a:number):V=>{
      const r=(3.91-.73*t*t)*(1-.069*Math.cos(4*a));
      return [x+r*Math.cos(a),1.47+31*t,r*Math.sin(a)];
    };
    envelope(m,point,24,21,0x1f455c,ice,6);
    for(let j=0;j<10;j++)trace(m,Array.from({length:24},(_,i)=>point(.92+j*.0086,i*tau/24)),.057,ice,j%2?led:0);
    for(let i=0;i<24;i++){
      const [px,y,pz]=point(1,tau*i/24);
      m.beam([px,y,pz],[x+(px-x)*.85,y+1.4+.57*Math.cos(tau*i/6),pz*.85],.078,ice,led);
    }
    m.box(0,1.79,s*4.6,17.8,1.5,1.05,0x366281,glass);
    for(let j=-5;j<=5;j++)m.lamp(j*1.64,3.35,s*5,.086);
  }
}

export function tvTower(m:DistrictModel){
  concourse(m,10,9.4,.92,steel,[.8,1.1]);
  const p=(i:number,j:number):V=>{
    const a=tau*i/4+.785,r=.56+4.5*(1-j/20)**2;
    return [r*Math.cos(a),.9+j*.88,r*Math.sin(a)];
  };
  for(let i=0;i<4;i++)for(let j=0;j<20;j++){
    m.beam(p(i,j),p(i,j+1),.078,alloy,led);
    m.beam(p(i,j),p(i+1,j),.046,steel);
    m.beam(p(i,j),p(i+1,j+1),.046,ivory);
    m.beam(p(i+1,j),p(i,j+1),.036,ivory);
  }
  m.lathe(0,0,[[1,.6],[18,.39]],0x7e756e,glass,12);
  for(const [y,r] of [[6,3.2],[16.6,2.31],[19.3,1.38]]){
    m.lathe(0,0,[[y-.69,r*.63],[y,r],[y+.87,r*.92],[y+1,0]],0x2a476b,glass,24);
    for(const k of [0,.28,.83])galleryRail(m,0,y+k,0,r-k*.09,.13,24,0xffaf66);
  }
  aerial(m,0,19.8,0,8.2);
}
