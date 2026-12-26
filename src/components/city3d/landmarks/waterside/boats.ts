import {DistrictModel, signs, type V} from '../district-kit';
import type {DistrictFinish} from '../district-material';
import {districts} from '../../districts';

type Channel = {
  alongX:boolean; centre:number; level:number; width:number;
  end:number; lane:number; pace:number; first:number; count:number; scale:number;
  style:'barge'|'awning'|'skiff';
};

// In each site's ten-metre coordinates. The straight lanes run under the bridge;
// short half circles beyond the landings let craft reverse without teleporting.
export const dongguan:Channel = {
  alongX:true,centre:5.77,level:.104,width:3.24,
  end:10.46,lane:.619,pace:.283,first:-.76,count:6,scale:1,style:'barge',
};
export const qingming:Channel = {
  alongX:false,centre:0,level:.062,width:2.70,
  end:7.65,lane:.52,pace:.293,first:2.12,count:4,scale:.91,style:'skiff',
};
export const cangqiao:Channel = {
  alongX:false,centre:0,level:.298,width:3.71,
  end:9.5,lane:.591,pace:.237,first:1.76,count:4,scale:.86,style:'awning',
};

const cedar=0x5e271d, gold=0xf9b458, teak=0xac5c29;
function boatman(m:DistrictModel,z:number) {
  const coat=0x406172;
  for(const side of signs) {
    m.beam([.031*side,.135,z-.017*side],[.018*side,.262,z],.016,0x273047);
    m.beam([.036*side,.329,z],[.08+.035*side,.281,z-.013*side],.012,coat);
  }
  m.lathe(0,z,[[.214,.045],[.298,.036],[.33,.048],[.348,.021]],coat,0,7);
  m.orb(0,.366,z,.025,.032,0xb06a42,0,6,3);
  m.lathe(0,z,[[.372,.077],[.379,.076],[.42,.011],[.421,0]],0xeab267,0,10);
  m.beam([.004,.353,z+.13],[.328,.05,z-.298],.009,teak);
  m.beam([.328,.05,z-.298],[.422,-.033,z-.422],.013,teak,0,.029);
}

// One indexed hull per active waterway, shared between all boats on its route.
function riverCraft(style:Channel['style']){
  const m=new DistrictModel(), black=style==='awning';
  const strakes=[[-1,.055,.23],[-.857,.19,.177],[-.55,.269,.139],[.43,.262,.136],[.78,.19,.173],[1.04,.024,.261]];
  m.surface(strakes.map(([z,w,y]):V[]=>[[-w,y,z],[-w*.64,-.075,z],[w*.64,-.075,z],[w,y,z]]),black?0x422e28:cedar);
  for(const s of signs) {
    m.surface(strakes.map(([z,w,y]):V[]=>[[s*w,y+.018,z],[s*w,y-.021,z],[s*w*.83,y-.021,z],[s*w*.83,y+.018,z]]),black?teak:gold);
    m.surface(strakes.map(([z,w,y]):V[]=>[[s*(w+.003),y-.052,z],[s*(w+.003),y-.061,z]]),gold,10,false);
  }
  if(black){
    // Shaoxing woven black canopies, reinforced with split bamboo hoops.
    for(const [z,d,h] of [[-.276,.523,.249],[.258,.44,.216]]){
      const shell=(p:number,r:number)=>Array.from({length:11},(_,j):V=>[
        r*.236*Math.cos(j*Math.PI/10),.127+r*h*Math.sin(j*Math.PI/10),z+p]);
      m.surface([shell(-d/2,1),shell(d/2,1)],0x162338,0,false);
      for(const a of [-.49,-.15,.16,.49])m.surface([shell(a*d-.008,1.037),shell(a*d+.008,1.037)],0xc2955e,0,false);
      for(const side of signs)m.box(side*.215,.156,z,.035,.043,d,0xce6c32,10);
    }
    m.box(0,.17,-.467,.34,.128,.023,teak,3);
    m.beam([0,.188,.653],[0,.439,.653],.011,cedar);
    m.lamp(.011,.392,.655,.059);
  }else{
    const barge=style==='barge';
    const l=barge?1.21:1.058;
    m.box(0,.146,0,.427,.344,l,barge?0x88291a:cedar,3);
    for(const side of signs){
      const x=side*.225;
      for(let j=-3;j<=3;j++)m.box(x,.154,j*l*.163,.034,.331,.021,cedar);
      m.beam([x,.207,-l/2],[x,.207,l/2],.015,teak);
      m.beam([x,.413,-l/2],[x,.413,l/2],.012,teak);
      m.beam([x,.468,-l/2],[x,.468,l/2],.009,gold,10);
      for(const z of [-l*.52,l*.52])m.lamp(side*.208,.369,z,.045);
    }
    if(barge){
      // A shallow sweeping roof running along the length of the Yangzhou barge.
      const v=m.xyz.length;
      m.roof(0,.473,0,l+.258,.661,.188,0x27505b,.31,6);
      for(let i=v;i<m.xyz.length;i+=3){
        const x=m.xyz[i];m.xyz[i]=m.xyz[i+2];m.xyz[i+2]=-x;
      }
      m.beam([0,.655,-.534],[0,.655,.534],.019,gold);
      for(const s of signs)m.orb(0,.676,.515*s,.027,.046,gold,10);
    }else{
      const canopy=(z:number):V[]=>[[-.306,.481,z],[-.183,.575,z],[.183,.575,z],[.306,.481,z]];
      m.surface([canopy(-.625),canopy(.625)],0x333f58,2,false);
      for(const z of [-.593,-.251,.251,.593])m.surface([canopy(z-.011),canopy(z+.011)],0xbf743c,0,false);
    }
  }
  boatman(m,black?-.652:-.718);
  return m.finish();
}

function flow(id:string,plan:Channel){
  const {alongX,centre,level,width,end,lane,pace,first,count,scale,style}=plan;
  const bend=Math.PI*lane,half=2*end+bend,period=2*half,spacing=period/count;
  function route(t:number,i:number):[number,number,number,number]{
    const travel=(t*pace+end+first+i*spacing)%period;
    const sign=travel<half?1:-1;
    const s=travel<half?travel:travel-half;
    const angle=Math.max(0,(s-2*end)/lane);
    const u=sign*(s<2*end?s-end:end+lane*Math.sin(angle));
    const v=centre-sign*lane*Math.cos(angle);
    const yaw=angle+(sign>0?0:Math.PI);
    return alongX?[u,level,v,Math.PI*.5-yaw]:[v,level,u,yaw];
  }
  // The two straight reaches share a periodic wake in canal space. Its origin
  // uses exactly the centre line and clock of the boat above it. In the bends
  // the wake dissipates before reaching the stone landing.
  const f=(v:number)=>v.toFixed(6);
  const yaw=districts[id]!.site[4],wuxi=style==='skiff';
  // Reflect the local arch profile along the view ray. This follows an orbit
  // around the bridge and costs no render target or second pass.
  const arch=alongX?'':`
      vec2 eye=mat2(${f(Math.cos(yaw))},${f(Math.sin(yaw))},${f(-Math.sin(yaw))},${f(Math.cos(yaw))})*v.xz;
      float travel=(p.z-${wuxi?'0.':'.31'}+shimmer*.54)*sign(eye.y)/max(.025,abs(eye.y));
      float spanX=p.x-eye.x*travel+shimmer*.66;
      float spanY=travel*v.y+${f(level)}+shimmer*.47;
      float soffit=${wuxi?'1.26*sqrt(max(0.,1.-.166*spanX*spanX))-.14':'1.12-.135*spanX*spanX'};
      float coping=${wuxi?'1.69-.116*spanX*spanX':'1.32-.135*spanX*spanX'};
      float deck=smoothstep(soffit-.12,soffit+.07,spanY)*(1.-smoothstep(coping, coping+.1,spanY));
      float shadow=1.-smoothstep(.56,1.19,abs(p.z-${wuxi?'0.':'.31'}+shimmer*.25));
      river*=1.-shadow*.54;
      river=mix(river,vec3(.118,.079,.062)+gold*(.062+.17*lit)*wave,deck*.72*step(0.,travel));
    `;
  const finish:DistrictFinish={fragment:`
    if (k==99.) {
      vec2 canal=${alongX?'p.xz':'p.zx'}-vec2(0.,${f(centre)});
      float surface=noise(p.xz*vec2(1.91,4.22)+vec2(uTime*.27,uTime*.13));
      float wave=noise(p.xz*vec2(3.4,24.)-vec2(uTime*.23,uTime*.94));
      float detail=noise(p.xz*vec2(5.4,42.)+vec2(-uTime*.22,uTime*.73));
      float ripple=1.-smoothstep(.036,.145,fwidth(p.z));
      float bank=smoothstep(.095,${f(width/2)},abs(canal.y)+(surface-.5)*.33);
      float shimmer=(wave-.5)*.28+(surface-.5)*.33;
      vec3 river=mix(vec3(.009,.054,.068),vec3(.008,.022,.033),bank);
      river*=.71+.36*shade-.39*uNight;
      river+=vec3(.022,.034,.052)*(surface*.48+wave*.61);
      river+=uHorizon*(.011+.095*rimLight)*(.42+wave*.69);
      float lanterns=.5+.5*cos((canal.x+shimmer)*${alongX?'2.989':'6.283'}+canal.y*.34);
      float goldStreak=pow(lanterns,5.)*smoothstep(.22,.84,wave*.55+detail*.45);
      river+=gold*goldStreak*(.037+.54*bank)*(.17+.81*lit);
      river+=vec3(.079,.108,.128)*smoothstep(.735,.98,wave*.64+detail*.36)*ripple;
      ${arch}
      float sideOfCanal=canal.y<0.?1.:-1.;
      float distanceOnLane=sideOfCanal*canal.x+${f(end)}+(sideOfCanal<0.?${f(half)}:0.);
      float along=mod(distanceOnLane-${f(end+first)}-uTime*${f(pace)}+${f(spacing/2)},${f(spacing)})-${f(spacing/2)};
      float across=abs(abs(canal.y)-${f(lane)}+shimmer*.23);
      float bow=abs(along)-.36;
      float hull=1.-smoothstep(.12,.32,across+max(0.,bow)*.36);
      float reach=1.-smoothstep(${f(end-1)},${f(end)},abs(canal.x));
      river*=1.-hull*reach*.82;
      float wake=abs(across-(.86-along)*.173+shimmer*.1);
      float aa=min(.12,.5*fwidth(wake));
      float foam=(1.-smoothstep(.002,.024+aa,wake))*.37;
      foam*=smoothstep(-2.1,-.3,along)*(1.-smoothstep(.64,.85,along));
      river+=vec3(.49,.74,.78)*reach*foam*wave;
      river+=gold*(.046+.37*lit)*exp(-abs(across-.28)*9.-abs(along+shimmer)*1.58)*wave*reach;
      col=river;
    }`};
  return {route,craft:()=>riverCraft(style),count,scale,finish};
}
const routes:Record<string, ReturnType<typeof flow>|undefined>=Object.fromEntries(
  Object.entries({'cn-yangzhou':dongguan,'cn-wuxi':qingming,'cn-shaoxing':cangqiao})
    .map(([id,plan])=>[id,flow(id,plan)]));
export function waterTraffic(id:string){return routes[id];}
