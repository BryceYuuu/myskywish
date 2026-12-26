'use client';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from './city-shaders';
import { foliageAtlas, treeGeometry, type Species } from './foliage';

const Atlas = createContext<THREE.DataTexture | null>(null);

export function FoliageProvider({children}:{children:ReactNode}) {
  const texture=useMemo(foliageAtlas,[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <Atlas.Provider value={texture}>{children}</Atlas.Provider>;
}

const palettes = {
  willow: ['#73913c','#759745','#66883c','#88a749'],
  broadleaf: ['#326849','#577838','#457242','#799042'],
  blossom: ['#dc8070','#eea794','#ffcdaf','#c75d67'],
};

export function treeMaterial(u:Light, map:THREE.DataTexture, species:Species, colors?:string[], frosted=false) {
  const palette=colors ?? palettes[species==='forest'||species==='park'?'broadleaf':species];
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    defines:frosted ? { FROSTED:1 } : {},
    uniforms: { ...u, foliage:{value:map},
      tints:{value:palette.map(hex=>new THREE.Color(hex))},
      willow:{value:Number(species==='willow')} },
    vertexShader: /* glsl */`
      uniform float uTime,willow;
      uniform vec3 tints[4];
      attribute vec4 crown;
      attribute vec3 leaf;
      varying vec3 vN,vP,vBase,vLocal;
      varying vec2 vUV;
      void main(){
        float seed=fract(sin(dot(crown.xz,vec2(127.1,311.7)))*43758.5);
        float a=seed*38.;
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 q=position;
        vec3 n=normal;
        n.xz=spin*n.xz;
        q.xz=spin*q.xz;
        q.xz*=1.+.12*sin(a+q.y*3.)-.16*seed*q.y;
        q.y+=max(0.,q.y+1.)*(seed-.5)*.28;
        // Overlapping boughs catch the same gust at different times. The
        // trunk base stays rooted, even at the ends of a willow branch.
        float gust=.78+.31*sin(.46*uTime+dot(crown.xz,vec2(.15,-.086)));
        // Coherent wind at the trunk, delayed motion along hanging shoots.
        float phase=uTime*1.36+dot(crown.xz,vec2(.29,.35));
        float breeze=sin(phase-leaf.z)+.38*sin(uTime*2.5+a-2.*leaf.z);
        q.x+=breeze*(.034*smoothstep(-.68,.94,q.y)+leaf.z*mix(.05,.13,willow));
        q.z+=sin(phase*1.42+position.x*2.)*leaf.z*.046;
        float flex=leaf.z*gust*sin(3.16*uTime+a+2.7*q.z+1.8*q.x);
        q.y+=flex*(.083-.055*willow);
        q.xz+=vec2(.094,-.061)*flex;
        vP=crown.xyz+q*crown.w;
        vP=(modelMatrix*vec4(vP,1.)).xyz;
        vN=mat3(modelMatrix)*n;
        vBase=tints[int(seed*4.)]*(.82+.36*fract(seed*19.7));
        vUV=leaf.xy;
        vLocal=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`,
    fragmentShader: /* glsl */`
      ${commonUniformsGLSL}
      uniform sampler2D foliage;
      uniform float willow;
      varying vec3 vN,vP,vBase,vLocal;
      varying vec2 vUV;
      void main(){
        float tone=texture2D(foliage,vUV).r;
        bool wood=vUV.x<0.;
        // Preserve the silhouette when grazing angles select the last mip.
        vec2 tile=fract(2.*vUV)*2.-1.;
        float edge=vUV.y<.5 ? dot(tile,tile) : tile.x*tile.x;
        vec3 view=normalize(cameraPosition-vP);
        vec3 face=cross(dFdx(vP),dFdy(vP));
        float incidence=abs(dot(face,view))*inversesqrt(max(dot(face,face),1.e-20));
        float coverage=smoothstep(.035,.23,incidence);
        if(!wood && tone*coverage<.195+.33*smoothstep(.57,1.05,edge))discard;
        // The red atlas stores coverage times pigment. Thin edges should
        // transmit sunlight rather than multiply already dark texels twice.
        vec3 n=vN*inversesqrt(max(dot(vN,vN),1.e-8));
        float sun=smoothstep(-.33,.94,dot(n,uSunDir));
        float tips=smoothstep(-.54-.32*willow,1.12,vLocal.y);
        vec3 col;
        if(wood){
          float grain=noise(vLocal.xz*99.+vLocal.y*2.);
          col=vec3(.155,.079,.043)*(.42+.82*grain)*(.18+.75*sun*uSunColor);
          col*=1.-.8*uNight;
        }else{
          float thin=pow(1.-min(1.,abs(dot(n,view))),2.);
          float back=smoothstep(.1,.96,dot(-view,uSunDir));
          float light=.32+.57*tips+.29*sun;
          float transmission=(1.-smoothstep(.33,.69,tone))*(.31+.69*tips);
          vec3 fill=mix(vec3(.25,.37,.44),vec3(.68,.8,.89),uDay);
          col=vBase*(fill+uSunColor*sun*(.52+.48*uSunI))*light;
          col*=1.-.81*uNight;
          col+=vec3(.009,.026,.04)*(.23+tips)*uNight;
          col+=vec3(1.,.64,.19)*(.086*thin+.095*back)*(.21+sun)*(.23+tips)*(uDay*.48+uDusk);
          col*=1.-(.14+.08*willow)*tips;
          col+=willow*vec3(.043,.058,.009)*(.25+sun+.27*back)*(1.-uNight);
          #ifdef FROSTED
            float snow=smoothstep(.26,1.04,n.y*.55+tips*.45+.38*(tone-.45));
            col=mix(col*vec3(.39,.47,.68),vec3(.46,.56,.68)*(.64+.35*sun-.5*uNight),snow);
          #endif
          float leafShade=.73+.43*smoothstep(.39,.91,tone);
          col*=leafShade;
          col+=vBase*vec3(1.03,.94,.51)*transmission*(.11+.27*back)*(.25+.75*sun)*(1.-uNight);
        }
        if(uDistrict<.5 && uHangzhou<.5) col+=lanternLight(vP,n)*(.026+.16*uNight);
        gl_FragColor=vec4(finishColor(cityAir(col,vP,distance(cameraPosition,vP))),1.);
      }`,
  });
}

export function LakeTrees({locations,u,layerMask=1,species='broadleaf',colors,frosted}:{
  locations:Float32Array; u:Light; layerMask?:number; species?:Species; colors?:string[]; frosted?:boolean;
}) {
  const atlas=useContext(Atlas)!;
  const geometry=useMemo(()=>treeGeometry(locations,species),[locations,species]);
  const material=useMemo(()=>treeMaterial(u,atlas,species,colors,frosted),[u,atlas,species,colors,frosted]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>material.dispose(),[material]);
  return <mesh layers-mask={layerMask} geometry={geometry} material={material} frustumCulled={false} />;
}
