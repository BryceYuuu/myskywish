import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {airborne,airMaterial} from './air';
import {pavement,streetModel} from './street';
import {streetMaterials} from './material';
import type {Light} from '../city-shaders';
import type {Moment} from './types';

export function StreetMoment({scene,site,u,opening,active,reduced}:{active:boolean;reduced:boolean;scene:Moment;site:number[];u:Light;opening:{target:number[];position:number[]}}){
  const [x,y,z,yaw]=site;
  const group=useRef<THREE.Group>(null),near=useRef<THREE.Mesh>(null),far=useRef<THREE.Mesh>(null);
  // The overview only uses the flying silhouettes. Keep this mesh alive
  // across the flight into the street and back.
  const {air,motion}=useMemo(()=>{
    const air=airborne(scene.mood);
    air.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,.5),3.7);
    return {air,motion:airMaterial(u,scene.mood)};
  },[scene.mood,u]);
  useEffect(()=>()=>{air.dispose();motion.dispose()},[air,motion]);

  // Build the street on selection, before the camera reaches it. Retain its
  // buffers while fading out, including when rendering pauses mid-flight.
  const [visible,setVisible]=useState(false);
  const needsStreet=active||visible;
  const street=useMemo(()=>{
    if(!needsStreet)return null;
    const model=streetModel(scene);
    const texture=pavement(model,scene.people.findIndex(person=>person[4]==='walk'));
    const {solid,halo}=streetMaterials(u,scene,texture);
    solid.uniforms.reveal.value=0;
    const points=new THREE.BufferGeometry();
    points.setAttribute('position',new THREE.Float32BufferAttribute(model.bulbs,3));
    return {surface:model.finish(),points,texture,solid,halo};
  },[scene,u,needsStreet]);
  useEffect(()=>()=>{
    if(street)for(const resource of Object.values(street))resource.dispose();
  },[street]);
  const flight=useMemo(()=>{
    const eye=new THREE.Vector3(...opening.position),target=new THREE.Vector3(...opening.target);
    const distance=eye.distanceTo(target);
    const center=target.lerp(eye,.38);
    center.y-=.047*distance;
    return {center,distance,angle:Math.atan2(eye.x-center.x,eye.z-center.z)};
  },[opening]);
  useFrame(({camera},delta)=>{
    const eye=camera.position;
    let weight=0;
    if(street){
      const d2=(eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2;
      const reveal=street.solid.uniforms.reveal;
      const goal=active?1-THREE.MathUtils.smoothstep(d2,10**2,20**2):0;
      const step=reduced?1:Math.min(1,delta*4.5);
      weight=reveal.value+THREE.MathUtils.clamp(goal-reveal.value,-step,step);
      if((weight>0)!==(reveal.value>0))setVisible(weight>0);
      reveal.value=weight;
      if(group.current)group.current.visible=weight>0;
      if(near.current)near.current.visible=weight>.52;
    }
    if(far.current){
      const ratio=eye.distanceTo(flight.center)/flight.distance;
      far.current.visible=weight<=.52&&ratio>.32&&ratio<1.7;
    }
    if(weight>0){
      u.uFogFar.value=THREE.MathUtils.lerp(u.uFogFar.value,Math.min(62,u.uFogFar.value),weight);
      u.uFogNear.value=THREE.MathUtils.lerp(u.uFogNear.value,7,weight);
    }
  });
  return <>
    {street&&<group position={[x,y,z]} rotation-y={yaw} ref={group}>
      <mesh geometry={street.surface} material={street.solid}/>
      {street.points.attributes.position.count>0&&<points geometry={street.points} material={street.halo}/>}
      <mesh ref={near} geometry={air} material={motion}/>
    </group>}
    <mesh ref={far} geometry={air} material={motion} position={flight.center} rotation-y={flight.angle} scale={flight.distance*.094}/>
  </>;
}
