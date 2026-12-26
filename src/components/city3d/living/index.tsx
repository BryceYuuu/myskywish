'use client';

import {useFrame,useThree} from '@react-three/fiber';
import {useInsertionEffect,useMemo,useRef} from 'react';
import {DynamicDrawUsage,Group,InstancedMesh} from 'three';
import type {SculptProps} from '../landmarks/kit';
import {passages} from './itineraries';
import {fieldMaterial} from './material';
import {livingShapes} from './meshes';
import {choreography} from './movement';

type Props=Pick<SculptProps,'cityId'|'terrain'|'u'>&{reduced:boolean};

function Encounter({cityId,terrain,u,reduced}:Props){
  const aspect=useThree(state=>state.size.width/Math.max(1,state.size.height));
  const stage=useMemo(()=>{
    const material=fieldMaterial(u);
    const group=new Group();
    group.name=passages[cityId].label;
    const meshes=livingShapes(cityId).map(({shape,instances})=>{
      const mesh=new InstancedMesh(shape,material,instances);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      // Dynamic per-instance positions make the initial bounding sphere stale.
      mesh.frustumCulled=false;
      group.add(mesh);
      return mesh;
    });
    return {group,meshes,material};
  },[cityId,u]);
  const play=useMemo(()=>choreography(cityId,aspect,terrain,stage.meshes),[cityId,aspect,terrain,stage]);
  const lastPose=useRef<typeof play|null>(null);
  useInsertionEffect(()=>()=>{for(const mesh of stage.meshes){
    mesh.geometry.dispose();mesh.dispose();
  }stage.material.dispose()},[stage]);
  useFrame((_,dt)=>{
    if(reduced&&lastPose.current===play)return;
    const clock=stage.material.uniforms.localClock;
    if(!reduced)clock.value+=Math.min(dt,.074);
    stage.material.uniforms.localWind.value=play(clock.value);
    lastPose.current=play;
  });
  return <primitive object={stage.group}/>;
}

export default function LivingScene(props:Props){
  return passages[props.cityId]?<Encounter {...props}/>:null;
}
