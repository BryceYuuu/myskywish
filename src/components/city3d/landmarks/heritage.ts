import {DistrictModel,ivory,cinnabar,wood,slate,signs,tau,gold,type V} from './district-kit';
import {plaza,steps,trace,brass,stone} from './places';
import {cityHash} from '../city-data';

import {changanCorners} from './eastern-details';

const jade=0x226458,red=0x972922,ochre=0xc47928;

// Painted lintels, bracket clusters and a projecting gallery on the two long elevations.
export function gallery(m:DistrictModel,x:number,y:number,z:number,w:number,d:number,h:number,n:number){
  for(const side of signs){
    const front=z+side*d*.53;
    // Side galleries return around each corner, visible in oblique and orbit views.
    const edge=x+side*w*.539;
    m.box(edge,y+.085,z,.62,.088,d*1.18,wood);
    m.box(edge+side*.23,y+.42,z,.071,.066,d*1.18,red);
    m.box(edge,y+h*.81,z,.28,.14,d*1.1,jade,20);
    for(let k=-3;k<=3;k++){
      const a=z+k*d*.17;
      m.box(edge,y,a,.103,h*.86,.102,red);
      m.box(edge,y+h*.72,a,.34,.105,.27,jade);
      m.box(edge+side*.23,y+.13,a,.05,.33,.051,brass);
    }
    m.box(x,y+h*.81,front,w+.19,.16,.21,jade,20);
    m.box(x,y+h*.9,front,w+.24,.046,.26,brass,10);
    m.box(x,y+.075,front+side*.19,w+.23,.105,.65,wood);
    m.box(x,y+.42,front+side*.44,w+.16,.059,.082,red);
    for(let j=0;j<=n;j++){
      const px=x+w*(j/n-.5);
      m.lathe(px,front,[[y,.079],[y+.15,.089],[y+.16,.059],[y+h*.87,.055]],cinnabar,0,8);
      m.box(px,y+h*.74,front,.21,.113,.28,jade);
      m.box(px,y+h*.83,front,.34,.079,.37,brass);
      m.box(px,y+.08,front+side*.44,.071,.43,.07,red);
      if(j<n){
        const mid=px+w/n*.5;
        m.box(mid,y+.08,front+side*.44,.034,.31,.04,ivory);
        for(const sign of signs){
          const edge=px+w/n*(sign<0?.04:.96);
          m.beam([edge,y+h*.56,front],[mid,y+h*.81,front],.043,jade);
          m.beam([mid,y+.36,front+side*.44],[edge,y+.16,front+side*.44],.024,wood);
        }
        if(j%2===0){
          m.beam([mid,y+h*.84,front+side*.27],[mid,y+h*.66,front+side*.27],.018,brass);
          m.orb(mid,y+h*.59,front+side*.27,.094,.129,0xee5d24,1,8);
        }
      }
    }
  }
}

export function terrace(m:DistrictModel,w:number,d:number,h:number,levels:number){
  for(let i=0;i<levels;i++) {
    const y=i*h/levels,k=1-i*.062;
    m.box(0,y-.29,0,w*k,h/levels+.25,d*k,stone,5);
    m.box(0,y+h/levels-.12,0,w*k+.14,.17,d*k+.16,ivory);
    for(const s of signs){
      for(let j=-8;j<=8;j++){
        if(Math.abs(j)>1)m.box(j*w*k/16,y+h/levels,s*d*k*.5,.09,.31,.09,ivory);
        m.box(s*w*k*.5,y+h/levels,j*d*k/16,.09,.31,.09,ivory);
      }
      m.box(s*w*k*.5,y+h/levels+.21,0,.073,.066,d*k,ivory);
      for(const a of signs)m.box(s*(w*k*.25+.73),y+h/levels+.21,a*d*k*.5,w*k*.5-1.46,.066,.075,ivory);
    }
  }
  steps(m,0,d*.5+h*1.1,2.83,h,12,h*.15);
}

export function yellowCrane(m:DistrictModel){
  // Five flared roofs, with the long ridge of the top hall running east–west.
  plaza(m,10.3);
  terrace(m,10.3,8.61,1.09,2);
  for(let i=0;i<5;i++){
    const y=1.09+i*1.54,w=6.29-i*.56,d=w*.85;
    m.box(0,y,0,w,1.6,d,wood,3);
    gallery(m,0,y,0,w,d,1.24,8);
    for(const t of signs){
      const front=t*(d*.5+1.15);
      for(let k=-12;k<=12;k++){
        const a=k/12, x=(w+2.29)*.5*a, h=i===4?1.54:.85;
        const lip=y+1.21+h*(.09+.21*a**6);
        m.beam([x,lip,front],[x,lip-.012,front+t*.085],.05,ochre);
        m.beam([x,lip-.012,front+t*.085],[x,lip-.041,front+t*.106],.041,brass,10);
      }
    }
    if(i===4)m.crest(0,y+2.65,0,(w+2.29)*.42,.97,ochre);
    for(const s of signs){
      m.box(0,y+.75,s*d*.55,1.21,.51,.16,0x185465,20);
      m.box(0,y+.98,s*d*.55,1.38,.065,.22,brass,10);
      for(let j=-4;j<=4;j++){
        const x=j*w/8;
        m.beam([x,y+.96,s*d*.535],[x,y+1.25,s*(d*.5+.91)],.069,red);
        m.box(x,y+1.13,s*(d*.5+.64),.34,.088,.51,jade,20);
      }
    }
    m.roof(0,y+1.21,0,w+2.29,d+2.32,i===4?1.54:.85,ochre,i===4?.58:.78,12);
    for(const s of signs)for(const t of signs) {
      const a:V=[s*(w*.5+1.14),y+1.56,t*(d*.5+1.16)];
      m.beam([s*w*.5,y+.93,t*d*.5],a,.058,jade);
      m.beam(a,[a[0]+s*.23,a[1]+.32,a[2]+t*.23],.047,brass,10);
      m.lamp(a[0],a[1]-.13,a[2],.096);
    }
  }
  for(const s of signs){
    m.hall(7.14*s,.27,-1.43,2.45,2.49,1.36,gold,red);
    for(let j=0;j<11;j++)m.tree(s*(6.3+cityHash(j)*2.7),.21,j-6,1.02+cityHash(j+8)*.98);
  }
}

export function tengwang(m:DistrictModel){
  terrace(m,17,10.51,1.95,2);
  // Join both pavilions to the main stair at the foot of the lantern posts.
  // The outer edge of the forecourt slopes down to the street.
  m.box(0,-.12,6.59,20.4,.37,2.78,0xb2a490,8);
  const approach=signs.map((s):V[]=>[
    [s*10.2,.25,7.98],[s*10.2,.01,9.36],[s*10.2,-.12,9.36],[s*10.2,-.12,7.98],
  ]);
  m.surface(approach,0xb2a490,8);
  for(const [a,b,c,d] of approach)m.surface([[a,b],[d,c]],0xb2a490,8,false);
  for(const s of signs){
    m.box(s*9.38,-.12,3.42,1.64,.37,3.56,0xb2a490,8);
    m.box(s*1.63,.25,6.59,.089,.012,2.78,stone,5);
    m.box(0,.25,6.59+s*1.23,20.4,.012,.078,stone,5);
  }
  // Two side pavilions and covered corridors flank the double-eaved main hall.
  for(const s of signs){
    m.hall(s*9.51,.26,0,3.74,3.41,2.56,jade,red);
    m.roof(s*9.51,2.34,0,5.2,4.66,.87,jade);
    m.box(s*6.04,1.93,0,4.5,.82,1.83,wood,3);
    m.roof(s*6.04,2.74,0,5.16,2.47,.82,jade,.12);
    for(let j=0;j<9;j++)m.tree(s*(9.8+cityHash(j)*1.78),0,j-5,1.1+.62*cityHash(j+23));
    for(let i=0;i<4;i++)m.box(s*(2.5+1.48*i),.05,5.28,.55,1.68,.05,0x35262a);
  }
  for(let i=0;i<3;i++){
    const w=8.46-i*1.28,y=1.96+i*2.12;
    m.box(0,y,0,w,2.17,w*.71,red,3);
    gallery(m,0,y,0,w,w*.71,1.66,10);
    if(i===2)m.crest(0,y+3.57,0,(w+1.13)*.4,.89,jade);
    for(const s of signs){
      for(const t of signs){
        const x=s*(w*.5+.92),z=t*(w*.355+.98);
        m.beam([x,y+1.82,z],[x,y+1.32,z],.016,brass);
        m.orb(x,y+1.23,z,.099,.149,red,1);
        m.beam([x,y+1.81,z],[x+s*.24,y+2.18,z+t*.24],.065,jade);
      }
    }
    m.roof(0,y+1.54,0,w+2.11,w*.71+2.2,1.03,jade,.54,14);
    m.roof(0,y+2,0,w+1.13,w*.71+1.15,i===2?1.68:.72,0x1f535e,.6,14);
    for(const s of signs)m.box(0,y+1.39,s*w*.39,1.45,.54,.083,0x174143);
  }
  m.lathe(0,0,[[9.65,.18],[10.24,.036]],brass,10);
}

export function bellTower(m:DistrictModel){
  changanCorners(m);
  plaza(m,11,false);
  // Masonry corner piers around four vaulted, open passages.
  for(const a of signs)for(const b of signs)m.box(a*1.86,.19,b*1.86,2.28,1.85,2.28,0x756965,5);
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    const arc=(r:number,d:number)=>Array.from({length:19},(_,j):V=>{
      const x=r*Math.cos(j*Math.PI/18);
      return [x*Math.cos(a)+d*Math.sin(a),1.12+r*Math.sin(j*Math.PI/18),-x*Math.sin(a)+d*Math.cos(a)];
    });
    m.surface([arc(.72,.71),arc(.72,3.02),arc(.92,3.03)],stone,5,false);
    trace(m,arc(.82,3.05),.032,brass,10,false);
    const inner=arc(.723,3.05),outer=arc(.917,3.055);
    for(let j=1;j<18;j++)m.beam(inner[j],outer[j],.016,wood);
    m.beam([3.07*Math.sin(a)-3*Math.cos(a),2.53,3.07*Math.cos(a)+3*Math.sin(a)],
      [3.07*Math.sin(a)+3*Math.cos(a),2.53,3.07*Math.cos(a)-3*Math.sin(a)],.049,ivory);
    for(let j=-7;j<=7;j++)m.box(3.07*Math.sin(a)+j*.43*Math.cos(a),2.12,3.07*Math.cos(a)-j*.43*Math.sin(a),.093,.41,.09,ivory);
  }
  m.box(0,1.92,0,6.37,.31,6.37,stone,5);
  for(let i=0;i<2;i++){
    const y=2.23+i*1.39,w=4.58-i*.81;
    m.box(0,y,0,w,1.45,w,red,3);
    gallery(m,0,y,0,w,w,1.23,6);
    m.roof(0,y+1.17,0,w+1.88,w+1.88,.83,jade,.68,12);
  }
  m.roof(0,5.21,0,4.69,4.69,1.67,jade,.99,14);
  for(const s of signs)for(const t of signs){
    m.beam([s*2.35,5.68,t*2.35],[s*2.44,5.91,t*2.44],.046,brass,10);
    m.orb(s*2.35,5.42,t*2.35,.071,.121,brass,10);
  }
  m.lathe(-2.53,0,[[2.63,.33],[2.71,.29],[3.08,.22],[3.22,.089]],0xaa763c,15,16);
  m.lathe(0,0,[[6.71,.29],[7.06,.13],[7.53,.026]],gold,10);
  for(const r of [5.14,6.46,7.84,9.43])m.lathe(0,0,[[.27,r],[.27,r+1.19]],slate,0,64);
  for(let j=0;j<72;j++){
    const a=j*tau/72;
    for(const r of [6.41,7.76,9.31])m.beam([Math.sin(a)*r,.28,Math.cos(a)*r],[Math.sin(a+.048)*r,.28,Math.cos(a+.048)*r],.029,ivory);
    if(j%3===0)m.tree(Math.sin(a)*4.74,.27,Math.cos(a)*4.74,.39);
  }
}

export function tianxin(m:DistrictModel){
  // Follow the foot of the rampart. The curved walk widens below the
  // central hall and its outer verge runs down into the park on both ends.
  const walk=Array.from({length:25},(_,i)=>{
    const x=(i-12)*.88,wall=.012*x*x,fall=Math.max(0,Math.abs(x)-7.92);
    const edge=wall+4.57-.34*fall;
    const y=.36-.18*fall-(x<0?Math.max(0,-x-4)*.067:0);
    return {x,wall,edge,y};
  });
  m.surface(walk.map(({x,wall,edge,y})=>[[x,y,wall+2.19],[x,y,edge]]),stone,8,false);
  m.surface(walk.map(({x,edge,y})=>[[x,y,edge],[x,y,edge+.12],[x,y-.09,edge+.16]]),0x8a7f70,5,false);
  m.surface(walk.map(({x,edge,y})=>[[x,y-.09,edge+.16],[x,y-.63,edge+1.35]]),0x59704d,4,false);
  for(let j=-30;j<=30;j++){
    const x=j*.44,z=.012*x*x;
    m.box(x,-2.6,z,.46,5.01,4.89,0x7b6756,5);
    m.box(x,2.39,z+2.35,.46,.38,.26,stone);
    if(j%2===0)m.box(x,2.74,z+2.35,.38,.37,.26,stone);
    if(j%4===0)m.lamp(x,2.65,z+2.53);
    if(j%3===0)m.tree(x,.16,z-3.14,1.76+cityHash(x)*1.66);
  }
  for(const s of signs){
    m.hall(8.28*s,2.41,.77,3.5,3.1,1.68,slate,wood);
    m.hall(8.28*s,4.15,.77,2.4,2.1,.89,slate,red);
    m.hall(4.9*s,2.41,.6,3.13,1.62,1.06,slate,red);
    for(let j=0;j<13;j++)m.tree((9+4*cityHash(j))*s,-.19,4.6+cityHash(j+4)*3,1.34+cityHash(j+9));
  }
  for(let i=0;i<3;i++){
    const w=6.6-.96*i,y=2.4+i*1.46;
    m.hall(0,y,0,w,3.61-.55*i,1.51,slate,wood);
    gallery(m,0,y,0,w,3.61-.55*i,1.37,8);
    if(i===2)m.crest(0,y+2.44,0,(w+1.42)*.49,.91,slate);
    for(const s of signs){
      if(i===2)m.crest(8.28*s,5.56,.77,1.63,.62,slate);
      m.box(0,y+1.06,s*(2.03-.27*i),1.61,.42,.18,0x155c5a,20);
    }
  }
}

export function gates(m:DistrictModel){
  m.box(0,-.49,0,23,.81,14,stone,8);
  for(const s of signs){
    const cx=4.15*s;
    const tile=s>0?gold:jade;
    for(const t of signs){
      for(const sx of signs){
        const x=cx+sx*1.69;
        m.box(x,1.84,t*.22,1.39,.09,.14,jade,20);
        for(let j=-2;j<=2;j++){
          m.box(x+.23*j,1.89,t*.22,.074,.28,.11,brass);
        }
      }
      m.box(cx,2.17,t*.22,5.68,.16,.14,brass,10);
      m.box(cx,2.36,t*.19,5.6,.21,.23,red);
      for(let j=-10;j<=10;j++){
        m.box(cx+j*.26,2.51,t*.19,.077,.38,.14,brass);
        if(Math.abs(j)<4)m.box(cx+j*.26,2.88,t*.19,.109,.36,.16,j%2?jade:red);
      }
    }
    for(const j of [-3,-1,1,3]){
      const x=cx+j*.87;
      m.box(x,.32,0,.52,.42,.61,stone,5);
      m.lathe(x,0,[[.71,.21],[.83,.22],[.93,.14],[3.08,.135]],cinnabar);
      for(const t of signs)m.beam([x,.49,t*.86],[x,1.67,t*.13],.087,stone);
    }
    for(let i=-1;i<=1;i++){
      const x=cx+i*1.74,y=i===0?3.37:2.51;
      for(const t of signs){
        m.beam([x+t*.84,y-.54,0],[x+t*.43,y-.22,0],.085,red);
        m.orb(x+t*.68,y-.64,.23,.098,.14,0xe83915,1);
      }
      m.box(x,y-.36,0,1.93,.46,.34,red);
      m.box(x,y-.31,.19,1.24,.31,.073,0x173559,20);
      for(const side of signs){
        m.box(x,y+side*.17-.16,.23,1.32,.058,.06,brass,10);
        m.box(x+side*.64,y-.33,.23,.052,.38,.06,brass);
        m.beam([x+side*.72,y-.42,.08],[x+side*.39,y-.83,.08],.053,jade);
        m.beam([x+side*.39,y-.83,.08],[x+side*.16,y-.42,.08],.035,brass);
      }
      if(i===0)m.crest(x,y+1.19,0,.99,.49,tile);
      for(let j=-3;j<=3;j++)m.box(x+j*.24,y+.06,0,.11,.28,.78,j%2?jade:brass);
      m.roof(x,y+.21,0,2.52,1.72,.76,tile,.45);
      if(i===0)m.roof(x,y+.69,0,2.05,1.36,.53,tile,.52);
    }
    for(let j=-4;j<=4;j++){
      m.hall(9.49*s,.32,j*1.52,2.9,1.49,1.54+.21*(j%3),slate,wood);
      m.tree(s*(7.8+cityHash(j)*.41),.32,j*1.51,.68+cityHash(j+7));
      m.lamp(s*7.44,1.29,j*1.55);
    }
  }
  for(let i=-12;i<=12;i++){
    for(const s of signs)m.lamp(i*.56,4.77-.74*Math.cos(i*.13),4.37*s,.072);
    if(i===-12 || i===12)for(const s of signs)m.box(i*.56,.34,4.37*s,.084,4.52,.084,wood);
    if(i<12)for(const s of signs)m.beam([i*.56,4.88-.74*Math.cos(i*.13),4.37*s],[(i+1)*.56,4.88-.74*Math.cos((i+1)*.13),4.37*s],.021,wood);
  }
  for(let i=-4;i<=4;i++)m.box(i*1.78,.325,0,.052,.016,14,ivory);
}

export function sophia(m:DistrictModel){
  plaza(m,10.41);
  const patina=0x286657,brick=0xa24932;
  const cupola=(x:number,y:number,z:number,r:number)=>{
    m.lathe(x,z,[[y-.41,r],[y,r],[y+.26*r,r*1.12],[y+.39*r,r],[y+1.01*r,r],[y+1.14*r,1.12*r]],brick,14,16);
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
      const frame=(t:number,h:number):V=>[xx-t*r*Math.sin(a),y+h*r,zz+t*r*Math.cos(a)];
      if(r>1.){
        for(const h of [.32,.83])m.beam(frame(-.146,h),frame(.146,h),.046,brass);
        m.beam(frame(-.16,.27),frame(-.16,.86),.049,ivory);
        m.beam(frame(-.16,.86),frame(0,1.02),.053,ivory);
        m.beam(frame(0,1.02),frame(.16,.86),.053,ivory);
      }
      m.beam([x+Math.cos(a)*r,y+.27*r,z+Math.sin(a)*r],[x+Math.cos(a)*r,y+1.06*r,z+Math.sin(a)*r],.073*r,ivory,i%2?1:0);
    }
    const curve=[[1.1,1.14],[1.36,.88],[1.69,.81],[2.02,.93],[2.37,.86],[2.72,.59],[3.16,.18],[3.36,0]];
    m.lathe(x,z,curve.map(([h,w])=>[y+h*r,w*r]),patina,15,32);
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      trace(m,curve.map(([h,w]):V=>[x+w*r*Math.cos(a),y+h*r,z+w*r*Math.sin(a)]),.022*r,0x93b591,0,false);
    }
    const tip=y+3.34*r;
    m.orb(x,tip,z,.13*r,.15*r,gold,10);
    m.beam([x,tip,z],[x,tip+.84*r,z],.036*r,brass,10);
    m.beam([x-.22*r,tip+.56*r,z],[x+.22*r,tip+.56*r,z],.031*r,brass,10);
  };
  m.box(0,.22,0,4.6,3.06,4.6,brick,14);
  for(let i=0;i<4;i++){
    const angle=i*tau/4;
    const pt=(x:number,y:number,z:number):V=>[x*Math.cos(angle)+z*Math.sin(angle),y,z*Math.cos(angle)-x*Math.sin(angle)];
    const arch=(r:number,z:number)=>Array.from({length:25},(_,k)=>pt(r*Math.cos(k*tau/48),2.24+r*Math.sin(k*tau/48),z));
    m.surface([arch(1.41,.8),arch(1.41,3.84),arch(0,3.84)],brick,14,false);
    m.surface([arch(1.51,1),arch(1.51,3.96)],patina,15,false);
    for(let j=0;j<7;j++)trace(m,arch(1.525,2.25+.26*j),.025,0x69997c,0,false);
    for(const side of signs){
      for(let j=0;j<10;j++){
        const point=pt(1.45*side,.4+j*.19,3.76);
        m.box(...point,.249,.123,.32,j%3===1?ivory:0xb95943,14);
      }
    }
    for(const r of [1.39,1.21,.9])trace(m,arch(r,3.88),.058,ivory,0,false);
    // Stone voussoirs and a radial stained glass fanlight over each portal.
    const outside=arch(1.41,3.917), inside=arch(1.22,3.917);
    for(let j=1;j<24;j++)m.beam(outside[j],inside[j],.024,ivory);
    const glass=arch(.858,3.942);
    for(let j=0;j<12;j++){
      const c=pt(0,2.24,3.942);
      m.surface([[c,c],[glass[j*2],glass[j*2+1]],[glass[j*2+2],glass[j*2+2]]],
        [0xd98239,0x267494,0x943a24][j%3],21,false);
      m.beam(c,glass[j*2],.031,wood);
    }
    trace(m,arch(.48,3.959),.032,brass,0,false);
    for(const s of signs){
      m.beam(pt(s*1.33,.31,3.96),pt(s*1.33,2.26,3.96),.114,ivory);
      for(const y of [.48,2.14,2.28])m.beam(pt(s*1.33,y,3.96),pt(s*1.33,y+.073,3.96),.151,brass);
    }
    const [x,,z]=pt(0,0,2.64);
    m.box(x,.22,z,i%2?2.41:2.83,2.06,i%2?2.83:2.41,brick,14);
    for(let j=-2;j<=2;j++)m.beam(pt(j*.37,.51,3.89),pt(j*.37,2.76-.19*Math.abs(j),3.89),.115,wood,3);
    // Glazed lancets on the exposed brick returns, with recessed bronze mullions.
    for(const side of signs) {
      const col=side*1.86;
      const edge=(t:number):V=>pt(col+.245*Math.cos(t),1.78+.37*Math.sin(t),2.33);
      const row=[pt(col-.245,.69,2.33),...Array.from({length:11},(_,n)=>edge(Math.PI*(1-n/10))),pt(col+.245,.69,2.33)];
      m.surface([row,row.map(()=>pt(col,1.31,2.33))],0xf49b48,21,false);
      trace(m,row,.045,ivory,0,false);
      m.beam(pt(col,.69,2.36),pt(col,2.1,2.36),.032,wood);
      for(const h of [.65,1.41,1.78])m.beam(pt(col-.29,h,2.36),pt(col+.29,h,2.36),.031,wood);
    }
    for(const h of [.39,2.33,2.46])m.beam(pt(-2.31,h,2.32),pt(2.31,h,2.32),.042,ivory);
    for(const side of signs){
      const l=side*1.64;
      m.beam(pt(l,.27,4.31),pt(l,1.67,4.31),.046,0x392e29);
      m.lamp(...pt(l,1.71,4.31),.133);
      m.beam(pt(l,1.85,4.31),pt(l,2.01,4.31),.14,0x403834,0,.016);
    }
    const [a,,b]=pt(1.91,0,1.91);
    cupola(a,2.54,b,.48);
  }
  cupola(0,3.48,0,1.39);
  steps(m,0,4.82,2.44,.31,5,.18);
  for(const s of signs)for(let j=0;j<9;j++)m.tree(s*6.73,.22,j*1.5-6,1.02+.66*cityHash(j));
}

export function potala(m:DistrictModel){
  // Stepped outer walls, battered white wings and the red palace high on the hill.
  m.lathe(0,0,[[-11,22],[-6,19.6],[-2,16.1],[.24,11.1],[.3,0]],0x665641,5,28);
  function block(x:number,z:number,w:number,d:number,y:number,h:number,wall:number){
    const row=(level:number,a:number):V[]=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+s*(w/2+a),level,z+t*(d/2+a)]);
    m.surface([row(y,.54),row(y+h,0),row(y+h-.08,-.24)],wall,14);
    m.box(x,y+h-.09,z,w,.16,d,0x8f4832);
    m.box(x,y+h-.48,z,w+.25,.35,d+.26,0x42252a);
    m.box(x,y+h-.18,z,w+.39,.062,d+.39,brass,10);
    for(let i=-3;i<=3;i++){
      const xx=x+i*w*.143;
      m.box(xx,y+h-.49,z+d/2+.16,.36,.33,.071,0x992c24,20);
      m.box(xx,y+h-.37,z+d/2+.21,.18,.096,.051,brass,10);
    }
    for(const s of signs){
      m.lathe(x+s*(w*.5-.25),z+d*.45,[[y+h,.137],[y+h+.28,.145],[y+h+.52,.048]],brass,10,8);
    }
    for(let j=1;j<h-1;j+=.86){
      const depth=d*.5+.56*(1-j/h);
      for(let i=-w*.5+.38;i<w*.5-.2;i+=.72) {
        m.box(x+i,y+j,z+depth,.38,.56,.14,0x2d2424);
        m.box(x+i,y+j+.09,z+depth+.08,.23,.34,.044,cityHash(i+j)>.71?brass:0x452f2b,cityHash(i+j)>.71?10:0);
      }
    }
  }
  block(0,-2,24,10,-2,10,ivory);
  for(const s of signs) {
    block(13*s,1,9,8,-3,9.67,0xe9dcc4);
    block(16.4*s,5,5,6,-4,7.9,ivory);
    block(10.4*s,6,6,5,-3,8.52,ivory);
    block(7.5*s,-3,5,6,6,3.33,ivory);
    for(let i=0;i<4;i++){
      const x=s*(5.75+i*1.98),y=4.1-i*2,z=8.4+i*1.37;
      m.box(x,y-2,z,8.7,2,1.04,ivory,14);
      m.beam([x-4.25,y,z+.51],[x+4.25,y,z+.51],.099,red);
      for(let j=0;j<22;j++)m.box(x+(j-11)*.37,y-2,z+.9,.38,.16+j*.091,.68,stone,5);
    }
    for(let j=0;j<56;j++)m.tree(s*(14+cityHash(j)*9),-6+cityHash(j+2)*2,11+cityHash(j+6)*6,.89+cityHash(j+8));
  }
  // Switchbacks continue down the rock face to the lower forecourt.
  for(const side of signs){
    for(let i=0;i<4;i++){
      const y=1.09-i*1.94,z=12.4+i*2.04;
      const x=side*(4.6+.36*i);
      m.box(x,y-5,z,8.79,3.04,2.08,0xe9d5b9,14);
      for(let j=0;j<26;j++){
        const px=x+side*(i%2?1:-1)*(j-12.5)*.319;
        const h=y-1.91+j*.075;
        m.box(px,h-.13,z+.34,.327,.14,1.17,stone,5);
        m.box(px,y-2.52,z+.94,.336,h-y+2.9,.13,ivory);
        m.box(px,h+.33,z+.94,.342,.084,.15,red);
      }
    }
    for(let j=0;j<105;j++) {
      const x=side*(8.8+cityHash(j)*13), z=10+cityHash(j+99)*8;
      const y=-7.15+9.27*Math.sqrt(Math.max(.002,1-(x*x+z*z)/576));
      m.orb(x,y-.3,z,.77+cityHash(j),.62+cityHash(j*1.3),j%3?0x66594b:0x887462,0,7);
      if(j%3===0)m.tree(x,y,z,.71+cityHash(j+8));
    }
  }
  // Central gatehouse behind the switchbacks.
  block(0,8.04,5.28,3.36,-.37,4.54,0xe4c3a5);
  m.box(0,.02,10.03,1.82,2.57,.16,0x4a2522);
  m.box(0,2.51,10.07,2.21,.43,.31,red,20);
  for(const s of signs)m.box(.82*s,.02,10.16,.13,2.54,.14,brass);
  block(0,2,13.44,6.05,.36,10.47,0x963627);
  block(-1,5.22,6.94,3.1,1.5,6.68,0x973022);
  for(let i=-2;i<=2;i++){
    const h=1.46-.27*Math.abs(i);
    m.hall(i*2.63,10.86,2,2.09,2.64,h,gold,red);
    m.lathe(i*2.63,2,[[10.87+h*1.6,.2],[11.39+h*1.6,.036]],brass,10);
  }
}
