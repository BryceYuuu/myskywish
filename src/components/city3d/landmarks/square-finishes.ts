import type {DistrictFinish} from './district-material';

// These selectors belong to the named meshes only. No per-frame scene traversal,
// additional texture bindings or off-screen reflection buffer.
const cloth=(mast:number)=>`
  if(kind==28.){
    float fly=max(p.x-${mast.toFixed(2)},0.);
    float phase=fly*11.-uTime*2.54;
    p.z+=fly*(.18*sin(phase)+.071*sin(phase*2.1+p.y*5.));
    p.y+=fly*(.047*sin(phase+.7)-.049);
  }
`;

const winterTrim=`
  if(k==29.)col=base*(.52+lit*(1.14+.32*cos(.64*p.y-uTime*.92)));
`;

// The four modern sites reserve 27 for selected metal accents. Keep the
// highlights in the existing draw call and on the shared reduced-motion clock.
const glints=(axis:string,rgb:string):DistrictFinish=>({fragment:`
  if(k==27.){
    float reflection=pow(.5+.5*cos(${axis}-uTime*.74),4.);
    col=base*(.29+.32*side)+vec3(${rgb})*(.12+.61*lit)*(.24+.76*reflection);
  }`});
const pennants:DistrictFinish={vertex:`
  if(kind==28.){
    float wave=sin(p.x*7.1+p.z+uTime*2.0);
    p.z+=.052*wave;
    p.y+=.014*cos(p.x*9.1+p.y*3.+uTime*2.2);
  }
`,fragment:''};
export const squareFinishes:Partial<Record<string,DistrictFinish>>={
  'cn-guiyang':glints('p.y*.29+.28*p.x','.37,.72,1.'),
  'cn-ningbo':glints('p.y*.39+atan(p.z,p.x)','.42,.69,.94'),
  'cn-shijiazhuang':glints('p.y*.58-atan(p.z,p.x)','1.,.61,.26'),
  'tw-kaohsiung':glints('abs(p.x)*1.21','.31,.82,.81'),
  'cn-shenyang':pennants,'cn-changsha':pennants,'cn-lhasa':pennants,
  'hk-hong-kong':{fragment:winterTrim+`
    if(k==27.){
      float slat=edgeBand(p.y*8.,.12,fwidth(p.y)*8.);
      float tide=.5+.5*cos(2.1*p.x+.87*p.z-uTime*.46);
      col=base*(.34+.21*side)*(1.-.46*slat)+vec3(.05,.19,.32)*lit*tide;
    }
    if(k==28.)col+=vec3(.92,.072,.026)*pow(.5+.5*sin(3.12*uTime),6.);
  `},
  'tw-taipei':{fragment:winterTrim+`
    if(k==27.){
      float climb=pow(.5+.5*cos(p.y*.275-uTime*.71),4.);
      col+=vec3(.21,.94,.72)*(.14+lit*(.28+.74*climb));
    }
    if(k==19.)col+=base*(.2+.41*lit+.34*rimLight);
  `},
  'cn-nanjing':{fragment:winterTrim+`
    if(k==27.)col+=vec3(.036,.071,.13)*(.34+lit)*step(.45,fract(p.y*6.));
    if(k==28.)col+=vec3(1.,.54,.18)*(.26+lit*(.36+.59*pow(.5+.5*cos(.24*p.y+uTime*.68),4.)));
  `},
  'cn-xian':{
    vertex:`
      if(kind==27. || kind==28.){
        float drop=(p.y<3.7?3.43:4.82)-p.y;
        p.x+=drop*.167*sin(1.59*uTime+.43*p.z+.19*p.x);
        p.z+=drop*.066*sin(2.31*uTime+.55*p.x);
      }`,
    fragment:`
      if(k==27. || k==28.){
        col+=base*(.24+lit*(1.07+.21*cos(uTime*2.36+1.5*p.x)));
        if(k==27.)col*=.86+.14*sin(p.y*96.);
      }
      if(k==2.)col+=vec3(.02,.072,.046)*(.54+.37*side);
    `
  },
  'gr-athens':{
    vertex:cloth(1.82),
    foliage:['#46563b','#6e794c','#9b9e69','#70815d'],
    fragment:`
      if(k==27.){
        float drum=edgeBand((p.y-.43)*10.,.033,fwidth(p.y)*10.);
        col*=.91+.68*grain.g+.18*side-.35*drum;
        col+=base*vec3(.64,.4,.21)*lit*(.45+.55*side)*exp(-.62*max(.0,p.y-.43));
      }
      if(k==29. || k==30.){
        float scar=noise(plane*vec2(1.,4.)+grain.r*1.2);
        col*=.62+.55*scar+.71*grain.a;
        if(k==30.)col*=.63+.46*noise(plane*6.);
      }
      if(k==14. || k==5.)col+=base*vec3(.32,.19,.083)*lit*(.36+.64*shade);
      if(k==28.)col+=base*.44;
    `
  },
  'gb-leeds':{
    vertex:cloth(0),
    fragment:`
      if(k==14. || k==5.){
        float rain=noise(wall*vec2(14.,1.7));
        col*=.87+.21*rain+.16*shade;
        float uplight=.5+.5*cos(p.x*18.);
        col+=base*vec3(.35,.21,.1)*lit*(.37+.63*uplight)*(.46+.54*shade);
      }
      if(k==8.)col+=uHorizon*.22*rimLight*(.18+.82*noise(p.xz*4.));
      if(k==28.)col+=base*.5;
    `
  },
  'jp-nagoya':{
    fragment:`
      if(k==27.){
        // Reflect the tower's tapered legs and deck on the horizontal water
        // plane. Intersect the reflected view ray in tower-local coordinates.
        vec2 eye=mat2(.99586,.09087,-.09087,.99586)*v.xz;
        float wave=noise(p.xz*vec2(3.6,28.)-uTime*.91)-.5;
        float t=p.z/max(.01,eye.y);
        vec2 hit=vec2(p.x-eye.x*t,p.y+v.y*t)+wave*vec2(.21,.34);
        float halfSpan=max(.14,2.24-hit.y*.18);
        float deck=step(8.56,hit.y)*step(hit.y,10.04)*step(abs(hit.x),1.09);
        float leg=1.-smoothstep(.05,.17,abs(abs(hit.x)-halfSpan));
        float mirror=max(deck,leg)*step(.05,eye.y)*step(hit.y,16.);
        col=mix(vec3(.012,.063,.078),uHorizon*.41,.31+rimLight*.59);
        col*=.84+.31*wave-.44*abs(p.x);
        col+=mix(vec3(.24,.3,.32),gold*.46,lit)*mirror*(.6+wave);
        col+=vec3(.93,.63,.28)*lit*pow(max(0.,cos(p.z*10.83+wave*2.)),8.)*pow(abs(p.x),5.);
      }
      if(k==28.)col+=vec3(1.,.061,.021)*(.14+1.7*pow(.5+.5*cos(uTime*3.1),6.));
    `
  },
  'us-new-orleans':{
    foliage:['#294b35','#587842','#789151','#447858'],
    fragment:`
      if(k==14. || k==5.){
        float pool=pow(.5+.5*cos(6.08*p.x),3.);
        col+=base*mix(vec3(.14,.105,.08),vec3(.47,.32,.18),pool)*lit*(.3+.7*shade);
      }
      if(k==1.)col+=gold*(.34+.19*sin(4.2*uTime+p.z)+.08*sin(7.81*uTime+p.x));
    `
  },
};
