import {signs,tau,type V} from '../district-kit';
import {type Site,type Plan,basalt,ivory} from './site';
import {harbourBridge} from './harbour-bridge';

// Raised, lighted promenade. Retaining walls meet the island even at low tide.
export function quay(s:Site,path:Plan[],width:number,top:number,tile:number,lit=true){
  const {m}=s;
  const cap:V[][]=[],curb:V[][]=[];
  for(let i=0;i<path.length;i++){
    const [x,z]=path[i],[x0,z0]=path[Math.max(0,i-1)],[x1,z1]=path[Math.min(path.length-1,i+1)];
    const dx=x1-x0,dz=z1-z0,f=width*.5/Math.hypot(dx,dz);
    const a:V=[x+dz*f,top,z-dx*f],b:V=[x-dz*f,top,z+dx*f];
    cap.push([a,b]);
    curb.push([[a[0],-1.02,a[2]],a,b,[b[0],-1.02,b[2]]]);
    if(i>0&&lit){
      const start=cap[i-1][0],n=Math.ceil(Math.hypot(a[0]-start[0],a[2]-start[2])/2.33);
      for(let k=0;k<n;k++)s.marker(start[0]+(a[0]-start[0])*k/n,start[2]+(a[2]-start[2])*k/n,.46,top);
      m.beam([start[0],top+.34,start[2]],[a[0],top+.34,a[2]],.032,ivory);
    }
  }
  m.surface(cap,tile,8,false);
  for(const i of [0,2])m.surface(curb.map(r=>[r[i],r[i+1]]),basalt,5,false);
  for(const end of [curb[0],curb[curb.length-1]])m.surface([[end[0],end[3]],[end[1],end[2]]],basalt,5,false);
}

function kaifeng(s:Site){
  // Dragon Pavilion. A central procession crosses both halves of the lake.
  // Build a low stone bridge rather than placing an isolated square on water.
  const {m}=s;
  const road:V[][]=[];
  for(let i=0;i<=52;i++){
    const z=6.94+i*.535, arch=Math.max(0,1-((z-18)/5.6)**2);
    const y=.215+.86*arch;
    road.push([[-1.21,-.56,z],[-1.21,y,z],[1.21,y,z],[1.21,-.56,z]]);
    for(const a of signs){
      if(i%2===0)m.box(a*1.11,y-.12,z,.12,.47,.12,ivory);
      if(i%4===0)s.marker(a*1.11,z,.49,y);
      if(i) {
        const last=road[i-1][1][1];
        m.beam([a*1.11,last+.28,z-.535],[a*1.11,y+.28,z],.051,ivory);
      }
    }
  }
  m.surface(road,0xc1ac90,5,false);
  for(const a of signs){
    const rim:Plan[]=[[a*1.16,7.36],[a*7.45,7.36],[a*9.81,5.74],[a*9.81,-6.6],[a*8.24,-7.6],[0,-7.6]];
    quay(s,a>0?rim.reverse():rim,1.54,.225,0xb9a28a);
    s.lodge(a*6.45,-5.53,2.96,1.61,1.06,0xb57730);
    for(const b of signs)for(let i=0;i<12;i++){
      const x=a*(8.43+.43*Math.sin(i)),z=b*(4.28+i*.23);
      s.mound(x,.02,z,1.54,1.03,.58+s.rand()*.23,0x498151,4);
    }
    for(let j=0;j<6;j++){
      const x=a*(3.25+.82*j),z=5.94+.23*Math.cos(j);
      m.willow(x,.24,z,.52+.28*s.rand());
    }
    const bank:Plan[]=a>0?[[13.3,33],[17.48,19],[18.12,9],[18.12,-3],[20.62,-11],[15.5,-22],[15.5,-33]]
      :[[-10,33],[-12.6,22],[-13.6,19],[-13.4,8],[-15.2,2],[-21.6,-3]];
    s.track(bank,1.58,0xc4a683,.16);
    for(let i=1;i<bank.length;i++){
      const [x,z]=bank[i-1],dx=bank[i][0]-x,dz=bank[i][1]-z,n=Math.ceil(Math.hypot(dx,dz));
      for(let j=0;j<n;j++){
        const u=x+j*dx/n,v=z+j*dz/n;
        s.tree(u+a*(.47+.14*s.rand()),v,.61+s.rand()*.35,'oak',.16);
        if(j%4===0)s.marker(u-a*.39,v,.48,.16);
      }
    }
  }
  s.grove(38,-6.8,33.58,4.7,.97,.78,'cedar',(x,z)=>x<-6.72||z>33.53);
  s.grove(91,16,-31,10,6,.94,'oak',(x,z)=>z<-30||x>15);
  s.lodge(21.4,-21.1,3.64,2.4,1.44,0xa77032);
  s.lodge(20,-25.2,5.46,2,1.09);
}

function taichung(s:Site){
  // Extend the pavilion pool into a curving crescent, dropping to the lower
  // mapped pond over a low weir. Keep the flight of eaves clear from the south.
  const {m}=s;
  for(const a of signs){
    const shore:V[][]=[];
    for(let i=0;i<=32;i++){
      const x=-6.5+i*13/32, t=Math.sin(Math.PI*i/32);
      const z=a*(5+t*(a>0?5.51:1.47)+.3*Math.sin(i*.68));
      const foot=a>0?.08:.26;
      shore.push([[x,.271,3.92*a],[x,.268,a*5],[x,foot,z],[x,-.1,z+.33*a]]);
      if(i%2===0||a<0){
        s.mound(x,.22,z,.54,.48,.32+.34*s.rand(),i%2?0x777a67:0x9b8661);
        if(i%4===0)s.tree(x,z+a*.14,.62+s.rand()*.42,'cedar',.38);
      }
    }
    m.surface(shore,0x426d74,7,false);
    s.track([[a*6.87,6],[a*7.53,1],[a*7.36,-3],[a*6.4,-7],[a*3,-8.18],[0,-8.31]],.83,0xb19b7d,.125);
    for(let j=-4;j<=4;j++){
      const x=6.24*a,z=j*.87;
      m.willow(x,.23,z,.43+.24*s.rand());
      s.mound(x,.26,z,.67,.64,.34,0x65864a,4);
      if(j%2===0)s.marker(x-.56*a,z,.42,.32);
    }
    s.grove(55,9.8*a,1.3,2.46,8,.94,'oak');
    s.grove(32,3*a,-10,5,2,.95,'maple');
    for(let j=0;j<12;j++){
      const x=a*(3.8+1.86*s.rand()),z=1.5+2.24*s.rand();
      m.lathe(x,z,[[.287,.185],[.302,0]],0x829b3f,4,7);
      if(j%3===0)m.orb(x,.377,z,.089,.098,0xf59e9b,0,5,3);
    }
  }
  s.track([[-7.32,4],[-9,9],[-8.2,15],[-3,17],[2.46,16.17],[6.45,11.11],[7,6]],.67,0xcaab89,.12);
  s.grove(52,-2,19.5,6.48,2.11,.84,'cedar',(x,z)=>z>18.81);
  for(let i=0;i<=12;i++){
    const x=-7+.59*i;
    s.marker(x,16.93+.19*Math.sin(i*.3),.34,.12);
  }
  s.lodge(12.7,4.85,2.7,1.6,.89,0x952f2e,0xc2b198);
}

function opera(s:Site){
  const {m}=s;
  harbourBridge(s);
  // The fan of harbour steps opens to the forecourt, the waterfront footway
  // sweeps around the shells and the park begins on the landward side.
  const terrace:Plan[]=[[-11,20],[-9,15],[-7.34,10],[-6.67,6],[-6.67,-8],[-5.67,-10],[-2.1,-11.3],[6.34,-11.3],[8.26,-9.41],[9.2,-4.26],[9.68,4.81],[11.76,14],[15.3,18],[18,26],[19,36]];
  quay(s,terrace.reverse(),1.72,.12,0xbc9e82);
  for(let i=0;i<9;i++)m.box(0,-.45,10.05+.47*i,12.2+i*.29,.66-i*.024,.48,0xc6ab8a,8);
  s.track([[-3.9,14],[.52,19],[7,21],[17,25],[24,32],[26,45]],1.41,0xd2b592,.11);
  s.track([[.52,19],[1,23],[-4,29],[-1,34],[4,36],[9,35],[17,25]],.78,ivory);
  s.grove(86,7.4,24,9.7,6,1.19,'oak',(x,z)=>z<26||x<1||x>6);
  s.grove(136,9,39,13,9,1.37,'cedar');
  for(let j=0;j<11;j++){
    const z=-7.6+1.69*j,x=7.52+.067*z;
    m.box(x,-.64,z,2.42,.83,1.71,0xb79275,8);
    if(j>3&&j%2===0)s.marker(x+.27,z,.8,.19);
  }
  // Finger wharves along Circular Quay.
  for(let i=0;i<4;i++){
    const x=-14.88-3.11*i;
    m.box(x,-.89,10.1,1.61,.86,7.42,0x81725d,8);
    m.box(x,-.05,10.68,1.18,.52,4.33,0x496873,6);
    m.box(x,.46,10.68,1.43,.079,4.68,ivory,14);
    s.marker(x,6.52,.57,.01);
    m.beam([x,.49,11],[x,1.39,11],.032,ivory);
    for(const a of signs)m.beam([x,1.38,11],[x+a*.66,.5,10],.018,ivory);
  }
  quay(s,[[-31,16],[-18,15],[-11,15],[-6.7,13.7]],2.27,.052,0xbc9e82);
  // Fine piles and triangular shades in the western promenade.
  for(let j=0;j<7;j++){
    const x=-10.71,z=14.72+j*1.89;
    s.tree(x+.85,z,.77,'oak');
    m.beam([x,.01,z],[x,1.11,z],.047,basalt);
    m.surface([[[x,1.11,z],[x,.77,z+1.76]],[[x-1.41,.76,z],[x-1.41,1.18,z+1.76]]],ivory,14,false);
  }
}

function corniche(s:Site){
  const {m}=s;
  // Doha. Travertine steps at the waterline, date palms and a long reflecting
  // rill lead away from the white galleries, towards the shaded arcade.
  const rim:Plan[]=[[-16,19],[-15.4,6],[-15.4,-4],[-11,-8.36],[10,-8.36],[10.7,5.46],[17.8,12.87],[24,16],[31,23],[38,26]];
  quay(s,rim.reverse(),1.51,.205,ivory);
  for(const a of signs){
    s.track([[a*1.54,7.91],[a*1.54,25]],1.53,ivory,.164);
    for(let j=0;j<9;j++){
      const z=8.92+j*1.85;
      s.palm(a*2.76,z,1.46+s.rand()*.76);
      s.marker(a*1.03,z,.43,.165);
    }
    for(let i=0;i<7;i++){
      const x=8.22*a,z=14.35+i*1.62;
      m.box(x,-.34,z,3.77,.47,1.64,ivory,8);
      m.box(x,.12,z,3.27,.17,1.52,0x699459);
      s.palm(x,z,1.77+.45*s.rand());
    }
  }
  m.box(0,.03,16.52,1.42,.051,17.35,0x498899,7);
  for(let j=0;j<10;j++){
    const x=-13.64,z=-2.81+j*1.79;
    m.box(x,-.44,z,2.75,.57,1.83,ivory,8);
    for(const a of signs)m.box(x+1.01*a,.11,z,.13,1.23,.13,ivory);
    m.box(x,1.34,z,2.55,.112,1.5,ivory);
    m.box(x+1.05,1.24,z,.13,.116,1.16,0xffbc61,10);
  }
  for(let i=0;i<9;i++)s.palm(6.5+i*2.37,10.6+i*1.53,1.69+s.rand()*.56);
  for(let i=0;i<18;i++){
    const a=tau*i/18;
    s.tree(-13+3.3*Math.cos(a),21+3.3*Math.sin(a),.77,'olive');
  }
  // A shaded colonnade and interlocking paths enclose the lawns of MIA Park.
  s.track([[-17,14],[-17,24],[-12,26],[10,26],[19,22],[24,16]],1.15,ivory,.117);
  s.track([[10,26],[15,32],[21,34],[27,32],[29,28],[30,23]],1.24,ivory,.12);
  s.track([[2,26],[3,34],[12,38],[26,38],[36,32],[38,26]],1.35,0xbf9c6b,.12);
  for(let i=0;i<12;i++){
    const t=tau*i/12,x=19.5+6.47*Math.cos(t),z=26.6+4.37*Math.sin(t);
    m.lathe(x,z,[[0,1.7],[.19,1.7],[.19,0]],i%2?0x608747:0x779858,0,8);
    s.palm(x,z,1.67+.43*s.rand());
    if(i%2===1)s.marker(x+.65,z,.63,.18);
  }
  m.lathe(19.5,26.6,[[0,3.28],[.24,3.28],[.24,2.82],[.19,2.82]],ivory,5,16);
  m.lathe(19.5,26.6,[[.21,2.9],[.21,0]],0x3a8e99,7,16);
  for(let i=0;i<7;i++){
    const x=i*2.76+8,z=36.1;
    for(const a of signs)m.box(x,-.07,z+a*1.16,.15,1.56,.15,ivory);
    m.surface([[[x,1.47,z-1.24],[x,1.84,z+1.24]],[[x+1.38,1.34,z-1.24],[x+1.38,1.34,z+1.24]],
      [[x+2.76,1.84,z-1.24],[x+2.76,1.47,z+1.24]]],ivory,14,false);
    s.marker(x+.34,z-1.63);
  }
  s.grove(63,32,30,7,3.42,.82,'olive',(x,z)=>z>28);
  s.grove(34,6.5,29,3.28,3.1,.68,'olive');
}
export const shores:Record<string,(s:Site)=>void>={'cn-kaifeng':kaifeng,'tw-taichung':taichung,'qa-doha':corniche,'au-sydney':opera};
