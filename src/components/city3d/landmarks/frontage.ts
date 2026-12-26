import type {Terrain} from '../city-data';
import {DistrictModel,ivory,slate,wood,signs,tau,type V} from './district-kit';
import {walkers} from './street-life';
import {brass,steel,type Study} from './places';

const sandstone=0xc5a888,ink=0x212a37,cedar=0x963e26,bronze=0x466358;
const milk=0xfff7dc,amber=0xffac43,sky=0x9de6ff,teal=0x188d8c;
const sample=(n:number,at:(u:number)=>V)=>Array.from({length:n+1},(_,i)=>at(i/n));

// Vertex rows for a slumped cable, with the hang points taken from the same curve.
function festoon(m:DistrictModel,a:V,b:V,drop:number,n:number,shade:number[]) {
  const point=(t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*drop*t*(1-t),a[2]+(b[2]-a[2])*t];
  for(let i=0;i<n;i++){
    const [x,y,z]=point((i+.5)/n);
    m.beam(point(i/n),point((i+.5)/n),.008,ink);
    m.beam(point((i+.5)/n),point((i+1)/n),.008,ink);
    m.lathe(x,z,[[y-.217,.048],[y-.177,.097],[y-.096,.099],[y-.052,.063],[y-.048,0]],shade[i%shade.length],17);
    m.box(x,y-.055,z,.076,.061,.07,brass);
    m.box(x,y-.242,z,.077,.026,.066,amber,10);
  }
}

function datong(m:DistrictModel){
  // Three-legged bronze incense burner on the temple axis, with a perforated
  // canopy and eight tiny bells under the tips of the eaves.
  const z=2.71;
  m.lathe(0,z,[[.24,.653],[.281,.653],[.294,.583],[.347,.58],[.347,0]],sandstone,5,12);
  for(let i=0;i<3;i++){
    const a=i*tau/3+.52;
    m.beam([.31*Math.cos(a),.34,z+.31*Math.sin(a)],[.235*Math.cos(a),.56,z+.235*Math.sin(a)],.034,bronze,19,.058);
  }
  m.lathe(0,z,[[.484,.017],[.512,.245],[.608,.347],[.709,.359],[.738,.383],[.76,.318],[.749,.012]],bronze,19,16);
  for(const s of signs){
    m.beam([s*.331,.62,z],[s*.474,.81,z],.023,brass);
    m.beam([s*.474,.81,z],[s*.337,.908,z],.023,brass);
  }
  for(const [h,r] of [[.592,.346],[.704,.371],[.761,.35],[1.104,.19]])m.lathe(0,z,[[h,r],[h+.018,r]],brass,19,16);
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8,c=Math.cos(a),s=Math.sin(a);
    m.beam([.24*c,.752,z+.24*s],[.207*c,1.118,z+.207*s],.02,bronze,19);
    m.beam([.011*c,1.264,z+.011*s],[.461*c,1.137,z+.461*s],.012,brass,19);
    m.orb(.449*c,1.083,z+.449*s,.027,.048,amber,10,5,2);
  }
  m.lathe(0,z,[[1.033,.455,.093],[1.067,.47,.079],[1.109,.214],[1.245,.102],[1.285,.034]],bronze,19,8,3);
  m.orb(0,1.316,z,.057,.076,brass,19);
  for(const s of signs){
    // Lacquered drum stands and hide skins flank the upper landing.
    const x=s*1.792;
    m.box(x,.24,1.189,.587,.082,.482,sandstone,5);
    for(const d of signs){
      m.box(x+d*.214,.31,1.189,.074,.559,.063,0xb76546);
      m.beam([x+d*.214,.397,1.189],[x-d*.214,.812,1.189],.03,brass);
    }
    m.box(x,.858,1.19,.578,.061,.433,cedar);
    m.lathe(x,1.19,[[.917,.19],[1.123,.23],[1.314,.199]],cedar,0,12);
    m.lathe(x,1.19,[[1.298,.21],[1.335,.21],[1.34,0]],ivory,0,12);
    m.beam([x-.143,1.351,1.239],[x+.175,1.356,1.155],.013,wood);
    m.tree(s*3.847,.345,2.24,.73);
    for(let j=0;j<5;j++){
      const u=s*(.59+j*.57);
      m.box(u,1.804,.484,.067,.113,.157,teal);
      m.box(u,1.875,.49,.224,.056,.184,cedar);
      m.box(u,1.926,.496,.327,.057,.216,brass,19);
    }
  }
  walkers(m,.24,[[-1.119,2.547,0x487577],[-1.337,2.47,0x8c322e],[1.067,2.34,0xb46746]]);
}

function shijiazhuang(m:DistrictModel){
  // Four ribbed entrance roofs unfold between the legs of the TV tower.
  for(let j=0;j<4;j++){
    const a=j*tau/4,c=Math.cos(a),s=Math.sin(a),r=j%2?4.67:4.35;
    const p=(x:number,y:number,z:number):V=>[z*c-x*s,y,z*s+x*c];
    const section=(x:number):V[]=>{
      const t=x/2.43;
      const y=2.32+.74*(1-t*t);
      return [p(x,1.98,r-2.7),p(x,y-.28,r-1.34),p(x,y,r),p(x,y-.074,r),p(x,1.88,r-2.7)];
    };
    const arch=Array.from({length:17},(_,k)=>section((k-8)*2.43/8));
    m.surface(arch,0x557988,16);
    for(let k=0;k<16;k++) {
      const [a,b,d]=arch[k];
      m.beam(d,arch[k+1][2],.056,sky,17);
      if(!(k%2)){
        m.beam(a,b,.034,steel,19);
        m.beam(b,d,.034,steel,19);
      }
    }
    for(const side of signs){
      const tip=arch[side<0?0:16][2];
      m.beam(p(side*1.71,1.169,r-.32),tip,.078,ivory,19);
      m.beam(p(side*1.71,1.169,r-.32),arch[side<0?3:13][2],.049,ivory,19);
      m.beam(p(side*2.43,1.24,r),tip,.04,sky,17);
    }
    m.surface(arch.map(([, ,v],i)=>[p((i-8)*2.43/8,1.19,r-.22),[v[0]-.22*c,v[1]-.082,v[2]-.22*s]]),0x3e6780,16,false);
    for(let k=-2;k<=2;k++){
      m.beam(p(k*.73,1.18,r-.09),p(k*.73,2.16,r-.09),.045,steel,19);
    }
    for(let k=0;k<3;k++){
      const [x,,z]=p(0,0,r+.431-.133*k);
      m.box(x,1.194,z,j%2?3.2:.14,.044*(k+1),j%2?.14:3.2,ivory);
    }
  }
  // A thin rising ring of cool coloured light joining the upper galleries.
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    const edge=(u:number):V=>[1.979*Math.cos(u),17.64+.73*(.5+.5*Math.cos(4*u)),1.979*Math.sin(u)];
    m.beam(edge(a),edge(a+tau/32),.051,sky,17);
    if(i%2===0)m.beam(edge(a),[1.97*Math.cos(a),17.39,1.97*Math.sin(a)],.028,steel,19);
  }
}

function hefei(m:DistrictModel){
  // Close the pressure plates of the upper four floors against real glass,
  // then brace their corners and place a slim line of light at the crown.
  for(const s of signs){
    for(const [h,w,d,y,r,z] of [[30.01,2.569,2.454,32.013,2.236,2.157],[32.013,2.236,2.157,34,2.062,2.009]]){
      m.curtainWall([-w,h,d*s],[w,h,d*s],[-r,y,z*s],[r,y,z*s],14,5);
      m.curtainWall([w*s,h,-d],[w*s,h,d],[r*s,y,-z],[r*s,y,z],12,5);
      for(const t of signs){
        m.beam([w*s,h,d*t],[r*s,y,z*t],.047,sky,17);
        m.beam([w*s,h,d*t],[w*s*.71,h-.095,d*.71*t],.112,steel,19);
      }
      m.box(0,y,z*s,2*r,.069,.072,sky,17);
      m.box(s*r,y,0,.074,.071,z*2,sky,17);
    }
    // Sloping shoulders tie the broader crown back to the octagonal shaft.
    for(const t of signs){
      m.surface([[[s*2.569,30.011,t*2.454],[s*2.569,30.011,t*.935],[s*.921,30.011,t*2.454]],
        [[s*2.29,28.963,t*1.916],[s*2.508,28.963,t*.855],[s*.882,28.963,t*2.122]],
        [[s*1.95,27.706,t*1.586],[s*2.438,27.706,t*.864],[s*.899,27.706,t*2.223]]],0x465869,19);
      m.beam([s*2.569,30.011,t*2.454],[s*1.95,27.706,t*1.586],.041,sky,17);
    }
    // Short folded wings along the public forecourt, kept clear of
    // the fountain and the tree at the eastern entrance each winter.
    const section=(i:number):V[]=>{
      const v=i/10,x=s*(6.67+2.49*v),z=3.67+1.95*Math.sin(v*2.36);
      const lift=.72+1.19*(1-v)**2;
      return [[x,lift,z],[x,lift+.771,z+.603],[x,lift+.452,z+1.5]];
    };
    const awning=Array.from({length:11},(_,i)=>section(i));
    m.surface(awning,steel,19,false);
    awning.forEach(([base,ridge,edge],i)=>{
      if(i)m.beam(awning[i-1][2],edge,.039,amber,10);
      if(!(i%2)){
        m.beam([ridge[0],.24,ridge[2]],ridge,.055,steel,19);
        m.beam(base,ridge,.035,sky,17);
        m.beam(ridge,edge,.035,sky,17);
      }
    });
  }
  m.box(0,33.974,0,4.16,.096,4.059,steel,19);
  m.box(0,34.06,0,3.68,.233,3.61,0x37485f,19);
  // A two-storey shopping plinth and folded entry canopy face the lake.
  m.box(-1.128,.24,.44,9.168,1.38,7.112,0x285268,16);
  m.box(-1.128,1.6,.44,9.32,.123,7.27,steel,19);
  m.box(-1.128,1.39,4.057,9.21,.058,.132,amber,10);
  for(let i=-5;i<=5;i++)m.box(i*.892-1.119,.24,4.053,.079,1.367,.092,brass,19);
  for(let j=0;j<5;j++)m.box(0,.235,4.92-j*.196,4.07-.223*j,.051*(j+1),.202,ivory);
  for(const x of [-8.42,-7.12,-5.72,-4.45,-3.23,-2.01,1.03,2.31,3.79,5.39,6.83,8.27]){
    m.tree(x,.236,8.01,.61+.29*Math.sin(x*1.7));
  }
}

function luzhou(m:DistrictModel){
  // Merchant's street. Projecting canvas awnings, trestles, and rows of
  // round-bellied jars with narrow ceramic necks and tied red covers.
  for(let j=0;j<3;j++){
    const x=2.784+1.135*j;
    const cover=[0x1b6c68,0xa93228,0xd79444][j];
    for(const s of signs){
      const u=x+s*.506;
      m.box(u,.24,.424,.043,.782,.043,wood);
      m.beam([u,1.008,.421],[u,1.197,-.547],.03,wood);
    }
    for(let i=0;i<7;i++){
      const u=x-.557+.159*i;
      m.surface([u,u+.159].map((a):V[]=>[[a,1.222,-.547],[a,1.106,-.137],[a,1.037,.492],[a,.953,.496]]),
        i%2?ivory:cover,0,false);
    }
    m.box(x,.24,.295,.88,.171,.204,wood);
    m.box(x,.401,.294,.936,.039,.252,0xbc7c46);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*.21,v=.437,z=.278;
      const y=v+.15+.057*(i%2);
      m.lathe(u,z,[[v,.053],[v+.059,.091],[y-.057,.082],[y-.014,.037],[y,.049]],0x69372a,19);
      m.lathe(u,z,[[y-.034,.064,.012],[y+.012,.041],[y+.012,0]],0xcd2719,17,7,2);
      m.lathe(u,z,[[y-.021,.052],[y-.009,.053]],brass);
    }
    m.lamp(x,.964,-.441,.058);
  }
  // Hanging lanterns and a corner tea shelter beside the pagoda court.
  festoon(m,[2.258,1.359,-.512],[5.539,1.359,-.512],.237,8,[0xe75e31,0xfdae4d]);
  for(const s of signs){
    for(const t of signs)m.box(-3.178+s*.981,.24,1.054+.407*t,.058,.665,.063,cedar);
    m.box(-3.178+s*.583,.24,1.045,.468,.186,.28,wood);
    m.box(-3.178+s*.583,.422,1.045,.583,.034,.382,brass);
    m.orb(-3.178+s*.583,.517,1.045,.073,.063,ivory);
    m.lathe(-3.178+s*.583,1.045,[[.561,.053],[.582,.039],[.59,0]],teal);
    m.lamp(-3.178+s*.943,.837,1.459,.074);
  }
  m.roof(-3.178,.914,1.087,2.37,1.127,.418,slate,.4,6);
  walkers(m,.24,[[3.618,.783,0x4f6f75],[3.837,.864,0x872e1c],[4.67,.641,0xe0a737],[-3.93,1.81,0xa5251f],[-3.59,1.673,0x17587a]]);
}

function taitung(m:DistrictModel){
  // Tiehua's hand-coloured lights span the existing lamp standards.
  const colors=[0x5adcd6,0xe97440,0xffd556,0xd9587e,0x76bdf4];
  for(const x of [-4,-1.64,.72])festoon(m,[x,1.694,1.51],[x+2.36,1.694,1.51],.226,6,colors);
  m.box(-1.825,.24,.678,3.243,.131,.865,wood);
  for(let j=0;j<22;j++)m.box(-3.397+j*.149,.368,.678,.143,.022,.884,0xb86e45);
  m.box(-1.825,.279,1.115,3.216,.038,.019,amber,10);
  for(const s of signs){
    const x=-1.825+s*1.31;
    m.box(x,.388,.763,.226,.37,.263,ink);
    for(const [y,r] of [[.498,.084],[.67,.055]]){
      m.orb(x,y,.899,r,r,slate,19,7,3);
      m.orb(x,y,.92,r*.53,r*.53,ink,0,7,3);
    }
    m.box(x,.389,.601,.051,.57,.056,bronze);
    m.beam([x,.937,.601],[x-s*.181,.899,.602],.069,slate,19);
    m.orb(x-s*.185,.896,.603,.052,.059,colors[s+2],17);
  }
  // A tiny drum set, a guitar and a microphone stand on the plank stage.
  m.orb(-2.446,.49,.679,.095,.102,cedar,19,12,5);
  m.orb(-2.446,.49,.73,.077,.08,milk,0,9,4);
  for(const s of signs){
    const x=-2.446+s*.157;
    m.box(x,.39,.622,.012,.321,.012,steel);
    m.lathe(x,.622,[[.691,.086],[.711,.033],[.718,.009]],brass,19);
  }
  m.box(-1.743,.39,.875,.007,.212,.007,ink);
  m.beam([-1.743,.601,.875],[-1.743,.584,.817],.011,ink);
  walkers(m,.39,[[-2.444,.496,teal],[-1.743,.783,0xd74336],[-1.127,.74,milk]]);
  for(const x of [-1.157,-1.115])m.orb(x,.485,.775,.036,.036,amber,0,7,3);
  m.beam([-1.116,.481,.784],[-1.003,.555,.784],.008,wood);
  m.orb(-1.122,.483,.81,.012,.012,ink);
  walkers(m,.24,[[-2.78,1.501,0xe49132],[-2.581,1.495,0x5999a1],[-1.18,1.661,0x9c392a],[-.83,1.589,0x6c3549],[-.511,1.613,0x4a617c]]);
  for(const x of [-3.14,-2.241,-1.05,-.166]){
    for(const u of signs)m.box(x+u*.293,.24,2.171,.039,.109,.138,ink);
    for(const r of [-1,0,1])m.box(x,.341,2.17+r*.059,.735,.02,.051,0xa86b3a);
  }
}

function jilin(m:DistrictModel){
  // Mist-blue mirrored fins, brass light troughs, and a segmented curved
  // seat and flower border following the existing fountain.
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    const polar=(angle:number,y:number,r:number):V=>[r*Math.cos(angle),y,r*Math.sin(angle)];
    const at=(u:number,y:number,r:number)=>polar(a+(u-.5)*.306,y,r);
    m.surface(Array.from({length:7},(_,i)=>[at(i/6,.414,3.253),at(i/6,.414,3.371)]),j%2?brass:sky,17,false);
    const tip=polar(a,.789,3.154);
    m.beam(polar(a,.325,3.142),tip,.037,steel,19,.016);
    m.orb(...tip,.053,.061,sky,17,5,3);
    if(j%4===0 || j===7)continue;
    m.surface(Array.from({length:7},(_,i)=>{
      const u=i/6;
      return [at(u,.24,4.13),at(u,.38,4.13),at(u,.38,4.46),at(u,.24,4.46)];
    }),sandstone,5);
    for(const r of [4.124,4.203,4.282])m.surface(Array.from({length:7},(_,i)=>[at(i/6,.383,r),at(i/6,.389,r+.071)]),0xad6e43,0,false);
    for(let k=0;k<7;k++){
      const u=(k+.5)/7;
      m.orb(...at(u,.423,4.412),.129,.135+.059*Math.sin(j*7+k),0x426d4b,0,6,3);
      if(k%2===0)m.orb(...at(u,.552,4.369),.046,.065,j%2?milk:0xe36946,0,5,2);
    }
  }
  walkers(m,.24,[[.649,3.847,0xb04e30],[.833,3.819,0x25597b],[-2.11,3.088,0x86904f],[-2.33,3.056,0x905166]]);
}

// Triangulate a star medallion directly, including the concave notches.
function star(m:DistrictModel,n:number,at:(u:number,v:number)=>V,r:number,c:number,kind=0){
  const center=m.point(at(0,0),c,kind);
  const rim=Array.from({length:2*n},(_,i)=>{
    const a=i*Math.PI/n,w=i%2?r*.458:r;
    return m.point(at(Math.sin(a)*w,Math.cos(a)*w),c,kind);
  });
  rim.forEach((v,i)=>m.ids.push(center,v,rim[(i+1)%rim.length]));
}

function accra(m:DistrictModel){
  const red=0xd53326,gold=0xffcc20,green=0x087449;
  // The star is drawn on the actual fold of the cloth, on both faces.
  for(const s of signs){
    const x=s*2.709,z=1.197;
    m.lathe(x,z,[[.24,.139],[.352,.135],[.379,.033],[2.142,.023]],brass,19);
    m.orb(x,2.147,z,.052,.062,amber,10);
    const flag=(u:number,v:number):V=>[x+s*u,1.821+v-.042*u,z+.093*Math.sin(8*u+.61*v)];
    for(let j=0;j<3;j++){
      const edge=.277-j*.184;
      m.surface(Array.from({length:17},(_,k)=>[flag(.992*k/16,edge),flag(.992*k/16,edge-.184)]),[red,gold,green][j],17,false);
    }
    for(const d of signs)star(m,5,(u,v)=>{
      const p=flag(.501+u,v);p[2]+=d*.011;return p;
    },.09,0x110f15);
    // Curved low garden walls turn the gate into the edge of the square.
    const edge=(u:number,y:number,r:number):V=>[s*(1.291+r*Math.sin(u)),y,1.634+r*(1-Math.cos(u))];
    m.surface(Array.from({length:15},(_,i)=>{
      const a=.184+i*.081;
      return [edge(a,.24,1.71),edge(a,.36,1.71),edge(a,.36,2.29),edge(a,.24,2.29)];
    }),sandstone,5);
    for(let i=0;i<13;i++){
      const a=.24+i*.081;
      m.orb(...edge(a,.403,2.049),.172,.135,0x29583b,0,7,3);
      for(const d of signs)m.orb(...edge(a,.501+.041*Math.cos(i*2),2.043+d*.059),.068,.072,i<4?red:i<9?gold:green,17,5,2);
    }
  }
  m.lathe(0,2.973,[[.246,1.21],[.249,1.084],[.25,.01]],0xe6cb85,0,36);
  star(m,5,(u,v)=>[u,.258,2.973-v],1.014,0x182030);
  for(let j=0;j<30;j++){
    const point=(k:number,r:number):V=>[r*Math.sin(tau*k/30),.251,2.973+r*Math.cos(tau*k/30)];
    m.surface([[point(j,1.103),point(j,1.187)],[point(j+1,1.103),point(j+1,1.187)]],[red,gold,green][j%3],0,false);
  }
  walkers(m,.24,[[-1.21,1.214,0xce4526],[-1.399,1.333,0xdaae40],[1.051,1.526,0x204663],[1.325,1.431,0x17744f],[.35,.73,0xf1d894]]);
}

function mumbai(m:DistrictModel){
  // Wheel-mounted tea cart at the side of the Gateway forecourt.
  const x=-2.977,z=2.353;
  for(const s of signs){
    for(const t of signs)m.orb(x+s*.244,.296,z+t*.115,.076,.077,ink,19,7,3);
    m.box(x+s*.283,.339,z,.023,.456,.036,bronze);
    m.orb(x+s*.244,.296,z+.155,.041,.042,brass,19);
  }
  m.box(x,.337,z,.645,.179,.219,0x166a81);
  m.box(x,.49,z,.695,.04,.288,brass);
  for(let i=0;i<5;i++){
    const u=x-.225+.109*i;
    if(i===1 || i===3){
      m.lathe(u,z,[[.529,.046],[.639,.048],[.658,.027],[.663,0]],steel,19);
      m.orb(u,.666,z,.013,.014,ink);
    }else m.lathe(u,z,[[.529,.022],[.571,.035],[.572,.01]],ivory);
  }
  m.box(x,.524,z,.028,.579,.031,wood);
  for(let i=0;i<12;i++){
    const row=(u:number):V[]=>{
      const a=tau*u/12;
      return [[x,1.167,z],[x+.339*Math.cos(a),1.103,z+.339*Math.sin(a)],[x+.519*Math.cos(a),.961,z+.519*Math.sin(a)],
        [x+.521*Math.cos(a),.891+.026*Math.cos(tau*u),z+.521*Math.sin(a)]];
    };
    m.surface([row(i),row(i+.5),row(i+1)],i%2?0xf69a23:0x2594a2,17,false);
  }
  m.orb(x,1.183,z,.047,.047,amber,10);
  // Mooring posts with scalloped chains, and a clear opening to the water.
  for(const s of signs){
    for(let j=0;j<=7;j++){
      const u=s*(.994+j*.428);
      m.lathe(u,3.366,[[.22,.063],[.281,.054],[.302,.034],[.513,.036],[.533,.053],[.554,.051],[.566,0]],ink,19,7);
      m.lathe(u,3.366,[[.478,.038],[.503,.038]],brass);
      if(j===7)continue;
      const path=sample(6,t=>[u+s*t*.428,.492-.357*t*(1-t),3.366]);
      for(let k=1;k<path.length;k++)m.beam(path[k-1],path[k],.008,bronze,19);
    }
  }
  for(let j=0;j<4;j++)m.box(0,.217,3.416-j*.107,1.827,.036*(4-j),.107,sandstone,5);
  walkers(m,.22,[[-2.885,2.063,milk],[-2.691,2.648,0x437f8a],[-2.921,2.765,0xad4b28],[-1.831,2.031,0xd77a43],
    [.75,2.022,0x327e91],[1.073,1.98,0xb94134],[2.163,2.843,0xdb8f32],[2.447,2.651,0x995662]]);
}

function abuDhabi(m:DistrictModel){
  // Pearl-white piers with flaring gold palm-leaf capitals on the
  // courtyard side of the original colonnade. Keep the marble clear.
  for(const s of signs){
    const x=5.989*s;
    for(let j=0;j<=13;j++){
      const z=-2.595+j*.936;
      m.lathe(x,z,[[.288,.134],[.351,.134],[.396,.094],[1.31,.074],[1.412,.108]],milk,19,6);
      m.lathe(x,z,[[1.271,.082],[1.373,.112],[1.508,.192],[1.548,.186]],brass,19,7);
      for(let k=-1;k<=1;k++)m.beam([x-s*.091,1.316,z],[x-s*.206,1.569,z+k*.139],.019,amber,10,.009);
    }
    for(let i=0;i<=12;i++){
      const z=-2.127+i*.936;
      m.box(x,1.752,z,.092,.089,1.004,brass,19);
      m.beam([x,1.789,z],[x,1.406,z],.012,brass,19);
      m.lathe(x,z,[[1.206,0],[1.249,.068],[1.365,.083],[1.426,.021]],amber,10,6);
    }
    // Floral alabaster inlay threads the long colonnades.
    for(let i=0;i<10;i++){
      const z=-1.847+i*1.092;
      const point=(u:number,v:number):V=>[s*(4.967+u),.302,z+v];
      star(m,8,point,.321,bronze);
      star(m,8,(u,v)=>[s*(4.967+u),.308,z+v],.168,brass,19);
    }
    for(const [z,r] of [[7.878,1.064],[9.845,.761]]){
      const x=4.681*s;
      m.lathe(x,z,[[.289,r],[.298,r*.95],[.298,r*.868]],brass,19,32);
      for(let j=0;j<12;j++){
        const a=tau*j/12;
        m.surface([.08,.39,.79,.886].map(t=>signs.map(d=>{
          const theta=a+d*.223*Math.sin(Math.PI*t);
          return [x+t*r*Math.cos(theta),.304,z+t*r*Math.sin(theta)] as V;
        })),j%2?teal:bronze,0,false);
      }
    }
  }
}

function samarkand(m:DistrictModel){
  const blue=0x215181;
  // Blue-and-gold geometric tiles around the great iwan.
  for(const s of signs){
    for(let j=0;j<13;j++){
      const x=1.518*s,y=.461+j*.284;
      const diamond=([u,v]:number[]):V=>[x+u,y+v,.187];
      m.surface([[[0,-.142],[-.119,0]],[[.119,0],[0,.142]]].map(row=>row.map(diamond)),j%2?blue:teal,17,false);
      star(m,8,(u,v)=>[x+u,y+v,.197],.083,ivory,17);
    }
    // Textile tables with patchwork fronts and rolled rugs beneath canvas.
    const x=3.306*s,z=1.847;
    for(const d of signs){
      m.box(x+d*.937,.24,z,.052,1.086,.056,wood);
      m.beam([x+d*.937,1.312,z],[x+d*.937,1.16,z+.737],.029,wood);
      m.beam([x+d*.937,1.312,z],[x+d*.937,1.16,z-.635],.029,wood);
    }
    m.box(x,.246,z+.34,1.853,.348,.446,wood);
    for(let j=-5;j<=5;j++){
      const u=x+j*.189;
      m.surface([u-.0945,u+.0945].map((v):V[]=>[[v,1.175,z-.653],[v,1.349,z],[v,1.175,z+.753],[v,1.086,z+.749]]),j%2?ivory:blue,0,false);
    }
    for(let j=-2;j<=2;j++){
      const u=x+j*.354;
      m.surface([u-.163,u+.163].map((v):V[]=>[[v,.608,z+.117],[v,.608,z+.581],[v,.308,z+.583]]),j%2?0x993028:teal,0,false);
      star(m,8,(dx,dy)=>[u+dx,.463+dy,z+.59],.133,ivory,17);
      for(let i=0;i<3;i++){
        const a=u-.118+.117*i;
        m.lathe(a,z+.126,[[.608,.052],[.718+.041*i,.052],[.718+.041*i,.009]],[0xdd983a,0x456c87,0xab473a][i],0,6);
      }
    }
    for(const d of signs)m.lamp(x+d*.921,1.037,z+.716,.062);
  }
  const z=4.34;
  for(const [r,c] of [[1.683,blue],[1.544,ivory],[1.373,teal]]){
    m.lathe(0,z,[[.247,r],[.247,r-.121]],c,19,8);
  }
  for(let j=0;j<8;j++){
    const x=Math.cos(j*tau/8)*.842,u=z+Math.sin(j*tau/8)*.842;
    star(m,8,(dx,dz)=>[x+dx,.249,u+dz],.324,blue,19);
  }
  star(m,8,(x,u)=>[x,.249,z+u],.6,brass,19);
  walkers(m,.24,[[-3.766,2.846,0xa1321b],[-3.443,2.791,0xe9a652],[-3.116,2.746,0x354661],
    [2.848,2.769,0xda8421],[3.452,2.847,0x237576],[1.07,.945,0x924639],[1.34,.931,0x19748d]]);
}

function anchorage(m:DistrictModel){
  // Fan of warm brass ribs and a curved star-lit cinema marquee.
  const x=-3.421;
  const front=(t:number):V=>[x+t*1.371,1.219-.113*t*t,2.594-.567*t*t];
  const arc=sample(22,t=>front(2*t-1));
  m.surface(arc.map(([u,y,z])=>[[u,1.209,1.612],[u,y,z],[u,y-.14,z],[u,1.128,1.612]]),0x245069,19);
  for(let i=0;i<=22;i++){
    const [u,y,z]=arc[i];
    m.orb(u,y-.069,z+.019,.044,.043,amber,10,5,3);
    if(i%2===0)m.beam([x,1.119,1.644],[u,y-.151,z],.028,brass,19);
    if(i)m.beam(arc[i-1],arc[i],.019,sky,17);
  }
  m.box(x,.24,1.765,2.199,.928,.244,0x654735,3);
  for(let j=-2;j<=2;j++)m.box(x+j*.54,.24,1.912,.049,.927,.064,brass);
  for(let j=0;j<4;j++)m.box(x,.237,2.471-.152*j,2.611-.102*j,.044*(j+1),.156,sandstone,5);
  for(const s of signs){
    const u=x+s*1.209;
    m.box(u,.24,2.054,.117,.786,.131,0x593735);
    m.lamp(u,1.038,2.054,.084);
    m.box(x+s*1.457,.41,1.778,.28,.514,.069,ink);
    for(let j=0;j<6;j++)m.box(x+s*1.457,.449+j*.068,1.819,.183-.078*Math.cos(j*2),.058,.027,j%2?teal:sky,17);
  }
  // Queue stanchions, velvet ropes and a few visitors under the lights.
  m.box(x,.245,3.056,1.78,.013,1.067,0x84252a);
  for(const s of signs){
    for(let j=0;j<4;j++){
      const u=x+.904*s,z=2.515+j*.344;
      m.lathe(u,z,[[.24,.051],[.27,.016],[.449,.014]],brass,19,6);
      m.orb(u,.459,z,.029,.029,amber,10,5,2);
      if(!j)continue;
      const path=sample(6,t=>[u,.436-.256*t*(1-t),z-.344*t]);
      for(let k=1;k<path.length;k++)m.beam(path[k-1],path[k],.013,0x8e2128);
    }
  }
  walkers(m,.258,[[x-.37,2.735,0x416397],[x-.175,2.821,0xd05532],[x+.35,3.322,ivory],[x+.531,3.413,0x855b66]]);
  walkers(m,.24,[[x+1.869,3.247,0xe18637],[x+2.167,3.214,0x257683]]);
}

const courts:Record<string,Study>={
  'cn-datong':datong,'cn-shijiazhuang':shijiazhuang,'cn-hefei':hefei,'cn-luzhou':luzhou,
  'tw-taitung':taitung,'cn-jilin':jilin,'gh-accra':accra,'in-mumbai':mumbai,
  'ae-abu-dhabi':abuDhabi,'uz-samarkand':samarkand,'us-anchorage':anchorage,
};

// All additions sit on the existing levelled district deck. Terrain and
// rotation are applied by District to the one shared indexed mesh.
export function frontage(m:DistrictModel,id:string,_terrain:Terrain):void{
  courts[id]?.(m);
}
