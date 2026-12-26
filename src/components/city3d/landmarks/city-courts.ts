import {DistrictModel,signs,tau,ivory,slate,wood,cinnabar,type V} from './district-kit';
import {brass,steel,stone,steps,trace} from './places';
import {bays,column,hip,medallion} from './civic-squares';
import {dome,paving,pediment} from './city-arches';
import {arch} from './harbour-lights';

const marble=0xf3ede0,copper=0x417c70,brick=0xa84a33,ink=0x233750,amber=0xffbd72,sand=0xd7b68c;

// Work in site coordinates (10 metres). Clipped corners leave a continuous
// glass ribbon around each floor, with a shared outline for light strings.
export function bevel(x:number,z:number,y:number,w:number,d:number,r:number):V[]{
  return [[x-w+r,y,z+d],[x+w-r,y,z+d],[x+w,y,z+d-r],[x+w,y,z-d+r],
    [x+w-r,y,z-d],[x-w+r,y,z-d],[x-w,y,z-d+r],[x-w,y,z+d-r]];
}
function curtain(m:DistrictModel,x:number,z:number,w:number,d:number,y:number,top:number,n:number,c:number){
  const r=Math.min(w,d)*.31;
  const rim=(h:number,q=0)=>bevel(x,z,h,w+q,d+q,r);
  const foot=rim(y),eave=rim(top);
  for(let j=0;j<8;j++){
    const next=(j+1)%8;
    m.curtainWall(foot[j],foot[next],eave[j],eave[next],j%2?2:8,n);
  }
  m.surface([eave,rim(top,-.093),eave.map(():V=>[x,top,z])],c);
  for(let j=0;j<=n;j++){
    const b=y+j*(top-y)/n;
    m.surface([rim(b,.024),rim(b+.054,.024),rim(b+.054)],j===n?brass:steel);
  }
  const a=rim(y),b=rim(top+.079);
  for(let j=0;j<8;j++){
    m.beam(a[j],b[j],.052,steel);
    if(j%2)continue;
    const line=(v:V[],t:number):V=>[v[j][0]*(1-t)+v[j+1][0]*t,v[j][1],v[j][2]*(1-t)+v[j+1][2]*t];
    for(let i=1;i<8;i++)m.beam(line(a,i/8),line(b,i/8),.021,ink);
  }
}
export function springFinance(m:DistrictModel){
  paving(m,19.73,14.68);
  curtain(m,0,0,3.431,1.176,.224,19.88,46,0x347d9e);
  curtain(m,0,0,3.123,1.108,19.87,21.74,4,0x355978);
  curtain(m,0,0,2.769,.814,21.74,22.56,2,0x8dcbea);
  for(const s of signs){
    for(const t of signs){
      for(const x of [2.327,2.578,2.822])m.box(x*s,.249,t*1.222,.094,21.216,.122,steel);
      m.box(s*2.578,.26,t*1.292,.038,21.076,.028,amber,17);
      m.box(0,19.783,t*1.212,4.714,.074,.094,amber,17);
    }
    // Secondary office wings fan out from the main lobby.
    for(let j=0;j<3;j++){
      const x=s*(3.14+j*1.974),z=3.936-j*.524;
      curtain(m,x,z,1.021,.879,.242,10.949-j*.294,25,0x597f99);
      m.box(x,10.974-j*.294,z,1.332,.24,.84,slate);
      m.box(x,.24,z+1.023,2.18,.89,.446,ink,3);
      m.box(x,1.132,z+1.12,2.21,.098,.617,brass);
    }
    for(let j=-4;j<5;j++){
      m.tree(s*8.415,.235,1.309*j,.513);
      m.lamp(s*7.891,.63,1.309*j,.069);
    }
    m.box(s*4.22,.223,-3.916,4.455,.047,1.868,0x287085,16);
    for(let j=-4;j<=4;j++)m.box(s*4.22+j*.476,.231,-2.861,.31,.378,.141,marble);
  }
  m.box(0,.231,1.772,3.618,1.43,1.373,ink,16);
  m.box(0,1.641,1.94,4.134,.126,1.984,steel);
  for(let j=-4;j<=4;j++)m.box(j*.424,.228,2.533,.081,1.47,.124,brass);
  steps(m,0,3.49,3.83,.352,5,.19);
}

export function ouTower(m:DistrictModel){
  paving(m,13.21,16.18);
  curtain(m,0,-2.012,3.526,4.704,.22,3.84,8,0x395b76);
  curtain(m,0,-3.913,2.953,2.014,3.847,4.81,2,0x46677f);
  for(const [a,b,r,n] of [[3.84,19.32,2.207,36],[19.32,25.627,2.03,15],[25.627,29.626,1.762,9]]){
    curtain(m,0,0,r,r*.934,a,b,n,0x315677);
    for(const s of signs){
      m.box(s*r,a,0,.147,b-a,1.449,steel);
      m.box(s*(r+.08),a,0,.037,b-a,.649,ink,16);
      m.box(0,a,s*r*.934,.88,b-a,.161,steel);
      for(const t of signs)m.box(s*(r*.67),a,t*(r*.934+.073),.065,b-a,.082,0xc8ecff,17);
    }
  }
  // The stepped crown surrounds a recessed central lantern.
  m.lathe(0,0,[[29.58,1.63],[30.44,1.42],[31.119,.765],[31.123,0]],0x7dbddd,16,12);
  for(let j=0;j<8;j++){
    const a=tau*(j+.5)/8;
    const p=(r:number,h:number):V=>[r*Math.sin(a),h,r*Math.cos(a)];
    m.beam(p(1.782,29.41),p(.859,31.68),.131,steel,0,.081);
    m.beam(p(.859,31.68),p(.358,32.08),.062,brass);
  }
  m.lathe(0,0,[[30.886,.421],[31.343,.298],[31.75,.159],[33.303,.035]],amber,17);
  for(const s of signs){
    for(let j=-5;j<=5;j++)m.box(3.579*s,.251,-2.01+j*.756,.198,3.62,.136,stone);
    for(let j=0;j<4;j++)m.tree(4.767*s,.236,2.41-j*2.52,.8);
    m.box(3.571*s,.22,4.827,2.31,.158,2.49,0x32674c);
  }
  m.box(0,.233,3.226,4.631,1.183,1.347,ink,3);
  m.box(0,1.402,3.606,5.037,.149,2.257,brass);
  steps(m,0,5.173,4.45,.458,7,.197);
}

// The two civic buildings have different plans but share the ring of
// freestanding columns below each copper cupola.
function lanternDrum(m:DistrictModel,x:number,z:number,y:number,r:number,h:number,n:number){
  m.lathe(x,z,[[y,r],[y+.096,r],[y+.11,r*.809],[y+h-.088,r*.809],[y+h-.071,r],[y+h,r]],marble,5,32);
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=a+tau*.5/n;
    column(m,x+r*.889*Math.cos(a),z+r*.889*Math.sin(a),y+.093,h-.153,r*.039,ivory);
    m.box(x+r*.801*Math.cos(b),y+.196,z+r*.801*Math.sin(b),r*.127,h-.371,r*.127,ink,3);
  }
  dome(m,x,z,y+h,r*.953,r*.865,copper,n);
}
export function linenDome(m:DistrictModel){
  paving(m,15.672,14.53);
  // Enclose the inner courtyard on four sides, leaving the centre open.
  for(const s of signs){
    m.box(0,.223,2.548*s,11.71,2.629,1.986,marble,5);
    m.box(4.862*s,.223,0,1.941,2.628,5.116,sand,5);
    hip(m,0,s*2.558,11.989,2.224,2.839,.739,copper);
    hip(m,4.837*s,0,2.122,5.547,2.839,.681,copper);
    for(const y of [.421,1.593]){
      bays(m,5.843*s,0,y,4.528,.888,6,s,true);
      bays(m,0,s*3.551,y,9.177,.883,13,s);
    }
    for(const t of signs){
      const x=5.067*s,z=2.87*t;
      m.box(x,.224,z,1.927,3.027,1.964,ivory,5);
      m.box(x,3.198,z,2.037,.125,2.074,marble);
      bays(m,x,z+.989*t,.539,1.754,1.974,3,t);
      bays(m,x+.972*s,z,.539,1.754,1.974,3,s,true);
      lanternDrum(m,x,z,3.327,.828,.751,8);
    }
    for(const y of [1.397,2.687])m.box(0,y,3.558*s,11.857,.127,.161,marble);
    m.box(3.963*s,.232,5.362,3.869,.045,2.144,0x427449);
    for(let i=-2;i<=2;i++)m.tree(3.968*s+i*.718,.266,6.22,.357);
  }
  m.box(0,.22,2.765,4.077,3.454,2.847,marble,5);
  steps(m,0,5.823,3.766,.776,9,.158);
  for(let i=0;i<6;i++)column(m,(i-2.5)*.674,4.389,.767,2.614,.119);
  bays(m,0,4.201,.81,3.481,2.19,5);
  m.box(0,3.366,4.059,4.218,.211,1.231,ivory);
  pediment(m,0,4.698,3.579,4.314,.786,1.934,marble);
  lanternDrum(m,0,2.186,3.529,1.881,1.512,20);
  m.lathe(0,2.186,[[6.593,.327],[6.97,.277],[7.12,.331],[7.381,.043]],copper,2,12);
}
export function senateCathedral(m:DistrictModel){
  paving(m,15.235,15.384,false);
  m.box(0,.22,-1.573,14.147,.753,10.694,stone,5);
  steps(m,0,7.124,10.792,.989,19,.184);
  m.box(0,.963,-1.6,7.577,2.366,3.87,marble,5);
  m.box(0,.965,-1.6,3.869,2.365,7.568,marble,5);
  for(const s of signs){
    for(const j of [-2.5,-1.5,-.5,.5,1.5,2.5]){
      column(m,j*.69,-1.6+s*4.649,.99,2.355,.13);
      column(m,s*4.649,-1.6+j*.69,.99,2.355,.13);
    }
    const z=-1.6+4.037*s;
    m.box(0,3.315,z,4.343,.172,1.534,ivory);
    m.box(s*4.051,3.315,-1.6,1.568,.172,4.353,ivory);
    pediment(m,0,z+.816,3.476,4.423,.762,1.633,marble);
    for(const t of signs){
      const x=s*2.507,v=-1.6+t*2.507;
      m.box(x,.967,v,1.678,2.581,1.68,marble,5);
      bays(m,x,v+t*.844,1.431,1.601,1.57,2,t);
      bays(m,x+s*.844,v,1.431,1.601,1.57,2,s,true);
      m.box(x,3.446,v,1.841,.133,1.842,ivory);
      lanternDrum(m,x,v,3.571,.722,.738,8);
    }
    m.box(s*6.231,.229,4.479,1.278,.661,1.278,stone,5);
    m.orb(s*6.231,1.032,4.479,.304,.274,copper);
    for(let i=0;i<6;i++)m.tree(s*6.42,.99,-5.631+i*1.538,.49);
  }
  hip(m,0,-1.6,9.753,4.218,3.477,.729,copper);
  hip(m,0,-1.6,4.226,9.79,3.478,.732,copper);
  m.box(0,1.012,2.202,1.021,1.484,.086,ink,3);
  lanternDrum(m,0,-1.6,3.819,1.817,1.477,16);
  m.lathe(0,-1.6,[[6.798,.351],[7.074,.219],[7.226,.073],[7.713,.048]],brass,10);
  m.box(0,7.497,-1.6,.391,.065,.076,brass,10);
}

// A ribbed, barrel-vaulted train shed behind the masonry ticket hall.
export function shedRib(x:number,a:number):V{
  return [x,1.661+1.568*Math.sin(a),-2.631+3.131*Math.cos(a)];
}
export function templeMeads(m:DistrictModel){
  paving(m,19.17,14.071,false);
  const rib=(x:number)=>Array.from({length:25},(_,i)=>shedRib(x,i*Math.PI/24));
  for(let i=0;i<=20;i++){
    const x=-8.412+i*.8412;
    trace(m,rib(x),.049,steel,0,false);
    if(i<20)m.surface([rib(x),rib(x+.8412)],i%5===0?slate:0x508699,16,false);
    for(const z of [.5,-5.762])m.box(x,.235,z,.096,1.436,.096,steel);
  }
  for(const s of signs){
    const x=8.413*s;
    for(let j=0;j<=12;j++)m.beam([x,1.665,-2.631],shedRib(x,j*Math.PI/12),.023,steel);
    m.beam([x,1.665,.51],[x,1.665,-5.77],.057,steel);
    for(const z of [-1.011,-2.613,-4.241]){
      m.box(0,.232,z,18.79,.039,.87,ink);
      for(const t of signs)m.box(0,.271,z+t*.244,18.777,.027,.044,steel);
    }
    const mid=4.642*s;
    m.box(mid,.22,1.935,6.768,1.823,2.634,sand,5);
    hip(m,mid,1.933,6.929,2.821,2.031,.924,slate);
    bays(m,mid,3.268,.469,6.547,1.338,10);
    for(let k=0;k<4;k++){
      const v=s*(2.092+1.684*k);
      pediment(m,v,3.348,2.043,1.585,.679,1.233,ivory);
      bays(m,v,3.353,2.117,.447,.342,1);
      m.box(v,2.596,1.717,.211,.858,.376,brick);
    }
    for(let k=0;k<8;k++){
      const px=s*(1.483+.911*k);
      m.box(px,.224,4.451,.089,1.173,.089,steel);
      m.lamp(px,1.249,4.242,.063);
    }
    m.box(mid,1.418,3.935,6.823,.086,1.236,0x54858f,16);
    for(const t of signs){
      const z=2.886+t*1.187;
      m.lathe(s*1.214,z,[[.239,.218],[3.361,.218],[3.46,.261],[3.551,.169],[4.081,.016]],marble,5,8);
    }
  }
  m.box(0,.221,2.887,2.431,3.162,2.376,ivory,5);
  m.box(0,.222,4.102,1.41,1.656,.048,ink,3);
  arch(m,(u,v,q)=>[u,.223+v,4.362+q],2.042,1.838,.336,sand);
  medallion(m,2.682,4.149,.618,true);
  hip(m,0,2.876,2.521,2.461,3.367,1.324,slate);
  m.lathe(0,2.876,[[4.62,.617],[4.765,.565],[5.491,.022]],copper,2,4);
}

export function georgesHall(m:DistrictModel){
  paving(m,17.67,11.44);
  m.box(0,.223,0,15.262,.644,6.03,stone,5);
  m.box(0,.852,0,14.823,2.587,3.623,sand,5);
  hip(m,0,0,15.439,4.259,3.479,.83,slate);
  m.box(0,3.467,0,8.417,.525,4.072,ivory,5);
  hip(m,0,0,8.529,4.112,3.991,.507,copper);
  for(const s of signs){
    for(const t of signs){
      m.box(s*5.614,.842,t*2.059,2.441,2.693,1.279,marble,5);
      bays(m,s*5.614,t*2.718,1.161,2.367,1.836,3,t);
    }
    bays(m,0,s*1.824,1.062,8.423,1.903,11,s);
    for(let i=0;i<16;i++)column(m,(i-7.5)*.548,s*2.574,.851,2.479,.107);
    m.box(0,3.309,s*2.341,9.125,.231,1.366,marble,5);
    m.box(0,3.523,s*2.341,9.291,.124,1.412,ivory);
    for(let i=0;i<8;i++)column(m,7.481*s,(i-3.5)*.731,.856,2.492,.116);
    m.box(7.205*s,3.339,0,1.326,.221,5.859,marble);
    for(let i=0;i<7;i++)m.box(0,.231,s*(4.211-i*.194),9.18,(i+1)*.092,.203,marble,5);
    for(const t of signs){
      const x=t*5.091,z=3.812*s;
      m.box(x,.232,z,1.166,.485,.714,ivory,5);
      m.orb(x,.908,z,.432,.264,copper);
      m.orb(x-.38*t,1.142,z,.224,.256,copper);
    }
  }
}

// A pointed arch cut into a stone surround; the traceries stay in the
// window plane and the buttresses project beyond the glazing.
export function lancet(m:DistrictModel,x:number,z:number,s:number,w:number,y:number,h:number){
  const at=(u:number,v:number,q:number):V=>[x+u,y+v,z+q*s];
  const head=Array.from({length:17},(_,i):V=>{
    const t=i/8-1;
    return at(t*w/2,h-w*.776*(1-Math.sqrt(1-Math.abs(t))),.026);
  });
  m.surface([head.map(([a])=>at(a-x,0,.026)),head],ink,3,false);
  trace(m,[at(-w/2,0,.051),...head,at(w/2,0,.051)],.036,marble,0,false);
  for(let j=2;j<16;j+=2)m.beam(at((j-8)*w/16,0,.062),head[j],.015,ivory);
  for(const v of [.34,.62])m.beam(at(-w/2,h*v,.046),at(w/2,h*v,.046),.026,marble);
}
export function kingsCourt(m:DistrictModel){
  paving(m,12.831,12.07,false);
  m.box(0,.223,.922,10.872,.041,4.964,0x42774c);
  m.box(0,.225,-3.167,9.947,3.865,2.479,sand,5);
  hip(m,0,-3.167,10.016,2.542,4.081,.72,slate);
  for(const s of signs){
    const z=-3.167+s*1.248;
    for(let i=-6;i<=6;i++){
      const x=.821*i;
      if(i<6)lancet(m,x+.411,z,s,.626,.788,2.881);
      m.box(x,.237,z+s*.192,.169,2.059,.51,ivory,5);
      m.box(x,2.272,z+s*.104,.152,1.842,.292,marble,5);
      m.lathe(x,z+s*.153,[[4.086,.127],[4.221,.139],[4.786,.012]],marble,5,6);
    }
    for(const t of signs){
      m.lathe(4.934*t,z,[[.234,.269],[4.531,.269],[4.642,.328],[4.788,.246],[5.383,.214],[5.956,.014]],ivory,5,8);
    }
    m.box(0,3.819,z,9.966,.168,.223,ivory);
    for(let i=-19;i<=19;i++)m.box(i*.25,4.031,z,.139,.222,.152,marble);
    m.box(5.382*s,.23,2.37,1.011,1.41,5.492,ivory,5);
    hip(m,5.382*s,2.37,1.24,5.662,1.631,.534,slate);
    bays(m,4.871*s,2.371,.421,5.17,1.054,9,-s,true);
    for(let j=-1;j<=1;j++)m.tree(4.11*s,.287,1.36+j*1.622,.501);
    for(let i=0;i<6;i++)arch(m,(u,v,q)=>[s*(.941+i*.813)+u,v+.237,4.806+q],.813,1.236,.314,ivory);
    m.box(s*2.971,1.461,4.661,4.941,.143,.461,marble);
  }
  m.box(0,.271,1.47,.767,.012,5.725,ivory,5);
}

function veranda(m:DistrictModel,x:number,z:number,y:number,w:number,h:number,n:number,s:number){
  for(let j=0;j<n;j++){
    const cx=x+(j+.5-n/2)*w;
    arch(m,(u,v,q)=>[cx+u,y+v,z+s*q],w,h,.185,ivory);
    if(j%2===0)m.lamp(cx,y+h*.718,z-s*.265,.067);
    if(y>1){
      for(let i=-3;i<=3;i++)m.box(cx+i*w/9,y,z,.028,.316,.044,ivory);
      m.box(cx,y+.301,z,w,.051,.085,marble);
    }
  }
  m.box(x,y+h-.022,z,w*n+.101,.111,.287,marble,5);
}

export function iolani(m:DistrictModel){
  paving(m,11.731,10.64,false);
  m.box(0,.221,-.189,7.376,.512,4.986,sand,5);
  m.box(0,.732,-.236,5.332,2.349,2.719,0xc09173,5);
  hip(m,0,-.243,6.732,4.431,3.027,.656,slate);
  for(const s of signs){
    const z=-.236+s*1.985;
    for(const y of [.749,1.916]){
      veranda(m,0,z,y,.736,1.105,7,s);
      bays(m,0,-.236+s*1.366,y+.093,5.063,.901,7,s);
      bays(m,s*2.681,-.236,y+.091,2.516,.907,3,s,true);
      for(let j=-1;j<=1;j++)arch(m,(u,v,q)=>[s*(3.216+q),v+y,u+j*.85-.236],.85,1.114,.158,ivory);
    }
    for(const t of signs){
      const x=2.957*t;
      m.box(x,.724,z,1.026,2.671,1.031,ivory,5);
      for(const y of [1.021,2.13])bays(m,x,z+s*.526,y,.936,.833,2,s);
      m.box(x,3.318,z,1.174,.133,1.165,marble);
      hip(m,x,z,1.091,1.093,3.443,.576,slate);
      m.lathe(x,z,[[3.997,.067],[4.267,.015]],brass,10);
      // Swept palm fronds, each tapering along its own arc.
      const a=t*4.452,b=s*3.219;
      m.beam([a,.233,b],[a-.186*t,2.502,b],.094,wood,0,.059);
      for(let j=0;j<13;j++){
        const u=tau*j/13,r=.717+.298*Math.sin(j*4);
        const tip=(v:number,q:number):V=>[a-t*.186+v*r*Math.cos(u)+q*Math.sin(u),2.502+v*(1.49-1.78*v+.21*Math.cos(j*3)),b+v*r*Math.sin(u)-q*Math.cos(u)];
        m.surface([0,.26,.6,.83,1].map(v=>[tip(v,-.135*Math.sin(v*Math.PI)),tip(v,.135*Math.sin(v*Math.PI))]),j%2?0x36775a:0x5a9059,4,false);
      }
    }
    m.box(0,3.063,z,1.663,.72,.996,marble,5);
    bays(m,0,z+s*.511,3.182,1.391,.45,3,s);
    hip(m,0,z,1.832,1.217,3.782,.459,slate);
  }
  steps(m,0,3.81,2.179,.768,8,.196);
  m.lathe(0,-.217,[[3.633,.063],[5.153,.022]],steel);
  m.box(.442,4.613,-.217,.894,.496,.036,brick);
  for(let j=0;j<4;j++)m.box(.446,4.642+j*.121,-.197,.877,.055,.014,marble);
  m.box(.188,4.879,-.184,.39,.221,.018,ink);
}

// Two stepped rows leave the sightline down the cobbled lane open.
const pigments=[0xe97666,0x55bab7,0xeeb84a,0x879bde,0x9abb5d,0xe982a1,0x5296bc];
export function capeHouse(i:number,s:number){
  return {x:i*1.852,z:3.432*s,base:.235+(3-i)*.112,h:1.618+((i+3+(s>0?2:0))%4)*.378};
}
export function boKaap(m:DistrictModel){
  paving(m,16.52,12.81,false);
  for(let i=-3;i<=3;i++){
    for(const s of signs){
      const {x,z,base,h}=capeHouse(i,s),face=z-s*1.49;
      const color=pigments[(i+3+(s===1?3:0))%7];
      m.box(x,.217,z,1.849,base-.218+h,2.974,color);
      m.box(x,h+base-.159,z,1.871,.107,3.087,marble);
      m.box(x,h+base,z,1.839,.123,3.011,color);
      m.box(x,base+.013,face,1.847,.22,.121,stone,5);
      m.box(x-.412,base+.026,face,.542,.994,.137,ivory);
      m.box(x-.412,base+.031,face-s*.082,.433,.895,.051,i%2?ink:0x296255,3);
      m.box(x-.412,base+.918,face-s*.112,.481,.072,.192,marble);
      for(const y of h>2.25?[base+.42,base+1.583]:[base+.428]){
        for(const u of y>base+1?[-.402,.394]:[.386]){
          m.box(x+u,y,face,.521,.667,.102,marble);
          const stile=(dx:number):[V,V]=>[
            [x+u+dx,y+.054,face-s*.064],[x+u+dx,y+.615,face-s*.064],
          ];
          m.glassPanel([stile(-.207),stile(.207)],.561);
          for(const t of signs)m.box(x+u+t*.298,y+.039,face-s*.079,.14,.585,.064,0x325956);
          m.box(x+u,y+.321,face-s*.076,.451,.037,.044,ivory);
        }
      }
      for(let k=0;k<5;k++)m.box(x-.409,.225,face-s*(.168+k*.144),.821,(base+.144-.225)*(5-k)/5,.156,stone,5);
      if((i+s)%3===0)m.tree(x+.492,.236,s*1.441,.586);
      const rear=z+s*1.493;
      bays(m,x,rear,base+.372,1.673,.799,2,s);
      if(h>2.25)bays(m,x,rear,base+1.536,1.649,.768,2,s);
      if(i%2===0)m.box(x-.53,h+base,rear-s*.736,.247,.457,.329,marble);
      if(Math.abs(i)===3)bays(m,x+Math.sign(i)*.931,z,base+.42,2.631,.71,3,Math.sign(i),true);
      m.box(x+.412,base+.363,face-s*.138,.651,.109,.249,brick);
      for(let j=-1;j<=1;j++)m.orb(x+.412+j*.192,base+.514,face-s*.171,.117,.103,0x426842,4);
      m.lamp(x-.797,base+1.063,face-s*.17,.067);
    }
  }
  m.box(0,.241,0,14.961,.019,1.929,stone,5);
  for(const s of signs)for(let j=-8;j<=8;j++)m.box(.829*j,.247,.954*s,.788,.062,.076,ivory);
}

export function sapporoClock(m:DistrictModel){
  paving(m,8.081,8.99,false);
  m.box(0,.232,-.594,3.856,1.696,5.414,0xeee5d7);
  pediment(m,0,2.177,1.924,4.126,.965,5.555,brick);
  for(const s of signs){
    for(const y of [.415,1.238]){
      bays(m,1.936*s,-.581,y,5.123,.56,7,s,true);
      bays(m,1.333*s,2.137,y,.912,.551,2);
    }
    for(let j=0;j<5;j++)m.box(1.934*s,.245,-3.127+j*1.236,.067,1.684,.068,0x3c6968);
    for(let j=0;j<3;j++)m.tree(s*2.921,.23,j*2.249-2.351,.632+j*.078);
    m.box(s*.641,.222,2.854,.091,1.321,.096,0x3c6968);
  }
  m.box(0,.233,2.177,1.453,2.381,1.251,marble);
  m.box(0,.282,2.818,.716,1.014,.068,ink,3);
  pediment(m,0,3.269,1.427,1.714,.493,.619,brick);
  steps(m,0,3.894,1.244,.442,5,.155);
  for(const y of [2.236,2.579,3.613])m.box(0,y,2.114,1.676,.096,1.639,0x36585a);
  m.box(0,2.602,2.112,1.426,1.029,1.441,marble);
  medallion(m,3.138,2.841,.488,true);
  for(const s of signs){
    const hand=(a:number,r:number,q=.766):V=>[s*q,3.139+r*Math.cos(a),2.112+r*Math.sin(a)];
    const dial=(r:number,q:number)=>Array.from({length:32},(_,i)=>hand(i*tau/32,r,q));
    m.surface([dial(.464,.708),dial(.464,.749),dial(.397,.749)],brass);
    m.surface([dial(.399,.747),dial(0,.747)],marble);
    for(let j=0;j<12;j++)m.beam(hand(j*tau/12,.352),hand(j*tau/12,.286),.018,ink);
    for(const a of [.84,-1.18])m.beam(hand(0,0),hand(a,a>0?.269:.213),.023,ink);
  }
  hip(m,0,2.113,1.896,1.896,3.695,.399,brick);
  m.lathe(0,2.113,[[4.087,.648],[4.231,.451],[4.989,.033]],brick,2,4);
  m.lathe(0,2.113,[[4.912,.041],[5.21,.016]],brass,10);
}

// Three courtyards separated by a raised entrance and open-sided pavilions.
export function jejuCourts(m:DistrictModel){
  paving(m,13.107,14.014,false);
  const tile=0x374855,paint=0x297364;
  function pavilion(x:number,z:number,w:number,d:number,y:number,h:number,n:number){
    m.box(x,.225,z,w+.513,y-.225,d+.519,stone,5);
    m.box(x,y,z,w+.32,.119,d+.314,wood);
    for(const s of signs)for(let j=0;j<=n;j++){
      const u=x+w*(j/n-.5),v=z+d*s/2;
      m.lathe(u,v,[[y,.109],[y+.192,.104],[y+.201,.078],[y+h-.143,.064]],cinnabar);
      for(let i=0;i<3;i++)m.box(u,y+h-.31+.099*i,v,.263+i*.091,.072,.277+i*.128,i===1?ivory:paint);
    }
    m.box(x,y+h-.159,z,w+.374,.162,d+.361,paint);
    m.roof(x,y+h,z,w+1.236,d+1.16,.846,tile,.417,14);
    m.crest(x,y+h+.741,z,(w+1.236)*.594,.535,tile);
    for(const s of signs)m.lamp(x+s*(w*.5-.13),y+h-.417,z+d*.5+.181,.107);
  }
  pavilion(0,-3.952,5.339,2.576,.628,1.632,6);
  m.box(0,.734,-4.06,4.771,1.352,1.728,wood,3);
  steps(m,0,-1.541,2.092,.732,6,.168);
  for(const s of signs){
    pavilion(4.597*s,-.15,1.987,3.816,.438,1.23,2);
    m.box(s*4.326,.22,4.767,3.35,.862,.358,0x62656a,5);
    m.roof(s*4.326,1.074,4.767,3.547,.776,.382,tile,.148);
    for(const z of [-5.415,-3.433,2.964])m.tree(4.948*s,.24,z,.741);
    m.blossom(s*2.314,.223,.531,.761);
    m.box(1.839*s,.228,4.764,1.615,1.141,1.892,cinnabar);
    m.box(1.839*s,1.316,4.764,1.713,.179,2.003,paint);
  }
  pavilion(0,4.767,4.662,1.843,1.409,1.191,4);
  m.box(0,.235,.886,1.908,.035,5.571,ivory,5);
}

export const pineTrunks=[[-4.092,2.251,2.15],[-2.791,3.811,1.707],[3.573,2.831,2.17],[4.797,-.177,1.958],[-4.861,-1.19,2.31]];
export function pineGarden(m:DistrictModel){
  paving(m,11.581,10.088,false);
  m.box(0,.225,2.27,10.719,.051,4.872,0x517855);
  m.box(0,.285,2.591,1.367,.033,4.772,stone,5);
  m.box(0,.227,-1.415,7.661,.273,3.524,stone,5);
  m.box(0,.492,-1.692,7.556,1.882,2.802,0xe6d6ad,5);
  for(const y of [.491,1.436]){
    veranda(m,0,.526,y,.862,.913,9,1);
    bays(m,0,-.278,y+.061,7.446,.724,9);
    for(const s of signs)bays(m,s*3.788,-1.668,y+.135,2.648,.651,3,s,true);
  }
  m.box(0,1.379,.089,7.873,.079,.948,ivory,5);
  hip(m,0,-1.247,8.222,4.232,2.373,.774,slate);
  for(let j=-3;j<=3;j++)m.box(j*.998,2.921,-1.253,.579,.172,.561,slate);
  steps(m,0,1.409,1.559,.513,5,.177);
  for(const [x,z,h] of pineTrunks){
    const lean=x>0?-.341:.341;
    m.beam([x,.262,z],[x+lean,h,z],.116,wood,0,.063);
    for(let i=0;i<6;i++){
      const a=2.399*i,r=.557-i*.066,y=h*(.676+i*.081),u=x+lean+r*Math.cos(a),v=z+r*Math.sin(a);
      m.beam([x+lean*.81,y-.411,z],[u,y,v],.047,wood,0,.027);
      m.orb(u,y+.116,v,r*.427+.397,.279,i%2?0x296453:0x457e59,4,10,5);
    }
  }
}
