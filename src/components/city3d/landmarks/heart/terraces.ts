import {DistrictModel,signs,ivory,tau,type V} from '../district-kit';
import {walkers} from '../street-life';
import {bronze,dark,granite,pale,saffron} from './details';

export function stockholm(m:DistrictModel){
  const copper=0x486d70,iron=0x28343e;
  // A warm walk behind the limestone colonnade and a descending lakeside quay.
  m.box(0,-.695,4.396,15.54,.92,.612,granite,5);
  m.box(0,.203,4.534,15.59,.04,.342,pale,14);
  m.box(-1.194,.221,3.238,11.386,.064,.663,granite,14);
  for(let j=0;j<14;j++){
    const x=-6.205+j*.771;
    m.box(x,.331,3.138,.517,.821,.042,0x6b4834,23);
    m.box(x,1.142,3.186,.614,.061,.155,copper);
    if(j%2===0){
      m.beam([x,1.447,3.392],[x,1.246,3.392],.013,iron);
      m.lamp(x,1.191,3.392,.057);
    }
    m.box(x,2.853,2.975,.421,.099,.042,0x883a26);
  }
  m.box(-1.191,1.598,3.217,11.454,.039,.685,bronze);
  for(const side of signs){
    // Three gold open crowns against the tower's red brick face.
    for(const [y,u] of [[4.004,-.268],[4.004,.268],[3.539,0]]){
      const p=(x:number,b:number):V=>side>0?[5.57+u+x,y+b,3.572]:[6.684,y+b,2.46+u+x];
      m.surface([[-.187,.165],[-.092,.022],[0,.192],[.092,.022],[.187,.165]].map(([x,b])=>[p(x*.76,-.086),p(x,b)]),saffron,17,false);
      m.beam(p(-.153,-.114),p(.153,-.114),.023,saffron,17);
    }
    m.box(5.57+side*.379,.228,3.579,.134,1.113,.114,granite,14);
    m.lamp(5.57+side*.564,1.348,3.639,.076);
  }
  m.box(5.57,.23,3.568,.681,1.09,.091,0x633424,23);
  m.box(5.57,1.325,3.586,1.104,.106,.354,pale,14);
  // Handrails alternate between mooring chains and open landing steps.
  for(let i=-7;i<=7;i++){
    const x=i*1.04;
    m.lathe(x,4.583,[[.229,.066],[.454,.054],[.475,.083],[.503,.084],[.512,0]],iron,0,8);
    if(i===7||i===-3||i===2)continue;
    m.beam([x,.439,4.583],[x+.52,.348,4.583],.012,iron);
    m.beam([x+.52,.348,4.583],[x+1.04,.439,4.583],.012,iron);
  }
  for(const s of signs){
    for(let i=0;i<3;i++)m.box(s*2.6,-.423,4.728+.139*i,.989,.625-i*.069,.162,granite,14);
    for(const j of [-1,1]){
      m.box(s*5.178+j*.289,.22,4.091,.064,.091,.316,iron);
      m.box(s*5.178+j*.289,.29,3.937,.063,.174,.058,iron);
    }
    m.box(s*5.178,.298,4.091,.874,.046,.305,0x91613e);
    m.box(s*5.178,.373,3.945,.874,.086,.052,0x91613e);
    walkers(m,.225,[[s*3.832,4.09,0xb5472b],[s*3.999,4.129,ivory],[s*1.424,3.834,copper],[s*.894,3.711,dark]]);
  }
}

export function nanning(m:DistrictModel){
  const jade=0x388276,glass=0x316172;
  // Cap the original luminous deck, leaving only a narrow lit setback. A
  // planted public terrace turns the podium into part of the pedestrian grid.
  m.box(0,2.371,0,12.123,.073,11.151,0x57676a,8);
  m.box(0,-1.153,0,17.865,1.361,17.913,0xb3aa96,8);
  for(const a of signs){
    const x=a*5.187;
    m.box(x,2.439,0,1.276,.174,9.92,0x596958,14);
    m.box(x,2.613,0,1.179,.045,9.851,0x416850);
    m.box(0,2.439,a*4.683,8.666,.174,1.318,0x596958,14);
    m.box(0,2.613,a*4.683,8.562,.045,1.217,0x416850);
    for(let j=-3;j<=3;j++){
      m.tree(x,2.658,j*1.449,.63+.175*Math.cos(j*3+a));
      m.tree(j*1.29,2.658,a*4.656,.567+.179*Math.sin(j+a));
      m.tree(a*7.823,.211,j*2.47,.945+.214*Math.sin(j*2+a));
      if(j!==0)m.tree(j*2.061,.211,a*8.117,.85+.164*Math.cos(j*3+a));
    }
    for(let j=-3;j<=3;j++){
      m.box(j*1.824,.235,a*5.629,.082,2.193,.172,0x92a9ac);
      m.box(a*6.134,.235,j*1.619,.165,2.193,.088,0x92a9ac);
    }
    for(const d of signs){
      m.box(a*5.32,.212,d*7.214,3.536,1.141,1.68,glass,16);
      m.box(a*5.32,1.323,d*7.214,3.756,.157,1.81,jade,14);
      m.box(a*5.32,1.462,d*7.214,3.787,.052,1.817,saffron,17);
    }
    // Curved glazed portico with independent radial beams.
    const pos=(t:number,d:number,h:number):V=>[3.278*t,h,a*(5.615+d*(1-.347*t*t))];
    m.surface(Array.from({length:17},(_,i)=>{
      const t=i/8-1,h=1.229+.664*(1-t*t);
      const q=pos(t,2.166,h);
      m.beam(pos(t,0,h),q,.039,ivory);
      if(i%4===0)m.beam(q,pos(t,1.854,.21),.092,granite);
      return [pos(t,0,h),q,pos(t,2.166,h-.096),pos(t,0,h-.096)];
    }),glass,16);
    for(let i=0;i<16;i++){
      const q=(t:number)=>pos(t,2.193,1.229+.664*(1-t*t));
      m.beam(q(i/8-1),q((i+1)/8-1),.046,saffron,10);
    }
    walkers(m,.211,[[a*1.659,8.199,dark],[a*1.88,8.333,ivory],[a*2.09,8.257,jade]]);
  }
  // A hollow crown lets the original asymmetrical high point read in silhouette.
  for(let j=0;j<24;j++){
    const a=j*tau/24,x=Math.cos(a),z=Math.sin(a),y=38.82+1.21*x;
    m.beam([3.099*x,y,2.567*z],[2.976*x,y+.466,2.478*z],.054,ivory,17);
    m.beam([2.976*x,y+.466,2.478*z],[2.976*Math.cos(a+tau/24),39.286+1.21*Math.cos(a+tau/24),2.478*Math.sin(a+tau/24)],.063,jade,17);
  }
}
