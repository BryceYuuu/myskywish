import {DistrictModel,signs,tau,gold,slate,wood,ivory,cinnabar,type V} from './district-kit';
import {brass,stone,steel,steps,trace} from './places';
import {arch} from './harbour-lights';
import {bays,column,hip,medallion} from './civic-squares';
import {paving,dome,pediment} from './city-arches';

const limestone=0xe7d6ba,brick=0xa44e36,ink=0x222c3d,copper=0x497a75,glass=0x467690,amber=0xffb552;

// Stone arches and their soffits stay open even at street level.
function arcade(m:DistrictModel,x:number,z:number,w:number,n:number,h:number,color:number,side=1,alongZ=false){
  const at=(u:number,v:number,d:number):V=>alongZ?[x+d*side,v,z+u]:[x+u,v,z+d*side];
  for(let i=0;i<n;i++){
    const u=w*((i+.5)/n-.5);
    arch(m,(a,b,c)=>at(u+a,.22+b,c),w/n,h,.32,color);
    m.lamp(...at(u,h-.1,-.18),.055);
  }
  const [a,y,b]=at(0,h+.22,-.14);
  m.box(a,y,b,alongZ?.47:w+.1,.107,alongZ?w+.1:.47,limestone);
}

function steeple(m:DistrictModel,x:number,z:number,y:number,r:number,h:number){
  m.lathe(x,z,[[y,r],[y+.11*h,r*1.14],[y+.23*h,r*.73],[y+.89*h,.042],[y+h,.018]],copper,2,8);
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8;
    m.beam([x+1.14*r*Math.cos(a),y+.11*h,z+1.14*r*Math.sin(a)],[x,y+.9*h,z],.023,brass,10);
  }
  m.orb(x,y+h,z,.071,.102,brass,10);
}

export function pennHall(m:DistrictModel){
  paving(m,16.12,16.12);
  // Four wings surround the courtyard. The north arch opens underneath the clock.
  for(const s of signs){
    m.box(s*5.03,.22,0,2.54,3.72,9.94,limestone,5);
    hip(m,s*5.03,0,2.81,10.19,3.94,1.09,slate);
    for(const y of [.54,1.73,2.88])bays(m,s*6.31,0,y,9.81,.89,11,s,true);
    for(const t of signs){
      const x=t*3.51,z=s*5.1;
      m.box(x,.22,z,5.1,3.75,2.37,limestone,5);
      hip(m,x,z,5.37,2.61,3.95,1.13,slate);
      for(const y of [.54,1.73,2.88])bays(m,x,s*6.3,y,4.81,.88,6,s);
      for(const y of [.41,1.59,2.73,3.81]){
        m.box(x,y,z,5.22,.094,2.58,ivory);
        m.box(s*5.03,y,t*2.45,2.74,.094,4.95,ivory);
      }
      m.box(5.64*t,.22,5.64*s,1.97,4.24,1.97,stone,5);
      bays(m,5.64*t,6.64*s,.63,1.84,3.25,3,s);
      hip(m,5.64*t,5.64*s,2.16,2.16,4.46,1.38,slate);
      steeple(m,5.64*t,5.64*s,5.82,.18,.69);
    }
    arch(m,(u,v,q)=>[u,v+.22,s*(6.52+q)],2.42,2.17,2.74,stone,14);
    m.box(0,2.39,s*5.1,2.43,2.14,2.8,limestone,5);
    bays(m,0,s*6.52,2.58,2.18,1.71,3,s);
    pediment(m,0,s*5.1+1.51,4.51,2.86,.81,3.02,limestone);
  }
  const z=5.08;
  for(const [y,w,h] of [[4.53,2.69,2.56],[7.09,2.36,2.11],[9.2,2.16,2.43]]){
    m.box(0,y,z,w,h,w,limestone,5);
    m.box(0,y+h-.12,z,w+.28,.17,w+.28,ivory);
    for(const s of signs){
      for(const t of signs)column(m,s*w*.5,z+t*w*.5,y,h,.117);
      if(y<9)bays(m,0,z+s*w*.51,y+.17,w*.87,h-.54,3,s);
      bays(m,s*w*.512,z,y+.17,w*.83,h-.54,3,s,true);
    }
  }
  medallion(m,10.34,6.18,.87,true);
  m.lathe(0,z,[[11.62,1.36],[12.41,.92],[13.09,.83],[14.13,.38],[14.24,0]],slate,2,16);
  for(let j=0;j<12;j++)column(m,.964*Math.cos(j*tau/12),z+.964*Math.sin(j*tau/12),12.17,1,.072,steel);
  m.lathe(0,z,[[14.15,.443],[14.44,.252],[14.59,.306],[14.62,0]],copper,5);
  m.beam([0,14.58,z],[0,15.5,z],.193,copper,0,.121);
  m.orb(0,15.62,z,.142,.18,copper);
  m.lathe(0,z,[[15.73,.24],[15.81,.125],[15.88,.119],[15.88,0]],copper);
  m.beam([0,15.38,z],[-.45,15.27,z+.1],.076,copper);
}

// Each side of the warehouse rises to a different crest. Mullions, lights
// and the rolled roof edge follow the same sinusoidal profile.
const quay=[[-5.87,-3.12],[5.74,-3.12],[5.74,3.82],[-5.87,-1.05]];
export function elbPanel(edge:number,u:number,t:number):V{
  const [x,z]=quay[edge],[a,b]=quay[(edge+1)%4];
  const peaks=[10.98,8.31,9.81,9.36];
  const top=peaks[edge]*(1-u)+peaks[(edge+1)%4]*u-(edge===3?.51:2.28)*Math.sin(Math.PI*u)**.79;
  const k=1+.011*Math.sin(u*tau*8)*Math.sin(t*Math.PI);
  return [(x+(a-x)*u)*k,3.86+t*(top-3.86),(z+(b-z)*u)*k];
}
export function elbHall(m:DistrictModel){
  const rim=(h:number,k=1):V[]=>quay.map(([x,z])=>[x*k,h,z*k]);
  m.surface([rim(-1.7,1.11),rim(.31,1.11),rim(.32),rim(3.36)],brick,5);
  m.surface([rim(3.36,1.015),rim(3.51,1.015),rim(3.52,.973),rim(3.85,.973)],ink,3);
  for(let e=0;e<4;e++){
    const n=[36,22,40,7][e];
    const line=(t:number)=>Array.from({length:n+1},(_,i)=>elbPanel(e,i/n,t));
    for(let i=0;i<n;i++){
      const u=i/n,[x,,z]=elbPanel(e,u,0);
      for(let j=0;j<5;j++)m.box(x*1.002,.63+j*.533,z*1.002,.098,.129,.098,(j+i)%5?ink:amber,(j+i)%5?0:17);
      m.surface(Array.from({length:12},(_,j)=>[elbPanel(e,u,j/11),elbPanel(e,(i+1)/n,j/11)]),i%4?0x3b7698:0x6099af,16,false);
      trace(m,Array.from({length:8},(_,j)=>elbPanel(e,u,j/7)),.021,steel,0,false);
    }
    for(let j=0;j<=11;j++)trace(m,line(j/11),j===11?.074:.018,j===11?ivory:steel,0,false);
    const top=line(1);
    m.surface([top,top.map(([x,y,z]):V=>[x*.66,y*.49+3.51,z*.66]),top.map(():V=>[0,7,0])],0xc5dfeb,5,false);
  }
}

export const shopColors=[0x416e68,0xc69257,0xbc2927,0x425271,0x96462d];
export function templeRow(m:DistrictModel){
  paving(m,14.88,10.06,false);
  for(let i=0;i<5;i++){
    const x=(i-2)*2.64,h=[4.02,4.74,4.36,4.97,3.94][i],c=shopColors[i];
    m.box(x,.22,-1.11,2.63,h,4.64,i===2?brick:c,5);
    hip(m,x,-1.11,2.7,4.78,h+.22,.75,slate);
    m.box(x-.94,h+.41,-1.3,.49,.97,.64,brick,5);
    for(let j=0;j<3;j++)m.lathe(x-1.09+.151*j,-1.3,[[h+1.37,.062],[h+1.61,.056]],wood);
    m.box(x,.21,1.28,2.64,1.64,.25,c);
    for(const s of signs){
      m.sash(x+s*.789,.51,1.407,.719,.977);
      for(let k=-2;k<=2;k++)m.box(x+s*.789+k*.168,.51,1.482,.018,1.02,.024,brass);
      column(m,x+s*1.208,1.53,.22,1.42,.079,c);
      m.lamp(x+s*.402,1.48,1.584,.079);
      for(let j=0;j<2;j++){
        const y=2.07+j*(h-1.94)/2;
        m.sash(x+s*.598,y,1.218,.724,.86);
        m.box(x+s*.598,y,1.27,.037,.89,.032,ivory);
        for(const v of [0,.44,.86])m.box(x+s*.598,y+v,1.27,.794,.046,.053,ivory);
        m.box(x+s*.598,y-.17,1.356,.907,.138,.272,copper);
        for(let k=-3;k<=3;k++)m.orb(x+s*.6+k*.127,y,1.493,.096,.087,k%2?0xb62c49:0x537045);
      }
    }
    m.box(x,.23,1.426,.67,1.193,.09,wood);
    m.box(x,.71,1.485,.481,.673,.035,amber,17);
    m.box(x,1.56,1.5,2.59,.335,.24,ink);
    m.box(x,1.884,1.5,2.67,.053,.32,brass);
    for(const s of signs)m.box(x+s*.704,1.705,1.631,.94,.031,.018,brass,10);
    medallion(m,1.717,1.626,.15,false,x);
    if(i!==2)for(let j=-5;j<=5;j++){
      const a=x+j*.207;
      m.surface([[[a-.104,1.556,1.61],[a+.104,1.556,1.61]],
        [[a-.104,1.32,2.09],[a+.104,1.32,2.09]],
        [[a-.104,1.24,2.09],[a+.104,1.24,2.09]]],j%2?c:ivory,0,false);
    }
    m.beam([x+1.17,2.57,1.21],[x+1.17,2.57,2.19],.024,ink);
    m.box(x+1.17,1.99,1.93,.106,.54,.48,c,5);
    for(const z of [2.53,3.75]){
      m.lathe(x,z,[[.22,.19],[.63,.041],[.68,.353],[.73,.354],[.73,0]],wood,0,12);
      for(const s of signs)m.lathe(x+s*.502,z,[[.22,.108],[.5,.105],[.54,.153],[.54,0]],slate);
    }
  }
}

export function grandPlace(m:DistrictModel){
  paving(m,19.38,14.31,false);
  m.box(0,.22,-4.5,16.25,3.17,3.07,limestone,5);
  hip(m,0,-4.5,16.54,3.46,3.39,1.49,slate);
  for(const s of signs){
    arcade(m,s*4.53,-2.21,7.06,9,1.07,limestone);
    for(const y of [1.39,2.47])bays(m,s*4.54,-2.94,y,7.01,.84,10);
    for(let j=0;j<11;j++)steeple(m,s*(1.13+j*.685),-2.82,3.31,.113,j%2?.63:1.07);
    for(let j=0;j<3;j++){
      const z=-.66+j*2.53,h=3.77+.58*Math.cos(j*4+s),x=s*8.11;
      m.box(x,.22,z,2.22,h,2.49,j===1?brick:0xb8946b,5);
      for(const y of [.46,1.53,2.59])bays(m,s*6.985,z,y,2.29,.91,3,-s,true,ivory);
      for(let k=0;k<4;k++)m.box(x,h+.22+k*.283,z,2.19,.29,2.51-k*.52,limestone,5);
      for(const y of [1.42,2.47,3.59,h+.23])m.box(s*6.91,y,z,.153,.084,2.54,brass,10);
      steeple(m,x,z,h+1.33,.253,.674);
    }
  }
  m.box(0,.22,-3.08,2.16,5.09,2.04,stone,5);
  bays(m,0,-2.04,.28,1.88,1.87,1);
  for(const y of [2.41,3.81])bays(m,0,-2.04,y,1.81,1.18,3);
  for(const s of signs)steeple(m,s*.976,-2.07,4.71,.227,1.57);
  for(let i=0;i<3;i++){
    const y=5.19+i*.91,r=.954-.142*i;
    m.lathe(0,-3.08,[[y,r],[y+.81,r],[y+.83,r+.14],[y+.94,r+.14],[y+.94,0]],limestone,5,8);
    for(let j=0;j<8;j++)column(m,r*Math.cos(j*tau/8),-3.08+r*Math.sin(j*tau/8),y,.85,.066);
  }
  steeple(m,0,-3.08,7.98,.642,2.13);
}

export function clothHall(m:DistrictModel){
  paving(m,18.56,12.58);
  m.box(0,.22,0,13.96,2.38,2.33,0xe2b472,5);
  hip(m,0,0,14.11,2.47,2.61,.744,brick);
  for(const s of signs){
    arcade(m,0,s*2.22,13.87,17,1.33,ivory,s);
    m.box(0,1.59,s*1.69,14.1,.15,1.29,brick,2);
    bays(m,0,s*1.19,1.76,13.88,.721,19,s);
    // The Renaissance parapet alternates stone volutes and pointed finials.
    for(let j=-12;j<=12;j++){
      const x=j*.551;
      m.box(x,2.61,s*1.19,.571,.267,.182,limestone);
      m.orb(x,2.865,s*1.19,.227,.159,ivory,5,8,5);
      m.beam([x,2.91,s*1.19],[x,3.297,s*1.19],.078,brick,0,.022);
    }
    const x=s*7.12;
    m.box(x,.22,0,1.64,3.54,3.88,0xedd299,5);
    bays(m,x,1.966,.33,1.63,1.44,1);
    bays(m,x,1.966,2.01,1.63,1.05,2);
    hip(m,x,0,1.94,4.11,3.76,.87,copper);
    for(const t of signs){
      m.lathe(x,t*1.94,[[.22,.347],[3.43,.341],[3.66,.445],[3.91,.396]],brick,5,8);
      steeple(m,x,t*1.94,3.89,.428,1.14);
    }
    for(let j=-2;j<=2;j++){
      const u=j*2.38;
      m.box(u,.22,4.15*s,1.74,.75,1.01,wood,5);
      m.box(u,.96,4.15*s,1.91,.054,1.17,ivory);
      for(const t of signs)m.box(u+t*.78,.95,4.15*s,.056,.577,.056,wood);
      hip(m,u,4.15*s,2.08,1.32,1.49,.369,j%2?copper:brick);
      for(let k=-3;k<=3;k++)m.orb(u+k*.2,1.11,4.31*s,.115,.11,k%2?gold:cinnabar,10);
    }
  }
}

export function comercio(m:DistrictModel){
  paving(m,20.95,18.04,false);
  const ochre=0xefad3d;
  for(const s of signs){
    const x=s*5.39;
    m.box(x,.22,-6.59,7.47,2.73,2.41,ochre,5);
    arcade(m,x,-4.68,7.49,10,1.21,limestone);
    m.box(x,1.45,-5.22,7.52,.155,1.11,ivory);
    hip(m,x,-6.29,7.67,3.36,2.94,.69,brick);
    m.box(s*8.94,.22,1.12,2.09,2.71,12.78,ochre,5);
    arcade(m,s*7.11,1.19,12.67,16,1.21,limestone,-s,true);
    m.box(s*7.51,1.45,1.18,1.18,.155,12.84,ivory);
    hip(m,s*8.62,1.12,3.11,13.13,2.93,.68,brick);
    for(const y of [1.67,2.36]){
      bays(m,x,-5.36,y,7.43,.512,10);
      bays(m,s*7.86,1.23,y,12.51,.512,16,-s,true);
    }
    for(const u of [1.27,1.71])column(m,u*s,-4.341,.22,3.56,.145);
    m.box(s*1.49,.22,-5.77,.91,3.59,2.69,ivory,5);
  }
  arch(m,(u,v,q)=>[u,v+.22,-4.424+q],2.49,3.54,2.76,limestone,18);
  m.box(0,3.76,-5.81,4.17,.266,3.13,ivory);
  m.box(0,4.02,-5.77,3.36,.584,2.79,limestone,5);
  pediment(m,0,-4.29,4.59,3.34,.663,2.96,ivory);
  medallion(m,4.31,-4.33,.34,false);
  for(let i=-2;i<=2;i++){
    const y=5.21-.19*Math.abs(i);
    column(m,i*.689,-4.77,y,.48,.088);
    m.orb(i*.689,y+.536,-4.77,.122,.145,ivory);
  }
  // Bronze equestrian group on the stepped pedestal.
  const z=2.59;
  for(const [h,w] of [[.22,2.49],[.36,2.19],[.54,1.77],[1.59,1.91]])m.box(0,h,z,w,h===.54?1.05:.19,w*.756,ivory,5);
  m.beam([-.491,2.19,z],[.454,2.19,z],.222,copper);
  for(const s of signs)for(const t of signs)m.beam([s*.32,2.13,z+.142*t],[s*.42,1.77,z+.181*t],.055,copper);
  m.beam([.387,2.26,z],[.588,2.69,z],.147,copper,0,.092);
  m.beam([.557,2.65,z],[.88,2.57,z],.105,copper);
  m.beam([0,2.28,z],[0,2.83,z],.118,copper);
  m.orb(0,2.97,z,.114,.147,copper);
}

// The lobby is behind the sloping marble walks. Build each folded slab with
// a matching underside so the waterfront edge is visible at grazing angles.
export const operaWalks:V[][]=[
  [[-9.7,.61,5.82],[8.99,.61,5.82],[6.09,1.11,3.12],[-5.7,1.11,3.12]],
  [[-9.7,.61,5.82],[-5.7,1.11,3.12],[-5.7,3.15,-3.02],[-9.61,2.31,-3.04]],
  [[8.99,.61,5.82],[9.38,2.49,-3.03],[6.09,3.15,-3.02],[6.09,1.11,3.12]],
  [[-5.7,2.76,1.43],[6.09,2.76,1.43],[6.09,3.16,-3.03],[-5.7,3.16,-3.03]],
  [[-9.61,2.31,-3.04],[9.38,2.49,-3.03],[9.36,1.82,-5.53],[-9.61,1.89,-5.53]],
];
export function fjordOpera(m:DistrictModel){
  m.box(0,-1.92,0,19.44,2.51,11.67,limestone,5);
  for(const slab of operaWalks){
    m.surface([slab,slab.map(([x,y,z]):V=>[x,y-.19,z])],ivory,5);
    const [a,b,c,d]=slab;
    m.surface([[a,b],[d,c]],0xf2f1ed,5,false);
    trace(m,slab,.029,steel);
    for(let i=1;i<17;i++){
      const t=i/17,mix=(u:V,v:V):V=>u.map((p,j)=>p+t*(v[j]-p)) as V;
      m.beam(mix(a,b),mix(d,c),.013,stone);
    }
  }
  m.box(.21,.56,-1.16,11.7,2.26,5.06,glass,16);
  for(let i=-17;i<=17;i++){
    const x=i*.328+.19;
    m.beam([x,.59,1.381],[x,2.76,1.381],.026,i%5?steel:brass);
    if(i%3===0)m.lamp(x,.69,1.61,.065);
  }
  for(const y of [1.42,2.18])m.box(.19,y,1.412,11.81,.05,.063,steel);
  m.box(1.41,2.97,-1.67,4.81,1.446,3.71,0x9cb4bc,16);
  for(let i=0;i<32;i++)m.box(-.97+i*.153,3.15,.21,.018,1.29,.04,ivory);
  m.box(1.41,4.41,-1.67,4.94,.094,3.83,limestone);
  for(const s of signs){
    m.box(s*7.44,.57,-1.58,3.92,1.27,7.1,steel,16);
    for(let j=0;j<10;j++)m.lamp(s*9.45,.84,-4.67+j*.92,.064);
  }
}

export const hiveRadius=(i:number)=>3.108-i*.125;
export function beehive(m:DistrictModel){
  paving(m,13.32,13.54);
  m.lathe(0,0,[[.22,3.26],[1.03,3.26],[1.19,3.44],[1.27,3.44],[1.28,0]],stone,5,48);
  steps(m,0,4.67,2.29,1.27,9,.179);
  for(let i=0;i<9;i++){
    const y=1.28+i*.482,r=hiveRadius(i);
    m.lathe(0,0,[[y,r],[y+.442,r-.09]],glass,16,64);
    m.lathe(0,0,[[y+.39,r+.1],[y+.477,r+.084],[y+.486,r-.32]],ivory,5,64);
    for(let j=0;j<48;j++){
      const a=j*tau/48;
      m.beam([r*Math.cos(a),y,r*Math.sin(a)],[(r-.05)*Math.cos(a),y+.461,(r-.05)*Math.sin(a)],.033,steel);
    }
  }
  for(let j=0;j<24;j++)column(m,3.236*Math.cos(j*tau/24),3.236*Math.sin(j*tau/24),.23,1,.081);
  m.lathe(0,0,[[5.61,2.16],[5.82,2.023],[6.44,1.067],[6.56,.88],[6.56,0]],copper,2,48);
  for(let j=0;j<32;j++){
    const a=tau*j/32;
    m.beam([2.023*Math.cos(a),5.82,2.023*Math.sin(a)],[.89*Math.cos(a),6.557,.89*Math.sin(a)],.026,steel);
  }
  m.box(0,6.53,0,.05,1.29,.05,steel);
  m.box(.366,7.33,0,.722,.448,.035,0x223975);
  for(const s of signs)for(const t of signs){
    m.box(s*4.62,.24,t*4.58,2.63,.16,2.68,0x528366);
    for(let i=-1;i<=1;i++)m.tree(s*4.61+i*.79,.41,t*4.37,.59);
  }
}

export function phraSingh(m:DistrictModel){
  paving(m,15.19,16.07);
  const x=1.44,z=-.73;
  // Gilded bell and stacked rings behind the prayer hall.
  const u=-3.36,v=-3.38;
  for(let i=0;i<4;i++)m.box(u,.22+i*.265,v,4.69-i*.386,.289,4.69-i*.386,ivory,5);
  m.lathe(u,v,[[1.26,1.66],[1.83,1.44],[2.21,1.59],[2.38,1.62],[2.51,1.36],[3.66,1.09],
    [4.21,.697],[4.49,.497],[4.72,.397],[4.86,.556],[5.04,.536],[7.68,.025]],gold,10,32);
  for(let j=0;j<17;j++){
    const y=5.06+j*.122,r=.564-j*.025;
    m.lathe(u,v,[[y,r],[y+.056,r-.021]],brass,0,24);
  }
  for(const s of signs)for(const t of signs)steeple(m,u+s*1.74,v+t*1.74,.76,.346,1.97);
  m.box(x,.22,z,5.89,.46,9.16,limestone,5);
  m.box(x,.68,z,4.47,2.33,8.13,0xbc3431,5);
  steps(m,x,4.79,2.01,.72,7,.16);
  for(const s of signs){
    bays(m,x+s*2.24,z,.89,7.78,1.76,7,s,true,brass);
    for(let i=-4;i<=4;i++)column(m,x+s*2.58,z+i*1.032,.68,2.21,.117,ivory);
    for(let i=-2;i<=2;i++)column(m,x+i*1.027,z+s*4.43,.68,2.33,.115,brass);
  }
  for(let j=0;j<3;j++){
    const y=2.78+.68*j,w=6.22-j*1.04,d=10.48-j*.73;
    m.roof(x,y,z,w,d,1.32,j%2?cinnabar:0x87332a,.21,14);
    for(const s of signs){
      const a=x+s*w*.5;
      m.beam([a,y+.12,z-d/2],[a,y+.12,z+d/2],.079,brass,10);
      for(const t of signs){
        const b=z+t*d/2;
        m.beam([a,y+.38,b],[a+s*.21,y+.91,b+t*.29],.084,brass,10,.022);
      }
    }
  }
  pediment(m,x,3.93,3.08,4.62,2.23,.184,cinnabar);
  for(let j=-8;j<=8;j++)m.box(x+.246*j,3.12,3.95,.049,2.04-.233*Math.abs(j),.061,brass,10);
  medallion(m,3.82,3.99,.483,false,x);
  for(const s of signs){
    m.box(x+s*1.17,.23,5.58,.38,.46,2.71,limestone,5);
    m.beam([x+s*1.17,.74,4.24],[x+s*1.17,.78,6.74],.089,gold,10);
    m.beam([x+s*1.17,.77,6.74],[x+s*1.17,1.21,6.61],.113,brass,10,.033);
  }
}

function timberHall(m:DistrictModel,x:number,y:number,z:number,w:number,d:number,h:number,tile:number){
  m.hall(x,y,z,w,d,h,tile,wood);
  m.crest(x,y+h*1.63,z,(w+h*.94)*.48,h*.43,tile);
  for(const s of signs){
    const n=Math.max(3,Math.floor(w/h*2));
    for(let i=0;i<n;i++){
      const u=x+((i+.5)/n-.5)*w,b=z+s*(d*.5+.023);
      m.box(u,y+h*.197,b,w/n*.73,h*.62,.032,amber,17);
      for(const t of signs)m.box(u+t*w/n*.148,y+h*.192,b+s*.03,.023,h*.638,.033,wood);
      for(const v of [.4,.64])m.box(u,y+h*v,b+s*.037,w/n*.77,.024,.021,wood);
    }
    for(let i=-2;i<=2;i++){
      const u=x+i*w*.237,b=z+s*(d*.5+h*.21);
      m.lathe(u,b,[[y,.113],[y+.18,.122],[y+.2,.077],[y+h*.9,.077]],cinnabar,5);
      m.box(u,y+h*.81,b,.379,.071,.21,brass,10);
      if(i%2)m.lamp(u,y+h*.706,b+s*.132,.12);
    }
  }
}

export const muCourts=[
  // Courtyards step up the slope. Heights are relative to the central terrain sample.
  [-6.77,1.41,6.37,2.86,1.56],[-.69,.84,5.36,2.29,1.36],[5.77,.39,4.56,1.88,1.19],
];
export function muResidence(m:DistrictModel){
  for(const [z,y,w,d,h] of muCourts){
    m.box(0,-2.51,z,13.27,y+2.51,6.34,stone,8);
    m.box(0,y,z,w+1.77,.249,d+1.44,ivory,5);
    timberHall(m,0,y+.249,z,w,d,h,slate);
    steps(m,0,z+d*.5+1.53,2.11,y+.26,7,.139);
    for(const s of signs){
      const x=s*5.44;
      m.box(x,y,z,1.51,.97,5.83,wood,3);
      m.roof(x,y+.977,z,2.29,6.29,.76,slate,.86);
      for(let j=-3;j<=3;j++)m.box(s*4.56,y,z+.824*j,.104,.995,.104,cinnabar);
      m.blossom(s*(w*.5+.429),y,z+2.44,.693);
      m.lamp(s*1.381,y+.52,z+d*.5+1.23,.108);
      m.box(s*1.381,y,z+d*.5+1.23,.145,.489,.145,wood);
    }
  }
  for(const s of signs){
    m.box(s*4.17,-2.26,9.51,4.91,2.73,1.27,stone,8);
    m.tree(s*5.23,.471,9.5,.664);
  }
  steps(m,0,10.18,3.38,.42,7,.206);
}

export function chihkan(m:DistrictModel){
  paving(m,15.1,13.11);
  for(const s of signs){
    const x=2.51*s,z=-.76+s*.87;
    m.box(x,.22,z,4.42,1.02,4.49,brick,5);
    bays(m,x,z+2.263,.27,4.14,.812,5);
    for(const t of signs)bays(m,x+2.22*t,z,.27,4.22,.81,5,t,true);
    m.box(x,1.23,z,4.59,.132,4.61,ivory);
    for(let j=0;j<14;j++)m.box(x+(j-6.5)*.31,1.36,z+2.196,.076,.274,.073,stone);
    m.box(x,1.625,z+2.196,4.14,.064,.077,limestone);
    timberHall(m,x,1.36,z,3.07,2.72,1.11,0xb54624);
    timberHall(m,x,2.76,z,2.54,2.29,.957,0xc35831);
    steps(m,x+s*2.68,z+2.59,.88,1.37,10,.234);
  }
  // Stone tablets on low tortoise plinths.
  for(let j=-4;j<=4;j++){
    const x=j*.906;
    m.orb(x,.41,4.68,.298,.147,slate,5,10);
    m.orb(x,.372,4.97,.113,.103,stone);
    m.box(x,.469,4.68,.354,.673,.184,stone,5);
    m.orb(x,1.142,4.68,.172,.149,stone,5);
    for(const t of signs)m.box(x+t*.066,.582,4.78,.021,.413,.017,wood);
  }
  for(const s of signs)m.willow(s*5.49,.23,4.314,1.167);
}

export function phsarThmei(m:DistrictModel){
  paving(m,16.16,16.08);
  const saffron=0xe9ae49;
  m.lathe(0,0,[[.22,2.69],[1.41,2.69],[1.56,2.41],[2.11,2.41],[2.17,2.22]],saffron,5,48);
  dome(m,0,0,2.16,2.23,1.54,0xf1c867,24);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    m.box(2.42*Math.cos(a),1.56,2.42*Math.sin(a),.133,.483,.133,ink,3);
  }
  for(const s of signs)for(const cross of [true,false]){
    const at=(x:number,y:number,z:number):V=>cross?[s*z,y,x]:[x,y,s*z];
    const block=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=0)=>
      m.box(...at(x,y,z),cross?d:w,h,cross?w:d,c,k);
    block(0,.22,4.22,2.68,1.34,4.73,saffron,5);
    block(0,.27,6.617,1.77,1.06,.094,ink,3);
    for(let j=0;j<3;j++)block(0,1.56+j*.18,4.418,3.13-j*.669,.187,4.97-j*.156,j%2?ivory:saffron,5);
    for(const t of signs){
      block(t*1.352,.54,4.442,.07,.731,4.28,ink,3);
      for(let i=0;i<13;i++){
        block(t*1.433,.221,2.456+i*.34,.167,1.41,.116,saffron,5);
        if(i%3===0)m.lamp(...at(t*1.56,1.29,2.456+i*.34),.057);
      }
      block(t*1.077,.219,6.77,.292,1.38,.49,ivory);
      for(let j=0;j<4;j++){
        const x=t*(4.39+j*.995);
        block(x,.22,3.15,.981,.78,1.1,wood,3);
        block(x,.997,3.15,.987,.17,1.31,j%2?copper:brick);
      }
    }
  }
}
