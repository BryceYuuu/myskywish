import {DistrictModel,signs,tau,type V} from '../landmarks/district-kit';
import type {Float} from './itineraries';

const wood=0x774227,white=0xfff2cb,teal=0x214664,brass=0xf3a62d;
function crew(m:DistrictModel,x:number,p:number,t:number,standing=false){
  const height=standing?.55:.35;
  m.lathe(x,0,[[.071,.078],[height-.132,.066],[height-.108,.044]],p,0,6);
  m.orb(x,height-.055,0,.055,.058,0xc7895c,0,6,3);
  m.lathe(x,0,[[height-.03,.091],[height,.058],[height+.045,.011]],t,0,7);
}
// Broken ribbons of foam share the hull draw and run along the surface.
// The shader bends their centre lines through the turn, without rolling
// the whole trail across the waterline when the hull rocks.
export function wake(m:DistrictModel,stern:number,width:number){
  for(const sign of signs)for(let k=0;k<3;k++){
    const row=(u:number,w:number):V[]=>{
      const x=stern-.35*k-.32*u,z=sign*(width+.11*k+.095*u);
      return [[x,0,z-sign*w],[x,0,z+sign*w]];
    };
    m.surface([row(0,.006),row(.36,.031-.004*k),row(.8,.022),row(1,.002)],
      k===0?0xc3e9ee:0x96bbca,5,false);
  }
}
function hull(m:DistrictModel,p:number,depth:number,rise:number){
  const line=(x:number,r:number,h:number):V[]=>[[x,-.129,-r*.51],[x,h,-r],[x,h,r],[x,-.129,r*.51]];
  const ribs=[[-1.105,.29,.13+rise],[-.76,.78,.142],[-.11,1,.113],[.677,.76,.137],[1.176,.086,.141+rise]];
  m.surface(ribs.map(([x,w,h])=>line(x,w*depth,h)),p);
  for(let i=1;i<ribs.length;i++){
    const [x,w,y]=ribs[i-1],[a,d,b]=ribs[i];
    for(const s of signs)m.beam([x,y,s*w*depth],[a,b,s*d*depth],.019,white);
  }
  wake(m,-.667,.83*depth);
}
export function localVessel(m:DistrictModel,f:Float,p:number,t:number){
  switch(f){
    case 'raft':
      for(let i=-3;i<=3;i++){
        m.beam([-.939,.023,i*.092],[.889,.023,i*.092],.046,i%2?p:0xcfa467);
        m.beam([.889,.023,i*.092],[1.144,.188,i*.092],.046,i%2?p:0xcfa467);
      }
      for(const s of signs)m.beam([s*.795,.093,-.333],[s*.795,.093,.333],.021,wood);
      m.beam([-.31,.068,-.184],[-.31,.777,-.184],.014,wood);
      m.lathe(-.31,-.184,[[.668,.024],[.749,.271],[.833,.028]],t,0,8);
      crew(m,.433,teal,white,true);
      m.beam([.799,.845,.099],[-.391,.007,.349],.012,wood);
      wake(m,-.768,.309);
      break;
    case 'basket':
      m.lathe(0,0,[[-.19,0],[-.079,.442],[.138,.568],[.178,.546],[.067,.429],[.057,0]],p,0,20);
      for(const y of [.011,.075,.146])m.lathe(0,0,[[y,.499+y*.52],[y+.018,.506+y*.52]],t,0,20);
      crew(m,.039,t,white,true);
      m.beam([-.219,.521,-.123],[.68,-.057,.367],.018,wood);
      m.beam([.52,.042,.279],[.738,-.11,.41],.05,wood);
      wake(m,-.303,.44);
      break;
    case 'gondola':
      hull(m,p,.196,.244);
      m.beam([1.176,.299,0],[1.201,.537,0],.026,white);
      m.box(0,.134,0,.287,.084,.272,t);
      crew(m,-.565,teal,white,true);
      m.beam([-.239,.427,.129],[-1.047,-.047,.415],.014,wood);
      m.beam([-.812,.08,.32],[-1.151,-.096,.431],.029,wood);
      break;
    case 'longtail':
      hull(m,p,.24,.151);
      for(const s of signs)for(const x of [-.511,.424])m.box(x,.144,s*.167,.022,.277,.022,wood);
      m.surface([-.611,.546].map((x):V[]=>[[x,.389,-.259],[x,.476,0],[x,.389,.259]]),t,0,false);
      m.box(-.913,.217,0,.209,.124,.138,teal);
      m.beam([-.882,.29,0],[-1.46,-.068,.043],.026,wood);
      crew(m,-.71,white,brass,true);
      m.beam([1.107,.246,0],[1.148,.497,0],.023,0xd82a29);
      break;
    case 'swan':
      hull(m,p,.393,.022);
      m.orb(.07,.116,0,.405,.204,white);
      m.beam([.332,.161,0],[.564,.345,0],.097,white,0,.075);
      m.beam([.564,.345,0],[.486,.643,0],.079,white);
      m.orb(.569,.646,0,.104,.11,white);
      m.beam([.633,.649,0],[.788,.596,0],.059,t,0,.023);
      for(const s of signs)m.orb(.599,.682,s*.086,.017,.019,teal,0,5,3);
      crew(m,-.433,t,white);
      break;
    case 'junk':
      hull(m,p,.313,.146);
      for(const [x,h,w] of [[-.392,1.341,.621],[.361,1.853,.788]]){
        m.beam([x,.033,0],[x,h,0],.029,wood,0,.012);
        const spar=(q:number):V[]=>[[x-w*(.776+.19*Math.sin(q*Math.PI)-.25*q),.357+q*(h-.455),0],
          [x-.268,.364+q*(h-.425),.101],[x+w*.18,.403+q*(h-.41),0]];
        for(let k=0;k<5;k++){
          const row=spar(k/5);
          m.surface([row,spar((k+1)/5)],t,7,false);
          for(let j=0;j<2;j++)m.beam(row[j],row[j+1],.013,wood,7);
        }
      }
      break;
    case 'ferry':case 'paddle':
      hull(m,p,.351,.048);
      m.box(-.069,.133,0,1.456,.297,.467,t);
      m.box(-.096,.426,0,1.543,.059,.52,white);
      m.box(.458,.473,0,.297,.144,.288,p);
      for(const s of signs){
        for(let i=-3;i<=3;i++)m.box(i*.19-.075,.219,.239*s,.105,.142,.026,i===2?brass:teal,i===2?4:0);
        if(f==='paddle'){
          m.beam([-.429,.189,.281*s],[-.429,.189,.395*s],.131,white);
          for(let i=0;i<10;i++){
            const a=tau*i/10;
            m.beam([-.429,.189,.404*s],[-.429+.246*Math.cos(a),.189+.246*Math.sin(a),.404*s],.024,p,11);
          }
          m.box(.099,.431,.109*s,.091,.362,.091,teal);
          m.box(.099,.727,.109*s,.098,.05,.098,p);
        }
      }
      m.orb(.477,.64,0,.044,.043,white,4,5,3);
      break;
    default:return false;
  }
  return true;
}
