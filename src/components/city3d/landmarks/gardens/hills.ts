import {signs,tau} from '../district-kit';
import {type Site,ivory,shale,basalt} from './site';

function kyoto(s:Site){
  // Mirror Pond. Leave the front of the pavilion open and carry the stepping
  // stones around both banks, just below the first band of Japanese maples.
  const {m}=s;
  s.track([[-16,2],[-11,-.7],[-9,-4],[-4,-6],[1,-6.5],[6,-8],[8,-10]],.66,0xc4ab83);
  for(const a of signs){
    for(let j=0;j<14;j++){
      const z=-1.3+j*.435,x=a*(2.97+.45*Math.sin(j*.31)+.18*s.rand());
      const y=s.ground(x,z);
      s.mound(x,y,z,.27+.31*s.rand(),.41,.13+.28*s.rand(),j%2?0x858179:0xb8b098);
      if(j%4===0)s.tree(x+a*.19,z,.43,'cedar',y+.14);
    }
    for(let i=0;i<3;i++){
      const x=(4.1+.73*i)*a,z=1.2-i*1.63,y=s.ground(x,z);
      m.lathe(x,z,[[y-.16,.3],[y+.11,.31],[y+.2,.12],[y+.45,.1],[y+.53,.24]],basalt,5,6);
      m.lamp(x,y+.61,z,.096);
      m.lathe(x,z,[[y+.71,.29],[y+.82,.119],[y+.94,0]],shale,2,6);
    }
    const bank=(x:number,z:number)=>(x<17||z<-17)&&(x<0||x>6||z<-12);
    for(let k=0;k<3;k++)s.grove(40,a*(8+5*k),-13-6*k,7,7,1.47,'cedar',bank);
    s.grove(38,a*7,-14,8,5,1.13,'maple',bank);
    s.grove(25,a*5,10,5,3,.82,'oak',(x,z)=>Math.abs(x)>4||z>11);
  }
  s.lodge(-5.46,-8.53,3.5,1.81,1.32,0x455758);
  s.grove(130,0,-31,21,11,1.75,'fir');
  s.grove(48,-8,-1.4,3.71,3.86,.86,'maple',(x,z)=>x<-6.7||z<-1.7);
  // Low raked pine on the left edge of the pond.
  const y=s.ground(-2.69,1.31);
  m.beam([-2.8,y-.3,1.3],[-2.58,y+.63,1.3],.084,0x643f29);
  m.beam([-2.58,y+.63,1.3],[-2.04,y+.98,1.7],.051,0x643f29,0,.02);
  for(let i=0;i<4;i++){
    const x=-2.72+i*.19,z=1.28+.133*i;
    m.tree(x,y+.32+i*.105,z,.37-i*.031);
    m.beam([-2.58,y+.63,1.3],[x,y+.68+i*.105,z],.027,0x643f29,0,.017);
  }
  // Islets of moss and red maple form a second shore beyond the reflection.
  s.grove(69,15,7,5.83,5.74,.95,'maple',(x,z)=>z>4&&z<12&&x<19);
  s.grove(37,-4.37,-21,4.75,3.32,1.31,'cedar');
}

function shuri(s:Site){
  const {m}=s;
  // The curving gusuku walls follow the hill. Two projecting red-roofed
  // watch houses overlook a switchback approach to the inner striped court.
  for(const a of signs){
    s.track([[a*1.7,9.29],[a*6.3,9.11],[a*9.2,7.47],[a*10.8,2.21],[a*9.4,-6.43],[a*7.55,-8.13],[0,-8.73]],.64,0xd3b597,.85,5);
    s.track([[a*1.6,13],[a*4.8,13.1],[a*8,11.7],[a*12.45,7.74],[a*13,-3.8]],.48,0xb49176,.51,5);
    s.lodge(a*8.54,7.72,2.31,1.59,.92,0xb6422e,0xab3924);
    for(let j=0;j<5;j++){
      const x=a*(1.42+.38*j*j),z=11.54-j*.61;
      s.palm(x,z,.97+.41*s.rand());
      s.marker(x,z-.4,.41);
    }
    for(const z of [-7,-3,1,5])s.marker(a*10.36,z,.94);
    s.grove(36,a*8,-9.7,5,3.2,.74,'oak',(x,z)=>z<-8.3);
  }
  s.track([[0,6.97],[0,14],[-2,16],[-12,16],[-15,18],[-10,21],[-7,24],[-11,28]],1.25,0xd4b390,.15);
  for(let j=0;j<7;j++){
    const z=7.32+j*.25;
    m.box(0,.15-j*.02,z,3.2,.095,.255,ivory,5);
  }
  s.grove(94,-10,19,10,8,1,'oak',(x,z)=>z>14||x>-14);
  s.grove(67,-9,23,8,5,.86,'cedar');
  s.grove(29,1,16,6,3,.98,'oak');
  s.grove(35,-12,10,2,5,.86,'cedar',(x,z)=>x>-13.8);
  s.track([[-12,-8],[-15,-4],[-14,2],[-19,6],[-24,5],[-26,8],[-26,13]],.71,0xcca580,.35,5);
  for(const [x,z] of [[-16,-4],[-20,3.5],[-23,7.6],[-26,-.3]]){
    s.lodge(x,z,2.82,1.79,.81,0xbd5131,0xdec3a4);
    for(let i=0;i<3;i++)s.palm(x+1.86,z+i*.61,1.31+s.rand()*.27);
  }
  s.grove(54,-24,8,4,8,.91,'oak',(x,z)=>x<-21&&z>6&&z<11.5);
}

function namsan(s:Site){
  const {m}=s;
  // A footpath in the pines. A broad vista opens up around the octagonal
  // pavilion. The trail's returns carry a dotted line of warm lights.
  const trail:[number,number][]=[[5,5],[9,6],[14,9],[21,10],[23,12],[16,15],[8,16],[5,19],[10,22],[14,28],[9,31],[-6,32],[-18,24],[-19,15]];
  s.track(trail,.94,0xd2b584,.12);
  for(let i=1;i<trail.length;i++){
    const [x,z]=trail[i], [u,v]=trail[i-1];
    const count=Math.ceil(Math.hypot(x-u,z-v)/1.97);
    for(let k=0;k<count;k++)s.marker(u+(x-u)*k/count+.51,v+(z-v)*k/count,.48);
  }
  for(const a of signs){
    for(let i=0;i<5;i++)s.grove(51,a*(8+3*i),-27+i*14,12,11,1.6,i%2?'fir':'oak',(x,z)=>
      (Math.abs(x)>8||Math.abs(z)>9)&&x>-21&&!(x>12&&z>14&&z<19));
    s.grove(46,6*a,19,10,7,1.21,'maple');
  }
  s.grove(104,4,42,24,13,1.82,'fir');
  const wall:[number,number][]=[[5,22],[17,29],[26,36],[21,45],[17,53],[14,66],[23,82],[39,94],[51,106],[62,109]];
  s.track(wall,.77,0xa89c89,.82,5);
  for(const [i,[x,z]] of wall.entries()){
    s.marker(x,z,1.22);
    if(i%2===1){
      m.box(x,s.ground(x,z)-.67,z,1.44,2.1,1.44,0xa18f79,5);
      m.box(x,s.ground(x,z)+1.41,z,1.72,.24,1.75,shale);
    }
  }
  for(const [x,z] of [[45,55],[28,72],[63,71],[42,82],[64,94],[55,101]])
    s.grove(38,x,z,14,12,1.94,'oak');
  const x=18,z=16,y=s.ground(x,z)+.57;
  m.lathe(x,z,[[y-2.24,2.12],[y,1.81],[y,0]],0x988879,5);
  for(let i=0;i<8;i++){
    const a=tau*i/8,u=x+1.16*Math.cos(a),v=z+1.16*Math.sin(a);
    m.box(u,y,v,.11,1.23,.11,0xa33627);
    m.lamp(u,y+1,v,.105);
  }
  m.lathe(x,z,[[y+1.12,1.74,.19],[y+1.39,1.08,.08],[y+2.05,.13],[y+2.26,0]],0x336766,2,8,3);
}

function acropolis(s:Site){
  const {m}=s;
  // Cut limestone strata into the slopes, avoiding a second cylindrical
  // plinth. Olive groves flank the climb and broken column drums line the path.
  s.track([[-11,17],[-7,16],[-4,13],[1,13],[6,12],[10,6],[10,1],[13,-5],[14,-12],[8,-17],[2,-18]],1.27,0xd6bd98,.136);
  for(const a of signs){
    for(let i=0;i<31;i++){
      const t=i/31*Math.PI,spread=1.15+.38*s.rand();
      const x=.9+a*5.37*spread*Math.sin(t),z=8.84*spread*Math.cos(t)-.7;
      const r=1.52+.68*s.rand();
      s.outcrop(x,z,r,r*.88,.82+s.rand()*.81,i%3===0?0xb19b8b:0xc4ac92);
      if(i%5===0)s.marker(x,z,1.58);
      if(i%3===0)s.tree(x+a*1.58,z,.44+s.rand()*.48,'olive');
    }
    for(let i=0;i<24;i++){
      const x=a*(12.6+3*s.rand()),z=-12+i*.97;
      s.outcrop(x,z,1.35,1.17,.42+.69*s.rand(),0xc9ab88);
    }
    s.grove(95,a*16,-4,7,19,1,'olive');
    s.grove(60,a*12,-24,10,9,1.13,'cypress');
    s.grove(66,a*12,21,12,9,1.1,'olive');
  }
  for(let i=0;i<9;i++){
    const x=-5+i*1.32,z=10.34+.31*Math.sin(i),y=s.ground(x,z);
    const h=.42+(i%3===1?1.1:.32)*s.rand();
    m.lathe(x,z,[[y-.52,.42],[y+.22,.41],[y+.28,.33],[y+h,.32],[y+h,0]],ivory,27,10);
  }
  // The stepped cavea below the south escarpment sits on an exposed spur.
  const x=-11,z=9;
  for(let i=0;i<10;i++){
    const r=1.67+i*.243,h=s.ground(x,z)+i*.136;
    const rows=[];
    for(let k=0;k<=28;k++){
      const q=(k/28-.5)*3.38,u=Math.cos(q),v=Math.sin(q);
      const point=(d:number,y:number):[number,number,number]=>[x+d*u,y,z+d*v];
      rows.push([point(r,h-1.7),point(r,h),point(r+.244,h),point(r+.244,h-1.7)]);
    }
    m.surface(rows,i%2?0xcfa981:0xe4cbab,5,false);
  }
  for(let j=-5;j<=5;j++){
    const y=s.ground(x-.7,z+j*.73);
    m.box(x-.7,y-.3,z+j*.73,.41,2.04,.32,ivory,5);
    m.box(x-.7,y+1.7,z+j*.73,.53,.27,.78,ivory,5);
  }
}

function calton(s:Site){
  // Calton Hill is between the initial camera and Princes Street when zooming
  // back. Spread the landscaping east of the hotel, not across its facade.
  const {m}=s;
  s.track([[-32,7],[-39,9],[-48,4],[-53,3],[-66,4],[-72,6],[-63,11],[-55,13],[-49,19]],.83,0xccbb9e,.12);
  s.track([[-49,4],[-44,-1],[-54,-4],[-61,-1],[-66,4]],.76,0xc4b694,.13);
  const x=-51,z=7,y=s.ground(x,z)+.78;
  m.box(x,y-2.65,z,2.33,2.65,7.42,0x958375,5);
  for(let j=0;j<3;j++)m.box(x,y+j*.13,z,2.43-j*.22,.14,7.58-j*.22,ivory,5);
  for(let i=0;i<12;i++){
    const v=z+(i-5.5)*.553;
    m.lathe(x-.63,v,[[y+.38,.22],[y+.5,.17],[y+2.14,.15],[y+2.28,.24]],ivory,5,8);
    if(i%3===1)s.marker(x-.99,v,.56,y+.35);
  }
  m.box(x-.63,y+2.27,z,.53,.48,6.84,ivory,5);
  const u=-48,v=1,b=s.ground(u,v);
  m.lathe(u,v,[[b-1,1.02],[b+.83,.87],[b+1.23,.61],[b+3.64,.53],[b+3.66,.76],[b+3.96,.76],[b+3.97,.43],[b+4.52,.42],[b+4.53,0]],0x998575,14,12);
  m.beam([u,b+4.5,v],[u,b+5.87,v],.045,basalt);
  m.orb(u,b+5.33,v,.17,.17,0xf3c394,17);
  s.track([[-88,12],[-85,8],[-81,6],[-77,7],[-72,6]],.71,0xb89d79,.13);
  s.track([[-76,16],[-79,12],[-81,6]],.53,0xb89d79,.14);
  for(let i=0;i<32;i++){
    const z=-5+i*.76,x=-67+.46*i+1.97*Math.sin(i*.4);
    if(z>3&&z<5||z>9&&z<13)continue;
    s.outcrop(x,z,.76+s.rand(),.81,.35+.53*s.rand(),0x918473);
    s.tree(x-.75,z,.53+s.rand()*.41,'cedar');
  }
  // The dolly-out sight line passes through (−75, 9). Keep it open to
  // reveal the colonnade, with tree lines framing both sides of the shot.
  s.grove(62,-75,5,9,9,.83,'oak',(x,z)=>z<1||z>12);
  // Short gorse on the exposed slope, with light posts marking the ascent.
  for(const [x,z] of [[-72,2],[-72,10],[-77,9],[-81,3],[-83,10],[-64,7],[-55,10]]){
    s.grove(28,x,z,3.1,1.85,.41,'cedar');
    s.grove(6,x,z,1.5,1.25,.52,'maple');
  }
  for(const [x,z] of [[-84.2,8.3],[-78.8,7.1],[-73.1,6.6],[-69.2,4.6],[-64.3,3.4]])s.marker(x,z,.71);
  s.grove(64,-58,15,11,3,.96,'maple');
  s.grove(68,-46,-3,12,4,.91,'oak',(x,z)=>x>-47||z<-1);
  s.grove(71,-39,9,6,5,.88,'fir');
  for(let i=0;i<8;i++)s.marker(-62+i*2.5,4.48,.74);
  // A second, lower band along the gardens towards Castle Rock.
  s.grove(75,25,-10,13,4,.91,'oak');
  s.grove(110,67,-11,13,7,1.14,'fir');
}

export const hills:Record<string,(s:Site)=>void>={'jp-kyoto':kyoto,'jp-naha':shuri,'kr-seoul':namsan,'gr-athens':acropolis,'gb-edinburgh':calton};
