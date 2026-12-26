'use client';
import {windowGlassGLSL} from '../window-glass';
import {LakeTrees} from '../west-lake-trees';
import {castMask} from '../city-shadows';
import {winterDisplayName} from '../city-startup';
import { finishesGLSL } from './finishes';
import {waterfrontMask} from '../huangpu-reflection';
import { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { commonUniformsGLSL } from '../city-shaders';
import { cityHash } from '../city-data';
import { causewayX } from '../west-lake';
import { hangzhouShots } from '../hangzhou-views';
import { leifeng, leifengY } from '../leifeng';
import { holidayLights, resolveDisplay } from './christmas';
import { buildHangzhouSite, causewayModel } from './hangzhou-model';
import type { SculptProps } from './kit';

const vertexShader = /* glsl */ `
attribute vec4 ink;
uniform float uDetailScale;
varying vec3 world;
varying vec3 local;
varying vec4 pigment;
void main(){
  // Preserve the spacing of the original window lattice and tile courses.
  vec3 origin=vec3(0.,${leifeng.plinth},0.);
  local=(position-origin)/uDetailScale+origin;
  // The small tree envelopes are only used by shadowMaterial.
  if(ink.a>=32.) { gl_Position=vec4(2.,2.,2.,1.); return; }
  // The tower, stairs, lights and shadow all share the same world dimensions.
  world=(modelMatrix*vec4(position,1.)).xyz;
  pigment=vec4(pow(ink.rgb/255.,vec3(2.2)),mod(ink.a,16.));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragmentShader = /* glsl */ `
${commonUniformsGLSL}
${finishesGLSL}
${windowGlassGLSL}
varying vec3 world;
varying vec3 local;
varying vec4 pigment;

void main(){
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 v=normalize(cameraPosition-world);
  float dist=distance(cameraPosition,world);
  float t=uTime;
  float kind=floor(pigment.a+.5);
  float lit=max(uLit,uDusk*.85);
  float sun=max(dot(n,uSunDir),0.);
  float rim=pow(1.-max(dot(n,v),0.),3.);
  vec3 base=pigment.rgb;
  vec3 sky=mix(uHorizon,uZenith,.5+.5*n.y);
  float fill=.5+.5*dot(n,normalize(vec3(.7,.8,1.)));
  vec3 col=base*(mix(uAmbBottom,uAmbTop,.5+.5*n.y)+uSunColor*uSunI*sun*.91+vec3(.042,.068,.12)*fill);
  vec3 gold=vec3(1.,.32,.044);
  float phase=.5+.5*sin(local.y*1.38-t*1.35+local.x*.26);
  vec2 face=vec2(abs(n.x)>abs(n.z)?local.z:local.x,local.y);
  vec4 grain=grainAt((abs(n.y)>.6?local.xz:face)*.47);
  if(kind==1.) {
    col+=base*(.74+lit*(1.95+.45*phase)) + gold*.22;
  } else if(kind==2.) {
    float a=atan(local.x,local.z);
    float grating=smoothstep(.13,.24,abs(sin(a*40.)));
    float band=smoothstep(.13,.24,abs(sin(local.y*14.)));
    col=mix(vec3(.08,.014,.006),gold*(.25+lit*(.36+phase*.63))*(.56+.44*fill),grating*band*(1.-.68*lattice(vec2(a*25.465,local.y*5.))));
  } else if(kind==3.) {
    col+=gold*(.09+lit*(.22+.34*phase)) + sky*rim*.43;
  } else if(kind==5.) {
    float rib=.5+.5*cos(atan(local.x,local.z)*136.);
    col=col*.29+vec3(.014,.028,.033)*(.28+.72*fill)*(.5+.5*rib)+gold*lit*.13*max(0.,-n.y);
    col+=base*(.08+.27*fill);
    col+=vec3(.046,.092,.129)*rim*(.4+.6*fill);
    col+=gold*lit*.099*pow(max(0.,dot(n,normalize(vec3(.6,.22,.49)))),4.);
    col=glazedCourses(col,vec2(atan(local.x,local.z)*17.825,length(local.xz)*6.),base,grain.a,sun);
    col+=vec3(.25,.102,.03)*pow(max(0.,dot(normalize(v+uSunDir),n)),9.)*uDusk;
  } else if(kind==6. || kind==7.) {
    vec3 refl=reflect(-v,n);
    float sheen=pow(max(0.,dot(refl,uSunDir)),24.);
    float along=abs(n.x)>abs(n.z)?local.z:local.x;
    vec2 cell=vec2(along*3.2,local.y*2.55);
    vec2 aa=max(fwidth(cell),vec2(.002));
    vec2 id=floor(cell);
    float key=h1(vec2(floor(id.x/3.),id.y));
    float on=smoothstep(.41,.67,key*.76+.24*h1(id));
    float light=mix(on,.34,smoothstep(.26,.87,max(aa.x,aa.y)));
    vec3 image=windowSky(refl,rim,.25,.36,lit);
    vec3 wave=mix(vec3(.035,.19,.38),vec3(.09,.39,.48),.5+.5*sin(t*.64+local.y*.31));
    vec3 metal=base*(.173+.32*sun)+.073*sky;
    vec3 bulb=mix(vec3(1.,.61,.31),vec3(.57,.81,1.),key);
    if(abs(n.y)<.79){
      vec3 panel=glazedBay(cell,aa,roomRay(world,cell,v,n),vec2(.038,.085),
                          metal,image+base*.103,bulb,light*lit,key,1.,lit);
      col=kind==7.?mix(col+gold*(.04+.19*lit),panel,.34):panel+lit*wave*(.14+.19*phase);
    }
    col+=sheen*uSunColor*.55;
  } else {
    col+=base*lit*(.065+.22*fill)*vec3(.65,.62,.69);
  }
  if(kind==0.) {
    float foot=1.-smoothstep(0.,2.,local.y);
    col*=1.-.43*foot;
    col+=gold*lit*exp(-abs(local.x)*.93)*.26*foot;
  }
  if(kind==8.) col+=vec3(.01,.022,.041)*(.8+.2*sin(local.x*2.));
  if(kind==9.) {
    // Staggered stone courses and warm grazing light beneath the bridge parapet.
    vec2 brick=vec2(local.x*1.85,local.y*4.6);
    brick.x+=.5*mod(floor(brick.y),2.);
    float grout=smoothstep(.01,.075,min(fract(brick.x),fract(brick.y)));
    float arch=1.48*sqrt(max(0.,1.-pow(abs(local.x)/3.55,2.)))-.18;
    float height=.4+1.48*max(0.,1.-pow(abs(local.x)/8.5,2.));
    col+=vec3(.13,.16,.19)*lit*(.3+.7*fill);
    col*=mix(.62,1.,grout)*(.78+.22*h1(floor(brick)));
    col+=gold*lit*(.38*exp(-abs(height-local.y)*5.)+.12*exp(-abs(arch-local.y)*6.));
    col*=.37+.63*smoothstep(-.2,.55,local.y);
  }
  if(kind==10.) col=base*(vec3(.17,.156,.135)+uSunColor*(.24+sun*.5))*mix(1.,.21,uNight)+gold*.13*lit;
  if(kind==0. && base.r>.55) col*=.42+.27*sun;
  if(kind==2.) col+=gold*lit*.18;
  if(kind==9. || kind==10.) col*=1.+.67*grain.r;
  if(kind==0.) col*=1.+.58*grain.g;
  if(kind==3. || kind==6. || kind==7.) col*=1.+.29*grain.b;
  col+=base*lanternLight(world,n)*.12;
  gl_FragColor=vec4(finishColor(cityAir(col,world,dist)),1.);
}`;

function sparks(terrain:SculptProps['terrain']) {
  const pos:number[]=[],glow:number[]=[];
  const light=(x:number,y:number,z:number,size:number)=>{pos.push(x,y,z);glow.push(size);};
  for (const i of [0,3]){
    const site=hangzhouShots[i], base=terrain.at(site.x,site.z);
    const scale=i===0?leifeng.scale:1;
    const towerLight=(x:number,y:number,z:number,size:number)=>
      light(site.x+x*scale,base+(i===0?leifengY(y):y),site.z+z*scale,size);
    const count=i===0?5:13;
    let y=1.64;
    for(let level=0;level<count;level++) {
      const f=level/(count-1), h=(i===0?1.38:.63)*(1-.14*f);
      const r=(i===0?2.15:2.02)*(1-.41*f);
      for(let j=0;j<8;j++){
        const a=(j+.5)*Math.PI/4;
        towerLight(Math.cos(a)*r*1.06,y+h*.51,Math.sin(a)*r*1.06,1.65);
      }
      y+=1.14*h;
    }
    for(const sign of [-1,1])for(let j=0;j<5;j++)
      towerLight(sign*1.33,1.1+j*.29,7.45-j*1.04,.77);
  }
  for (const x of [-104.2,-88.2]) for(const z of [-76.1,-78.7])light(x,2.5,z,1.4);
  for(const [x,z] of [[-142,136],[-133.5,145.5],[-150.5,146.5]])light(x,1.65,z,2.05);
  for (let z=-14;z<=231;z+=7) light(causewayX(z),2.52,z,3);
  for (const site of hangzhouShots.slice(0,4)) for(let i=0;i<104;i++){
    const a=i*2.39996, r=4+cityHash(i*8.1)*13;
    glow.push(0); pos.push(site.x+Math.cos(a)*r, .65+cityHash(i*7.3)*9,site.z+Math.sin(a)*r);
  }
  return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pos,3)).setAttribute('glow',new THREE.Float32BufferAttribute(glow,1));
}

export default function Hangzhou({terrain,u,season}: SculptProps) {
  const models=useMemo(()=>hangzhouShots.map((_,i)=>buildHangzhouSite(i)),[]);
  useEffect(()=>{u.uShadowReady.value=0;},[u,models]);
  const {dike,decorations}=useMemo(()=>{
    const model=causewayModel(),display=resolveDisplay('cn-hangzhou',season);
    const decorations=display && holidayLights(model,u,display);
    return {dike:model.finish(),decorations};
  },[u,season]);
  useEffect(()=>()=>{dike.dispose();decorations?.geometry.dispose();decorations?.material.dispose();},[dike,decorations]);
  const plantings=useMemo(()=>{
    const trees=[...dike.trees], willows:number[]=[];
    // Convert the local site coordinates once for two shared draws across the lake.
    models.forEach((site,i)=>{
      const {x,z}=hangzhouShots[i],y=terrain.at(x,z);
      function append(source:Float32Array,out:number[]){
        for(let j=0;j<source.length;j+=4)out.push(x+source[j],y+source[j+1],z+source[j+2],source[j+3]);
      }
      append(site.trees,trees);
      append(site.willows,willows);
    });
    return {trees:new Float32Array(trees),willows:new Float32Array(willows)};
  },[models,terrain,dike]);
  const motes=useMemo(()=>sparks(terrain),[terrain]);
  const uniforms=u;
  const [material,leifengMaterial]=useMemo(()=>[1,leifeng.scale].map(value=>new THREE.ShaderMaterial({
    uniforms:{...uniforms,uDetailScale:{value}},vertexShader,fragmentShader,side:THREE.DoubleSide,
  })),[uniforms]);
  const fire=useMemo(()=>new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime,uNight,uDusk;
      attribute float glow;
      varying float alpha, haze;
      void main(){
        vec3 p=position;
        float t=uTime, a=p.x*81.11;
        haze=glow;
        if(glow<.01){p.x+=.67*sin(t*.54+a); p.y+=.52*cos(t*.61+a); p.z+=.62*sin(t*.38-a); }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(240./max(1.,-mv.z),2.,26.);
        if (glow>.01) {
          gl_Position.z-=.001*gl_Position.w;
          gl_PointSize=clamp(2300.*glow/max(1.,-mv.z),1.,210.);
        }
        alpha=(.52+.48*sin(a*3.+t*1.85))*max(uNight,uDusk)*(1.-smoothstep(45.,190.,-mv.z));
        if (glow>.01) alpha=.074*(1.+.2*sin(t*1.3+p.y))*max(uNight,uDusk)*(1.-smoothstep(110.,490.,-mv.z));
        if (glow>2.9) {
          gl_PointSize=clamp(4300./max(1.,-mv.z),1.,34.);
          alpha=(uNight+.6*uDusk)*smoothstep(35.,160.,-mv.z);
        }
      }`,
    fragmentShader:`
      varying float alpha, haze;
      void main(){
        float d=length(gl_PointCoord-.5);
        if (haze>2.9){gl_FragColor=vec4(1.,.49,.11,alpha*(.19*exp(-d*d*20.)+exp(-d*d*155.)));return;}
        if (haze>.01){gl_FragColor=vec4(1.,.41,.075,alpha*exp(-d*d*17.));return;}
        gl_FragColor=vec4(1.,.67,.2,alpha*(exp(-d*d*18.)*.48+exp(-d*d*180.)));
      }`,
  }),[uniforms]);
  useEffect(()=>()=>{models.forEach(g=>g.dispose());motes.dispose();material.dispose();leifengMaterial.dispose();fire.dispose();},[models,motes,material,leifengMaterial,fire]);
  return <group dispose={null}>
    {models.map((geometry,i)=>{
      const {x,z}=hangzhouShots[i];
      return <mesh layers-mask={waterfrontMask|castMask} key={i} position={[x,terrain.at(x,z),z]} geometry={geometry} material={i===0?leifengMaterial:material}/>;
    })}
    <mesh layers-mask={waterfrontMask|castMask} geometry={dike} material={material}/>
    <LakeTrees locations={plantings.trees} layerMask={waterfrontMask} u={u}/>
    <LakeTrees locations={plantings.willows} layerMask={waterfrontMask} species="willow" u={u}/>
    {decorations && <points name={winterDisplayName('cn-hangzhou')} layers-mask={waterfrontMask} geometry={decorations.geometry} material={decorations.material}/>}
    <points geometry={motes} material={fire}/>
  </group>;
}
