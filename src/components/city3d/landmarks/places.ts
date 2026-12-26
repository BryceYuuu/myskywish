import {DistrictModel,signs,ivory,tau, type V} from './district-kit';
import {cityHash} from '../city-data';

export const stone=0xb1a998, brass=0xd4a352, steel=0x9bb5c5, ice=0x84cfff;
export type Study=(m:DistrictModel)=>void;
export function trace(m:DistrictModel,row:V[],width:number,color:number,kind=0,closed=true){
  for(let i=closed?0:1;i<row.length;i++)m.beam(row[(i+row.length-1)%row.length],row[i],width,color,kind);
}
export function steps(m:DistrictModel,x:number,z:number,width:number,height:number,n:number,depth=.25){
  for(let i=0;i<n;i++)m.box(x,0,z-i*depth,width,height*(i+1)/n,depth+.005,ivory,5);
  for(const s of signs){
    const a=x+s*width*.5;
    m.beam([a,.28,z],[a,height+.29,z-n*depth],.085,ivory);
    for(let i=0;i<=n;i+=2)m.box(a,height*i/n,z-i*depth,.14,.46,.14,ivory);
  }
}

// Circular inlaid paving with a raised rim, paired lamp standards and a clear front approach.
export function plaza(m:DistrictModel,r:number,trees=true) {
  m.lathe(0,0,[[-1.8,r],[.18,r],[.22,r-.14],[.22,0]],stone,8,48);
  for(const radius of [.62,.78,.95]){
    const a=r*radius;
    m.lathe(0,0,[[.24,a],[.24,a+.074]],brass,10,48);
  }
  for(let i=0;i<32;i++) {
    const a=i*tau/32,x=Math.cos(a),z=Math.sin(a);
    m.beam([x*r*.45,.23,z*r*.45],[x*r*.95,.23,z*r*.95],.027,ivory);
    if(i%2 || (z>.8 && Math.abs(x)<.38))continue;
    m.lathe(x*r*.91,z*r*.91,[[.22,.1],[.37,.1],[.44,.046],[1.26,.032]],0x3c4350,0,6);
    m.lamp(x*r*.91,1.29,z*r*.91,.112);
    if(trees && z<.62){
      const tx=x*r*.97,tz=z*r*.97;
      m.lathe(tx,tz,[[.23,.81],[.49,.86],[.5,.01]],0x646557,5,10);
      m.tree(tx,.48,tz,.75+cityHash(i+7)*.69);
    }
  }
}
