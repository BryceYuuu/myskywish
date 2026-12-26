import {DistrictModel,ivory,slate,signs,tau,type V} from './district-kit';
import {brass,stone,steps,trace} from './places';

const terracotta=0xad5138,marble=0xf2deb4,copper=0x518777,amber=0xffbb54;
const dark=0x332638,glass=0x355167;
type Frame=(u:number,h:number,d:number)=>V;

// An open, vaulted bay. The inner soffit, spandrels and rear face share a
// single indexed strip. There is no wall through the middle of the opening.
export function arch(m:DistrictModel,at:Frame,w:number,h:number,depth:number,color:number,segments=8){
  const r=w*.373,shoulder=h-r-.13;
  const path:Array<[number,number,number]>=[[-r,0,-w*.5],[-r,shoulder,-w*.5]];
  for(let i=0;i<=segments;i++){
    const a=i*Math.PI/segments;
    path.push([-r*Math.cos(a),shoulder+r*Math.sin(a),-w*.5*Math.cos(a)]);
  }
  path.push([r,shoulder,w*.5],[r,0,w*.5]);
  m.surface(path.map(([x,y,q],i)=>{
    const v=i===0||i===path.length-1?0:i===1||i===path.length-2?shoulder:h;
    return [at(x,y,0),at(q,v,0),at(q,v,-depth),at(x,y,-depth)];
  }),color,14);
}
function street(m:DistrictModel,x:number,z:number,n:number,s:number,w:number,h:number,y=.21){
  const step=w/n;
  for(let i=0;i<n;i++){
    const cx=x+(i+.5-n/2)*step;
    arch(m,(u,v,d)=>[cx+u,y+v,z+d*s],step,h,.22,marble);
    if(i%2===0)m.lamp(cx,y+h-.27,z-s*.15,.059);
  }
  m.box(x,y+h,z,w+.19,.106,.54,ivory,5);
  m.box(x,y+h-.039,z+s*.12,w,.038,.092,amber,17);
}
function lantern(m:DistrictModel,x:number,z:number,y=.21){
  m.lathe(x,z,[[y,.12],[y+.16,.09],[y+.24,.044],[y+1.09,.027],[y+1.13,.128]],slate,0,8);
  m.lamp(x,y+1.24,z,.098);
  m.lathe(x,z,[[y+1.35,.146],[y+1.49,.022]],slate,0,6);
}

// The ribs fan from a common spring line, curving in both directions.
// The festival lights sample the same curve as the projecting lip.
export const sails=[
  [-2.43,.49,2.86,5.25,5.63,-1],[-2.43,-3.12,2.35,3.69,3.85,-1],
  [-2.43,.43,2.56,4.57,3.84,1],[-2.43,3.82,2.12,2.44,2.17,1],
  [2.17,1.82,2.35,4.91,4.61,-1],[2.17,-1.68,2.05,3.57,3.07,-1],
  [2.17,1.83,2.13,3.92,3.19,1],[2.17,4.47,1.66,2.15,1.82,1],
];
export function shellPoint([x,z,w,length,h,s]:number[],u:number,t:number):V{
  const c=Math.cos(u*1.54),a=t*Math.PI*.5;
  return [x+w*Math.sin(u*1.54)*(.22+.78*Math.sin(a)),
    1.22+h*c*(.81*Math.sin(a)+.19*t),
    z+s*length*((1-Math.cos(a))*.72+.28*t)*(.61+.39*c)];
}
export function operaHouse(m:DistrictModel){
  m.box(0,-1.19,0,11.9,1.41,19.7,0xa78874,5);
  m.box(0,.22,-.42,9.72,.81,14.6,0xb08a72,14);
  steps(m,0,9.55,8.81,1.23,14,.202);
  for(const s of signs){
    m.box(s*5.54,.22,-1,.33,.58,14.93,stone,5);
    for(let j=-4;j<=4;j++)lantern(m,s*5.75,j*2.13);
    for(let j=-11;j<=11;j++)m.box(s*5.34,.29,j*.607,.23,.73,.082,ivory);
    m.box(s*5.31,1.01,-.21,.39,.094,14.72,amber,17);
  }
  for(const s of signs){
    for(let i=-16;i<=16;i++){
      const z=i*.41;
      m.box(5.02*s,.22,z,.44,.76,.36,glass,16);
      m.box(5.26*s,.22,z+.19,.08,.82,.054,marble);
    }
    for(let i=0;i<5;i++){
      const z=8.77-i*.37;
      m.box(s*4.87,.22,z,1.22,.15+i*.132,.39,stone,5);
    }
    if(s===1)for(let i=-3;i<=3;i++)m.box(i*1.51,.22,-8.56,.23,.49,.29,ivory);
  }
  for(const sail of sails){
    const curve=(t:number):V[]=>Array.from({length:23},(_,j)=>shellPoint(sail,j/11-1,t));
    const lip=curve(1);
    m.surface(Array.from({length:15},(_,i)=>curve(i/14)),0xfff6dc,22,false);
    const inset=lip.map(([x,y,z]):V=>[x,y-.042,z-.105*sail[5]]);
    m.surface([lip,inset],ivory,0,false);
    m.surface([inset,inset.map(([x,,z]):V=>[x,.98,z-.39*sail[5]])],glass,16,false);
    for(let j=0;j<23;j+=2){
      const [x,h,z]=inset[j];
      m.beam([x,1,z-.39*sail[5]],[x,h,z],.026,brass);
      trace(m,Array.from({length:10},(_,k)=>shellPoint(sail,j/11-1,k/9)),.016,0xd1c5b4,0,false);
    }
    trace(m,lip,.046,ivory,0,false);
  }
}

export const prang=[[0,0,1],[-3.84,-3.84,.51],[3.84,-3.84,.51],[-3.84,3.84,.51],[3.84,3.84,.51]];
export function watArun(m:DistrictModel){
  m.box(0,-.52,0,12.32,.74,12.32,0xbd977c,8);
  for(const [x,z,s] of prang){
    const ring=(h:number,r:number)=>Array.from({length:32},(_,i):V=>{
      const a=tau*i/32,d=s*r*(i%4===0?1:i%2?.87:.91);
      return [x+d*Math.cos(a),.22+h*s,z+d*Math.sin(a)];
    });
    const tiers=[[0,2.99],[.65,2.84],[.85,2.5],[1.67,2.29],[1.89,1.93],[2.61,1.81],[2.82,1.48],
      [3.32,1.34],[3.63,1.42],[4.54,1.12],[5.62,.78],[6.44,.46],[6.91,.27],[7.3,.14]];
    m.surface(tiers.map(([h,r])=>ring(h,r)),ivory,14);
    for(const [j,[h,r]] of tiers.entries()){
      if(!j)continue;
      m.surface([ring(h-.11,r),ring(h-.026,r+.17),ring(h+.058,r+.14),ring(h+.085,r-.071)],j%3?marble:copper,j%3?5:15);
      m.surface([ring(h-.054,r+.18),ring(h-.014,r+.18)],amber,17);
      if(j>9)continue;
      for(let k=0;k<16;k++){
        const [a,,b]=ring(h,r+.15)[k*2];
        m.lathe(a,b,[[.22+h*s,.108*s],[.22+(h+.168)*s,.077*s],[.22+(h+.31)*s,.01]],k%2?copper:brass,0,5);
      }
    }
    m.lathe(x,z,[[.22+7.24*s,.17*s],[.22+7.69*s,.087*s],[.22+8.19*s,.015]],brass,21,10);
  }
  for(const s of signs){
    for(let j=0;j<19;j++){
      const a=s*(4.39-j*.137),h=.33+j*.127;
      m.box(0,0,a,1.12,h,.141,stone,5);
      m.box(a,0,0,.141,h,1.12,stone,5);
    }
    for(const t of signs){
      m.beam([t*.57,.52,s*4.41],[t*.57,2.93,s*1.83],.062,brass);
      m.beam([s*4.41,.52,t*.57],[s*1.83,2.93,t*.57],.062,brass);
    }
    for(let i=-4;i<=4;i++){
      if(!i)continue;
      lantern(m,i*1.32,s*5.77);
      m.tree(s*5.7,.22,i*1.37,.53+.14*Math.cos(i));
    }
  }
}

export const arenaBays=72;
export function arenaHeight(i:number){
  const wave=Math.sin(tau*(i+.5)/arenaBays);
  return wave<-.09?3:wave<.09?2:1;
}
export function arenaPoint(a:number,y:number,offset=0):V{
  return [Math.cos(a)*(9.37+offset),y,Math.sin(a)*(7.79+offset)];
}
export function colosseum(m:DistrictModel){
  const delta=tau/arenaBays;
  const ring=(d:number,h:number)=>Array.from({length:arenaBays},(_,i)=>arenaPoint(i*delta,h,d));
  m.surface([ring(.77,-1.36),ring(.77,.25),ring(-7.71,.25)],stone,8);
  m.lathe(0,0,[[.044,3.11],[.081,0]],0x78543e,8,40);
  for(let i=0;i<36;i++){
    const a=(i+.45)*tau/36;
    if(i%3===0) m.lamp(...arenaPoint(a,.73,-4.91),.049);
    m.beam(arenaPoint(a,.6,-4.84),arenaPoint(a,2.68,-1.81),.032,stone);
  }
  // Continuous stepped seating behind the surviving perimeter.
  for(let j=0;j<13;j++){
    const d=-4.88+j*.238,h=.5+j*.174;
    m.surface([ring(d,h-.22),ring(d,h),ring(d+.238,h)],j%4?0xc29470:marble,5);
  }
  for(let i=0;i<arenaBays;i++){
    const a=(i+.5)*delta,n=arenaHeight(i);
    for(let j=0;j<n;j++){
      const y=.25+1.21*j;
      const frame:Frame=(u,h,d)=>arenaPoint(a+delta*u,y+h,d);
      arch(m,frame,1,1.12,.47,0xe7c598,6);
      const col=(h:number)=>frame(-.5,h,.035);
      m.beam(col(.03),col(1.065),.058,ivory);
      const band=(h:number,r:number)=>[frame(-.5,h,r),frame(.5,h,r)];
      m.surface([band(1.11,-.52),band(1.11,.08),band(1.21,.1),band(1.21,-.52)],marble,5,false);
      if(i%3===0)m.lamp(...frame(0,.84,-.23),.064);
    }
    if(n===3){
      const row=(d:number,h:number)=>[arenaPoint(a-.5*delta,h,d),arenaPoint(a+.5*delta,h,d)];
      m.surface([row(-.45,3.86),row(.012,3.86),row(.012,4.81),row(-.45,4.81)],marble,14,false);
      const [left,right]=row(.021,4.79);
      m.beam(left,right,.078,ivory);
      if(i%2)m.beam(arenaPoint(a,4.06,.025),arenaPoint(a,4.57,.025),.114,dark);
    }
    if(i%3===0)m.beam(arenaPoint(a,.54,-4.88),arenaPoint(a,2.66,-1.84),.077,ivory);
  }
  for(let j=-4;j<=4;j++){
    const w=4.22*Math.sqrt(1-(j/5)**2);
    m.box(0,.16,j*.535,2*w,.53,.117,0xae7854,14);
    for(let i=-2;i<=2;i++)m.box(i*w*.44,.22,j*.535,.095,.45,.52,marble);
  }
  for(const s of signs)for(let i=-6;i<=6;i++)m.tree(1.43*i,.12,s*8.74,.48+.22*Math.cos(i*2));
}

function spire(m:DistrictModel,x:number,z:number,y:number,w:number,h:number,tone:number){
  const row=(r:number,v:number):V[]=>[[-r,v,-r],[r,v,-r],[r,v,r],[-r,v,r]].map(([u,v,d])=>[x+u*w*.5,y+v*h,z+d*w*.5]);
  m.surface([row(1,0),row(.86,.18),row(.21,.9),row(.034,1)],tone,15);
  for(let j=0;j<4;j++)m.beam(row(1,0)[j],row(.034,1)[j],.028,brass);
  m.orb(x,y+h,z,.073,.12,brass,21,8,4);
}
function cupola(m:DistrictModel,x:number,z:number,y:number,r:number,tone:number){
  m.lathe(x,z,[[y,r*.87],[y+r*.41,r*.87],[y+r*.51,r]],marble,14,24);
  const arc=(a:number,t:number):V=>[x+Math.cos(a)*Math.cos(t)*r,y+r*(.51+Math.sin(t)*1.09),z+Math.sin(a)*Math.cos(t)*r];
  m.surface(Array.from({length:10},(_,i)=>Array.from({length:24},(_,j)=>arc(tau*j/24,i*tau/36))),tone,15);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    trace(m,Array.from({length:10},(_,j)=>arc(a,j*tau/36)),.019,brass,0,false);
    m.beam([x+r*.875*Math.cos(a),y+.05,z+r*.875*Math.sin(a)],arc(a,0),.044,dark);
  }
  m.lathe(x,z,[[y+1.56*r,.137],[y+1.78*r,.128],[y+1.94*r,.021]],brass,21,10);
}

export function sanMarco(m:DistrictModel){
  // Two recessed loggias, the basilica and the separate brick campanile.
  m.box(0,-.54,-.54,21.96,.75,18.6,0xc7b39f,8);
  for(let i=-9;i<3;i+=2)m.box(i,.212,.11,.088,.012,15.76,ivory);
  for(const z of [-4,-1,2,5,8])m.box(-3.6,.213,z,13.12,.011,.104,ivory);
  // The Procuratie defines the north and south edges of the long piazza.
  for(const side of signs){
    const z=side===1?4.42:-6.43;
    m.box(-6.36,.21,z,9.19,2.91,2.04,0xb89672,26);
    street(m,-6.36,z-side*1.16,12,-side,9.23,1.06);
    gable(m,-6.36,z,3.12,9.37,2.31,.57,terracotta);
    for(let j=0;j<12;j++){
      const x=-10.58+j*.765;
      m.box(x,1.57,z-side*1.06,.393,1.03,.09,dark,3);
      m.box(x,1.46,z-side*1.1,.546,.058,.132,ivory);
    }
  }
  m.box(6.15,.21,1.99,8.14,2.21,7.57,0x895940,26);
  m.box(6.16,2.43,2.01,9.31,1.63,8.88,0xefbaa1,14);
  for(let j=0;j<2;j++){
    street(m,6.14,6.34,11+j*5,1,9.33,1.08,.21+1.16*j);
    for(let i=0;i<11;i++)arch(m,(u,v,d)=>[1.55-d,.21+1.16*j+v,6.34-(i+.5)*.79+u],.79,1.1,.22,ivory);
  }
  for(let i=-4;i<=4;i++){
    m.box(6.12+i,2.91,6.47,.36,.81,.035,dark,3);
    m.box(6.12+i,2.79,6.54,.55,.11,.21,ivory);
  }
  for(let i=0;i<25;i++)m.lathe(1.61+i*.38,6.43,[[4,.143],[4.38,.017]],ivory,0,5);
  m.box(6.08,4.04,2.03,9.51,.13,9.11,ivory);
  for(const side of signs){
    gable(m,6.08,2.03+side*3.05,4.17,8.82,2.48,.49,terracotta);
    m.box(6.08+side*3.76,4.14,2.03,1.32,.41,3.91,terracotta,2);
    for(let i=-4;i<=4;i++){
      const x=6.08+i*.96;
      m.box(x,4.26,2.03+side*3.12,.23,.79,.29,marble,14);
      m.box(x,5.05,2.03+side*3.12,.33,.088,.39,terracotta,2);
    }
  }
  m.box(6.08,4.17,2.03,6.17,.028,3.55,0x5b4635);
  m.box(4.25,.21,-5.69,8.67,2.67,5.88,marble,14);
  for(const [x,z,r] of [[4.3,-5.72,1.8],[1.74,-5.8,1.33],[6.94,-5.8,1.33],[4.3,-3.39,1.26],[4.3,-8.01,1.28]])
    cupola(m,x,z,2.85,r,0x8e9b9e);
  street(m,4.25,-2.62,7,1,8.68,2.48);
  const x=-1.64,z=.11;
  m.box(x,.21,z,1.52,6.25,1.52,0xbb5a3c,14);
  for(const s of signs)for(let i=-2;i<=2;i++){
    const q=i*.293;
    m.box(x+q,.34,z+s*.768,.081,5.98,.054,0xe89465,14);
    m.box(x+s*.768,.34,z+q,.054,5.98,.081,0xe89465,14);
    m.box(x+q,6.51,z+s*.79,.073,.95,.095,ivory);
    m.box(x+s*.79,6.51,z+q,.095,.95,.073,ivory);
  }
  for(const h of [6.41,7.47,8.09])m.box(x,h,z,1.91,.127,1.91,ivory);
  m.box(x,6.54,z,1.37,.93,1.38,0x6d4939,3);
  m.box(x,7.53,z,1.67,.56,1.67,marble,5);
  spire(m,x,z,8.22,1.81,1.96,copper);
  for(const i of [-.74,1.92]){
    m.lathe(i,6.57,[[.21,.36],[.53,.29],[.58,.16],[2,.134],[2.15,.32]],ivory,5,12);
    m.orb(i,2.32,6.57,.161,.25,brass,0,8,4);
  }
  for(let i=-4;i<=4;i++)lantern(m,2.48*i,8.39);
}

// Tapered perforated belfries and the taller central crossing lantern.
export const basilicaTowers=[[0,0,16.96,1.24],[-2.02,0,12.92,.87],[2.02,0,12.92,.87],
  [0,-2.17,13.74,.93],[0,2.19,12.63,.86],
  ...signs.flatMap(s=>[-3,-1,1,3].map(i=>[i*1.08,4.57*s,Math.abs(i)===3?9.62:11.27,.84]))];
export function basilicaRadius(t:number,r:number){return r*(1-.43*t-.39*t*t);}
export function sagrada(m:DistrictModel){
  m.box(0,-2.02,0,11.23,2.25,14.07,stone,8);
  m.box(0,.23,0,7.58,4.68,9.19,0xdbb47c,14);
  for(const s of signs){
    for(let i=-4;i<=4;i++){
      const z=i*1.03;
      m.box(3.94*s,.27,z,.24,3.23,.87,0xa87542,3);
      m.beam([4.83*s,.23,z],[3.44*s,5.63,z],.13,marble,0,.06);
      m.lathe(4.82*s,z,[[.21,.27],[3.54,.21],[4.27,.012]],marble,14,8);
    }
    for(let i=-2;i<=2;i++){
      const h=4.24-Math.abs(i)*.71;
      m.box(i*1.45,.24,5.31*s,1.029,h,.43,0x644428,3);
      for(const t of signs)for(let k=0;k<3;k++){
        const x=i*1.45+t*(.49+.087*k);
        m.beam([x,.23,5.57*s],[x,h*.79,5.57*s],.058,ivory);
        m.beam([x,h*.79,5.57*s],[i*1.45,h+.63+.19*k,5.57*s],.058,marble);
      }
    }
  }
  for(const s of signs){
    for(let j=-4;j<=4;j++){
      const x=j*1.03,h=3.21+(4-Math.abs(j))*.6;
      m.lathe(x,s*5.71,[[.23,.29],[h*.73,.15],[h,.098],[h+.44,.008]],0xcc9963,14,7);
      for(const t of signs)m.beam([x,.71,s*5.73],[x+.53*t,h*.64,5.77*s],.098,marble,0,.025);
    }
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      const at=(t:number,r:number):V=>[r*Math.cos(t),4.15+r*Math.sin(t),5.86*s];
      const b=a+tau/18;
      m.surface([[at(a,.12),at(b,.12)],[at(a,.81),at(b,.81)]],j%3===0?0xbd313f:j%3===1?0x3468a1:0xd98c32,21,false);
      m.beam(at(a,.11),at(a,.83),.027,marble);
      m.beam(at(a,.82),at(b,.82),.044,marble);
      m.beam(at(a,.44),at(b,.44),.019,brass);
    }
    m.orb(0,4.15,s*5.86,.143,.143,brass,21,12,6);
  }
  for(const [x,z,h,r] of basilicaTowers){
    const at=(a:number,t:number,d=0):V=>{
      const radius=basilicaRadius(t,r)+d;
      return [x+Math.cos(a)*radius,3.28+t*(h-4.16),z+Math.sin(a)*radius];
    };
    const belt=(t:number,d=0)=>Array.from({length:20},(_,j)=>at(j*tau/20,t,d));
    m.surface(Array.from({length:13},(_,j)=>belt(j/12)),0x8f5f3c,14);
    for(let j=0;j<10;j++){
      const a=tau*j/10;
      trace(m,Array.from({length:10},(_,k)=>at(a,k/9,.047)),.05,0xf1c790,14,false);
      for(let k=0;k<7;k++){
        const b=a+tau/20,t=.11+k*.112;
        m.beam(at(b,t),at(b,t+.084),.069,k%3?dark:amber,k%3?0:17,.047);
      }
    }
    for(let j=1;j<10;j++){
      const t=j*.098;
      m.surface([belt(t-.01,.09),belt(t,.118),belt(t+.008,.032)],j%3?marble:brass,j%3?5:21);
    }
    m.lathe(x,z,[[h-.95,.22],[h-.69,.37],[h-.43,.29],[h-.28,.114]],0xdfac57,19,9);
    m.beam([x,h-.43,z],[x,h+.16,z],.066,amber,21);
    m.box(x,h-.14,z,.47,.09,.108,marble,21);
    m.lamp(x,h+.18,z,.068);
  }
  for(let j=-4;j<=4;j++)for(const s of signs)m.tree(5.71*s,.1,j*1.47,.67+.12*Math.cos(j));
}

function gable(m:DistrictModel,x:number,z:number,y:number,w:number,d:number,h:number,tone:number){
  const end=(s:number):V[]=>[[x+s*w*.5,y,z-d*.5],[x+s*w*.5,y+h,z],[x+s*w*.5,y,z+d*.5]];
  m.surface([end(-1),end(1)],tone,2,false);
  for(const s of signs){
    const [a,b,c]=end(s);
    m.ids.push(m.point(a,ivory,5),m.point(b,ivory,5),m.point(c,ivory,5));
    trace(m,[a,b,c],.064,ivory);
  }
  m.beam([x-w*.5,y+h,z],[x+w*.5,y+h,z],.061,brass);
}
export function rijksmuseum(m:DistrictModel){
  m.box(0,-1,0,16.98,1.21,12.61,stone,8);
  for(const s of signs){
    const x=4.15*s;
    m.box(x,.21,0,6.47,3.19,5.07,0xae4e31,14);
    gable(m,x,0,3.41,6.63,5.33,1.19,0x3c4851);
    for(let j=-2;j<=2;j++){
      const z=j*.897;
      m.box(7.397*s,1.58,z,.095,1.36,.55,dark,3);
      m.box(7.46*s,1.51,z,.141,.071,.73,ivory);
      m.box(7.46*s,1.58,z,.12,1.36,.054,marble);
    }
    for(const t of signs){
      for(let j=0;j<4;j++){
        const u=s*(3.05+j*1.18);
        m.box(u,3.38,2.19*t,.6,.45,.35,terracotta,14);
        m.box(u,3.45,2.396*t,.36,.32,.045,glass,3);
        spire(m,u,2.19*t,3.83,.71,.49,slate);
      }
      for(const q of signs){
        const u=s*1.56+q*.689;
        m.box(u,.21,t*3.07,.174,4.29,.22,ivory,5);
        spire(m,u,t*3.07,4.45,.38,.74,copper);
      }
      m.box(s*6.86,.21,t*2.36,1.22,3.74,1.32,terracotta,14);
      spire(m,s*6.86,t*2.36,3.89,1.72,1.45,slate);
    }
    for(const t of signs){
      const z=2.32*t;
      m.box(1.56*s,.21,z,1.52,4.11,1.49,terracotta,14);
      spire(m,1.56*s,z,4.31,1.82,1.79,slate);
      for(let i=-3;i<=3;i++){
        const a=s*(4.77+i*.702);
        for(let j=0;j<2;j++){
          m.box(a,.52+j*1.37,2.543*t,.44,.91,.058,dark,3);
          m.box(a,.46+j*1.37,2.574*t,.59,.074,.116,ivory);
          m.box(a,.52+j*1.37,2.591*t,.045,.91,.056,ivory);
        }
        m.box(a+.341,.21,2.561*t,.083,3.21,.139,0xd98655,14);
      }
      for(const h of [1.59,3.24])m.box(x,h,2.59*t,6.49,.121,.15,marble,5);
      for(let j=0;j<3;j++)m.box(1.56*s,1.03+j*.87,3.081*t,.63,.621,.073,dark,3);
      m.box(1.56*s,4.01,3.072*t,1.67,.095,.18,marble);
      m.box(6.82*s,.23,t*4.61,2.62,.17,1.74,0x50643e);
      for(let i=-1;i<=1;i++)m.tree(6.83*s+i*.86,.38,t*4.65,.54+.11*i);
      lantern(m,2.45*s,t*4.98);
    }
    arch(m,(u,v,d)=>[u,.21+v,s*(2.66+d)],2.19,2.23,2.72,marble,14);
    m.box(0,2.39,2.49*s,1.84,1.59,.4,0xb75630,14);
    m.box(0,3.09,2.72*s,1.56,.68,.082,0x614024,3);
    for(const k of signs)m.beam([.98*k,3.89,2.76*s],[0,4.81,2.76*s],.091,ivory);
  }
  gable(m,0,0,3.87,2.26,5.33,.91,slate);
}

export function quincy(m:DistrictModel){
  m.box(0,-.85,0,18.56,1.06,10.28,stone,8);
  m.box(0,.21,0,14.53,1.48,2.5,0xcaaf86,14);
  gable(m,0,0,1.72,15.19,2.76,.49,slate);
  for(const s of signs){
    const z=s*4.17;
    m.box(0,.21,z,16.83,1.89,1.68,0xb55d3e,26);
    gable(m,0,z,2.12,16.95,1.86,.35,slate);
    street(m,0,s*1.48,20,s,14.57,1.36);
    for(let i=-10;i<=10;i++){
      const x=i*.795;
      m.box(x,.27,s*3.32,.64,.97,.09,0x855a33,3);
      m.box(x,1.24,s*3.11,.71,.14,.59,i%2?0x23604c:0xb13924);
      if(i%3===1||i%3===-2)lantern(m,x,s*2.74);
    }
    for(let i=-3;i<=3;i++)m.tree(i*2.45,.21,5.18*s,.52+.17*Math.cos(i));
    for(let j=-2;j<=2;j++){
      m.lathe(s*7.69,j*.57,[[.218,.179],[.42,.143],[.46,.111],[1.56,.086],[1.71,.177]],ivory,5,12);
    }
    m.box(s*7.71,1.71,0,.82,.14,3.08,ivory);
    gable(m,s*7.73,0,1.85,.86,3.16,.56,slate);
  }
  m.box(0,1.72,0,3.27,.77,3.21,marble,14);
  cupola(m,0,0,2.47,1.53,copper);
}
