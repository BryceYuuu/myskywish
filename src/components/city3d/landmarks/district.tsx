'use client';
import {extendDistrict} from './extension';
import {waterTraffic} from './waterside';
import {gardenColors} from './gardens';
import {streetLighting} from './street-lighting';
import {detailElevations} from './elevation';
import {primaryDistrictModel} from './district-preparation';
import {holidayLights,resolveDisplay} from './christmas';
import {castMask} from '../city-shadows';
import {winterDisplayName} from '../city-startup';
import {useMemo,useEffect,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {waterfrontMask} from '../huangpu-reflection';
import {LakeTrees} from '../west-lake-trees';
import {districts,cityBearing} from '../districts';
import type {SculptProps} from './kit';
import {DistrictModel,ferry} from './district-kit';
import {bakeRelief,districtMaterial,type DistrictFinish} from './district-material';

type Route = (time:number,i:number)=>[number,number,number,number];

export function District({cityId,u,terrain,season,build,span,route:line,craft:vessel,finish:facade,surrounds,secondary=false,count:copies=0,scale:size=1,waterfront}:SculptProps & {
  /** Additional hand-detailed precinct at water level. Keep the main district's seasonal decorations there. */
  waterfront?: {x:number;z:number};
  surrounds?:(m:DistrictModel)=>void; secondary?:boolean; build:(m:DistrictModel)=>void; span:number; route?:Route; craft?:()=>THREE.BufferGeometry; finish?:DistrictFinish; count?:number; scale?:number;
}) {
  const primary=districts[cityId]!;
  const traffic=!waterfront && !secondary ? waterTraffic(cityId) : undefined;
  const {route,craft,finish,count,scale}=traffic ?? {route:line,craft:vessel,finish:facade,count:copies,scale:size};
  const config=secondary ? primary.secondary! : primary;
  const [x,z,,,yaw]=waterfront ? [waterfront.x,waterfront.z,0,0,0] : config.site;
  const group=useRef<THREE.Group>(null);
  const batch=useMemo(()=>{
    const bearing=cityBearing(cityId);
    const main=!waterfront && !secondary;
    const model=main ? primaryDistrictModel(cityId,build,surrounds) : new DistrictModel();
    let park:Float32Array|undefined;
    if(main){
      park=extendDistrict(model,cityId,terrain);
    } else {
      build(model);
      surrounds?.(model);
      if(!waterfront)detailElevations(model,config.opening[1],yaw);
    }
    const event=waterfront ? undefined : resolveDisplay(cityId,season);
    const display=secondary ? event?.secondary : event;
    const decorations=display && holidayLights(model,u,display);
    const locations=new Float32Array([...model.trees,...model.willows,...model.blossoms,...(park??[])]);
    const split=model.trees.length, end=split+model.willows.length;
    const trees=locations.subarray(0,split),willows=locations.subarray(split,end),blossoms=locations.subarray(end,end+model.blossoms.length);
    if(park)park=locations.subarray(end+model.blossoms.length);
    const geometry=model.finish(),shadow=bakeRelief(geometry,span,locations,yaw,bearing);
    // Additive lamp halos share one draw call, with no bloom render target.
    const bulbs=new THREE.BufferGeometry();
    bulbs.setAttribute('position',new THREE.Float32BufferAttribute(model.bulbs,3));
    const glow=new THREE.ShaderMaterial({
      uniforms:u,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
      vertexShader:`
        uniform float uLit,uTime;
        varying float power;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(1540./max(1.,-mv.z),2.,87.);
          float flicker=${waterfront ? '.86+.14*sin(position.x*.91+position.z*.65+uTime*1.59)' : '.89+.11*sin(position.z+uTime*1.84)'};
          power=(.09+.83*uLit)*flicker*(1.-smoothstep(105.,270.,-mv.z));
        }`,
      fragmentShader:`
        varying float power;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(1.,.41,.092,power*pow(max(0.,1.-d),3.));
        }`,
    });
    const geometryBoat=route ? craft?.() ?? ferry(config.code===4,config.code===1) : null;
    // Keep landmark animations active under a seasonal surface treatment.
    const surface=finish && display?.finish
      ? {...finish,fragment:finish.fragment+'\n'+display.finish.fragment}
      : finish??display?.finish;
    const street=streetLighting(geometry,model.bulbs,span);
    const material=districtMaterial(u,shadow,span,false,yaw,bearing,surface,street);
    const boatMat=route?districtMaterial(u,shadow,span,true,yaw,bearing):null;
    return {street,frosted:display?.frosted,decorations,bulbs,glow,geometry,trees,willows,blossoms,park,geometryBoat,shadow,material,boatMat};
  },[terrain,build,config,secondary,surrounds,span,u,route,craft,yaw,cityId,finish,season,waterfront]);
  useEffect(()=>{u.uShadowReady.value=0;},[batch,u]);
  useEffect(()=>()=>{
    batch.decorations?.geometry.dispose();
    batch.decorations?.material.dispose();
    batch.bulbs.dispose();batch.glow.dispose();batch.geometry.dispose();batch.geometryBoat?.dispose();batch.shadow.dispose();batch.street.dispose();batch.material.dispose();batch.boatMat?.dispose();},[batch]);
  useFrame(()=>{
    if(!route || !group.current) return;
    group.current.children.forEach((node,i)=>{
      const [px,y,pz,heading]=route(u.uTime.value,i);
      node.position.set(px,y+.024*Math.sin(u.uTime.value*1.8+i),pz);
      node.rotation.y=heading;
    });
  });
  const mask=waterfrontMask;
  return <group position={[x,!waterfront && config.code>=5?terrain.at(x,z):0,z]} rotation-y={yaw}>
    <mesh layers-mask={mask|castMask} material={batch.material} geometry={batch.geometry}/>
    <points layers-mask={mask} geometry={batch.bulbs} material={batch.glow}/>
    {batch.decorations && <points name={secondary ? '' : winterDisplayName(cityId)} layers-mask={mask} geometry={batch.decorations.geometry} material={batch.decorations.material}/>}
    {!!batch.trees.length && <LakeTrees layerMask={mask} locations={batch.trees} colors={finish?.foliage} frosted={batch.frosted} u={u}/>}
    {!!batch.willows.length && <LakeTrees layerMask={mask} locations={batch.willows} species="willow" u={u}/>}
    {!!batch.blossoms.length && <LakeTrees layerMask={mask} locations={batch.blossoms} species="blossom" u={u}/>}
    {!!batch.park?.length && <LakeTrees layerMask={mask} locations={batch.park} species="park" colors={gardenColors[cityId]} frosted={batch.frosted} u={u}/>}
    <group ref={group}>
      {batch.geometryBoat && batch.boatMat && Array.from({length:count},(_,i)=>
        <mesh layers-mask={mask} key={i} geometry={batch.geometryBoat!} material={batch.boatMat!} scale={scale}/>)}
    </group>
  </group>;
}
