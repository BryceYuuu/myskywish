import {District} from './district';
import {type DistrictModel,ivory,wood,gold,cinnabar,signs} from './district-kit';
import type {SculptProps} from './kit';
import {cityHash} from '../city-data';
import {weldJoints} from './city-firs-weld';

export function palace(m:DistrictModel) {
  const first=m.xyz.length/3;
  const paving=0xc3a17d, red=0xb82e1d;
  m.box(0,-.2,0,81,.42,98,paving,8);
  // Perimeter and covered galleries around three courtyards.
  for(const s of signs) {
    for(let i=0;i<31;i++){
      m.tree(s*(11.55+cityHash(i)*2.3),.24,-39+i*2.57,.97+cityHash(i+2)*1.43);
      m.tree(s*(30.4+cityHash(i+5)*1.85),.24,-39+i*2.57,1.01+cityHash(i+2)*.8);
    }
    m.box(40*s,0,0,1.7,2.14,99,red);
    m.box(40*s,2.14,0,1.9,.24,99,gold,2);
    m.box(0,0,s*48,80,2.12,1.55,red);
    m.box(0,2.12,s*48,80,.27,1.8,gold,2);
    for(const z of [-48,48]) m.hall(39.7*s,2.3,z,3.8,3.6,1.6);
    for(const xx of [16,33]){
      m.box(xx*s,.22,0,.52,1.14,88,red);
      m.box(xx*s,1.36,0,.92,.21,88,gold,2);
    }
    for(let j=0;j<7;j++) {
      const z=-38+j*12;
      m.hall(24*s,.24,z,7.5+(j%3),4.1,1.36+.34*(j%2),j%3===1?0x367674:gold);
      for(const side of signs)m.hall((24+5.9*side)*s,.24,z+3.3,2.15,5.2,.92);
      m.hall(16*s,.24,z+2,1.8,8.4,1.08,0x995335);
      m.box(24*s,.23,z-4.35,16,.84,.34,cinnabar);
      for(let i=0;i<9;i++)m.tree(s*(34.7+cityHash(j*13+i)*4),.24,z-4+cityHash(i+j*9)*11,1.12+cityHash(i+j)*1.75);
      for(const side of signs) m.tree((24+side*3.4)*s,.22,z+4.5,1.36);
    }
    for(let i=0;i<35;i++)m.tree(s*(42+cityHash(i)*1.6),0,i*2.96-50,1.06+cityHash(i*3.17)*.87);
  }
  for(const z of [-39,-24,-8,21,39]) {
    for(const s of signs) {
      m.box(s*11,.22,z,11,.94,.67,red);
      m.roof(s*11,1.16,z,11.4,1.62,.68,gold,.08);
      m.hall(s*13,.24,z,3.2,2.8,1.34);
    }
  }
  function terrace(z:number,w:number,d:number,layers:number){
    for(let i=0;i<layers;i++){
      const y=.25+.48*i;
      m.box(0,y,z,w,.49,d,ivory,5);
      for(const s of signs){
        m.box(s*w/2,y+.51,z,.11,.23,d,ivory);
        for(const t of signs) m.box(s*(w/4+1.35),y+.51,z+t*d/2,w/2-2.7,.23,.105,ivory);
        for(let k=0;k<=16;k++)if(k<6||k>10)m.box(w*(k/16-.5),y+.52,z+s*d/2,.145,.41,.14,ivory);
      }
      w-=1.08; d-=1.08;
    }
    for(let i=0;i<layers*4;i++)m.box(0,.23,z+d*.5+layers*.54+1.37-i*.235,4.8,(i+1)*.121,.24,ivory);
  }
  m.box(0,.225,0,3.32,.024,95,0xe1c7a5,8);
  for(const [z,w,d,h,layers] of [[-40,9,4,2],[-31,7,4,1.85],[-23,11,5,2.3],[-12,11,5,2.47],[-3,5.4,4.2,2.1],[7,14.9,6.6,3.32,3],[22,11,4,2.15],[39,11,4,2.23]]){
    const steps=layers??1;
    terrace(z,w+5.7,d+3.66,steps);
    const y=.25+steps*.48;
    m.hall(0,y,z,w,d,h);
    if(w>=9){
      for(const side of signs){
        m.box(0,y+h*.85,z+side*d*.53,w*1.07,.29,.33,0x126260);
        m.box(0,y+h*.83,z+side*d*.54,w*1.08,.051,.33,gold,10);
        for(let i=-5;i<=5;i++){
          const x=i*w/10;
          m.lathe(x,z+side*d*.57,[[y,.15],[y+.23,.15],[y+.27,.11],[y+h*.84,.12]],0xd23419,0,8);
          m.box(x,y+h*.88,z+side*d*.59,.43,.33,.49,0x326458);
          m.box(x,y+h*.95,z+side*d*.59,.62,.12,.62,gold);
        }
        m.orb(side*(w+h*.45)*.234,y+h*2.47,z,.17,.32,gold,10);
      }
      m.box(0,y+h*1.38,z,w*.8,h*.35,d*.78,wood,3);
      m.crest(0,y+h*2.42,z,(w+h*.45)*.47,h*.48,gold);
      for(const side of signs){
        const front=z+side*d*.61;
        m.box(0,y+h*.82,front,w+.35,.23,.098,0x116b72,20);
        m.box(0,y+h*.66,front+side*.085,1.52,.68,.19,0x16344b,20);
        for(let i=-4;i<=4;i++){
          const x=i*w*.1;
          m.box(x,y+h*.63,front,.17,.21,.14,cinnabar);
          for(const s of signs)m.beam([x,y+h*.66,front],[x+s*.32,y+h*.81,front],.061,0x2b675d);
        }
      }
      m.roof(0,y+h*1.73,z,w+h*.45,d+h*.55,h*.74,gold,.53);
      if(steps===3){
        // Taihedian: a procession on each of the four upper hips. Interpolate
        // along the actual four roof chords so feet sit on the raised ridge.
        const rise=h*.74,halfW=(w+h*.45)*.5,halfD=(d+h*.55)*.5;
        const level=(v:number)=>.09+.86*v*v+.21*(1-v)**2;
        const joints=[0,.23,.51,.76,1];
        for(const sx of signs)for(const sz of signs)for(let j=0;j<10;j++){
          const t=.057+.052*j,i=joints.findIndex(v=>v>t);
          const lo=joints[i-1],hi=joints[i];
          const height=y+h*1.73+rise*(level(lo)+(level(hi)-level(lo))*(t-lo)/(hi-lo)+.032);
          const u=sx*halfW*(1-.53*t),v=z+sz*halfD*(1-t);
          const crest=j===0?.29:.165+.028*(j%3);
          const sections=signs.map(s=>{
            const edge=(out:number,dy:number)=>m.point([u+sx*(out+s*.044),height+dy,v+sz*(out-s*.044)],0xe39a31,0);
            const points=[edge(-.087,-.034),edge(.081,-.034),edge(.111,crest),edge(-.027,.12),edge(-.103,.176)];
            const [a,b,c,d,e]=points;
            m.ids.push(a,b,d,b,c,d,a,d,e);
            return points;
          });
          m.join(sections[0],sections[1]);
        }
      }
    }
    for(const side of signs) {
      m.orb(side*(w/2+1.16),y+.4,z+d*.5,.33,.42,0xaa7a39,0,8);
      m.lamp(side*(w/2+.62),y+.74,z+d*.57,.19);
    }
  }
  // Paired bronze incense burners and carved stair ramps on the main marble terrace.
  for(const s of signs){
    for(const t of signs){
      const x=s*(t<0?4.2:6.4),z=11.1;
      m.lathe(x,z,[[1.67,.32],[1.84,.32],[1.89,.19],[2.42,.14],[2.54,.37],[2.77,.37],[2.95,.42],[3.16,.07]],0x775238,0,10);
      m.lathe(x,z,[[2.83,.4],[2.87,.41]],gold,10,10);
      m.orb(x,3.18,z,.087,.13,gold,10,6,3);
    }
    for(let j=0;j<15;j++){
      m.box(.94*s,.49+j*.082,13.15-j*.14,.09,.084,.16,ivory);
    }
    m.beam([s*.85,.57,13.16],[s*.85,1.78,11.14],.051,gold);
  }
  // Golden Water River, with five small convex marble bridges.
  for(let i=-26;i<=26;i++){
    m.box(i*.53,.256,30+1.4*Math.cos(i*.15),.548,.032,1.81,0x197274,7);
  }
  for(const x of [-10,-5,0,5,10]) {
    const z=30+1.4*Math.cos(x*.15/.53);
    for(let j=-6;j<=6;j++){
      const h=.25+.31*(1-(j/6)**2);
      m.box(x,.27,z+j*.31,1.72,h-.16,.32,ivory);
      for(const s of signs){
        const a=x+s*.79;
        m.box(a,h,z+j*.31,.13,.44,.34,ivory);
        if(j%3===0){
          m.lathe(a,z+j*.31,[[h+.39,.119],[h+.51,.12],[h+.54,.083],[h+.62,.116],[h+.72,.027]],ivory,5,7);
        }
        if(j<6){
          const next=.25+.31*(1-((j+1)/6)**2);
          m.beam([a,h+.44,z+j*.31],[a,next+.44,z+(j+1)*.31],.054,ivory,5);
        }
      }
    }
  }
  // Jingshan rises behind the northern wall.
  m.orb(0,-.42,-70,19,6.8,0x526f3c,0,24,8);
  for(let j=0;j<330;j++) {
    const x=Math.sin(j*2.4)*Math.sqrt(j)*1.05,z=Math.cos(j*2.4)*Math.sqrt(j)*.77;
    m.tree(x,6.2*Math.sqrt(Math.max(0,1-(x*x+z*z)/361)),-70+z,.78+cityHash(j)*1.78);
  }
  m.hall(0,7.39,-70,5,4,2.38);
  weldJoints(m,first);
}
export default function Palace(props:SculptProps){return <District {...props} build={palace} span={154}/>;}
