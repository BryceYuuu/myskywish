import {DoubleSide,ShaderMaterial} from 'three';
import {shadowGLSL} from '../city-shadows';
import {commonUniformsGLSL,type Light} from '../city-shaders';

// One programme for the whole encounter. Wings have a shoulder and a
// separate wrist; silk, the propeller and bow foam each have their own rig.
const vertexShader=/* glsl */`
attribute vec4 ink;
attribute vec4 joints;
uniform float localClock,localWind;
varying vec3 tone;
varying vec3 place;
varying float glow;
varying float diffusion;
varying vec3 envelope;

vec2 hinge(vec2 p,vec2 cs) {
  return vec2(dot(p,vec2(cs.x,-cs.y)),dot(p,cs.yx));
}
void main(){
  vec3 p=position;
  float piece=ink.w;
  float t=localClock;
  tone=pow(ink.rgb*(1./255.),vec3(2.2));
  glow=0.;
  diffusion=0.;
  envelope=vec3(0.);
  if(piece==1.){
    float span=abs(p.z);
    // Rotate from the same centre line on both sides of the wrist.
    // The camber blends between the two axes rather than tearing apart.
    float tip=max(0.,span-.252);
    vec2 arm=joints.xy*(min(span,.252)-.018)+joints.zw*tip;
    vec2 axis=mix(joints.xy,joints.zw,smoothstep(.204,.314,span));
    arm+=vec2(-axis.y,axis.x)*(p.y-.012);
    float bend=joints.y-joints.w;
    p.x-=tip*(.11+.14*bend);
    // The ends of the primaries bend into the gust while the shoulder
    // remains rooted. A small differential rolls each wing into the turn.
    arm.y+=tip*tip*(bend*.28+localWind*(.17+.12*sign(p.z)));
    diffusion=.18+.29*smoothstep(.21,.43,span);
    tone*=.69+.31*smoothstep(.03,.41,span);
    tone+=vec3(.082,.074,.056)*smoothstep(.31,.47,span);
    p.z=sign(p.z)*(.018+arm.x);
    p.y=.012+arm.y;
  }else if(piece==12.){
    float vane=smoothstep(.128,.32,-p.x);
    p.y+=vane*(.018*(joints.y-joints.w)-.006);
    p.z*=1.+vane*(.14-.21*joints.y);
    diffusion=.33;
  }else if(piece==2.||piece==14.||piece==15.){
    float root=piece==14. ? .343 : (piece==15. ? .329 : .418);
    float flutter=smoothstep(0.,.5,-p.y-root);
    diffusion=.48;
    p.x+=flutter*(.148*sin(4.82*t+11.*p.y+.56*localWind)+.123*localWind);
    p.z+=.086*flutter*cos(4.27*t+13.*p.y+.38*localWind);
  }else if(piece==3.){
    diffusion=.41;
    float wave=1.-smoothstep(-.64,.28,p.x);
    p.z+=wave*(.09*sin(6.1*t+8.*p.x)+.1*localWind);
    p.y+=.082*wave*cos(5.6*t+6.*p.x);
  }else if(piece==4.){
    glow=1.25+.22*sin(2.8*t+p.x*3.8);
  }else if(piece==5.){
    float crest=sin(5.2*t+p.x*8.+joints.w+sign(p.z));
    float aft=max(-p.x,0.);
    float speed=joints.y;
    tone*=(.61+.26*crest)*(.51+.49*speed);
    glow=.12+.07*crest;
    p.x+=aft*.46*(1.-speed);
    p.z+=sign(p.z)*.022*crest-.13*joints.z*aft*aft;
  }else if(piece==6.){
    p.yz=hinge(p.yz,vec2(cos(t*12.),sin(t*12.)));
  }else if(piece==7.){
    diffusion=.38;
    p.z+=(.024*sin(3.4*t+p.y*2.+joints.w)+.022*localWind)*smoothstep(0.,.09,p.z);
  }
  if(piece==13.||piece==16.){
    float flame=smoothstep(.23,.94,sin(.94*t+.3)*.76+.28*cos(3.21*t)+.15*sin(9.8*t));
    if(piece==13.){
      p.y=.044+(p.y-.044)*(.82+.68*flame);
      glow=.34+2.15*flame;
    }else{
      float reach=1.-smoothstep(.12,.62,p.y);
      tone+=vec3(.38,.124,.025)*reach*flame;
      diffusion=.39;
      envelope=vec3(p.x,(p.y-.558)*.79,p.z);
    }
  }else if(piece==17.){
    envelope=vec3(.125*p.x,p.y,p.z);
    diffusion=.14;
  }else if(piece==18.){
    diffusion=.48;
    tone*=.91+.128*smoothstep(.04,.39,length(p.xy));
  }else if(piece==9.){
    diffusion=.27;
    float side=sign(p.x);
    vec2 flap=hinge(vec2(abs(p.x),p.z),joints.xy);
    p.x=side*flap.x;
    p.z=flap.y;
  }else if(piece==10.){
    glow=2.75+2.1*joints.z;
    p*=1.+.27*joints.z;
  }else if(piece==11.){
    vec2 hub=vec2(-.429,.189);
    p.xy=hub+hinge(p.xy-hub,vec2(cos(t*3.7),-sin(t*3.7)));
  }
  mat4 pose=modelMatrix*instanceMatrix;
  if(piece==16.||piece==17.){
    // Interpolate across the individual gores but keep their panel folds.
    envelope=normalize(mat3(pose)*envelope);
    tone*=.71+.42*smoothstep(-.89,.72,envelope.y);
  }
  float proximity=length(pose[3].xyz-cameraPosition)/max(.002,length(pose[0].xyz));
  p*=smoothstep(.68,2.36,proximity);
  place=(pose*vec4(p,1.)).xyz;
  // Foam stays on the water even when the hull pitches or heels.
  if(piece==5.)place.y=joints.x+.018+.004*sin(t*3.6+position.x*7.);
  if(piece==8.){
    float arc=position.y;
    vec3 origin=(pose*vec4(position.z,0.,position.z > 0.0 ? 0.0 : 0.12,1.)).xyz;
    vec3 line=mix(origin,joints.xyz,arc);
    vec3 across=cross(origin-joints.xyz,cameraPosition-origin);
    across/=max(1e-6,length(across));
    float sag=sin(arc*3.14159265);
    line.y-=.078*sag*distance(origin,joints.xyz);
    float sway=.071*sin(1.4*t+2.4*arc)*sag;
    place=line+across*length(pose[0].xyz)*(sway+position.x*.005);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
}`;
const fragmentShader=/* glsl */`
${commonUniformsGLSL}
${shadowGLSL}
varying vec3 tone;
varying vec3 place;
varying float glow;
varying float diffusion;
varying vec3 envelope;
void main(){
  vec3 n=normalize(cross(dFdx(place),dFdy(place)));
  vec3 eye=cameraPosition-place;
  vec3 toEye=normalize(eye);
  float silk=clamp(dot(envelope,envelope),0.,1.);
  n=normalize(mix(n,envelope,.73*silk));
  float rim=1.-clamp(dot(toEye,n),0.,1.);
  // Reuse the district's shadow field. Paper, wing tips and sailcloth
  // transmit warm sunlight while the belly receives reflected sky light.
  float sun=dot(n,uSunDir);
  float light=uSunI*(1.-.78*cityShadow(place));
  float facing=clamp(.5+.5*n.y,0.,1.);
  vec3 sky=mix(vec3(.48,.52,.57),vec3(.22,.29,.41),uNight)
    +.63*mix(uAmbBottom,uAmbTop,facing);
  vec3 warmth=vec3(.42,.23,.084)*(.17+uDusk+.84*uLit)*max(0.,-n.y);
  float transmit=diffusion*max(0.,-sun);
  vec3 direct=uSunColor*light*(.66*max(sun,0.)+transmit+.14*rim*rim);
  vec3 col=tone*(sky*(.96+.25*n.y)+warmth+direct+glow*(.18+uLit));
  // Sunlight through thin fabric and feathers. The highlight follows
  // the actual low sun; the cool sky fill is still legible from behind.
  float back=clamp(-dot(toEye,uSunDir),0.,1.);
  float fringe=(.046+.145*diffusion+.095*silk)*rim*rim;
  col+=uSunColor*(fringe*(.29+light*(.37+1.28*back*back))
    +.126*light*diffusion*back*back);
  col+=silk*(uAmbTop+.047)*(.042+.13*max(n.y,0.))*(.39+uDay);
  col+=uHorizon*(.016+.049*diffusion)*(.4+.6*uDusk);
  gl_FragColor=vec4(finishColor(cityAir(col,place,length(eye))),1.);
}`;
export function fieldMaterial(u:Light){
  return new ShaderMaterial({uniforms:{...u,localClock:{value:0},localWind:{value:0}},vertexShader,fragmentShader,side:DoubleSide});
}
