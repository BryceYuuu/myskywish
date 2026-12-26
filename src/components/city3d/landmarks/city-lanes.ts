import {DistrictModel,signs,tau,ivory,wood,slate,cinnabar,type V} from './district-kit';
import {brass,steel,stone,steps,trace,plaza} from './places';
import {bays,column,hip,medallion} from './civic-squares';
import {dome,paving,pediment} from './city-arches';
import {arch} from './harbour-lights';

const marble=0xf3e7d6,sand=0xd4b587,copper=0x45796f,brick=0xb05439,ink=0x223550,amber=0xffbf64;

// Sweep a tapering triangular steel section along a catenary. Its local
// normal is shared by the observation slots and the seasonal edge lights.
export function archStation(t:number,n:number,z:number):V{
  const x=9.04*t,b=2.94,h=18.57/(Math.cosh(b)-1);
  const y=.23+h*(Math.cosh(b)-Math.cosh(b*t));
  const slope=-b*h*Math.sinh(b*t)/9.04,q=(.36+.63*t*t)/Math.hypot(1,slope);
  return [x-n*q*slope,y+n*q,z*(.36+.63*t*t)];
}
export function gatewayArch(m:DistrictModel){
  paving(m,24.87,12.87,false);
  m.box(0,.229,0,23.88,.04,10.75,0x427859);
  for(const s of signs){
    const path:V[]=[];
    for(let i=-42;i<=42;i++)path.push([i*.235,.284,s*(3.86-2.98*(i/42)**2)]);
    trace(m,path,.148,marble,0,false);
    for(let j=-10;j<=10;j++){
      const x=j*1.011;
      m.tree(x,.27,s*(4.98-.023*x*x),.63+.2*Math.cos(j*17));
      m.lamp(x,.41,s*(3.52-.028*x*x),.068);
    }
    m.box(s*9.04,.26,0,2.52,.154,2.67,stone,5);
    for(let i=0;i<14;i++){
      const t=.006+i*.0144;
      m.beam(archStation(s*t,.008,.612),archStation(s*(t+.009),.008,.612),.041,ink,3);
    }
  }
  const at=(t:number)=>[archStation(t,.86,.858),archStation(t,.86,-.858),archStation(t,-.73,0)];
  for(let j=0;j<96;j++){
    const a=j/48-1,b=(j+1)/48-1;
    m.surface([at(a),at(b)],j%3?0xbfd3e2:0xacc5d7,0);
    if(j%3===0)trace(m,at(a),.015,steel);
  }
  trace(m,Array.from({length:97},(_,j)=>at(j/48-1)[0]),.033,marble,0,false);
}

export function coloradoCapitol(m:DistrictModel){
  paving(m,15.24,14.09);
  m.box(0,.22,0,11.13,2.92,5.65,stone,5);
  hip(m,0,0,11.41,5.88,3.16,.694,slate);
  for(const s of signs){
    m.box(s*4.57,.23,0,2.49,3.03,7.36,marble,5);
    hip(m,s*4.57,0,2.69,7.59,3.26,.719,slate);
    for(const y of [.42,1.39,2.31]){
      bays(m,s*5.83,0,y,6.87,.714,9,s,true);
      for(const t of signs){
        bays(m,s*4.57,t*3.694,y,2.43,.715,3,t);
        bays(m,s*2.59,t*2.84,y,1.39,.734,2,t);
      }
    }
    for(const y of [.32,1.23,3.13]){
      m.box(s*4.57,y,0,2.68,.107,7.51,ivory);
      m.box(0,y,s*2.84,7.12,.094,.192,ivory);
    }
    m.box(0,.22,s*3.32,4.17,.741,2.41,stone,5);
    stepsFacing(m,s);
    for(let j=-3;j<=3;j++)column(m,j*.594,s*4.29,.961,2.214,.101);
    bays(m,0,s*2.86,1.05,3.47,1.88,5,s);
    m.box(0,3.171,s*3.56,4.28,.23,1.92,marble);
    pediment(m,0,3.57*s+.98,3.4,4.39,.827,1.96,sand);
  }
  m.lathe(0,0,[[3.34,2.04],[4.23,1.837],[4.34,1.901],[4.48,1.437],[5.57,1.437],[5.63,1.79],[5.82,1.73]],ivory,5,40);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    column(m,1.666*Math.cos(a),1.666*Math.sin(a),4.43,1.192,.074);
    m.box(1.45*Math.cos(a),4.54,1.45*Math.sin(a),.143,.886,.143,ink,3);
  }
  dome(m,0,0,5.81,1.66,1.411,0xe6b550,24);
  m.lathe(0,0,[[7.18,.388],[7.43,.314],[7.88,.314],[7.911,.401],[8.27,.056],[8.56,.019]],brass,10,16);
}
function stepsFacing(m:DistrictModel,s:number){
  for(let j=0;j<9;j++)m.box(0,.22,s*(5.95-j*.173),3.382,(j+1)*.083,.184,marble,5);
  for(const t of signs)m.beam([t*1.67,.53,s*6.08],[t*1.67,1.22,s*4.47],.081,ivory);
}

export function moneda(m:DistrictModel){
  paving(m,16.13,14.61);
  // Three wings leave a real open court behind the central balcony.
  m.box(0,.22,1.68,13.86,2.663,2.34,ivory,5);
  for(const s of signs){
    m.box(5.88*s,.22,-1.84,2.11,2.56,6.81,ivory,5);
    m.box(5.88*s,2.78,-1.84,2.29,.137,6.96,marble);
    m.box(s*5.89,.22,2.38,2.216,2.72,1.73,sand,5);
    for(const y of [.388,1.639]){
      bays(m,s*3.28,2.868,y,3.36,.94,5);
      bays(m,s*5.891,3.259,y,2.09,1.012,3);
      bays(m,s*6.957,-1.88,y,6.61,.927,9,s,true);
      bays(m,s*4.809,-1.88,y,6.51,.927,9,-s,true);
    }
    for(let j=0;j<6;j++)column(m,s*(1.541+j*.686),2.983,.281,2.493,.071,marble);
    for(const h of [.247,1.462,2.773])m.box(s*3.36,h,2.9,3.88,.111,.27,marble);
    m.box(s*4.14,.232,5.59,4.763,.135,1.24,0x417f88,16);
    for(let j=-3;j<=3;j++)m.lamp(s*4.14+j*.615,.391,4.889,.068);
  }
  m.box(0,.22,-4.267,10.34,2.547,1.96,sand,5);
  bays(m,0,-3.264,.56,9.55,1.82,11);
  m.box(0,.22,2.49,3.18,3.14,1.788,marble,5);
  for(let i=-1;i<=1;i++)bays(m,i*.957,3.399,.272,.893,1.271,1);
  bays(m,0,3.4,1.672,2.77,1.221,3);
  for(let i=0;i<4;i++)column(m,(i-1.5)*.947,3.539,.25,2.797,.085);
  m.box(0,1.519,3.612,3.139,.105,.512,ivory);
  for(let j=-12;j<=12;j++)m.box(j*.125,1.63,3.83,.036,.373,.036,ink);
  m.box(0,2.01,3.83,3.084,.038,.048,brass);
  m.box(0,3.04,3.4,3.47,.168,.53,stone);
  medallion(m,3.298,3.67,.261,false);
  m.box(0,3.34,2.83,.041,1.912,.041,steel);
  m.box(.463,4.649,2.84,.911,.305,.035,0xbb202d);
  m.box(.463,4.951,2.84,.911,.282,.035,marble);
  m.box(.169,4.951,2.86,.32,.282,.031,0x2e5081);
}

// Curved colonnades flank the portico on the west of the piazza.
export function naplesBay(s:number,t:number,y:number,r=0):V{
  const a=1.782*t;
  return [s*(3.23+(6.847+r)*Math.sin(a)),y,-2.796+5.946*(1-Math.cos(a))-r*Math.cos(a)];
}
export function plebiscito(m:DistrictModel){
  paving(m,21.83,16.5,false);
  m.lathe(0,-4.64,[[.22,3.175],[3.42,3.175],[3.55,3.363],[3.67,2.932],[4.29,2.932]],sand,5,48);
  dome(m,0,-4.64,4.29,2.957,2.58,copper,24);
  m.box(0,.22,-1.941,6.78,.51,2.644,ivory,5);
  steps(m,0,.49,6.682,.759,8,.158);
  for(let j=0;j<8;j++)column(m,(j-3.5)*.849,-.862,.742,2.942,.169,marble);
  m.box(0,3.68,-1.73,6.992,.211,2.401,marble,5);
  pediment(m,0,-.511,3.88,7.179,1.134,2.613,marble);
  for(const s of signs){
    dome(m,s*3.363,-4.88,2.361,1.396,1.238,copper);
    m.lathe(s*3.363,-4.88,[[.22,1.41],[2.367,1.41]],ivory,5,24);
    m.surface(Array.from({length:44},(_,i)=>[[-1.7,-.68],[-1.7,.68],[.262,.68],[.262,-.68]].map(([y,r])=>naplesBay(s,i/43,y,r))),sand,5);
    for(let j=0;j<=21;j++){
      for(const r of [-.429,.429]){
        const [x,,z]=naplesBay(s,j/21,0,r);
        column(m,x,z,.24,2.018,.104);
      }
      if(j%2===0)m.lamp(...naplesBay(s,j/21,2.12),.074);
    }
    m.surface(Array.from({length:44},(_,i)=>[[2.25,-.69],[2.25,.69],[2.54,.69],[2.64,0],[2.54,-.69]].map(([y,r])=>naplesBay(s,i/43,y,r))),ivory,5);
    for(const r of [-.694,.694])trace(m,Array.from({length:44},(_,i)=>naplesBay(s,i/43,2.38,r)),.047,marble,0,false);
    const x=4.26*s;
    m.box(x,.22,3.18,1.311,.857,.947,stone,5);
    m.box(x,1.053,3.18,1.416,.128,1.027,marble);
    m.beam([x-.426,1.58,3.18],[x+.412,1.58,3.18],.173,copper);
    m.beam([x+.341*s,1.607,3.18],[x+.523*s,2.01,3.18],.118,copper);
    m.beam([x+.487*s,2.01,3.18],[x+.732*s,1.936,3.18],.097,copper);
    m.beam([x,1.65,3.18],[x,2.159,3.18],.129,copper);
    m.orb(x,2.27,3.18,.11,.12,copper);
    for(const k of signs)for(const j of signs)m.beam([x+.299*k,1.526,3.18+j*.116],[x+.344*k,1.186,3.18+j*.157],.045,copper);
  }
}

export function grossmunster(m:DistrictModel){
  paving(m,10.42,12.78,false);
  m.box(0,.22,-1.29,4.73,2.44,7.528,stone,5);
  m.box(0,2.65,-1.17,2.68,1.21,7.75,sand,5);
  hip(m,0,-1.17,3.28,8.02,3.87,1.249,slate);
  for(const s of signs){
    const x=1.69*s;
    hip(m,1.92*s,-1.29,1.42,7.79,2.64,.739,slate);
    bays(m,2.378*s,-1.35,.562,6.91,1.817,8,s,true);
    bays(m,1.351*s,-1.15,3.289,7.16,.487,9,s,true);
    for(let i=0;i<9;i++)m.box(2.472*s,.222,-4.85+i*.868,.281,2.477,.193,ivory,5);
    m.box(x,.22,2.43,2.067,5.62,2.134,0xc3ae92,5);
    for(const h of [.41,2.518,3.886,5.71])m.box(x,h,2.43,2.186,.132,2.254,marble,5);
    for(const [y,h,n] of [[.739,1.455,1],[2.796,.909,2],[4.196,1.328,3]]){
      bays(m,x,3.512,y,1.796,h,n);
      for(const t of signs)bays(m,x+t*1.046,2.43,y,1.788,h,n,t,true);
    }
    for(const t of signs)for(const k of signs){
      const u=x+t*.91,z=2.43+k*.948;
      m.box(u,.24,z,.288,5.75,.277,ivory,5);
      m.lathe(u,z,[[5.81,.217],[6.16,.183],[6.811,.016]],stone,5);
    }
    m.lathe(x,2.43,[[5.827,1.056],[6.313,1.072],[6.48,.92],[6.801,.91]],ivory,5,8);
    for(let i=0;i<8;i++)column(m,x+1.026*Math.cos(i*tau/8),2.43+1.026*Math.sin(i*tau/8),5.85,.889,.082);
    dome(m,x,2.43,6.69,.978,.981,slate,8);
  }
  m.box(0,.22,2.71,1.351,3.359,1.493,sand,5);
  bays(m,0,3.47,.236,1.412,1.903,1);
  medallion(m,2.783,3.483,.511,false);
  pediment(m,0,3.556,3.59,1.53,.836,1.66,ivory);
  steps(m,0,4.128,1.336,.393,4,.157);
}

// Project the arched windows and their stone surrounds onto the circular drum.
export function radcliffe(m:DistrictModel){
  plaza(m,4.09,false);
  m.lathe(0,0,[[.22,2.496],[.39,2.432],[.414,2.318],[1.23,2.318],[1.31,2.42],
    [1.43,2.42],[1.48,2.121],[3.11,2.121],[3.163,2.421],[3.34,2.421],[3.38,2.04],[3.62,2.04]],sand,5,48);
  for(let i=0;i<16;i++){
    const angle=i*tau/16;
    for(const [y,r,h,w] of [[.402,2.337,.776,.269],[1.598,2.134,1.261,.243]]){
      const at=(u:number,v:number,d:number):V=>[(r+d)*Math.sin(angle+u/r),y+v,(r+d)*Math.cos(angle+u/r)];
      const top=Array.from({length:13},(_,j)=>at(w*Math.cos(j*tau/24),h-w+w*Math.sin(j*tau/24),.011));
      m.glassPanel(top.map((p,j)=>[at(w*Math.cos(j*tau/24),0,.011),p]),h);
      trace(m,[at(w,0,.021),...top,at(-w,0,.021)],.032,marble,0,false);
      m.beam(at(0,0,.032),at(0,h,.032),.018,brass);
      m.beam(at(-w,h-w,.032),at(w,h-w,.032),.018,brass);
      // Stone voussoirs follow each archivolt, split around a proud keystone.
      for(let j=0;j<9;j++){
        const segment=(a:number):V[]=>[0,1].map(i=>at((w+.038+i*.056)*Math.cos(a),h-w+(w+.038+i*.056)*Math.sin(a),j===4?.065:.044));
        m.surface([segment(Math.PI*(j+.04)/9),segment(Math.PI*(j+.96)/9)],j===4?marble:sand,5,false);
      }
      for(const v of [.32,.61])m.beam(at(-w,(h-w)*v,.03),at(w,(h-w)*v,.03),.012,ink);
      m.beam(at(-w-.064,.012,.048),at(w+.064,.012,.048),.045,marble);
    }
    for(const t of signs){
      const a=angle+tau/32+t*.038;
      column(m,2.247*Math.sin(a),2.247*Math.cos(a),1.452,1.669,.071);
    }
    for(let j=0;j<5;j++){
      const a=angle+tau*j/80;
      m.lathe(2.308*Math.cos(a),2.308*Math.sin(a),[[3.33,.049],[3.511,.032],[3.613,.053]],marble,5,6);
      // Projecting dentils beneath the rotunda cornice line up with the stone balusters.
      const ends=signs.map(s=>{
        const angle=a+s*.018;
        const side=[[2.11,3.067],[2.32,3.067],[2.372,3.126],[2.372,3.163],[2.11,3.163]]
          .map(([r,y])=>m.point([r*Math.cos(angle),y,r*Math.sin(angle)],sand,5));
        const [p,q,r,t,u]=side;
        if(s<0)m.ids.push(p,q,r,p,r,t,p,t,u);
        else m.ids.push(p,r,q,p,t,r,p,u,t);
        return side;
      });
      m.join(ends[0],ends[1],false);
    }
  }
  m.lathe(0,0,[[3.608,2.383],[3.669,2.383],[3.673,1.87]],marble,5,64);
  dome(m,0,0,3.675,2.052,1.257,0x60798a,16);
  m.lathe(0,0,[[4.84,.43],[4.991,.337],[5.34,.311],[5.441,.397],[5.63,.107]],ivory,5,12);
  dome(m,0,0,5.404,.391,.36,copper,8);
}

export function crescentPoint(t:number,y:number,offset=0):V{
  const a=1.283*t;
  return [(9.789+offset)*Math.sin(a),y,2.91-(6.753+offset)*Math.cos(a)];
}
export function royalCrescent(m:DistrictModel){
  paving(m,22.011,14.363,false);
  const course=(a:number,b:number,y:number,d:number)=>[crescentPoint(a,y,d),crescentPoint(b,y,d)];
  for(let i=0;i<30;i++){
    const t=(i-15)/15,u=t+1/15;
    const section=(v:number)=>[[.225,0],[3.04,0],[3.642,.887],[3.11,1.92],[.225,1.92]]
      .map(([y,d])=>crescentPoint(v,y,d));
    m.surface([section(t),section(u)],i%3?sand:0xdac59b,5);
    if(i===0||i===29){
      const cap=section(i?u:t);
      m.surface([cap,cap.map(()=>cap[0])],sand,5);
    }
    m.surface([course(t,u,2.939,-.16),course(t,u,3.683,.88),course(t,u,3.098,2.011)],slate,2,false);
    const [x,,z]=crescentPoint(t+.032,0,.971);
    m.box(x,3.52,z,.364,.39,.374,stone,5);
    for(const s of signs)m.lathe(x+s*.09,z,[[3.887,.061],[4.041,.062]],brick,0,6);
    for(let j=0;j<3;j++){
      const v=t+(j+.5)/45;
      for(const [y,h] of [[.384,.627],[1.341,.654],[2.247,.486]]){
        const box=(a:number,b:number,l:number,f:number,c:number,k:number)=>{
          m.surface([course(v-a,v+a,l,b),course(v-a,v+a,f,b)],c,k,false);
        };
        const door=j===0&&y<1;
        box(.0058,-.041,door?.24:y,y+h,door?wood:ink,door?0:3);
        box(.00051,-.067,y,y+h,ivory,0);
        box(.0075,-.073,y+h,y+h+.048,marble,0);
      }
      if(j!==1){
        const [x,,z]=crescentPoint(v-.008,0,-.117);
        column(m,x,z,1.143,1.77,.06);
      }
    }
  }
  for(const y of [.31,1.11,2.887,3.041])trace(m,Array.from({length:91},(_,j)=>crescentPoint(j/45-1,y,-.097)),.067,marble,0,false);
  const lawn=(v:number,h:number):V=>[v*8.888,h,2.89-4.791*Math.sqrt(1-v*v)];
  m.surface(Array.from({length:61},(_,j):V[]=>[lawn(j/30-1,.258),[(j/30-1)*8.91,.258,6.651]]),0x478453,0,false);
  for(let j=0;j<=48;j++){
    const v=j/24-1,[x,,z]=lawn(v,.263);
    m.box(x,.26,z,.038,.345,.038,ink);
    if(j%6===0)m.lamp(x,.697,z,.084);
    if(j)m.beam(lawn(v-1/24,.59),lawn(v,.59),.021,ink);
  }
  for(const s of signs)for(let j=0;j<4;j++)m.tree(s*(4.114+j*1.431),.264,5.26+.64*Math.sin(j),.761);
}

// The stepped basalt-like fins rise from the nave towards the clock.
export function organHeight(i:number){return 1.363+4.582*(1-i/16)**2.07;}
export function hallgrim(m:DistrictModel){
  paving(m,11.117,14.218,false);
  m.box(0,.22,-2.11,4.137,2.771,7.236,marble,5);
  hip(m,0,-2.051,4.232,7.451,2.962,1.27,slate);
  for(const s of signs){
    bays(m,s*2.087,-2.19,.518,6.774,2.234,10,s,true);
    for(let j=0;j<=16;j++){
      const x=s*(.872+.21*j),z=1.831-.036*j,h=organHeight(j);
      m.lathe(x,z,[[.22,.203],[h,.203],[h+.071,0]],j%3?marble:0xcec8ba,0,6);
      if(j<13)m.box(x,.24,z-.537,.22,h-.475,.81,stone,5);
    }
    for(let j=0;j<4;j++){
      const x=s*(.223+.192*j);
      m.box(x,.22,2.127,.142,5.62-.197*j,.46,marble);
    }
  }
  m.box(0,.22,1.614,1.781,6.421,1.281,ivory,5);
  m.box(0,5.789,1.614,1.61,1.153,1.656,marble,5);
  medallion(m,6.367,2.472,.531,true);
  hip(m,0,1.614,1.791,1.851,6.942,.41,slate);
  m.lathe(0,1.614,[[7.264,.648],[7.371,.549],[8.176,.072]],slate,2,4);
  m.box(0,8.131,1.614,.043,.549,.051,brass,10);
  m.box(0,8.43,1.614,.328,.04,.047,brass,10);
  bays(m,0,2.381,.254,1.493,2.04,1);
  steps(m,0,3.281,1.52,.39,6,.145);
  m.box(0,.22,5.031,.744,.781,.746,stone,5);
  m.beam([0,.974,5.03],[0,1.964,5.03],.156,copper,0,.115);
  m.orb(0,2.099,5.03,.141,.183,copper);
  m.beam([.091,1.722,5.03],[.41,1.536,5.12],.075,copper);
}

// The ceremonial approach alternates bands of warm paving around a white stair.
export function shuri(m:DistrictModel){
  paving(m,16.27,13.93,false);
  for(let i=-9;i<=9;i++)m.box(i*.576,.224,3.31,.574,.039,6.528,i%2?0xc87756:0xf3cba4,5);
  m.box(0,.22,-2.947,9.17,.624,5.99,marble,5);
  steps(m,0,1.49,2.38,.856,9,.167);
  m.hall(0,.84,-2.86,7.34,4.628,1.53,brick,cinnabar);
  m.hall(0,2.571,-2.86,6.26,3.66,1.22,brick,cinnabar);
  m.crest(0,4.526,-2.86,3.74,.855,brick);
  for(const s of signs){
    m.hall(s*6.213,.25,-3.24,2.47,4.96,1.025,brick,cinnabar);
    m.box(s*6.89,.22,2.56,.365,.862,6.79,cinnabar);
    m.roof(s*6.89,1.08,2.56,.901,7.09,.412,brick,.13);
    for(let j=0;j<4;j++)m.tree(s*6.05,.23,1.12+j*1.53,.46+j*.043);
    for(const x of [1.35,2.37,3.49]){
      m.box(s*x,.808,-.117,.108,1.736,.113,cinnabar);
      m.box(s*x,2.162,-.117,.212,.189,.207,brass);
      m.lamp(s*x,1.934,.031,.119);
    }
    m.box(s*1.34,.822,.243,.278,1.936,.279,wood);
    m.crest(s*1.34,2.683,.23,.33,.552,brass);
    m.box(s*2.86,.841,-.198,2.65,.117,.13,cinnabar);
  }
  // A curved gable with two raised lips and a gilded central boss.
  const path=(i:number,y:number,z:number):V=>[i*.142,2.468+y+.817*Math.exp(-.069*i*i),z];
  m.surface(Array.from({length:25},(_,j)=>[path(j-12,0,.55),path(j-12,.093,-1.33),[(j-12)*.142,2.37,.537]] as V[]),brick,2);
  for(const y of [0,.129])trace(m,Array.from({length:25},(_,j)=>path(j-12,y,.562)),.065,brass,0,false);
  medallion(m,2.803,.555,.215,false);
  for(let i=-3;i<=3;i++)m.box(i*.276,.85,-.475,.064,1.49,.133,brass);
}

export function hiroshimaKeep(m:DistrictModel){
  paving(m,7.48,7.62,false);
  const wall=(y:number,w:number,d:number):V[]=>[[-w,y,-d],[-w,y,d],[w,y,d],[w,y,-d]];
  m.surface([wall(.21,2.707,2.295),wall(.64,2.52,2.101),wall(1.573,2.382,1.942),wall(1.573,0,0)],stone,5);
  for(let i=0;i<5;i++){
    const y=1.56+i*.828,w=4.42-i*.557,d=3.617-i*.45;
    m.box(0,y,0,w,.867,d,marble,5);
    m.box(0,y,0,w+.038,.429,d+.038,wood);
    for(const s of signs){
      for(let j=-3;j<=3;j++){
        m.box(j*w/8,y+.434,s*d*.504,w*.068,.295,.043,ink);
        m.box(s*w*.504,y+.434,j*d/8,.043,.295,d*.068,ink);
      }
      m.box(0,y+.748,s*d*.508,w+.263,.118,.157,wood);
      if(i===1||i===3){
        const z=s*(d*.5+.227);
        m.surface([[[-.665,y+.782,z],[0,y+1.354,z],[.665,y+.782,z]],
          [[-.665,y+.782,z-s*.73],[0,y+1.354,z-s*.73],[.665,y+.782,z-s*.73]]],marble,5);
        trace(m,[[-.732,y+.793,z],[0,y+1.407,z],[.732,y+.793,z]],.068,slate,0,false);
      }
    }
    m.roof(0,y+.795,0,w+.815,d+.859,i===4?.743:.544,slate,.44);
  }
  m.crest(0,6.372,0,1.375,.6,brass);
  for(const s of signs){
    m.blossom(2.63*s,.223,-2.481,.789);
    m.tree(3.01*s,.224,1.737,.622);
    m.box(2.034*s,.22,2.98,2.67,.614,.249,marble,5);
    m.roof(2.034*s,.834,2.98,2.932,.69,.276,slate,.17);
    m.lamp(.768*s,.697,3.204,.104);
  }
  steps(m,0,3.61,1.286,1.587,12,.146);
}

export const lakeTiers=[[.847,4.874,3.406,1.32],[2.509,4.065,2.912,1.071],[3.893,3.431,2.49,1.126]];
export function yueyang(m:DistrictModel){
  paving(m,11.72,11.88,false);
  const goldTile=0xe79a2c;
  m.box(0,.217,0,7.14,.639,5.29,stone,5);
  steps(m,0,4.338,2.074,.861,10,.171);
  for(const [y,w,d,h] of lakeTiers){
    m.hall(0,y,0,w,d,h,goldTile,cinnabar);
    m.box(0,y-.094,0,w+.847,.148,d+.789,wood);
    for(const s of signs){
      const z=s*(d/2+.362);
      for(let j=-8;j<=8;j++){
        if(y<1&&s===1&&Math.abs(j)<3)continue;
        const x=j*(w+.688)/16;
        m.box(x,y,z,.066,.433,.067,cinnabar);
        if(j%4===0){
          m.box(x,y,z,.104,h+.094,.104,cinnabar);
          m.lamp(x,h+y-.194,z+s*.116,.107);
        }
        if(j<8&&!(y<1&&s===1&&j===-3))m.box(x+(w+.688)/32,y+.351,z,(w+.688)/16,.064,.094,brass);
      }
      m.box(s*(w/2+.345),y+.352,0,.083,.067,d+.771,brass);
    }
  }
  m.crest(0,5.688,0,2.26,.918,brass);
  for(const s of signs){
    m.hall(s*4.359,.227,-2.616,1.697,1.912,1.16,goldTile,cinnabar);
    m.crest(s*4.359,2.076,-2.616,1.32,.463,brass);
    m.willow(s*4.446,.22,2.635,1.033);
    m.tree(s*3.315,.22,4.214,.817);
    m.blossom(s*2.614,.22,-4.572,.831);
  }
}

export function massena(m:DistrictModel){
  paving(m,18.27,15.01,false);
  m.box(0,.221,0,11.46,.047,14.113,marble,5);
  for(let i=-8;i<=8;i++)for(let j=-10;j<=10;j++)if((i+j)%2===0)
    m.box(i*.669,.269,j*.669,.667,.017,.667,0x425064,5);
  for(const s of signs){
    const x=s*7.225;
    m.box(x,.217,0,2.571,3.867,12.81,0xc46040,5);
    m.box(x-s*.458,1.548,0,3.49,2.549,12.878,0xe3825b,5);
    for(const y of [1.553,3.97,4.09])m.box(x-s*.511,y,0,3.717,.116,13.024,ivory);
    hip(m,x-s*.468,0,3.963,13.284,4.2,.817,brick);
    for(let j=-5;j<=5;j++){
      const z=j*1.154;
      arch(m,(u,v,q)=>[s*(5.198+q),.22+v,z+u],1.154,1.396,.356,ivory);
      m.lamp(s*5.74,1.394,z,.098);
      for(const y of [1.854,3.064]){
        m.box(s*5.008,y,z,.081,.694,.43,ink,3);
        for(const t of signs)m.box(s*4.976,y,z+.326*t,.059,.724,.174,0x325f56);
        m.box(s*4.973,y-.074,z,.18,.084,.629,ivory);
      }
    }
    for(const end of signs){
      for(const y of [1.854,3.064])bays(m,x-s*.45,end*6.456,y,3.39,.745,3,end);
      bays(m,x,end*6.413,.338,2.496,1.109,2,end);
    }
    for(const z of [-5.885,-2.967,0,2.967,5.885]){
      m.beam([s*4.075,.265,z],[s*4.075,2.987,z],.045,steel);
      m.orb(s*4.075,3.14,z,.18,.283,amber,17,8,5);
      m.orb(s*4.075,3.527,z,.118,.118,marble);
    }
  }
  m.lathe(0,1.06,[[.264,1.994],[.546,1.994],[.546,1.775],[.458,1.775],[.458,0]],ivory,5,40);
  m.lathe(0,1.06,[[.466,1.773],[.466,0]],0x59bcc2,3,40);
  m.lathe(0,1.06,[[.464,.641],[.626,.587],[1.017,.317],[1.152,.429]],stone,5,16);
  m.orb(0,1.575,1.06,.241,.54,marble);
  m.orb(0,2.164,1.06,.142,.177,marble);
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    trace(m,Array.from({length:9},(_,j)=>[Math.cos(a)*(.41+j*.147),.937+.153*j-.026*j*j,1.06+Math.sin(a)*(.41+j*.147)]),.023,0xaee9f7,3,false);
  }
}
