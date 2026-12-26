import {DistrictModel,signs,tau,ivory,slate,wood,type V} from './district-kit';
import {brass,steel,stone,steps,trace} from './places';
import {bays,column,hip,medallion} from './civic-squares';
import {arch} from './harbour-lights';

const marble=0xf0e6d7,copper=0x46786c,clay=0xb74a31,ink=0x202e40,amber=0xffba54;
export function paving(m:DistrictModel,w:number,d:number,trees=true){
  m.box(0,-1.64,0,w,1.86,d,stone,8);
  for(const s of signs){
    for(const t of signs)m.box(s*(w/4+.62),.22,t*(d/2-.33),w/2-1.78,.021,.087,ivory);
    for(let i=-2;i<=2;i++){
      const x=s*(w*.5-.389),z=i*d*.206;
      m.lathe(x,z,[[.22,.11],[.34,.09],[.42,.042],[1.26,.027],[1.31,.103]],ink,0,6);
      m.lamp(x,1.38,z,.094);
      if(trees&&i<2)m.tree(x,.23,z+d*.108,.56+.16*Math.cos(i*4+s));
    }
  }
}

export function dome(m:DistrictModel,x:number,z:number,y:number,r:number,h:number,c:number,ribs=12){
  m.lathe(x,z,Array.from({length:13},(_,j)=>[y+h*Math.sin(j*tau/48),r*Math.cos(j*tau/48)]),c,2,32);
  for(let i=0;i<ribs;i++){
    const a=tau*i/ribs;
    trace(m,Array.from({length:11},(_,j):V=>{
      const b=tau*j/40,d=r*Math.cos(b);
      return [x+d*Math.cos(a),y+h*Math.sin(b),z+d*Math.sin(a)];
    }),r*.016,brass,0,false);
  }
  m.lathe(x,z,[[y+h-.06,.09],[y+h+.13,.066],[y+h+.32,.004]],brass,10);
}

export function pediment(m:DistrictModel,x:number,z:number,y:number,w:number,h:number,d:number,c:number){
  const row=(v:number):V[]=>[[x-w/2,y,v],[x,y+h,v],[x+w/2,y,v]];
  m.surface([row(z-d),row(z)],c,5);
  for(const v of [z,z-d]){
    const [a,b,e]=row(v);
    m.surface([[a,e],[b,b]],c,5,false);
    trace(m,[a,b,e,a],.053,marble,0,false);
  }
}

export function bolshoi(m:DistrictModel){
  paving(m,11,14);
  const cream=0xeac790;
  m.box(0,.22,-1.07,7.79,2.81,8.83,cream,5);
  hip(m,0,-1.07,8.07,9.14,3.02,.69,copper);
  m.box(0,3.25,-2.87,4.43,.77,4.42,cream,26);
  hip(m,0,-2.87,4.52,4.58,4.02,.47,copper);
  for(const s of signs){
    for(const y of [.39,1.73])bays(m,s*3.906,-1.06,y,8.71,1.09,11,s,true);
    for(let i=0;i<=11;i++)column(m,s*3.98,-5.41+i*.789,.24,2.71,.077);
    m.box(s*3.36,.22,3.14,1.32,2.79,1.04,cream,5);
    bays(m,s*3.36,3.672,.63,1.18,1.98,2);
  }
  m.box(0,.22,4.11,5.68,.27,1.94,marble);
  steps(m,0,6.37,5.66,.49,8,.166);
  bays(m,0,3.37,.49,5.27,2.17,7);
  for(let i=0;i<8;i++)column(m,(i-3.5)*.734,4.73,.48,2.62,.128);
  m.box(0,3.07,4.16,5.99,.379,2.01,ivory);
  pediment(m,0,5.23,3.44,6.21,.96,2.12,ivory);
  medallion(m,3.82,5.26,.231,false);
  // Bronze quadriga in silhouette on the pediment.
  m.box(0,4.34,4.57,1.45,.11,.71,slate);
  for(const x of [-.51,-.17,.17,.51]){
    m.orb(x,4.69,4.58,.116,.163,copper);
    m.beam([x,4.64,4.68],[x,4.99,4.83],.069,copper);
    m.orb(x,4.98,4.88,.092,.084,copper);
    for(const s of signs)m.beam([x+.065*s,4.63,4.61],[x+.1*s,4.45,4.64+.16*s],.024,copper);
  }
}

export const cupolas=[
  [0,0,6.44,.75,0x3987a0],[1.51,1.23,4.17,.644,copper],[-1.51,1.23,4.17,.644,0x5591c2],
  [1.51,-1.23,4.17,.644,0x4979a5],[-1.51,-1.23,4.17,.644,0x3f8a5d],[0,3.27,4.79,.645,brass],
];
function onion(m:DistrictModel,x:number,z:number,y:number,r:number,tone:number){
  const ring=(i:number,j:number):V=>{
    const t=j/12,a=tau*i/48+t*1.21,d=r*(.61*(1-t)+.659*Math.sin(Math.PI*t)**1.27)*(1+.055*Math.cos(tau*i/4));
    return [x+Math.cos(a)*d,y+1.84*r*t,z+Math.sin(a)*d];
  };
  for(let i=0;i<48;i++){
    m.surface(Array.from({length:13},(_,j)=>[ring(i,j),ring(i+1,j)]),i%8<4?tone:i%4?brass:marble,2,false);
  }
  const tip=y+1.84*r;
  m.beam([x,tip-.02,z],[x,tip+.375,z],.024,brass,10);
  m.box(x,tip+.216,z,.252,.031,.043,brass,10);
}

export function saviour(m:DistrictModel){
  paving(m,8.17,10.12,false);
  bays(m,0,-3.05,.62,4.61,1.85,6,-1);
  m.box(0,.22,-.33,4.85,2.72,5.42,clay,5);
  for(const s of signs){
    bays(m,s*2.44,-.27,.64,5.25,1.86,7,s,true);
    for(let j=0;j<7;j++)pediment(m,s*(j-3)*.696,s*2.35,2.94,.72,.58,.44,ivory);
  }
  for(const [x,z,y,r,tone] of cupolas){
    if(y>6){
      m.lathe(0,0,[[2.84,1.89],[3.78,1.56],[5.97,.61],[y,.52]],clay,5,8);
      for(let j=0;j<8;j++){
        const a=tau*(j+.5)/8;
        m.beam([1.62*Math.cos(a),3.74,1.62*Math.sin(a)],[.54*Math.cos(a),6.15,.54*Math.sin(a)],.054,ivory);
      }
    }else{
      m.lathe(x,z,[[.23,r*1.56],[y-1.17,r*1.56],[y-.84,r],[y,r]],clay,5,16);
      for(let j=0;j<12;j++)column(m,x+r*Math.cos(j*tau/12),z+r*Math.sin(j*tau/12),y-.83,.77,.048);
    }
    for(const h of [y-.92,y-.157,y])m.lathe(x,z,[[h-.049,r*1.09],[h+.049,r*1.09]],ivory,5,16);
    onion(m,x,z,y,r,tone);
  }
  // Recessed, round-headed lancets following the bell tower drum.
  for(const y of [.43,1.13,3.34,3.58])m.lathe(0,3.27,[[y,1.056],[y+.073,1.056]],ivory,5,16);
  for(let j=0;j<10;j++){
    const a=tau*j/10;
    const at=(u:number,y:number):V=>[1.016*Math.sin(a)+u*Math.cos(a),y,3.27+1.016*Math.cos(a)-u*Math.sin(a)];
    const crown=Array.from({length:9},(_,i)=>at(-.167*Math.cos(tau*i/16),2.97+.217*Math.sin(tau*i/16)));
    m.surface([crown.map((_,i)=>at(-.167*Math.cos(tau*i/16),1.39)),crown],amber,17,false);
    trace(m,[at(-.167,1.39),...crown,at(.167,1.39)],.038,ivory,0,false);
    m.beam(at(0,1.39),at(0,3.12),.023,wood);
  }
  bays(m,0,4.3,.33,1.61,.73,1);
  for(let i=0;i<8;i++)m.tree(-3.43,.23,-4+i*1.12,.53+.14*Math.sin(i));
}

export function hagiaSophia(m:DistrictModel){
  paving(m,13.29,14.67);
  const rose=0xd38a71;
  m.box(0,.22,0,6.86,2.51,8.37,rose,5);
  m.box(0,2.51,0,4.68,1.28,4.43,rose,5);
  for(const s of signs){
    bays(m,s*3.44,0,1.13,8.09,1.16,11,s,true);
    bays(m,0,s*4.19,.47,6.47,1.71,9,s);
    dome(m,0,2.35*s,2.72,1.85,1.41,slate);
    for(const t of signs){
      const x=s*4.73,z=t*5.19;
      m.box(x,.22,z,.99,1.63,.99,ivory,5);
      m.lathe(x,z,[[1.8,.494],[2.43,.321],[5.17,.224],[5.48,.425],[5.67,.428],[5.72,.205],[6.32,.199]],s<0?ivory:stone,5,16);
      m.lathe(x,z,[[6.29,.24],[7.68,.012]],slate,2,14);
      m.orb(x,7.73,z,.061,.104,brass,10);
      dome(m,s*2.41,t*3.04,2.72,.87,.72,slate,8);
      m.box(s*2.61,.22,t*1.67,1.01,3.62,1.11,rose,5);
      hip(m,s*2.61,t*1.67,1.25,1.42,3.84,.55,slate);
    }
  }
  m.lathe(0,0,[[3.63,2.19],[4.48,2.09]],ivory,5,40);
  for(let i=0;i<40;i++){
    const a=i*tau/40;
    m.box(2.126*Math.cos(a),3.87,2.126*Math.sin(a),.16,.453,.16,ink,3);
  }
  dome(m,0,0,4.46,2.14,1.53,slate,32);
}

export function monas(m:DistrictModel){
  paving(m,17.83,17.83);
  for(const s of signs)for(const t of signs){
    m.box(s*5.98,.23,t*5.98,4.09,.17,4.09,copper);
    for(let j=0;j<7;j++)m.tree(s*(4.19+j*.59),.36,t*5.88,.51);
    m.beam([s*2.41,.25,t*2.41],[s*8.13,.25,t*8.13],.073,ivory);
  }
  m.box(0,.22,0,5.06,.758,5.06,ivory,26);
  steps(m,0,4.4,3.29,.98,12,.161);
  const section=(h:number,r:number):V[]=>[[-r,h,-r],[r,h,-r],[r,h,r],[-r,h,r]];
  for(const [h,r] of [[1,3.97],[11.13,1.08]]){
    m.surface([section(h,r*.38),section(h+.52,r),section(h+.68,r),section(h+.69,.01)],marble,5);
    m.box(0,h+.47,0,r*2.01,.047,r*2.01,amber,17);
  }
  for(const s of signs){
    for(const y of [1.74,1.94]){
      m.box(0,y,s*3.91,7.86,.036,.042,steel);
      m.box(s*3.91,y,0,.042,.036,7.86,steel);
    }
    for(let j=-10;j<=10;j++){
      const u=.39*j;
      m.box(u,1.69,s*3.91,.04,.27,.04,ink);
      m.box(s*3.91,1.69,u,.04,.27,.04,ink);
      if(j%4===0){
        m.lamp(u,1.99,s*3.91,.063);
        m.lamp(s*3.91,1.99,u,.063);
      }
    }
    for(let j=0;j<4;j++){
      const v=s*(4.68+j*1.06);
      m.box(v,.227,0,.096,.022,7.83,marble);
      m.box(0,.227,v,7.83,.022,.096,marble);
    }
  }
  m.surface([section(1.43,.84),section(11.42,.47)],marble,5);
  for(const s of signs)for(const t of signs)m.beam([s*.83,1.51,t*.83],[s*.477,11.31,t*.477],.052,ivory);
  m.box(0,11.8,0,1.73,.361,1.73,slate,16);
  m.box(0,12.15,0,1.97,.113,1.97,marble);
  for(let j=0;j<9;j++){
    const a=tau*j/9;
    m.surface(Array.from({length:10},(_,k)=>{
      const t=k/9,b=a+t*2.55,r=.28*Math.sin(t*3.04+.091);
      return Array.from({length:6},(_,i):V=>[r*Math.cos(b)+.14*Math.cos(i*tau/6)*(1-t),12.25+t*(1.3+.175*Math.cos(a)),r*Math.sin(b)+.14*Math.sin(i*tau/6)*(1-t)]);
    }),brass,10);
  }
}

// The arch is hollow through the entire depth; the carved band follows the
// intrados, with a continuous stone sill across the side galleries.
function portal(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  arch(m,(u,v,q)=>[x+u,y+v,z+q],w,h,d,c,18);
  const r=w*.373;
  trace(m,Array.from({length:21},(_,i):V=>[x+(r+.052)*Math.cos(Math.PI*i/20),y+h-r-.13+(r+.052)*Math.sin(Math.PI*i/20),z+.031]),.037,ivory,0,false);
}
function pavilion(m:DistrictModel,x:number,z:number,y:number,r:number,c:number){
  m.box(x,y,z,r*2,.09,r*2,ivory);
  for(const s of signs)for(const t of signs)column(m,x+s*r*.654,z+t*r*.654,y+.09,r*1.46,.063,c);
  m.box(x,y+r*1.46,z,2.22*r,.094,2.22*r,c);
  dome(m,x,z,y+r*1.46+.094,r,.92*r,c,8);
}

export function gateway(m:DistrictModel){
  paving(m,9.79,7.17,false);
  const basalt=0xb08a53;
  portal(m,0,.22,1.12,2.77,2.52,2.24,basalt);
  m.box(0,2.73,0,3.14,.36,2.55,basalt,5);
  dome(m,0,0,3.11,1.01,.62,basalt);
  for(const s of signs){
    for(let j=0;j<3;j++)portal(m,s*(1.79+j*.64),.23,.743,.641,1.73,1.49,basalt);
    for(const h of [1.93,2.24])m.box(s*2.49,h,0,2.32,.29,1.94,basalt,5);
    bays(m,s*2.46,.987,1.97,2.04,.41,8);
    for(const t of signs){
      for(const x of [1.37,3.44]){
        const y=x<2?3.2:2.56;
        m.lathe(x*s,t*.978,[[.213,.345],[.47,.353],[.62,.28],[y,.248]],basalt,5,8);
        pavilion(m,x*s,t*.978,y,.236,basalt);
      }
      for(const h of [.53,1.51,2.46])m.box(2.49*s,h,.991*t,2.23,.072,.081,ivory);
      for(let j=0;j<17;j++)m.box((j-8)*.181,3.09,t*1.18,.11,.142,.13,basalt);
    }
  }
  for(const x of [-.38,0,.38])m.lamp(x,2.46,0,.067);
}

export function humayun(m:DistrictModel){
  paving(m,14.96,16.53);
  m.box(0,.23,0,9.43,.72,9.43,clay,5);
  for(const s of signs){
    m.box(0,.226,s*6.46,.72,.057,3.17,0x438890,16);
    for(const t of signs){
      m.box(s*3.68,.226,t*6.38,5.78,.11,2.33,0x3f774f);
      for(let k=0;k<6;k++)m.tree(s*(1.48+k*.86),.33,t*6.91,.425);
    }
    bays(m,0,s*4.73,.256,9.24,.58,16,s);
    bays(m,s*4.73,0,.256,9.24,.58,16,s,true);
    for(const side of [true,false]){
      for(let j=-1;j<=1;j++){
        const x=side?j*2.07:2.42*s,z=side?2.42*s:j*2.07;
        m.box(x,.98,z,side?2.1:1.64,j?1.82:2.41,side?1.64:2.1,clay,5);
        const u=side?x:3.25*s,v=side?3.25*s:z;
        if(j)for(const y of [1.03,1.93])bays(m,u,v,y,1.88,.772,3,s,!side);
        else{
          bays(m,u,v,1.06,2.11,2.04,1,s,!side);
          for(const t of signs)m.box(u+(side?t*.862:0),1.03,v+(side?0:t*.862),.087,2.33,.08,marble);
        }
      }
    }
    for(const t of signs)pavilion(m,s*2.25,t*2.25,2.79,.471,marble);
  }
  m.box(0,.95,0,9.55,.082,9.55,marble);
  m.box(0,1.02,0,4.46,1.87,4.46,clay,5);
  m.lathe(0,0,[[2.83,1.75],[3.48,1.74],[3.74,1.56]],marble,5,32);
  dome(m,0,0,3.61,1.76,1.65,marble,20);
  // Pair the existing north/south rills with the cross-axis of the charbagh.
  for(const s of signs){
    m.box(6.1*s,.225,0,2.71,.054,.44,0x31737d,7);
    for(const t of signs){
      m.box(6.1*s,.26,t*.264,2.72,.059,.084,marble);
      m.box(5.94*s,.222,t*2.72,1.73,.092,4.01,0x436338);
      for(let i=0;i<5;i++){
        const z=t*(1.09+.8*i);
        m.box(s*6.61,.309,z,.31,.21,.75,0x264a30);
        m.tree(s*5.39,.31,z,.31+.11*Math.cos(i*1.57));
      }
      m.lamp(4.92*s,.48,4.95*t,.066);
      m.box(4.92*s,.23,4.95*t,.13,.22,.13,clay);
    }
  }
  for(const y of [3.34,3.44])m.lathe(0,0,[[y,1.746],[y+.038,1.77]],clay,5,32);
  steps(m,0,5.53,1.82,1.03,7,.117);
}

export function intramuros(m:DistrictModel){
  paving(m,12.18,10.74);
  const sand=0xc29c71;
  m.box(0,.23,-1.58,4.77,2.41,5.22,sand,5);
  hip(m,0,-1.58,4.95,5.38,2.64,1.09,copper);
  for(const s of signs){
    bays(m,s*2.39,-1.56,.521,5.07,1.83,6,s,true,ivory);
    for(let i=0;i<7;i++)column(m,s*2.42,-4.11+.86*i,.23,2.31,.081);
    m.box(s*4.44,.223,-2.58,1.59,1.42,3.88,ivory,26);
    hip(m,s*4.44,-2.58,1.85,4.18,1.64,.63,clay);
  }
  m.box(0,.23,1.19,5.11,2.88,.63,sand,5);
  for(let i=-1;i<=1;i++)portal(m,i*1.51,.44,2.09,1.51,1.66,.544,sand);
  m.box(0,2.09,1.79,5.02,1.07,.65,sand,5);
  for(const s of signs){
    for(const x of [.76,2.23])column(m,x*s,2.14,.41,2.69,.113);
    bays(m,s*1.49,2.12,2.24,1.12,.68,2);
  }
  steps(m,0,3.09,4.77,.47,7,.145);
  medallion(m,2.62,2.14,.456,false);
  pediment(m,0,2.22,3.14,5.21,1.05,.96,sand);
  m.box(0,4.14,1.96,.072,.68,.076,brass,10);
  m.box(0,4.54,1.96,.46,.072,.075,brass,10);
  dome(m,0,-1.88,3.46,1.43,1.42,copper);
  const x=-3.29;
  for(let j=0;j<4;j++){
    const y=.23+j*1.19,w=1.74-j*.122;
    m.box(x,y,.73,w,1.19,w,sand,5);
    m.box(x,y+1.13,.73,w+.12,.104,w+.12,ivory);
    for(const t of signs){
      bays(m,x,.73+t*w*.502,y+.18,w*.84,.81,1,t);
      bays(m,x+t*w*.502,.73,y+.18,w*.84,.81,1,t,true);
    }
  }
  dome(m,x,.73,5.03,.758,.884,copper);
  for(let j=0;j<11;j++)m.lamp(-4.15+j*.83,.389,4.72,.054);
}

// Tapered curtain wall. Coordinates also drive the Christmas light strips.
export function lotusWall(t:number,a:number):V{
  const r=1.84+.63*Math.sin(t*3.49)-.41*t;
  return [r*Math.cos(a)+.63*t*t,1.21+25.32*t+.52*t**5*Math.cos(a),r*.727*Math.sin(a)];
}
export function bitexco(m:DistrictModel){
  paving(m,11.69,10.31);
  m.box(0,.24,0,8.33,1.18,6.47,ink,16);
  for(const y of [1.41,1.79])m.box(0,y,0,8.67,.13,6.75,steel);
  const ring=(t:number)=>Array.from({length:40},(_,j)=>lotusWall(t,j*tau/40));
  m.surface(Array.from({length:69},(_,j)=>ring(j/68)),0x41738b,16);
  m.surface([ring(1),ring(1).map(():V=>[.63,26.53,0])],steel,5);
  for(let i=2;i<=68;i++){
    const line=ring(i/68);
    m.surface([line,line.map(([x,y,z]):V=>[x*1.014,y+.041,z*1.014])],i%8?steel:amber,i%8?0:17);
  }
  for(let j=0;j<28;j++)trace(m,Array.from({length:17},(_,i)=>lotusWall(i/16,j*tau/28)),.031,steel,0,false);
  // Cantilevered helipad and the triangular braces under it.
  for(const s of signs)m.beam([1.98,14.63,s*.48],[4.27,17.89,s*.66],.149,steel);
  m.lathe(3.46,0,[[17.79,1.32],[18.1,1.49],[18.14,0]],slate,5,40);
  for(const r of [1.06,1.46])m.lathe(3.46,0,[[18.16,r],[18.16,r-.053]],marble,17,40);
  m.box(3.46,18.19,0,1.03,.025,.11,marble);
  for(const s of signs)m.box(3.46+s*.46,18.19,0,.113,.025,1.17,marble);
}

export function masp(m:DistrictModel){
  paving(m,11.62,9.36);
  const red=0xe22521;
  // Freestanding red frames carry the exhibition box above the public plaza.
  for(const s of signs){
    m.box(0,3.1,1.66*s,8.72,.374,.382,red);
    for(const t of signs){
      m.box(t*3.91,.23,s*1.66,.463,3.22,.502,red);
      m.box(t*3.91,.23,s*1.66,.592,.23,.611,stone);
    }
    for(let j=-8;j<=8;j++){
      m.box(j*.44,1.16,1.39*s,.036,1.71,.068,slate);
      m.box(j*.44,1.17,1.428*s,.011,1.69,.012,0x99a7aa);
      if(j%2===0)m.beam([j*.44,2.38,s*1.436],[j*.44,3.22,s*1.68],.024,steel);
    }
    m.box(0,1.61,s*1.384,7.58,.056,.082,ivory);
    m.box(0,.23,3.53*s,8.43,.064,.673,0x53869b,16);
    for(let i=0;i<13;i++)m.lamp(i*.629-3.78,.312,3.11*s,.051);
  }
  // Each glazed storey runs from sill to soffit. Keep a single mullion
  // rhythm around the red frame and the shorter east and west elevations.
  for(const [base,top] of [[1.216,2.145],[2.293,2.82]]){
    const rows=(y:number):V[]=>[[-3.825,y,-1.365],[3.825,y,-1.365],[3.825,y,1.365],[-3.825,y,1.365]];
    m.surface([rows(base),rows(top)],0x376685,97);
  }
  for(const h of [1.06,2.14,2.81])m.box(0,h,0,7.78,.162,2.85,stone,5);
  for(const s of signs){
    for(let i=-3;i<=3;i++)m.box(3.842*s,1.16,i*.432,.047,1.71,.033,steel);
    for(const h of [1.23,2.12,2.31,2.79])m.box(0,h,1.377*s,7.66,.028,.038,slate);
  }
  m.box(-2.38,.23,0,1.18,1.02,1.51,slate,16);
  steps(m,1.47,2.58,1.53,1.14,14,.178);
  for(const s of signs)m.box(s*2.48,2.96,0,1.03,.236,1.31,slate);
}

export function rosada(m:DistrictModel){
  const pink=0xe98e81,pale=0xf5b59e;
  paving(m,14.38,13.1);
  for(const s of signs){
    const x=s*3.35;
    m.box(x,.22,-.51,4.68,2.53,7.39,pink,5);
    for(const y of [.29,1.53])bays(m,x,3.2,y,4.61,1.06,6,1,false,ivory);
    for(let j=0;j<7;j++){
      const u=x+(j-3)*.756;
      column(m,u,3.37,.22,1.17,.093,pale);
      column(m,u,3.43,1.56,1.04,.075,ivory);
      m.orb(u,3.16,3.314,.078,.137,pale);
    }
    for(const y of [.37,1.42,2.66])m.box(x,y,-.39,4.91,.124,7.89,pale);
    for(let j=0;j<21;j++)m.box(x+(j-10)*.226,2.81,3.31,.061,.223,.088,ivory);
    m.box(x,3.028,3.31,4.72,.053,.11,ivory);
    // The two flanking balconies have different lengths.
    m.box(x,1.32,3.56,s>0?3.76:2.18,.122,.51,marble);
    m.box(x,1.66,3.78,s>0?3.76:2.18,.038,.055,ink);
    for(let j=-6;j<=6;j++)m.box(x+j*(s>0?.309:.176),1.43,3.78,.035,.25,.035,ink);
    hip(m,x,-.83,4.63,6.71,2.78,.435,slate);
    for(const h of [.37,1.57])bays(m,s*5.71,-.51,h,7.1,1.02,9,s,true,pale);
  }
  m.box(0,.22,-2.91,2.41,2.71,3.12,pink,26);
  portal(m,0,.22,3.59,2.35,2.77,2.49,pink);
  for(const s of signs)column(m,s*1.08,3.68,.23,2.75,.149,pale);
  m.box(0,2.97,2.11,2.64,.433,3.39,pale);
  medallion(m,3.184,3.84,.213,false);
  hip(m,0,1.93,2.71,3.41,3.39,.818,slate);
  m.beam([0,4.11,1.92],[0,5.26,1.92],.024,ink);
  for(let i=0;i<3;i++)m.box(.423,4.74+i*.15,1.92,.84,.15,.045,i===1?marble:0x77b1dc);
}

export function lapa(m:DistrictModel){
  paving(m,23.87,7.51);
  // Two open tiers. The projecting horizontal courses bind the piers.
  for(let j=0;j<20;j++){
    const x=(j-9.5)*1.11;
    for(let i=0;i<2;i++)arch(m,(u,v,q)=>[x+u,.22+i*1.23+v,.46+q],1.11,1.23,.92,marble,12);
    if(j%2===0){
      m.tree(x,.22,-2.11,.79+.24*Math.cos(j));
      m.lamp(x,.59,.684,.058);
    }
  }
  for(const y of [1.41,2.66])m.box(0,y,0,22.35,.083,1.044,ivory);
  for(const s of signs){
    m.box(0,2.749,s*.271,22.42,.047,.048,slate);
    for(let j=0;j<=80;j++)m.box((j-40)*.276,2.72,s*.465,.021,.246,.019,ink);
    m.box(0,2.97,s*.465,22.29,.025,.029,ink);
    m.box(11.27*s,.226,0,.414,2.57,1.47,stone,5);
  }
  // Santa Teresa tram with a sprung roof collector and open window bays.
  const yellow=0xffb526;
  m.box(1.38,2.831,0,2.53,.417,.803,yellow);
  m.box(1.38,3.246,0,2.4,.459,.741,ink,3);
  m.box(1.38,3.69,0,2.64,.095,.93,wood);
  for(const s of signs){
    for(let j=-3;j<=3;j++)m.box(1.38+j*.397,3.23,.39*s,.063,.459,.05,yellow);
    for(const x of [.66,2.08])m.orb(x,2.86,.369*s,.12,.12,ink);
    m.lamp(1.38+s*1.28,3.07,0,.086);
    m.beam([1.38+s*.391,3.78,0],[1.38,4.183,0],.024,slate);
  }
  for(let i=-3;i<=3;i++)m.box(i*3.5,2.74,-.482,.044,1.52,.059,slate);
  m.box(0,4.235,-.21,22.12,.023,.023,ink);
}

export function flinders(m:DistrictModel){
  paving(m,20.86,10.97,false);
  const ochre=0xd5913c;
  m.box(.11,.23,1.64,17.89,2.31,2.51,ochre,5);
  for(const h of [.29,1.41]){
    bays(m,.11,2.913,h,17.53,.86,27);
    m.box(.11,h-.061,1.62,18.02,.094,2.82,clay);
  }
  hip(m,.11,1.61,18.25,2.88,2.53,.68,copper);
  for(let j=0;j<19;j++){
    const x=(j-9)*.959;
    m.box(x,.24,3.031,.147,2.44,.161,clay);
    m.box(x,2.61,3.031,.215,.093,.222,ivory);
  }
  for(const x of [-6.48,5.24]){
    const h=x<0?3.52:4.34;
    m.box(x,.22,2.61,2.91,2.82,2.16,ochre,5);
    portal(m,x,.23,4.02,2.11,2.72,.41,ochre);
    m.box(x,2.94,2.61,3.07,.18,2.97,marble);
    if(x<0){
      dome(m,x,2.61,3.09,1.531,1.68,copper);
      for(let j=0;j<9;j++)medallion(m,2.19,4.08,.091,true,x+(j-4)*.211);
      m.box(x,1.91,4.03,2.42,.088,.68,copper);
    }else{
      m.box(x,3.08,2.61,1.22,h-3.08,1.22,ochre,5);
      medallion(m,3.68,3.26,.446,true,x);
      hip(m,x,2.61,1.56,1.56,h,.722,copper);
    }
  }
  for(let i=0;i<4;i++){
    const z=-.37-i*1.26;
    for(const s of signs)m.box(0,.252,z+s*.227,18.79,.075,.065,ink);
    for(let j=-4;j<=4;j++)m.box(j*1.94,.26,z,.084,.773,.074,slate);
    const section=(x:number)=>Array.from({length:11},(_,j):V=>[x,1.03+.51*Math.sin(j*Math.PI/10),z+.59*Math.cos(j*Math.PI/10)]);
    m.surface([section(-8.27),section(8.27)],i%2?steel:0x688e92,16,false);
    for(let j=-4;j<=4;j++)trace(m,section(j*1.94),.026,steel,0,false);
  }
}
