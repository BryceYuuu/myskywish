import {DistrictModel, signs, tau, ivory, gold, slate, wood, cinnabar, type V} from './district-kit';
import {stone, brass, steps, trace} from './places';
import {gallery, terrace} from './heritage';

const jade=0x257360, terracotta=0xbc7547, russet=0x873226;

function court(m:DistrictModel,w:number,d:number,drop=1.6){
  m.box(0,-drop,0,w,drop+.17,d,0xb5ab99,8);
  for(const s of signs){
    const x=(w*.5-.27)*s;
    m.box(x,.17,0,.33,.94,d,0xac6551,14);
    m.box(x,1.09,0,.48,.16,d+.14,slate,2);
    for(let i=-3;i<=3;i++){
      const z=i*d*.14;
      m.box(x,.16,z,.5,1.21,.51,ivory,5);
      m.lamp(x,1.44,z,.104);
      if(i!==0)m.tree(x*.85,.17,z,.82+.45*Math.cos(3*i+s)**2);
    }
    for(let j=0;j<=8;j++)m.box(s*1.17,.18,d*j/16,.095,.025,d/16,ivory);
    m.box(s*(w*.25+.73),.18,d*.49,w*.5-1.46,.54,.25,stone,14);
  }
}

function finial(m:DistrictModel,x:number,y:number,z:number,h:number){
  m.lathe(x,z,[[y,.14],[y+h*.42,.081],[y+h,.012]],brass,10,10);
  for(let j=0;j<6;j++)m.orb(x,y+j*h*.117,z,.22-.026*j,.057,brass,10,10,3);
}

// Eight angled faces, double-eaved yellow roof and a pair of coiled columns.
export function dazheng(m:DistrictModel){
  court(m,18,21);
  m.lathe(0,0,[[.09,4.83],[.86,4.48],[.93,4.49],[.93,0]],ivory,5,8);
  steps(m,0,5.43,2.24,.94,9,.18);
  m.lathe(0,0,[[.92,2.69],[3.64,2.69]],russet,3,8);
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8,x=Math.cos(a),z=Math.sin(a);
    m.lathe(3.1*x,3.1*z,[[.9,.16],[1.12,.19],[1.2,.11],[2.81,.117]],cinnabar,0,12);
    m.beam([3.1*x,2.2,3.1*z],[3.85*x,2.73,3.85*z],.107,jade,20);
    m.lamp(3.68*x,2.43,3.68*z,.116);
    m.box(x*4.3,.91,z*4.3,.14,.56,.14,ivory,5);
    if(z>.9){
      const helix=Array.from({length:64},(_,j):V=>[3.1*x+.157*Math.sin(j*.42),1.15+j*.023,3.1*z+.157*Math.cos(j*.42)]);
      trace(m,helix,.046,brass,10,false);
    }
    m.beam([3.6*x,3.91,3.6*z],[0,5.49,0],.055,brass,10);
  }
  for(const [y,r,h] of [[2.69,4.08,.84],[3.86,3.71,1.59]]){
    m.lathe(0,0,[[y-.21,r*.77],[y-.09,r,.33],[y,r,.33]],jade,20,8,8);
    m.lathe(0,0,[[y,r,.33],[y+.09,r*.84,.17],[y+h*.34,r*.55],[y+h,.13]],gold,2,8,8);
    m.lathe(0,0,[[y-.044,r,.33],[y+.027,r,.33]],brass,10,8,8);
  }
  finial(m,0,5.43,0,.82);
  for(const s of signs)for(let j=0;j<5;j++)m.hall(s*(5.42+.25*j),.19,-6+j*3.35,2.23,1.92,1.22,gold);
  m.hall(0,.2,-7.68,7.76,3.74,1.61,gold);
}

// The granite, brick and whitewashed pagodas share a masonry course, while
// their storey counts, silhouettes, balconies and roof profiles are independent.
function pagoda(m:DistrictModel,x:number,z:number,levels:number,h:number,r:number,wall:number,roof:number){
  const y0=.59,dy=(h-.86-y0)/levels;
  m.lathe(x,z,[[.11,r*1.55],[.44,r*1.55],[y0,r*1.34],[y0,.001]],stone,5,8);
  for(let j=0;j<levels;j++){
    const y=y0+dy*j,a=r*(1-.43*(j/levels)**1.4),b=a*(levels===13?1.2:1.35);
    const top=y+dy;
    m.lathe(x,z,[[y,a],[top,a*.968]],wall,14,8);
    m.lathe(x,z,[[top-dy*.24,a],[top-dy*.18,b,.081],[top-dy*.11,b,.084],[top,a*.89]],roof,levels===7?2:5,8,4);
    m.lathe(x,z,[[top-dy*.203,b,.08],[top-dy*.146,b,.08]],brass,10,8,4);
    for(let k=0;k<8;k++){
      const t=k*tau/8,c=Math.cos(t),s=Math.sin(t);
      const pos=(u:number,v:number,d:number):V=>[x+c*d-s*u,y+v,z+s*d+c*u];
      m.beam(pos(0,.02,a*.92),pos(0,dy*.47,a*.92),.102,0x291c18);
      m.beam(pos(0,.033,a*.975),pos(0,dy*.42,a*.975),.067,ivory,10);
      m.beam(pos(-a*.38,0,a*.924),pos(-a*.38,dy*.81,a*.898),.039,wall);
      if(levels===5){
        m.beam(pos(-a*.51,.22,a*1.17),pos(a*.51,.22,a*1.17),.033,ivory);
        for(let n=-1;n<=1;n++)m.beam(pos(n*a*.49,0,a*1.17),pos(n*a*.49,.26,a*1.17),.029,stone);
      }
      if(levels<10)m.beam(pos(0,dy*.54,a*.87),pos(0,dy*.79,b*.85),.044,wall);
    }
  }
  m.lathe(x,z,[[h-.86,r*.58],[h-.59,.15]],roof,2,8);
  finial(m,x,h-.61,z,.83);
}

export function kaiyuan(m:DistrictModel){
  court(m,22,22);
  pagoda(m,-5.5,0,5,7.3,1.49,0xd3b591,0x918171);
  pagoda(m,5.5,0,5,7.69,1.53,0xe3c39e,0x827468);
  m.hall(0,.21,-4.15,7.51,3.33,2.02,0xb95c32,russet);
  m.crest(0,3.46,-4.15,5.4,.91,0xb85b34);
  for(const s of signs){
    steps(m,5.5*s,3.16,1.72,.64,7,.17);
    m.hall(s*6.3,.2,5.75,3.94,1.38,1.12,terracotta);
    m.tree(3.36*s,.18,4.72,1.27);
  }
}

export function yongzuo(m:DistrictModel){
  court(m,20,15,4.1);
  pagoda(m,-4.4,0,13,9.1,1.32,0xae6c41,0x764131);
  pagoda(m,4.4,0,13,8.84,1.3,0xd0a16d,0x895b3e);
  m.hall(0,.2,-4.97,9.7,2.63,1.46,slate);
  m.hall(0,.2,4.69,3.66,1.65,1.28,jade);
  for(const s of signs)for(let j=-2;j<=2;j++)m.tree(7.17*s,.16,j*2.54,.82+.25*Math.sin(j));
}

export function whitePagoda(m:DistrictModel){
  court(m,13.5,13.5,4);
  pagoda(m,0,0,7,8.66,1.81,0xfff4db,0xbab1a1);
  steps(m,0,3.78,2.35,.61,8,.17);
  for(const s of signs){
    m.hall(4.07*s,.2,-1.55,2.74,4.46,1.34,slate);
    for(let j=-2;j<=2;j++)m.tree(3.94*s+Math.sin(j),.18,4.7+.83*Math.cos(j*3),1.1+.45*Math.cos(j));
  }
}

export function zumiao(m:DistrictModel){
  court(m,17.3,16.7);
  terrace(m,11.6,6.65,.71,2);
  m.box(0,.71,0,9.82,2.27,5.31,russet,3);
  gallery(m,0,.71,0,9.82,5.31,2.01,10);
  m.roof(0,2.78,0,12.36,7.15,1.94,jade,.31,18);
  m.crest(0,4.62,0,9.1,1.17,terracotta);
  // Sculpted ceramic ridge with a double upturn and alternating coloured figures.
  for(let j=-12;j<=12;j++){
    const x=j*.348;
    m.lathe(x,0,[[4.7,.16],[4.9,.081],[5.09+.13*Math.cos(j),.121]],j%2?jade:cinnabar,20,7);
    m.orb(x,5.14+.13*Math.cos(j),0,.114,.134,ivory);
  }
  for(const s of signs){
    for(const q of [-1,0,1]){
      const rail=Array.from({length:16},(_,j):V=>[s*(3.21+j*.165),4.92+.22*q+.96*(j/15)**3,.094*q]);
      trace(m,rail,.073,q?jade:brass,q?0:10,false);
    }
    m.hall(s*5.02,.19,5.37,3.46,2.02,1.41,jade);
    m.box(0,2.06,s*2.91,2.27,.59,.174,0x133a35,20);
    for(let j=-3;j<=3;j++)m.lamp(j*1.3,2.45,s*3.12,.105);
  }
}

export function bazaar(m:DistrictModel){
  court(m,20,19,4.5);
  m.lathe(0,0,[[.17,2.32],[.94,2.28],[1.47,1.36],[7.06,.86],[7.34,1.31],[8.14,1.26],[8.36,.78]],terracotta,14,24);
  for(const y of [1.46,2.14,4.51,6.87,7.37,8.1]){
    const r=y<7?1.56-y*.089:1.34;
    m.lathe(0,0,[[y-.17,r],[y+.053,r]],jade,20,24);
    m.lathe(0,0,[[y+.053,r],[y+.1,r]],brass,10,24);
  }
  for(let j=0;j<16;j++){
    const a=j*tau/16;
    m.beam([1.29*Math.cos(a),7.43,1.29*Math.sin(a)],[1.29*Math.cos(a),8.01,1.29*Math.sin(a)],.128,ivory,10);
  }
  m.orb(0,8.41,0,.78,.89,0x2c947f,15,24,9);
  finial(m,0,9.24,0,.74);
  for(const s of signs){
    const x=5.74*s;
    m.box(x,.17,-1.5,5.91,3.39,7.31,terracotta,14);
    m.box(x,3.51,-1.5,6.1,.26,7.5,brass,20);
    m.orb(x,3.78,-1.5,1.91,1.85,0x1a8f92,15,32,12);
    for(let j=0;j<16;j++){
      const a=tau*j/16;
      trace(m,Array.from({length:11},(_,k):V=>{
        const t=k*Math.PI/20;
        return [x+1.91*Math.cos(t)*Math.cos(a),3.78+1.85*Math.sin(t),-1.5+1.91*Math.cos(t)*Math.sin(a)];
      }),.034,brass,10,false);
    }
    for(let k=0;k<3;k++)m.box(x,2.93+.21*k,-1.5,5.94,.156,7.43,k===1?brass:jade,20);
    finial(m,x,5.57,-1.5,.74);
    for(let i=-2;i<=2;i++){
      const at=x+i*1.15;
      m.box(at,.22,2.21,.94,1.83,.25,wood,3);
      for(const k of signs)m.box(at+.51*k,.17,2.41,.13,2.08,.47,ivory,14);
      const arch=Array.from({length:19},(_,j):V=>[at+.52*Math.cos(j*Math.PI/18),1.99+.85*Math.sin(j*Math.PI/18),2.39]);
      trace(m,arch,.078,ivory,10,false);
      m.lamp(at,1.89,2.46,.126);
    }
  }
}
