'use client';

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from '../city-shaders';
import { DistrictModel, gold, signs, type V } from '../landmarks/district-kit';

// Local +X is the bow. Both launches share this single indexed mesh.
export function paintedBarge() {
  const m = new DistrictModel();
  const wood = 0x66271d, coral = 0xc23821, tile = 0x305269, brass = 0xffb846;
  const stations = [
    // x, half-beam, sheer
    [-1.19,.18,.25],[-1.03,.275,.203],[-.74,.332,.175],[.55,.332,.175],
    [.81,.295,.189],[1.045,.196,.226],[1.245,.022,.315],
  ];
  const hull = stations.map(([x,w,y]): V[] => [
    [x,-.07,-w*.57],[x,.048,-w*.86],[x,y,-w],[x,y,w],[x,.048,w*.86],[x,-.07,w*.57],
  ]);
  m.surface(hull,0x653127);
  for (const end of [hull[0],hull[hull.length-1]]) {
    m.surface([[end[0],end[5]],[end[1],end[4]],[end[2],end[3]]],wood,0,false);
  }
  for (const s of signs) {
    m.surface(stations.map(([x,w,y]): V[] => [
      [x,y-.047,s*(w-.008)],[x,y-.006,s*(w+.004)],
    ]),coral,0,false);
    // Continuous brass gunwale and a low balustrade around the open decks.
    for (let i=1;i<stations.length;i++) {
      const [a,b,h] = stations[i-1], [x,w,y] = stations[i];
      m.beam([a,h,s*b],[x,y,s*w],.012,brass,10);
      if (a < -.72 || x > .7) {
        m.beam([a,h+.098,s*b],[x,y+.098,s*w],.008,coral);
        m.beam([x,y,s*w],[x,y+.108,s*w],.009,wood);
        m.orb(x,y+.111,s*w,.013,.013,gold,10,5,2);
      }
    }
  }
  m.box(-.054,.166,0,1.52,.083,.546,wood);
  m.box(-.054,.249,0,1.44,.297,.47,0xffba65,3);
  for (const s of signs) {
    const side = .254*s;
    for (let i=-3;i<=3;i++) {
      const x=-.054+i*.24;
      m.box(x,.207,side,.022,.38,.037,coral);
      m.box(x,.532,side,.072,.026,.061,0x328b86);
      m.box(x,.555,side,.106,.021,.092,brass,10);
      if (i===3) continue;
      // Pierced timber transom and central stile on each illuminated bay.
      m.box(x+.12,.238,.239*s,.009,.265,.012,wood);
      for (const d of signs) {
        m.beam([x+.12,.49,.241*s],[x+.12+d*.05,.441,.241*s],.005,wood);
        m.beam([x+.12+d*.05,.441,.241*s],[x+.12+d*.1,.49,.241*s],.005,wood);
      }
    }
    m.box(-.054,.41,side,1.46,.014,.023,wood);
    m.box(-.054,.503,side,1.46,.03,.043,wood);
    m.box(-.054,.563,side,1.58,.044,.089,coral);
    for (let j=-1;j<=1;j++) m.box(-.054+s*.729,.238,j*.126,.021,.322,.017,wood);
    // Paper lanterns hang clear of the cabin, with gold caps and silk tassels.
    for (let i=-2;i<=2;i++) {
      const x=-.054+i*.392, z=s*.327, y=.465+.05*(i/2)**4;
      m.beam([x,y-.117,z],[x,.618,z],.004,coral);
      m.orb(x,y,z,.053,.067,0xff4113,1,8,5);
      for (const t of signs) m.box(x,y+t*.063,z,.047,.009,.047,brass,10);
      m.lathe(x,z,[[y-.076,.009],[y-.124,.015]],coral,0,5);
    }
  }
  m.roof(-.054,.593,0,1.856,.717,.191,tile,.293,16);
  m.crest(-.054,.77,0,1.32,.126,0x9d4927);
  return m.finish();
}

const bargeVertex = /* glsl */`
attribute vec4 ink;
varying vec4 paint;
varying vec3 world, local;
void main(){
  local=position;
  paint=vec4(pow(ink.rgb/255.,vec3(2.2)),ink.w);
  vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const bargeFragment = /* glsl */`
${commonUniformsGLSL}
varying vec4 paint;
varying vec3 world, local;
void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  float sun=max(0.,dot(n,uSunDir))*uSunI;
  float lit=max(uLit,uDusk*.86);
  vec3 fill=mix(vec3(.33,.37,.43),vec3(.097,.136,.232),uNight);
  vec3 col=paint.rgb*(fill*(.72+.28*n.y)+sun*uSunColor);
  float k=floor(paint.w+.5);
  if(k==1.) {
    float core=pow(abs(dot(normalize(cameraPosition-world),n)),2.);
    col+=mix(vec3(.45,.021,.004),vec3(2.35,.51,.048),core)*(.37+.89*lit);
  } else if(k==2.) {
    float ribs=cos((local.x+.054)*148.);
    col+=vec3(.037,.052,.065)*(.72+.28*ribs)*(.48+.52*max(0.,n.y));
  } else if(k==3.) {
    float pane=.86+.14*cos(floor((local.x+.054)/.24)*3.73);
    col+=vec3(1.48,.59,.117)*(.28+.94*lit)*pane*(1.25-local.y);
  } else if(k==10.) {
    col+=vec3(1.,.46,.099)*(.19+.78*lit);
  } else {
    col+=vec3(.154,.037,.007)*lit*smoothstep(.0,.28,local.y);
  }
  gl_FragColor=vec4(finishColor(cityAir(col,world,distance(cameraPosition,world))),1.);
}`;

const waterVertex = /* glsl */`
varying vec2 p,channel;
varying vec3 ray;
void main(){
  vec4 site=instanceMatrix*vec4(position,1.);
  vec4 w=modelMatrix*site;
  p=position.xz;
  channel=site.xz;
  // Transform the incident ray back to the wake's axes. The instance scale
  // is uniform, so it cancels when computing the XZ/Y slope.
  ray=(w.xyz-cameraPosition)*mat3(modelMatrix*instanceMatrix);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const waterFragment = /* glsl */`
${commonUniformsGLSL}
uniform float voyage;
varying vec2 p,channel;
varying vec3 ray;
void main(){
  if(abs(channel.y)>3.46) discard;
  float light=max(uLit,uDusk*.86);
  float ripple=noise(channel*vec2(5.,23.)+voyage*vec2(.82,-1.23))-.5;
  float wave=sin(56.*p.y+5.*ripple+voyage*1.21);
  // Trace the reflected ray to the height of the amber cabin windows.
  // Broken light has the boat's actual bearing, including on the bends.
  vec2 slope=ray.xz/max(.01,abs(ray.y));
  slope*=min(1.,4.1/max(.001,length(slope)));
  vec2 q=p+slope*(.395+.22*ripple)+vec2(.123*ripple,.045*wave);
  vec2 box=abs(q+vec2(.054,0.))-vec2(.735,.263)-abs(slope)*.146;
  float reflection=1.-smoothstep(-.09,.15,max(box.x,box.y));
  float streak=.63+.24*wave+.13*cos(26.*q.x);
  float amber=reflection*streak*(.14+.77*light);
  float shade=1.-smoothstep(.87,1.41,length(p*vec2(.94,2.87)));
  // Diverging wave trains from the bow, clipped at the stern as they decay.
  float aft=1.18-p.x;
  float taper=smoothstep(0.,.48,aft)*(1.-smoothstep(1.5,5.3,aft));
  float edge=abs(p.y)-(.05+aft*.242+.032*ripple);
  float fringe=exp(-abs(edge)*13.)*(.62+.38*cos(50.*edge+wave));
  float foam=exp(-abs(p.y)*5.)*smoothstep(2.28,2.78,aft)*(.55+.43*wave);
  float wake=taper*(fringe*.61+foam*.44);
  float alpha=max(max(amber,shade*.81),wake);
  if(alpha<.01) discard;
  vec3 tint=(vec3(.008,.018,.035)*shade+vec3(1.06,.322,.044)*amber
            +mix(vec3(.43,.65,.71),vec3(.14,.28,.42),uNight)*wake)/alpha;
  gl_FragColor=vec4(finishColor(tint),alpha);
}`;

// The two straight reaches use z=1.05 and z=-1.35 under Wende Bridge.
// The boats share an oval so neither crosses the other nor respawns in view.
const reach=15, radius=1.2, half=reach*2+Math.PI*radius;
function placeBoat(obj: THREE.Object3D, distance: number, size: number) {
  const leg=distance%half, back=distance%(half*2)>=half;
  const turn=Math.max(0,leg-reach*2)/radius, side=back?-1:1;
  obj.position.set(side*(Math.min(leg,reach*2)-reach+radius*Math.sin(turn)),.006,side*radius*Math.cos(turn)-.15);
  obj.rotation.set(0,turn+(back?Math.PI:0),0,'YXZ');
  obj.scale.setScalar(size);
  obj.updateMatrix();
}

export function QinhuaiBoats({ u, paused }: { u: Light; paused: boolean }) {
  const fleet=useMemo(()=>{
    const uniforms={...u,voyage:{value:0}};
    const boats=new THREE.InstancedMesh(paintedBarge(),new THREE.ShaderMaterial({
      uniforms,vertexShader:bargeVertex,fragmentShader:bargeFragment,side:THREE.DoubleSide,
    }),2);
    const wakes=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,5).rotateX(-Math.PI/2).translate(-.42,0,0),new THREE.ShaderMaterial({
      uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,transparent:true,depthWrite:false,
    }),2);
    const obj=new THREE.Object3D();
    for (const mesh of [boats,wakes]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),22);
    }
    function update(t:number) {
      uniforms.voyage.value=t;
      for(let i=0;i<2;i++) {
        placeBoat(obj,(i?half+reach+4.37:reach+.5)+t*.189,i?.74:1);
        wakes.setMatrixAt(i,obj.matrix);
        obj.position.y=.009*Math.sin(t*1.39+i*3);
        obj.rotation.x=.015*Math.sin(t*1.09+i*2);
        obj.rotation.z=.008*Math.sin(t*1.64+i*5);
        obj.updateMatrix();
        boats.setMatrixAt(i,obj.matrix);
      }
      boats.instanceMatrix.needsUpdate=wakes.instanceMatrix.needsUpdate=true;
    }
    update(0);
    return { boats,wakes,update,uniforms };
  },[u]);
  useEffect(()=>()=>{
    for(const mesh of [fleet.boats,fleet.wakes]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  },[fleet]);
  useFrame((_,dt)=>{
    if(!paused) fleet.update(fleet.uniforms.voyage.value+Math.min(.1,dt));
  });
  return <><primitive object={fleet.boats}/><primitive object={fleet.wakes}/></>;
}
