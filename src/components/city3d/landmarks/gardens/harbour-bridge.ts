import {signs,type V} from '../district-kit';
import {type Site,ivory} from './site';

/** Pylon axes read from the two pairs of bridge footings in the city file.
 * Coordinates below are along, above and across the carriageway centreline.
 * A single trussed span keeps the actual shipping channel clear. */
export function harbourBridge(s:Site){
  const {m}=s,steel=0x394850,warm=0xfcb862,stone=0xb4a392;
  const at=(t:number,y:number,d:number):V=>[-52.14-.251*t+.968*d,y,-40.04+.968*t+.251*d];
  const deck=(t:number)=>4.46-.018*Math.max(0,Math.abs(t)-4);
  const arc=(t:number,upper=false)=>11.41-10.12*(t/25.2)**2+(upper?1.58+2.43*(t/25.2)**2:0);
  const rail:V[][]=[];
  for(let j=-14;j<=14;j++){
    const t=j*2.1,h=deck(t);
    rail.push([at(t,h-.33,-2.28),at(t,h,-2.28),at(t,h,2.28),at(t,h-.33,2.28)]);
    if(Math.abs(j)>12)continue;
    m.beam(at(t,arc(t,true),-1.73),at(t,arc(t,true),1.73),.062,steel);
    if(j===12)continue;
    const n=t+2.1,a=j%2?-1:1;
    m.beam(at(t,arc(t,true),1.73*a),at(n,arc(n,true),-1.73*a),.048,steel);
    for(const b of signs){
      const d=b*1.73;
      for(const top of [false,true])m.beam(at(t,arc(t,top),d),at(n,arc(n,top),d),.131,steel);
      m.beam(at(t,arc(t),d),at(t,arc(t,true),d),.086,steel);
      m.beam(at(t,arc(t,j<0),d),at(n,arc(n,j>=0),d),.067,steel);
      m.beam(at(t,h,d),at(t,arc(t),d),.038,steel);
      m.beam(at(t,h,b*2.26),at(n,deck(n),b*2.26),.036,warm,10);
      if(j%2===0)m.bulbs.push(...at(t,h+.07,b*2.26));
    }
  }
  m.surface(rail,steel);
  for(const end of signs){
    const t=28.15*end;
    for(const b of signs){
      const d=b*2.07;
      const rectangle=(y:number,u:number,v:number)=>[at(t-u,y,d-v),at(t-u,y,d+v),at(t+u,y,d+v),at(t+u,y,d-v)];
      m.surface([rectangle(-1.2,1.25,.86),rectangle(.87,1.25,.86),rectangle(.91,1.16,.78),
        rectangle(7.61,.82,.62),rectangle(7.65,.92,.72),rectangle(8.18,.92,.72),
        rectangle(8.21,.77,.57),rectangle(8.58,.77,.57),rectangle(8.58,0,0)],stone,5);
      for(const h of [4.75,7.54])m.beam(at(t-.91,h,d+b*.73),at(t+.91,h,d+b*.73),.043,warm,10);
    }
    // Each descending viaduct meets the mapped road at ground level.
    const approach:V[][]=[];
    for(let i=0;i<=7;i++){
      const along=end*(29.4+3.6*i),shift=end<0?-.117*i*i:0;
      const [x,,z]=at(along,0,shift);
      const h=deck(t)+(s.ground(x,z)+.09-deck(t))*(i/7)**1.47;
      approach.push([at(along,h-.4,shift-2.28),at(along,h,shift-2.28),at(along,h,shift+2.28),at(along,h-.4,shift+2.28)]);
      if(i>0&&i<7)m.box(x,s.ground(x,z)-.4,z,1.14,h-s.ground(x,z),1.09,stone,5);
    }
    m.surface(approach,steel);
    m.beam(at(end,12.97,0),at(end,14.39,0),.035,ivory);
    m.surface([[at(end,14.39,0),at(end,13.94,0)],[at(end+.82,14.47,.21),at(end+.82,14.04,.21)]],0x385982,0,false);
  }
  // Sandstone terraces along the old port, with gables and facing verandahs.
  for(let k=0;k<3;k++){
    const x=-38-k*4.08;
    for(let j=0;j<5;j++){
      const z=4.8+j*2.51+.54*k,y=s.ground(x,z),h=1.34+s.rand()*.83;
      m.box(x,y-.35,z,2.81,h+.35,2.32,k===1?0xbb825c:stone,26);
      m.surface(signs.map(b=>[[x-1.55,y+h,z+b*1.19],[x,y+h+.56,z+b*1.19],[x+1.55,y+h,z+b*1.19]]),j%3?0x53565a:0x974c36);
      m.box(x+1.64,y+.64,z,.52,.086,2.32,ivory);
      m.box(x+.67,y+h+.15,z-.82,.18,.57,.22,0x945644);
    }
  }
  s.grove(73,-47,-10,6,7,.96,'oak',(x,z)=>x<-44||z>-6);
  s.grove(64,-49,-73,6,5,1.04,'cedar',(x,z)=>x<-46);
  // Following the west quay towards the station, the sandstone shopfronts
  // give way to the taller terraced offices of the business district.
  s.track([[-38,-12],[-35,-3],[-33,4],[-31,11],[-29,16],[-27,24],[-23,32],[-26,44]],1.33,0xb6a794,.15);
  s.track([[-41,23],[-31,22],[-23,24],[-12,22]],.89,0xc0ae92,.14);
  for(let i=0;i<11;i++){
    const x=-26.11+i*1.21,z=17.63;
    m.box(x,-.7,z,1.22,1.56,2.5,0x604a38,26);
    m.box(x,.86,z,1.23,.12,2.76,ivory,14);
    m.box(x,.01,z-1.51,.11,.85,.12,ivory);
    if(i%2===0)s.marker(x-.41,z-1.79,.56,.05);
  }
  for(const [x,z,w,d,h] of [
    [-38,19,3.1,3.64,3.6],[-33,19,3.24,3.75,2.4],[-21,21,4.27,2.53,2.65],
    [-37,26,4.43,4.31,8.35],[-31.4,26,3.66,4,6.57],[-20,27,4.66,3.4,4.76],
    [-37,33,4.21,5.3,12.4],[-30.8,32,4.03,4.19,10.64],[-17.7,32,3.67,2.56,5.81],
    [-35,39,4.82,4.1,9.11],[-29.91,39,3.26,4.16,12.9],[-20,39,5.2,4.7,8.97],
  ]){
    const y=s.ground(x,z),v=y+h,r=w/2,q=d/2;
    m.box(x,y-.66,z,w+.42,1.32,d+.39,stone,26);
    const row=(b:number):V[]=>[[x-r,b,z-q],[x-r,b,z+q],[x+r,b,z+q],[x+r,b,z-q]];
    const foot=row(y+.66),top=row(v);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.curtainWall(foot[i],foot[j],top[i],top[j],Math.floor((i%2?w:d)*3.4),Math.floor(h*2.9));
      m.beam(foot[i],top[i],.056,ivory);
    }
    for(let k=2;k<h;k+=2.4)m.box(x,y+k,z,w+.12,.086,d+.12,stone);
    m.box(x,v-.04,z,w+.19,.19,d+.21,0x686d71);
    m.box(x+.17,v+.14,z,w*.61,.47,d*.62,0x797572);
  }
  s.grove(37,-33,-.8,2,4.2,.66,'oak',(x,z)=>x<-34||z>2);
  for(let j=0;j<10;j++)s.tree(-12.63-j*.38,19.3+j*.81,.63);
}
