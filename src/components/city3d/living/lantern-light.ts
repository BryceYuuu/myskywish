import {LatheGeometry,MathUtils,type Vector2} from 'three';

// Eight hand-glued panels, fuller at the belly than at the bamboo rim.
// Fold both the profile and its normals once for the shared instance mesh.
// The duplicate end column has the same normal as the start of the wrap.
export function paperEnvelope(profile:Vector2[]){
  const steps=32, mesh=new LatheGeometry(profile,steps);
  const p=mesh.getAttribute('position'), n=mesh.getAttribute('normal');
  for(let i=0;i<=steps;i++){
    const angle=i*2*Math.PI/steps, x=Math.sin(angle), z=Math.cos(angle);
    const fold=Math.cos(8*angle), gradient=8*Math.sin(8*angle);
    for(let j=0;j<profile.length;j++){
      const k=i*profile.length+j;
      const amount=.0155*(1-MathUtils.smoothstep(Math.abs(p.getY(k)-.17),.48,.79));
      const scale=1-amount*fold;
      p.setXYZ(k,p.getX(k)*scale,p.getY(k),p.getZ(k)*scale);
      const radial=n.getX(k)*x+n.getZ(k)*z;
      const tangent=radial*amount*gradient/scale;
      const inverse=1/Math.max(.00001,Math.hypot(n.getX(k),n.getY(k),n.getZ(k),tangent));
      n.setXYZ(k,(n.getX(k)-z*tangent)*inverse,n.getY(k)*inverse,(n.getZ(k)+x*tangent)*inverse);
    }
  }
  return mesh;
}

// The paper, ground light and the halo must breathe together. Use a slow
// convection cycle, a wandering flame and a much smaller fast ripple.
export function burnerPower(t:number,phase:number){
  const slow=Math.sin(t*1.73+phase);
  return 1+.097*slow+.081*Math.sin(t*4.16+.73*slow+2.27*phase)+.033*Math.sin(t*8.28+phase*3.7);
}

// All details live on the lathed envelope. Filter the fibres, foil and
// folds against their pixel footprint so the distant lights never sparkle
// just because the camera orbits or switches resolution.
export const cityPaperFragment=/* glsl */`
varying vec3 vLocal, vWorldN, vToEye;
varying vec3 uPaper, uLight, uShade, uRib;
varying float uLit, uSeed, uFestive;
uniform float uTime, uSunI;
uniform vec3 uSunDir, uSunColor;
float thread(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float pulp(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(thread(i),thread(i+vec2(1,0)),f.x),
    mix(thread(i+vec2(0,1)),thread(i+1.),f.x),f.y);
}
float stroke(float d,float radius,float aa){
  return 1.-smoothstep(radius-aa,radius+aa,abs(d));
}
void main(){
  float h=clamp((vLocal.y+.62)/1.58,0.,1.);
  float a=atan(vLocal.z,vLocal.x+1.e-6);
  float turn=a/6.2831853;
  float pixel=max(.001,fwidth(h));
  // Unlike fwidth(atan(...)), this stays continuous at the wrap.
  vec2 around=vec2(-vLocal.z,vLocal.x)/max(.0001,6.2831853*dot(vLocal.xz,vLocal.xz));
  float arc=max(.001,abs(dot(around,dFdx(vLocal.xz)))+abs(dot(around,dFdy(vLocal.xz))));
  float weave=1.-smoothstep(.017,.064,pixel);
  float detail=1.-smoothstep(.05,.18,arc);
  vec3 n=normalize(vWorldN),eye=normalize(vToEye);
  float face=abs(dot(n,eye)),edge=1.-face;
  float sun=dot(n,uSunDir);
  // Long flecks in the paper and a thicker layer where two panels meet.
  float grain=(pulp(vec2(turn*41.+uSeed,h*13.))-.5)*.129*weave;
  float flake=(pulp(vec2(turn*92.,h*57.+uSeed))-.5)*.108*(1.-smoothstep(.006,.019,pixel));
  float crease=abs(fract(turn*8.+.5)-.5);
  float rib=stroke(crease,.039,min(.21,4.*arc))*detail*(1.-smoothstep(.78,.96,h));
  float hoop=stroke(fract(h*4.+.5)-.5,.027,min(.18,2.*pixel))*step(.12,h)*step(h,.88);
  float foot=stroke(h-.027,.014,.51*pixel);
  float shade=1.+grain+flake-.19*rib-.116*hoop;
  // A localized source behind the paper. The centroid wanders in the
  // draught, illuminating a larger area than the white-hot wick itself.
  float sway=sin(3.39*uTime+uSeed)+.44*sin(6.21*uTime+2.67*uSeed);
  float burner=.171+.037*sway+.039*(uLit-1.);
  float delta=h-burner;
  float pool=1./(1.+10.*delta*delta);
  float inner=1./(1.+68.*delta*delta);
  float facing=face*(.84+.16*cos(a+uSeed+sway*.26));
  vec3 bounce=uPaper*(.116+.076*n.y)+uShade*.078;
  bounce+=uPaper*uSunColor*uSunI*(.32*max(sun,0.)+.15*max(-sun,0.));
  vec3 dye=mix(uPaper,uLight,.26+.44*pool);
  vec3 warmth=mix(vec3(1.,.46,.28),vec3(1.,.68,.34),pool);
  vec3 lit=dye*warmth*(.29+1.07*pool)*(.43+.57*facing);
  lit+=vec3(1.,.635,.235)*(.43*inner+.21*pool)*facing;
  if(!gl_FrontFacing)lit+=vec3(.53,.24,.073)*pool;
  vec3 col=(bounce+uLit*lit)*shade;
  col+=edge*edge*uSunColor*(.05+.09*max(sun,0.))*uSunI;
  col=mix(col,uRib*(.42+.35*uLit),foot*.8);
  if(uFestive>.5){
    // The six-armed foil emblem becomes a soft glint on a distant wish.
    float trim=stroke(h-.83,.012,.59*pixel)+stroke(h-.127,.011,.59*pixel);
    vec2 cell=vec2((fract(turn*5.+.5)-.5)*1.45,(h-.5)*2.75);
    float r=length(cell);
    float arm=abs(cos(3.*atan(cell.y,cell.x+1.e-6)));
    float rays=pow(arm,12.)*(1.-smoothstep(.066,.39,r));
    float foil=stroke(r-.226,.02,.86*pixel)*smoothstep(.34,.83,arm);
    float motif=(rays+foil*.72+1.-smoothstep(.018,.08,r))*detail;
    float sheen=.82+.18*sin(a*2.+uTime*.94+uSeed);
    vec3 gold=mix(uRib,vec3(1.,.87,.54),.64)*(.62+.68*uLit)*sheen;
    col=mix(col,gold,clamp(.74*trim+.93*motif,0.,.96));
  }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;
