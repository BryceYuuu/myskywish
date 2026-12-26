import {DistrictModel,signs,tau,type V} from './district-kit';
import {walkers} from './street-life';
import {arch} from './harbour-lights';
import {hip,medallion} from './civic-squares';
import {pediment} from './city-arches';
import {cityHash} from '../city-data';

const plaster=0xf3e6d2, copper=0x374c50, shutter=0x324640, limestone=0xd7c19b;

function spire(m:DistrictModel,x:number,base:number,r:number,h:number){
  const z=1.72;
  m.lathe(x,z,[[base,r],[base+.14,r*1.04],[base+.22,r*.82],[base+h*.84,r*.08],[base+h*.9,0]],copper,15);
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    m.beam([x+r*1.04*Math.cos(a),base+.14,z+r*1.04*Math.sin(a)],[x,base+h*.915,z],.014,0x91a190,19);
  }
  m.orb(x,base+h*.889,z,.045,.071,0xe7bd65,10);
  m.beam([x,base+h*.87,z],[x,base+h*1.045,z],.014,0xefd17f,10);
  m.beam([x-.072,base+h*.978,z],[x+.072,base+h*.978,z],.014,0xefd17f,10);
}

function cabildo(m:DistrictModel,s:number){
  const x=s*3.58,wall=s<0?0xc6a47d:0xd7c4a9;
  m.box(x,.21,-.02,3.62,1.53,3.56,wall,5);
  for(let i=-4;i<=4;i++){
    const u=x+i*.4;
    for(let j=0;j<2;j++){
      const y=.23+.746*j;
      arch(m,(a,b,c)=>[u+a,y+b,2.08+c],.4,.736,.12,j===0?limestone:wall,7);
      m.box(u,y,1.772,.237,.534,.055,shutter,6);
      m.box(u,y+.334,1.809,.24,.026,.035,plaster);
      m.box(u,y,1.807,.016,.53,.023,plaster);
      m.box(u+.198,y+.443,2.039,.126,.048,.15,plaster);
      if(j===0)continue;
      for(let k=-2;k<=2;k++)m.box(u+k*.073,y,2.17,.012,.192,.012,copper);
    }
    m.box(u,2.075,1.697,.205,.26,.19,plaster);
    m.box(u,2.092,1.797,.135,.182,.018,copper,6);
    pediment(m,u,1.811,2.32,.24,.083,.173,limestone);
  }
  for(const [y,c] of [[.928,plaster],[1.706,plaster],[1.153,copper]]){
    m.box(x,y,2.076,3.72,y===1.153?.022:.072,.24,c);
  }
  hip(m,x,.09,3.75,4.06,1.78,.78,s<0?0x46535b:0x656263);
  if(s<0){
    pediment(m,x,2.18,1.767,1.36,.31,.326,limestone);
    m.box(x,2.51,.11,.62,.48,.62,plaster,5);
    m.lathe(x,.11,[[2.96,.472],[3.19,.334],[3.26,.22],[3.42,.051]],copper,15,12);
    m.beam([x,3.38,.11],[x,3.9,.11],.019,0xc5ac84);
  }
  for(let j=-2;j<=2;j++){
    m.box(x+j*.686,2.374,-.92,.167,.392,.24,wall,5);
    m.box(x+j*.686,2.738,-.92,.211,.072,.29,plaster);
  }
}

function equestrian(m:DistrictModel){
  const z=8.06;
  m.lathe(0,z,[[.25,.59],[.36,.56],[.41,.386],[.94,.32],[.98,.391],[1.065,.385],[1.065,0]],0x827c72,5,8);
  const bronze=0x3c5048;
  m.beam([-.21,1.23,z],[.15,1.38,z],.092,bronze,19,.109);
  m.beam([.11,1.37,z],[.253,1.57,z],.074,bronze,19,.05);
  m.beam([.25,1.57,z],[.365,1.51,z],.047,bronze,19);
  m.beam([-.22,1.28,z],[-.378,1.08,z],.022,bronze,19);
  for(const s of signs){
    m.beam([-.196,1.28,z+.06*s],[-.12,1.06,z+.06*s],.031,bronze,19,.022);
    m.beam([.16,1.33,z+.06*s],[.285,1.337+s*.04,z+.06*s],.021,bronze,19);
    m.beam([.285,1.337+s*.04,z+.06*s],[.258,1.235+s*.04,z+.06*s],.018,bronze,19);
  }
  m.lathe(-.052,z,[[1.35,.068],[1.566,.058],[1.625,.03]],bronze,19);
  m.orb(-.046,1.67,z,.051,.059,bronze,19);
  m.beam([-.04,1.556,z],[-.179,1.762,z+.093],.021,bronze,19);
  m.orb(-.18,1.76,z+.093,.076,.022,bronze,19);
}

export function jacksonSquare(m:DistrictModel){
  m.box(0,-.12,.29,11.38,.33,5.91,0xb09980,8);
  m.box(0,.21,0,2.53,1.97,3.58,plaster,5);
  pediment(m,0,1.89,2.18,2.47,.733,3.67,plaster);
  for(const s of signs){
    cabildo(m,s);
    for(let j=0;j<5;j++){
      m.box(1.267*s,.826,-1.45+j*.562,.056,.872,.206,0x4e6776,21);
      m.box(1.29*s,.21,-1.726+j*.562,.111,1.935,.082,limestone,14);
    }
    const x=s*1.039;
    m.box(x,.21,1.615,.584,2.68,.786,plaster,14);
    for(const y of [1,2.19,2.82])m.box(x,y,1.625,.679,.088,.871,limestone,14);
    for(const y of [1.21,2.29]){
      m.box(x,y,2.011,.255,.451,.041,shutter);
      arch(m,(a,b,c)=>[x+a,y+b,2.071+c],.354,.541,.061,plaster);
      for(let j=1;j<6;j++)m.box(x,y+j*.056,2.045,.246,.016,.035,copper);
    }
    spire(m,x,2.88,.396,1.273);
  }
  for(let i=-1;i<=1;i++){
    const x=i*.485;
    arch(m,(u,v,d)=>[x+u,.21+v,2.053+d],.485,.836,.121,plaster);
    m.box(x,.21,1.804,.301,.636,.058,0x5b4539,3);
    m.box(x,1.21,1.803,.246,.499,.05,0x505558,21);
    arch(m,(u,v,d)=>[x+u,1.21+v,1.895+d],.35,.596,.078,plaster);
    for(let k=-3;k<=3;k++)m.box(x+.062*k,1.033,2.132,.011,.192,.012,copper);
  }
  m.box(0,1.018,1.945,1.53,.056,.446,limestone);
  m.box(0,1.216,2.138,1.49,.027,.022,copper);
  m.box(0,2.68,1.65,.785,.941,.762,plaster,14);
  for(const y of [2.665,3.48,3.619])m.box(0,y,1.65,.882,.075,.868,limestone);
  medallion(m,3.106,2.04,.314,true);
  spire(m,0,3.648,.543,1.938);
  // The iron fence opens onto a pair of diagonal shell paths and a circular parterre.
  m.box(0,-.035,8.07,10.43,.26,9.66,0x65764d);
  for(const s of signs){
    m.surface([3.39,12.74].map((z,i):V[]=>signs.map(k=>[s*(i?-5:5)+k*.246,.232,z])),0xc4b592,8,false);
    m.box(s*4.91,.223,8.089,.36,.022,9.48,0xb9a582,8);
    for(let i=0;i<9;i++){
      const x=s*(.72+i*.523);
      m.box(x,.225,3.41,.032,.346,.034,copper);
      for(let k=1;k<6;k++)m.box(x+s*k*.087,.225,3.41,.009,.24,.01,copper);
    }
    m.box(s*3,.451,3.41,4.62,.025,.029,copper);
    for(let i=0;i<7;i++){
      const z=4.32+i*1.24;
      m.tree(s*(4.002+.474*cityHash(i)),.221,z,.62+.427*cityHash(7+i));
      if(i%2===0){
        m.lathe(2.84*s,z,[[.22,.078],[.36,.049],[.81,.022],[.87,.065]],copper,19);
        m.lamp(2.84*s,.941,z,.061);
      }
    }
  }
  m.box(0,.224,8.07,.825,.038,9.66,0xd4bf9c,8);
  m.lathe(0,8.06,[[.221,1.92],[.277,1.92],[.277,0]],0xc5b18d,8,36);
  m.lathe(0,8.06,[[.215,2.19],[.358,2.17],[.358,1.92],[.235,1.92]],0x384f32,0,36);
  equestrian(m);
  walkers(m,.219,[[-.72,2.51,0x344456],[-.598,2.56,0xce9d49],[.859,2.87,0x807f68],[2.21,2.71,0x557d72],[2.29,2.691,0x60423e],[-3.278,2.63,0x883731]]);
  for(const s of signs)for(const z of [4.24,5.92]){
      const x=s*3.39;
      for(let j=0;j<3;j++)m.box(x+j*.059,.314,z,.044,.024,.641,0x73462d);
      for(const end of signs)m.box(x+.058,.222,z+end*.235,.138,.093,.041,copper);
    }
  for(let j=0;j<24;j++){
      const a=j*tau/24;
      m.orb(2.091*Math.cos(a),.353,8.061+2.091*Math.sin(a),.128,.105,j%3?0x415b33:0x495f3e);
  }
}
