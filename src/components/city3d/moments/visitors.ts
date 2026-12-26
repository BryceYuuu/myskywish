import {Vector3} from 'three';
import type {V,DistrictModel} from '../landmarks/district-kit';
import type {Gesture} from './types';

export const heights=[1.20,1.13,1.18,1.07,1.22];

// The forearm rotates around this pin. The right and left camera grips
// share one hinge line so the camera never scales or slips between them.
type Arm=[elbow:V,palm:V];
const rest:Arm=[[.035,.111,-.003],[.035,.08,.009]];
const holds:Record<Gesture,Arm>={
  walk:rest,
  wave:[[.053,.156,.009],[.056,.193,.012]],
  look:[[.05,.164,.013],[.018,.193,.022]],
  sip:[[.036,.112,.018],[.014,.145,.064]],
  photo:[[.037,.133,.028],[.018,.171,.048]],
  chat:[[.041,.12,.012],[.049,.144,.04]],
  fan:[[.046,.116,.011],[.055,.133,.043]],
  play:[[.038,.109,.01],[.024,.127,.042]],
};
export function grip(action:Gesture,sign:number):Arm{
  if(sign===1)return holds[action];
  const [a,b]=(action==='photo'||action==='play')?holds[action]:rest;
  return [[-a[0],a[1],a[2]],[-b[0],b[1],b[2]]];
}

// Shaped sleeves with a slightly gathered wrist and a rolled contrasting
// edge. Rings share vertices and keep both sleeve ends inside the joints.
export function sleeve(m:DistrictModel,side:number,kind:number,action:Gesture,coat:number,trim:number,skin:number){
  const [elbow,hand]=grip(action,side);
  const shoulder:V=[side*.024,.142,0];
  const upper=kind+(side===1?2:5),lower=kind+(side===1?6:7);
  function section(a:V,b:V){
    const dir=new Vector3(...b).sub(new Vector3(...a)).normalize();
    const u=new Vector3(0,0,1).cross(dir).normalize(),v=dir.clone().cross(u);
    return (t:number,r:number)=>Array.from({length:6},(_,i):V=>{
      const x=r*Math.cos(i*Math.PI/3),z=r*Math.sin(i*Math.PI/3);
      return [a[0]+(b[0]-a[0])*t+x*u.x+z*v.x,a[1]+(b[1]-a[1])*t+x*u.y+z*v.y,a[2]+(b[2]-a[2])*t+x*u.z+z*v.z];
    });
  }
  const a=section(shoulder,elbow),b=section(elbow,hand);
  m.surface([a(-.15,.007),a(.16,.012),a(.85,.009),a(1,.008)],coat,upper);
  m.orb(...elbow,.009,.009,coat,upper,6,3);
  m.surface([b(0,.008),b(.36,.009),b(.73,.0068)],coat,lower);
  m.surface([b(.73,.007),b(.82,.0073),b(.83,.0046)],trim,lower);
  m.surface([b(.81,.0045),b(.98,.0049)],skin,lower);
  m.orb(...hand,.006,action==='wave'?.008:.0067,skin,lower,5,3);
  m.beam(hand,[hand[0]-side*.006,hand[1]+.004,hand[2]+.003],.0023,skin,lower,.0018);
  if(side<0)return;
  if(action==='photo'){
    // Metal top plate, leather grip, projecting lens and recessed front glass.
    m.box(0,.161,.048,.037,.021,.013,0x292d35,lower);
    m.box(0,.179,.048,.037,.004,.014,0xb0a690,lower);
    m.box(.011,.183,.048,.006,.002,.006,0x43495c,lower);
    m.box(-.004,.165,.041,.021,.011,.002,0x748fa1,lower);
    const ring=(z:number,r:number)=>Array.from({length:8},(_,j):V=>[
      -.002+r*Math.cos(j*Math.PI/4),.171+r*Math.sin(j*Math.PI/4),z]);
    m.surface([ring(.053,.0088),ring(.063,.009),ring(.064,.0075)],0x45454d,lower);
    m.surface([ring(.064,.0075),ring(.063,.0062)],0xcca975,lower);
    const glass=ring(.063,.0062).map(p=>m.point(p,0x46687c,lower));
    for(let i=2;i<glass.length;i++)m.ids.push(glass[0],glass[i-1],glass[i]);
  }
  if(action==='sip'){
    m.lathe(.004,.064,[[.137,.006],[.14,.007],[.161,.01]],trim,lower);
    m.lathe(.004,.064,[[.161,.01],[.163,.01],[.163,.0085]],0xb8925f,lower);
    m.lathe(.004,.064,[[.163,.0085],[.162,.0004]],0x573529,lower);
  }
  if(action==='fan'){
    const edge:V[]=[],inner:V[]=[];
    for(let j=-4;j<=4;j++){
      const theta=j*.28+.2;
      const p:V=[hand[0]+.054*Math.sin(theta),hand[1]+.054*Math.cos(theta),hand[2]+(j%2?.002:-.002)];
      edge.push(p);inner.push([.72*hand[0]+.28*p[0],.72*hand[1]+.28*p[1],p[2]]);
      m.beam(hand,p,.0011,0xd4a866,lower,.0007);
    }
    m.surface([inner,edge],0xc96551,lower,false);
    m.orb(...hand,.003,.003,0xc09650,lower,4,2);
  }
}

// Walk a short segment, plant both feet, turn, and return. step.zw contain
// foot travel relative to the pelvis, lift.xy the height above the ground.
export function promenade(clock:number,step:Float32Array,lift:Float32Array){
  const t=clock/3.8,lap=Math.floor(t),phase=t-lap;
  const sign=lap%2===0?1:-1;
  const turn=Math.max(0,(phase-.7)/.3);
  const forward=Math.min(1,phase/.7)*4;
  const leg=Math.min(3,Math.floor(forward)),s=forward-leg;
  const sway=s*s*(3-2*s);
  const footA=leg===0?sway:leg===1?1:leg===2?1+2*sway:3;
  const footB=leg===0?0:leg===1?2*sway:leg===2?2:2+sway;
  const mid=(footA+footB)*.5;
  step[0]=sign*(mid-1.5)*.048;
  step[1]=Math.PI*((lap%2)+turn*turn*(3-2*turn));
  step[2]=(footA-mid)*.048;
  step[3]=(footB-mid)*.048;
  const swing=16*s*s*(1-s)*(1-s);
  lift[0]=leg%2===0?swing*.013:0;
  lift[1]=leg%2===1?swing*.013:0;
  lift[2]=swing*.003;
  lift[3]=Math.sin(turn*Math.PI)*.004;
}
