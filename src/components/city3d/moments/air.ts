import * as THREE from 'three';
import {Model,type V} from '../landmarks/model';
import {commonUniformsGLSL,type Light} from '../city-shaders';
import type {Mood} from './types';

const moods:Mood[]=['gulls','swallows','doves','butterflies','petals','leaves','snow','fireflies'];
export function airborne(mood:Mood){
  const style=moods.indexOf(mood),bird=style<3,bug=style===3;
  const m=new Model();
  const ivory=0xfff6dc,ink=style===1?0x263148:0x555976;
  for(let i=0;i<(bird?4:bug?6:style===6?42:19);i++){
    const root=i*4;
    if(bird){
      const feather=style===1?ink:ivory;
      m.beam([-.05,0,0],[.033,0,0],.004,feather,root,.013);
      m.orb(.034,.005,0,.014,.014,feather,root,5,3);
      m.beam([.043,.005,0],[.065,.001,0],.005,0xf0ad49,root,.001);
      for(const sign of [-1,1]){
        const wing=(z:number,x:number,y:number,w:number):V[]=>[[x-w,y,sign*z],[x,y+.005,sign*z],[x+w,y,sign*z]];
        m.surface([wing(.003,0,0,.027),wing(.062,-.007,.02,.023),wing(.093,-.024,.014,.014)],feather,root+1,false);
        m.surface([wing(.093,-.024,.014,.014),wing(.134,-.06,.003,.001)],style===2?ivory:ink,root+1,false);
        m.beam([-.034,0,0],[style===1?-.10:-.075,.008,sign*.018],.009,feather,root,.002);
      }
    }else if(bug){
      for(const sign of [-1,1]){
        m.surface([[[0,0,0],[.018,0,0],[.03,0,0]],
          [[-.018,.018,.029*sign],[.025,.027,.041*sign],[.047,.029,.038*sign]]],i%2?0xffb440:0x67cfe9,root+1,false);
        m.beam([.047,.029,.038*sign],[.026,.027,.041*sign],.003,0x3f3647,root+1);
      }
    }else {
      const color=style===4?(i%2?0xffb5c4:0xffe1d7):style===5?(i%2?0xe97325:0xf6cf46):style===6?ivory:0xffef79;
      const r=style===5?.021:style===4?.014:.008;
      m.orb(0,0,0,r,style<6?.005:r,color,root,4,2);
    }
  }
  return m.finish();
}

export function airMaterial(u:Light,mood:Mood){
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:{...u,style:{value:moods.indexOf(mood)}},
    vertexShader:`
      uniform float uTime,style;
      attribute vec4 ink;
      varying vec3 color;
      void main(){
        float i=floor(ink.a/4.);
        float seed=fract(sin(3.5+i*14.1)*458.31);
        vec3 p=position;
        color=pow(ink.rgb/255.,vec3(2.2));
        if(style<4.){
          bool bird=style<3.;
          float cycle=bird?.079:.052;
          float t=uTime*cycle;
          float x=fract(.32+t+i*(bird?.129:.186));
          float flap=sin(uTime*(bird?5.:14.)+2.*i);
          float a=(bird?.67:1.1)*flap;
          if(mod(ink.a,4.)>.5){
            p.y+=abs(p.z)*sin(a);
            p.z*=cos(a);
          }
          p*=smoothstep(0.,.16,min(x,1.-x));
          p+=vec3((x-.5)*6.,(bird?1.12:.29)+seed*(bird?.58:.54)+.115*sin(x*12.+i),.31+.71*seed+.41*sin(x*6.28));
          color*=.73+.27*flap;
        }else{
          float t=uTime*(.081+seed*.08);
          float y=fract(seed*3.-t);
          p*=smoothstep(0.,.13,min(y,1.-y));
          p.yz=mat2(cos(28.*t),sin(28.*t),-sin(28.*t),cos(28.*t))*p.yz;
          p+=vec3((fract(seed*12.)-.5)*4.+.25*sin(9.*t+i),y*2.,seed*1.5);
          if(style==7.){
            p.y=.42+seed*.65+.26*sin(t*7.);
            color*=1.75+1.15*cos(i+uTime*2.);
          }
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      ${commonUniformsGLSL}
      varying vec3 color;
      void main(){gl_FragColor=vec4(finishColor(color*(.57+.43*uDay)+vec3(.047,.032,.034)),1.);}`,
  });
}
