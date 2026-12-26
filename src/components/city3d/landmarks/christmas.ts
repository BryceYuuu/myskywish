import {harbourFin} from './eastern-details';
import {towerProfile} from './hisaya-park';
import {libraryFloors,flagPoint,aquariumEdge,parkRoof,theatreRim} from './city-quays';
import {bevel,shedRib,capeHouse,pineTrunks} from './city-courts';
import {archStation,naplesBay,crescentPoint,organHeight,lakeTiers} from './city-lanes';
import {elbPanel,operaWalks,hiveRadius,muCourts} from './city-arcades';
import {cupolas,lotusWall} from './city-arches';
import {castleRock,canalHouses,sailEdge} from './winter-spires';
import {pavilionLevels,florenceRib,parasol,copperDome} from './civic-squares';
import {sails,shellPoint,prang,arenaBays,arenaHeight,arenaPoint,basilicaTowers,basilicaRadius} from './harbour-lights';
import {twinX,twinLevels,salesPoint,bankLevels} from './seven-skylines';
import {districts} from '../districts';
import * as THREE from 'three';
import {hongyaBay} from './hongya-layout';
import {bundLocal,shoreX} from '../huangpu';
import {causewayX,suBridges} from '../west-lake';
import {cityHash} from '../city-data';
import type {Light} from '../city-shaders';
import type {DistrictFinish} from './district-material';
import {DistrictModel,signs,tau,ivory,wood,type V} from './district-kit';
import {brass,trace} from './places';
import {burjSteps,burjWing,eiffelSections,parkZ,skyEdge,willisHeights} from './winter-metropolises';
import {cantonProfile,pingAnProfile} from './metro';
import {cityFir,firNeedles} from './city-firs';
import {winterPlots} from './winter-plots';

// All launch scenes follow China Standard Time even when viewed abroad.
// Explicit URLs let the release team preview either version throughout the year.
export function christmasEnabled(now:number,season:string|null){
  if(season==='christmas')return true;
  if(season==='classic')return false;
  return new Date(now+8*3600_000).getUTCMonth()===11;
}

const frost:DistrictFinish={fragment:`
  if(k==8. || k==15. || k==5.){
    float coverSnow=smoothstep(.39,.89,n.y+.29*(grain.g-.5));
    float tracks=smoothstep(.18,.84,noise(p.xz*.54)+.24*grain.a);
    vec3 snow=vec3(.56,.69,.88)*(.33+.41*shade+.34*sun-.41*uNight);
    snow+=vec3(.14,.068,.026)*lit*tracks;
    col=mix(col,snow,coverSnow*(.33+.52*tracks));
  }`};

const candle=0xffb44f, ruby=0xff2921, blue=0x67caff, white=0xffedc4;
type LightAt=(p:V,color:number,size:number,rotating?:boolean)=>void;
type Decorator=(model:DistrictModel,light:LightAt)=>void;

function star(m:DistrictModel,p:V,r:number,yaw:number,light:LightAt) {
  const [x,y,z]=p;
  const edge=Array.from({length:10},(_,i):V=>{
    const a=i*tau/10,d=r*(i%2 ? .44 : 1);
    return [x+Math.sin(a)*d*Math.cos(yaw),y+Math.cos(a)*d,z-Math.sin(a)*d*Math.sin(yaw)];
  });
  for(const s of signs) {
    const center:V=[x+s*r*.29*Math.sin(yaw),y,z+s*r*.29*Math.cos(yaw)];
    m.surface([edge,edge.map(()=>center)],s>0?0xffce59:0xe68c30,21);
  }
  light(p,candle,r*4.4);
}

// Separate drooping boughs spiralling around a tapered trunk, with alternating
// deep green undersides and frost on the upper needles.
function fir(m:DistrictModel,light:LightAt,x:number,z:number,height:number,snow:boolean,base=.24,narrow=false) {
  let points=0;
  const start=m.xyz.length,dy=base-.25;
  m.measureFir(x,z,base,height*1.084,()=>{
    fullFir(m,([lx,y,lz],c,size)=>{points++;light([lx,y+dy,lz],c,size)},x,z,height,snow,narrow);
    if(dy)for(let i=start+1;i<m.xyz.length;i+=3)m.xyz[i]+=dy;
  },()=>points);
}

function fullFir(m:DistrictModel,light:LightAt,x:number,z:number,height:number,snow:boolean,narrow:boolean) {
  const at=(t:number,a:number,r:number):V=>[x+height*r*Math.cos(a),.25+height*t,z+height*r*Math.sin(a)];
  const width=(t:number)=>(narrow?.169:.224)*(1-t)+.009;
  // Keep the parcels on the planter rim so they never float over the kerb.
  const trim=Math.min(1,height/3.25),needles=firNeedles(height*1.084);
  const rim=.25+.15*trim;
  m.lathe(x,z,[[.25,height*.068],[rim,height*.072],[rim,0]],wood,0,12);
  m.beam(at(0,0,0),at(.97,0,0),height*.037,0x503222,0,.023*trim);
  for(let tier=0;tier<17;tier++){
    const t=.105+tier*.05;
    const count=17-Math.floor(tier*.47);
    for(let j=0;j<count;j++){
      const seed=tier*28+j;
      const a=tier*2.4+tau*(j+cityHash(seed)*.27)/count;
      const r=width(t)*(.86+.22*cityHash(seed+8));
      const tip=t+cityHash(seed+5)*.047;
      const rows:V[][]=[];
      for(const s of [0,.56,.82,1]){
        const h=tip+(.16-.075*t)*(1-s)**1.65;
        const w=(1-s*s)*4.67/count;
        rows.push([at(h-.021,a-w,r*s),at(h+.006,a,r*s),at(h-.023,a+w,r*s)]);
      }
      m.surface(rows, [0x125443,0x1e624b,0x1d483e,0x286041][seed%4],needles,false);
      if(snow && cityHash(seed+14)>.37){
        m.surface([[at(tip+.047,a-.78/count,r*.62),at(tip+.047,a+.78/count,r*.62)],
          [at(tip+.009,a,r*.97),at(tip+.011,a-.22/count,r*.94)]],0xdcebf6,5,false);
      }
    }
  }
  for(let i=0;i<236;i++){
    const t=.14+.783*i/236,a=i*tau*7.3/236;
    const p=at(t+.018*Math.sin(a*3),a,width(t)*1.04);
    light(p,i%9===0?ruby:i%4===0?white:candle,height*(i%4===0?.077:.06));
    if(i%5===0){
      const [bx,y,bz]=at(t-.026,a,width(t)*1.04);
      const r=height*(.011+.009*cityHash(i));
      m.orb(bx,y,bz,r,r,i%3?0xda151b:0xffb632,17,6,4);
    }
  }
  star(m,at(.998,0,0),height*.086,.49,light);
  for(let j=0;j<9;j++){
    const [bx,,bz]=at(0,j*tau/9,.051);
    const w=trim*(.054+.02*cityHash(j+1));
    m.box(bx,rim,bz,w,w*.83,w,j%2?0xb92224:0x2a6442,0);
    m.box(bx,rim,bz,.012*trim,w*.85,w+.003*trim,brass,17);
    m.box(bx,rim+w*.64,bz,w+.003*trim,.01*trim,w+.003*trim,brass,17);
  }
}

function swag(m:DistrictModel,light:LightAt,from:V,to:V,sag:number,color:number,size=.19) {
  const row:V[]=[];
  for(let i=0;i<=18;i++){
    const t=i/18;
    const p:V=[from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1])-4*sag*t*(1-t),from[2]+t*(to[2]-from[2])];
    if(i%3===0)row.push(p);
    light(p,i%5?color:white,size);
  }
  trace(m,row,.016,0x26493b,0,false);
}

const cathedral:Decorator=(m,light)=>{
  fir(m,light,-4.095,3.6,2.7952,true,0.22);
  // Leave the stairs and all four arched doors clear.
  for(const s of signs){
    for(let j=-2;j<=2;j++){
      const z=j*2.64;
      m.lathe(s*5.46,z,[[.22,.118],[.58,.103],[.63,.054],[2.38,.041]],0x463e33,0,8);
      m.lamp(s*5.46,2.43,z,.119);
      if(j<2)swag(m,light,[s*5.46,2.34,z],[s*5.46,2.34,z+2.64],.48,candle);
    }
    for(let i=0;i<=36;i++){
      const a=i*Math.PI/36;
      light([s*3.98,2.24+1.44*Math.sin(a),1.44*Math.cos(a)],candle,.161);
    }
  }
  // A second, lower chain of lights frames the near side of the square.
  for(let i=0;i<5;i++){
    const a=i*.285-.51;
    const point=(v:number):V=>[6.09*Math.cos(v),1.38,6.09*Math.sin(v)];
    const [x,y,z]=point(a);
    m.beam([x,.24,z],[x,y,z],.055,0x263343);
    m.lamp(x,y,z,.104);
    if(i)swag(m,light,point(a-.285),point(a),.31,candle,.25);
  }
  for(let i=0;i<1850;i++){
    light([cityHash(5*i+1)*29-12,cityHash(5*i+2)*15,cityHash(5*i+3)*31-11],0xdfedff,-.032-.061*cityHash(5*i+4));
  }
};

const wheel:Decorator=(m,light)=>{
  for(const s of signs){
    for(let i=0;i<384;i++){
      const a=tau*i/384;
      light([5.84*Math.cos(a),7.91+5.84*Math.sin(a),s*.41],i%8===0?white:blue,.31,true);
    }
    for(let j=-12;j<12;j+=3){
      swag(m,light,[s*1.76,2.44,j],[s*1.76,2.44,j+3],.61,candle,.43);
      if(j%6===0)star(m,[s*1.76,2.98,j],.34,0,light);
    }
    for(const d of signs){
      for(let i=0;i<47;i++){
        const t=i/46;
        light([s*5.3*(1-t),.9+7.01*t,d*(2.46-.83*t)],candle,.31);
      }
    }
    // Icicle strings divide the wheel into twelve scallops.
    for(let j=0;j<12;j++){
      for(let i=0;i<23;i++){
        const t=i/23,a=(j+t)*tau/12;
        const r=5.61-.64*Math.sin(Math.PI*t);
        light([r*Math.cos(a),7.91+r*Math.sin(a),s*.48],i%5?candle:white,.28,true);
        if(i%3===0)light([(r-.139)*Math.cos(a),7.91+(r-.139)*Math.sin(a),s*.48],white,.215,true);
      }
    }
    star(m,[0,7.91,s*1.72],.76,0,light);
  }
};

const market:Decorator=(m,light)=>{
  fir(m,light,-1.395,3.78,2.2694,false,0.22);
  for(let i=0;i<3;i++){
    const x=4.49+.21*i,z=2.91-i*2.53;
    m.box(x,.23,z,1.41,1.33,2.06,wood);
    for(const s of signs){
      const roof=(a:number):V[]=>signs.map(d=>[x+s*a*.89,2.22-.63*a,z+d*1.24]);
      m.surface([roof(0),roof(1)],i%2?0x287064:0x9a2821,0,false);
      const end=z+s*1.22;
      m.surface([[[x-.89,1.55,end],[x+.89,1.55,end]],[[x,2.22,end],[x,2.22,end]]],wood,0,false);
      m.box(x+s*.72,1.01,z,.037,.48,1.79,0xf19b40,21);
      m.box(x+s*.76,.928,z,.25,.076,1.91,brass);
      for(let j=-3;j<=3;j++)m.box(x+s*.78,.98,z+j*.24,.106,.19,.105,j%2?ruby:0x206252);
      swag(m,light,[x+s*.83,1.62,z-1.16],[x+s*.83,1.62,z+1.16],.19,candle);
    }
    m.box(x,.96,z+1.04,1.12,.48,.037,0xffb553,21);
    // Projecting counter, striped awning and small parcels in each opening.
    for(const s of signs){
      const front=z+s*1.081;
      m.box(x,.997,front,1.17,.49,.035,0xd7852d,21);
      m.box(x,.756,front+s*.097,1.36,.061,.31,0xb66a32);
      for(let j=-3;j<=3;j++){
        const a=x+j*.181;
        m.box(a,.838,front+s*.118,.125,.11+.18*cityHash(i*3+j),.129,j%2?0xec9a30:0x227362,17);
        m.box(a,1.32,front+s*.084,.18,.136,.26,j%2?ivory:0xc12e1e,0);
      }
      for(const side of signs){
        m.box(x+side*.635,.25,front,.092,1.26,.1,0xb07e4f);
        m.beam([x+side*.86,1.59,front+s*.18],[x,2.24,front+s*.18],.048,ivory);
      }
      for(const h of [.36,.49,.62,1.516])m.box(x,h,front,1.31,.029,.076,brass);
      for(const j of [-1,0,1])m.box(x+j*.32,1.01,front+s*.033,.028,.49,.03,wood);
      swag(m,light,[x-.82,1.57,front+s*.2],[x+.82,1.57,front+s*.2],.14,candle,.24);
    }
    star(m,[x,1.8,z+1.27],.209,0,light);
  }
};

// Use the same local frame as the Bund mesh, including the curved embankments.
const riverLights:Decorator=(m,light)=>{
  const [x,base,z]=bundLocal(106.05,0.61,-124.5);
  const height=16.4668;
  fir(m,light,x,z,height,false,base);
  // Keep the tree's low garlands visible from the opposite bank.
  for(let i=0;i<192;i++){
    const t=i/192,a=t*tau*5;
    const r=height*.208*(1-t);
    light([x+r*Math.cos(a),base+height*(.143+t*.803),z+r*Math.sin(a)],i%6?candle:ruby,height*.053);
  }
  for(const east of [true,false]){
    const sign=east?1:-1;
    for(let j=0;j<54;j++){
      const start=-174+3*j;
      for(let i=0;i<10;i++){
        const t=i/10,p=start+3*t;
        light(bundLocal(shoreX(p,east)+sign*.45,1.78-1.94*t*(1-t),p),
          i===0?white:east?candle:0xff9447,.96);
      }
      if(j%4===0){
        const top=bundLocal(shoreX(start,east)+sign*.45,2.66,start);
        m.beam([top[0],1.81,top[2]],top,.049,brass);
        star(m,top,.61,-.96,light);
      }
    }
  }
  // Keep the bridge lights on the outer handrail, independent of the fir.
  const [bridgeX,,bridgeZ]=bundLocal(132,0,-146);
  for(let i=0;i<128;i++){
    const a=tau*i/128;
    light([bridgeX+8.86*Math.cos(a),2.19,bridgeZ+8.86*Math.sin(a)],i%8?candle:ruby,1.54);
  }
};

const palaceSnow:DistrictFinish={fragment:`
  if(k==2. || k==5. || k==8.){
    float skyward=smoothstep(.55,.98,n.y);
    float drift=noise(p.xz*3.8)*.58+grain.g*.23;
    float snow=k==2. ? .13+.21*drift : .45+.31*drift;
    vec3 ice=vec3(.67,.77,.94)*(.35+.46*sun+.29*shade-.35*uNight);
    col=mix(col,ice,snow*skyward);
  }`};

const palaceWinter:Decorator=(m,light)=>{
  // Leave the central gates and the gold roof ridges clear. The lanterns
  // stand beside the stairs, on the paving outside the marble terraces.
  for(const s of signs){
    for(const z of [-34,-17,-7,1,14,18,26,35,44]){
      const x=s*(z===14?7.3:5.54);
      m.lathe(x,z,[[.24,.28],[.48,.28],[.56,.1],[2.66,.072]],0x4c322c);
      m.beam([x,2.64,z],[x-s*1.01,2.64,z],.077,brass);
      const cx=x-s*.78;
      m.lathe(cx,z,[[1.52,.17],[1.62,.33],[1.86,.42],[2.19,.42],[2.44,.29],[2.53,.13]],0xce1b0c,11,10);
      for(const h of [1.54,2.47])m.lathe(cx,z,[[h,.24],[h+.088,.24]],brass,10);
      m.beam([cx,1.54,z],[cx,1.09,z],.067,0xb42217);
      light([cx,2.04,z+.44],0xff4c18,2.38);
    }
    for(let j=-12;j<=12;j++){
      light([s*15.87,1.59,3.5*j],candle,.88);
      if(j%2===0){
        const x=s*15.46,z=j*3.5;
        m.beam([x,.24,z],[x,2.36,z],.077,0x672518);
        m.orb(x,2.41,z,.31,.46,0xe72112,11,7,4);
        light([x,2.72,z+.24],0xff5427,2.08);
      }
    }
  }
  for(let i=0;i<2380;i++){
    light([(cityHash(i*5+1)-.5)*82,cityHash(i*5+2)*40,cityHash(i*5+3)*102-34],
      0xfff5e5,-(.063+cityHash(i*5+4)*.157));
  }
};

const hillside:Decorator=(m,light)=>{
  for(let level=0;level<4;level++){
    for(let i=0;i<10;i++){
      const bay=hongyaBay(level,i);
      if(bay.stairs)continue;
      const y=bay.y+.24+bay.h*.7;
      for(let j=0;j<=14;j++){
        const t=j/14;
        light([bay.x+(bay.width+.31)*(t-.5),y-.43*Math.sin(t*Math.PI),bay.front-1.12],j%5?0xffaf40:ruby,.79);
      }
    }
  }
  // Curved lamp strings are hung from the existing gallery posts.
  for(let i=0;i<12;i++){
    const x=(i-5.5)*4.47;
    swag(m,light,[x-2.08,3.11,-11.2],[x+2.08,3.11,-11.2],.62,i%2?candle:0xff6333,.63);
    star(m,[x,2.09,-11.22],.43,2.4,light);
    for(let j=0;j<10;j++){
      const t=j/10;
      light([x+4.46*(t-.5),3.54+.08*Math.cos(t*tau),-11.41],j%3?candle:ruby,.68);
    }
    for(const end of signs)m.beam([x+2.08*end,3.11,-10.63],[x+2.08*end,3.11,-11.2],.05,wood);
  }
  // Light only alternating stays so the bridge remains open against the river.
  const cx=-31,cz=-41.6;
  for(const side of signs){
    for(const direction of signs)for(let j=0;j<14;j+=2){
      for(let k=0;k<35;k++){
        const t=k/35;
        light([cx+side*(.32+1.6*t),8.9+(1-t)*(16.1-j*.65),cz+direction*(43-j*2.53)*t],
          j%4===0?white:0xff5837,.74);
      }
    }
    for(let i=0;i<194;i++){
      const z=cz-50+i*.52;
      light([cx+side*2.17,6.96,z],i%8?ruby:0xffab52,.84);
    }
  }
  star(m,[cx,26.51,cz],1.83,1.88,light);
  m.beam([cx,25.23,cz],[cx,26.36,cz],.16,brass);
};

const towerLights:Decorator=(m,light)=>{
  // The light canopy follows the tower's taper. Strings converge at the lower
  // observation deck and terminate at ground anchors outside the entrance.
  for(let j=0;j<22;j++){
    const a=tau*j/22,c=Math.cos(a),s=Math.sin(a);
    const at=(t:number):V=>{
      const r=1.59+4.64*t-.63*Math.sin(Math.PI*t);
      return [c*r,14.63-14.21*t,s*r];
    };
    m.lathe(6.23*c,6.23*s,[[.22,.186],[.47,.125],[.51,.01]],brass);
    trace(m,Array.from({length:6},(_,i)=>at(i/5)),.014,0x385555,0,false);
    for(let i=0;i<=43;i++)light(at(i/43),j%3===0?0x79ccc5:candle,.41);
  }
  for(let i=0;i<360;i++){
    const t=i/360,a=t*tau*4.5,r=1.68+4.64*t-.63*Math.sin(Math.PI*t);
    light([Math.cos(a)*r,14.63-14.21*t,Math.sin(a)*r],i%8?0xffab49:ruby,.58);
  }
  for(let i=0;i<104;i++){
    const a=tau*i/104;
    light([3.48*Math.cos(a),20.71+.24*Math.cos(a*8),3.48*Math.sin(a)],candle,.68);
  }
  star(m,[0,34.11,0],1.32,.795,light);
};

const lakeLanterns:Decorator=(m,light)=>{
  // Follow the six arched spans, keeping the centre of the causeway open.
  for(let j=0;j<=492;j++){
    const z=-16+j*.5;
    const crossing=suBridges.find(([,v])=>Math.abs(v-z)<6);
    const y=crossing?1.34+2.01*(1-((z-crossing[1])/6)**2):1.34;
    for(const s of signs)light([causewayX(z)+s*2.19,y,z],j%14===0?white:candle,j%14===0?3.9:1.39);
  }
  // Floating star lanterns in three open reaches of the lake.
  for(const [cx,cz,r,count] of [[-195,69,28,18],[-193,155,16,12],[-151,107,13,10]]){
    for(let j=0;j<count;j++){
      const t=j/(count-1),a=t*tau;
      const x=cx+r*(t*2-1),z=cz+r*.46*Math.sin(a)+3.2*cityHash(j);
      const size=j%4===0?1.47:.69+.4*cityHash(7*j);
      m.lathe(x,z,[[0,size],[.32,size*.92],[.34,.04]],0x83351f,0,10);
      for(let k=0;k<5;k++){
        const angle=k*tau/5;
        const at=(theta:number,h:number,radius:number):V=>[x+size*radius*Math.cos(theta),.32+size*h,z+size*radius*Math.sin(theta)];
        m.surface([[at(angle-.6,0,.47),at(angle+.6,0,.47)],
          [at(angle-.43,.34,.86),at(angle+.43,.34,.86)],
          [at(angle,.73,1.26),at(angle,.73,1.26)]],j%3?0xfb7c37:0xffda8b,1,false);
      }
      m.orb(x,.32+.58*size,z,.32*size,.62*size,white,1,8,5);
      light([x,.4+1.18*size,z],j%3?0xff7132:candle,4.18*size);
    }
  }
};

const evergreen=0x23da86;
const manhattan:Decorator=(m,light)=>{
  // Three Art Deco setbacks carry separate warm, red and green courses.
  for(const [y,x,z,color] of [[28.58,2.31,1.78,evergreen],[31.73,1.86,1.62,candle],[33.09,1.58,1.46,ruby]]){
    for(const s of signs)for(let j=-7;j<=7;j++){
      light([x*j/7,y,z*s],color,.84);
      light([x*s,y,z*j/7],color,.84);
    }
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    for(let j=0;j<14;j++){
      const r=1.49-.069*j;
      light([r*Math.cos(a),33.23+.31*j,r*Math.sin(a)],j<6?ruby:j<9?white:evergreen,.85);
    }
  }
  for(const s of signs)swag(m,light,[-3,1.15,s*4.47],[0,1.15,s*4.47],.35,candle);
};

const shiba:Decorator=(m,light)=>{
  fir(m,light,5.084,-2.566,6.8201,false);
  for(const s of signs)for(const t of signs){
    const row:V[]=[];
    for(let j=0;j<=48;j++){
      const u=j/48,r=1.52+3.56*u*u;
      const p:V=[s*r,14.4-13.86*u,t*r];
      if(j%4===0)row.push(p);
      light(p,j%6===0?ruby:candle,.59);
    }
    trace(m,row,.022,brass,0,false);
  }
  for(const [h,r] of [[14.5,2.61],[15.56,2.46],[24.68,1.22]]){
    for(let i=0;i<56;i++){
      const a=i*tau/56;
      light([r*Math.cos(a),h,r*Math.sin(a)],i%4?candle:white,.61);
    }
  }
};

const westminsterLights:Decorator=(m,light)=>{
  fir(m,light,-4.5,0.27,3.4483,false,0.19);
  for(let j=-6;j<6;j+=2)swag(m,light,[j,1,-3.12],[j+2,1,-3.12],.23,candle,.156);
  for(const s of signs){
    for(let j=0;j<4;j++){
      const x=-.86+2.91*s,z=1.44+1.83*j;
      swag(m,light,[x,2.74,z],[x,2.74,z+1.83],.28,j%2?ruby:candle,.208);
    }
    for(let i=0;i<16;i++){
      const t=i/8-1;
      light([s*.97,7.57,t*.97],candle,.22);
      light([t*.97,7.57,s*.97],candle,.22);
    }
  }
};

const pearlSpiral:Decorator=(m,light)=>{
  // The lamps sit on the actual twisted shell and the tilted cabin track.
  for(let i=0;i<3;i++)for(let j=0;j<148;j++){
    const t=j/148,[x,y,z]=cantonProfile(t,tau*(i/3+t*.72));
    light([x*1.092,y,z*1.092],i===0?ruby:i===1?candle:white,.71);
  }
  for(let j=0;j<64;j++){
    const a=tau*j/64;
    light([3.29*Math.cos(a),45.56+.51*Math.sin(a),3.29*Math.sin(a)],j%4?ruby:candle,.91);
  }
  for(let i=0;i<8;i++){
    const at=(j:number):V=>[6.56*Math.cos(tau*j/8),1.14,6.56*Math.sin(tau*j/8)];
    swag(m,light,at(i),at(i+1),.27,candle,.47);
  }
};

const futian:Decorator=(m,light)=>{
  // Fine strings drop from each sky lobby, following the eight corner ribs.
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    for(const t of [.16,.34,.52,.7,.88,.99]){
      const n=5+(i*7+Math.floor(t*100))%9;
      for(let j=0;j<n;j++){
        const [x,y,z]=pingAnProfile(t-j*.006,a);
        light([x*1.082,y,z*1.082],j===n-1?candle:j%4?blue:white,.9);
      }
    }
    for(let j=0;j<=20;j++){
      const r=2.93-j*.126;
      light([r*Math.cos(a),53+j*.34,r*Math.sin(a)],i%2?candle:white,1.05);
    }
  }
  star(m,[0,60.76,0],.79,.67,light);
};

// Place each run on the same profile as its supporting architecture.
const parisLights:Decorator=(m,light)=>{
  fir(m,light,2.565,6.66,7.3478,false,0.21);
  for(const s of signs)for(const t of signs){
    for(let j=1;j<eiffelSections.length;j++){
      const [h,a]=eiffelSections[j-1],[top,b]=eiffelSections[j];
      for(let i=0;i<6;i++){
        const r=a+(b-a)*i/6+.08;
        light([s*r,h+(top-h)*i/6,t*r],i%4?candle:white,.69);
      }
    }
    if(s!==t)continue;
    for(const [h,r] of [[6.39,3.98],[12.36,2.11],[28.81,1.04]]){
      for(let j=-10;j<10;j++)light([s*r,h,r*j/10],j%4?candle:white,.49);
      for(let j=-10;j<10;j++)light([r*j/10,h,t*r],j%4?candle:white,.49);
    }
  }
};
const marinaLights:Decorator=(m,light)=>{
  for(let j=0;j<192;j++){
    const [x,y,z]=skyEdge(j*tau/192);
    light([x,y+.33,z],j%5?candle:white,.51);
  }
  for(const x of [-10.7,0,10.7]){
    for(let j=-3;j<=3;j++){
      const px=x+1.05*j;
      const n=5+Math.round(4*(1+Math.cos(3*j+x)));
      for(let i=0;i<n;i++)light([px,19.48-i*.27,parkZ(px)-.97],i===n-1?candle:blue,.48);
    }
    swag(m,light,[x-3.4,1.26,parkZ(x)-5.45],[x+3.4,1.26,parkZ(x)-5.45],.57,candle,.37);
  }
};
const dubaiLights:Decorator=(_,light)=>{
  for(let i=0;i<burjSteps.length;i++){
    const top=burjSteps[i];
    for(let j=0;j<=16;j++)light(burjWing(i,(j/16-.5)*Math.PI,top+.14),i%3?candle:white,1.19);
    for(let j=1;j<23;j++){
      const [x,y,z]=burjWing(i,0,top-j*.47);
      light([x*1.04,y,z*1.04],j%7===0?white:candle,1.14);
    }
  }
};
const lakeCrown:Decorator=(m,light)=>{
  fir(m,light,-4.302,5.015,11.845,false,0.22);
  for(const [h,r] of [[33.47,3.12],[34.14,3.35],[35.48,3.12],[45.09,1.54]]){
    for(let i=0;i<48;i++){
      const a=tau*i/48;
      light([r*Math.cos(a),h,r*Math.sin(a)],h===34.14?white:ruby,.85);
    }
  }
  for(let i=0;i<120;i++){
    const a=tau*i/120;
    light([-16.35+11.04*Math.cos(a),3.33,11.8+9.33*Math.sin(a)],i%4?candle:ruby,.73);
  }
};
const chicagoLights:Decorator=(m,light)=>{
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const h=willisHeights[i][j],x=(i-1)*2.51,z=(j-1)*2.51;
    for(const s of signs)for(let k=-5;k<5;k++){
      const color=h>40?ruby:h>30?evergreen:candle;
      light([x+1.29*s,h+.1,z+k*.251],color,.87);
      light([x+k*.251,h+.1,z+1.29*s],color,.87);
    }
    if(h>40)for(let k=0;k<16;k++)light([x,45+k*.48,z+.22],k%4?white:ruby,.84);
  }
  for(const s of signs)swag(m,light,[-3.3,1.33,5.29*s],[3.3,1.33,5.29*s],.48,candle,.38);
};

// Follow the actual deck radii. The twinkle clock and depth test are shared
// with the older displays, even where the garlands have several tiers.
function bulbsAround(light:LightAt,y:number,r:number,n:number,color:number,size:number,x=0,sag=0){
  for(let i=0;i<n;i++){
    const a=tau*i/n;
    light([x+Math.cos(a)*r,y-sag*Math.abs(Math.sin(a*4)),Math.sin(a)*r],i%6?color:white,size);
  }
}
const twinFestival:Decorator=(m,light)=>{
  for(const s of signs){
    const x=s*twinX;
    for(const [h,r] of twinLevels.slice(1)){
      for(let j=0;j<16;j++)for(let k=0;k<4;k++){
        const start=j*tau/16,end=(j+1)*tau/16,t=k/4;
        const a=(r+.13)*(j%2?.766:1)*(1-t),b=(r+.13)*(j%2?1:.766)*t;
        light([x+Math.cos(start)*a+Math.cos(end)*b,h,Math.sin(start)*a+Math.sin(end)*b],j%3?candle:evergreen,.69);
      }
    }
    for(const side of signs)swag(m,light,[0,17.99,.8*side],[s*3.27,17.99,.8*side],.42,ruby,.71);
    for(let i=0;i<24;i++)light([x,39.52+i*.225,.93-i*.037],i%4?white:candle,.86);
  }
  star(m,[0,18.95,.14],1.24,0,light);
};

const saucerFestival:Decorator=(m,light)=>{
  for(const [y,r,c] of [[14.38,2.47,evergreen],[15.26,2.64,ruby],[15.55,2.33,candle]])
    bulbsAround(light,y,r,72,c,.32);
  for(let j=0;j<3;j++){
    const a=j*tau/3;
    for(let i=0;i<57;i++){
      const t=i/56,r=.97+1.34*(1-t)**2;
      light([Math.cos(a)*r,.27+8.27*t,Math.sin(a)*r],i%3?white:evergreen,.28);
    }
  }
  star(m,[0,18.39,0],.64,.27,light);
  fir(m,light,5.76,3.915,4.8616,false,0.23);
};

const bayFestival:Decorator=(m,light)=>{
  // Cascading icicles at the perforated crown, alternating silver and blue.
  for(let j=0;j<48;j++){
    const a=j*tau/48;
    for(let i=0;i<5+j%7;i++)light(salesPoint(a,32.48-.26*i,.126),i%4?blue:white,.55);
    for(let i=0;i<3;i++)light(salesPoint(a,28.7-i*4.1,.128),i%2?white:candle,.46);
  }
  for(const s of signs)swag(m,light,[0,2.28,-3.2],[s*6.29,2.22,-3.2],.56,candle,.37);
  star(m,[0,33.46,0],1.05,-1.24,light);
};

const angelsFestival:Decorator=(m,light)=>{
  for(const [i,[,h,r]] of bankLevels.entries()){
    bulbsAround(light,h,r+.31,96,i%2?candle:ruby,.46,0,.47);
    for(let j=0;j<8;j++)light([Math.cos(j*tau/8)*(r+.32),h,Math.sin(j*tau/8)*(r+.32)],white,.74);
  }
  for(let i=0;i<3;i++)bulbsAround(light,29.1+i*.9,2.01,64,i%2?evergreen:candle,.53);
  star(m,[0,31.94,0],1.21,-1.1,light);
};

const berlinFestival:Decorator=(m,light)=>{
  for(let i=-5;i<=5;i++){
    const t=i*.27;
    bulbsAround(light,20.77+t,Math.sqrt(1.92**2-t*t)+.09,56,i%2?candle:ruby,.49);
  }
  fir(m,light,-0.584,5.444,8.9188,false,0.22);
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=tau*(i+1)/12;
    swag(m,light,[6.13*Math.cos(a),1.48,6.13*Math.sin(a)],
      [6.13*Math.cos(b),1.48,6.13*Math.sin(b)],.49,candle,.41);
    m.beam([6.13*Math.cos(a),.22,6.13*Math.sin(a)],[6.13*Math.cos(a),1.48,6.13*Math.sin(a)],.027,brass);
  }
};

const mountainFestival:Decorator=(m,light)=>{
  for(let j=0;j<2;j++)for(let i=0;i<220;i++){
    const t=i/220,a=j*Math.PI+tau*4*t,r=1.29-.44*t;
    light([Math.cos(a)*r,2.28+8.42*t,Math.sin(a)*r],j?ruby:white,.39);
  }
  for(let i=0;i<4;i++)bulbsAround(light,11.61+i*.868,2.13,76,i%2?blue:candle,.38);
  for(let i=-16;i<=16;i++){
    const x=.356*i;
    light([x,1.36,4.42-.035*x*x],i%3?candle:ruby,.38);
  }
  fir(m,light,2.88,0.765,6.2712,false,0.23);
};

const harbourFestival:Decorator=(m,light)=>{
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    for(let j=0;j<=14;j++){
      const t=j/14,r=1.82-1.52*t;
      light([Math.cos(a)*r,11.36+t*.45,Math.sin(a)*r],j%2?candle:blue,.234);
    }
    for(let j=0;j<6;j++)light([Math.cos(a)*1.82,11.28-.126*j,Math.sin(a)*1.82],white,.193);
  }
  bulbsAround(light,9.83,1.62,72,blue,.26,0,.24);
  star(m,[0,12.28,0],.44,1.35,light);
  fir(m,light,-3.645,-3.105,3.7629,false,0.22);
};

// Follow the model's own parametric edges so bulbs stay attached when the
// facade is rescaled. All seven scenes reuse the shared twinkling point pass.
const harbourSails:Decorator=(m,light)=>{
  for(const [index,sail] of sails.entries()){
    for(let j=0;j<=66;j++){
      const p=shellPoint(sail,j/33-1,1);
      p[1]+=.052;
      light(p,j%5?(index%2?blue:white):candle,.201);
    }
    for(const s of signs)for(let j=0;j<=17;j++){
      const p=shellPoint(sail,s*.53,j/17);
      p[1]+=.048;
      light(p,j%3?white:blue,.128);
    }
  }
  for(const s of signs)for(let j=-4;j<4;j++)
    swag(m,light,[s*5.75,1.42,j*2.13],[s*5.75,1.42,(j+1)*2.13],.379,candle,.178);
};

const porcelainFestival:Decorator=(m,light)=>{
  for(const [x,z,s] of prang){
    for(const [h,r,tint] of [[.85,2.72,candle],[1.89,2.15,evergreen],[2.82,1.69,candle],[4.54,1.36,white],[5.62,1.01,candle]]){
      for(let j=0;j<48;j++){
        const a=tau*j/48,d=s*r*(1-.085*Math.abs(Math.sin(4*a)));
        light([x+d*Math.cos(a),.23+h*s,z+d*Math.sin(a)],j%4?tint:ruby,.13*s+.065);
      }
    }
  }
  for(const s of signs)for(let j=-4;j<4;j++){
    if(j===-1||j===0)continue;
    swag(m,light,[j*1.32,1.44,s*5.77],[(j+1)*1.32,1.44,s*5.77],.26,candle,.151);
  }
};
const arenaFestival:Decorator=(_,light)=>{
  for(let i=0;i<arenaBays;i++){
    const n=arenaHeight(i);
    for(let j=0;j<n;j++)for(let k=0;k<9;k++){
      const a=tau*(i+k/9)/arenaBays;
      light(arenaPoint(a,1.41+j*1.21,.152),j===1?ruby:k%2?candle:white,.168);
    }
    for(let j=0;j<6;j++)light(arenaPoint(tau*(i+j/6)/arenaBays,2.73,-1.89),i%3?candle:evergreen,.156);
  }
};
const lagoonFestival:Decorator=(m,light)=>{
  for(let j=-4;j<4;j++)swag(m,light,[2.48*j,1.43,8.39],[2.48*(j+1),1.43,8.39],.36,candle,.195);
  for(let i=0;i<16;i++){
    const x=1.49+.583*i;
    swag(m,light,[x,2.42,6.69],[x+.583,2.42,6.69],.145,i%2?white:candle,.114);
  }
  for(const s of signs)for(const t of signs)for(let i=0;i<32;i++)
    light([-1.64+s*.815,.48+i*.19,.11+t*.815],i%3?candle:white,.144);
  star(m,[-1.64,10.43,.11],.38,-.58,light);
  fir(m,light,0.495,3.645,3.4308,false,0.21);
};
const gaudiFestival:Decorator=(m,light)=>{
  for(const [x,z,h,r] of basilicaTowers){
    for(let i=0;i<72;i++){
      const t=.08+.839*i/72,a=tau*3*t,d=basilicaRadius(t,r)+.156;
      light([x+Math.cos(a)*d,3.28+t*(h-4.16),z+Math.sin(a)*d],i%3?candle:x<0?ruby:evergreen,.213);
    }
    bulbsAroundAt(x,z,h-.64,.4,18,white,.22,light);
  }
  star(m,[0,17.38,0],.713,.13,light);
};
function bulbsAroundAt(x:number,z:number,y:number,r:number,n:number,tint:number,size:number,light:LightAt){
  for(let j=0;j<n;j++)light([x+r*Math.cos(tau*j/n),y,z+r*Math.sin(tau*j/n)],tint,size);
}
const museumFestival:Decorator=(m,light)=>{
  for(const s of signs)for(const t of signs){
    const x=1.56*s,z=2.32*t;
    for(let j=0;j<4;j++)for(let k=0;k<16;k++){
      const a=tau*j/4;
      light([x+.919*Math.cos(a)+(k/8-1)*.919*Math.sin(a),4.34,z+.919*Math.sin(a)-(k/8-1)*.919*Math.cos(a)],k%3?blue:white,.136);
    }
    for(let j=0;j<4;j++){
      const a=(2.41+j*1.26)*s;
      swag(m,light,[a,3.311,t*2.72],[a+s*1.26,3.311,t*2.72],.28,candle,.15);
    }
    star(m,[x,6.21,z],.242,.19,light);
  }
  fir(m,light,2.07,-5.535,2.3118,false,0.21);
};
const marketFestival:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=-3;j<3;j++){
      const x=j*2.45;
      swag(m,light,[x,2.03,s*3.35],[x+2.45,2.03,s*3.35],.413,candle,.156);
      swag(m,light,[x,1.65,s*1.62],[x,2.03,s*3.35],.27,j%2?evergreen:ruby,.136);
      m.beam([x,1.65,s*1.43],[x,1.65,s*1.62],.03,brass);
    }
    for(let i=0;i<6;i++)swag(m,light,[(i-3)*2.45,1.67,s*1.62],[(i-2)*2.45,1.67,s*1.62],.26,white,.129);
  }
  for(let j=0;j<6;j++){
    const a=tau*j/28;
    bulbsAroundAt(0,0,3.25+1.69*Math.sin(a),1.59*Math.cos(a),46,j%2?ruby:candle,.135,light);
  }
  star(m,[0,5.53,0],.35,1.88,light);
};

// Follow the same roof sections, dome ribs and walkway used by the ordinary
// models. Only the selected city's decorator runs, in the existing point pass.
const skyGarden:Decorator=(_,light)=>{
  for(let i=0;i<3;i++)bulbsAroundAt(0,0,17.48-i*.47,1.89+i*.24,96,i===1?candle:blue,.24,light);
  for(const s of signs){
    for(const t of signs)for(let j=0;j<80;j++)
      light([s*5.597,.64+.2*j,t*2.493],j%5?white:blue,.206);
    for(let j=0;j<82;j++){
      light([(j-40.5)*.14,16.91,s*2.72],j%3?candle:white,.241);
      light([-2.31+4.62*j/81,13.79+2.42*j/81,s*.55],blue,.171);
    }
  }
};
const goldenEaves:Decorator=(_,light)=>{
  for(const [y,w,d,h] of pavilionLevels){
    for(const s of signs)for(let j=0;j<=52;j++){
      const t=j/26-1;
      light([t*w*.5,y+.211,s*d*.51],j%6?candle:ruby,.063);
      light([s*w*.51,y+.211,t*d*.5],j%6?candle:ruby,.061);
      light([t*(w+.69)*.5,y+h+.03+.085*t**6,s*(d+.68)*.502],j%4?white:candle,.068);
    }
  }
};
const theatreLights:Decorator=(m,light)=>{
  for(let j=-3;j<3;j++)swag(m,light,[j*.648,2.82,3.825],[(j+1)*.648,2.82,3.825],.176,candle,.111);
  for(const s of signs){
    for(let j=0;j<36;j++)light([s*(.19+j*.055),3.21,3.849],j%3?ruby:white,.136);
    for(let j=0;j<7;j++){
      const a=.648*(j-3);
      for(let i=0;i<44;i++){
        const t=i/44;
        light([a+s*.119*Math.cos(3*tau*t),.714+1.91*t,3.56+s*.119*Math.sin(3*tau*t)],j%2?candle:ruby,.083);
      }
    }
    star(m,[s*2.58,4.02,2.23],.241,-.51,light);
  }
  fir(m,light,-2.475,4.59,1.7878,false,0.21);
};
const tuscanStars:Decorator=(m,light)=>{
  for(let j=0;j<8;j++)for(let k=0;k<=54;k++){
    const [x,y,z]=florenceRib(j,k/54);
    light([5.12+(x-5.12)*1.037,y+.094,z*1.037],k%3?white:candle,.162);
  }
  for(const s of signs)for(const t of signs)for(let j=0;j<=70;j++)
    light([-5.12+.95*s,.68+.113*j,3.47+.95*t],j%4?candle:evergreen,.154);
  for(let i=0;i<9;i++)swag(m,light,[-7.42+i*1.135,3.72,2.39],[-7.42+(i+1)*1.135,3.72,2.39],.244,white,.129);
  star(m,[5.12,12.21,0],.431,-.39,light);
};
const timberWaves:Decorator=(_,light)=>{
  for(let j=-5;j<=5;j++)for(let i=0;i<=112;i++){
    const [x,y,z]=parasol(j/5,i/56-1);
    light([x,y+.064,z],j%2?candle:i%3?white:ruby,.144);
  }
};
const artPalaceLights:Decorator=(m,light)=>{
  for(let j=0;j<24;j++)for(let k=0;k<33;k++){
    const [x,y,z]=copperDome(j*tau/24,k/35);
    light([x*1.032,y+.061,.86+(z-.86)*1.032],j%3?candle:evergreen,.114);
  }
  for(const s of signs)for(let k=0;k<4;k++)bulbsAroundAt(s*2.53,2.51,3.11+k*.151,.96-.109*k,42,k%2?ruby:white,.113,light);
  star(m,[0,6.7,.86],.293,.54,light);
};
const royalCourtyard:Decorator=(m,light)=>{
  for(const s of signs){
    for(let i=-4;i<4;i++)swag(m,light,[1.144*i,3.85,s*6.27],[1.144*(i+1),3.85,s*6.27],.272,candle,.15);
    for(let i=0;i<66;i++)light([s*(4.64+.04*i),3.89,6.66],i%4?white:blue,.161);
    fir(m,light,-s*0.81,7.875,2.3598,false,0.21);
  }
  for(let j=0;j<56;j++)light([.54*Math.cos(tau*j/56),4.077+.54*Math.sin(tau*j/56),7.14],j%3?candle:white,.135);
};
const caribbeanLights:Decorator=(m,light)=>{
  for(let i=0;i<9;i++){
    const a=tau*i/40;
    bulbsAroundAt(0,0,7.02+2.05*Math.sin(a),1.89*Math.cos(a),82,i%3?candle:blue,.175,light);
  }
  for(const s of signs)for(let j=0;j<5;j++){
    const x=s*(2.82+j*.946);
    swag(m,light,[x,2.92,2.51],[x+s*.946,2.92,2.51],.28,j%2?ruby:candle,.166);
  }
  star(m,[0,10.66,0],.417,-.38,light);
};

// Reuse the same sparkle geometry and clock for the garlands and falling snow.
function snowfall(light:LightAt,width:number,depth:number,n:number){
  for(let i=0;i<n;i++){
    const p:V=[(cityHash(4*i+1)-.5)*width,cityHash(4*i+2)*15,(cityHash(4*i+3)-.5)*depth];
    light(p,0xe3efff,-.032-.049*cityHash(4*i+4));
  }
}

const viennaMarket:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<6;j++)swag(m,light,[s*(.86+j*.94),3.43,2.69],[s*(1.8+j*.94),3.43,2.69],.28,candle,.154);
    for(let j=0;j<3;j++){
      const x=s*(3+j*1.43);
      for(let i=-10;i<=10;i++)light([x+i*.071,1.438-.049*Math.abs(i),5.11],i%3?white:ruby,.124);
    }
    for(let i=0;i<58;i++)light([s*1.022,1.12+i*.097,3.125],candle,.135);
  }
  fir(m,light,2.565,5.85,3.0609,true,0.22);
  star(m,[0,10.43,2.16],.387,.176,light);
  snowfall(light,24,26,1090);
};
const pragueChimes:Decorator=(m,light)=>{
  fir(m,light,3.51,-0.675,4.0673,false,0.22);
  for(let i=0;i<8;i++){
    const x=-7.78+i*2.1,y=2.64+.315*(i%3);
    for(let j=-16;j<=16;j++)light([x+j*.065,y+.85-.052*Math.abs(j),-3.812],i%2?candle:white,.147);
  }
  for(const [y,r] of [[1.99,.66],[.88,.46]])for(let j=0;j<46;j++){
    const a=tau*j/46;
    light([-3.731,y+r*Math.cos(a),3.27+r*Math.sin(a)],j%4?candle:blue,.094);
  }
  for(const s of signs)star(m,[6.16,8.437,.71+s*1.55],.29,.54,light);
};
const danubeLights:Decorator=(m,light)=>{
  for(let j=-13;j<=13;j++)m.box(j,.29,4.78,.048,.851,.048,0x342e32);
  for(let j=-13;j<13;j++)swag(m,light,[j,1.13,4.78],[j+1,1.13,4.78],.22,candle,.153);
  for(let i=0;i<16;i++)for(let j=0;j<32;j++){
    const a=tau*i/16,b=tau*j/128,r=2.33*Math.cos(b);
    light([r*Math.cos(a),5.79+2.92*Math.sin(b),r*Math.sin(a)],i%2?ruby:candle,.189);
  }
  for(const s of signs)for(const x of [6.68,11.86])for(const t of signs)
    star(m,[s*x+.99*t,5.74,2.49],.215,.31,light);
};
const glockenspiel:Decorator=(m,light)=>{
  for(let j=-9;j<9;j++)swag(m,light,[j*.754,2.9,1.439],[(j+1)*.754,2.9,1.439],.182,j%2?ruby:candle,.122);
  for(const y of [2.52,3.47,4.24])bulbsAroundAt(-1.12,1.96,y,.74,51,candle,.142,light);
  fir(m,light,2.43,2.655,2.7223,true,0.22);
  snowfall(light,23,20,1230);
};
const colouredQuay:Decorator=(m,light)=>{
  for(const [i,h] of canalHouses.entries()){
    for(let j=-16;j<=16;j++){
      light([(i-5.5)*1.64+.051*j,h+.07+(.63+i%3*.09)*(1-Math.abs(j)/16),.912],i%3?candle:blue,.109);
    }
  }
  for(let i=-4;i<4;i++)swag(m,light,[i*2.41,1.57,2.63],[(i+1)*2.41,1.57,2.63],.373,white,.13);
  for(const [x,w] of [[-5.38,4.34],[1.91,5.8],[7.56,3.95]])for(const s of signs)
    for(let j=0;j<=32;j++)light([x+s*w*.46*j/32,3.62-3.33*j/32,3.87],j%4?candle:ruby,.117);
};
const nordicCrown:Decorator=(m,light)=>{
  for(let i=0;i<14;i++)swag(m,light,[-6.59+.771*i,1.45,3.47],[-6.59+.771*(i+1),1.45,3.47],.149,white,.133);
  for(const s of signs)for(const t of signs)for(let j=0;j<72;j++)
    light([5.57+s*1.125,.42+j*.099,2.46+t*1.125],j%4?candle:blue,.141);
  for(const y of [7.72,8.7])bulbsAroundAt(5.57,2.46,y,1.19,64,white,.154,light);
  star(m,[5.57,10.96,2.46],.28,.51,light);
};
const princesLights:Decorator=(m,light)=>{
  for(const side of signs){
    for(let i=0;i<3;i++){
      const x=side*(.84+i*.55);
      swag(m,light,[x,2.66,2.67],[x+side*.55,2.66,2.67],.14,candle,.088);
    }
    bulbsAroundAt(2.56*side,2.16,2.984,.573,38,white,.089,light);
  }
  bulbsAroundAt(0,2.08,6.204,.219,28,candle,.081,light);
};
const castleYule:Decorator=(m,light)=>{
  for(let i=0;i<38;i++){
    const a=castleRock(i,.853,2.04),b=castleRock(i+1,.853,2.04);
    if(a[2]>5.27&&Math.abs(a[0])<2.1)continue;
    swag(m,light,a,b,.19,i%4?candle:evergreen,.224);
    m.beam([a[0],1.47,a[2]],a,.033,brass);
  }
  for(let i=0;i<7;i++){
    const z=-2.14+i*.79;
    swag(m,light,[5.12,4.4,z],[5.12,4.4,z+.79],.18,candle,.176);
  }
  for(const [x,z,r,y] of [[5.05,3.33,1.66,3.02],[-5.01,2.91,.92,3.24],[.72,-3.49,.81,4.34]])
    bulbsAroundAt(x,z,y+.04,r*1.15,61,white,.183,light);
  for(const s of signs)star(m,[s*1.49,3.77,6.13],.252,.25,light);
};
const marbleStars:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<3;j++)star(m,[s*(.771+j*.937),7.23-.51*j,6.63],.177,.21,light);
    for(let i=0;i<12;i++)for(let k=0;k<35;k++)
      light([s*3.216,.62+k*.101,-6.88+i*1.219],i%2?candle:blue,.119);
  }
  for(let j=0;j<60;j++)light([.73*Math.cos(j*tau/60),3.65+.73*Math.sin(j*tau/60),6.811],white,.124);
  star(m,[0,11.067,-2.93],.396,.511,light);
};
const basilicaSnow:Decorator=(m,light)=>{
  for(const s of signs){
    for(const t of signs)for(let j=0;j<64;j++)
      light([s*2.37+t*.932,.531+j*.097,3.823],j%3?blue:white,.127);
    for(let j=0;j<=27;j++)light([s*j*.071,5.12-j*.043,3.62],white,.123);
  }
  fir(m,light,2.96,4.72,2.1587,true,0.22);
  snowfall(light,18,22,1340);
};
const fiveSails:Decorator=(_,light)=>{
  for(let i=0;i<5;i++){
    for(let j=-48;j<=48;j++){
      const p=sailEdge(i,0,j/48);
      p[1]+=.084;
      light(p,i%2?white:blue,.177);
    }
    for(const s of signs)for(let j=0;j<=46;j++){
      const p=sailEdge(i,j/46,s);
      p[1]+=.056;
      light(p,j%4?candle:ruby,.144);
    }
  }
};

const bolshoiLights:Decorator=(m,light)=>{
  for(let j=0;j<8;j++){
    const x=(j-3.5)*.734;
    for(let i=0;i<43;i++){
      const a=tau*3*i/42;
      light([x+.162*Math.cos(a),.58+.058*i,4.73+.162*Math.sin(a)],j%2?white:candle,.123);
    }
    if(j<7)swag(m,light,[x,3.08,4.93],[x+.734,3.08,4.93],.225,ruby,.114);
  }
  fir(m,light,3.915,4.68,1.857,true,0.22);
  snowfall(light,26,28,1120);
};
const cupolaLights:Decorator=(m,light)=>{
  for(const [x,z,y,r] of cupolas){
    bulbsAroundAt(x,z,y-.16,r*1.13,29,white,.135,light);
    bulbsAroundAt(x,z,y+.64*r,r*1.032,24,candle,.125,light);
    for(let i=0;i<12;i++)light([x+r*1.135*Math.cos(i*tau/12),y-.887,z+r*1.135*Math.sin(i*tau/12)],blue,.154);
  }
  star(m,[0,8.59,0],.337,.31,light);
  snowfall(light,22,26,1130);
};
const bosphorusLights:Decorator=(_,light)=>{
  for(const s of signs)for(const t of signs){
    bulbsAroundAt(s*4.73,t*5.19,5.64,.447,21,candle,.153,light);
    bulbsAroundAt(s*2.41,t*3.04,2.78,.91,27,white,.141,light);
  }
  for(let i=0;i<16;i++)for(let j=0;j<13;j++){
    const a=tau*i/16,b=tau*j/54,r=2.19*Math.cos(b);
    light([r*Math.cos(a),4.48+1.56*Math.sin(b),r*Math.sin(a)],j%4?candle:white,.153);
  }
};
const monasLights:Decorator=(_,light)=>{
  for(const s of signs){
    for(let j=-24;j<=24;j++){
      const u=j*.164;
      light([u,1.98,s*3.947],white,.188);
      light([s*3.947,1.98,u],white,.188);
      light([u*.268,11.71,s*1.097],candle,.16);
      light([s*1.097,11.71,u*.268],candle,.16);
    }
    for(const t of signs)for(let j=0;j<49;j++){
      const r=.856-j*.0074;
      light([s*r,2+j*.191,t*r],j%5?candle:ruby,.152);
    }
  }
};
const gatewayLights:Decorator=(_,light)=>{
  for(const s of signs){
    for(let i=0;i<37;i++){
      const a=tau*i/72;
      light([1.094*Math.cos(a),1.577+1.094*Math.sin(a),s*1.181],white,.137);
    }
    for(const t of signs){
      for(let j=0;j<3;j++)for(let i=0;i<=12;i++){
        const a=tau*i/24;
        light([t*(1.79+j*.64)+.261*Math.cos(a),1.592+.261*Math.sin(a),s*.781],candle,.107);
      }
      for(const x of [1.37,3.44])bulbsAroundAt(t*x,s*.978,x<2?3.185:2.55,.316,17,ruby,.119,light);
    }
  }
  bulbsAroundAt(0,0,3.16,1.046,48,candle,.131,light);
};
const gardenLights:Decorator=(_,light)=>{
  bulbsAroundAt(0,0,3.65,1.804,72,candle,.141,light);
  for(const s of signs)for(const t of signs){
    bulbsAroundAt(s*2.25,t*2.25,3.61,.512,24,white,.124,light);
    for(let j=0;j<21;j++){
      const v=j*.225;
      light([s*v,1.061,t*4.77],candle,.142);
      light([s*4.77,1.061,t*v],candle,.142);
      if(j<13)light([s*.441,.367,t*(6.18+j*.155)],blue,.112);
    }
  }
};
const manilaLights:Decorator=(m,light)=>{
  fir(m,light,3.15,1.125,2.3911,false,0.22);
  for(const s of signs){
    swag(m,light,[0,3.42,2.27],[s*2.29,2.57,2.27],.25,candle);
    swag(m,light,[s*2.29,2.57,2.27],[s*5.69,1.38,4.41],.37,white);
  }
  for(let j=0;j<4;j++)for(let i=0;i<27;i++){
    const a=tau*i/27,r=.94-.069*j;
    light([-3.29+r*Math.cos(a),1.469+1.144*j,.73+r*Math.sin(a)],j%2?candle:blue,.132);
  }
};
const lotusLights:Decorator=(_,light)=>{
  for(let j=0;j<6;j++)for(let i=0;i<120;i++){
    const t=.04+.96*i/119,a=tau*(t*.71+j/6);
    const [x,y,z]=lotusWall(t,a);
    light([x+.065*Math.cos(a),y,z+.065*Math.sin(a)],j%2?blue:white,.214);
  }
  bulbsAroundAt(3.46,0,18.19,1.504,48,candle,.215,light);
};
const paulistaLights:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<6;j++)swag(m,light,[(j-3)*1.303,3.43,s*1.886],[(j-2)*1.303,3.43,s*1.886],.397,candle,.143);
    for(const t of signs)for(let i=0;i<27;i++)light([s*3.91,.39+i*.115,t*1.937],i%3?white:ruby,.139);
  }
  fir(m,light,-0.817,-2.288,1.7823,false,0.22);
};
const rosadaLights:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<6;j++){
      const x=s*(3.35+(j-3)*.756);
      swag(m,light,[x,2.75,3.46],[x+s*.756,2.75,3.46],.242,white,.128);
      for(let i=0;i<12;i++)light([x,.38+i*.179,3.47],candle,.129);
    }
  }
  fir(m,light,-1.69,4.699,2.3884,false,0.22);
};
const lapaLights:Decorator=(_,light)=>{
  for(const s of signs){
    for(let j=0;j<20;j++)for(let i=0;i<2;i++)for(let k=0;k<=11;k++){
      const a=tau*k/22;
      light([(j-9.5)*1.11+.442*Math.cos(a),.906+i*1.23+.442*Math.sin(a),s*.491],i?candle:white,.122);
    }
    for(let i=0;i<22;i++)light([.12+i*.12,3.733,s*.487],i%2?white:ruby,.128);
  }
};
const flindersLights:Decorator=(m,light)=>{
  for(let j=-9;j<9;j++){
    if((j>=-8&&j<-5)||(j>=4&&j<7))continue;
    swag(m,light,[j*.959,2.61,3.16],[(j+1)*.959,2.61,3.16],.281,candle,.129);
  }
  bulbsAroundAt(-6.48,2.61,3.18,1.569,58,white,.173,light);
  for(let i=0;i<28;i++)light([5.24+.502*Math.cos(tau*i/28),3.68+.502*Math.sin(tau*i/28),3.31],candle,.115);
  star(m,[-6.48,5.35,2.61],.324,-.25,light);
};

const pennChimes:Decorator=(m,light)=>{
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    light([.918*Math.cos(a),10.34+.918*Math.sin(a),6.38],candle,.165);
  }
  for(const s of signs){
    for(let j=0;j<4;j++){
      const x=1.26+1.297*j;
      swag(m,light,[s*x,3.87,6.521],[s*(x+1.297),3.87,6.521],.38,white,.156);
    }
    for(const t of signs)bulbsAroundAt(t*5.64,s*5.64,5.86,.239,15,candle,.13,light);
  }
  fir(m,light,7.08,-3.01,4.4834,true,0.22);
  snowfall(light,29,28,1180);
};
const elbWaves:Decorator=(_,light)=>{
  for(let e=0;e<4;e++){
    const n=[84,48,96,16][e];
    for(let i=0;i<n;i++){
      const u=i/n;
      const [x,y,z]=elbPanel(e,u,1);
      light([x,y+.102,z],i%6?white:blue,.184);
      light([x*1.023,3.82,z*1.023],candle,.168);
      if(i%4===0)for(let j=1;j<=5;j++){
        const [a,b,c]=elbPanel(e,u,1-j*.031);
        light([a*1.013,b,c*1.013],blue,.129);
      }
    }
  }
  snowfall(light,24,21,830);
};
const templeGarlands:Decorator=(m,light)=>{
  for(let i=-2;i<=2;i++){
    const x=i*2.64;
    for(let j=0;j<2;j++)swag(m,light,[x-1.27+j*1.27,1.947,1.68],[x+j*1.27,1.947,1.68],.169,j?candle:ruby,.115);
    for(const s of signs)for(let k=-5;k<=5;k++)light([x+s*.6+k*.093,3.08+.036*Math.cos(k),1.595],k%2?candle:white,.098);
  }
  for(let j=-2;j<=2;j++){
    const x=j*2.64;
    swag(m,light,[x-1.32,3.78,1.76],[x+1.32,3.78,1.76],.734,white,.141);
  }
  fir(m,light,-1.755,3.105,2.8423,false,0.22);
};
const gildedSquare:Decorator=(m,light)=>{
  fir(m,light,-4.815,-1.125,3.9373,false,0.22);
  for(const s of signs){
    for(let j=0;j<9;j++){
      const u=1+j*.784;
      swag(m,light,[s*u,1.36,-2.096],[s*(u+.784),1.36,-2.096],.236,candle,.114);
    }
    for(let j=0;j<3;j++){
      const z=-.66+2.53*j;
      swag(m,light,[s*6.79,3.6,z-1.241],[s*6.79,3.6,z+1.241],.71,white,.151);
    }
  }
  for(let i=0;i<3;i++)bulbsAroundAt(0,-3.08,6.07+i*.91,1.12-.142*i,34,candle,.136,light);
};
const clothMarket:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=-2;j<=2;j++){
      const x=j*2.38;
      swag(m,light,[x-.96,1.51,s*4.83],[x+.96,1.51,s*4.83],.179,j%2?ruby:candle,.144);
    }
    for(let i=-8;i<=8;i++)for(let k=0;k<=9;k++){
      const a=tau*k/18;
      light([i*13.87/17+.331*Math.cos(a),1.117+.331*Math.sin(a),s*2.267],white,.127);
    }
  }
  fir(m,light,3.33,5.22,1.5129,true,0.22);
  snowfall(light,28,23,1050);
};
const tagusArcades:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<8;j++){
      const z=-5.155+j*1.585;
      swag(m,light,[s*7.023,1.51,z],[s*7.023,1.51,z+1.585],.31,candle,.165);
    }
    for(let j=0;j<5;j++){
      const x=1.756+j*1.456;
      swag(m,light,[s*x,1.501,-4.605],[s*(x+1.456),1.501,-4.605],.239,white,.143);
    }
    for(let j=0;j<28;j++)light([s*1.268,.41+j*.121,-4.129],candle,.129);
  }
  fir(m,light,-4.63,2.98,2.5876,false,0.22);
  star(m,[0,5.985,-4.24],.376,.15,light);
};
const fjordIce:Decorator=(_,light)=>{
  for(const [i,slab] of operaWalks.entries()){
    for(const j of [0,1]){
      const a=slab[j],b=slab[(j+1)%4];
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])*5);
      for(let k=0;k<n;k++){
        const t=k/n;
        light([a[0]+t*(b[0]-a[0]),a[1]+.085+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])],i%2?white:blue,.169);
      }
    }
  }
  for(let i=-16;i<=16;i++)for(let j=0;j<5;j++)light([.19+i*.328,2.59-j*.153,1.48],candle,.114);
  snowfall(light,29,24,980);
};
const hiveRings:Decorator=(_,light)=>{
  for(let i=0;i<9;i++)bulbsAroundAt(0,0,1.722+i*.482,hiveRadius(i)+.131,79-i*3,i%3?candle:ruby,.133,light);
  for(let j=0;j<16;j++)for(let i=0;i<9;i++){
    const a=tau*j/16,r=2.079-i*.14;
    light([r*Math.cos(a),5.869+i*.09,r*Math.sin(a)],white,.139);
  }
};
const lannaLanterns:Decorator=(m,light)=>{
  for(const h of [2.31,4.919])bulbsAroundAt(-3.36,-3.38,h,h<3?1.677:.614,43,candle,.145,light);
  for(const s of signs){
    for(let j=0;j<3;j++){
      const x=1.44+s*(3.11-j*.52),z=4.51-j*.365,y=2.944+j*.68;
      for(let k=0;k<49;k++)light([x+s*.043,y,z-k*(2*z+1.46)/48],j===1?ruby:candle,.138);
    }
    for(let i=0;i<6;i++){
      const x=1.44+s*1.36,z=4.84+i*.41;
      m.beam([x,.23,z],[x,1.18,z],.029,brass);
      m.orb(x,1.23,z,.116,.177,0xda4928,17);
      light([x,1.29,z],candle,.18);
    }
  }
};
const muLanterns:Decorator=(m,light)=>{
  for(const [z,y,w,d,h] of muCourts){
    for(const s of signs){
      const v=z+s*(d*.5+h*.51);
      for(let j=0;j<4;j++){
        const x=(j-2)*w*.239;
        swag(m,light,[x,y+.24+h,v],[x+w*.239,y+.24+h,v],.191,candle,.119);
      }
      for(let j=-3;j<=3;j++){
        const x=s*4.236,u=z+j*.819;
        m.orb(x,y+.87,u,.127,.187,0xbb2921,17);
        light([x,y+.813,u],ruby,.184);
        light([x,y+.66,u],candle,.13);
      }
    }
  }
};
const fortLights:Decorator=(_,light)=>{
  for(const s of signs){
    const x=2.51*s,z=-.76+s*.87;
    for(const [w,d,y] of [[4.16,3.91,2.56],[3.47,3.24,3.791]]){
      for(const t of signs)for(let j=-17;j<=17;j++){
        const v=j/17,h=y+.147*v**6;
        light([x+v*w/2,h,z+t*d/2],candle,.118);
        light([x+t*w/2,h,z+v*d/2],j%4?white:ruby,.113);
      }
    }
  }
  for(let i=-4;i<=4;i++)light([i*.906,.43,5.284],candle,.151);
};
const marketSun:Decorator=(_,light)=>{
  for(let j=0;j<12;j++)for(let k=0;k<14;k++){
    const a=tau*j/12,b=tau*k/60,r=2.29*Math.cos(b);
    light([r*Math.cos(a),2.196+1.59*Math.sin(b),r*Math.sin(a)],white,.155);
  }
  for(const s of signs)for(const t of signs)for(let i=0;i<30;i++){
    const u=s*(2.37+i*.156),v=t*1.582;
    light([u,1.617,v],i%3?candle:ruby,.135);
    light([v,1.617,u],i%3?candle:ruby,.135);
  }
};

const riverArch:Decorator=(m,light)=>{
  for(const s of signs)for(let i=-150;i<=150;i++){
    // More samples along the near-vertical legs than at the crown.
    const t=Math.sin(i*Math.PI/300);
    light(archStation(t,.924,.914*s),i%6?white:blue,.217);
  }
  fir(m,light,-9.688,5.687,3.5655,false,0.22);
};
const coloradoGold:Decorator=(m,light)=>{
  for(const y of [4.313,5.781])bulbsAroundAt(0,0,y,y>5?1.828:1.963,84,candle,.167,light);
  for(const s of signs){
    for(let j=-2;j<2;j++)swag(m,light,[.907*j,3.182,s*4.546],[.907*(j+1),3.182,s*4.546],.199,white,.124);
  }
  fir(m,light,5.31,4.59,3.2269,true,0.22);
  snowfall(light,22,20,870);
};
const monedaCourt:Decorator=(m,light)=>{
  for(let i=-18;i<=18;i++)light([i*.086,2.048,3.879],i%3?candle:ruby,.131);
  for(const s of signs){
    for(let j=0;j<5;j++){
      const x=1.541+j*.686;
      swag(m,light,[s*x,2.883,3.135],[s*(x+.686),2.883,3.135],.172,white,.111);
    }
    for(let j=-16;j<=16;j++)light([s*4.14+j*.144,.412,6.225],blue,.144);
  }
  fir(m,light,-2.52,3.915,2.7758,false,0.22);
};
const naplesGarlands:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<=168;j++){
      light(naplesBay(s,j/168,2.49,-.738),j%8?candle:white,.169);
      if(j%8===0)light(naplesBay(s,j/168,2.193,-.606),ruby,.269);
    }
  }
  bulbsAroundAt(0,-4.64,4.329,3.015,128,white,.181,light);
  fir(m,light,2.795,6.035,3.1891,false,0.22);
};
const limmatTowers:Decorator=(m,light)=>{
  for(const s of signs){
    bulbsAroundAt(s*1.69,2.43,6.62,1.179,48,white,.182,light);
    swag(m,light,[s*.696,5.82,3.611],[s*2.716,5.82,3.611],.291,candle);
    for(const x of [.683,2.699])for(let j=0;j<26;j++)light([s*x,.427+j*.194,3.588],j%4?candle:blue,.129);
  }
  fir(m,light,3.375,-3.015,3.1661,true,0.22);
  snowfall(light,16,19,728);
};
const readingRoom:Decorator=(_,light)=>{
  for(const y of [1.37,3.265])bulbsAroundAt(0,0,y,2.476,128,candle,.144,light);
  for(let i=0;i<16;i++)for(let j=0;j<15;j++){
    const a=i*tau/16,b=.097*j,r=2.129*Math.cos(b);
    light([r*Math.cos(a),3.712+1.298*Math.sin(b),r*Math.sin(a)],i%2?white:blue,.107);
  }
};
const crescentGlitter:Decorator=(m,light)=>{
  for(let i=0;i<=360;i++){
    const t=i/180-1;
    light(crescentPoint(t,2.958,-.193),i%12?white:candle,.166);
    light(crescentPoint(t,1.119-.198*Math.sin(i*tau/24)**2,-.202),i%12?candle:ruby,.129);
  }
  fir(m,light,3.555,6.66,1.6319,false,0.22);
};
const northernChimes:Decorator=(m,light)=>{
  for(let i=0;i<40;i++){
    const a=tau*i/40;
    light([.567*Math.cos(a),6.367+.567*Math.sin(a),2.61],white,.134);
  }
  for(const s of signs)for(let j=0;j<=16;j++){
    const x=s*(.872+.21*j),h=organHeight(j),z=2.055-.036*j;
    light([x,h+.084,z],white,.178);
    for(let k=0;k<7;k++)light([x,h-.113*k,z],j%2?blue:candle,.109);
  }
  fir(m,light,3.105,2.34,2.5941,true,0.22);
  snowfall(light,18,19,995);
};
const vermilionCourt:Decorator=(m,light)=>{
  for(const s of signs){
    for(let i=0;i<45;i++)light([s*5.429,.316,.241+i*.141],i%4?white:ruby,.151);
    for(let i=0;i<26;i++)light([s*(1.29+i*.122),2.416,.254],candle,.154);
    swag(m,light,[s*1.356,2.275,.265],[s*3.47,2.275,.265],.259,white,.151);
  }
  fir(m,light,-3.735,3.105,2.4068,false,0.263);
};
const moatEaves:Decorator=(_,light)=>{
  for(let i=0;i<5;i++){
    const w=(5.235-i*.557)*.5,d=(4.476-i*.45)*.5;
    for(const s of signs)for(let j=-14;j<=14;j++){
      const t=j/14,y=2.381+i*.828+(.09+.21*t**6)*(i===4?.743:.544);
      light([t*w,y,s*(d+.031)],i%2?white:candle,.112);
      if(Math.abs(j)<14)light([s*(w+.031),y,t*d],i%2?white:candle,.112);
    }
  }
};
const dongtingGold:Decorator=(m,light)=>{
  for(const [y,w,d,h] of lakeTiers){
    for(const s of signs)for(let i=-21;i<=21;i++){
      const t=i/21;
      light([t*(w+h*.94)*.5,y+h+.66*h*(.09+.21*t**6),s*((d+h*.97)*.5+.044)],i%7?candle:ruby,.145);
    }
  }
  for(const s of signs)swag(m,light,[s*1.06,1.21,2.533],[s*3.42,1.21,2.533],.341,white,.125);
};
const rivieraLights:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=-2;j<2;j++)swag(m,light,[s*4.075,2.972,j*2.953],[s*4.075,2.972,(j+1)*2.953],.52,candle,.159);
    for(let j=-5;j<=5;j++)star(m,[s*4.946,2.866,j*1.154],.138,tau/4,light);
  }
  bulbsAroundAt(0,1.06,.585,1.926,92,blue,.159,light);
  fir(m,light,-3.825,-2.565,1.1338,false,0.286);
};

function rimLights(light:LightAt,rim:V[],tint:number){
  rim.forEach(([x,y,z],i)=>{
    const [a,,b]=rim[(i+1)%rim.length],n=Math.ceil(Math.hypot(x-a,z-b)/.206);
    for(let j=0;j<n;j++)light([x+(a-x)*j/n,y,z+(b-z)*j/n],j%5?tint:white,.231);
  });
}
const springIce:Decorator=(m,light)=>{
  rimLights(light,bevel(0,0,22.641,2.808,.88,.216),blue);
  rimLights(light,bevel(0,0,19.929,3.52,1.26,.372),candle);
  for(const s of signs){
    for(let j=0;j<3;j++)rimLights(light,bevel(s*(3.14+j*1.974),3.936-j*.524,11.064-j*.294,1.056,.912,.27),white);
    for(let i=0;i<73;i++)light([2.568*s,1.986+.246*i,1.384],i%5?blue:white,.245);
  }
  fir(m,light,4.109,6.236,6.7528,true,0.22,true);
  snowfall(light,26,24,1152);
};
const ouBeacon:Decorator=(m,light)=>{
  for(const [y,r] of [[19.417,2.207],[25.724,2.03],[29.725,1.762]])rimLights(light,bevel(0,0,y,r+.065,r*.934+.066,r*.29),candle);
  for(let j=0;j<8;j++){
    const a=tau*(j+.5)/8;
    for(let k=0;k<=14;k++){
      const r=1.947-1.019*k/14;
      light([r*Math.sin(a),29.534+k*.158,r*Math.cos(a)],blue,.239);
    }
  }
  fir(m,light,-3.985,4.338,8.0941,false,0.378);
};
const linenGreen:Decorator=(m,light)=>{
  bulbsAroundAt(0,2.186,5.043,1.923,89,candle,.178,light);
  for(const s of signs){
    for(const t of signs)bulbsAroundAt(s*5.067,t*2.87,4.094,.879,36,white,.152,light);
    swag(m,light,[2.123*s,2.757,3.711],[4.167*s,2.757,3.711],.373,candle);
  }
  fir(m,light,1.53,6.03,2.6402,false,0.22);
};
const senateSnow:Decorator=(m,light)=>{
  for(const s of signs){
    for(const t of signs)bulbsAroundAt(s*2.507,-1.6+t*2.507,4.332,.792,32,candle,.163,light);
    for(let i=0;i<=24;i++)light([s*5.431,1.337-i*.042,3.578+i*.146],blue,.172);
  }
  bulbsAroundAt(0,-1.6,5.351,1.839,92,white,.157,light);
  fir(m,light,-2.745,3.645,2.8653,true,0.973);
  snowfall(light,25,24,994);
};
const railStars:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<4;j++){
      const x=1.364+j*1.682;
      swag(m,light,[s*x,1.499,4.571],[s*(x+1.682),1.499,4.571],.256,candle,.15);
    }
    for(let k=0;k<=54;k++)light(shedRib(s*8.508,k*Math.PI/54),blue,.211);
  }
  for(let k=0;k<42;k++){
    const a=tau*k/42;
    light([.64*Math.cos(a),2.682+.64*Math.sin(a),4.316],white,.146);
  }
  fir(m,light,-2.205,5.31,2.9077,false,0.22);
};
const porticoLights:Decorator=(m,light)=>{
  for(const s of signs){
    for(let k=-30;k<=30;k++)light([k*.149,3.592,s*3.102],k%5?candle:ruby,.159);
    for(let j=0;j<5;j++){
      const x=(j-2.5)*1.644;
      swag(m,light,[x,3.279,s*2.744],[x+1.644,3.279,s*2.744],.343,white,.134);
    }
  }
  fir(m,light,-2.835,4.635,2.2113,false,0.22);
};
const chapelStars:Decorator=(m,light)=>{
  for(let j=-6;j<=6;j++){
    const x=.821*j;
    for(let k=0;k<17;k++)light([x,.532+k*.211,-1.448],k%4?candle:white,.128);
    if(j%2===0)star(m,[x,4.783,-1.723],.148,0,light);
  }
  fir(m,light,-2.231,5.426,2.4299,false,0.22);
};
const palacePalms:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<7;j++){
      const x=(j-3.5)*.736;
      swag(m,light,[x,3.011,-.236+s*2.159],[x+.736,3.011,-.236+s*2.159],.177,candle,.109);
    }
    for(const t of signs)for(let i=0;i<=42;i++){
      const a=tau*i/9;
      light([t*(4.452-.186*i/42)+.115*Math.cos(a),.28+i*.05,s*3.219+.115*Math.sin(a)],i%4?white:ruby,.117);
    }
  }
};
const capeFestival:Decorator=(m,light)=>{
  for(let j=-3;j<=3;j++){
    const a=capeHouse(j,-1),b=capeHouse(j,1);
    const y=Math.min(a.base+a.h,b.base+b.h);
    swag(m,light,[a.x,y,-1.976],[b.x,y,1.976],.389,[ruby,candle,blue][(j+3)%3],.204);
    for(const p of [a,b]){
      for(let i=-6;i<=6;i++)light([p.x+.144*i,p.base+p.h+.11,p.z*.546],white,.131);
    }
  }
};
const clockSnow:Decorator=(m,light)=>{
  for(let j=0;j<36;j++){
    const a=tau*j/36,u=.516*Math.cos(a),v=3.138+.516*Math.sin(a);
    light([u,v,3.007],candle,.123);
    for(const s of signs)light([s*.813,v,2.112+u],white,.124);
  }
  for(const s of signs)for(let i=0;i<=44;i++)light([s*2.081,1.946,-3.373+i*.127],white,.137);
  fir(m,light,1.332,2.613,1.8118,true,0.22);
  snowfall(light,14,13,641);
};
const jejuEaves:Decorator=(m,light)=>{
  for(const [w,y,z] of [[5.898,2.26,-2.021],[5.202,2.6,6.314]]){
    for(let j=-28;j<=28;j++)light([j*w/56,y+.077+.185*(j/28)**6,z],j%7?candle:ruby,.153);
  }
  for(const s of signs)swag(m,light,[s*1.167,2.531,5.794],[s*2.331,2.531,5.794],.221,white,.147);
  fir(m,light,-2.115,-1.002,1.9013,false,0.22);
};
const pineGardenLights:Decorator=(m,light)=>{
  for(const [x,z,h] of pineTrunks){
    for(let j=0;j<=31;j++){
      const a=j*tau/8,v=j/42;
      light([x-Math.sign(x)*.341*v+.142*Math.cos(a),.252+(h-.21)*v,z+.142*Math.sin(a)],j%4?candle:white,.137);
    }
  }
  for(let j=0;j<9;j++){
    const x=(j-4.5)*.862;
    swag(m,light,[x,2.331,.703],[x+.862,2.331,.703],.174,candle,.106);
  }
};

const albertChimes:Decorator=(m,light)=>{
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    light([.817*Math.cos(a),6.877+.817*Math.sin(a),3.327],candle,.146);
  }
  for(const s of signs){
    for(let j=0;j<3;j++){
      const x=1.162+j*1.416;
      swag(m,light,[s*x,1.529,2.814],[s*(x+1.416),1.529,2.814],.286,white,.134);
    }
    for(let j=0;j<34;j++)light([1.133*s,2.137+j*.161,3.231],j%4?candle:ruby,.158);
  }
  fir(m,light,-4.365,3.51,3.2122,false,0.22);
};
const bookRings:Decorator=(m,light)=>{
  for(const [i,[,top,w,d]] of libraryFloors.entries()){
    const y=top+.068;
    for(const s of signs){
      for(let j=-25;j<=25;j++)light([j*w/50,y,-.418+s*(d*.5+.136)],i===1?blue:candle,.152);
      for(let j=-15;j<=15;j++)light([s*(w*.5+.136),y,-.418+j*d/30],i===1?white:candle,.147);
    }
  }
  bulbsAroundAt(-.463,-.413,6.24,1.69,73,white,.155,light);
  fir(m,light,-2.79,3.42,2.4124,false,0.22);
};
const georgeSnow:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<3;j++){
      const x=1.398+1.136*j;
      swag(m,light,[s*x,3.072,-2.489],[s*(x+1.136),3.072,-2.489],.237,candle,.143);
    }
    for(const t of signs)for(let j=0;j<43;j++)light([s*3.284+t*1.548,.322,-.131+.152*j],j%4?white:blue,.135);
  }
  fir(m,light,-3.69,-1.035,3.1993,true,0.22);
  snowfall(light,24,23,1132);
};
const minsterStars:Decorator=(m,light)=>{
  for(const s of signs){
    for(const t of signs){
      const x=s*1.927+t*.921;
      for(let j=0;j<31;j++)light([x,.494+j*.161,8.046],j%4?candle:white,.149);
      star(m,[x,6.293,7.927],.164,0,light);
    }
    for(let j=0;j<8;j++)light([s*2.486,3.122,1.698+j*.813],white,.213);
  }
  fir(m,light,-4.275,2.88,3.1661,true,0.22);
  snowfall(light,19,28,941);
};
// Keep winter lighting on the water, gardens and outer walks.
const pearlPools:Decorator=(_,light)=>{
  for(const s of signs)for(let j=0;j<=64;j++){
    const z=-1.891+j*.161;
    light([s*6.683,.372,z],j%4?blue:white,.211);
    light([s*7.891,.372,z],white,.163);
    light([s*5.411,.334,z],candle,.171);
  }
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    light([4.176*Math.cos(a),.341,3.147+4.176*Math.sin(a)],candle,.197);
  }
};
const marrakeshPool:Decorator=(_,light)=>{
  bulbsAroundAt(-1.604,4.019,.621,1.071,59,blue,.133,light);
  for(let i=0;i<7;i++)for(let j=-3;j<=3;j++)light([-4.853+1.393*i+j*.107,.529,5.673],candle,.129);
  for(const s of signs)for(let j=-20;j<=20;j++)light([s*5.09,.306,.197+j*.199],j%4?candle:white,.119);
};
const valleyWalk:Decorator=(_,light)=>{
  for(const r of [5.846,6.036])bulbsAroundAt(0,0,.327,r,164,r>6?candle:white,.127,light);
  for(let j=0;j<16;j++){
    const [x,,z]=flagPoint(j*tau/16,1);
    for(let k=0;k<6;k++)light([x,.324+k*.148,z],candle,.124);
  }
};
const andesLights:Decorator=(m,light)=>{
  for(const s of signs){
    for(let j=0;j<3;j++){
      const z=.361+j*1.926;
      swag(m,light,[6.629*s,1.294,z],[6.629*s,1.294,z+1.926],.412,white,.187);
    }
    bulbsAroundAt(1.373+s*2.871,-2.511,5.743,.731,37,candle,.151,light);
  }
  fir(m,light,-3.563,2.147,3.0609,false,0.22);
};
const harborPrism:Decorator=(_,light)=>{
  for(const s of signs)for(const t of signs){
    for(let j=0;j<=32;j++){
      const [x,y,z]=aquariumEdge(s,t,j/32);
      light([x+.058*s,y+.065,z+.058*t],j%6?white:blue,.151);
    }
    for(let j=0;j<27;j++)light([2.717*s,.61,t*(.122+j*.287)],j%4?blue:candle,.155);
  }
};
const diamondNight:Decorator=(_,light)=>{
  for(const z of [-10.301,-6.753,-3.139])for(let i=-68;i<=68;i++){
    const [x,y]=parkRoof(i/68,z);
    light([x,y+.159,z+.059],i%5?white:ruby,.206);
  }
  for(const s of signs)for(let j=-40;j<=40;j++)light([s*9.828,4.719,j*.244],j%6?candle:blue,.184);
};
const theatreHalo:Decorator=(m,light)=>{
  for(let j=0;j<180;j++){
    const [x,y,z]=theatreRim(tau*j/180,1.019);
    light([x,y-.224,z],j%4?candle:blue,.149);
    if(j%6===0)for(let k=0;k<7;k++)light([x*.959,y-.422-.19*k,z*.959],white,.108);
  }
  fir(m,light,-3.961,4.827,2.2048,false,0.22);
};
const castleWalk:Decorator=(m,light)=>{
  for(let j=1;j<12;j++){
    const at=(i:number):V=>[2.146*Math.sin(tau*(i-.5)/12),2.758+.139*Math.sin(2*j),2.146*Math.cos(tau*(i-.5)/12)];
    swag(m,light,at(j),at(j+1),.289,candle,.106);
  }
  for(const s of signs)star(m,[s*.788,3.487,2.444],.149,0,light);
};
type Display={decorate:Decorator;secondary?:Display;finish?:DistrictFinish;range:number;frosted?:boolean};
// A lit karavaki beside the eastern lookout. Keep decorations off the ruins.
const atticBoat:Decorator=(m,light)=>{
  fir(m,light,-2.43,0.72,0.7371,false,0.203);
  const hull=(v:number):V[]=>Array.from({length:17},(_,i)=>{
    const t=(i-8)/8;
    return [-.79+t*1.28,.59+.374*t**4,4.96+v*.324*(1-t*t)];
  });
  m.surface([hull(-1),hull(0).map(([x,y,z]):V=>[x,y-.35,z]),hull(1)],0x88442c);
  for(const s of signs){
    trace(m,hull(s),.033,ivory,10,false);
    for(const p of hull(s))light(p,candle,.118);
    const a:V=[-.79,2.081,4.96],b:V=[-.79+s*1.27,.96,4.96];
    swag(m,light,a,b,.093,s>0?white:blue,.113);
    for(let i=1;i<9;i++){
      const t=i*.1;
      light([-.79+t*s,.666,4.96],white,.095);
    }
  }
  m.beam([-.79,.25,4.96],[-.79,2.23,4.96],.032,brass);
  star(m,[-.79,2.245,4.96],.159,-.26,light);
  for(let j=0;j<7;j++)light([-1.78+j*.34,.303,4.915],blue,.157);
};

const mirroredWinter:Decorator=(m,light)=>{
  fir(m,light,-1.575,3.465,3.262,false,0.193);
  for(const s of signs){
    for(let j=0;j<8;j++){
      const z=4+j*.963;
      for(let k=0;k<16;k++){
        const t=k/15;
        light([s*.94,.323,z+t*.94],k%5?blue:white,.122);
      }
      if(j%2===0){
        m.beam([s*1.39,.2,z],[s*1.39,.793,z],.015,brass);
        star(m,[s*1.39,.797,z],.121,.33*s,light);
      }
    }
    for(let k=0;k<2;k++){
      const d=k?1:-1;
      for(let i=1;i<towerProfile.length;i++){
        const [y,r]=towerProfile[i-1],[h,b]=towerProfile[i];
        for(let j=0;j<8;j++){
          const t=j/8,w=r+(b-r)*t+.079;
          if(i!==8)light([s*w,y+t*(h-y),d*w],i>8?white:candle,.18);
        }
      }
    }
    for(let i=-8;i<=8;i++)light([i*.141,9.48,s*1.138],blue,.236);
  }
  for(const z of [-.71,.71])star(m,[0,10.63,z],.441,0,light);
};

// Réveillon. Magnolia wreaths, crimson bows and candles along the iron balconies.
const reveillon:Decorator=(m,light)=>{
  fir(m,light,0.839,2.491,1.4234,false,0.21);
  for(const s of signs){
    const x=s*3.58;
    for(let i=0;i<4;i++){
      const u=x-1.8+i*.9;
      swag(m,light,[u,1.17,2.204],[u+.9,1.17,2.204],.188,candle,.108);
      star(m,[u+.45,1.843,2.22],.094,0,light);
    }
    const ring:V[]=[];
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      const p:V=[s*1.039+.221*Math.cos(a),1.962+.221*Math.sin(a),2.103];
      ring.push(p);
      if(i%2===0)light(p,i%4?candle:ruby,.082);
    }
    trace(m,ring,.046,0x1f4c36);
    for(const v of signs)m.beam([s*1.039,1.762,2.13],[s*1.039+.106*v,1.609,2.158],.037,0xa12f22,17);
    for(let j=0;j<11;j++)light([s*(.65+j*.414),.572,3.409],candle,.129);
    for(let j=0;j<17;j++){
      const t=j/17;
      light([s*(1-t)*.517,3.805+1.531*t,2.136-t*.39],white,.083);
    }
  }
  star(m,[0,2.261,1.978],.201,0,light);
};

const victoriaMarket:Decorator=(m,light)=>{
  fir(m,light,1.15,3.827,1.5775,true,0.241);
  for(const x of [-4.72,-3.31,6.67,8.08,9.49]){
    m.box(x,.235,2.398,1.229,.761,.867,0x7c4433,3);
    m.box(x,.558,2.856,.911,.369,.055,0xffab4c,1);
    m.box(x,.493,2.913,1.062,.062,.269,wood);
    for(const s of signs){
      m.surface([[-.537,.537].map((v):V=>[x,1.318,2.41+v]),[-.537,.537].map((v):V=>[x+.718*s,.977,2.41+v])],0xe7edf1,5,false);
      swag(m,light,[x,1.299,2.971],[x+.698*s,.991,2.971],.043,candle,.079);
    }
    star(m,[x,1.099,2.953],.09,0,light);
  }
  for(let j=0;j<5;j++)swag(m,light,[-1.74+.696*j,2.748,2.622],[-1.044+.696*j,2.748,2.622],.163,candle,.119);
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    light([.409*Math.sin(a),4.028+.409*Math.cos(a),2.079],i%4?white:candle,.076);
  }
  snowfall(light,19,21,568);
};

// Turn the four crown fins into sails. Small lights pick out the ridge
// of each louvre, fading to sea blue on the way down to the podium.
const harbourBells:Decorator=(m,light)=>{
  m.box(-5.889,-.23,-4.372,1.742,.471,1.761,0x7d8186,8);
  fir(m,light,7.16,-5.49,8.2076,false);
  for(let i=0;i<160;i++){
    const a=tau*i/160;
    light(harbourFin(a,1),i%4?white:candle,.354);
    if(i%5===0)for(let j=0;j<9;j++)light(harbourFin(a,j/9),j<4?blue:white,.153);
  }
  for(const t of [.24,.49,.73]){
    const y=1.6+36.68*t;
    for(let j=0;j<80;j++){
      const a=tau*j/80,r=(4.06-.48*t-.82*t**5)*(1-.046*Math.cos(4*a))+.146;
      light([r*Math.cos(a),y,r*.85*Math.sin(a)],j%10===0?white:candle,.154);
    }
  }
  // Sweeping ferry wakes on the blue glass. Follow the tower's taper, so
  // both accents remain legible from across the water as the camera orbits.
  for(const s of signs){
    m.surface(Array.from({length:193},(_,i):V[]=>{
      const t=i/192*.904+.041,a=t*tau*2.16+(s<0?Math.PI:0);
      const r=(4.06-.48*t-.82*t**5)*(1-.046*Math.cos(4*a))+.119;
      return signs.map(k=>[r*Math.cos(a),1.6+36.68*t+k*.161,r*.85*Math.sin(a)]);
    }),s>0?0xffbe62:0x85cce9,29,false);
  }
  // One hanging bell and bow beneath each of the four high points.
  for(let j=0;j<4;j++){
    const a=(j+.5)*tau/4,[x,y,z]=harbourFin(a,1);
    const u=x*1.43,v=z*1.43;
    m.beam([x,y,z],[u,y-.37,v],.04,brass);
    m.lathe(u,v,[[y-1.38,.354],[y-1.29,.371],[y-1.09,.261],[y-.767,.238],[y-.649,.097],[y-.55,0]],brass,20,16);
    m.orb(u,y-1.42,v,.105,.104,0xffc872,10);
    m.beam([u,y-.36,v],[u,y-.66,v],.061,0xab362a,17);
    light([u,y-1.39,v],candle,.491);
    star(m,[u,y-.48,v],.407,1.82,light);
  }
};

const jadePine:Decorator=(m,light)=>{
  m.box(6.735,-.277,5.703,1.456,.516,1.44,0x747c73,8);
  fir(m,light,7.12,7.08,8.7638,false);
  // Zig-zag garlands under each tier with separate amber corner ornaments.
  for(let tier=0;tier<8;tier++){
    const y=14.82+tier*3.6;
    for(let j=0;j<4;j++){
      const a=tau*j/4;
      const at=(u:number,h:number):V=>[3.005*Math.sin(a)+u*Math.cos(a),y+h,3.005*Math.cos(a)-u*Math.sin(a)];
      const ribbon=(t:number,s:number):V[]=>signs.map(k=>at(s*t*2.328,-.095-.82*Math.sin(Math.PI*t)+k*.089));
      for(const s of signs){
        m.surface(Array.from({length:14},(_,i)=>ribbon(i/13,s)),tier%2?0xffc574:0xbf3328,29,false);
        swag(m,light,at(0,-.096),at(s*2.29,-.078),.786,tier%2?white:candle,.157);
        light(at(2.385*s,.115),tier%2?ruby:candle,.427);
      }
    }
  }
  for(let j=0;j<80;j++){
    const a=tau*j/80;
    light([1.475*Math.cos(a),43.79,1.475*Math.sin(a)],white,.154);
  }
  star(m,[0,50.81,0],1.143,.72,light);
};

const plumSpire:Decorator=(m,light)=>{
  fir(m,light,-7.915,1.66,11.2629,true,0.22);
  // Carry the petal rhythm down the stepped glazing, one group of
  // louvers per ten floors. Each arc follows the dominant shell at its height.
  for(const [x,z,r,h,levels] of [[0,0,5.34,31,5],[.4,-.5,4.45,36.4,1]] as const){
    for(let n=0;n<levels;n++){
      const y=levels===1?34:5.01+n*5.64;
      m.surface(Array.from({length:97},(_,j):V[]=>{
        const a=j*tau/96, v=y+.73*Math.cos(5*a);
        const d=r*(1-v/h*.14)*(1+.16*Math.sin(3*a))+.141;
        return signs.map(s=>[x+d*Math.cos(a),v+s*.123,z+d*Math.sin(a)]);
      }),n%2?0xffb784:0xe58375,29,false);
    }
  }
  // Five petals open above the rooftop, with the aerial as the flower stem.
  for(const y of [39.74,42.02]){
    const r=y>41?1.04:1.46;
    for(let j=0;j<5;j++){
      const petals:V[]=[];
      for(let i=0;i<=16;i++){
        const t=tau*i/16,a=tau*j/5+.4*Math.sin(t),d=r*(.22+.41*(1-Math.cos(t)));
        const p:V=[-1.36+d*Math.cos(a),y+.435*Math.sin(t*.5),-1.76+d*Math.sin(a)];
        petals.push(p);light(p,i%4?0xff9981:white,.361);
      }
      trace(m,petals,.029,0xcb6547,17,false);
    }
  }
  for(let j=0;j<9;j++){
    const x=-3.004+j*.398;
    for(let k=0;k<31;k++)light([x,31.06+(7.99-.156*j)*k/30,-4.102],j%2?white:candle,.152);
  }
  for(let i=0;i<6;i++){
    const end=(k:number):V=>[8.13*Math.cos(-2.267+.412*k),.949,8.13*Math.sin(-2.267+.412*k)];
    swag(m,light,end(i),end(i+1),.36,candle,.146);
  }
  star(m,[-1.36,45.29,-1.76],.648,2.54,light);
  snowfall(light,29,29,370);
};

const changanSnow:Decorator=(m,light)=>{
  fir(m,light,3.763,-1.69,2.4935,true,0.22);
  // Trace the upturned eaves. Leave the four open passageways clear.
  for(let j=0;j<4;j++){
    const a=tau*j/4;
    for(const [r,y,h] of [[3.23,3.4,.83],[2.825,4.79,.83],[2.345,5.21,1.67]]){
      for(let i=0;i<=32;i++){
        const t=i/16-1,d=r+.071;
        light([d*Math.sin(a)+t*r*Math.cos(a),y+h*(.077+.211*t**6),d*Math.cos(a)-t*r*Math.sin(a)],i%4?candle:white,.094);
      }
    }
    for(const s of signs){
      const p=(t:number):V=>[3.141*Math.sin(a)+s*t*Math.cos(a),2.56,3.141*Math.cos(a)-s*t*Math.sin(a)];
      swag(m,light,p(.095),p(2.974),.245,ruby,.105);
    }
    const x=3.32*Math.sin(a),z=3.32*Math.cos(a);
    m.beam([x,.23,z],[x,.873,z],.021,wood);
    star(m,[x,.891,z],.172,a,light);
  }
  snowfall(light,23,23,493);
};

import {festivalDisplays} from './festival-paths';
const displays:Partial<Record<string,Display>>={
  ...festivalDisplays({fir,swag,star,snowfall,frost}),
  'hk-hong-kong':{decorate:harbourBells,range:3.21},
  'tw-taipei':{decorate:jadePine,range:3.45},
  'cn-nanjing':{decorate:plumSpire,range:3.21,finish:frost,frosted:true},
  'cn-xian':{decorate:changanSnow,range:1.19,finish:frost,frosted:true},
  'gr-athens':{decorate:atticBoat,range:1.11},
  'jp-nagoya':{decorate:mirroredWinter,range:1.66},
  'us-new-orleans':{decorate:reveillon,range:1.12},
  'gb-leeds':{decorate:victoriaMarket,range:1.2,finish:frost,frosted:true},
  'gb-manchester':{decorate:albertChimes,range:1.66},
  'gb-birmingham':{decorate:bookRings,range:1.34},
  'gb-glasgow':{decorate:georgeSnow,range:1.73,finish:frost,frosted:true},
  'gb-york':{decorate:minsterStars,range:1.86,finish:frost,frosted:true},
  'ae-abu-dhabi':{decorate:pearlPools,range:2.14},
  'ma-marrakesh':{decorate:marrakeshPool,range:1.53},
  'np-kathmandu':{decorate:valleyWalk,range:1.33},
  'co-bogota':{decorate:andesLights,range:1.57},
  'us-baltimore':{decorate:harborPrism,range:1.47},
  'us-houston':{decorate:diamondNight,range:2.24},
  'ng-lagos':{decorate:theatreHalo,range:1.45},
  'gb-cardiff':{decorate:castleWalk,range:0.92},
  'cn-changchun':{decorate:springIce,range:2.87,finish:frost,frosted:true},
  'cn-wenzhou':{decorate:ouBeacon,range:3.64},
  'gb-belfast':{decorate:linenGreen,range:1.58},
  'fi-helsinki':{decorate:senateSnow,range:1.62,finish:frost,frosted:true},
  'gb-bristol':{decorate:railStars,range:1.77},
  'gb-liverpool':{decorate:porticoLights,range:1.55},
  'gb-cambridge':{decorate:chapelStars,range:1.31},
  'us-honolulu':{decorate:palacePalms,range:1.28},
  'za-cape-town':{decorate:capeFestival,range:1.58},
  'jp-sapporo':{decorate:clockSnow,range:1.03,finish:frost,frosted:true},
  'kr-jeju':{decorate:jejuEaves,range:1.34},
  'tw-hualien':{decorate:pineGardenLights,range:1.19},
  'us-st-louis':{decorate:riverArch,range:2.4},
  'us-denver':{decorate:coloradoGold,range:1.53,finish:frost,frosted:true},
  'cl-santiago':{decorate:monedaCourt,range:1.51},
  'it-naples':{decorate:naplesGarlands,range:1.82},
  'ch-zurich':{decorate:limmatTowers,range:1.28,finish:frost,frosted:true},
  'gb-oxford':{decorate:readingRoom,range:1.01},
  'gb-bath':{decorate:crescentGlitter,range:1.68},
  'is-reykjavik':{decorate:northernChimes,range:1.44,finish:frost,frosted:true},
  'jp-naha':{decorate:vermilionCourt,range:1.43},
  'jp-hiroshima':{decorate:moatEaves,range:0.98},
  'cn-yueyang':{decorate:dongtingGold,range:1.21},
  'fr-nice':{decorate:rivieraLights,range:1.52},
  'us-philadelphia':{decorate:pennChimes,range:1.89,finish:frost,frosted:true},
  'de-hamburg':{decorate:elbWaves,range:1.53,finish:frost,frosted:true},
  'ie-dublin':{decorate:templeGarlands,range:1.35},
  'be-brussels':{decorate:gildedSquare,range:1.78},
  'pl-krakow':{decorate:clothMarket,range:1.53,finish:frost,frosted:true},
  'pt-lisbon':{decorate:tagusArcades,range:1.88},
  'no-oslo':{decorate:fjordIce,range:1.69,finish:frost,frosted:true},
  'nz-wellington':{decorate:hiveRings,range:1.26},
  'th-chiang-mai':{decorate:lannaLanterns,range:1.41},
  'cn-lijiang':{decorate:muLanterns,range:1.58},
  'tw-tainan':{decorate:fortLights,range:1.36},
  'kh-phnom-penh':{decorate:marketSun,range:1.41},
  'ru-moscow':{decorate:bolshoiLights,range:1.29,finish:frost,frosted:true},
  'ru-saint-petersburg':{decorate:cupolaLights,range:1.19,finish:frost,frosted:true},
  'tr-istanbul':{decorate:bosphorusLights,range:1.44},
  'id-jakarta':{decorate:monasLights,range:1.87},
  'in-mumbai':{decorate:gatewayLights,range:1.06},
  'in-new-delhi':{decorate:gardenLights,range:1.49},
  'ph-manila':{decorate:manilaLights,range:1.31},
  'vn-ho-chi-minh-city':{decorate:lotusLights,range:2.79},
  'br-sao-paulo':{decorate:paulistaLights,range:1.21},
  'ar-buenos-aires':{decorate:rosadaLights,range:1.36},
  'br-rio-de-janeiro':{decorate:lapaLights,range:1.73},
  'au-melbourne':{decorate:flindersLights,range:1.62},
  'at-vienna':{decorate:viennaMarket,range:1.33,finish:frost,frosted:true},
  'cz-prague':{decorate:pragueChimes,range:1.39},
  'hu-budapest':{decorate:danubeLights,range:1.83},
  'de-munich':{decorate:glockenspiel,range:1.23,finish:frost,frosted:true},
  'dk-copenhagen':{decorate:colouredQuay,range:1.14},
  'se-stockholm':{decorate:nordicCrown,range:1.32},
  'gb-edinburgh':{decorate:princesLights,range:.88,secondary:{decorate:castleYule,range:1.3}},
  'it-milan':{decorate:marbleStars,range:1.32},
  'ca-montreal':{decorate:basilicaSnow,range:1.15,finish:frost,frosted:true},
  'ca-vancouver':{decorate:fiveSails,range:1.35},
  'jp-osaka':{decorate:skyGarden,range:1.89},
  'jp-kyoto':{decorate:goldenEaves,range:0.72},
  'vn-hanoi':{decorate:theatreLights,range:1.02},
  'it-florence':{decorate:tuscanStars,range:1.64},
  'es-seville':{decorate:timberWaves,range:1.19},
  'mx-mexico-city':{decorate:artPalaceLights,range:1.28},
  'es-madrid':{decorate:royalCourtyard,range:1.39},
  'cu-havana':{decorate:caribbeanLights,range:1.63},
  'au-sydney':{decorate:harbourSails,range:1.51},
  'th-bangkok':{decorate:porcelainFestival,range:1.3},
  'it-rome':{decorate:arenaFestival,range:1.5},
  'it-venice':{decorate:lagoonFestival,range:1.53},
  'es-barcelona':{decorate:gaudiFestival,range:1.65},
  'nl-amsterdam':{decorate:museumFestival,range:1.16},
  'us-boston':{decorate:marketFestival,range:1.11},
  'my-kuala-lumpur':{decorate:twinFestival,range:4},
  'us-seattle':{decorate:saucerFestival,range:1.63},
  'us-san-francisco':{decorate:bayFestival,range:2.91},
  'us-los-angeles':{decorate:angelsFestival,range:2.95},
  'de-berlin':{decorate:berlinFestival,range:3.22},
  'kr-seoul':{decorate:mountainFestival,range:2.18},
  'kr-busan':{decorate:harbourFestival,range:1.28},
  'fr-paris':{decorate:parisLights,range:2.5},
  'sg-singapore':{decorate:marinaLights,range:3.5},
  'ae-dubai':{decorate:dubaiLights,range:5},
  'ca-toronto':{decorate:lakeCrown,range:3.9},
  'us-chicago':{decorate:chicagoLights,range:3.6},
  'us-new-york':{decorate:manhattan,range:3},
  'jp-tokyo':{decorate:shiba,range:2.6},
  'gb-london':{decorate:westminsterLights,range:1},
  'cn-guangzhou':{decorate:pearlSpiral,range:4.1},
  'cn-shenzhen':{decorate:futian,range:4.1},
  'cn-harbin':{decorate:cathedral,finish:frost,range:1,frosted:true},
  'cn-tianjin':{decorate:wheel,range:1.6},
  'cn-qingdao':{decorate:market,range:1},
  'cn-shanghai':{decorate:riverLights,range:7},
  'cn-hangzhou':{decorate:lakeLanterns,range:13},
  'cn-beijing':{decorate:palaceWinter,finish:palaceSnow,range:3.4,frosted:true},
  'cn-chongqing':{decorate:hillside,range:5.6},
  'cn-chengdu':{decorate:towerLights,range:2.6},
};

// Keep each local celebration, including its own snow and landmarks. The
// fir is baked into the same mesh and point cloud as the existing lights.
for(const [id,[x,base,z,height]] of Object.entries(winterPlots)){
  const display=displays[id]!;
  const original=display.decorate;
  display.decorate=(m,light)=>{
    original(m,light);
    let points=0;
    m.measureFir(x,z,base,height,()=>{
      cityFir(m,(...args)=>{points++;light(...args)},id,x,z,height,base);
    },()=>points);
  };
}
const themedIds=new Set(Object.keys(displays));
export function hasThemedDisplay(id:string){return themedIds.has(id);}

// For hand-built scenes with no explicit attachment points, find horizontal
// courses on the indexed model. Skip diagonals, vertical seams and tiny trim.
function ledges(m:DistrictModel){
  const {xyz,ids}=m,edges:[V,V][]=[];
  const occupied=new Set<string>();
  for(let i=0;i<ids.length&&edges.length<96;i+=3){
    for(let j=0;j<3;j++){
      const a=3*ids[i+j],b=3*ids[i+(j+1)%3],y=xyz[a+1];
      if(y<.35||Math.abs(y-xyz[b+1])>.04)continue;
      const dx=xyz[b]-xyz[a],dz=xyz[b+2]-xyz[a+2],len=Math.hypot(dx,dz);
      if(len<.54||len>24)continue;
      const c=3*ids[i+(j+2)%3];
      if(Math.abs(y-xyz[c+1])<.04)continue;
      const key=[xyz[a]+xyz[b],y*2,xyz[a+2]+xyz[b+2]].map(Math.round).join(',');
      if(occupied.has(key))continue;
      occupied.add(key);
      edges.push([[xyz[a],y+.04,xyz[a+2]],[xyz[b],y+.04,xyz[b+2]]]);
    }
  }
  return edges;
}

function streetLights(index:number,range:number):Decorator {
  const accent=[ruby,blue,0x32da97,0xff8362][index%4];
  return (m,light)=>{
    const edges=m.garlands.length?m.garlands:ledges(m);
    const count=Math.min(42,edges.length);
    for(let i=0;i<count;i++){
      const [a,b]=edges[Math.floor(i*edges.length/count)];
      const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
      const n=Math.min(30,Math.max(8,Math.ceil(length/(.17*Math.sqrt(range)))));
      const sag=Math.min(.18*range,length*.095);
      const size=Math.min(.63,.135*range);
      for(let j=0;j<=n;j++){
        const t=j/n,h=a[1]-sag*4*t*(1-t),x=a[0]+dx*t,z=a[2]+dz*t;
        light([x,h,z],j%3===0?accent:j%2?white:candle,size);
        if(j%5===2)light([x,h-sag*.86,z],white,size*.78);
      }
      if(i<5 && m.xyz.length/3<65480){
        const r=Math.min(length*.125,.21*range);
        star(m,[(a[0]+b[0])/2,a[1]+r,(a[2]+b[2])/2],r,Math.atan2(-dz,dx),light);
      }
    }
  };
}

for(const [id,scene] of Object.entries(districts)){
  if(!scene||displays[id])continue;
  const range=Math.max(1,Math.hypot(...scene.opening[1])/26);
  displays[id]={range,decorate:streetLights(scene.code,range)};
}

export type ChristmasSeason = 'christmas' | 'classic' | null;

export function hasChristmasDisplay(id: string | undefined | null): boolean {
  return !!id && Boolean(displays[id]);
}

export function christmasDisplay(id:string,now:number,season:string|null){
  return christmasEnabled(now,season)?displays[id]:undefined;
}

export function visitDisplay(id:string){
  const season=typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('season');
  return christmasDisplay(id,Date.now(),season);
}

export function resolveDisplay(id:string,season?:ChristmasSeason){
  return season===undefined ? visitDisplay(id) : christmasDisplay(id,Date.now(),season);
}

// Lights and snow share one depth-tested point batch. Negative sizes mark
// snowflakes. The scene clock also respects the game's reduced-motion setting.
export function holidayLights(m:DistrictModel,u:Light,{decorate,range}:Display) {
  const positions:number[]=[],sparkles:number[]=[];
  const tint=new THREE.Color();
  decorate(m,(p,color,size,rotating)=>{
    positions.push(...p);
    tint.setHex(color);
    // A negative red component marks lights attached to the wheel.
    sparkles.push(rotating?-tint.r:tint.r,tint.g,tint.b,size);
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('sparkle',new THREE.Float32BufferAttribute(sparkles,4));
  const material=new THREE.ShaderMaterial({
    uniforms:{lightRange:{value:range},snowTop:{value:decorate===palaceWinter?40:15},uTime:u.uTime,uNight:u.uNight,uDusk:u.uDusk},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime,uNight,uDusk,lightRange,snowTop;
      attribute vec4 sparkle;
      varying vec4 shine;
      void main(){
        vec3 p=position;
        float phase=dot(position,vec3(12.37,5.82,7.21));
        float fade=1.;
        if(sparkle.r<0.){
          float a=uTime*.037;
          vec2 hub=vec2(0.,7.91);
          p.xy=hub+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-hub);
        }
        if(sparkle.a<0.){
          p.y=mod(p.y-uTime*(.54+.25*sin(phase))*snowTop/15.,snowTop);
          p.x+=.46*sin(phase+uTime*.87)+.13*p.y;
          p.z+=.27*cos(phase+uTime*.64);
          fade=smoothstep(.22,1.,p.y)*(1.-smoothstep(snowTop*.8,snowTop,p.y));
        }
        vec4 mv=viewMatrix*modelMatrix*vec4(p,1.);
        float d=max(.1,-mv.z);
        float strength=.84+.16*sin(uTime*1.86+phase);
        if(sparkle.a<0.)strength*=.86*smoothstep(1.,6.,d);
        else strength*=.57+1.09*max(uNight,uDusk);
        shine=vec4(abs(sparkle.rgb)*fade*strength*(1.-smoothstep(37.,92.,d/lightRange)),sign(sparkle.a));
        gl_PointSize=clamp(1590.*abs(sparkle.a)/d,1.3,96.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec4 shine;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float dd=dot(q,q);
        float power=shine.a<0.?exp(-dd*13.):.21*exp(-dd*17.)+1.76*exp(-dd*157.);
        gl_FragColor=vec4(shine.rgb,power);
      }`,
  });
  return {geometry,material};
}
