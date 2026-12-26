import * as THREE from 'three';
import {commonUniformsGLSL,type Light} from '../city-shaders';
import {gestures} from './street';
import {grip,heights,promenade} from './visitors';
import type {Moment} from './types';

const vertex=`
uniform float uTime;
uniform vec4 actors[5], elbowScale[5];
uniform vec4 stride, lift;
vec2 turn(vec2 v,float theta){
  float c=cos(theta),s=sin(theta);
  return vec2(c*v.x-s*v.y,s*v.x+c*v.y);
}
attribute vec4 ink;
varying vec3 p,world,base;
varying vec3 boxUV,viewLocal;
varying float kind,depth;
void main(){
  kind=ink.w;
  p=position;
  if(kind==4.||kind==28.){
    float ripple=sin(uTime*1.75+position.x*12.+position.y*6.);
    p.z+=(kind==28.?.016*(1.-smoothstep(.16,.39,p.y)):.016)*ripple;
  }
  if(kind==23.||kind==24.||kind==30.){
    float gust=.74*sin(1.57*uTime+3.4*p.x+p.z)+.26*sin(3.7*uTime+7.*p.x);
    float flex=smoothstep(.12,.42,p.y);
    p.xz+=vec2(.021,.007)*gust*flex;
  }
  if(kind==27.){
    float ripple=sin(p.x*13.+uTime*2.15+p.z*7.);
    p.yz+=vec2(.004,.009)*ripple;
  }
  if(kind>=32.){
    int index=int(floor((kind-32.)/8.));
    float joint=mod(kind,8.);
    vec4 actor=actors[index];
    float t=uTime+float(index)*3.78+actor.x;
    float breath=sin(t*1.58);
    vec3 side=vec3(cos(actor.z),0.,-sin(actor.z)),fwd=vec3(-side.z,0.,side.x);
    float g=actor.w;
    vec4 pin=elbowScale[index];
    // Work in unscaled visitor coordinates, then restore the heading.
    vec2 delta=p.xz-actor.xy;
    vec3 q=vec3(dot(delta,side.xz),p.y,dot(delta,fwd.xz))/pin.w;
    float sip=g==2.?smoothstep(.03,.75,sin(1.42*t)):0.;
    if(joint==1.){
      float focus=(g==3.||g==1.) ?.045:.32*(1.-sip);
      float glance=focus*sin(t*.91)*sin(.49*t);
      q.xz=turn(q.xz,glance);
      q.yz=turn(q.yz-vec2(.162,0.),(g==3.?.02:.078)*sin(t*1.67)+sip*.07)+vec2(.162,0.);
    }
    // All hand-held objects use the forearm joint, including the lens
    // and both handles. Apply rigid rotation, never per-vertex shear.
    if(joint>=6.){
      if(g==0.&&joint==6.)q.xy=turn(q.xy-pin.xy,.49*sin(t*4.45)*(.7+.3*sin(t)))+pin.xy;
      float bend=0.;
      if(g==3.)bend=.16-.25*smoothstep(-.7,.7,sin(t*1.17));
      else if(g==6.)bend=.36*sin(6.*t+(joint==7.?3.14:0.));
      else if(joint==6.){
        if(g==1.)bend=.085*breath;
        if(g==2.)bend=-.665*sip;
        if(g==4.)bend=.32*sin(3.*t);
        if(g==5.)bend=.34*sin(t*5.);
      }
      q.yz=turn(q.yz-pin.yz,bend)+pin.yz;
    }
    float torso=smoothstep(.025,.09,q.y);
    if(g==7.){
      if(joint==3.||joint==4.){
        float reach=joint==3.?stride.z:stride.w;
        float rise=joint==3.?lift.x:lift.y;
        float shin=1.-smoothstep(.018,.093,q.y);
        q.z+=reach*shin+rise*3.7*shin*(1.-shin);
        q.y+=rise*shin;
      }
      if(joint==2.||joint==5.||joint>=6.){
        float swing=joint==2.||joint==6.?stride.z:stride.w;
        q.yz=turn(q.yz-vec2(.142,0.),swing*11.)+vec2(.142,0.);
      }
      q.y+=(lift.z+lift.w)*torso;
      q.xz=turn(q.xz,-stride.y)+vec2(0.,stride.x);
    }
    // A staggered stance and a shift of weight through the hips, without
    // pulling the hands off the camera or lifting either planted heel.
    if(g!=7.){
      float shift=sin(.84*t+g)*.006;
      float lean=g==3.?.115+.046*breath:g==4.?.046+.067*sin(3.*t):.025;
      vec2 hip=vec2(.085,0.);
      q.yz=turn(q.yz-hip,lean*torso)+hip;
      q.x+=torso*shift;
    }
    q.xy+=torso*vec2(.0035*breath,.0013*breath);
    p.xz=actor.xy+pin.w*(side.xz*q.x+fwd.xz*q.z);
    p.y=q.y*pin.w;
  }
  boxUV=mod(ink.rgb,2.);
  vec3 rgb=kind>=16.&&kind<=21.?ink.rgb-boxUV+.5:ink.rgb;
  base=pow(rgb/255.,vec3(2.1));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  world=(modelMatrix*vec4(p,1.)).xyz;
  viewLocal=(cameraPosition-world)*mat3(modelMatrix);
  depth=-mv.z;
}`;

const fragment=`
${commonUniformsGLSL}
uniform sampler2D pavement;
uniform vec4 stepsXZ;
uniform float reveal;
varying vec3 p,world,base;
varying vec3 boxUV,viewLocal;
varying float kind,depth;

// Staggered courses in local metres. Keep a dark joint and a light lip
// on opposite sides, with a continuous fade below pixel resolution.
float courses(vec2 grid,float width,float contrast){
  vec2 aa=max(vec2(.001),fwidth(grid));
  grid.x+=.5*mod(floor(grid.y),2.);
  vec2 f=fract(grid);
  vec2 dark=1.-smoothstep(vec2(0.),aa+width,min(f,1.-f));
  vec2 lip=1.-smoothstep(vec2(0.),aa+width,abs(f-width-aa*.55));
  float fade=1.-smoothstep(.13,.47,max(aa.x,aa.y));
  float variation=h1(floor(grid))-.5;
  return 1.+fade*contrast*(variation*.18-.42*max(dark.x,dark.y)+.18*max(lip.x,lip.y));
}

// A room behind each individual pane. The jamb is fixed in the frame,
// while shelves and drawn curtains sit farther back and shift with the eye.
vec3 shopGlass(vec2 uv,float lit,float occupied,vec3 outside,float fresnel){
  vec3 ray=normalize(viewLocal);
  vec2 parallax=clamp(ray.xy/max(.4,abs(ray.z)),vec2(-.9),vec2(.9));
  vec2 back=uv-.19*parallax;
  vec2 aa=clamp(fwidth(uv),vec2(.003),vec2(.08));
  vec2 border=min(uv,1.-uv);
  float inside=smoothstep(.006,.052+aa.x,min(border.x,border.y));
  vec2 deep=min(back,1.-back);
  float interior=smoothstep(-.03,.085,min(deep.x,deep.y));
  float curtain=smoothstep(.28,.46,abs(back.x-.5))*(.68+.16*cos(76.*back.x));
  float shelf=1.-smoothstep(.009,.024+aa.y,abs(back.y-.28));
  float beam=1.-smoothstep(.012,.018+aa.y,abs(back.y-.81));
  float pool=smoothstep(.1,.92,back.y)*(.72+.28*cos((back.x-.5)*6.));
  float light=(.28+.64*pool+.16*beam)*(1.-.62*curtain)*(1.-.84*shelf);
  if(occupied>.5){
    // Keep the head and torso together as the silhouette passes behind a jamb.
    vec2 q=back-vec2(.5+.37*sin(4.*(p.x-.28*uv.x)+uTime*.67),.54);
    light*=.34+.66*smoothstep(.087,.147,min(length(q),length((q+vec2(0.,.24))*vec2(.56,.38))));
  }
  vec3 warm=mix(base,vec3(1.,.52,.18),.6)*(.45+1.48*lit);
  vec3 inset=mix(warm*.16,warm*light,interior);
  float streak=1.-smoothstep(.045,.16,abs(uv.x+uv.y*.36-.22*parallax.x-.69));
  vec3 glass=mix(uHorizon,uZenith,smoothstep(.24,1.,uv.y))*(.13+.38*fresnel+.14*streak);
  return mix(outside*.18,inset+glass+.08*outside,inside);
}
void main(){
  vec3 n=cross(dFdx(world),dFdy(world));
  n*=inversesqrt(max(1.e-20,dot(n,n)));
  if(reveal<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>reveal)discard;
  vec3 eye=normalize(cameraPosition-world);
  float k=floor(kind+.5),lit=max(uLit,.6*uDusk);
  float glint=pow(max(0.,1.-abs(dot(n,eye))),3.);
  float fill=clamp(.48+.43*n.y+.18*dot(n,eye),.18,1.);
  float sun=max(dot(n,uSunDir),0.)*uSunI;
  vec3 wash=vec3(.33,.44,.64)*(.24+.5*uDay)*fill
    +vec3(1.,.83,.64)*(.126+.22*uDusk)*(.55+.45*dot(n,eye))
    +uSunColor*sun*.54;
  vec3 mask=texture2D(pavement,(p.xz*36.+vec2(80.5,44.5))/vec2(160.,88.),1.6).rgb;
  mask*=1.-smoothstep(.99,1.25,p.z);
  float phase=sin(uTime*1.62+p.x*3.1+p.z*.79);
  float warm=mask.b*(.28+.98*lit)*(.93+.07*phase)*(1.-smoothstep(.08,1.27,p.y));
  vec3 lamp=vec3(1.,.51,.2);
  vec3 col=base*(wash+warm*lamp+.08);
  col+=base*glint*(.15+.28*lit);
  if(k==2.){
    float tile=fract(p.x*28.);
    float ridge=smoothstep(.35,.5,abs(tile-.5));
    float lap=fract((p.z-p.y)*15.);
    float fade=1.-smoothstep(.19,.54,fwidth(p.x)*28.);
    col*=1.+fade*(-.11+.11*tile+.21*ridge-.24*(1.-smoothstep(.0,.13,lap)));
    col+=vec3(.035,.043,.055)*glint*ridge;
  }
  if(k==14.){
    bool top=abs(n.y)>.55;
    vec2 surface=top?p.xz:vec2(p.x+p.z,p.y);
    bool steps=abs(p.x)<.601&&p.z>1.075&&p.z<1.4;
    vec2 grid=steps?vec2(p.x*2.5+.5,(p.z-1.078)/.107):surface*vec2(3.65,6.8);
    float stone=noise(surface*49.);
    col*=courses(grid,.02,.92)*(.84+.19*stone);
    if(steps){
      float nose=smoothstep(.83,.96,fract(grid.y));
      col*=top?1.+.19*nose:.68;
    }
    col+=lamp*warm*.053+vec3(.10,.13,.16)*glint;
    col*=(1.-.9*mask.r)*(1.-.77*mask.g);
    if(stepsXZ.x<3.){
      vec4 d=p.xzxz-stepsXZ;
      float r2=min(dot(d.xy,d.xy),dot(d.zw,d.zw));
      col*=.53+.47*smoothstep(.00008,.0035,r2);
    }
  }
  if(k==23.||k==24.||k==29.||k==30.){
    float sky=.58+.42*abs(n.y);
    col=col*sky+base*(.11+.22*glint+.17*max(0.,-dot(n,uSunDir))*uDay);
  }
  if(k==25.){
    float band=smoothstep(.089,.097,p.y)-smoothstep(.102,.108,p.y);
    col=mix(col,vec3(.87,.65,.37)*wash,.74*band);
    col+=vec3(.15,.19,.24)*glint*glint;
  }
  if(k==26.||k==27.){
    float seam=smoothstep(.76,.82,kind-26.)-smoothstep(.87,.93,kind-26.);
    col=col*(.74+.24*(kind-26.))+.29*seam*wash;
  }
  if(k==28.){
    // Tartan sett in the hanging fabric, not raised strips of metal.
    vec2 uv=vec2(p.x/.092,p.y/.086);
    vec2 f=abs(fract(uv+.5)-.5);
    vec2 aa=min(.15*fwidth(uv)+.016,vec2(.1));
    vec2 bars=1.-smoothstep(vec2(.15)-aa,vec2(.15)+aa,f);
    vec2 stripe=1.-smoothstep(vec2(.029)-aa,vec2(.029)+aa,abs(f-.267));
    col*=1.-.59*max(bars.x,bars.y);
    col+=vec3(.61,.49,.32)*wash*max(stripe.x,stripe.y);
    col*=.86+.18*abs(dot(n,eye));
  }
  if(k==15.||k==4.){
    float weave=(p.y-p.z)*113.;
    float fold=.5+.5*cos(weave);
    col*=.94+.08*fold*(1.-smoothstep(1.,3.,fwidth(weave)));
    col+=base*glint*.14;
    if(k==4.)col*=.91+.09*cos(93.*p.x+2.*sin(p.y*14.+uTime));
    else col*=.85+.17*abs(n.y);
  }
  if(k>=16.&&k<=21.){
    vec3 face=abs(cross(dFdx(p),dFdy(p)));
    bool horizontal=face.y>max(face.x,face.z);
    bool side=face.x>face.z;
    vec2 uv=horizontal?boxUV.xz:side?boxUV.zy:boxUV.xy;
    vec2 planar=horizontal?p.xz:side?p.zy:p.xy;
    if(k==16.||k==17.){
      if(!horizontal&&!side)col=shopGlass(uv,lit,k-16.,col,glint);
      else col*=.26;
    }else{
      vec2 aa=clamp(fwidth(uv),vec2(.002),vec2(.19));
      vec2 edge=min(uv,1.-uv);
      vec2 bevel=1.-smoothstep(vec2(.0),aa+.032,edge);
      col*=1.-.22*max(bevel.x,bevel.y);
      col+=vec3(.095,.073,.047)*(bevel.y*uv.y+bevel.x*(1.-uv.x))*(.47+.53*fill);
      if(k==19.||k==20.){
        vec2 density=k==19.?vec2(4.6,10.):vec2(10.,22.);
        col*=courses(planar*density,k==19.?.027:.047,k==19.?.82:1.17);
      }
      if(k>=19.&&!horizontal){
        float eaves=smoothstep(.76,1.,uv.y);
        float foot=1.-smoothstep(.0,.24,uv.y);
        col*=.93+.12*noise(planar*16.)-.32*eaves-.27*foot;
      }
      if(k==18.&&base.g<.36&&base.r>base.g*1.45&&base.g>base.b*1.1){
        float grain=noise(planar*vec2(13.,115.));
        col*=.85+.27*grain;
      }
    }
  }
  if(k==22.){
    float slat=(p.z-1.465)/.105+.5;
    float lip=smoothstep(.41,.5,abs(fract(slat)-.5));
    float grain=noise(vec2(6.*p.x,108.*p.z+floor(slat)*11.));
    col*=.8+.35*grain-.24*lip;
  }
  if(k==1.||k==3.||k==12.){
    float glow=.92+.08*phase;
    vec3 pane=mix(lamp,base,.58)*vec3(1.1,.94,.78);
    if(k==1.)col+=pane*glow*(.84+2.32*lit);
    else {
      float room=floor(p.x*3.1);
      float light=.84+.16*sin(room*19.+.72*uTime);
      float shade=1.;
      if(k==12.){
        vec2 q=vec2(fract(3.1*p.x)-.5-.19*sin(room+uTime*.67),fract(p.y*2.96)-.34);
        shade= .36+.64*smoothstep(.087,.147,min(length(q),length((q+vec2(0.,.24))*vec2(.56,.38))));
      }
      col+=pane*shade*light*(.35+.84*lit)*(.86+.14*sin(9.*p.y));
      col+=mix(uHorizon,uZenith,.32)*(.09+.26*glint);
    }
  }
  if(k==10.){
    float brass=pow(max(0.,dot(reflect(-eye,n),uSunDir)),22.);
    col+=vec3(1.,.56,.16)*(.08+.34*glint+.16*sun+.64*brass*uSunI);
  }
  if(k==11.)col+=base*(.73+lit*(1.24+.19*phase));
  if(k==13.){
    float rip=sin(116.*p.z+uTime*2.3+3.*sin(p.x*8.+uTime));
    col=mix(col,uHorizon,.19+.46*glint)+lamp*warm*.24*smoothstep(.48,1.,rip);
  }
  if(k<32.&&k!=14.)col*=.955+.09*noise(p.xy*86.+p.z*102.);
  if(k>=32.)col+=base*(.16+.20*fill)+vec3(.093,.044,.017)*glint;
  if(depth>9.)col=cityAir(col,world,depth);
  gl_FragColor=vec4(finishColor(col),1.);
}`;

export function streetMaterials(u:Light,scene:Moment,texture:THREE.Texture){
  const actors=Array.from({length:5},(_,i)=>{
    const actor=scene.people[i];
    return actor?new THREE.Vector4(actor[0],actor[1],actor[2],gestures.indexOf(actor[4])):new THREE.Vector4();
  });
  const elbowScale=actors.map((_,i)=>{
    const pose=scene.people[i]?.[4]??'walk';
    return new THREE.Vector4(...grip(pose,1)[0],heights[i]);
  });
  const stride=new Float32Array(4),lift=new Float32Array(4);
  const stepsXZ=new THREE.Vector4(4,4,4,4);
  const reveal={value:1};
  const solid=new THREE.ShaderMaterial({
    uniforms:{...u,reveal,actors:{value:actors},elbowScale:{value:elbowScale},pavement:{value:texture},
      stride:{value:stride},lift:{value:lift},stepsXZ:{value:stepsXZ}},side:THREE.DoubleSide,
    vertexShader:vertex,fragmentShader:fragment,
  });
  // The 56 street scenes with a walking actor have one each. Reuse
  // uniforms for paired contact shadows and poses, including pause mode.
  const walker=scene.people.findIndex(person=>person[4]==='walk');
  if(walker>=0){
    const [x,z,heading]=scene.people[walker],scale=heights[walker];
    const s=Math.sin(heading),c=Math.cos(heading);
    solid.onBeforeRender=()=>{
      promenade(u.uTime.value+walker*.73,stride,lift);
      const a=heading+stride[1],fx=Math.sin(a),fz=Math.cos(a);
      const cx=x+scale*s*stride[0],cz=z+scale*c*stride[0];
      stepsXZ.set(cx+scale*(.013*fz+fx*stride[2]),cz+scale*(-.013*fx+fz*stride[2]),
        cx+scale*(-.013*fz+fx*stride[3]),cz+scale*(.013*fx+fz*stride[3]));
    };
  }
  const halo=new THREE.ShaderMaterial({
    uniforms:{...u,reveal},depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float uTime,uLit,reveal;
      varying float power;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_Position.z-=.001;
        gl_PointSize=clamp(262.*projectionMatrix[1][1]/max(1.,-mv.z),2.,112.);
        power=reveal*(.05+.49*uLit)*(.89+.11*sin(uTime*1.62+position.x*3.1+position.z*.79));
      }`,
    fragmentShader:`
      varying float power;
      void main(){
        float d=2.*length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.45,.13,power*pow(max(0.,1.-d),2.8));
      }`,
  });
  return {solid,halo};
}
