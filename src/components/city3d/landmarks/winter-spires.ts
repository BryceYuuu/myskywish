import {DistrictModel,signs,tau,slate,wood,ivory,type V} from './district-kit';
import {brass,stone,steps,trace} from './places';
import {bays,hip,column,medallion} from './civic-squares';

const steelTone=0x989fa6,pearl=0xf0e6d9,ice=0x9fc6d2,copper=0x487872,clay=0xab4834,brick=0x944129,ink=0x253447;
function square(m:DistrictModel,w:number,d:number,top=.22){
  m.box(0,-1.86,0,w,1.86+top,d,stone,8);
  for(const s of signs){
    m.box(0,top,s*(d/2-.29),w-.53,.02,.061,ivory);
    for(let i=-2;i<=2;i++){
      const x=s*(w/2-.32),z=i*d*.203;
      m.lathe(x,z,[[top,.09],[top+.21,.074],[top+1.14,.027],[top+1.19,.085]],ink);
      m.lamp(x,top+1.23,z,.078);
    }
  }
}

function needle(m:DistrictModel,x:number,y:number,z:number,r:number,h:number,c:number,ribs=false){
  m.lathe(x,z,[[y,r],[y+h*.06,r*1.11],[y+h*.16,r*.77],[y+h*.86,r*.09],[y+h,0]],c,2,8);
  if(ribs)for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    m.beam([x+r*.89*Math.cos(a),y+h*.1,z+r*.89*Math.sin(a)],[x,y+h,z],r*.041,ivory,0,.008);
  }
  m.orb(x,y+h,z,.038+r*.03,.09,brass,10);
}

function belfry(m:DistrictModel,x:number,z:number,r:number,y:number,h:number,c:number,roof:number){
  m.box(x,.21,z,r*2,y-.21,r*2,c,5);
  if(r<.4){
    m.box(x,y*.72,z,2.02*r,y*.22,2.02*r,ink,3);
    m.box(x,y-.07,z,2.35*r,.115,2.35*r,ivory);
    needle(m,x,y,z,1.12*r,h,roof);
    return;
  }
  for(const s of signs){
    bays(m,x,z+s*r,y*.68,r*1.57,y*.24,2,s,false,ivory);
    bays(m,x+s*r,z,y*.68,r*1.57,y*.24,2,s,true,ivory);
    for(const t of signs){
      m.box(x+s*r,.23,z+t*r,r*.19,y,r*.19,c);
      needle(m,x+s*r,y,z+t*r,r*.18,h*.38,roof);
    }
  }
  for(const v of [.35,.61,.94,1])m.box(x,v*y,z,2.29*r,.098,2.29*r,ivory);
  needle(m,x,y+.09,z,1.12*r,h,roof,true);
}

function gable(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  const row=(u:number):V[]=>[[x-w/2,y,u],[x,y+h,u],[x+w/2,y,u]];
  m.surface([row(z-d),row(z)],c,2);
  for(const u of [z-d,z]){
    const [a,b,e]=row(u);
    m.surface([[a,e],[b,b]],c,5,false);
    trace(m,[a,b,e],.04,ivory,0,false);
  }
}

function stalls(m:DistrictModel,x:number,z:number,n:number){
  for(let i=0;i<n;i++){
    const u=x+i*1.43;
    m.box(u,.22,z,1.21,.73,.92,wood);
    m.box(u,.47,z+.463,1,.41,.046,ink,3);
    m.box(u,.45,z+.49,1.31,.075,.203,ivory);
    gable(m,u,.92,z+.59,1.43,.49,1.18,i%2?copper:brick);
    for(const t of signs)m.lamp(u+t*.53,.93,z+.58,.048);
  }
}

export function rathaus(m:DistrictModel){
  square(m,15.38,15.09);
  // Twin courtyards flank the axis of the five-tower front.
  for(const x of [-5.8,0,5.8]){
    m.box(x,.22,-2.82,1.99,3.33,7.39,ivory,26);
    hip(m,x,-2.82,2.12,7.61,3.54,.82,slate);
  }
  for(const z of [-5.67,1.36]){
    m.box(0,.22,z,13.48,3.46,2.07,ivory,5);
    hip(m,0,z,13.62,2.24,3.66,1.02,slate);
    bays(m,0,z+1.04,.31,13.24,1.17,17);
    bays(m,0,z+1.04,1.8,13.24,1.51,26);
    for(let i=-13;i<=13;i++){
      m.box(.507*i,1.53,z+1.1,.09,2.21,.157,pearl);
      needle(m,.507*i,3.74,z+1.1,.083,.37,ivory);
    }
    for(const h of [1.46,3.49])m.box(0,h,z,13.73,.124,2.46,pearl);
  }
  for(const s of signs){
    for(const x of [2.59,6.17])belfry(m,s*x,2.17,.49,4.76,1.73,ivory,slate);
    stalls(m,s<0?-5.86:3,4.48,3);
    for(let j=0;j<6;j++)m.tree(s*6.56,.24,3.25+j*.67,.43+.19*Math.cos(j));
  }
  belfry(m,0,2.16,.912,6.71,3.18,pearl,slate);
  bays(m,0,3.08,.56,1.72,2.28,2);
  medallion(m,3.41,3.128,.48,true);
  steps(m,0,3.97,2.58,.53,6,.16);
}

export function oldTown(m:DistrictModel){
  square(m,19.32,14.82);
  // Twin pinnacled church towers behind the merchants' houses.
  m.box(7.47,.21,.71,3.26,3.86,5.21,ivory,26);
  hip(m,7.47,.71,3.51,5.42,4.07,1.78,slate);
  for(const s of signs){
    const z=.71+s*1.55;
    belfry(m,6.16,z,.754,5.32,2.78,ivory,ink);
    for(const t of signs)for(const u of signs)needle(m,6.16+t*.35,6.23,z+u*.35,.119,.92,ink);
  }
  for(let i=0;i<8;i++){
    const x=-7.78+i*2.1,y=2.38+.315*(i%3);
    m.box(x,.22,-5.41,2.063,y,2.97,[ivory,0xc98969,0xe6b962,0xe0ccaa][i%4],26);
    gable(m,x,y+.22,-3.89,2.11,.86,3.14,clay);
    bays(m,x,-3.91,.27,1.97,.86,3);
    m.box(x+.47,y+.72,-5,.31,.81,.42,stone);
  }
  m.box(-6.69,.22,3.19,3.96,2.54,2.67,0xd1a26d,26);
  hip(m,-6.69,3.19,4.1,2.81,2.75,1.4,clay);
  belfry(m,-4.78,3.27,.91,4.44,1.98,stone,ink);
  // Astronomical dial, zodiac, lower calendar and the four gilded figures.
  for(const [y,r] of [[1.99,.629],[.88,.425]]){
    const ring=(k:number,x:number)=>Array.from({length:41},(_,j):V=>[x,y+r*k*Math.cos(tau*j/40),3.27+r*k*Math.sin(tau*j/40)]);
    m.surface([ring(1,-3.844),ring(0,-3.844)],0x15496b);
    for(const k of [.97,.65,.32])trace(m,ring(k,-3.821),.021,brass,10,false);
    for(let j=0;j<24;j++){
      const a=tau*j/24;
      m.orb(-3.792,y+.814*r*Math.cos(a),3.27+.814*r*Math.sin(a),.022,.026,ivory);
    }
    m.beam([-3.773,y,3.27],[-3.773,y+.62*r,3.27+.59*r],.032,brass);
  }
  for(const s of signs)for(const y of [1,2])m.orb(-3.78,y,3.27+s*.76,.08,.21,brass,10);
  stalls(m,-1.8,5.35,3);
}

export function orszaghaz(m:DistrictModel){
  square(m,28.73,11.94);
  const red=0x9c342d;
  m.box(0,.21,0,26.04,2.83,3.02,pearl,5);
  hip(m,0,0,26.27,3.11,3.03,.97,red);
  for(const s of signs){
    for(const t of signs){
      bays(m,s*7.5,t*1.51,.51,10.73,1.83,19,t);
      for(let j=0;j<=19;j++){
        const x=s*(2.15+j*.563);
        m.box(x,.25,t*1.58,.116,2.86,.17,ivory);
        needle(m,x,3.04,t*1.58,.094,.66,pearl);
      }
      m.box(s*7.4,2.58,t*1.57,10.72,.12,.33,ivory);
    }
    for(const x of [6.68,11.86]){
      m.box(s*x,.23,0,2.61,3.37,5.7,pearl,26);
      hip(m,s*x,0,2.85,5.81,3.58,1.57,red);
      for(const t of signs)for(const u of signs)belfry(m,s*x+.99*u,t*2.49,.283,3.77,1.67,ivory,slate);
    }
    for(const x of [2.25,3.16])belfry(m,s*x,1.89,.334,4.41,2.1,pearl,red);
    m.box(s*7.76,.235,4.76,11.54,.128,.22,ivory);
    for(let j=0;j<=13;j++)m.lamp(s*(2.21+j*.84),.59,4.76,.061);
  }
  m.box(0,.23,-.61,4.45,3.78,8.32,pearl,5);
  bays(m,0,3.56,.43,4.19,3.23,7);
  m.lathe(0,0,[[3.82,2.34],[5.79,2.29]],pearl,5,16);
  for(let i=0;i<16;i++){
    const a=tau*i/16,x=Math.cos(a),z=Math.sin(a);
    column(m,x*2.29,z*2.29,4.01,1.91,.117);
    needle(m,x*2.29,5.91,z*2.29,.155,.82,pearl);
    trace(m,Array.from({length:13},(_,j):V=>[x*2.24*Math.cos(j*tau/48),5.76+2.84*Math.sin(j*tau/48),z*2.24*Math.cos(j*tau/48)]),.038,ivory,0,false);
  }
  m.lathe(0,0,Array.from({length:13},(_,j)=>[5.74+2.84*Math.sin(j*tau/48),2.22*Math.cos(j*tau/48)]),red,2,40);
  needle(m,0,8.52,0,.32,1.17,copper);
  steps(m,0,4.92,3.46,.61,8,.18);
}

export function marienplatz(m:DistrictModel){
  square(m,15.18,11.39);
  m.box(0,.21,-1.88,13.68,3.18,5.91,stone,26);
  hip(m,0,-2.1,13.87,5.66,3.39,.99,clay);
  for(const y of [.38,1.65])bays(m,0,1.08,y,13.56,1.08,18);
  for(let j=-9;j<=9;j++){
    const x=j*.754;
    m.box(x,.22,1.18,.128,3.31,.263,ivory);
    needle(m,x,3.53,1.18,.142,.58,stone);
    if(j%3===0){
      gable(m,x,3.31,1.38,1.51,1.35,1.88,stone);
      bays(m,x,1.39,3.4,.87,.45,2);
    }
  }
  for(const y of [1.49,2.84,3.21])m.box(0,y,1.21,13.94,.097,.37,pearl);
  // Open copper gallery and two bands of figures below the clock.
  const x=-1.12;
  belfry(m,x,.94,.96,5.15,2.84,stone,copper);
  for(const h of [2.38,3.35]){
    m.lathe(x,1.96,[[h,.71],[h+.12,.71],[h+.15,.57],[h+.93,.57]],copper,0,14);
    for(let j=0;j<9;j++){
      const a=j*Math.PI/8,u=x+.63*Math.cos(a),z=1.96+.63*Math.sin(a);
      m.beam([u,h+.16,z],[u,h+.53,z],.081,j%2?brick:brass,0,.049);
      m.orb(u,h+.59,z,.052,.061,ivory);
    }
  }
  m.orb(x,4.28,1.98,.61,.29,copper,2,16);
  medallion(m,4.94,1.99,.476,true,x);
  m.lathe(3.49,3.77,[[.22,.54],[.48,.54],[.62,.29],[.83,.19],[2.42,.105],[2.55,.211]],stone,5,12);
  m.orb(3.49,2.79,3.77,.135,.29,brass,10);
  stalls(m,-6.24,3.64,3);
  stalls(m,4.48,2.61,2);
}

export const canalHouses=[3.57,4.19,3.39,3.84,4.41,3.45,3.73,4.11,3.69,4.19,3.31,3.78];
export function nyhavn(m:DistrictModel){
  m.box(0,-.81,0,20.18,1.08,5.86,stone,8);
  const paints=[0xcc5637,0xf7bd51,0x91a799,0xb73229,0xf2debc,0xe19239,0x557983,0x963a32];
  for(const [i,h] of canalHouses.entries()){
    const x=(i-5.5)*1.64,c=paints[i%paints.length];
    m.box(x,.27,-.93,1.62,h-.27,3.32,c);
    m.box(x,h-.07,-.94,1.64,.118,3.59,pearl);
    gable(m,x,h,.86,1.65,.63+i%3*.09,3.56,i%3===0?slate:clay);
    m.box(x+.42,h+.38,-.93,.24,.53,.294,ivory);
    for(let k=0;k<4;k++)for(let j=-1;j<=1;j++){
      const u=x+j*.473,y=.39+k*(h-.31)*.25;
      m.box(u,y,.747,.352,.597,.05,pearl);
      m.box(u,y+.039,.778,.281,.511,.025,ink,k===0?3:16);
      m.box(u,y+.038,.796,.021,.51,.018,pearl);
      m.box(u,y+.29,.796,.287,.022,.018,pearl);
    }
    for(let k=-3;k<=3;k++)m.beam([x+k*.21,1.16,.78],[x+k*.21,.91,1.34],.106,k%2?ivory:i%2?brick:copper);
    for(const s of signs){
      m.lamp(x+s*.63,.873,1.28,.049);
      m.box(x+s*.521,.27,1.79,.355,.338,.369,wood);
    }
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*2.41;
    m.lathe(x,2.63,[[.23,.083],[1.47,.03],[1.56,.12]],slate);
    m.lamp(x,1.63,2.63,.08);
  }
  // Moored sailing boats on the water side of the quay.
  for(const [x,w] of [[-5.38,4.34],[1.91,5.8],[7.56,3.95]]){
    const row=(i:number):V[]=>{
      const v=.52*(1-i*i);
      return [[x+i*w*.5,.29,3.87-v],[x+i*w*.5,-.11,3.87-v*.52],[x+i*w*.5,-.11,3.87+v*.52],[x+i*w*.5,.29,3.87+v]];
    };
    m.surface([-1,-.72,0,.72,1].map(row),wood);
    m.box(x,.29,3.87,1.63,.37,.72,ivory,3);
    m.beam([x,.47,3.87],[x,3.71,3.87],.036,wood);
    for(const s of signs)m.beam([x,3.62,3.87],[x+s*w*.46,.29,3.87],.013,ivory);
  }
}

export function stadshus(m:DistrictModel){
  square(m,15.53,8.21);
  for(const s of signs){
    m.box(0,.22,2.13*s,13.62,2.85,1.66,brick);
    hip(m,0,2.13*s,13.91,1.91,3.06,.92,copper);
    m.box(s*5.68,.22,0,2.04,3.01,4.37,brick,26);
    hip(m,s*5.68,0,2.21,4.59,3.21,.83,copper);
  }
  bays(m,-1.2,2.96,1.59,10.38,1.06,16,1,false,stone);
  m.box(-1.2,.23,3.065,11.24,1.21,.14,ink);
  for(let i=0;i<15;i++)column(m,-6.59+.771*i,3.32,.22,1.23,.098,stone);
  m.box(-1.17,1.44,3.22,11.45,.16,.65,brick);
  const x=5.57,z=2.46;
  m.box(x,.23,z,2.19,7.35,2.19,brick);
  for(const s of signs){
    bays(m,x,z+1.1*s,6.02,1.78,1.19,3,s,false,brick);
    bays(m,x+s*1.1,z,6.02,1.78,1.19,3,s,true,brick);
    for(const y of [1.86,4.56,5.23])m.box(x,y,z+1.1*s,.28,.447,.041,ink,3);
  }
  m.box(x,7.41,z,2.42,.18,2.42,stone);
  for(let i=0;i<8;i++)column(m,x+.84*Math.cos(tau*i/8),z+.84*Math.sin(tau*i/8),7.57,1.12,.128,copper);
  m.lathe(x,z,[[8.65,1.19],[8.87,1.04],[9.35,.48],[9.6,.41],[9.81,.062]],copper,2,8);
  m.beam([x,9.74,z],[x,10.7,z],.032,brass);
  for(let i=0;i<3;i++){
    const u=x+Math.cos(tau*i/3)*.242,v=z+Math.sin(tau*i/3)*.242;
    m.lathe(u,v,[[10.14,.116],[10.34,.187],[10.41,.168]],brass,10,8);
    for(let k=0;k<5;k++)m.box(u+.158*Math.cos(tau*k/5),10.37,v+.158*Math.sin(tau*k/5),.052,.14,.059,brass,10);
  }
}

// Irregular basalt outcrop below the stepped curtains of Castle Rock.
export const castleRock=(i:number,r:number,y:number):V=>{
    const a=tau*i/38,k=r*(1+.036*Math.sin(i*2.98)+.031*Math.cos(i*5.1));
    return [10*k*Math.cos(a),y,7.6*k*Math.sin(a)];
  };
export function edinburgh(m:DistrictModel){
  m.surface([[-4.81,1],[-.86,.96],[.62,.85],[1.25,.8],[1.26,0]].map(([y,r])=>
    Array.from({length:38},(_,i)=>castleRock(i,r,y))),0x625e58);
  for(let i=0;i<38;i++){
    const a=castleRock(i,.81,1.16),b=castleRock(i+1,.81,1.16);
    m.beam(a,b,.48,0xae967d,5);
    for(let j=0;j<3;j++)m.box(a[0]+(b[0]-a[0])*j/3,1.61,a[2]+(b[2]-a[2])*j/3,.26,.23,.22,stone);
    if(i%4===0)m.tree(...castleRock(i,.94,-.826),.69);
  }
  for(const [x,z,w,d,h] of [[-4,-1.3,3.21,5.82,2.61],[.53,-3.22,6.08,1.91,2.53],[3.83,.58,2.34,5.36,3.11],[-.96,2.65,5.38,1.93,1.77]]){
    m.box(x,1.2,z,w,h,d,0xb6946e,26);
    hip(m,x,z,w+.18,d+.17,h+1.2,.954,slate);
    for(const s of signs)m.box(x+s*w*.37,h+1.26,z,.41,1.41,.411,stone,5);
  }
  for(const [x,z,r,y] of [[5.05,3.33,1.66,3.02],[-5.01,2.91,.92,3.24],[.72,-3.49,.81,4.34]]){
    m.lathe(x,z,[[.12,r*1.13],[y-.2,r],[y,r*1.095],[y+.1,0]],stone,5,24);
    for(let j=0;j<15;j++){
      const a=tau*j/15;
      m.box(x+r*Math.cos(a),y,z+r*Math.sin(a),.24,.26,.25,stone);
    }
  }
  m.lathe(0,0,[[1.24,5.69],[1.34,5.69],[1.34,0]],stone,8,32);
  for(const s of signs)for(let j=0;j<5;j++){
    const x=s*(1.71+j*.786);
    m.box(x,1.34,4.14,.69,.13,.73,wood);
    m.beam([x,1.49,4.09],[x,1.66,4.87],.104,ink);
    m.lamp(x,1.75,4.07,.05);
  }
  for(const s of signs){
    bays(m,-4+s*1.61,-1.3,2.26,5.5,1.26,6,s,true,stone);
    for(let j=0;j<6;j++)m.box(3.83+s*1.19,1.32,-2.09+j*1.05,.13,3.05,.145,stone);
  }
  // Banner, portcullis and bridge facing the esplanade.
  m.box(0,.13,5.89,3.67,2.12,1.29,stone,5);
  bays(m,0,6.54,.18,1.95,1.71,1);
  for(const s of signs)belfry(m,s*1.49,6.13,.383,2.64,.83,stone,slate);
  m.box(0,-1.11,7.27,2.55,1.43,1.5,stone,8);
  m.beam([3.7,4.95,.31],[3.7,7.15,.31],.041,ink);
  m.box(4.41,6.4,.31,1.42,.74,.045,0x2e5884);
  for(const s of signs)m.beam([3.7,6.77+s*.34,.35],[5.09,6.77-s*.34,.35],.063,pearl);
}

export function milano(m:DistrictModel){
  square(m,9.62,17.01);
  // Separate stone aisles, paired flying buttresses and a forest of pinnacles.
  for(let i=0;i<3;i++){
    const w=5.93-i*1.869,y=3.49+.811*i;
    m.box(0,.22,-.35,w,y,13.69,pearl,5);
    hip(m,0,-.35,w+.24,13.94,y+.19,.6,steelTone);
    bays(m,0,6.51,y-.48,w,.48,9-i*2);
  }
  for(const s of signs){
    bays(m,s*2.98,-.27,.82,13.36,2.33,13,s,true,stone);
    for(let i=0;i<12;i++){
      const z=-6.88+i*1.219;
      for(let j=0;j<3;j++){
        const x=s*(3.08-j*.932),y=3.94+j*.842;
        m.box(x,.25,z,.22,y,.26,ivory,5);
        needle(m,x,y+.23,z,.182,1.136+.26*Math.cos(i*2.43),pearl);
        if(j<2)m.beam([x,y-.24,z],[x-s*.96,y+.74,z],.108,pearl);
      }
    }
    m.box(s*3.11,.22,-2.98,1.78,3.88,3.42,pearl,5);
    bays(m,s*4.012,-2.98,.91,3.33,2.77,3,s,true,stone);
    for(const t of signs)belfry(m,s*3.93,-2.98+t*1.61,.27,4.36,1.93,pearl,ivory);
    for(let j=0;j<3;j++){
      const x=s*(.771+j*.937),h=5.79-.51*j;
      m.box(x,.24,6.63,.316,h,.468,pearl,5);
      needle(m,x,h+.21,6.63,.23,1.09,ivory);
    }
  }
  bays(m,0,6.58,.29,5.4,2.08,5,1,false,stone);
  medallion(m,3.65,6.64,.672,false);
  m.lathe(0,-2.93,[[5.18,1.52],[6.24,1.48],[7.57,.59]],pearl,5,8);
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    needle(m,1.39*Math.cos(a),6.17,-2.93+1.39*Math.sin(a),.192,1.4,pearl);
  }
  needle(m,0,7.29,-2.93,.75,3.09,pearl,true);
  m.orb(0,10.48,-2.93,.111,.27,brass,10);
}

export function notreDame(m:DistrictModel){
  square(m,7.98,11.93);
  const ash=0xa19483;
  m.box(0,.22,-1.02,5.91,3.23,8.19,ash,5);
  hip(m,0,-1.03,6.11,8.33,3.41,1.48,copper);
  for(const s of signs){
    bays(m,s*2.96,-1.08,1.24,7.94,1.97,9,s,true,stone);
    const x=s*2.37;
    m.box(x,.23,2.75,1.69,6.43,1.83,ash,5);
    for(const t of signs){
      bays(m,x,2.75+t*.931,4.54,1.46,1.66,2,t,false,ivory);
      bays(m,x+t*.866,2.75,4.54,1.48,1.66,2,t,true,ivory);
      for(const v of signs){
        m.box(x+t*.83,.24,2.75+v*.91,.221,6.72,.221,ivory,5);
        needle(m,x+t*.83,6.94,2.75+v*.91,.154,.46,copper);
      }
    }
    for(const h of [1.02,2.58,4.12,6.36,6.7])m.box(x,h,2.75,1.97,.121,2.08,pearl);
    bays(m,x,3.69,2.76,1.26,1.161,1);
    for(let i=0;i<5;i++)m.box(x+.343*(i-2),6.75,3.72,.18,.315,.22,stone);
  }
  m.box(0,.24,3.15,3.57,3.69,.675,ash,5);
  gable(m,0,3.92,3.51,3.82,1.15,.85,stone);
  bays(m,0,3.49,.602,3.15,1.72,3);
  bays(m,0,3.49,2.56,3.05,1.22,3);
  for(let i=-1;i<=1;i++)m.lamp(i,2.31,3.64,.078);
  steps(m,0,5.17,4.87,.59,9,.17);
  m.box(0,4.98,3.19,.067,.62,.072,brass,10);
  m.box(0,5.32,3.19,.4,.067,.072,brass,10);
}

// Tensioned fabric. The ridgeline bows between mast and backstay, while
// the two sides pull down to the edges of the pier.
export function sailEdge(i:number,t:number,u:number):V{
  const lift=1.81+.26*Math.cos(i*.93);
  return [u*2.89,2.55+(1-u*u)*(.6+lift*(1-t)**2)+.266*u*u*Math.cos(t*tau),-9.73+i*3.74+t*3.74];
}
export function canadaPlace(m:DistrictModel){
  m.box(0,-.32,0,8.32,1.12,22.64,stone,8);
  m.box(0,.81,0,5.64,1.79,19.86,0x376283,16);
  for(const s of signs){
    for(let i=0;i<40;i++)m.box(s*2.83,.81,i*.498-9.72,.099,1.75,.076,pearl);
    for(const h of [1.57,2.47])m.box(s*2.96,h,0,.66,.118,20.13,pearl);
    for(let i=0;i<20;i++){
      const z=i*1.107-10.53;
      m.box(s*3.91,.78,z,.057,.56,.057,slate);
      if(!(i%2))m.lamp(s*3.91,1.38,z,.069);
    }
    m.box(s*3.91,1.29,0,.058,.045,21.67,pearl);
  }
  for(let i=0;i<5;i++){
    m.surface(Array.from({length:16},(_,j)=>Array.from({length:25},(_,k)=>sailEdge(i,j/15,k/12-1))),pearl,5,false);
    const peak=sailEdge(i,0,0);
    m.beam([0,2.36,peak[2]],peak,.062,ice);
    for(let j=-6;j<=6;j++){
      const u=j/6;
      trace(m,Array.from({length:11},(_,k)=>sailEdge(i,k/10,u)),.019,ice,0,false);
    }
    trace(m,Array.from({length:29},(_,k)=>sailEdge(i,0,k/14-1)),.049,ivory,0,false);
    for(const s of signs)m.beam(peak,sailEdge(i,0,s),.022,steelTone);
  }
}
