import {DistrictModel,signs,tau,ivory,slate,wood,type V} from './district-kit';
import {brass,steel,stone,steps,trace} from './places';
import {bays,column,hip,medallion} from './civic-squares';
import {dome,paving,pediment} from './city-arches';
import {arch} from './harbour-lights';
import {lancet} from './city-courts';

const marble=0xf4ede2,copper=0x447e72,brick=0xa64c31,ink=0x223854,sand=0xd9b58a,grass=0x477652;
const ring=(n:number,f:(a:number)=>V)=>Array.from({length:n},(_,i)=>f(tau*i/n));

function pinnacle(m:DistrictModel,x:number,z:number,y:number,r:number,h:number){
  m.lathe(x,z,[[y,r],[y+h*.28,r*.77],[y+h*.31,r],[y+h*.41,r*.71],[y+h,.013]],ivory,5,6);
}
export function albertHall(m:DistrictModel){
  paving(m,14.872,12.51);
  m.box(0,.22,1.339,11.961,3.128,2.267,sand,5);
  hip(m,0,1.339,12.222,2.556,3.341,1.024,slate);
  // The two rear wings meet at the point of the triangular block.
  for(const s of signs){
    const at=(t:number,y:number,b:number):V=>[s*((1-t)*5.137+b),y,.441-t*5.218];
    m.surface([0,1].map(t=>[[.22,-1.06],[.22,1.06],[3.16,1.06],[3.16,-1.06]].map(([y,b])=>at(t,y,b))),sand,3);
    m.surface([0,1].map(t=>[at(t,3.14,-1.156),at(t,4.01,0),at(t,3.14,1.156)]),slate,2);
    for(let j=0;j<7;j++){
      const x=(1.375+j*.622)*s;
      lancet(m,x,2.482,1,.478,1.641,1.49);
      m.box(x,.247,2.489,.432,.981,.052,ink,3);
      arch(m,(u,v,q)=>[x+u,.224+v,2.731+q],.622,1.175,.21,ivory);
      m.box(x,1.396,2.539,.631,.099,.363,marble);
      if(j%2===0)pediment(m,x,2.536,3.286,.712,.482,.738,sand);
    }
    for(const x of [1.077,5.741]){
      const h=x>3?4.292:3.683;
      m.lathe(x*s,2.422,[[.231,.334],[h,.334],[h+.133,.416]],ivory,5,8);
      m.lathe(x*s,2.422,[[h+.129,.437],[h+1.437,.021]],slate,2,8);
    }
    for(let j=0;j<3;j++)m.box(s*(1.832+j*1.483),4.138,1.356,.293,.57,.43,brick);
  }
  m.box(0,.23,2.103,2.079,5.739,1.987,sand,5);
  for(const y of [.419,2.161,4.044])lancet(m,0,3.107,1,1.257,y,1.462);
  m.box(0,5.906,2.103,2.174,1.854,2.103,ivory,5);
  medallion(m,6.877,3.176,.783,true);
  for(const y of [1.981,3.87,5.882,7.657])m.box(0,y,2.103,2.283,.135,2.223,marble);
  for(const s of signs)for(const t of signs){
    m.box(s*.977,.231,2.103+t*.942,.228,7.512,.262,ivory,5);
    pinnacle(m,s*.977,2.103+t*.942,7.732,.171,1.495);
  }
  m.lathe(0,2.103,[[7.733,1.287],[7.984,1.133],[9.594,.197],[10.014,.027]],slate,2);
  m.orb(0,9.996,2.103,.099,.108,brass,10);
  steps(m,0,4.471,2.073,.454,7,.184);
}

// Each library screen is a ribbon of linked rings. Reuse points along the
// inner and outer edge instead of allocating separate toruses for each link.
export const libraryFloors=[[.231,1.831,6.466,5.136],[1.852,3.773,8.826,6.014],[3.796,5.136,5.758,4.813]];
export function centenaryLibrary(m:DistrictModel){
  paving(m,11.417,10.986,false);
  for(const [i,[y,top,w,d]] of libraryFloors.entries()){
    const z=-.418;
    m.box(0,y,z,w,top-y,d,i===1?0x42637e:0xc99544,16);
    m.box(0,top-.074,z,w+.193,.154,d+.169,i===1?ink:brass);
    for(const s of signs)for(const side of [false,true]){
      const span=side?d:w,count=Math.round(span/.84),pitch=span/count;
      const at=(u:number,v:number,q:number):V=>side?[s*(w/2+q),v,z+u]:[u,v,z+s*(d/2+q)];
      for(let j=0;j<=count;j++){
        const c=j*pitch-span/2;
        m.beam(at(c,y,.063),at(c,top,.063),.022,ink);
        if(j===count)continue;
        for(const t of signs){
          const radius=Math.min((top-y)*.284,pitch*.551);
          const row=(r:number)=>ring(16,a=>at(c+pitch/2+r*Math.cos(a),y+(top-y)*(.5+t*.187)+r*Math.sin(a),.113));
          m.surface([row(radius),row(radius-.052)],i===1?steel:brass);
        }
      }
    }
  }
  m.lathe(-.463,-.413,[[5.178,1.686],[5.397,1.686],[5.414,1.557],[6.134,1.557],[6.19,1.661],[6.226,0]],brass,10,40);
  for(let i=0;i<40;i++){
    const a=tau*i/40;
    m.box(-.463+1.558*Math.cos(a),5.423,-.413+1.558*Math.sin(a),.134,.656,.118,ink,3);
  }
  m.box(0,.225,2.491,2.956,1.275,.726,ink,16);
  m.box(0,1.496,2.847,3.567,.137,1.263,brass);
  for(const s of signs){
    for(let i=-2;i<=2;i++)m.tree(s*4.897,.23,i*1.865,.543);
    m.box(s*3.355,3.851,-.598,.612,.12,3.457,grass);
    for(let j=-2;j<=2;j++)m.tree(s*3.355,3.967,-.598+j*.691,.277);
  }
  steps(m,0,3.862,3.124,.393,6,.162);
}

export function georgeSquare(m:DistrictModel){
  paving(m,16.923,16.311,false);
  m.box(0,.229,-4.641,13.226,2.802,3.728,sand,5);
  hip(m,0,-4.641,13.512,3.985,3.003,.992,slate);
  for(const s of signs){
    const x=s*5.593;
    for(const y of [.381,1.318,2.214])bays(m,3.056*s,-2.761,y,3.472,.694,5);
    for(let j=0;j<6;j++)column(m,s*(1.323+j*.694),-2.669,1.134,1.914,.066);
    m.box(x,.226,-4.212,1.947,3.187,3.656,ivory,5);
    bays(m,x,-2.369,.648,1.882,2.165,3);
    bays(m,s*6.577,-4.218,.65,3.248,2.172,4,s,true);
    m.box(x,3.357,-4.194,2.071,.123,3.785,marble);
    hip(m,x,-4.164,2.112,3.799,3.472,.932,slate);
    dome(m,x,-3.482,4.286,.471,.596,copper,8);
    m.box(s*3.227,.224,3.161,3.087,.048,6.753,grass);
    for(let j=-1;j<=1;j++){
      m.tree(s*6.281,.246,3.207+j*3.04,.812);
      const px=5.019*s,z=3.107+j*2.958;
      m.box(px,.228,z,.648,.614,.681,marble,5);
      m.beam([px,.834,z],[px,1.465,z],.139,copper,0,.084);
      m.orb(px,1.552,z,.111,.122,copper);
    }
  }
  m.box(0,.23,-3.38,2.914,3.776,2.473,marble,5);
  for(let j=-2;j<=2;j++){
    column(m,j*.654,-1.991,.444,2.639,.089);
    lancet(m,j*.654,-2.138,1,.431,.636,1.941);
  }
  pediment(m,0,-1.817,3.037,3.532,.861,2.449,ivory);
  m.box(0,3.894,-3.284,1.656,1.799,1.527,sand,5);
  medallion(m,4.831,-2.493,.589,true);
  m.box(0,5.585,-3.284,1.932,.162,1.827,marble);
  for(const s of signs)for(const t of signs)pinnacle(m,.842*s,-3.284+.792*t,5.729,.157,1.253);
  dome(m,0,-3.284,5.696,.748,.919,copper,12);
  steps(m,0,-.798,3.382,.46,6,.177);
  // Scott monument on the long axis of the gardens.
  m.box(0,.23,3.976,1.221,.25,1.221,marble,5);
  column(m,0,3.976,.471,2.479,.181,stone);
  m.beam([0,2.924,3.976],[0,3.493,3.976],.131,copper,0,.093);
  m.orb(0,3.587,3.976,.099,.124,copper);
}

function battlements(m:DistrictModel,x:number,z:number,y:number,r:number,count:number){
  m.box(x,y,z,2*r+.116,.124,2*r+.116,ivory,5);
  for(const s of signs)for(let i=0;i<count;i++){
    const a=(i*2/count-1)*r;
    m.box(x+s*a,y+.113,z+s*r,r/count,.224,.164,marble);
    m.box(x+s*r,y+.113,z-s*a,.164,.224,r/count,marble);
  }
}
export function yorkMinster(m:DistrictModel){
  paving(m,13.312,21.157);
  m.box(0,.22,0,4.788,2.059,15.532,sand,5);
  m.box(0,2.211,0,2.498,1.272,15.414,ivory,5);
  hip(m,0,0,2.824,15.81,3.45,1.02,slate);
  m.box(0,.23,0,10.103,3.181,3.038,ivory,5);
  hip(m,0,0,10.267,3.326,3.387,1.176,slate);
  for(const s of signs){
    for(const t of signs){
      const z=4.539*t;
      bays(m,s*2.412,z,.534,5.945,1.376,7,s,true);
      bays(m,s*1.262,z,2.381,5.842,.866,8,s,true);
      for(let i=0;i<8;i++){
        const a=t*(1.698+i*.813);
        m.box(s*2.458,.221,a,.287,2.209,.118,marble,5);
        m.beam([s*2.483,2.29,a],[s*1.24,3.282,a],.082,ivory);
        pinnacle(m,s*2.483,a,2.341,.102,.754);
      }
    }
    for(let j=0;j<3;j++)lancet(m,s*(3.338+j*.598),1.537,1,.511,.54,2.535);
    m.box(0,.23,s*7.677,2.538,3.321,.314,sand,5);
    lancet(m,0,s*7.839,s,2.133,.625,2.977);
  }
  for(const [x,z,r,h] of [[0,0,1.664,5.943],[-1.927,7.015,.903,5.282],[1.927,7.015,.903,5.282]]){
    m.box(x,.225,z,r*2,h-.222,r*2,ivory,5);
    for(const s of signs){
      for(const t of signs){
        m.box(x+s*r,.259,z+t*r,.206,h-.222,.206,marble,5);
        pinnacle(m,x+s*r,z+t*r,h+.16,.135,.856);
      }
      bays(m,x,z+s*r,h-1.691,r*1.733,1.377,3,s);
      bays(m,x+s*r,z,h-1.691,r*1.733,1.377,3,s,true);
      if(x!==0)lancet(m,x,z+s*r,s,1.286,.511,2.808);
    }
    battlements(m,x,z,h,r,6);
  }
  steps(m,0,9.202,2.191,.529,7,.196);
}

export const zayedDomes=[[0,-6.465,3.344,2.877],[-4.594,-6.465,2.848,1.651],[4.594,-6.465,2.848,1.651]];
function pearl(m:DistrictModel,x:number,z:number,y:number,r:number){
  m.lathe(x,z,[[y,r*.92],[y+r*.21,r],[y+r*.43,r*.976],[y+r*.64,r*.865],[y+r*.826,r*.639],
    [y+r*.975,r*.311],[y+r*1.068,0]],marble,5,r>1?36:12);
  m.lathe(x,z,[[y+r*1.009,r*.103],[y+r*1.107,r*.061],[y+r*1.259,.011]],brass,10);
}
export function zayedCourt(m:DistrictModel){
  paving(m,16.996,22.458,false);
  m.box(0,.223,0,15.863,.065,21.674,marble,5);
  m.box(0,.274,-6.747,13.837,2.501,6.696,ivory,5);
  for(const [x,z,y,r] of zayedDomes){
    m.lathe(x,z,[[2.712,r],[y,r],[y+.112,r*.979]],marble,5,36);
    pearl(m,x,z,y,r);
    for(let j=0;j<24;j++){
      const a=j*tau/24;
      m.box(x+r*Math.cos(a),y+.104,z+r*Math.sin(a),.067*r,.136*r,.067*r,brass);
    }
  }
  for(let i=-6;i<=6;i++){
    arch(m,(u,v,q)=>[i*1.015+u,.286+v,-2.824+q],1.015,2.236,.531,marble);
    m.box(i*1.015,.295,-3.381,.748,1.803,.058,ink,3);
    pearl(m,i*1.015,-3.504,2.714,.459);
  }
  for(const s of signs){
    for(const t of signs){
      const x=7.352*s,z=9.524*t;
      m.lathe(x,z,[[.251,.593],[.571,.522],[2.862,.477],[3.116,.536],[3.238,.358],[5.413,.322],
        [5.62,.492],[5.752,.471],[5.801,.269],[7.551,.188],[7.783,.359],[7.881,.345],[7.937,.187],[8.671,.171]],marble,5,12);
      for(const [y,r] of [[3.103,.539],[5.633,.498],[7.799,.377]])m.lathe(x,z,[[y,r],[y+.073,r]],brass,10,12);
      pearl(m,x,z,8.624,.266);
    }
    for(let j=0;j<13;j++){
      const z=-2.127+j*.936;
      arch(m,(u,v,q)=>[s*(6.351+q),v+.281,z+u],.936,1.553,.34,marble);
      pearl(m,s*6.247,z,1.837,.418);
      m.lamp(s*6.129,1.531,z,.084);
    }
    m.box(7.29*s,.289,3.277,1.136,.031,10.519,0x158a9d,16);
    m.box(5.477*s,.289,3.296,.066,.026,11.498,brass);
  }
  // Inlaid petals are flat strips in the marble courtyard.
  for(let j=0;j<16;j++){
    const a=j*tau/16;
    m.surface([0,.32,.62,1].map(u=>signs.map(s=>{
      const r=.42+u*(j%2?2.123:3.331),b=a+s*.108*Math.sin(u*Math.PI);
      return [r*Math.cos(b),.301,3.147+r*Math.sin(b)] as V;
    })),j%2?brass:copper,0,false);
  }
}
export function koutoubia(m:DistrictModel){
  paving(m,12.275,11.958,false);
  const clay=0xc28258;
  m.box(0,.223,-.924,9.348,1.115,6.416,clay,5);
  for(let i=-5;i<=5;i++)hip(m,i*.839,-.924,.868,6.591,1.341,.452,copper);
  for(let j=0;j<11;j++)arch(m,(u,v,q)=>[(j-5)*.833+u,v+.224,2.582+q],.833,1.145,.286,sand);
  const x=2.473,z=2.366;
  m.box(x,.221,z,1.834,6.116,1.834,clay,5);
  for(const s of signs){
    for(const y of [1.061,2.444,4.047]){
      bays(m,x,z+s*.929,y,1.44,1.105,3,s);
      bays(m,x+s*.929,z,y,1.44,1.105,3,s,true);
    }
    for(let j=-4;j<=4;j++){
      const u=j*.192;
      m.box(x+u,5.746,z+s*.933,.143,.219,.061,j%2?copper:ivory);
      m.box(x+s*.933,5.746,z+u,.061,.219,.143,j%2?copper:ivory);
    }
    for(let i=0;i<4;i++)m.tree(s*5.367,.237,-3.853+i*2.384,.672);
  }
  battlements(m,x,z,6.158,.918,7);
  m.box(x,6.277,z,.923,1.098,.932,sand,5);
  bays(m,x,2.84,6.419,.895,.756,3);
  hip(m,x,z,1.028,1.061,7.364,.479,copper);
  for(let j=0;j<3;j++)m.orb(x,7.926+j*.281,z,.18-j*.04,.171-j*.033,brass,10);
  m.lathe(x,z,[[7.812,.041],[8.816,.019]],brass);
  m.lathe(-1.604,4.019,[[.228,1.151],[.547,1.155],[.547,.983],[.471,.984],[.471,0]],ivory,5,16);
  m.lathe(-1.604,4.019,[[.49,.975],[.49,0]],0x279aab,16,16);
  for(let i=0;i<7;i++)m.box(-4.853+1.393*i,.24,5.483,.623,.219,.332,grass,4);
}

export function flagPoint(a:number,t:number):V{
  const r=.434+t*5.082;
  return [Math.cos(a)*r,5.053-3.726*t-1.011*t*(1-t),Math.sin(a)*r];
}
export function boudha(m:DistrictModel){
  paving(m,12.983,12.992,false);
  for(let i=0;i<3;i++){
    const r=4.677-i*.642,y=.258+i*.342;
    m.lathe(0,0,[[y-.044,r],[y+.27,r],[y+.288,r*1.013],[y+.351,r*1.012],[y+.351,0]],marble,5,16);
    for(const s of signs){
      m.box(s*r*.62,y,0,r*1.08,.346,r*.631,ivory,5);
      m.box(0,y,s*r*.62,r*.631,.346,r*1.08,ivory,5);
    }
  }
  m.lathe(0,0,Array.from({length:16},(_,i)=>[1.263+2.009*Math.sin(i*tau/60),2.97*Math.cos(i*tau/60)]),marble,5,48);
  m.box(0,3.105,0,1.471,1.031,1.471,brass,0);
  for(const s of signs)for(const t of signs){
    for(const k of [0,1]){
      const point=(u:number,v:number,q:number):V=>k?[s*q,v,u]:[u,v,s*q];
      const edge=(i:number,o:number)=>point(t*(.077+i*.062),3.681+o*Math.sin(i*Math.PI/9)+.061*(i/9)**3,.744);
      m.surface(Array.from({length:10},(_,i)=>[edge(i,.127),edge(i,-.117)]),marble,0,false);
      trace(m,Array.from({length:10},(_,i)=>edge(i,.135)),.021,ink,0,false);
      m.orb(...point(t*.351,3.683,.752),.08,.091,ink);
    }
  }
  m.box(0,4.078,0,1.673,.118,1.673,marble);
  for(let i=0;i<13;i++){
    const y=4.183+i*.123,r=.828-i*.051;
    m.lathe(0,0,[[y,r],[y+.065,r],[y+.13,r-.095]],i%2?brass:0xb57823,0,4);
  }
  m.lathe(0,0,[[5.713,.213],[5.841,.508],[5.913,.513],[6.109,.144],[6.47,.027]],brass,0,20);
  for(let i=0;i<16;i++){
    const a=i*tau/16;
    m.beam(flagPoint(a,1),[5.516*Math.cos(a),.241,5.516*Math.sin(a)],.031,wood);
    const row=Array.from({length:21},(_,j)=>flagPoint(a,j/20));
    trace(m,row,.012,wood,0,false);
    for(let j=2;j<20;j++){
      const drop=([x,y,z]:V):V=>[x,y-.194,z+.037];
      m.surface([[row[j],drop(row[j])],[row[j+1],drop(row[j+1])]],[0x3569b8,marble,brick,grass,brass][j%5],0,false);
    }
  }
}

export function bolivar(m:DistrictModel){
  paving(m,16.314,14.781,false);
  // Cathedral and chapel form the eastern edge of the open plaza.
  m.box(1.373,.224,-4.221,7.302,2.619,4.726,ivory,5);
  hip(m,1.373,-4.215,7.527,4.881,2.828,.946,brick);
  dome(m,1.373,-4.669,3.492,1.355,1.312,copper,12);
  for(const s of signs){
    const x=1.373+s*2.871;
    m.box(x,.219,-2.511,1.737,3.31,1.473,marble,5);
    bays(m,x,-1.762,.562,1.419,1.839,1);
    for(let j=0;j<2;j++){
      const y=3.419+j*1.118,w=1.526-j*.362;
      m.box(x,y,-2.511,w,1.188,w,ivory,5);
      m.box(x,y-.037,-2.511,w+.258,.119,w+.258,sand);
      for(const t of signs){
        bays(m,x,-2.511+t*w*.508,y+.157,w*.903,.844,2,t);
        bays(m,x+t*w*.508,-2.511,y+.157,w*.903,.844,2,t,true);
      }
    }
    dome(m,x,-2.511,5.66,.66,.709,copper,8);
    for(let j=0;j<3;j++)column(m,1.373+s*(.803+j*.569),-1.431,.626,2.639,.091);
    for(let j=0;j<4;j++)m.tree(6.622*s,.241,.361+j*1.926,.592);
  }
  m.box(1.373,.239,-1.682,4.198,3.221,.523,marble,5);
  bays(m,1.373,-1.407,.557,1.588,1.861,1);
  medallion(m,2.792,-1.319,.358,false,1.373);
  pediment(m,1.373,-1.039,3.35,4.514,1.049,1.574,ivory);
  steps(m,1.373,.012,7.278,.643,7,.184);
  m.box(-4.315,.226,-3.958,3.728,1.882,4.014,sand,5);
  hip(m,-4.315,-3.958,3.917,4.164,2.092,.747,brick);
  bays(m,-4.318,-1.939,.421,3.481,1.371,3);
  for(let j=-6;j<=6;j++)m.box(0,.226,3.317+j*.446,11.763,.017,.029,ivory);
  m.box(0,.252,3.632,1.463,.326,1.468,stone,5);
  m.box(0,.569,3.632,.83,1.012,.861,marble,5);
  m.beam([0,1.548,3.632],[0,2.472,3.632],.184,copper,0,.117);
  m.orb(0,2.608,3.632,.135,.143,copper);
  m.beam([.061,2.296,3.646],[.433,2.131,3.781],.083,copper);
}

// The glass rainforest roof rises from the narrow pier. Each triangular
// face shares edge samples with its diagonal mullions.
export function aquariumEdge(s:number,t:number,h:number):V{
  return [s*2.103*(1-h)+.316*h,2.793+2.618*h,1.78+t*2.27*(1-h)-.414*h];
}
export function innerHarbor(m:DistrictModel){
  paving(m,5.624,16.012,false);
  m.box(0,.223,-.227,4.132,2.496,8.816,0x8e7562,5);
  m.box(0,2.679,1.78,4.389,.114,4.644,steel);
  for(const s of signs){
    for(const side of [false,true]){
      const point=(u:number,v:number)=>side?aquariumEdge(s,u,v):aquariumEdge(u,s,v);
      m.surface([[point(-1,0),point(1,0)],[point(-1,1),point(1,1)]],0x3d91af,16,false);
      for(let i=0;i<10;i++){
        const a=i/10;
        m.beam(point(-1,a),point(1,a),.026,steel);
        m.beam(point(a*2-1,0),point(a*2-1,1),.024,steel);
      }
    }
    for(const z of [-4.114,-2.996,-1.878,-.76]){
      m.box(2.093*s,.242,z,.157,2.925,.679,0x678599,16);
      m.box(2.196*s,.311,z,.077,2.854,.093,steel);
    }
    for(const y of [.55,1.31,2.13])m.box(2.078*s,y,1.89,.098,.306,4.271,0x395c75,16);
    for(let j=0;j<12;j++){
      const z=j*1.312-7.291;
      m.box(s*2.691,.214,z,.101,.346,.107,wood);
      if(j<11)m.beam([s*2.691,.531,z],[s*2.691,.531,z+1.312],.024,steel);
    }
  }
  // A short landing and bollards line the western quay.
  for(const z of [-4.5,4.08]){
    for(const i of [-1,0,1])m.lathe(-2.484,z+i*1.114,[[.23,.083],[.424,.083],[.445,.112],[.484,0]],brass);
    m.box(-2.531,.329,z,.126,.049,3.121,steel);
  }
  m.box(0,2.672,-2.487,4.182,.613,4.219,0x445c70,16);
  // Cantilever over the public entrance faces the harbour.
  m.box(0,.231,4.872,3.71,1.337,1.524,ink,16);
  for(let j=-4;j<=4;j++)m.box(j*.434,.223,5.75,.094,1.386,.096,marble);
  m.box(0,1.564,5.124,4.531,.136,2.376,steel);
  steps(m,0,6.792,3.612,.393,7,.149);
  for(let i=0;i<3;i++){
    const a=i*.713;
    m.lathe(-.815+a,-3.027,[[3.272,.29],[3.837,.29],[3.897,.339],[3.955,0]],steel,0,12);
  }
}

export function parkRoof(t:number,z:number):V{
  return [9.671*t,4.645+2.869*(1-t*t),z];
}
export function houstonPark(m:DistrictModel){
  paving(m,21.294,24.141,false);
  const diamond=(r:number,y:number,z:number):V[]=>[[0,y,z+r],[r,y,z],[0,y,z-r],[-r,y,z]];
  const plate=(row:V[],p:V,color:number)=>m.surface([row,row.map(()=>p)],color);
  plate(ring(72,a=>[8.947*Math.sin(a),.284,9.571*Math.cos(a)]),[0,.284,0],grass);
  for(const [r,y,c] of [[3.853,.296,0xcd8757],[2.979,.301,grass]])plate(diamond(r,y,2.671),[0,y,2.671],c);
  for(const [x,,z] of diamond(3.363,.311,2.671))m.box(x,.314,z,.219,.045,.219,marble);
  m.lathe(0,2.671,[[.311,.679],[.354,.648],[.354,0]],sand,5,20);
  for(const s of signs){
    m.beam([0,.336,6.034],[s*7.854,.336,-1.82],.033,marble);
    m.box(9.304*s,.234,0,.731,4.362,20.568,brick,5);
    for(let j=-8;j<=8;j++){
      m.box(9.711*s,.239,j*1.166,.21,4.446,.191,sand,5);
      arch(m,(u,v,q)=>[s*(9.786+q),.254+v,j*1.166+u],1.166,2.281,.267,sand);
    }
    bays(m,9.683*s,0,2.835,19.844,1.402,17,s,true);
  }
  // Concentric stepped seating surrounds a real open field.
  const tier=(r:number,h:number)=>ring(72,a=>[r*Math.cos(a),h,.831+(r+.447)*Math.sin(a)]);
  for(let i=0;i<12;i++){
    const r=6.15+.236*i,y=.31+i*.248;
    m.surface([tier(r,y),tier(r,y+.231),tier(r+.234,y+.231)],i%5?0x306064:ivory);
  }
  m.surface([tier(8.982,.233),tier(8.982,3.301)],stone,5);
  for(const s of signs){
    for(let j=-8;j<=8;j++){
      m.box(8.893*s,1.107,j*1.161,.12,2.093,.812,ink,3);
      m.box(8.872*s,3.221,j*1.161,.152,.071,.917,steel);
    }
    m.box(9.271*s,4.513,0,1.048,.197,20.392,steel);
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    m.beam([6.18*Math.cos(a),.571,.831+6.628*Math.sin(a)],[9*Math.cos(a),3.451,.831+9.447*Math.sin(a)],.059,stone);
  }
  for(const s of signs){
    m.box(0,.234,10.462*s,18.694,2.264,.598,brick,5);
    bays(m,0,10.774*s,.641,18.173,1.438,19,s);
    m.box(0,2.481,10.462*s,19.387,.174,.731,sand);
  }
  m.box(0,2.42,-9.665,8.41,2.104,.427,ink,16);
  // Retracted panels expose the diamond and the end truss.
  for(let i=0;i<4;i++){
    const z=-10.304+1.777*i;
    const curve=(v:number)=>Array.from({length:33},(_,j)=>parkRoof(j/16-1,v));
    m.surface([curve(z),curve(z+1.772)],i%2?steel:0x6594a7,i%2?0:16,false);
    trace(m,curve(z),.094,marble,0,false);
  }
  trace(m,Array.from({length:33},(_,j)=>parkRoof(j/16-1,-3.178)),.117,marble,0,false);
  for(let i=-8;i<8;i++){
    const p=parkRoof(i/8,-3.136),q=parkRoof((i+1)/8,-3.136);
    const b:V=[p[0],p[1]-.732,p[2]];
    m.beam(p,b,.051,steel);
    m.beam(b,q,.058,marble);
    m.beam(b,[q[0],q[1]-.732,q[2]],.065,steel);
  }
}

// The theatre roof is a shallow saddle. Its eaves and facade share the
// same perimeter so columns and seasonal bulbs follow the undulations.
export function theatreRim(a:number,r=1):V{
  return [5.934*r*Math.cos(a),3.963+r*(.967*Math.cos(2*a)-.336*Math.sin(a)),5.468*r*Math.sin(a)];
}
export function lagosTheatre(m:DistrictModel){
  paving(m,14.072,14.207,false);
  const edge=(a:number,r:number,dy:number):V=>{
    const [x,y,z]=theatreRim(a,r);
    return [x,y+dy,z];
  };
  const skirt=(a:number):V=>[4.673*Math.cos(a),.821,4.286*Math.sin(a)];
  m.lathe(0,0,[[.227,5.734],[.681,5.734],[.751,5.478],[.834,5.47],[.834,0]],stone,5,64);
  m.surface([ring(72,skirt),ring(72,a=>edge(a,.933,-.479))],0x447682,16);
  m.surface([ring(72,a=>edge(a,.934,-.48)),ring(72,a=>edge(a,1,-.391)),ring(72,a=>theatreRim(a))],marble,5);
  m.surface([1,.78,.594,.431,.18,0].map(r=>ring(72,a=>edge(a,r,-.687*(1-r*r)))),0x537d81,2);
  for(let i=0;i<72;i++){
    const a=i*tau/72;
    m.beam(skirt(a),edge(a,.959,-.385),.058,ivory);
    if(i%3===0)trace(m,[1,.78,.594,.431,.18].map(r=>edge(a,r,.012-.687*(1-r*r))),.034,steel,0,false);
    m.beam(edge(a,1.002,-.364),edge(a+tau/72,1.002,-.364),.042,brass);
  }
  m.lathe(0,0,[[3.254,1.191],[3.657,1.195],[3.75,1.017],[3.812,0]],marble,5,32);
  steps(m,0,6.837,4.723,.856,9,.209);
  for(const s of signs){
    for(let j=-2;j<=2;j++){
      const a=.257*j;
      m.tree(s*6.271*Math.cos(a),.239,6.511*Math.sin(a),.481);
    }
    m.box(s*1.441,.83,4.607,.107,.943,.119,steel);
  }
  m.box(0,1.764,4.516,3.516,.107,1.441,ivory);
}

export function cardiffKeep(m:DistrictModel){
  // Keep the grassy mound inside the original moat. The central polygon
  // has an open court with a raised gatehouse on its south wall.
  // Broaden the lawn beside the gate. Ease the extra width back into
  // the bank, keeping the original moat outline and the stair profile.
  const bank=(y:number,r:number,extra=0)=>Array.from({length:48},(_,i):V=>{
    const a=tau*(i+.5)/48;
    const shoulder=Math.max(0,Math.min(1,(6-Math.abs(i-18))/3));
    const radius=r+extra*shoulder;
    return [radius*Math.cos(a),y,radius*Math.sin(a)];
  });
  m.surface([bank(-.744,3.54),bank(.157,3.538),bank(.581,3.114,.14),
    bank(1.278,2.451,.41),bank(1.278,0)],grass,4);
  const point=(j:number,y:number,r:number):V=>[r*Math.sin(tau*(j-.5)/12),y,r*Math.cos(tau*(j-.5)/12)];
  for(let i=1;i<12;i++){
    const h=2.734+.137*Math.sin(i*2);
    const section=(t:number)=>[point(t,1.249,2.191),point(t,h,2.117),point(t,h,1.824),point(t,1.249,1.803)];
    m.surface([section(i),section(i+1)],stone,5);
    for(let j=0;j<4;j++){
      const a=i+j/4;
      m.surface([a,a+.139].map(t=>[point(t,h-.063,2.114),point(t,h+.176,2.114),point(t,h+.176,1.874),point(t,h-.063,1.874)]),sand,5);
    }
    for(const j of [.25,.65])m.beam(point(i+j,1.874,2.116),point(i+j,2.433,2.087),.058,ink);
  }
  for(const s of signs){
    const x=s*.789;
    m.box(x,1.246,1.881,.654,2.211,.821,stone,5);
    m.box(x,2.413,2.308,.111,.514,.034,ink);
    m.box(x,3.341,1.881,.741,.139,.936,sand);
    battlements(m,x,1.881,3.46,.329,3);
    for(let j=0;j<3;j++)m.tree(2.512*s,.834,j*.761-.851,.439);
  }
  m.box(0,2.444,1.908,1.021,.631,.676,stone,5);
  arch(m,(u,v,q)=>[u,1.247+v,2.244+q],1.061,1.234,.688,ivory);
  // Follow the slope rather than burying the middle treads in the bank.
  for(let i=0;i<12;i++){
    const z=3.479-i*.114,y=Math.min(1.328,.322+.093*i);
    m.box(0,y-.129,z,.953,.129,.116,stone,5);
    for(const s of signs){
      m.box(s*.497,y-.162,z,.115,.231,.125,ivory);
      if(i%4===0)m.lamp(s*.497,y+.134,z,.051);
    }
  }
  m.box(-.791,3.489,1.811,.037,1.195,.043,steel);
  m.box(-.432,4.173,1.818,.693,.424,.039,marble);
  m.box(-.432,4.173,1.835,.695,.181,.039,grass);
  const flag=(x:number,y:number):V=>[-.77+.648*x,4.186+.389*y,1.864];
  const outline=[[.07,.63],[.193,.751],[.362,.656],[.471,.925],[.788,.821],[.633,.562],
    [.819,.428],[.971,.679],[.867,.296],[.706,.289],[.781,.107],[.588,.119],[.458,.337],
    [.281,.126],[.124,.124],[.285,.417],[.24,.571]].map(([x,y])=>flag(x,y));
  m.surface([outline,outline.map(()=>flag(.465,.483))],brick);
  m.surface([outline,outline.map(()=>flag(.465,.483))].map(r=>r.map(([x,y]):V=>[x,y,1.788])),brick);
}
