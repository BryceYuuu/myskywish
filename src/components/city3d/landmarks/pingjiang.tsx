import {refinements} from './street-details';
import {District} from './district';
import {type DistrictModel,signs,wood,slate,ivory} from './district-kit';
import type {SculptProps} from './kit';
import {cityHash as hash} from '../city-data';

export function canal(m:DistrictModel){
  refinements['cn-suzhou'](m);
  // The local axis follows the mapped canal. Widen the channel at model scale.
  m.box(0,-.13,0,10.8,.27,109,0x1e805e,7);
  for(const s of signs) {
    m.box(12.84*s,-.18,0,15.7,.92,109,0x908675,5);
    m.box(6.16*s,.74,0,2.44,.11,109,0xc2b59a,8);
    m.box(5*s,.82,0,.21,.17,109,0xccbfa4,5);
    for(let j=0;j<23;j++){
      const z=(j-11)*4.58;
      const h=1.59+hash(j+54*s)*2.02, w=3.78+hash(j*9+s)*1.61;
      const x=s*(7.17+w*.5+hash(j*2)*.44);
      const color=j%4===0?0xf5ecd6:0xfff6e1;
      if((j+s)%6!==1) {
        m.box(x,.84,z,w,h,4.52,color);
        for(const end of signs){
          m.box(x,.82,z+end*2.24,w+.35,h+.31,.15,color);
          m.box(x,.82+h+.31,z+end*2.24,w+.47,.11,.21,slate);
          m.box(x,.82+h+.42,z+end*2.24,w*.67,.23,.18,color);
          m.box(x,.82+h+.65,z+end*2.24,w*.7,.11,.21,slate);
          m.box(x,1.51,z+end*2.35,w*.49,.76,.09,wood,3);
        }
        m.roof(x,h+.84,z,w+.65,5,1.03,slate,.08);
        const front=x-s*w*.5;
        // Cantilevered carved window hoods over the central canal frontage.
        if(Math.abs(z)<25){
          for(const side of signs){
            m.beam([front,1.78,z+side*1.72],[front-s*.64,2.28,z+side*1.72],.054,wood);
            m.box(front-s*.46,2.23,z+side*1.72,.91,.12,.113,wood);
          }
          m.box(front-s*.68,2.27,z,.19,.16,3.93,0x63513b,20);
          for(let i=-5;i<=5;i++)m.box(front-s*.47,2.41,z+.34*i,.99,.066,.36,slate,2);
        }
        for(let floor=0;floor<(h>2.61?2:1);floor++){
          const y=1.11+floor*1.41;
          for(let k=-1;k<=1;k++){
            m.box(front-s*.026,y,z+k*1.23,.054,.92,.84,wood,3);
            for(const t of signs)m.box(front-s*.067,y,z+k*1.23+t*.43,.09,1,.047,wood);
          }
          m.box(front-s*.088,y-.09,z,.22,.13,4.38,wood);
          if(!floor&&h>2.61) m.box(front-s*.25,y+1.09,z,.67,.11,4.46,slate);
        }
        for(const t of signs){
          m.box(front-s*.06,.78,z+t*2.12,.17,h,.14,wood);
          m.lamp(front-s*.36,1.99,z+t*1.62,.158);
        }
      }else{
        m.box(x,.8,z,w,.75,4.46,ivory);
        m.tree(x,.8,z,2.27);
      }
      m.box(s*16,.72,z,5,h+1.42,4.46,color);
      m.roof(s*16,h+2.14,z,5.68,4.85,1.15,0x2a3541,.16,4);
      m.tree(s*12.94,.68,z+1.06,1+hash(j*3.15)*1.3);
      if((j+(s>0?0:1))%4===0 && Math.abs(z)>3){
        m.willow(5.61*s,.68,z,1.8+.35*hash(j+s));
      } else if (j%3===2 || j===12) {
        m.blossom(5.81*s,.82,z,1.06);
      }
    }
    for(let j=-54;j<=54;j+=1.6) m.box(5.15*s,.81,j,.17,.56,.18,0x827565);
  }
  // Mooring steps, bollards and low timber awnings on alternating banks.
  for(const s of signs) for(const z of [-36,-11,14,41]){
    for(let j=0;j<5;j++)m.box(s*(3.53+.28*j),.13,z,.29,.14+j*.137,2.64,0xac9b80,5);
    for(const t of signs){
      const p=z+t*1.41;
      m.lathe(s*3.64,p,[[.08,.103],[.81,.101],[.89,.13],[.95,.13],[.96,0]],wood,0,7);
      m.beam([s*4.88,.84,p],[s*5.83,2.48,p],.058,wood);
      m.beam([s*5.83,2.48,p],[s*7.32,2.91,p],.058,wood);
      m.lamp(s*5.84,2.25,p,.11);
    }
    m.surface([[[s*5.62,2.45,z-1.63],[s*5.62,2.45,z+1.63]],[[s*7.36,2.98,z-1.63],[s*7.36,2.98,z+1.63]]],0x6b8782,2,false);
  }
  for(const z of [-48,-24,0,30]) m.bridge(z,6.62,1.12,.74,1.52);
}
function route(t:number,i:number):[number,number,number,number]{
  const a=t*.12+i*3+2.04;
  return [Math.sin(a)*1.48,.23,(i?-12:9)+Math.cos(a)*5.3,Math.atan2(1.48*Math.cos(a),-5.3*Math.sin(a))];
}
export default function Pingjiang(props:SculptProps){return <District {...props} build={canal} span={116} route={route} count={2} scale={.94}/>;}
