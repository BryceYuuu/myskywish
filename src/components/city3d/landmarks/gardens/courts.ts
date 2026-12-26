import {signs} from '../district-kit';
import {type Site,type Plan,basalt,ivory,shale} from './site';

function pass(s:Site){
  // Jiayuguan. Follow the shore outside the bastion. The inner walls return
  // into the mountainside, with parapets dropping down to a sheltered barbican.
  const {m}=s,loess=0xc08c57;
  s.track([[-9,-6.4],[12,-6.4],[12,4],[16,7],[16,16],[5,16]],.97,loess,1.09);
  s.track([[-9,-6.4],[-9,7],[-11,10],[-11,16],[-3,16]],.83,loess,1.09);
  for(const [x,z] of [[-9,-6.4],[12,-6.4],[16,16],[-11,16]]){
    const y=s.ground(x,z);
    m.box(x,y-.33,z,2.1,1.93,2.1,loess,5);
    m.box(x,y+1.6,z,1.68,.69,1.56,0x774327,3);
    m.roof(x,y+2.29,z,2.46,2.32,.67,shale,.7,4);
    for(const a of signs)m.lamp(x+.76*a,y+2.14,z+.85,.11);
  }
  for(let i=0;i<=21;i++){
    const x=-8.5+i*.94;
    m.box(x,1.09,-6.4,.48,.32,.79,loess,5);
    if(i%4===0)s.marker(x,-5.5,.68,.24);
  }
  for(const [x,z] of [[-7,9],[6,-3.4],[8,10],[10,10],[8,13],[10,13]])s.lodge(x,z,1.66,2,.75,0x625254);
  s.track([[0,6.87],[0,13],[1,16],[2,22],[5,25],[13,31],[18,39]],1.7,0xcb9861,.18);
  s.track([[16,7],[23,7],[32,3],[37,2],[43,-4],[57,-12]],.93,loess,.94);
  for(let i=0;i<48;i++){
    const x=18+i*.83,z=4.55-.54*(x-25);
    s.mound(x,s.ground(x,z),z,.88,1.8,.9*s.rand()+.36,0x9a7452);
  }
  for(let i=0;i<26;i++)s.tree(-11.92+s.rand()*.66,9+i*.73,.33+s.rand()*.19,'poplar');
  s.grove(51,4,-21,12,6,.53,'poplar',(x,z)=>x>0||z<-18);
  s.grove(66,13,22,11,5,.66,'olive');
  // Low oasis scrub follows the southern bank. Groups of low ridges and
  // outlying beacon towers break up the long desert view behind the gate.
  for(const [x,z] of [[-29,-17],[-33,-3],[-19,12],[-16,23],[22,13],[24,-28],[14,-17]])
    s.grove(23,x,z,4.67,2.23,.47,'olive',(x,z)=>x>0||z>11||x<-28);
  for(let j=0;j<4;j++){
    const x=23+11*j,z=6.8-6.2*j,y=s.ground(x,z);
    m.lathe(x,z,[[y-.89,1.7],[y+1.86,1.24],[y+1.88,1.41],[y+2.12,1.4],[y+2.12,0]],loess,5,4);
    s.marker(x,z,.22,y+2.12);
  }
  // A low gravel shoulder rises gradually into a poplar windbreak. Keep
  // an open corridor behind the parapet so that the eagle reads in silhouette.
  for(let i=0;i<16;i++){
    const z=-24.5+2.85*Math.sin(i*.75)-2.1*s.rand(),x=3+i*2.43;
    s.outcrop(x,z,2.04+1.3*s.rand(),1.07+s.rand(),.24+.31*s.rand(),0x967c5c);
    s.grove(9,x,z-.9,2.5,1.94,.58,i%4?'olive':'poplar');
  }
  // Trace the banks of the spring instead of leaving a straight water cut
  // against the wall. Small riprap, poplar pockets and reeds flank the path.
  s.track([[-11,13],[-23,11],[-31,12.6],[-37,15],[-41,21]],.68,0xb88855,.15);
  s.track([[-25,5],[-24,-2],[-30,-9],[-33,-15],[-30,-22],[-25,-27],[-15,-26],[-7,-22],[4,-17],[13,-14],[14,-5],[12,2]],.86,0xb89972,.17);
  s.track([[16,11],[23,15],[30,16],[36,20],[38,26],[30,32],[21,33],[13,31]],.86,0xb89a67,.14);
  for(const [x,z] of [[-30,1],[-34,-7],[-35,-17],[-21,-28],[-9,-24],[10,-20],[18,-13],[18,-6],[26,-5],[28,12],[33,17],[34,25],[-24,15],[-32,16],[-20,27],[-13,32]]){
    s.grove(18,x,z,4.7,3.32,.78,'olive',(x,z)=>x>9||x<-30&&z<3||z>13||z<-25);
    for(let i=0;i<4;i++){
      const u=x+s.rand()*1.87,v=z+.32*i;
      s.mound(u,s.ground(u,v),v,.56,.43,.23+s.rand()*.13,0x6c762f,4);
    }
  }
  s.lodge(29.67,21.3,4.19,2.13,1.12,0x644937,0xc69262);
  s.lodge(24,28,3.63,2.17,.95,0x5b5247,0xc9996c);
  s.lodge(-28,19,3.84,2.36,.94,0x735444,0xb88349);
  for(let j=0;j<5;j++){
    const z=18.5+j*2.31;
    s.lodge(-6.1-.29*j,z,3.7,1.69,.81,j%2?0x4b5356:0x614438,0xb68a62);
  }
  s.track([[-2.54,16],[-2.8,24],[-1,27],[6.54,26]],.88,0xc29b79,.12);
  for(let i=0;i<8;i++)s.marker(i%2?1.9:-1.63,8+i*1.82);
}

function twinPagodas(s:Site){
  // Taiyuan. Cypress avenue through a peony garden, a covered verandah, and
  // pavilions linking the hillside monastery to both extremities of the park.
  const {m}=s;
  s.track([[0,7.42],[0,19],[4,24],[4,28],[8,33],[16,34],[22,29]],1.5,ivory,.13);
  s.track([[-8,-7],[-8,-12],[-3,-15],[9,-15],[17,-9],[21,4],[14,13],[0,13],[-17,13],[-21,1],[-18,-14],[-8,-12]],.73,0xc8b899);
  for(const a of signs){
    s.lodge(15*a,-11,5,2.43,1.38,shale);
    s.lodge(18*a,8,2.35,2.35,1.33,0x356561);
    for(let k=0;k<6;k++){
      const x=10.94*a,z=-6.04+2.4*k;
      m.box(x,-.15,z,1.11,.35,2.41,basalt,8);
      for(const b of signs)m.box(x+.47*b,.2,z-1,.105,.77,.105,0x9a3427);
      m.roof(x,.95,z,1.46,2.59,.37,shale,.16,3);
      s.marker(x-.67*a,z,.61,.17);
    }
    for(let i=0;i<10;i++)s.tree(a*1.51,8.38+i*1.22,.46,'cypress');
    for(let j=0;j<6;j++){
      const x=a*(4+j%3*3.2),z=j<3?10:16;
      m.box(x,.01,z,2.5,.18,1.91,0x526939);
      for(let k=0;k<9;k++)
        s.mound(x+.73*(k%3-1),.19,z+.49*(Math.floor(k/3)-1),.39,.3,.27,k%2?0xe99194:0xf4beaa,4);
    }
    s.grove(95,a*25,0,10,19,1.27,'fir',(x,z)=>x>0||x>-31&&z>-7);
    s.grove(85,a*19,25,18,11,1.14,'oak',(x,z)=>x>-23&&(z<28||x>7));
    s.grove(54,a*6,-17,8,4,.97,'maple',(x,z)=>z>-16||(x<0||x>10)&&z>-20);
  }
  s.lodge(0,-10.67,8.1,2,1.22);
  s.track([[5,24],[14,24],[22,29],[31,27],[36,18],[39,8],[36,-3],[25,-9],[17,-9]],.81,0xc3a279,.13);
  s.track([[-14,13],[-16,18],[-11,22],[-3,24],[4,24]],.73,0xb59d74,.15);
  s.lodge(32,15,3.58,1.94,1.47);
  s.lodge(24,22,5.92,2.66,1.56,0x3f5753);
  s.grove(77,34,19,6,10,1.14,'cedar');
  s.grove(55,-14,23,9,5,.87,'oak',(x,z)=>z<28);
  // Lower lake walk and an outer orchard, separated by open strips of lawn.
  s.track([[-19,15],[-25,22],[-25,25],[-20,28],[-12,28],[-2,26],[4,24]],.72,0xbd9e75,.14);
  s.track([[26,-10],[33,-15],[42,-11],[44,3],[39,8]],.64,0xbd9e75,.13);
  s.lodge(-23.5,25.2,2.56,2.15,1.28,0x437159);
  for(const [x,z] of [[-29,13],[-28,22],[-16,26],[25,-18],[36,-17],[43,-7],[44,11],[39,27],[32,32],[23,37],[12,40]])
    s.grove(23,x,z,5.55,4.51,.97,'oak',(x,z)=>x>14||x>-32&&z<27);
}

function charbagh(s:Site){
  // Humayun's tomb. Four-part garden, crossed rills and sunken beds.
  const {m}=s, red=0xb05d3d, lawn=0x487246;
  for(const a of signs){
    for(const b of signs){
      const x=8.9*a,z=9.4*b;
      m.box(x,-.11,z,16.43,.14,17.51,lawn);
      for(const k of [0,1]){
        const u=k?x:13*a,v=k?13*b:z;
        m.box(u,.032,v,k?16.5:.53,.036,k?.53:17.6,0xcd9266,8);
        m.box(u,.07,v,k?16.25:.15,.024,k?.15:17.4,0x37788a,7);
      }
      for(let j=0;j<7;j++){
        s.tree(a*(1.58+j*1.63),b*14.21,.49,'cypress');
        s.tree(a*14.27,b*(1.61+j*1.71),.53,'cypress');
      }
      m.lathe(13*a,13*b,[[.02,1.21],[.21,1.21],[.21,.91],[.12,.91]],ivory,5);
      m.lathe(13*a,13*b,[[.15,.92],[.15,0]],0x328087,7);
      for(let i=0;i<3;i++)s.marker(a*(2+i*4.5),b*12.47,.4,.04);
      for(let i=0;i<4;i++){
        const u=(8.26+i%2*2.98)*a,v=(8.96+Math.floor(i/2)*2.26)*b;
        m.box(u,.031,v,2.76,.092,1.95,i%2?0x658d37:0x547335);
        for(const side of signs)m.box(u+side*1.18,.113,v,.17,.128,1.79,0x2c6231);
      }
      s.grove(34,12*a,21*b,10,2.46,1,'oak');
      s.grove(42,19*a,9*b,2.4,9,1.16,'olive');
    }
    for(const lateral of [true,false]){
      const dir=lateral?1:0,across=1-dir,delta=lateral?7.58:8.29;
      const l=18.8-delta,mid=(delta+l*.5)*a;
      m.box(mid*dir,0,mid*across,dir?l:1.67,.14,dir?1.67:l,0xcf976f,8);
      m.box(mid*dir,.14,mid*across,dir?l:.42,.02,dir?.42:l,0x4d8799,7);
      const x=dir*18*a,z=across*18*a;
      for(const sign of signs){
        const u=x+across*sign*1.41,v=z+dir*sign*1.41;
        m.box(u,-.1,v,1.12,1.94,1.12,red,5);
        m.lathe(u,v,[[1.84,.81],[1.96,.82],[2.31,.47],[2.45,0]],ivory,14);
      }
      m.box(x,1.29,z,dir?1:3.1,.54,dir?3.1:1,red,5);
      m.box(x,1.82,z,dir?1.3:3.1,.12,dir?3.1:1.3,ivory);
    }
  }
  s.grove(98,0,-29,20,7,1.29,'oak');
  for(const b of signs){
    s.track([[-17.91,1.56*b],[-17.91,18.77*b],[17.91,18.77*b],[17.91,1.56*b]],.46,0xb96e4b,.39,5);
    s.grove(52,28*b,-4,5,15,1.22,'cedar');
  }
}

function causeway(s:Site){
  // Angkor. The processional axis reaches across two pools to an outer gate.
  const {m}=s;
  const path:Plan[]=[[0,7.88],[0,25],[0,41],[0,51],[0,66]];
  s.track(path,2.4,0xb9a17e,.17);
  for(const a of signs){
    const x=a*7.1;
    m.box(x,-.05,20.7,7.5,.1,6.3,0x397669,7);
    for(let j=0;j<15;j++){
      const z=8.55+2.3*j;
      m.box(1.13*a,.16,z,.16,.37,.17,0xb7a488,14);
      m.box(1.13*a,.5,z,.21,.12,2.31,basalt);
      if(j%3===0)s.marker(1.14*a,z,.61,.12);
      s.palm(a*(2.46+s.rand()),z,1.98+s.rand()*.73);
    }
    for(let i=-5;i<=5;i++){
      const z=i*2.32;
      m.box(a*15.62,0,z,1.43,.72,2.34,0xa28e71,5);
      m.box(a*15.62,.72,z,1.02,.32,2.34,basalt);
      m.box(a*15.62,1.04,z,.59,.23,2.34,0x716453);
    }
    for(const z of [-11.72,11.72]){
      m.box(8.49*a,0,z,14.3,.83,1.51,0xb09670,14);
      m.box(8.49*a,.83,z,14.3,.27,.87,0x726759,5);
      for(let k=0;k<10;k++)m.box(a*(1.72+k*1.47),.17,z+.76,.46,.55,.07,0x503628,3);
    }
    for(const z of [-11.7,11.7,36.5]){
      const u=a*(z===36.5?2.14:15.7);
      m.lathe(u,z,[[0,1.61],[1.35,1.43],[1.5,1.54],[1.9,.97],[2.4,.82],[2.66,.89],[3.57,.26],[3.78,0]],0x998065,5,8);
    }
    s.grove(172,31*a,-3,12,40,1.76,'oak',(x,z)=>z<7||Math.abs(x)>30);
    s.grove(76,12*a,-25,14,12,1.66,'cedar');
    s.grove(84,16*a,33,12,8,1.52,'oak',(x,z)=>x>0||x<-25||x>-17);
  }
  m.box(0,1.69,36.5,4.43,.42,1.64,basalt,5);
  for(const a of signs){
    for(let j=0;j<8;j++){
      const x=a*(4+j*3.3);
      m.box(x,0,36.5,3.36,1.27,1.26,0xa3835c,5);
      m.box(x,1.26,36.5,3.39,.32,1.57,basalt,5);
      for(const b of signs)m.box(x+.76*b,.38,37.14,.71,.56,.04,0x513c2a,3);
    }
    s.track([[a*13,12],[a*13,26],[a*8,30],[a*3,30]],.87,0xaf8866,.12);
    for(let j=0;j<5;j++)s.palm(a*(11.7+.67*s.rand()),j*2.68+14,1.91+.57*s.rand());
  }
}

export const courts:Record<string,(s:Site)=>void>={
  'cn-jiayuguan':pass,'cn-taiyuan':twinPagodas,'in-new-delhi':charbagh,'kh-siem-reap':causeway,
};
