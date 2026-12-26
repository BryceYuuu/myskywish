import {nameboard,canalFinish} from './qingjiangpu';
import {canalBoat} from '../li-canal';
import {cityHash as hash} from '../city-data';
import {east,west,island,type Bank} from './canal-banks';
import {refinements} from './street-details';
import {District} from './district';
import {DistrictModel,type V,signs,wood,slate,ivory,gold} from './district-kit';
import type {SculptProps} from './kit';

const tile=0x273c48, vermilion=0xb6351d, lacquer=0x52221a, jade=0x267073, limestone=0xd3bfa4;
const deck=.32;

function lantern(m:DistrictModel,x:number,y:number,z:number,r:number) {
  m.beam([x,y+r*1.95,z],[x,y-r*1.85,z],r*.09,gold,10);
  const pavilion=y>1.1;
  m.orb(x,y,z,r,1.22*r,0xfd4116,24,pavilion?12:7,pavilion?7:4);
  if(pavilion){
    m.lathe(x,z,[[y-1.22*r,.15*r],[y-1.46*r,.23*r],[y-2.11*r,.15*r]],vermilion,25,6);
    m.bulbs.push(x*1.012,y,z+r*.93);
  }
  for(const s of signs)m.box(x,y+s*r*1.08,z,r*.91,r*.14,r*.91,gold,10);
}

// Each eave has a dark soffit, a thin lit fascia, a concave tiled slope and four
// rising hips. The top roof splits into intersecting ridges over the four facades.
function pavilionRoof(m:DistrictModel,y:number,r:number,h:number,top=false) {
  const point=(side:number,q:number,t:number,drop=0):V=>{
    const d=r*(1-(top?.92:.46)*t);
    const a=[1,0,-1,0][side],b=[0,1,0,-1][side];
    return [d*(a*q+b),y+h*t*t+r*.181*q**6*(1-t)**2-drop,d*(a-b*q)];
  };
  const ring=(t:number,drop=0)=>Array.from({length:64},(_,i)=>point(i>>4,(i%16)/8-1,t,drop));
  m.surface([ring(0,.078),ring(.75,.21)],lacquer,30);
  m.surface([ring(0,.078),ring(0,.021)],vermilion,29);
  m.surface([ring(0,.021),ring(0)],gold,10);
  m.surface([0,.19,.38,.57,.78,1].map(t=>ring(t)),tile,28);
  for(let side=0;side<4;side++){
    const hip=(t:number)=>point(side,1,t,-.018);
    for(let i=0;i<6;i++)m.beam(hip(i/6),hip((i+1)/6),.024,0xb29061);
    const [x,v,z]=hip(0);
    m.beam([x,v,z],[x*1.046,v+.113,z*1.046],.038,gold,10,.008);
    m.beam([x*.96,v-.07,z*.96],[x*.96,v-.24,z*.96],.008,gold);
    // Cast bell with a flared lip and a suspended brass clapper.
    m.lathe(x*.96,z*.96,[[v-.209,.009],[v-.226,.026],[v-.268,.033],[v-.28,.048],[v-.283,.044]],0xb47d38,27);
    m.orb(x*.96,v-.291,z*.96,.012,.019,gold,10);
    const end=hip(.085);
    m.beam(end,[x*.982,v+.043,z*.982],.031,slate,2,.009);
    for(let i=0;i<3;i++){
      const [tx,ty,tz]=hip(.18+i*.115);
      m.orb(tx,ty+.037,tz,.022,.034,0xd9ac52,27,6,3);
    }
    if(!top)continue;
    const gable=(t:number,q:number):V=>{
      const [px,,pz]=point(side,q*.5,.34+.66*t);
      return [px,y+h*(.89+.11*t-.62*Math.abs(q)**.77*(1-t)),pz];
    };
    const slice=(t:number)=>[-1,-.65,-.34,0,.34,.65,1].map(q=>gable(t,q));
    m.surface([slice(0),slice(.5),slice(1)],slate,2,false);
    m.surface([slice(0),slice(0).map(([px,,pz]):V=>[px,y+.16,pz])],lacquer,0,false);
    const tip=gable(0,0);
    m.beam(tip,[0,y+h,0],.042,slate);
    m.beam(tip,[tip[0]*1.12,tip[1]+.14,tip[2]*1.12],.046,gold,10,.012);
    // Inset painted bargeboard and a raised boss below each ridge.
    const [gx,gy,gz]=tip;
    m.orb(gx,gy-.219,gz,.078,.078,jade,21,8,4);
    m.orb(gx*1.073,gy-.219,gz*1.073,.036,.036,gold,10);
    for(const s of signs){
      m.beam(tip,gable(0,s),.018,gold,10);
      for(let j=1;j<=3;j++){
        const [px,py,pz]=gable(0,s*j*.22);
        m.beam([px,py,pz],[px,py-.099,pz],.011,0xb67b44);
      }
    }
  }
  if(top)m.lathe(0,0,[[y+h-.14,.14],[y+h+.03,.097],[y+h+.12,.046],[y+h+.165,.064],[y+h+.31,.003]],gold,10);
}

function tower(m:DistrictModel) {
  m.box(0,deck,0,2.74,.24,2.65,limestone,5);
  m.box(0,.56,0,2.8,.058,2.71,ivory);
  for(let i=0;i<7;i++)m.box(0,deck,1.37+i*.093,1.23,(7-i)*.042,.103,limestone,8);
  // Two recessed storeys below the main gallery, then three sets of flying eaves.
  for(const [i,y] of [.62,1.26,1.93,2.89,3.87].entries()){
    const r=[1.14,1.12,1.06,.916,.775][i],h=i<2?.64:.84;
    const wall=r-(i>=3?.081:.185);
    m.box(0,y,0,wall*2,h,wall*2,lacquer,23);
    m.box(0,y,0,wall*2+.052,.106,wall*2+.052,vermilion);
    m.box(0,y+h-.18,0,r*2+.081,.167,r*2+.081,lacquer);
    m.box(0,y+h-.127,0,r*2+.11,.044,r*2+.11,jade,20);
    for(const s of signs)for(const axis of [0,1]){
      // A single post at each corner supports the two adjacent bracket sets.
      const block=(q:number,v:number,d:number,w:number,height:number,depth:number,color:number,k=0)=>{
        if(axis)m.box(s*d,v,q,depth,height,w,color,k);
        else m.box(q,v,s*d,w,height,depth,color,k);
      };
      for(let j=-2;j<=2;j++){
        // Keep the front bay open between the two door jambs.
        if(i===0 && !axis && s===1 && j===0)continue;
        const q=r*j*.5;
        if(!axis||Math.abs(j)<2){
          m.lathe(axis?s*r:q,axis?q:s*r,[[y+.06,.048],[y+h-.11,.04]],vermilion,25,10);
          block(q,y+.011,r,.096,.084,.096,limestone);
          block(q,y+h-.223,r,.101,.032,.101,gold,10);
        }
        block(q,y+h-.19,r+.031,.127,.059,.134,jade,27);
        block(q,y+h-.136,r+.087,.227,.06,.101,vermilion);
        block(q,y+h-.083,r+.123,.321,.041,.135,0xd89845,27);
        if(i>0 && Math.abs(j)===(i===2?2:1) && !(i===2 && axis)){
          const d=s*(r+.142);
          lantern(m,axis?d:q,y+h-.342,axis?q:d,i===2?.087:.069);
        }
      }
      if(i===0)continue;
      const d=r+.137;
      block(0,y-.072,d-.07,d*2+.07,.092,.28,lacquer);
      block(0,y-.033,d+.077,d*2+.15,.023,.022,gold,10);
      for(const v of [.081,.219])block(0,y+v,d,d*2,.032,.037,vermilion,27);
      block(0,y+.248,d,d*2,.009,.036,0xd89e4c,27);
      // Thin pierced timber between posts. Centre this panel in the handrail.
      const slat=(h:number):V[]=>signs.map(t=>axis?[s*d,y+h,t*d]:[t*d,y+h,s*d]);
      m.surface([slat(.112),slat(.219)],wood,31,false);
      for(let j=-6;j<=6;j++){
        const w=j%3===0?.043:.023;
        block(j*d/6,y,d,w,j%3===0?.286:.224,w,wood);
      }
    }
    if(i>=2)pavilionRoof(m,y+h-.018,r+.578,i===4?.78:.236,i===4);
  }
  // Twin doors, brass handles and stone balusters at the base of the steps.
  m.box(0,.62,.969,.602,.49,.034,lacquer);
  m.box(0,1.084,1.019,.722,.052,.125,0xb88236,27);
  m.box(0,1.049,1.019,.667,.042,.091,0x39706b,27);
  for(const s of signs){
    m.box(s*.141,.64,1,.266,.41,.043,vermilion,27);
    m.box(s*.311,.62,1.023,.049,.463,.066,0x682518,27);
    m.box(s*.141,.881,1.023,.192,.121,.012,wood,23);
    m.box(s*.141,.674,1.023,.192,.092,.012,lacquer,20);
    m.orb(s*.051,.821,1.034,.022,.022,gold,10);
    for(let l=0;l<3;l++)m.orb(s*(.079+l*.063),.705,1.041,.009,.009,gold,27,6,3);
    m.beam([s*.608,.795,1.34],[s*.608,.538,1.965],.039,ivory);
    for(let i=0;i<4;i++)m.box(s*.604,.547-.081*i,1.37+i*.193,.066,.273,.075,limestone);
  }
  nameboard(m);
}

function quay(m:DistrictModel,edge:Bank,bank:number) {
  const strip=(y:number)=>edge.map(([x,z]):V=>[x,y,z]);
  m.surface([strip(-.12),strip(deck)],0x887970,5,false);

  if(bank){
    m.surface([strip(deck),edge.map(([,z]):V=>[bank*15,deck,z])],0xac9d89,8,false);
  }else{
    // The two banks meet along the spine of Zhongzhou Island.
    const middle=edge.map(([,z]):V=>[-.1*Math.max(0,-z-6),deck,z]);
    m.surface([strip(deck),middle],0xcbb999,8,false);
  }
  for(let j=1;j<edge.length;j++){
    const [x,z]=edge[j-1],[a,b]=edge[j],n=Math.ceil(Math.hypot(a-x,b-z)/.76);
    m.beam([x,deck,z],[a,deck,b],.053,limestone);
    m.beam([x,.186,z],[a,.186,b],.012,gold,10);
    for(let k=0;k<n;k++){
      const px=x+(a-x)*k/n,pz=z+(b-z)*k/n;
      const lit=k===0 || (n>=6 && k===3);
      if(!bank){
        const ax=x+(a-x)*(k+1)/n,az=z+(b-z)*(k+1)/n;
        m.beam([px,deck+.172,pz],[ax,deck+.172,az],.016,wood);
      }
      m.box(px,deck,pz,.069,lit?.32:.152,.069,0x73675e);
      if(lit){
        m.box(px,deck+.265,pz,.114,.139,.114,0xffb85d,1);
        m.box(px,deck+.404,pz,.139,.038,.139,slate);
        if(j%2===0 && !k)m.bulbs.push(px,deck+.342,pz);
      }
    }
  }
}

function embankment(m:DistrictModel,edge:Bank,side:number){
  quay(m,edge,side);
  const at=(z:number)=>{
    const i=edge.findIndex(v=>v[1]>=z),[x0,z0]=edge[i-1],[x1,z1]=edge[i];
    return x0+(x1-x0)*(z-z0)/(z1-z0);
  };
  for(let j=0;j<15;j++){
    const z=-21.5+j*3.1, h=1.03+.87*hash(side+j*1.57);
    const x=at(z),front=x+side*(1.11+hash(z)*.48);
    const cx=front+side*1.49;
    if(j%6!==2){
      // Wharf shop fronts and fire walls stepping up on either side of the ridge.
      m.box(cx,deck,z,2.98,h,3.06,0xfff2d6);
      m.roof(cx,deck+h,z,3.43,3.27,.83,tile,.08,5);
      for(const s of signs){
        const a=cx+s*1.48;
        for(let f=0;f<3;f++){
          const d=3.14-f*.89;
          m.box(a,deck+h+f*.244,z,.11,.244,d,0xf6e8ce);
          m.box(a,deck+h+f*.244+.229,z,.157,.063,d+.11,tile);
        }
      }
      for(let f=0;f<(h>1.38?2:1);f++){
        const y=deck+.086+f*.672;
        m.box(front,y,z,.116,.548,2.73,wood,23);
        for(let k=-3;k<=3;k++)m.box(front-side*.064,y,z+.465*k,.08,.596,.056,wood);
        m.box(front-side*.11,y+.548,z,.42,.085,2.99,wood);
        m.box(front-side*.133,y+.633,z,.49,.067,3.12,slate,2);
      }
      for(const s of signs)lantern(m,front-side*.266,deck+.441,z+s*1.03,.091);
    }else m.tree(cx,deck,z,1.86);
    const back=side*12.74;
    if(Math.abs(cx)<9.77){
      m.box(back,deck,z,4.15,h+1.05,3.04,0xffedce,3);
      m.roof(back,h+1.37,z,4.55,3.33,.86,slate,.27,4);
    }
    for(let k=0;k<3;k++)m.tree(back-side*(1.26+k*.41),deck,z+1-k,.57+.83*hash(k+j));
    if(j%3===1 && Math.abs(z+8)>1.4)m.willow(x+side*.43,deck,z,.87+.32*hash(j));
    else if(j%2)m.tree(x+side*.54,deck,z+.4,.63);
  }
}

function moonBridge(m:DistrictModel,x:number,z:number,half:number,rise:number) {
  const curve=(t:number,top:boolean)=>deck+(top?.09+rise*(1-t*t):
    (rise+.14)*Math.sqrt(Math.max(0,1-(t/.805)**2))-.381);
  const row=(t:number):V[]=>[
    [x+t*half,curve(t,false),z-.39],[x+t*half,curve(t,true),z-.39],
    [x+t*half,curve(t,true),z+.39],[x+t*half,curve(t,false),z+.39],
  ];
  m.surface(Array.from({length:41},(_,k)=>row(k/20-1)),limestone,5);
  for(const s of signs){
    const face=z+s*.395;
    const pt=(t:number,y:number,top=true):V=>[x+t*half,curve(t,top)+y,face];
    for(let i=-20;i<=20;i++){
      const t=i/20;
      if(i>-20) {
        m.beam(pt(t-.05,.02),pt(t,.02),.037,ivory);
        m.beam(pt(t-.05,.271),pt(t,.271),.028,ivory);
        if(i<=16 && i>-16){
          m.beam(pt(t-.05,.044,false),pt(t,.044,false),.056,0x78553e);
          const rim=(u:number):V=>[x+u*half,curve(u,false)+.012,face+.062*s];
          m.beam(rim(t-.05),rim(t),.016,gold,10);
          m.beam(pt(t,0,false),pt(t,.144,false),.013,ivory);
        }
      }
      if(!(i%2))m.box(x+t*half,curve(t,true),face,.055,.33,.061,limestone);
      if(!i){
        m.box(x,curve(0,true)-.24,face,.281,.215,.094,0x815638);
        m.orb(x,curve(0,true)-.137,face+.043*s,.078,.078,gold,10,8);
      }
      if(!(i%10)){
        m.box(x+t*half,curve(t,true)+.32,face,.093,.049,.091,ivory);
        m.lamp(x+t*half,curve(t,true)+.421,face,.053);
      }
    }
  }
}

// Both boats use this same indexed mesh. Bottom planks stay below the water
// even on the crest of the gentle heave in District.
export function canalSkiff() {
  const m=new DistrictModel();
  const hull=[[-1.74,.22,.106],[-1.47,.39,.037],[-1.02,.505,0],[.83,.51,0],[1.24,.426,.029],[1.59,.226,.112],[1.75,.008,.176]];
  const hullRows=hull.map(([z,w,h]):V[]=>[
    [-w*.62,-.319,z],[-w*.84,h+.054,z],[-w,h+.23,z],
    [w,h+.23,z],[w*.84,h+.054,z],[w*.62,-.319,z],
  ]);
  m.surface(hullRows,0x632b1b);
  // Close both ends along the same chine as the side planks.
  for(const row of [hullRows[0],hullRows[hullRows.length-1]]){
    m.surface([[row[0],row[5]],[row[1],row[4]],[row[2],row[3]]],wood,0,false);
  }
  m.beam([-.22,.345,-1.74],[.22,.345,-1.74],.019,0xb77a40);
  for(const s of signs){
    for(let j=1;j<hull.length;j++){
      const from=([z,w,h]:number[],dh:number):V=>[s*w,h+dh,z];
      m.beam(from(hull[j-1],.235),from(hull[j],.235),.024,0xbf8044);
      m.beam(from(hull[j-1],.195),from(hull[j],.195),.009,gold,10);
    }
    for(let i=-2;i<=2;i++)m.box(.404*s,.23,i*.442,.043,.37,.047,lacquer);
    m.box(.401*s,.539,0,.04,.032,1.87,wood);
  }
  m.box(0,.23,0,.772,.351,1.79,wood,3);
  const arch=(z:number,r:number)=>Array.from({length:17},(_,j):V=>[
    r*Math.cos(j*Math.PI/16),.51+r*.836*Math.sin(j*Math.PI/16),z,
  ]);
  m.surface([arch(-1.12,.493),arch(1.02,.493)],0x1a2b35,0,false);
  for(const z of [-1.108,-.75,-.22,.27,.68,1.01]){
    m.surface([arch(z-.023,.507),arch(z+.023,.507)],0xad7945,0,false);
  }
  for(const s of signs){
    const z=s*.91;
    m.surface([arch(z,.467),arch(z,.39)],lacquer,0,false);
    m.surface([arch(z,.39),arch(z,.39).map(([x,,z]):V=>[x,.548,z])],wood,3,false);
    for(let i=-2;i<=2;i++)m.box(i*.16,.231,z,.022,.61-i*i*.034,.035,wood);
    m.box(0,.53,z,.81,.043,.051,0x9a5934);
    for(const t of signs)lantern(m,.399*t,.459,s*.985,.079);
    for(let j=0;j<4;j++)m.box(0,.233+j*.024,s*(1.02+.124*j),.805-j*.052,.02,.115,0x9a633e);
  }
  m.beam([.17,.53,-.97],[.645,-.23,-1.897],.031,wood);
  m.beam([.522,-.032,-1.646],[.663,-.255,-1.927],.037,0x853b22,0,.067);
  return m.finish();
}

export function huaian(m:DistrictModel){
  refinements['cn-huaian'](m);
  quay(m,island,0);
  tower(m);
  embankment(m,west,-1);
  embankment(m,east,1);
  moonBridge(m,-4.94,-7.88,2.28,1.21);
  moonBridge(m,4.12,-7.11,1.26,.68);
  for(const s of signs){
    m.willow(s*1.59,deck,-3.56,1.12);
    for(let i=0;i<14;i++){
      const z=-4.7-i*1.31;
      m.tree(s*(1.13+hash(i+s)*.74)+Math.min(z+12,0)*.18,deck,z,.67+hash(z+s)*.68);
    }
  }
  for(let i=0;i<4;i++){
    const z=-8.52-i*4.42,h=1.17+.7*hash(i+42);
    m.hall(-i*.41,deck,z,3.42,2.94,h,slate,0xeedbbd);
    m.crest(-i*.41,deck+h*1.63,z,2.17,.49,slate);
  }
}

export default function Huaian(props:SculptProps){
  return <District {...props} build={huaian} finish={canalFinish} span={58} route={canalBoat} craft={canalSkiff} count={2} scale={.42}/>;
}
