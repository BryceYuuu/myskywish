import {MathUtils,Object3D,Vector3,type InstancedMesh} from 'three';
import {cityOpening} from '../opening-composition';
import type {Terrain} from '../city-data';
import {districts} from '../districts';
import {groundSampler} from '../ground-geometry';
import {drift} from './drift';
import {airCurrent} from './breeze';
import {crossings,passages} from './itineraries';

const tau=2*Math.PI;

/** Derive the flight corridor once from the authored view. It stays fixed
 * to the city during orbiting, zooming and visits to the street. */
export function choreography(id:string,aspect:number,terrain:Terrain,meshes:InstancedMesh[]){
  const plan=passages[id],channel=crossings[id];
  const {position,target,zoom}=cityOpening(id,aspect,true);
  const [tx,ty,tz]=target;
  const d=new Vector3(...position).sub(new Vector3(...target));
  const length=d.length();
  const h=length*.688655/(zoom||1);
  const width=h*Math.min(1,Math.max(.38,aspect));
  const yaw=Math.atan2(d.x,d.z),s=Math.sin(yaw),c=Math.cos(yaw);
  const radius=Math.hypot(d.x,d.z),pitch=d.y/radius;
  // A tower can open a kilometre away. Move the foreground flight
  // closer to the viewer there, rather than scaling to the tower.
  const focus=Math.min(1,12/h);
  const farWidth=Math.min(h,23);
  const extraPair=!!plan.cruise||!!plan.formation||plan.float==='glider'||plan.float==='biplane';
  const birdSize=h*(plan.formation?.043+.012*Math.min(1,aspect):.053+.019*Math.min(1,aspect));
  const {species,side}=plan;
  const slow=species==='hawk'||species==='goose'||species==='crane';
  const quick=species==='swift'||species==='beeEater'||species==='dove';
  // One powered stroke followed by a softer recovery. Individual rates
  // keep a whole skein from periodically snapping into unison.
  const rate=slow?1.02:quick?2.34:1.52;
  const [flock,prop,boat]=meshes;
  const cadence=Array.from({length:flock.count},(_,i)=>tau*rate*(1+.047*Math.sin(4.8*i+plan.phase*tau)));
  const joints=flock.geometry.getAttribute('joints');
  const actor=new Object3D();
  // West Lake uses its own panorama anchors, without a district site.
  const [cx,cz,,,turn]=districts[id]?.site??[tx,tz,0,0,0];
  const tether=prop.geometry.getAttribute('joints');
  const wake=channel?boat.geometry.getAttribute('joints'):tether;
  const anchorX=tx+side*width*.192*c+radius*.34*s,anchorZ=tz-side*width*.192*s+radius*.34*c;
  tether.setXYZW(0,anchorX,terrain.at(anchorX,anchorZ),anchorZ,0);
  tether.needsUpdate=true;
  const ground=(channel||plan.cruise)&&terrain.elevation?groundSampler(terrain.elevation.radiusWorld,terrain,id):terrain.at;
  const commit=(mesh:InstancedMesh,index:number,size:number)=>{
    actor.scale.setScalar(size);
    actor.updateMatrix();
    mesh.setMatrixAt(index,actor.matrix);
  };
  const locate=(x:number,y:number,z:number)=>{
    actor.position.set(tx+c*x+s*z,ty+y,tz-s*x+c*z);
  };
  const grouped=plan.formation;
  const special=grouped&&!['glider','biplane','carp','diamond','disc','swallow','balloon'].includes(plan.float)
    ? drift(plan,prop,h,width,length,radius,yaw,d.y,locate,actor) : null;
  const flight=(seconds:number,wind:number)=>{
    for(let i=0;i<flock.count;i++){
      // Behind the close fly-by, a staggered V formation travels a wider
      // circuit over the roofs. It stays in the scene at distant zoom.
      const escort=extraPair&&i>=flock.count-2;
      const high=!escort&&i>=plan.flock;
      const j=escort?i-flock.count+2:high?i-plan.flock:i;
      const step=(j+1)>>1,sweep=j%2?1:-1;
      let phase=escort?seconds*tau/(plan.seconds*1.34)+plan.phase*2.41-.34*step:high?seconds*tau/(plan.seconds*1.83)+plan.phase*3.1-.075*step
        :seconds*tau/plan.seconds-.219-.137*step+.044*plan.phase;
      const main=!(high||escort);
      const climb=grouped==='thermal'&&main;
      const arc=grouped==='arc'&&main;
      const weaving=grouped==='weave'&&main;
      if(climb)phase+=.34*j+.127*Math.sin(.27*seconds);
      if(weaving)phase+=.094*Math.sin(.73*seconds+.91*j)+.073*sweep;
      if(arc)phase+=.054*sweep*step;
      const sin=Math.sin(phase),cos=Math.cos(phase);
      const arm=escort?width*.318:high?h*1.9:climb?width*.432:arc?width*.617:weaving?width*.833:h*.84;
      const lead=high||(weaving&&j%2)?-side:side;
      const depth=escort?length*.09:high?h*.96:length*.125;
      const bend=phase*2.0+plan.phase*6.28+.57*j;
      const x=lead*arm*sin;
      const z=(escort?length*.035:high?-h*.14:length*.205)+depth*cos+h*sweep*step*(high?.103:.064);
      const wave=climb?.074*Math.sin(phase+.34*i):arc?.041*Math.cos(phase*1.6+.627*j)
        :weaving?.022*Math.sin(4.52*phase+.41*j):.022*Math.sin(bend);
      // Catch a shared updraft without synchronising the individual
      // downstrokes. Loaded wings linger longer at the top of the beat.
      const beat=cadence[i]*seconds+j*1.74+(high?1.2:0)+.54*wind;
      const cycle=beat+.128*Math.cos(beat);
      const stroke=(climb?.35:1)*(.08+.92*MathUtils.smoothstep(Math.cos(1.22*seconds-i*.76),-.66,slow?.51:-.03));
      const flap=(slow?.63:quick?.94:.82)*stroke;
      const down=Math.sin(cycle);
      const elbow=.164+flap*down+.088*wind;
      const wrist=-.094+1.19*flap*Math.sin(cycle-.71)+.13*wind;
      const lift=escort?.29+wave-.039*j:high?.66+wave+.02*j:plan.lift+wave+.012*sweep*step;
      const y=h*(lift+.013*wind-.003*down*stroke)+(high?0:pitch*z);
      const scale=high?farWidth/h:focus;
      if(high)locate(x,y,z);
      else locate(x*scale,y*scale+d.y*(1-scale),z*scale+radius*(1-scale));
      // The beak follows the derivative of the flight path. Bank into
      // turns, relaxing through a straightaway, and pitch up on the climb.
      const dx=lead*arm*cos,dz=-depth*sin;
      const speed2=dx*dx+dz*dz;
      const slope=climb?.074*Math.cos(phase+.34*i):arc?-.0656*Math.sin(phase*1.6+.627*j)
        :weaving?.09944*Math.cos(4.52*phase+.41*j):.044*Math.cos(bend);
      const nose=MathUtils.clamp((h*slope+(high?0:pitch*dz))/Math.sqrt(speed2),-.38,.38);
      const turnRate=arm*depth/speed2;
      const roll=-lead*.62*turnRate/(.73+turnRate)+.053*Math.sin(bend+.28*i)+.061*wind;
      const heading=yaw+Math.atan2(-dz,dx);
      actor.rotation.set(roll,heading,.68*nose+.022*flap*down,'YZX');
      commit(flock,i,birdSize*scale*(escort?.88:high?1.52:1)*(.997-.049*step));
      joints.setXYZW(i,Math.cos(elbow),Math.sin(elbow),Math.cos(wrist),Math.sin(wrist));
    }
    joints.needsUpdate=flock.instanceMatrix.needsUpdate=true;
  };
  const floats=(t:number,wind:number)=>{
    const {float,phase}=plan;
    const a=t*.35+phase*tau;
    let size=h*.076;
    const wingRoom=MathUtils.smoothstep(aspect,.67,1.4);
    let x=side*width*(.249+.041*Math.sin(a)+.162*wingRoom),z=.191*length;
    let y=h*(.213+.027*Math.cos(.61*a));
    let heading=yaw,roll=.094*Math.cos(.89*a),nose=.133*Math.sin(a);
    if(float==='balloon'){
      x=width*side*(.235+.113*Math.sin(.132*t+phase*tau)+.15*wingRoom);
      z=.143*length+h*.039*Math.cos(.18*t);
      y=h*(.156+.051*Math.cos(.17*t+phase));
      // A buoyant envelope resists rapid roll. The heavier basket
      // keeps a little momentum as the breeze subsides.
      const lag=airCurrent(t-.91,phase*tau);
      x+=width*.019*lag;
      y+=h*.009*wind;
      heading+=phase*tau+.073*t+.227*lag;
      roll=.048*lag;
      nose=-side*(.031*lag+.092*(wind-lag));
      size=h*.095;
    }else if(float==='glider'||float==='biplane'){
      const orbit=t*(float==='glider'?.139:.187)+.56+phase*.2;
      const track=.42+.183*wingRoom;
      x=side*track*width*Math.sin(orbit);
      z=.189*length+width*.095*Math.cos(orbit);
      y=h*(.193+.052*Math.sin(1.24*orbit));
      if(float==='glider'){
        y+=h*.024*wind;
        heading+=side*.51*Math.sin(orbit)+.147*wind;
        nose+=side*.118*wind;
      }
      else{
        const dx=track*side*Math.cos(orbit),dz=-.095*Math.sin(orbit);
        const curvature=track*.095/(dx*dx+dz*dz);
        heading+=Math.atan2(-dz,dx);
        roll=-side*.71*curvature/(1+curvature);
        nose=.097*Math.cos(1.24*orbit);
      }
      size=h*(float==='glider'?.094:.106);
    }else if(float==='carp'){
      heading+=side*.37+.17*Math.sin(a)+wind*.21;
      y+=h*.022*wind;
      size=h*.082;
    }else{
      x+=side*width*.026*wind;
      y+=h*.027*wind;
      roll-=.119*wind;
      heading+=side*(.122+.23*wind);
      nose+=side*.202*airCurrent(t-.52,phase*tau);
    }
    const scale=Math.min(1,(float==='balloon'?29:18)/h);
    locate(x*scale,(y+z*pitch)*scale+d.y*(1-scale),z*scale+radius*(1-scale));
    actor.rotation.set(roll,heading,nose,'YZX');
    commit(prop,0,size*scale*(grouped?.76:1));
    prop.instanceMatrix.needsUpdate=true;
  };
  // Wake geometry is part of the hull draw. Store the actual water height,
  // relative hull speed and the sign of the bend for a level, curved wake.
  const waterline=(height:number,rx:number,rz:number,angle:number)=>{
    const dx=rx*Math.cos(angle),dz=rz*Math.sin(angle);
    const velocity=Math.sqrt(dx*dx+dz*dz);
    wake.setXYZW(0,height,velocity/Math.max(rx,rz),rx*rz/(velocity*velocity+rx*rz),plan.phase*tau);
    wake.needsUpdate=true;
  };
  const cruise=(t:number)=>{
    const local=plan.cruise;
    if(local){
      const a=t*.145+plan.phase;
      const x=local.x+local.rx*Math.sin(a),z=local.z+local.rz*Math.cos(a);
      const wx=cx+x*Math.cos(turn)+z*Math.sin(turn),wz=cz+z*Math.cos(turn)-x*Math.sin(turn);
      const y=ground(wx,wz);
      waterline(y,local.rx,local.rz,a);
      actor.position.set(wx,y+local.scale*(.03+.012*Math.sin(t*1.67)),wz);
      actor.rotation.set(.032*Math.sin(1.3*t),turn+Math.atan2(local.rz*Math.sin(a),local.rx*Math.cos(a)),.015*Math.cos(t),'YZX');
      commit(prop,0,local.scale);
      prop.instanceMatrix.needsUpdate=true;
    }else if(channel){
      const [ax,az,bx,bz]=channel.path;
      const dx=(bx-ax)/2,dz=(bz-az)/2,r=Math.hypot(dx,dz);
      // Travel along the channel at hull speed. Ease small craft through
      // the turn instead of whipping them through a full circuit in 2 s.
      const rate=grouped?Math.min(.264,(.36+channel.size*.93)/r):1.84/r;
      const a=t*rate+(channel.start??-.62);
      const x=(ax+bx)*.5+dx*Math.sin(a)-channel.beam*dz/r*Math.cos(a);
      const z=(az+bz)*.5+dz*Math.sin(a)+channel.beam*dx/r*Math.cos(a);
      const heading=Math.atan2(-dz,dx)+Math.atan2(channel.beam*Math.sin(a),r*Math.cos(a));
      const y=ground(x,z);
      waterline(y,r,channel.beam,a);
      actor.position.set(x,y+channel.size*((channel.hull==='raft'?.004:.03)+.01*Math.sin(1.66*t)),z);
      actor.rotation.set(.04*Math.cos(1.2*t),heading,.011*Math.cos(t),'YZX');
      commit(boat,0,channel.size);
      boat.instanceMatrix.needsUpdate=true;
    }
  };
  return (t:number)=>{
    const wind=airCurrent(t,plan.phase*tau);
    flight(t,wind);
    if(special)special(t,wind);
    else if(!plan.cruise)floats(t,wind);
    if(plan.cruise||channel)cruise(t);
    return wind;
  };
}
