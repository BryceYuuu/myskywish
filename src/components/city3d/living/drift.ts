import {Object3D,type InstancedMesh} from 'three';
import type {Passage} from './itineraries';

const tau=2*Math.PI;

/** Keep each object inside its own volume in city space. Nothing in this
 * path reads the live camera, so the shapes shrink with distance. */
export function drift(plan:Passage,mesh:InstancedMesh,h:number,width:number,length:number,radius:number,
  yaw:number,rise:number,locate:(x:number,y:number,z:number)=>void,actor:Object3D){
  const {float,side,phase}=plan;
  const insect=float==='butterfly'||float==='bee'||float==='dragonfly'||float==='firefly';
  const leaf=float==='maple'||float==='petal';
  const near=leaf||insect||float==='bat';
  const scale=Math.min(1,(near?5:float==='airship'?26:14)/h);
  const onAxis=rise/radius;
  const joints=mesh.geometry.getAttribute('joints');
  const offset=phase*tau;
  const lit=float==='firefly',bat=float==='bat';
  const flyCycle=bat?4.1:float==='origami'?1.54:float==='bee'?10:float==='butterfly'?3.2:7.2;
  const wall=Math.max(0,Math.min(1,(width/h-.52)*2.1));
  return (t:number,wind:number)=>{
    for(let i=0;i<mesh.count;i++){
      const seed=(.618033989*i+phase)%1,angle=tau*seed;
      const a=t*.49+angle;
      let u=0,v=0,z=0;
      let roll=0,heading=yaw,bank=0;
      let size=.052;
      let edge=1;
      if(leaf||float==='skyLantern'){
        const travel=(seed+t*(leaf?.136:.067))%1;
        edge=Math.min(1,travel*7,(1-travel)*7);
        edge=edge*edge*(3-2*edge);
        const band=Math.sin(i*2.14+offset);
        // Fall and pitch accelerate differently across a gust.
        u=.29*band+.058*side*wind+.061*Math.cos(1.57*a)+.037*Math.sin(1.37*t+angle);
        v=leaf?.254-.491*travel+.022*Math.sin(a)+.021*wind:-.16+.458*travel;
        z=.213+.073*Math.cos(angle);
        if(leaf){
          roll=1.45*Math.cos(1.38*a)+.42*wind;
          bank=a*1.84;
          heading+=a*2.25;
          size=(float==='maple'?.024:.017)*(.69+.57*seed);
        }else{
          u*=.92;heading+=.132*t+.21*wind;bank=.073*Math.sin(.8*a)-.071*side*wind;
          size=.043+.017*seed;
        }
      }else if(insect||bat||float==='origami'){
        const glide=t*(bat?.68:float==='origami'?.394:lit?.232:.558);
        const flank=(i%2===0?side:-side);
        const arc=glide+angle;
        const dip=lit?.068:bat?.046:.032;
        u=flank*(.226+.151*wall)+.103*Math.cos(arc*.81)+.039*Math.sin(2.93*arc);
        v=(lit?-.083:bat?.181:float==='origami'?.172:.113)+dip*Math.sin(2.16*arc)+.087*Math.cos(angle);
        if(lit){u=.315*Math.cos(arc)+.081*Math.sin(arc*2.43);v-=.084*seed}
        if(float==='dragonfly')u+=.058*Math.tanh(3*Math.sin(3.24*arc));
        z=.245+.048*Math.sin(arc*.77);
        roll=.25*Math.cos(2.41*arc);
        heading+=.431*Math.sin(arc*.76);
        bank=-.38*Math.cos(1.15*arc);
        u+=side*.018*wind;
        bank+=.11*wind;
        const beat=flyCycle*t*tau*(.93+.12*seed)+angle+.37*wind;
        const flap=(bat?.87:float==='origami'?.42:1.11)*Math.sin(beat);
        joints.setXYZW(i,Math.cos(flap),Math.sin(flap),Math.sin(3.1*t+angle),0);
        size=(lit?.021:bat?.036:float==='origami'?.06:float==='bee'?.042:.05)*(.72+.36*seed);
      }else if(float==='airship'||float==='plane'){
        const jet=float==='plane';
        const turn=(jet?.39:.108)*t+.42+phase*.279-.149*i;
        const travel=side*((jet?.516:.439)+.18*wall);
        u=travel*Math.sin(turn);
        v=.193+.022*i+.042*Math.cos(turn*1.84+offset);
        z=.11+.12*Math.cos(turn);
        const dx=travel*width*Math.cos(turn),dz=-.12*length*Math.sin(turn);
        heading+=Math.atan2(-dz,dx);
        const curvature=.12*length*travel*width/(dx*dx+dz*dz);
        roll=jet?-.81*curvature/(1+Math.abs(curvature)):.028*Math.sin(2*turn);
        v+=.014*wind;
        bank=(jet?.116:.041)*Math.sin(1.84*turn)+.033*wind;
        size=jet?.052:.079;
      }else{
        u=side*(.253+.092*wall+.05*Math.sin(a));
        v=.191+.061*Math.cos(.87*a);
        z=.166+.037*Math.sin(1.32*a);
        roll=.136*Math.cos(a);
        heading+=.233*Math.sin(a)+.188*wind;
        u+=side*.028*wind;
        v+=.011*wind;
        bank=float==='rosette'?angle+t*2.52+.37*Math.sin(a):float==='star'?angle+.64*t:.147*Math.cos(a);
        size=float==='ribbon'?.074:.064;
      }
      const local=length*z;
      locate(u*width*scale,(h*v+onAxis*local)*scale+rise*(1-scale),local*scale+radius*(1-scale));
      actor.scale.setScalar(h*scale*size*Math.max(.001,edge));
      actor.rotation.set(roll,heading,bank,'YZX');
      actor.updateMatrix();
      mesh.setMatrixAt(i,actor.matrix);
    }
    if(insect||bat||float==='origami')joints.needsUpdate=true;
    mesh.instanceMatrix.needsUpdate=true;
  };
}
