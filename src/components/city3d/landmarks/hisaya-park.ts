import {DistrictModel,signs,tau,type V} from './district-kit';
import {walkers} from './street-life';
import {trace} from './places';
import {cityHash} from '../city-data';

const silver=0xb4c0c4, truss=0x838f98, iron=0x435665;
export const towerProfile=[
  [.27,2.14],[1.62,1.87],[2.81,1.61],[3.92,1.34],[5.04,1.11],
  [6.17,.9],[7.32,.765],[8.68,.686],[10.03,.58],[11,.486],[11.92,.38],
  [12.76,.29],[13.51,.213],[14.22,.15],[14.81,.118],
];

export function hisayaPark(m:DistrictModel){
  // Hisaya-odori is a linear park. Keep the carriageways and the outer city blocks.
  m.box(0,-.09,1.81,9.43,.283,20.22,0xb2a695,8);
  for(const s of signs){
    m.box(s*3.29,.193,1.7,2.58,.042,20,0x748255);
    for(let i=0;i<17;i++){
      const z=-7.49+i*1.13;
      m.tree(s*(2.63+cityHash(i+25)*.32),.22,z,.37+.26*cityHash(i+12*s));
      if(i%3===0){
        m.box(s*2.22,.214,z,.09,.61,.09,iron);
        m.lamp(s*2.22,.864,z,.052);
        m.box(s*1.85,.24,z,.21,.088,.73,0x825336);
      }
    }
    // Timber fins, setback terraces and shopfronts along the two promenades.
    for(const z of [-5.65,1,6.08,10.14]){
      const h=z===1?1.21:.82,x=s*3.86;
      m.box(x,.22,z,1.46,h,3.35,0x405764,16);
      for(let j=0;j<=2;j++)m.box(x,.244+j*h/2,z,1.78,.06,3.54,0xbaa489);
      for(let j=0;j<15;j++)m.box(s*3.11,.26,z-1.54+.22*j,.126,h,.045,j%5?0x815b40:0xe5c098);
      m.box(s*3.04,.22+h*.47,z,.56,.045,3.55,0x554e44);
      m.box(x,.31+h,z,1.17,.06,2.74,0x74824c);
    }
    m.box(.94*s,.193,7.61,.12,.092,7.65,silver,22);
  }
  walkers(m,.2,[[-1.24,5.62,0xbd624e],[-1.41,5.57,0x354054],[1.24,8.07,0xddc592],[1.29,8.5,0x34364d],[-1.352,9.1,0x723640],[1.36,4.35,0x5c758d]]);
  m.box(0,.2,7.61,1.775,.053,7.65,0x347e89,27);
  for(let i=0;i<13;i++)for(const s of signs)m.orb(s*.939,.29,4.1+i*.58,.032,.031,0xffe6a9,1);
  m.box(0,.197,0,3.19,1.17,3.19,0x53616b,16);
  for(const y of [.24,.77,1.34])m.box(0,y,0,3.35,.077,3.35,silver,22);
  for(const s of signs)for(const t of signs)m.box(s*2.137,.19,t*2.137,.49,.39,.49,0x8e8a81,5);
  // Each section carries a pair of crossing diagonals. The lower legs flare
  // outward, leaving the ground-level hotel visible between the supports.
  for(let i=1;i<towerProfile.length;i++){
    const [y,r]=towerProfile[i-1],[h,d]=towerProfile[i];
    const corner=(j:number,k:number):V=>[Math.sign(Math.cos((j+.5)*tau/4))*(k?d:r),k?h:y,Math.sign(Math.sin((j+.5)*tau/4))*(k?d:r)];
    const b=i<=3?.058:i<9?.04:.022;
    for(let j=0;j<4;j++){
      m.beam(corner(j,0),corner(j,1),b*1.89,silver,22,b*1.54);
      m.beam(corner(j,1),corner(j+1,1),b,silver,22);
      if(i===8)continue;
      for(const k of [0,1])m.beam(corner(j,k),corner(j+1,1-k),b*.62,i%2?silver:truss,22);
      if(i<7){
        const a=corner(j,0),c=corner(j+1,0),v=corner(j,1),u=corner(j+1,1);
        m.beam([(a[0]+c[0])/2,y,(a[2]+c[2])/2],[(v[0]+u[0])/2,h,(v[2]+u[2])/2],b*.44,truss);
      }
    }
  }
  m.box(0,1.405,0,.41,7.45,.49,iron,16);
  for(const y of [3.12,6.11])m.box(0,y,0,2.48,.115,2.48,silver,22);
  m.box(0,8.63,0,1.96,1.23,1.96,0x476377,6);
  for(const [y,w,h] of [[8.59,2.03,.18],[9,2.26,.112],[9.46,2.25,.093],[9.94,2.14,.127]]){
    m.box(0,y,0,w,h,w,silver,22);
    m.box(0,y-.034,0,w+.01,.037,w+.01,0xffdd9e,10);
  }
  for(const s of signs)for(let j=-6;j<=6;j++){
    m.box(j*.164,8.74,s*1.013,.021,1.21,.052,silver,22);
    m.box(s*1.013,8.74,j*.164,.052,1.21,.021,silver,22);
  }
  for(let i=0;i<7;i++)m.lathe(0,0,[[14.8+i*.42,.123-i*.013],[15.22+i*.42,.118-i*.013]],i%2?0xab473b:silver,22);
  m.orb(0,17.82,0,.082,.093,0xd43e26,28);
  // Suspended water disc of Oasis 21 beyond the eastern avenue.
  const oval=(y:number,r:number):V[]=>Array.from({length:48},(_,i)=>[9.42+2.54*r*Math.cos(tau*i/48),y,14.42+4.86*r*Math.sin(tau*i/48)]);
  for(let i=0;i<6;i++){
    const p=oval(.02,.61)[8*i];
    for(const t of signs)m.beam(p,oval(1.66,.84)[(48+8*i+t*2)%48],.078,silver,22);
  }
  m.surface([oval(1.61,1),oval(1.79,1),oval(1.81,.87)],silver,22);
  m.surface([oval(1.77,.87),oval(1.77,0)],0x399eaa,7);
  trace(m,oval(1.81,.87),.035,0xd2f1f3,10);
  for(let i=0;i<24;i++)m.beam(oval(1.81,.87)[i*2],oval(1.79,1)[i*2],.022,iron);
}
