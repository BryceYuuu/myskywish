import {DistrictModel,signs,tau,type V} from './district-kit';
import {walkers} from './street-life';
import {column,hip,medallion} from './civic-squares';
import {arch} from './harbour-lights';
import {pediment} from './city-arches';
import {trace} from './places';

const buff=0xd3bc97, stone=0xb29b7d, soot=0x655f5c, slate=0x3f474c, pale=0xedd6aa;

function belfry(m:DistrictModel){
  const z=1.27;
  m.box(0,2.66,z,1.36,1.978,1.36,buff,5);
  for(const [y,h,w] of [[3.36,.14,1.58],[3.61,.064,1.46],[4.43,.076,1.514],[4.533,.119,1.62],[5.49,.154,1.44],[5.69,.049,1.39]]){
    m.box(0,y,z,w,h,w,buff,14);
  }
  for(const s of signs){
    for(const t of signs){
      m.box(.63*s,3.46,z+.63*t,.182,.99,.182,stone,14);
      column(m,.503*s,z+.503*t,4.61,.935,.125,buff);
      m.lathe(.72*s,z+.72*t,[[4.646,.079],[4.77,.05],[4.844,.076],[4.974,.014]],pale,14);
    }
    for(const j of [-1,0,1]){
      m.box(.236*j,4.691,z+.427*s,.205,.754,.056,slate);
      m.box(.43*s,4.691,z+.236*j,.056,.754,.205,slate);
      for(let i=1;i<8;i++){
        m.box(.236*j,4.69+i*.086,z+.459*s,.206,.022,.048,soot);
        m.box(.459*s,4.69+i*.086,z+.236*j,.048,.022,.206,soot);
      }
    }
  }
  // Four clocks. Build in a local front plane, then turn around the shaft.
  for(let side=0;side<4;side++){
    const start=m.xyz.length,a=side*tau/4;
    medallion(m,4.028,.674,.369,true);
    for(let i=start;i<m.xyz.length;i+=3){
      const x=m.xyz[i],d=m.xyz[i+2];
      m.xyz[i]=x*Math.cos(a)+d*Math.sin(a);
      m.xyz[i+2]=z+d*Math.cos(a)-x*Math.sin(a);
    }
  }
  // Brodrick's concave lead cap, split into ribs with a narrow lantern at the apex.
  const profile=[[5.694,.72],[5.81,.669],[5.911,.49],[6.14,.368],[6.39,.321],[6.464,.363],[6.54,.19],[6.67,.129],[6.76,.037]];
  const row=(y:number,r:number):V[]=>Array.from({length:16},(_,i)=>{
    const a=tau*i/16;
    const axis=(v:number)=>Math.sign(v)*Math.abs(v)**.56*r;
    return [axis(Math.cos(a)),y,z+axis(Math.sin(a))];
  });
  m.surface(profile.map(([y,r])=>row(y,r)),slate,15);
  for(let i=0;i<16;i+=2)trace(m,profile.map(([y,r])=>row(y,r+.009)[i]),.017,0x78837f,19,false);
  m.orb(0,6.771,z,.066,.081,0xcf9b43,10);
  m.beam([0,6.81,z],[0,7.53,z],.014,pale);
  for(const s of signs)for(const t of signs){
    const x=s*.54,d=z+t*.54;
    m.lathe(x,d,[[5.71,.12],[5.86,.061],[5.96,.098],[6.097,.04],[6.148,0]],buff,14);
  }
  for(let j=0;j<3;j++){
    const strip=(y:number):V[]=>Array.from({length:17},(_,i)=>[.037*i,y,z]);
    m.surface([strip(7.485-.093*j),strip(7.392-.093*j)],j===1?0xeee8d2:0x345c94,28,false);
  }
}

function gallery(m:DistrictModel){
  m.box(8.39,-.33,.42,7.54,.59,6.67,0xb8ada0,8);
  m.box(8.39,.26,-.931,7.24,2.26,3.87,stone,5);
  for(const y of [.316,1.224,2.37,2.49])m.box(8.39,y,1.057,7.41,.09,.249,pale);
  for(let i=-7;i<=7;i++){
    const x=8.39+i*.477;
    m.box(x,.411,1.017,.267,.66,.049,slate,6);
    m.box(x,1.38,1.017,.257,.746,.049,slate,6);
    m.box(x+.219,1.31,1.076,.086,1.09,.171,buff,14);
    arch(m,(a,b,d)=>[x+a,1.38+b,1.145+d],.43,.92,.08,buff);
  }
  hip(m,8.39,-.912,7.37,4.02,2.55,.714,slate);
  for(const x of [5.43,8.39,11.35])pediment(m,x,1.22,2.561,1.568,.366,.373,buff);
  for(let i=0;i<9;i++){
    m.box(6.1+i*.577,2.959,-.65,.419,.13,1.166,0x76898f,6);
  }
  // The cenotaph stands on the return between the gallery and the Town Hall.
  m.box(5.13,.26,2.51,.926,.17,.91,stone,5);
  m.lathe(5.13,2.51,[[.427,.387],[.66,.313],[.714,.226],[1.948,.171],[2.115,.157],[2.197,0]],buff,14,4);
  m.box(5.13,.994,2.671,.178,.38,.022,slate,19);
}

export function victoriaSquare(m:DistrictModel){
  m.box(0,-.321,0,7.987,.562,8.613,0xb3a99a,8);
  m.box(0,.24,-.728,5.91,2.477,5.45,stone,5);
  m.box(0,2.716,-.961,3.19,.324,4.961,buff,14);
  hip(m,0,-.961,3.408,5.08,3.04,.506,slate);
  for(let j=0;j<12;j++)m.box(0,.235+j*.038,2.74-j*.055,3.576,.044,.76-j*.044,j%2?stone:buff,8);
  for(const s of signs){
    for(let i=0;i<10;i++){
      const z=1.664-i*.512;
      m.box(s*2.975,.852,z,.062,1.187,.263,slate,6);
      m.box(s*3.028,.68,z+.229,.17,1.836,.099,buff,14);
      m.box(s*3.02,2.129,z,.15,.079,.35,pale);
    }
    const x=s*2.361;
    m.box(x,.24,1.901,1.251,2.684,1.091,buff,5);
    for(const y of [.625,1.529,2.548,2.853])m.box(x,y,1.933,1.371,.093,1.226,pale,14);
    for(const a of [-1,0,1]){
      m.box(x+.311*a,.819,2.454,.188,.534,.044,slate,6);
      m.box(x+.311*a,1.684,2.454,.17,.636,.044,slate,6);
      arch(m,(u,v,d)=>[x+.311*a+u,1.671+v,2.521+d],.302,.741,.047,stone);
    }
    hip(m,x,1.914,1.31,1.171,2.944,.439,slate);
    for(const t of signs){
      m.box(x+.502*t,.716,2.476,.102,1.827,.182,pale,14);
      m.lathe(x+t*.501,2.472,[[2.94,.088],[3.086,.055],[3.164,.077],[3.263,0]],buff);
    }
    // Paired Portland stone lions flanking the stair.
    for(const j of [0,1]){
      const u=s*(1.94+j*.59);
      m.box(u,.241,2.991,.452,.291,.733,stone,5);
      m.box(u,.532,2.991,.49,.068,.772,pale);
      m.orb(u,.687,2.922,.152,.133,buff,14);
      m.orb(u,.815,3.081,.153,.181,buff,14);
      m.orb(u,.83,3.196,.092,.078,pale);
      for(const t of signs)m.box(u+t*.094,.61,3.172,.096,.081,.315,buff);
    }
    for(let i=0;i<7;i++)m.tree(s*3.67,.215,-3.28+i*.98,.374+.11*Math.cos(i*4));
    for(const x of [1.679,3.181]){
      m.lathe(s*x,3.54,[[.24,.078],[.383,.041],[.902,.022],[.945,.068]],slate,19);
      m.lamp(s*x,1.025,3.54,.069);
    }
  }
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.348;
    column(m,x,2.391,.693,1.922,.096,buff);
    if(i===9)continue;
    m.box(x+.174,.693,2.008,.217,1.07,.048,0x383339,3);
    m.box(x+.174,1.885,2.013,.209,.441,.044,slate,6);
  }
  for(const [y,h,w] of [[2.574,.094,3.67],[2.666,.17,3.64],[2.837,.092,3.763]])m.box(0,y,2.249,w,h,.674,buff,14);
  for(let i=0;i<33;i++)m.box((i-16)*.109,2.786,2.6,.054,.071,.052,pale);
  m.box(0,2.92,2.31,3.469,.134,.126,stone,14);
  for(let i=0;i<24;i++)m.box((i-11.5)*.141,3.047,2.31,.067,.16,.071,buff);
  m.box(0,3.207,2.31,3.474,.055,.111,pale);
  walkers(m,.245,[[-1.244,3.36,0x86423a],[-1.091,3.41,0x353844],[.511,3.67,0x293949],[.73,3.741,0xc69a5c],[2.8,3.91,0x725b51]]);
  belfry(m);
  gallery(m);
  // Oxford Place, across the narrow lane west of the town hall.
  m.box(-7.31,-.47,-1.09,4.56,.66,6.23,0xa99d90,8);
  m.box(-7.31,.19,-1.4,4.07,2.19,4.727,stone,5);
  hip(m,-7.31,-1.391,4.184,4.84,2.36,.57,slate);
  for(let i=-3;i<=3;i++){
    const x=-7.31+i*.552;
    arch(m,(u,v,d)=>[x+u,.26+v,1.151+d],.551,.884,.184,buff);
    m.box(x,.268,.977,.346,.618,.031,slate,3);
    m.box(x,1.264,.967,.274,.723,.043,slate,21);
    arch(m,(u,v,d)=>[x+u,1.246+v,1.049+d],.432,.914,.062,buff);
    column(m,x-.258,1.112,1.122,1.161,.06,buff);
    m.box(-5.268,1.17,-1.28+i*.622,.05,.791,.364,slate,6);
  }
  for(const y of [.194,1.101,2.265])m.box(-7.31,y,1.051,4.22,.099,.371,pale,14);
  pediment(m,-7.31,1.227,2.371,4.227,.686,.42,buff);
  medallion(m,2.649,1.229,.172,false,-7.31);
}
