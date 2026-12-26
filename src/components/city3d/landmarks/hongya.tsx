import {hongyaBay} from './hongya-layout';
import {District} from './district';
import {signs,wood,slate,gold, type DistrictModel, type V} from './district-kit';
import {cityHash as hash} from '../city-data';
import type {SculptProps} from './kit';

export function hongya(m:DistrictModel) {
  // A terraced riverfront rising from the quay up to the Yuzhong street grid.
  m.box(0,-.7,2,56,2.18,23,0x72594a,5);
  m.box(0,1.48,-8,56,.31,3.55,0x928174,8);
  for(let i=0;i<152;i++){
    const x=hash(i+1)*80-40;
    m.tree(x,1.26+hash(i)*3.6,11+hash(i*1.76)*9,2.15+hash(i*3.2)*2.16);
    if(Math.abs(x)>28)m.tree(x,0,hash(i*1.88)*14-6,1.96+hash(i*1.36)*2.45);
  }
  for(let j=0;j<4;j++){
    const z=-5+j*4.6,y=1.65+j*3.84;
    m.box(0,-.2,z+2,55.8,y+.3,5.3,0x5c4339,5);
    m.box(0,y,z,55.87,.27,5.51,0xaa7553);
    for(let i=0;i<10;i++) {
      const {x,h,front,stairs,width:bayWidth}=hongyaBay(j,i);
      if(stairs){
        for(let t=0;t<11;t++)m.box(x,y-3.91,front-2.42+t*.37,2.32, .44+t*.367,.4,0xbf9f80,5);
        m.tree(x-1.84,y,front,1.47);
        m.tree(x+1.62,y+.19,front+1.23,1.68);
        continue;
      }
      const tiers=(j===3&&i%3!==1)||i===4?2:1;
      for(let k=0;k<tiers;k++){
        const bottom=y+.24+h*k;
        const width=bayWidth-k*.46;
        m.hall(x,bottom,front+1.74,width,3.48,h*.79,slate,wood);
        m.box(x,bottom,front-.37,width+.49,.19,1.22,wood);
        m.box(x,bottom+.15,front-.96,width+.46,.12,.08,gold,10);
        m.box(x,bottom+.76,front-.96,width+.46,.081,.081,wood);
        m.box(x,bottom+h*.68,front-.23,width+.36,.22,.26,0x7b341d,20);
        for(const side of signs){
          const end=x+side*width*.47;
          m.beam([end,bottom-.88,front],[end,bottom+.13,front-1.01],.086,wood);
          m.beam([end,bottom+h*.47,front],[end,bottom+h*.75,front-.91],.068,gold);
          m.box(end,bottom+h*.69,front-.5,.41,.12,.85,wood);
          m.box(end,bottom+h*.75,front-.5,.56,.085,1.13,slate);
        }
        for(let p=0;p<10;p++) {
          const px=x+(p/9-.5)*(width+.31);
          m.box(px,bottom+.07,front-.96,.054,.72,.054,wood);
          if(p%3===0){
            m.box(px,bottom-2.84,front-.83,.117,2.96+h*.78,.13,wood);
            m.lamp(px,bottom+h*.7,front-1,.137);
          }
        }
      }
    }
  }
  for(let j=0;j<80;j++){
    const x=j*.692-27.21;
    m.box(x,1.81,-9.4,.092,.65,.094,0x5a3327);
    if(j%4===0){m.tree(x,1.67,-7.7,.84);m.lamp(x,2.65,-9.4,.18);}
  }
  // Covered timber galleries, suspended lantern clusters and cross-braced stilts by the quay.
  for(let i=0;i<12;i++){
    const x=(i-5.5)*4.47;
    for(const s of signs){
      m.beam([x+s*2.08,-.39,-10.63],[x+s*2.08,3.57,-10.63],.116,wood);
      m.beam([x+s*2.08,.04,-10.63],[x-s*2.08,1.59,-10.63],.067,wood);
      m.box(x+s*2.08,3.17,-10.63,.47,.15,.49,0x974933);
      m.lamp(x+s*1.67,2.92,-10.83,.162);
      m.lamp(x+s*1.67,2.54,-10.83,.12);
    }
    // Recessed shop windows behind the projecting boardwalk.
    m.box(x,1.72,-9.84,3.98,1.46,.18,0x9d4222,3);
    for(let j=-3;j<=3;j++)m.box(x+.54*j,1.71,-9.97,.079,1.47,.084,wood);
    for(const v of [1.83,2.68,3.04])m.box(x,v,-9.98,4.11,.078,.091,0x7b3824);
    m.box(x,1.55,-10.42,4.5,.18,1.63,wood);
    m.roof(x,3.39,-10.21,4.86,2.31,.64,slate,.15,6);
    m.box(x,1.89,-11.16,4.45,.06,.083,gold,10);
  }
  // Run the stone quay along the shopfronts at the same grade as the gallery
  // floors. The two ends turn back to meet the upper riverside path.
  m.box(0,-.7,-11.67,55.8,2.23,4.44,0x72594a,5);
  m.box(0,1.53,-12.56,55.8,.2,2.65,0x928174,8);
  for(const s of signs)m.box(s*27.365,1.53,-10.46,1.07,.2,1.55,0x928174,8);
  m.box(0,1.73,-13.78,55.8,.08,.21,0xb6a38a,5);
  m.box(0,2.05,-13.78,55.8,.047,.064,wood);
  for(let j=-12;j<=12;j++){
    const x=j*2.235;
    m.box(x,1.79,-13.78,.085,.32,.085,wood);
    if(j%4===0)m.lamp(x,2.17,-13.78,.095);
  }
  // Qiansimen: open diamond tower, fan of stays and a trussed double deck.
  const red=0xec502b;
  const cx=-31, cz=-41.6, deck=8.9;
  m.box(cx,deck-.76,cz,3.96,.91,103,0x544341);
  for(const s of signs){
    const x=cx+s*2.01;
    m.box(x,deck-.04,cz,.13,.14,103,red,10);
    m.box(x,deck-2.14,cz,.22,.28,103,red);
    m.box(cx+s*1.44,deck+.16,cz,.19,.11,103,0xe78b55,12);
    for(let j=0;j<52;j++) {
      const z=cz-51.5+j*1.98;
      m.beam([x,deck-(j%2?.13:2),z],[x,deck-(j%2?2:.13),z+1.98],.117,red);
    }
    for (const z of [cz-29,cz+24,cz+43]){
      m.box(x,-.42,z,.78,deck-1.52,1.4,0x816959);
      m.box(x,deck-3,z,1.02,.7,1.73,red);
    }
  }
  m.box(cx,-.75,cz,3.81,3.1,4,0x967863,5);
  for(const s of signs){
    const points:V[]=[[cx+s*.72,2.11,cz],[cx+s*3.27,8.73,cz],[cx+s*1.21,16.85,cz],[cx+s*.29,25.32,cz]];
    for(let i=0;i<3;i++){
      m.beam(points[i],points[i+1],.63-i*.104,red,0,.55-i*.085);
      const p=points[i],q=points[i+1];
      m.beam([p[0]-.41,p[1],p[2]],[q[0]-.41,q[1],q[2]],.086,0xff6a38,10);
    }
    for(const way of signs)for(let j=0;j<14;j++){
      m.beam([cx+s*.32,25-j*.65,cz],[cx+s*1.92,deck,cz+way*(43-j*2.53)],.039,0xffdfba,10);
    }
  }
}
function route(t:number,i:number):[number,number,number,number] {
  const a=t*.029+i*2.094;
  return [Math.cos(a)*43,.24,-24+Math.sin(a)*5,Math.atan2(-43*Math.sin(a),5*Math.cos(a))];
}
export default function Hongya(props:SculptProps){return <District {...props} build={hongya} span={204} route={route} count={3} scale={1.72}/>;}
