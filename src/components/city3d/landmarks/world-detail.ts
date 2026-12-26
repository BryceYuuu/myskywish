import type {Terrain} from '../city-data';
import {signs,tau,type DistrictModel,type V} from './district-kit';
import {motifs} from './world-detail/motifs';
import {plots} from './world-detail/plots';
import {kiosk} from './world-detail/kiosks';

const ivory=0xf0e2bc,steel=0x4a5768,gold=0xe1aa55;
function anchored(m:DistrictModel,feature:string,a:number,b:number){
  switch(feature){
    // The bridge decks carry simulated traffic. Attach reflectors directly to
    // the cantilever brackets and pier caps rather than occupying any lane.
    case 'pylon':
      for(const end of signs)for(const side of signs){
        const x=side*1.98,z=end*12.6;
        for(let i=0;i<5;i++){
          const y=1.016+i*.428;
          m.box(x+.158*side,y,z,.253,.047,.61,a);
          m.box(x+.289*side,y,z,.022,.043,.588,b,17);
        }
        for(const s of signs)m.beam([x,.61,z+s*.65],[x+side*.247,1.141,z],.045,steel);
      }
      return true;
    case 'truss':
      for(const side of signs)for(let j=0;j<=5;j++){
        const x=side*.816,z=-11.35+j*4.54;
        // Two enamelled gussets and a brass-headed row of bolts at each bearing.
        m.surface([[-.189,.852],[0,1.231],[.189,.852]].map(([u,y]):V[]=>[
          [x+side*.071,y,z+u],[x+side*.071,.811,z+u]
        ]),a,0,false);
        for(let i=-1;i<=1;i++)m.orb(x+side*.089,.871,z+i*.116,.024,.027,b,10,5,2);
        m.box(side*1.06,.513,z,.231,.026,.509,gold,10);
      }
      return true;
    case 'wheel':
      for(const side of signs)for(const z of [-10,-7,7,10]){
        const x=side*1.774;
        const row=(t:number):V=>[x,1.678+.156*Math.sin(t*tau),z+.156*Math.cos(t*tau)];
        const hub:V=[x,1.678,z];
        m.beam([x,1.375,z],[x,1.526,z],.019,steel);
        for(let i=0;i<12;i++){
          m.beam(row(i/12),row((i+1)/12),.012,a,17);
          if(i%3===0)m.beam(hub,row(i/12),.009,b);
        }
        m.orb(...hub,.031,.031,gold,10,6,3);
      }
      return true;
    case 'quay':
      // The back of the warehouse has only a 3.4 m deep jetty, too narrow
      // for a shop. Recess a chain rail and mooring cleats into the masonry.
      for(let i=0;i<=18;i++){
        const x=(i-9)*.673;
        m.lathe(x,-3.34,[[.281,.069],[.34,.065],[.475,.033],[.52,.056],[.531,0]],a,0,6);
        if(i%3===0)m.lamp(x,.552,-3.34,.032);
        if(!i)continue;
        const at=(k:number):V=>[x-.673*k/4,.469-.089*Math.sin(k*Math.PI/4),-3.341];
        for(let j=0;j<4;j++)m.beam(at(j),at(j+1),.009,b);
      }
      return true;
    case 'court':
      // Heraldic shields hung from the existing gatehouse, clear of its arch.
      for(const side of signs){
        const x=side*.789;
        const row=(w:number,y:number):V[]=>[[x-w,y,2.307],[x,y,2.345],[x+w,y,2.307]];
        m.surface([row(.207,2.173),row(.172,1.877),row(.012,1.759)],a,0,false);
        m.beam([x,1.795,2.354],[x,2.165,2.354],.013,b);
        for(const s of signs)m.beam([x,2.015,2.349],[x+.183*s,2.069,2.317],.023,b);
        m.box(x,2.182,2.344,.479,.036,.057,gold,10);
        m.beam([x,2.268,2.29],[x,2.291,2.563],.018,steel);
        m.lamp(x,2.246,2.553,.056);
      }
      return true;
    case 'swan':
      for(const [x,z,s] of [[-3.972,2.263,1],[2.878,3.734,-1],[4.12,-1.52,1]]){
        // Swan pedal boats resting on the actual lake surface at 0.298.
        const hull=(y:number,r:number):V[]=>Array.from({length:12},(_,i)=>[x+.367*r*Math.cos(i*tau/12),y,z+.164*r*Math.sin(i*tau/12)]);
        m.surface([hull(.266,.84),hull(.38,1),hull(.382,.73),hull(.33,.6),hull(.33,0)],ivory);
        m.box(x,.321,z,.086,.087,.186,a);
        const neck:V[]=[[x+.217*s,.363,z],[x+.289*s,.443,z],[x+.249*s,.549,z],[x+.287*s,.614,z],[x+.35*s,.619,z]];
        for(let j=1;j<neck.length;j++)m.beam(neck[j-1],neck[j],j===1?.048:.028,ivory,0,.029);
        m.orb(...neck[4],.061,.048,ivory,0,7,4);
        m.beam([x+.384*s,.619,z],[x+.46*s,.6,z],.027,b,0,.011);
        for(const t of signs)m.orb(x+.363*s,.625,z+.048*t,.009,.009,steel,0,5,2);
      }
      return true;
    default:return false;
  }
}

/** The original landmark mesh is the support, including its own relief, yaw
 * and terrain attachment. Emit only vertex and lamp data for the active city. */
export function worldDetail(m:DistrictModel,id:string,_terrain:Terrain):void{
  const custom=motifs[id];
  if(!custom)return;
  const [sequence,a,b]=custom;
  if(anchored(m,sequence,a,b))return;
  const items=sequence.split(' ');
  for(const [i,[x,y,z,scale,q]] of plots[id].entries()){
    if(!items[i])break;
    const c=Math.cos(q*Math.PI/2)*scale,s=Math.sin(q*Math.PI/2)*scale;
    const start=m.xyz.length,lights=m.bulbs.length;
    kiosk(m,items[i],i===1?b:a,i===1?a:b);
    const place=(p:number[],offset:number)=>{
      for(let j=offset;j<p.length;j+=3){
        const u=p[j],v=p[j+2];
        p[j]=x+c*u+s*v;p[j+1]=y+p[j+1]*scale;p[j+2]=z-s*u+c*v;
      }
    };
    place(m.xyz,start);place(m.bulbs,lights);
  }
}
