import {DistrictModel,signs,tau,slate,wood,ivory,type V} from './district-kit';
import {brass,stone,steel,steps,trace} from './places';

const marble=0xf1e6d4,bronze=0x43655b,brick=0xb94c2c,ink=0x253645,amber=0xffb95d;
const circle=(n:number,f:(a:number)=>V)=>Array.from({length:n},(_,i)=>f(i*tau/n));

// Keep the pavement below the door sills and leave a gap for the entrance.
function court(m:DistrictModel,w:number,d:number,trees=true) {
  m.box(0,-1.45,0,w,1.66,d,stone,8);
  for(const s of signs){
    for(const t of signs)m.box(s*(w*.25+.65),.21,t*(d*.5-.35),w*.5-1.94,.021,.089,ivory);
    for(let i=-2;i<=2;i++){
      const x=s*(w*.5-.48),z=i*d*.209;
      m.lathe(x,z,[[.22,.11],[.36,.09],[.41,.04],[1.24,.027],[1.32,.115]],ink);
      m.lamp(x,1.36,z,.088);
      if(trees&&i<2)m.tree(x,.21,z+d*.106,.56+.11*Math.cos(i*4+s));
    }
  }
}

// The opening through the sky garden is continuous through both decks.
// A square outer perimeter shares the angular samples of the circular well.
export function umeda(m:DistrictModel){
  court(m,12.9,8.24);
  for(const s of signs){
    const x=s*3.91;
    m.box(x,.22,0,3.25,16.38,4.81,0x386181,16);
    m.box(x,.23,0,3.68,1.03,5.08,slate,3);
    for(let i=0;i<38;i++){
      const y=1.21+i*.401;
      m.box(x,y,0,3.29,.055,4.87,steel);
      if(i%6===0)m.box(x,y+.045,0,3.33,.02,4.9,0x9ee3ff,17);
    }
    for(const t of signs){
      for(let j=-5;j<=5;j++)m.box(x+j*.318,1.19,t*2.433,.04,15.14,.049,steel);
      for(let j=-7;j<=7;j++)m.box(x+t*1.63,1.19,j*.331,.065,15.14,.047,steel);
      m.box(x+t*1.575,.22,0,.17,16.88,4.97,0x8ea6b5,16);
      m.box(x,.23,t*2.42,.39,15.41,.24,steel);
      m.box(x,.23,t*2.55,.18,15.41,.04,slate);
      for(let i=0;i<3;i++){
        const y=.34+i*4.63;
        m.beam([s*2.22,y,t*1.94],[s*1.87,y+4.59,t*1.94],.078,steel);
        m.beam([s*1.89,y,t*1.94],[s*2.25,y+4.59,t*1.94],.055,steel);
      }
    }
    m.box(s*1.96,.24,0,.71,15.95,2.18,ink,16);
    for(let i=-2;i<=2;i++)m.box(s*1.58,.29,i*.439,.052,15.2,.06,steel);
    {
        const a:V=[-2.31,13.55,s*.33],b:V=[2.31,15.97,s*.33];
        m.beam(a,b,.204,0x1a4566,16);
        for(const h of signs)m.beam([a[0],a[1]+h*.207,a[2]+s*.18],[b[0],b[1]+h*.207,b[2]+s*.18],.022,steel);
    }
  }
  m.box(0,9.1,0,4.82,.5,1.64,steel,16);
  for(const y of [9.09,9.59])m.box(0,y,0,4.9,.045,1.7,marble);
  for(const [y,h,r] of [[15.88,1.03,1.82],[16.94,.18,1.87]]){
    m.surface(Array.from({length:65},(_,j):V[]=>{
      const a=j*tau/64,x=Math.cos(a),z=Math.sin(a),k=Math.min(5.68/Math.abs(x),2.68/Math.abs(z));
      return [[x*r,y,z*r],[x*k,y,z*k],[x*k,y+h,z*k],[x*r,y+h,z*r]];
    }),y<16?steel:marble,5);
  }
  for(const y of [16.01,16.45,16.88]){
    for(const s of signs)m.box(0,y,s*2.691,11.32,.09,.038,ink,16);
    m.lathe(0,0,[[y,1.79],[y+.04,1.79]],amber,17,56);
  }
  for(const r of [1.88,2.46]){
    trace(m,circle(48,a=>[r*Math.cos(a),17.44,r*Math.sin(a)]),.024,steel);
    for(let i=0;i<32;i++)m.box(r*Math.cos(i*tau/32),17.1,r*Math.sin(i*tau/32),.031,.34,.031,steel);
  }
  for(const s of signs)for(let j=0;j<5;j++)m.box(s*(3.17+j*.42),17.11,-1.09,.32,.35,1.55,slate);
}

const gilt=0xf7b939;
export const pavilionLevels=[[.32,2.45,2.07,.75],[1.12,2.26,1.89,.67],[1.86,1.85,1.62,.58]];
export function kinkaku(m:DistrictModel){
  // Open piles let the map's pond reach under the veranda.
  for(const s of signs)for(let i=-3;i<=3;i++)m.box(i*.41,-.86,s*.92,.093,1.21,.093,wood);
  m.box(0,.23,0,2.73,.11,2.19,wood);
  for(const [j,[y,w,d,h]] of pavilionLevels.entries()){
    const tone=j?gilt:wood;
    m.box(0,y,0,w*.8,h,d*.8,j?gilt:ivory,5);
    for(const s of signs){
      for(const side of [true,false]){
        const bar=(u:number,v:number,r:number,b:number,l:number,depth:number,c:number,k=0)=>{
          if(side)m.box(u,v,s*r,b,l,depth,c,k);
          else m.box(s*r,v,u,depth,l,b,c,k);
        };
        const span=side?w:d,r=(side?d:w)*.409;
        for(let i=-2;i<=2;i++){
          const x=span*.155*i;
          bar(x,y+.068,r,span*.128,h*.72,.038,ink,j===0?3:0);
          for(let k=-1;k<=1;k++)bar(x+k*.038,y+.08,r+.022,.012,h*.72,.014,tone);
        }
        for(let i=-3;i<=3;i++)bar(i*span*.15,y,r+.037,.043,h,.058,tone);
        for(let i=-5;i<=5;i++)bar(i*span*.1,y,r*1.21,.023,.23,.026,tone);
        for(const b of [.04,.19])bar(0,y+b,r*1.21,span+.076,.027,.03,tone);
        bar(0,y+h-.086,r+.045,span,.064,.071,tone);
      }
    }
    m.roof(0,y+h,0,w+.69,d+.68,j===2?.617:.378,0x3f4442,.64,12);
    if(j<2)m.box(0,y+h,0,w,.097,d,gilt,5);
  }
  m.crest(0,3.04,0,.84,.278,gilt);
  m.orb(0,3.25,0,.067,.137,gilt,10);
  for(const s of signs)m.beam([0,3.25,0],[s*.221,3.41,.05],.046,gilt,10,.008);
  // Adjoining fishing pavilion and a narrow walkway on the bank.
  m.hall(-1.87,.19,-.28,.92,1.08,.63,slate,wood);
  m.box(0,-.79,-1.32,5.94,1.03,.79,stone,5);
  for(let j=0;j<4;j++)for(let i=-7;i<=7;i++){
    const u=.5+.5*Math.cos(i*9.7+j*4.2);
    m.tree(i*.86+.38*Math.sin(j*2),.08+j*.12,-2.52-j*.88,.96+.66*u+j*.13);
  }
  for(let i=0;i<12;i++)m.tree(i*.53-2.91,.21,-1.88,.64+.34*(1+Math.cos(i*3.71)));
  for(const s of signs)for(let i=0;i<5;i++)m.orb(2.5*s+.26*Math.sin(i*3),-.09,i*.359-1.14,.3+.09*Math.sin(i),.26,slate);
}

// Recessed arched lights and their projecting stone archivolts, on either axis.
export function bays(m:DistrictModel,x:number,z:number,y:number,w:number,h:number,n:number,side=1,alongZ=false,frame=marble){
  const pitch=w/n,r=Math.min(.32*pitch,h*.31);
  for(let i=0;i<n;i++){
    const center=(i+.5)*pitch-w/2;
    const at=(u:number,v:number,d:number):V=>alongZ?[x+side*d,y+v,z+center+u]:[x+center+u,y+v,z+side*d];
    const window:[V,V][]=[],rim:V[]=[];
    for(let j=0;j<=8;j++){
      const a=Math.PI*j/8,u=r*Math.cos(a),v=h-r+r*Math.sin(a);
      window.push([at(u,0,.019),at(u,v,.019)]);
      rim.push(at(u,v,.044));
    }
    m.glassPanel(window,h);
    trace(m,[at(r,0,.044),...rim,at(-r,0,.044)],r*.108,frame,0,false);
    m.beam(at(0,0,.048),at(0,h,.048),r*.048,brass);
    m.beam(at(-r,h-r,.048),at(r,h-r,.048),r*.045,brass);
    m.beam(at(-r*1.21,0,.044),at(r*1.21,0,.044),r*.14,frame);
  }
}

export function column(m:DistrictModel,x:number,z:number,y:number,h:number,r:number,c=marble){
  m.lathe(x,z,[[y,r*1.56],[y+.075*h,r*1.56],[y+.11*h,r],[y+.86*h,.84*r],
    [y+.9*h,r*1.44],[y+.95*h,r*1.23],[y+h,r*1.67]],c,5,8);
}
export function hip(m:DistrictModel,x:number,z:number,w:number,d:number,y:number,h:number,c:number){
  const row=(b:number,k:number):V[]=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>[x+i*w*k*.5,b,z+j*d*k*.5]);
  m.surface([row(y,1),row(y+h*.77,.69),row(y+h,.56),row(y+h,0)],c,2);
  for(const j of [0,1,2,3])m.beam(row(y,1)[j],row(y+h,.56)[j],.042,brass);
}

export function medallion(m:DistrictModel,y:number,z:number,r:number,clock:boolean,x=0){
  const ring=(d:number,b:number)=>circle(32,a=>[x+Math.cos(a)*r*d,y+Math.sin(a)*r*d,z+b]);
  m.surface([ring(1,0),ring(1,.09),ring(.81,.122),ring(.81,.109)],brass);
  m.surface([ring(.82,.109),ring(0,.109)],clock?marble:bronze);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    m.beam(ringPoint(.68,a),ringPoint(clock?.53:.18,a+.05),r*.044,clock?ink:brass);
  }
  function ringPoint(d:number,a:number):V{return [x+r*d*Math.cos(a),y+r*d*Math.sin(a),z+.136];}
  if(clock)for(const a of [.86,2.67])m.beam([x,y,z+.15],ringPoint(a<1?.59:.42,a),.023,ink);
  m.orb(x,y,z+.151,.055,.055,brass);
}

export function hanoiOpera(m:DistrictModel){
  court(m,9.24,10.79);
  const ochre=0xeab15f,roof=0x475466;
  m.box(0,.21,-.64,5.52,2.23,6.87,ochre,5);
  m.box(0,2.43,-.64,5.88,.146,7.01,ivory);
  hip(m,0,-.68,5.86,6.93,2.57,.94,roof);
  m.box(0,3.08,-2.39,4.11,.82,2.81,ochre);
  hip(m,0,-2.39,4.3,3.1,3.9,.42,roof);
  for(const s of signs){
    for(const z of [-3.23,2.23]){
      const x=s*2.58;
      m.box(x,.22,z,1.48,2.63,1.86,ochre,5);
      m.box(x,2.84,z,1.67,.15,2.04,marble);
      hip(m,x,z,1.72,2.11,2.99,.64,roof);
      m.lamp(x,3.71,z,.067);
      bays(m,x,z+.93,1.32,1.33,1.21,2);
      bays(m,x+s*.74,z,1.32,1.81,1.21,3,s,true);
      for(const t of signs)column(m,x+t*.63,z+.99,.31,2.45,.071);
    }
    for(const y of [.36,1.34])bays(m,s*2.76,-.49,y,3.6,y<1?.66:.94,6,s,true);
  }
  steps(m,0,4.96,3.97,.62,8,.155);
  bays(m,0,2.795,.45,4,1.96,5);
  m.box(0,.21,3.19,4.13,.411,1.23,ivory);
  for(let i=-3;i<=3;i++)column(m,i*.648,3.56,.615,2.251,.104);
  for(const [y,h,w,c] of [[2.83,.1,4.3,marble],[2.93,.23,4.18,ochre],[3.16,.074,4.34,ivory]])
    m.box(0,y,3.1,w,h,1.42,c);
  m.lathe(0,1.59,[[2.76,1.62],[3.49,1.63],[3.86,1.31],[4.11,.67],[4.19,0]],roof,2,28);
  for(let i=0;i<15;i++)m.box((i-7)*.278,3.24,3.73,.056,.24,.076,ivory);
  m.box(0,3.47,3.73,4.1,.067,.12,ivory);
  medallion(m,3.42,3.854,.306,false);
  for(const s of signs)for(let i=0;i<6;i++)m.lamp(s*(2.35+i*.25),.36,4.34,.049);
}

// Eight planar sectors meet along the white ribs of the Florentine dome.
export function florenceRib(i:number,t:number):V{
  const a=tau*(i+.5)/8,r=2.74-.69*t-1.62*t*t;
  return [5.12+r*Math.cos(a),6.13+4.06*t,r*Math.sin(a)];
}
export function duomo(m:DistrictModel){
  m.box(0,-1.53,0,24.46,1.96,9.98,stone,8);
  const green=0x42605a,rose=0xdf9b86;
  m.box(-2.31,.42,0,10.39,3.37,4.26,marble,5);
  hip(m,-2.31,0,10.52,4.49,3.77,1.13,brick);
  for(const s of signs){
    bays(m,-2.32,s*2.13,1.61,10.21,1.66,9,s,false,green);
    for(let j=0;j<=9;j++)m.box(-7.42+j*1.135,.47,s*2.16,.17,3.36,.23,marble);
    for(const y of [.69,1.24,3.51,3.77])m.box(-2.33,y,s*2.241,10.38,.098,.08,green);
  }
  // Transepts and the east apse wrap around the drum.
  for(const [x,z] of [[5.12,-2.59],[5.12,2.59],[7.89,0]]){
    m.lathe(x,z,[[.42,1.92],[3.51,1.92]],marble,5,8);
    for(const y of [.56,.81,2.71,3.32])m.lathe(x,z,[[y,1.953],[y+.1,1.953]],green,0,8);
    m.lathe(x,z,[[3.49,2],[4.23,1.4],[4.62,0]],brick,2,8);
    for(let j=0;j<8;j++){
      const a=j*tau/8;
      m.box(x+1.79*Math.cos(a),1.17,z+1.79*Math.sin(a),.31,1.28,.31,ink,3);
    }
  }
  m.lathe(5.12,0,[[.41,2.64],[6.16,2.64]],marble,5,8);
  for(const y of [4.47,4.69,5.94,6.07])m.lathe(5.12,0,[[y,2.73],[y+.085,2.73]],green,0,8);
  m.surface(Array.from({length:13},(_,j)=>Array.from({length:8},(_,i)=>florenceRib(i,j/12))),brick,2);
  for(let i=0;i<8;i++){
    trace(m,Array.from({length:13},(_,j)=>florenceRib(i,j/12)),.061,marble,5,false);
    const a=tau*i/8;
    for(const [r,c] of [[.47,green],[.38,marble],[.31,ink]])
      m.surface([r,0].map(b=>circle(18,t=>{
        const h=b*Math.cos(t),d=2.51-.115*r;
        return [5.12+d*Math.cos(a)-h*Math.sin(a),5.34+b*Math.sin(t),d*Math.sin(a)+h*Math.cos(a)];
      })),c);
  }
  m.lathe(5.12,0,[[10.17,.53],[10.98,.42],[11.17,.52],[11.69,.11]],marble,5,8);
  m.orb(5.12,11.76,0,.143,.143,brass,10);
  // Giotto's detached campanile with stacked, paired lancets.
  const x=-5.12,z=3.47;
  m.box(x,.38,z,1.69,8.16,1.69,marble,5);
  for(const y of [.59,1.2,2.34,3.47,4.9,6.21,8.18,8.41]){
    m.box(x,y,z,1.86,.104,1.86,green);
    m.box(x,y+.104,z,1.92,.074,1.92,rose);
  }
  for(const s of signs){
    for(const t of signs)m.box(x+s*.84,.43,z+t*.84,.157,7.84,.157,marble);
    for(const y of [1.51,2.66,3.83,5.19,6.62]){
      const h=y>6?1.38:.72;
      bays(m,x,z+s*.845,y,1.36,h,2,s,false,green);
      bays(m,x+s*.845,z,y,1.36,h,2,s,true,green);
    }
  }
  m.box(x,8.53,z,1.97,.132,1.97,marble,5);
  bays(m,-7.51,0,.44,4.03,2.37,3,-1,true,green);
  m.lathe(-10.02,0,[[.41,1.69],[2.74,1.69],[3.52,.41],[3.61,0]],marble,5,8);
  for(let j=0;j<6;j++)m.lathe(-10.02,0,[[.61+j*.41,1.71],[.69+j*.41,1.71]],green,0,8);
  for(let i=0;i<10;i++)m.lamp(-10.8+i*2.31,.69,-4.58,.093);
}

// Every rib follows the same undulating timber surface. Varying the width
// creates six lobes while keeping the two families of sections interlocked.
export function parasol(u:number,v:number):V{
  const t=Math.sin(v*Math.PI*1.5),x=u*(3.45+.49*t)*Math.sqrt(Math.max(.01,1-v**8));
  const z=6.93*v+.58*Math.sin(u*5+.32)*Math.sin(v*Math.PI);
  return [x,3.25+.38*Math.cos(x*1.58+v*2)+.32*Math.sin(z*1.4+x*.59)+.18*v,z];
}
export function setas(m:DistrictModel){
  court(m,8.62,15,false);
  const honey=0xe3a457;
  m.box(0,.21,-.49,6.28,.69,11.88,0xc19072,26);
  m.box(0,.89,-.49,6.49,.16,12.04,marble,8);
  steps(m,0,7.15,5.36,1.05,10,.18);
  for(const axis of signs){
    const count=axis===1?26:46;
    for(let i=0;i<=count;i++){
      const rows:V[][]=[];
      for(let k=0;k<=52;k++){
        const f=i*2/count-1,t=k/26-1;
        const [x,y,z]=axis===1?parasol(f,t):parasol(t,f);
        const a=axis===1?.037:0,b=axis===1?0:.037;
        const lift=axis===1?.013:0;
        rows.push([[x-a,y+lift,z-b],[x+a,y+lift,z+b],[x+a,y-.44,z+b],[x-a,y-.44,z-b]]);
      }
      m.surface(rows,axis===1?honey:0xffd28e);
    }
  }
  for(const x of [-1.36,1.36])for(const z of [-4.32,0,4.32]){
    m.lathe(x,z,[[1,.45],[1.42,.39],[2,.46],[2.54,.76],[2.96,1.09]],honey,0,16);
    for(let j=0;j<16;j++){
      const a=tau*j/16;
      const at=(y:number,r:number):V=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
      trace(m,[at(1,.48),at(1.72,.46),at(2.23,.65),at(2.78,1.06),at(3.26,1.44)],.049,ivory,0,false);
    }
  }
  const walk=Array.from({length:70},(_,i):V=>{
    const [x,y,z]=parasol(.45*Math.sin(i*.17),(i-34.5)/36);
    return [x,y+.14,z];
  });
  trace(m,walk,.124,brass,0,false);
  for(const s of signs)trace(m,walk.map(([x,y,z]):V=>[x+s*.136,y+.14,z]),.017,ivory,0,false);
}

export function copperDome(a:number,t:number):V{
  const r=1.63*Math.cos(t*Math.PI*.5);
  return [r*Math.cos(a),3.86+1.84*Math.sin(t*Math.PI*.5),.86+r*Math.sin(a)];
}
export function bellasArtes(m:DistrictModel){
  court(m,9.44,13.71);
  m.box(0,.22,-.71,5.97,2.85,8.11,marble,5);
  hip(m,0,-1.44,6.12,7.18,3.04,.68,slate);
  m.box(0,2.96,-3.09,4.73,.93,3.22,ivory,26);
  m.box(0,3.85,-3.09,4.87,.17,3.41,marble);
  hip(m,0,-3.09,4.73,3.26,4.02,.388,bronze);
  for(const s of signs){
    bays(m,s*2.99,-.73,.87,7.87,1.81,9,s,true,stone);
    for(let j=0;j<10;j++)column(m,s*3.03,-4.66+j*.878,.42,2.45,.094);
    const x=s*2.53;
    m.box(x,.23,2.51,1.74,2.82,2.18,marble,5);
    bays(m,x,3.61,.69,1.66,1.69,3);
    for(const h of [.45,2.56,2.91])m.box(x,h,2.51,1.88,.104,2.31,stone);
    m.lathe(x,2.51,[[3.06,.92],[3.47,.77],[3.76,.4],[3.81,0]],0xe59233,2,22);
    m.lamp(x,3.9,2.51,.084);
    for(let j=0;j<4;j++)m.orb(x+(j-1.5)*.39,2.78,3.62,.124,.17,brass,5);
  }
  m.box(0,.21,3.17,3.62,3.03,1.97,ivory,5);
  bays(m,0,4.16,.54,3.38,2.36,3,1,false,bronze);
  for(const s of signs)for(const x of [.58,1.62,1.87])column(m,s*x,4.35,.51,2.48,.103);
  m.box(0,2.94,4.04,4.21,.32,1.04,marble);
  steps(m,0,5.98,4.38,.56,9,.166);
  m.lathe(0,.86,[[3.07,1.7],[3.86,1.7]],marble,5,32);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    column(m,1.71*Math.cos(a),.86+1.71*Math.sin(a),3.06,.8,.067,bronze);
    trace(m,Array.from({length:13},(_,j)=>copperDome(a,j/12)),.038,brass,0,false);
  }
  const glaze=[0xd46a2c,0xe77b21,0xf59d23,0xffb733,0xfbc858,0xffdb5e,0xffe490];
  for(let j=0;j<glaze.length;j++){
    m.surface([0,.5,1].map(u=>circle(48,a=>copperDome(a,(j+u)/glaze.length))),glaze[j],2);
    trace(m,circle(48,a=>copperDome(a,j/glaze.length)),.021,bronze);
  }
  m.lathe(0,.86,[[5.63,.37],[5.78,.36],[6.04,.18],[6.19,.23],[6.48,0]],brass,10);
}

// An open quadrangle. The rear and side ranges are visible through the
// balustrade, with the main balcony on the south side of the front range.
export function palacioReal(m:DistrictModel){
  court(m,17.96,18.95,false);
  const granite=0xb4a89a;
  for(const s of signs){
    m.box(0,.21,s*4.58,13.92,3.17,2.98,granite,26);
    m.box(s*5.47,.21,0,2.98,3.17,6.21,granite,26);
    for(const [y,h,w,c] of [[1.11,.106,3.12,ivory],[3.21,.21,3.24,marble],[3.86,.077,3.13,ivory]]){
      m.box(0,y,s*4.58,14.04,h,w,c,5);
      m.box(s*5.47,y,0,w,h,6.22,c,5);
    }
    hip(m,0,s*4.58,14,3,3.39,.59,slate);
    hip(m,s*5.47,0,2.92,6.3,3.39,.52,slate);
    for(const t of signs){
      const x=s*6.03,z=t*5.14;
      m.box(x,.23,z,2.54,3.59,2.66,marble,26);
      hip(m,x,z,2.72,2.82,3.81,.721,slate);
      bays(m,x,z+t*1.33,1.34,2.39,1.36,3,t,false,ivory);
      for(const v of signs)column(m,x+v*1.13,z+t*1.36,1.17,2.73,.087);
      for(const b of [1.11,3.58,3.81])m.box(x,b,z,2.8,.104,2.92,ivory);
    }
    for(let i=0;i<=26;i++){
      const x=(i-13)*.438;
      m.box(x,3.42,s*6.106,.085,.44,.109,ivory);
      if(!(i%3))m.orb(x,4.06,s*6.106,.113,.185,marble);
    }
    for(let j=0;j<=16;j++)column(m,(j-8)*.58,s*6.09,1.21,2.05,j%4?.058:.104);
    for(let j=0;j<6;j++)m.tree(8.16*s,.25,(j-2.5)*2.57,.73);
    m.box(s*7.31,.26,7.24,1.33,.18,3.32,bronze);
  }
  m.box(0,.22,6.25,4.16,3.31,.72,marble,5);
  bays(m,0,6.61,.34,4.09,.82,5,1,false,stone);
  bays(m,0,6.61,1.46,3.92,1.57,5,1,false,granite);
  m.box(0,1.23,6.64,4.32,.155,.86,marble);
  m.box(0,3.43,6.62,4.42,.247,.82,ivory);
  for(let i=-2;i<=2;i++)for(const s of signs)column(m,i*.79+.31*s,6.91,1.36,2.1,.064);
  for(const s of signs)for(let j=0;j<7;j++){
    const z=(j-3)*.889;
    m.box(s*5.44,4.01,z,.726,.15,.381,bronze,16);
    m.box(s*5.44,4.136,z,.78,.038,.431,steel);
  }
  m.box(0,3.66,6.52,2.11,.52,.73,granite);
  medallion(m,4.077,6.96,.493,true);
  steps(m,0,8.04,4.21,.396,6,.17);
  m.lathe(-2.38,-4.42,[[3.54,1.35],[4.55,1.24],[5.25,.82],[5.59,.27],[6.14,0]],slate,2,24);
}

export function capitolio(m:DistrictModel){
  court(m,22.24,12.52,false);
  for(const s of signs){
    const x=5.39*s;
    m.box(x,.21,-.94,7.74,3.27,5.51,ivory,5);
    m.box(x,.54,1.84,7.8,2.39,.125,ink,3);
    for(let j=0;j<16;j++)column(m,x+(j-7.5)*.474,2.13,.75,2.06,.096);
    for(const y of [.68,2.82,3.24])m.box(x,y,-.68,7.83,.138,6.08,marble);
    m.box(8.64*s,.24,-.69,2.65,3.33,6.87,marble,26);
    m.box(8.64*s,3.54,-.69,2.86,.174,7.03,ivory,5);
    bays(m,8.64*s,2.75,.84,2.48,1.87,4,1,false,stone);
    for(let j=0;j<5;j++){
      const u=s*(3.41+j*1.51);
      m.tree(u,.24,4.49,.53+.28*Math.cos(j*2));
      m.lamp(u,.72,5.52,.092);
    }
  }
  m.box(0,.21,-.16,5.68,3.63,5.64,marble,5);
  for(const s of signs){
    hip(m,s*5.32,-.74,5.38,5.14,3.46,.319,0x727c7a);
    m.box(s*8.64,3.72,-.69,2.45,.09,6.68,slate);
    for(let i=0;i<6;i++)m.box(s*8.64,3.81,i*.96-3.11,1.05,.095,.58,bronze,16);
  }
  m.box(0,1.01,2.67,4.61,2.68,.087,ink,3);
  m.box(0,.21,2.91,5.34,.87,1.49,ivory);
  for(let i=0;i<12;i++)column(m,(i-5.5)*.445,3.41,1.04,2.71,.116);
  m.box(0,3.67,3.18,5.98,.391,1.33,marble);
  m.surface([2.46,3.89].map(z=>[[-3.13,4.04,z],[0,4.98,z],[3.13,4.04,z]] as V[]),marble,5);
  m.surface([[[-3.13,4.04,3.89],[3.13,4.04,3.89]],[[0,4.98,3.89],[0,4.98,3.89]]],stone,5,false);
  for(const s of signs)m.beam([s*3.13,4.04,3.89],[0,4.98,3.89],.087,marble);
  steps(m,0,5.98,5.14,1.085,15,.161);
  m.lathe(0,0,[[3.75,2.12],[4.41,2.07],[4.56,1.73],[6.77,1.73]],marble,5,36);
  m.lathe(0,0,[[4.83,1.76],[6.38,1.76]],ink,3,36);
  for(let i=0;i<28;i++){
    const a=tau*i/28;
    column(m,1.86*Math.cos(a),1.86*Math.sin(a),4.72,1.78,.107);
    trace(m,Array.from({length:10},(_,j):V=>{
      const t=j*tau/40,r=1.84*Math.cos(t);
      return [r*Math.cos(a),6.94+2.04*Math.sin(t),r*Math.sin(a)];
    }),.024,brass,0,false);
  }
  for(const y of [4.49,4.65,6.44,6.65,6.91])m.lathe(0,0,[[y-.11,1.71],[y,2.13],[y+.1,2.13],[y+.12,1.77]],ivory,5,36);
  m.lathe(0,0,Array.from({length:11},(_,i)=>[6.94+2.04*Math.sin(i*tau/40),1.83*Math.cos(i*tau/40)]),0xd5a344,2,42);
  m.lathe(0,0,[[8.89,.49],[9.01,.48],[9.07,.35],[9.62,.35],[9.69,.46],[10.07,.097],[10.31,0]],ivory,5,16);
}
