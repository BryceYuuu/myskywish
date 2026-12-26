'use client';
import {useMemo,useEffect} from 'react';
import {Color,DoubleSide,ShaderMaterial} from 'three';
import {commonUniformsGLSL,type Light} from '../city-shaders';
import type {Terrain} from '../city-data';
import {LakeTrees} from '../west-lake-trees';
import {plans,type Plan} from './plans';
import {laneModels} from './blocks';
import {windowGlassGLSL} from '../window-glass';

function facades(u:Light,plan:Plan,winter:boolean){
  const flat=plan.style==='metro'||plan.style==='earth';
  const hip=flat?.94:plan.style==='ridge'?.63:plan.style==='snow'?.98:.79;
  const office=plan.style==='metro';
  const tiled=plan.style==='tile'||plan.style==='ridge';
  // Roof courses in world units. Metal roofs have longer standing seams.
  const course=plan.style==='port'?.36:plan.style==='snow'?.092:tiled?.051:.069;
  return new ShaderMaterial({
    side:DoubleSide,
    uniforms:{...u,stucco:{value:new Color(plan.wall)},tile:{value:new Color(plan.roof)},
      business:{value:Number(office)},ceramic:{value:Number(tiled)},course:{value:course},
      crown:{value:hip},flatDeck:{value:flat?1:0},snowCover:{value:winter?.48:0}},
    vertexShader:`
      attribute vec4 origin, sizeData;
      attribute vec3 part;
      uniform float crown,flatDeck,business,ceramic;
      varying vec3 point,wall,local;
      varying vec3 vKey;
      void main(){
        vec3 pos=position;
        pos.xz*=sizeData.xy;
        float seed=fract(dot(origin.xz,vec2(17.215,8.535)));
        float ridge=clamp(crown+seed*.46-.31,.24,.99);
        if(pos.y>2.5 && flatDeck>.5){
          // Offset the stairwell but leave a walkable perimeter on all sides.
          float rise=min(.31,sizeData.z*.18)*(.56+.44*seed);
          pos.xz=pos.xz*vec2(.16+.21*seed,.27)+sizeData.xy*vec2((seed-.5)*.72,.17-.29*seed);
          pos.y=sizeData.z+sizeData.w+(pos.y-3.)*rise;
        }else if(pos.y>1.5){
          float cap=step(2.5,pos.y);
          pos.xz*=mix(vec2(ridge,.049),vec2(.92,.88),flatDeck);
          pos.z*=1.-cap*.32;
          pos.y=sizeData.z+sizeData.w+cap*min(.057,sizeData.w*.22);
        }else if(pos.y>1.){
          // Keep overhangs within the lot setback, including narrow parcels.
          pos.xz+=sign(pos.xz)*min(sizeData.xy*.078,vec2(mix(.105,.043,flatDeck)));
          pos.y=sizeData.z+.032;
        }else pos.y*=sizeData.z;
        local=pos;
        float c=cos(origin.w),s=sin(origin.w);
        pos.xz=mat2(c,s,-s,c)*pos.xz;
        point=origin.xyz+pos;
        vKey=vec3(seed,part.z,sizeData.z);
        float width=part.z<.5?sizeData.x:sizeData.y;
        float bays=max(2.,floor(width*mix(5.7+ceramic,8.4,business)+.5));
        float floors=max(1.,floor(sizeData.z*mix(2.93,2.53,business)+.36));
        wall=vec3((.5+.5*part.x)*bays,part.y*floors,part.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      ${commonUniformsGLSL}
      ${windowGlassGLSL}
      uniform vec3 stucco,tile;
      uniform float business,ceramic,course;
      uniform float flatDeck,snowCover;
      varying vec3 point,wall,vKey,local;
      void main(){
        vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
        float dist=distance(point,cameraPosition);
        float sun=max(0.,dot(normal,uSunDir))*uSunI;
        float seed=vKey.x;
        float evening=max(uNight,uDusk*.9);
        float facing=.55+.45*dot(normal,vec3(-.53,.62,.57));
        vec3 fill=vec3(.072,.103,.175)*(.75+facing)*(.59+.46*(1.-uNight))+sun*uSunColor;
        vec3 amber=vec3(1.,.48,.145);
        vec3 col;
        vec2 uv=wall.xy, fw=max(fwidth(uv),vec2(.001));
        vec3 eye=normalize(cameraPosition-point);
        if(vKey.y>2.5){
          vec3 roof=mix(tile,vec3(.072,.105,.161),seed*.63);
          float snow=snowCover*smoothstep(.2,.85,normal.y);
          if(vKey.y>5.5 && vKey.y<7.5){
            // Recessed louvres, fascia and contact shadow at the foot.
            float grille=sashLine(fract(7.*wall.z)-.5,.24,fwidth(wall.z)*7.);
            float lip=smoothstep(.82,.95,wall.z);
            roof=mix(stucco,roof,.43)*(.37+.27*grille+.43*lip)*(.57+.43*wall.z);
          }else if(vKey.y>4.5 && vKey.y<5.5){
            roof*=.56+.71*wall.z;
          }else{
            // Project courses in the roof's own frame to keep seams straight
            // on trapezoidal hips and on houses rotated along a bend.
            float endHip=step(3.12,vKey.y)*(1.-step(3.5,vKey.y));
            vec2 sheet=mix(local.xz,local.zx,endHip*(1.-flatDeck));
            vec2 joints=sheet/mix(vec2(.059+.018*seed,course),vec2(.23),flatDeck);
            vec2 px=max(fwidth(joints),vec2(.0001));
            joints.x+=.5*mod(floor(joints.y),2.)*(1.-max(ceramic,flatDeck));
            float vertical=sashLine(fract(joints.x)-.5,.068,px.x);
            float lap=sashLine(fract(joints.y)-.5,.078,px.y);
            float resolved=1.-smoothstep(.21,.82,max(px.x,px.y));
            roof*=1.-resolved*(vertical*(.18+.10*ceramic)+lap*.25);
            roof+=vec3(.027,.025,.022)*resolved*sashLine(fract(joints.y)-.38,.049,px.y);
            if(vKey.y>3.5 && flatDeck<.5) roof*=1.35;
            if(vKey.y>3.5 && vKey.y<4.5 && flatDeck>.5)
              roof*=1.-.29*smoothstep(.42,.5,abs(wall.z-.5));
          }
          col=mix(roof,vec3(.74,.80,.89),snow)*(fill+.074)*(.73+.4*seed);
        }else if(vKey.y>1.5){
          col=vec3(.026,.019,.015)+amber*evening*(.065+seed*.055);
        }else{
          float span=max(fw.x,fw.y);
          float shop=(1.-smoothstep(.88,1.,uv.y))*step(.62,seed);
          float wide=max(business,shop);
          float group=h1(floor(uv/vec2(2.+business,1.))+seed*37.);
          float key=h1(floor(uv)+seed*43.);
          float lamp=mix(smoothstep(.47,.74,.73*group+.27*key),.31,smoothstep(.25,.87,span));
          lamp*=suiteLight(group,seed,business,1.-smoothstep(.22,.57,span));
          vec3 tint=mix(stucco,mix(vec3(.17,.11,.079),vec3(.072,.122,.174),business),seed*.72);
          float under=1.-smoothstep(.78,1.,wall.z);
          vec3 plaster=tint*(fill+vec3(.089,.067,.047))*(.58+.28*seed)*(.54+.46*under);
          vec3 warm=mix(amber,vec3(.63,.78,.94),business*step(.58,seed));
          vec2 slope=roomRay(point,uv,eye,normal);
          vec3 distant=plaster*(.67-.28*business)+vec3(.013,.021,.034)+warm*evening*(.053+.036*business);
          col=distant;
          if(span<.86){
            vec2 inset=mix(vec2(.17,.163),vec2(.067,.104),wide);
            float lintel=sashLine(fract(uv.y)-.91,.045,fw.y);
            float upright=sashLine(fract(uv.x)-.044,.036,fw.x);
            plaster*=1.-(.15*lintel+.32*upright*ceramic)*(1.-smoothstep(.05,.29,span));
            vec3 sky=windowSky(reflect(-eye,normal),pow(1.-clamp(dot(eye,normal),0.,1.),3.),wall.z,seed,evening);
            vec3 pane=glazedBay(uv,fw,slope,inset,plaster,sky*(.63+.31*wide),
                          warm,(.76*lamp+.21*shop)*evening,key,wide,evening);
            col=mix(pane,distant,smoothstep(.4,.86,span));
          }
          col*=.56+.44*smoothstep(0.,.26,wall.z);
          col+=amber*evening*exp(-wall.z*vKey.z*4.)*.054;
        }
        gl_FragColor=vec4(finishColor(cityAir(col,point,dist)),1.);
      }`
  });
}
type Props={id:string;terrain:Terrain;lots:Uint8Array;u:Light;winter:boolean;showFiller:boolean};
export default function Lanes({id,terrain,lots,u,winter,showFiller}:Props){
  const plan=plans[id]!;
  const {geometry,trees}=useMemo(()=>laneModels(id,terrain,lots),[id,terrain,lots]);
  const material=useMemo(()=>facades(u,plan,winter),[u,plan,winter]);
  const palette=useMemo(()=>[.64,1,.85,1.25].map(v=>'#'+new Color(plan.canopy).multiplyScalar(v).getHexString()),[plan]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>material.dispose(),[material]);
  return <>
    <mesh visible={showFiller} frustumCulled={false} geometry={geometry} material={material}/>
    {!!trees.length&&<LakeTrees locations={trees} colors={palette} species="park" frosted={winter} u={u}/>}
  </>;
}
