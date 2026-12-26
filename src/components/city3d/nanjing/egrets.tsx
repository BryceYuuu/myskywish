'use client';

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from '../city-shaders';
import { Model, type V } from '../landmarks/model';

const tau = 2 * Math.PI;
const pearl = 0xfffcf0, silver = 0xdce7ed, shade = 0xb6c8db;
const shoulder = .022, wrist = .211, wing = 1;

// Successive oval sections along the spine. The neck's sections turn with
// the spine, including where the bird folds its neck back over the keel.
function plumage(m: Model, stations: [number, number, number, number][], sides: number) {
  let previous: number[] | undefined;
  for (const [i, [x,y,ry,rz]] of stations.entries()) {
    const a=stations[Math.max(0,i-1)], b=stations[Math.min(stations.length-1,i+1)];
    const axis=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const ring=Array.from({length:sides},(_,j)=>{
      const angle=tau*j/sides, h=Math.cos(angle)*ry;
      return m.point([x-h*Math.sin(axis),y+h*Math.cos(axis),rz*Math.sin(angle)],
        h>0 ? pearl : silver,0);
    });
    if (previous) m.join(previous,ring);
    previous=ring;
  }
}

// Lenticular sections: each feather has its own camber, shaft and tapered tip.
// All vertices are rigged on the same continuous span, even at the wrist.
function quill(m: Model, side: number, x: number, z: number, dx: number, dz: number, w: number) {
  const length=Math.hypot(dx,dz);
  const vertex=(t:number,lateral:number,lift:number,paint:number)=>{
    const distance=z+dz*t-dx*lateral/length;
    const curl=.011*(distance/wrist)**2;
    return m.point([x+dx*t+dz*lateral/length, .016+lift-.016*t+.012*t*(1-t)-curl*.36,
      side*distance],paint,wing);
  };
  const section=(t:number,width:number)=>[
    vertex(t,-width,0,silver),vertex(t,0,.0048,pearl),
    vertex(t,width,0,shade),vertex(t,0,-.003,silver),
  ];
  const base=section(0,w*.56), mid=section(.44,w), end=section(.85,w*.68);
  const tip=vertex(1,0,-.001,pearl);
  m.join(base,mid); m.join(mid,end);
  for (let j=0;j<4;j++) m.ids.push(end[j],tip,end[(j+1)%4]);
}

function buildWing(m: Model, side:number) {
  const sections: V[][]=[];
  // Sweep the elbow aft, then carry the wrist forward. The leading edge
  // rounds into the upper coverts and the trailing edges overlap the quills.
  for (const [z,x,chord,thickness] of [
    [.012,.062,.131,.024],[.068,.053,.135,.022],[.122,.045,.136,.019],
    [.174,.07,.132,.014],[wrist,.079,.105,.012],[.273,.063,.085,.008],
    [.331,.039,.048,.005],[.363,.012,.012,.002],
  ]) {
    sections.push([[0,0],[.19,.89],[.43,1],[.78,.64],[1,0],[.51,-.46],[.14,-.51]]
      .map(([u,v]): V=>[x-u*chord,.022+v*thickness-.011*u,side*z]));
  }
  m.surface(sections,pearl,wing);
  for(let j=0;j<7;j++) {
    const f=j/6;
    quill(m,side,-.037+.051*f,.041+.151*f,-.098-.024*f,.009+.055*f,.018);
  }
  for(let j=0;j<9;j++) {
    const f=j/8;
    quill(m,side,.013+.027*Math.sin(Math.PI*f),.202+.087*f,
      -.131+.153*f,.071+.079*f+.032*Math.sin(Math.PI*f),.019);
  }
}

/** One shared mesh, with +X pointing in the direction of travel. */
export function egretGeometry() {
  const m=new Model();
  plumage(m,[
    [-.163,.012,.004,.009],[-.106,.004,.021,.026],[-.044,0,.039,.037],
    [.017,0,.044,.041],[.061,.001,.038,.034],[.093,-.003,.021,.02],[.101,.004,.008,.007],
  ],10);
  plumage(m,[
    [.058,-.006,.03,.024],[.095,.002,.023,.02],[.11,.024,.018,.017],
    [.094,.05,.014,.013],[.105,.068,.014,.014],[.135,.073,.019,.018],
    [.155,.073,.014,.014],[.164,.071,.006,.008],
  ],8);
  const amber=0xf4a328, ink=0x25394a;
  // Deep upper mandible, narrower lower edge and dark pointed tip.
  m.beam([.152,.073,0],[.252,.066,0],.009,amber,0,.003);
  m.beam([.252,.066,0],[.282,.063,0],.003,0x8c582b,0,.0006);
  m.beam([.156,.066,0],[.261,.063,0],.004,0xbb6920,0,.0007);
  for(const side of [-1,1]) {
    m.orb(.143,.076,side*.016,.0053,.0053,amber,0,6,3);
    m.orb(.144,.077,side*.019,.0033,.0033,ink,0,5,3);
    const joint: V=[-.165,-.024,side*.015], ankle: V=[-.27,-.026,side*.019];
    m.beam([-.04,-.014,side*.014],joint,.0052,ink,0,.0035);
    m.beam(joint,ankle,.0035,ink,0,.0029);
    for(const splay of [-1,0,1])
      m.beam(ankle,[-.304+.008*Math.abs(splay),-.031,side*.022+splay*.008],.0028,0xbd9137,0,.001);
    buildWing(m,side);
  }
  return m.finish();
}

export const EGRET_PERIOD = 22;
const speed=1.96;
export type EgretPose = {
  x:number; y:number; z:number; roll:number; pitch:number; yaw:number;
  size:number; root:number; hand:number;
};

/** The shader rotates at two hinges. Compute all cyclic terms once per bird,
 * and reuse both the transform and its four-float articulation buffer. */
export function egretPose(seconds:number, bird:0|1, out:EgretPose={
  x:0,y:0,z:0,roll:0,pitch:0,yaw:0,size:1,root:0,hand:0,
}) {
  const beat=tau*(seconds-3)*(bird ? 1.51 : 1.36) + (bird ? 3.28 : .95);
  const stroke=THREE.MathUtils.smoothstep(Math.cos((seconds-3)*1.18+bird*.86),-.62,.06);
  const time=seconds-3+.95/speed-bird*.76;
  const x=speed*(time-EGRET_PERIOD*Math.floor(time/EGRET_PERIOD+.5));
  const bridge=(x+6.3)/3.47, lift=2.12*Math.exp(-bridge*bridge);
  const sway=.52*x+bird*1.54;
  out.x=x;
  out.y=2.56+lift+.14*Math.sin(sway)-bird*.17-.022*stroke*Math.sin(beat-.35);
  out.z=1.06+bird*.728+.135*Math.sin(.56*x+bird);
  out.pitch=.36*(.0728*Math.cos(sway)-2*bridge*lift/3.47);
  out.yaw=-.0756*Math.cos(.56*x+bird);
  out.roll=.11*Math.sin(.56*x+bird);
  out.root=.18+.81*stroke*Math.sin(beat);
  out.hand=-.085+1.09*stroke*Math.sin(beat-.78);
  out.size=(bird ? .903 : 1)*(1-THREE.MathUtils.smoothstep(Math.abs(x),18,21.4));
  return out;
}

const featherVertex = /* glsl */`
attribute vec4 ink;
attribute vec4 joints;
varying vec3 pigment;
varying vec3 world;
vec2 hinge(vec2 delta,vec2 cs){
  return vec2(dot(delta,vec2(cs.x,-cs.y)),dot(delta,cs.yx));
}
void main(){
  vec3 p=position;
  if(ink.w>.5){
    float span=abs(p.z);
    const float root=${shoulder}, elbow=${wrist};
    vec2 arm=hinge(vec2(min(span,elbow)-root,span<=elbow?p.y-.02:0.),joints.xy);
    if(span>elbow) arm+=hinge(vec2(span-elbow,p.y-.02),joints.zw);
    p.y=.02+arm.y;
    p.z=sign(p.z)*(root+arm.x);
  }
  mat4 flight=modelMatrix*instanceMatrix;
  // Never fill the screen when the orbit camera passes through the flock.
  p*=smoothstep(1.32,3.7,distance(cameraPosition,flight[3].xyz));
  pigment=pow(ink.rgb/255.,vec3(2.2));
  world=(flight*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const featherFragment = /* glsl */`
${commonUniformsGLSL}
varying vec3 pigment;
varying vec3 world;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 eye=cameraPosition-world;
  float rim=1.-clamp(dot(normalize(eye),n),0.,1.);
  float key=max(0.,dot(n,uSunDir))*uSunI;
  vec3 sky=mix(vec3(.66,.72,.8),vec3(.27,.37,.55),uNight)*(.84+.36*n.y);
  vec3 bounce=vec3(.29,.128,.043)*(.22+uDusk+uLit)*max(0.,-n.y);
  vec3 light=sky+bounce+uSunColor*(.64*key+.31*rim*rim);
  gl_FragColor=vec4(finishColor(cityAir(pigment*light,world,length(eye))),1.);
}`;

export function EgretFlight({u,paused}:{u:Light; paused:boolean}) {
  const flight=useMemo(()=>{
    const shape=egretGeometry();
    const joints=new THREE.InstancedBufferAttribute(new Float32Array(8),4);
    joints.setUsage(THREE.DynamicDrawUsage);
    shape.setAttribute('joints',joints);
    const material=new THREE.ShaderMaterial({
      uniforms:u,vertexShader:featherVertex,fragmentShader:featherFragment,side:THREE.DoubleSide,
    });
    const mesh=new THREE.InstancedMesh(shape,material,2);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,3.4,1.42),22.4);
    const obj=new THREE.Object3D();
    const pose=egretPose(0,0);
    let elapsed=0;
    function step(dt:number){
      elapsed+=dt;
      for(let i=0;i<2;i++){
        egretPose(elapsed,i===0?0:1,pose);
        obj.position.set(pose.x,pose.y,pose.z);
        obj.rotation.set(pose.roll,pose.yaw,pose.pitch,'YZX');
        obj.scale.setScalar(pose.size);
        obj.updateMatrix();
        mesh.setMatrixAt(i,obj.matrix);
        joints.setXYZW(i,Math.cos(pose.root),Math.sin(pose.root),Math.cos(pose.hand),Math.sin(pose.hand));
      }
      mesh.instanceMatrix.needsUpdate=joints.needsUpdate=true;
    }
    step(0);
    return {mesh,step};
  },[u]);
  useEffect(()=>()=>{
    flight.mesh.geometry.dispose();
    flight.mesh.material.dispose();
    flight.mesh.dispose();
  },[flight]);
  useFrame((_,dt)=>{if(!paused)flight.step(Math.min(.1,dt));});
  return paused ? null : <primitive object={flight.mesh}/>;
}
