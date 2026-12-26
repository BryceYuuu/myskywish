import type {Terrain} from '../city-data';
import {districts} from '../districts';
import {DistrictModel, signs, type V} from './district-kit';
import {walkers} from './street-life';
import {cangqiao,dongguan,qingming} from './waterside/boats';
import glyphs from './waterside/glyphs.json';
export {waterTraffic} from './waterside/boats';

const tile=0x304051, ash=0x666c72, cedar=0x743520, timber=0x4f271d;
const white=0xe1d7bd, stone=0x999180, clay=0xab5235, teal=0x336368;
const slateTrim=0x4c545c, teakTrim=0x965231;
type Plan=typeof dongguan;
type Floor=(x:number,z:number)=>number;

// Seven Ma Shan Zheng outlines, baked with scripts/bake-river-lettering.mjs
// using the text 东关街清名桥仓. See src/components/fonts/MaShanZheng-OFL.txt.
function plaque(m:DistrictModel,text:(keyof typeof glyphs)[],y:number,z:number,em:number,span:number){
  const h=em*1.36;
  m.box(0,y-h*.5,z-.063,span,h,.061,0xb18c55,14);
  m.box(0,y-h*.5+.016,z-.003,span-.044,h-.032,.012,0x272023);
  for(let j=0;j<text.length;j++){
    const {xy,indices}=glyphs[text[j]],base=m.xyz.length/3;
    const u=(j-(text.length-1)*.5)*em*1.185;
    for(let i=0;i<xy.length;i+=2)
      m.point([u+xy[i]*em*.001,y+xy[i+1]*em*.001,z+.012],0xffdb89,17);
    for(const index of indices)m.ids.push(base+index);
  }
}

function canal(m:DistrictModel,p:Plan,length:number){
  const station=(u:number)=>signs.map((s):V=>p.alongX?
    [u,p.level,p.centre+s*p.width/2]:
    [p.centre+s*p.width/2,p.level,u]);
  m.surface([station(-length),station(length)],0x355766,99,false);
}

// Low course, curved rail and lit span of a stone footbridge. The half-widths
// are across the channel; the deck and parapet follow the same arch.
function crossing(m:DistrictModel,p:Plan,at:number,reach:number,deck:number,rise:number){
  const w=p.width/2;
  const pt=(x:number,y:number,d:number):V=>p.alongX?[at+d,y,p.centre+x]:[p.centre+x,y,at+d];
  const arch=(x:number)=>deck+rise*(1-(x/reach)**2);
  const top:V[][]=[],band:V[][]=[];
  let previous=0;
  for(let j=-12;j<=12;j++){
    const x=reach*j/12,h=arch(x);
    const under=p.level-.145+(deck+rise-p.level-.135)*Math.sqrt(Math.max(0,1-(x/(w+.1))**2));
    top.push([pt(x,h,-.368),pt(x,h,.368),pt(x,under,.368),pt(x,under,-.368)]);
    for(const s of signs){
      if(j%3===0)m.box(...pt(x,h,s*.331),.077,.259,.077,white);
      if(j>-12){
        m.beam(pt(previous,arch(previous)+.196,s*.334),pt(x,h+.196,s*.334),.028,white);
        if(Math.abs(x)<w+.1) {
          const z=s*.371;
          band.push([pt(x,under,z),pt(x,under+.066,z)]);
        }
      }
    }
    previous=x;
  }
  m.surface(top,0xbcae95,5);
  for(const s of signs){
    m.surface(band.filter((_,i)=>i%2===(s<0?0:1)),0xdeb676,10,false);
    for(const t of signs)m.lamp(...pt(s*reach*.75,arch(reach*.75)+.31,t*.335),.055);
  }
}

// The gable, bargeboards, lantern and several bays share one small wall packet.
// A 90-degree local turn keeps the street windows looking onto the waterway.
function house(m:DistrictModel,x:number,z:number,y:number,w:number,d:number,h:number,
  face:'south'|'west'|'east'|'north',wall=white,roof=tile,lamp=false){
  const dir=face==='south'?0:face==='west'?1:face==='north'?2:3;
  const a=[1,0,-1,0][dir],b=[0,1,0,-1][dir];
  const pt=(u:number,v:number,r:number):V=>[x+a*u-b*r,y+v,z+a*r+b*u];
  const box=(u:number,v:number,r:number,l:number,t:number,q:number,c:number,k=0)=>
    m.box(...pt(u,v,r),a?l:q,t,a?q:l,c,k);
  box(0,-.127,0,w,h+.127,d,wall,5);
  const rise=Math.min(.66,d*.305),front=d*.5;
  function profile(u:number){
    const tip=.087*(u*2)**6;
    return [[-front-.129,tip],[-front*.52,.31*rise+.16*tip],[0,rise],
      [front*.52,.31*rise+.16*tip],[front+.129,tip]]
      .map(([r,v])=>pt(u*(w+.139),h+v,r));
  }
  m.surface([-.5,-.31,.31,.5].map(profile),roof,2,false);
  for(const side of signs){
    const u=side*w*.495;
    m.ids.push(m.point(pt(u,h,-front),wall,5),m.point(pt(u,h,front),wall,5),m.point(pt(u,h+rise,0),wall,5));
    box(0,h-.044,side*(front+.024),w+.094,.065,.218,timber);
    const e=side*(w*.5+.079);
    m.beam(pt(e,h+.087,-front-.13),pt(e,h+rise,0),.021,ash);
    m.beam(pt(e,h+.087,front+.13),pt(e,h+rise,0),.021,ash);
  }
  box(0,h+rise,0,w+.214,.068,.085,ash);
  box(0,.113,front,w*.885,h-.256,.058,timber,23);
  for(const u of [-.457,-.145,.145,.457])box(u*w,0,front+.044,.054,h,.093,cedar);
  if(h>1.06){
    box(0,.537,front+.065,w*.976,.057,.229,timber);
    box(0,.575,front+.147,w*.936,.023,.045,0xde9948,10);
  }
  if(lamp)for(const s of signs)m.lamp(...pt(s*w*.423,h-.19,front+.171),.075);
}

function lantern(m:DistrictModel,x:number,y:number,z:number,r:number){
  m.beam([x,y+r,z],[x,y+r*2.34,z],r*.046,timber);
  m.orb(x,y,z,r,1.21*r,0xdd3926,0,8,4);
  m.lathe(x,z,[[y-r*1.1,r*.43],[y-r*.96,r*.59]],0xe9ac4c,10,8);
  m.lathe(x,z,[[y-r*.57,r*.94],[y-r*.24,r*1.02],[y+r*.24,r*1.02],[y+r*.57,r*.94]],0xf78333,10,8);
  m.bulbs.push(x,y,z);
  m.beam([x,y-r,z],[x,y-r*1.83,z],r*.11,clay);
}
function festoon(m:DistrictModel,a:V,b:V,n:number,sag:number){
  let prev=a;
  for(let i=1;i<=n+1;i++){
    const t=i/(n+1);
    const p:V=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t];
    m.beam(prev,p,.011,timber);
    if(i<=n)lantern(m,p[0],p[1]-.173,p[2],.074);
    prev=p;
  }
}
function eaveWalk(m:DistrictModel,x:number,z:number,d:number,y:number,tall:number) {
  m.box(x,y+tall,z,1.2,.096,d,timber);
  m.surface([-.654,0,.654].map((u):V[]=>signs.map(s=>[x+u,y+tall+(u===0?.414:.075),z+s*d*.5])),tile,2,false);
  m.box(x,y+tall+.396,z,.079,.062,d+.1,ash);
  const n=Math.ceil(d/1.26);
  for(const side of signs) {
    m.box(x+side*.533,y+.163,z,.042,.049,d,cedar);
    for(let j=0;j<=n;j++){
      const zz=z+(j/n-.5)*d;
      m.box(x+side*.546,y,zz,.084,tall,.084,cedar);
      if(j%2===1)m.lamp(x+side*.572,y+tall-.12,zz,.068);
    }
  }
}

function gateQuarter(m:DistrictModel,floor:Floor){
  // Trim only the two foundation slabs made by Atelier.draw. This lets the
  // lock wall reach the water under the raised willow promenade.
  for(let i=0;i<16;i++)if(m.xyz[3*i+2]===5 && Math.abs(m.xyz[3*i])===8)m.xyz[3*i+2]=4.134;
  plaque(m,['东','关','街'],2.497,.943,.225,1.314);
  canal(m,dongguan,14.95);
  const dockZ=dongguan.centre-dongguan.width*.5;
  m.box(0,-.183,dockZ-.161,29.97,.484,.38,stone,5);
  m.box(0,.297,dockZ-.139,29.94,.05,.367,white,8);
  m.box(0,-.143,7.996,29.95,.419,1.261,stone,5);
  m.box(0,.271,7.466,29.91,.064,.19,white,8);
  for(let j=-13;j<=13;j++){
    const x=1.051*j;
    if(j%2===0)m.lamp(x,.336,dockZ+.056,.042);
    m.box(x,.335,7.477,.081,.263,.081,stone,14);
    if(Math.abs(j)<13){
      m.box(x,.333,dockZ-.114,.083,.233,.083,stone,14);
      if(j%2===0)m.box(x,.554,dockZ-.114,.102,.045,.102,white);
      if(j<12){
        m.box(x+.526,.487,dockZ-.114,1.038,.04,.052,cedar);
        m.box(x+.526,.407,dockZ-.114,1.038,.028,.036,timber);
      }
    }
  }
  walkers(m,.244,[[.514,1.379,teal],[.674,1.493,clay],[-.134,1.185,white],
    [-3.393,2.157,teal],[-3.519,2.234,0x9d5d42],[2.461,3.79,0xce452d]]);
  walkers(m,.301,[[.343,2.042,0xd65b33],[.229,2.086,0x465370]]);
  for(const s of signs){
    m.box(s*14.86,-.132,5.73,.33,.49,3.589,stone,5);
    crossing(m,dongguan,s*13.39,2.3,.319,1.055);
    m.box(s*11.57,-.2,-.477,7.14,.445,9.3,0xa2927c,8);
    m.box(s*7.392,-.16,-8.512,14.72,.391,7.06,stone,8);
    m.box(s*7.326,-.201,10.309,14.61,.463,3.413,stone,8);
    for(let j=0;j<3;j++){
      const x=s*(8.456+j*2.16);
      house(m,x,.413,.245,1.96,2.179,1.12+.24*j,'south',j===1?0xc7b498:white,tile,true);
      m.willow(x+.33,.246,3.34,.65+.079*j);
      house(m,x,9.824,.264,2.03,1.978,.849+.28*j,'north',j===1?0xeac9a4:white,ash);
    }
    eaveWalk(m,s*14.023,-3.445,6.71,.245,1.064);
    for(let j=0;j<4;j++){
      const x=s*(2.066+j*3.19);
      house(m,x,-3.005,.24,2.778,2.243,1.79+.195*Math.sin(j*4+s),'south',0xe9dbc6,tile,true);
      if(j!==2)house(m,x,-7.239,.232,2.85,2.248,1.178+.147*Math.cos(j*2+s),'south',white,0x425365);
      house(m,x,-10.652,.232,2.604,2,1.514+.274*Math.cos(j+s),'north',j===2?0xedc8a8:white);
      m.tree(x+s*1.478,.233,-8.482,.724);
    }
    m.willow(s*6.66,.277,8.239,.624);
    m.blossom(s*6.3,.242,-1.792,.734);
    m.hall(s*8.012,.234,-8.93,1.43,1.81,2.648,tile,cedar);
    // Town gate screens and paired cinnabar lanterns
    for(let j=0;j<3;j++) {
      const x=s*(1.217+j*.899);
      m.beam([x,1.34,1.041],[x,1.34,1.47],.025,cedar);
      lantern(m,x,1.092,1.422,.108);
    }
    m.box(s*2.375,.546,1.011,2.018,.107,.086,0x776558,14);
    for(let j=0;j<4;j++){
      const x=s*(1.511+j*.477);
      m.box(x,.707,1.012,.294,.426,.018,cedar,23);
      m.box(x,1.133,1.032,.348,.043,.109,slateTrim);
    }
    walkers(m,.255,[[s*9.765,2.148,teal],[s*9.886,2.282,clay]]);
  }
  // Low market plots leave the central sightline open on both sides.
  for(let j=-2;j<=2;j++) {
    const x=j*2.121;
    m.box(x,.264,10.996,1.846,.474,1.063,white,5);
    m.surface([[-.64,.67],[0,.976],[.64,.67]].map(([r,h]):V[]=>signs.map(s=>[x+s,h,10.996+r])),tile,2,false);
  }
  for(const side of signs){
    m.box(side*3.587,.253,1.66,.09,1.449,.09,timber);
    m.box(side*6.827,.253,1.66,.09,1.449,.09,timber);
    festoon(m,[side*3.59,1.698,1.66],[side*6.83,1.698,1.66],5,.235);
  }
  // Keep the western landing out of the barge stern's sweep in the bend.
  for(const x of [-8.13,-1.245,6.375]) {
    const y=floor(x,7.9);
    m.box(x,y-.12,7.735,1.493,.402,.848,cedar);
    for(let k=0;k<3;k++)m.box(x,y+.196-.04*k,7.303-.119*k,1.42,.069,.139,0x9f7352);
  }
}

function silkWharf(m:DistrictModel){
  canal(m,qingming,14.87);
  plaque(m,['清','名','桥'],1.381,.633,.176,.985);
  // A downstream fork leads the water into the second mapped canal.
  const branch:V[][]=[
    [[1.329,.061,9.12],[1.329,.061,11.93]],
    [[5.76,.061,9.12],[6.083,.061,11.95]],
    [[7.087,.061,8.665],[7.796,.061,11.55]],
    [[8.346,.061,7.236],[9.378,.061,10.234]],
    [[9.556,.061,5.606],[10.336,.061,8.783]],
    [[10.823,.016,5.882],[11.1,.013,8.617]],
  ];
  m.surface(branch,0x3c6476,99,false);
  for(let t=0;t<2;t++){
    const edge=branch.map(row=>row[t]);
    m.surface(edge.map(([x,,z])=>[[x,-.19,z],[x,.337,z]]),stone,5,false);
    for(let j=1;j<edge.length;j++){
      const [x,,z]=edge[j],[u,,v]=edge[j-1];
      m.beam([x,.342,z],[u,.342,v],.061,white);
    }
  }
  for(const s of signs){
    // Parallel roof lanes with a cross-axis at the bridge head.
    m.box(s*8.637,-.153,-1.481,4.025,.432,15.05,0xab9e84,8);
    for(let j=-3;j<=3;j++){
      if(s>0&&j===3)continue;
      const x=s*8.736,z=-1.197+j*2.074;
      if(j===0) {
        m.willow(x,.28,z,.892);
        m.box(x,.281,z,1.55,.063,1.59,teal,14);
        continue;
      }
      const h=(s<0?1:1.23)+.42*Math.sin(2.4*j+s)**2;
      house(m,x,z,.28,1.85,2.786,h,s>0?'west':'east',j===1?0xd3c19e:white,j%2?tile:0x4c5460);
    }
    // White plaster side walls get a string of vermilion lanterns, wooden
    // balcony rails and cloth shop banners over the lower towpath.
    for(const j of [-3,-2,-1,1,2,3]){
      const z=j*2.54,x=s*2.168;
      for(const dz of [-.896,.896]){
        lantern(m,x,1.059,z+dz,.102);
        m.box(x,1.403,z+dz,.052,.287,.047,cedar);
      }
      m.box(x,1.626,z,.081,.045,2.4,teakTrim);
      for(let k=-3;k<=3;k++)m.box(x,1.398,z+.264*k,.035,.224,.031,cedar);
      if(j*s===-1||j*s===2){
        const side=x-s*.155;
        m.beam([side,1.71,z],[x+s*.42,1.71,z],.021,timber);
        m.box(side,1.118,z-.034,.018,.578,.333,j>0?clay:teal,4);
        m.box(side,1.188,z-.034,.024,.046,.336,white,4);
      }
    }
    m.box(s*5.871,-.13,-12.087,9.094,.451,6.072,0xa09984,8);
    for(let j=0;j<3;j++){
      house(m,s*(2.824+2.639*j),-12.579,.321,2.348,3.746,1.391+.301*j,'south',j===1?0xc9af91:white,ash,true);
    }
    m.box(s*1.498,.317,-11.779,.265,.144,5.255,stone,5);
    m.willow(s*4.91,.32,-9.817,.748);
    m.blossom(s*8.17,.322,-10.04,.871);
    m.willow(s*2.056,.331,-10.184,.74);
    m.willow(s*2.55,.37,s*4.02,.477);
    walkers(m,.373,[[s*1.935,2.37*s,teal],[s*1.941,2.549*s,clay],[s*2.087,-3.732*s,white]]);
    walkers(m,.373,[[s*1.878,5.391,white],[s*1.877,5.555,0xa73722],[s*1.99,-5.125,teal]]);
    walkers(m,1.411,[[s*2.361,-2.28,white],[s*2.37,3.154,clay]]);
  }
  // The upper mill marked the end of the old silk-wharf district.
  crossing(m,qingming,-10.082,2.143,.353,1.213);
  m.hall(.057,.324,-13.974,2.486,1.352,1.79,tile,timber);
  m.hall(.057,2.085,-13.974,1.94,1.252,1.138,tile,cedar);
  m.box(.057,-.119,-13.964,3.003,.441,2.236,stone,14);
  m.box(-5.56,-.168,12.064,8.444,.508,6.008,stone,8);
  m.box(-8.647,-.15,7.566,4,.456,3.123,stone,8);
  eaveWalk(m,-2.169,12.105,5.56,.34,1.17);
  for(let j=0;j<3;j++)house(m,-4.167-j*2.092,11.669,.343,1.874,3.723,1.14+.276*j,'north',white,tile);
  m.box(5.21,-.15,13.49,7.726,.447,3,stone,8);
  for(let j=0;j<3;j++)house(m,3.234+j*2.087,13.513,.298,1.826,1.96,1.089+.25*j,'north',white,tile);
  m.willow(2.065,.3,12.838,.797);
  // A level footway at the branch. Keep the direct sightline down the main canal.
  m.box(6.185,.404,10.452,.765,.138,3.81,stone,5);
  for(const s of signs){
    m.box(6.185+s*.346,.538,10.452,.057,.136,3.776,white);
    for(const z of [9.18,10.416,11.626])m.lamp(6.185+s*.346,.754,z,.059);
  }
  for(const s of signs){
    const path=(x:number)=>.34+1.35*(1-(x/3.41)**2);
    for(const j of [-4,-2,0,2,4]) {
      const x=.534*j;
      m.lamp(x,path(x)-.131,.584*s,.064);
    }
  }
  walkers(m,1.691,[[0,.037,clay],[.124,.191,0xa4d8d0]]);
}

function riceWineLane(m:DistrictModel){
  // Match the existing turquoise reach under the bridge with a single surface
  // all the way to the old quay. No hard seam at the edge of the facade.
  canal(m,cangqiao,13.079);
  plaque(m,['仓','桥'],1.221,.986,.148,.682);
  for(const side of signs){
    m.box(side*1.918,.251,0,.218,.111,26.122,stone,5);
    m.box(side*6.848,.205,0,3.348,.078,11.429,0xb1a797,8);
    m.box(side*9.331,-.145,0,2.669,.403,12.013,stone,8);
    for(let j=-2;j<=2;j++) {
      const h=1.074+.49*Math.cos(j*1.133+side)**2;
      house(m,side*8.963,j*2.243,.258,2.04,2.116,h,side<0?'east':'west',white,j%2?tile:0x42505d);
    }
    // A covered colonnade and small overlooks, sheltered under dark tiled eaves.
    eaveWalk(m,side*6.66,0,10.839,.284,1.026);
    for(const sign of signs){
      m.box(side*6.163,-.13,sign*9.617,8.519,.446,7.247,stone,8);
      m.box(side*2.483,.313,sign*9.404,1.092,.082,6.259,0xb7a585,8);
      for(let j=0;j<3;j++){
        const z=sign*(6.484+2.16*j),h=1.256+.239*Math.sin(j+side+sign);
        house(m,side*4.362,z,.322,1.959,2.464,h,side<0?'east':'west',j===1?0xc0a983:white,tile,j!==1);
        if(j!==1)house(m,side*8.652,z,.322,1.94,2.33,h+.307,side<0?'east':'west',white,ash);
      }
      m.blossom(side*7.672,.317,sign*8.645,.852);
      m.willow(side*2.381,.387,sign*9.41,.64);
      m.willow(side*2.87,.273,sign*4.804,.51);
      m.box(side*6.56,.306,sign*8.798,.466,.126,4.96,0xaa9d83,5);
    }
    m.box(0,-.146,side*13.049,4.114,.656,.329,stone,5);
    // Pier steps, ropes and earthware wine jars on the waterfront.
    const z=side*2.763;
    m.box(side*1.798,.298,z,.57,.136,1.359,0xaa846a,8);
    for(let j=-1;j<=1;j++) {
      const v=z+j*.331;
      m.lathe(side*1.858,v,[[.429,.091],[.555,.138],[.639,.099],[.652,.07]],0x69382a,0,8);
      m.lathe(side*1.858,v,[[.652,.082],[.681,.089],[.697,0]],0x982b21,0,8);
    }
    m.beam([side*1.642,.301,z-.818],[side*1.642,.717,z-.818],.032,cedar);
    m.beam([side*1.642,.301,z+.818],[side*1.642,.717,z+.818],.032,cedar);
    m.beam([side*1.642,.621,z-.818],[side*1.642,.621,z+.818],.015,teakTrim);
    for(const j of [-1,0,1]){
      const z=j*3.3;
      if(side>0&&j===1)continue;
      m.box(side*2.544,.25,z,.114,1.228,.094,timber);
      m.box(side*2.599,1.39,z,.926,.089,.061,timber);
      lantern(m,side*2.271,1.22,z,.093);
    }
    walkers(m,.264,[[side*2.424,1.557,clay],[side*2.618,1.621,teal]]);
    walkers(m,.246,[[side*2.17,-2.857,teal],[side*2.338,-2.989,white],
      [side*2.219,3.997,0xa53124],[side*2.337,4.08,0x355a78]]);
  }
  crossing(m,cangqiao,-10.543,2.893,.412,1.082);
  m.box(0,.282,-12.526,5.294,.133,1.174,ash,14);
  house(m,0,-12.506,.419,3.66,1.443,1.457,'south',white,tile,true);
  // Lantern garlands between the rear pair of wine shops.
  festoon(m,[-3.316,1.531,-4.021],[3.316,1.531,-4.021],9,.394);
}

export function waterside(m:DistrictModel,id:string,terrain:Terrain):void{
  if(id==='cn-yangzhou'){
    const [x,z,,,yaw]=districts[id]!.site,c=Math.cos(yaw),s=Math.sin(yaw),base=terrain.at(x,z);
    gateQuarter(m,(u,v)=>terrain.at(x+u*c+v*s,z-u*s+v*c)-base);
  }
  if(id==='cn-wuxi')silkWharf(m);
  if(id==='cn-shaoxing')riceWineLane(m);
}
