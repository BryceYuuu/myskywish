import * as THREE from 'three';
import {plaqueCenter} from '../li-canal';
import strokes from './qingjiangpu-glyphs.json';
import {type DistrictModel,signs,type V} from './district-kit';

// The four paths are from Liyu Shoushu. See scripts/bake-qingjiangpu-glyphs.ts
// and public/assets/city3d/qingjiangpu-OFL.txt. No font lookup or network fetch.
export const plaqueText='清江浦楼';
const side=192;
const boardWidth=1.83,boardHeight=.525;
const [,y,z]=plaqueCenter;

export function plaqueTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=4*side;
  canvas.height=side;
  const ctx=canvas.getContext('2d')!;
  // Let the gilt key pattern breathe on all four sides of the lettering.
  const scale=side*.778/1000;
  for(const [i,c] of [...plaqueText].entries()){
    ctx.setTransform(scale,0,0,scale,side*(i+.5)-500*scale,side*.5-500*scale);
    ctx.fill(new Path2D(strokes[c as keyof typeof strokes]));
  }
  // Store coverage only, top row first. Mipmaps preserve thin brush tips in the opening view.
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const pixels=new Uint8Array(4*side*side);
  for(let i=0;i<pixels.length;i++)pixels[i]=rgba[i*4+3];
  const map=new THREE.DataTexture(pixels,4*side,side,THREE.RedFormat);
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

export function nameboard(m:DistrictModel) {
  // The carved frame projects beyond the balcony posts. Keep the face a single
  // flat rectangle so the continuous brush strokes never cross a UV seam.
  const row=(inset:number,depth:number):V[]=>{
    const w=boardWidth*.5-inset,h=boardHeight*.5-inset;
    return [[-w,y-h,z+depth],[w,y-h,z+depth],[w,y+h,z+depth],[-w,y+h,z+depth]];
  };
  m.box(0,y-boardHeight/2,z-.084,boardWidth,boardHeight,.063,0x4f2213);
  m.surface([row(0,-.055),row(.009,-.005),row(.025,.008)],0x873310,27);
  m.surface([row(.025,.008),row(.035,.014),row(.041,.011)],0xd79c43,27);
  m.surface([row(.041,.011),row(.048,0)],0x722411,27);
  const [a,b,c,d]=row(.048,0);
  m.surface([[a,b],[d,c]],0x0e2024,26,false);
  for(const s of signs){
    m.box(s*.64,y+.248,z-.132,.052,.088,.112,0x824823,27);
    for(const t of signs)m.orb(s*(boardWidth/2-.031),y+t*(boardHeight/2-.031),z+.014,.014,.014,0xeeb766,27,8);
  }
}

// Local shader code is bundled only with Huai'an. The gold-leaf highlight and
// cast shadow use opposite edges of the very same coverage mask.
export const canalFinish={
  texture:plaqueTexture,
  fragment:/* glsl */`
    if(k==26.){
      vec2 xy=vec2(p.x,p.y-${y});
      vec2 uv=.5+xy/vec2(1.552,-.388);
      vec2 px=vec2(1./${4*side}.,1./${side}.);
      float coverage=texture2D(uOrnament,uv).r;
      float edge=texture2D(uOrnament,uv-1.45*px).r;
      float bevel=texture2D(uOrnament,uv+1.45*px).r-edge;
      float fine=1.-smoothstep(.002,.009,fwidth(xy.x));
      vec2 gap=vec2(${boardWidth/2},${boardHeight/2})-abs(xy)-.048;
      vec2 aa=fwidth(xy);
      // Fine mitred key pattern in each corner of the black lacquer.
      vec2 turn=abs(gap-.048);
      float line=abs(min(gap.x,gap.y)-.012);
      float key=abs(max(turn.x,turn.y)-.029);
      float joint=min(abs(gap.x-.048)+max(0.,gap.y-.048),abs(gap.y-.048)+max(0.,gap.x-.048));
      float inlay=1.-smoothstep(.001,.005+aa.x,min(line,min(key,joint)));
      vec4 timber=grainAt(xy*vec2(1.1,5.3));
      vec3 panel=vec3(.007,.016,.019)*(.75+timber.g+.32*lit);
      panel+=vec3(.047,.023,.005)*pow(abs(xy.x),4.)*(.61+timber.b);
      panel*=1.-.88*edge*fine;
      panel+=vec3(.56,.235,.038)*inlay*(.42+.58*fine);
      float polish=.5+.5*cos(17.*xy.y+3.*xy.x+dot(v,vec3(2.,1.,-1.)));
      vec3 leaf=mix(vec3(.82,.335,.033),vec3(1.41,.872,.284),polish);
      leaf*=.86+.42*lit+.22*timber.a+.28*timber.r;
      leaf+=fine*bevel*vec3(.71,.47,.18);
      // A small contrast correction keeps counters open after minification.
      float ink=mix(smoothstep(.084,.81,coverage),coverage,fine);
      col=mix(panel,leaf,ink);
    }
    if(k==27.){
      vec4 wood=grainAt(plane*vec2(1.3,6.5));
      float gilded=step(.2,base.g)*step(base.g,base.r);
      col=base*(light+.19+.21*lit+.38*wood.g);
      col+=gilded*vec3(.92,.39,.078)*(.14+.21*side+.38*lit+.26*rimLight);
      col+=vec3(.85,.46,.17)*glint*(.29+.71*gilded);
      if(gilded>.5 && p.y>1.1 && p.z<1.25)col*=.54+.28*side;
      if(base.g>base.r*1.5)col+=vec3(.005,.047,.041)*(.57+.43*shade);
    }
    if(k==28.){
      // Complementary convex and concave courses of blue-grey glazed tile.
      vec2 roof=abs(p.x)>abs(p.z)?p.zx:p.xz;
      float across=roof.x*14.;
      float course=abs(roof.y)*12.;
      float curve=cos(6.2831853*across);
      float slope=sin(6.2831853*across);
      float tileDetail=1.-smoothstep(.27,1.,fwidth(across));
      float joint=edgeBand(course,.052,fwidth(course));
      float ridge=edgeBand(across,.18,fwidth(across));
      float flash=pow(max(0.,cos(6.2831853*across+1.13)),6.)*tileDetail;
      vec3 wash=mix(vec3(.011,.022,.039),vec3(.054,.093,.122),.5+.5*shade);
      col=base*(light+.13)+wash*(.39+.48*rimLight+.17*sun);
      col*=.71+.63*ridge-.26*joint+.19*slope*tileDetail+.35*grain.a;
      col+=vec3(.068,.124,.137)*flash*(.49+sun+.53*lit);
      col+=vec3(.167,.092,.04)*glint*(.31+.61*curve*curve);
    }
    if(k==29. || k==30.){
      float offset=max(abs(p.x),abs(p.z));
      float across=abs(p.x)>abs(p.z)?p.z:p.x;
      float level=p.y<3.38?2.752:(p.y<4.26?3.712:4.692);
      float radius=p.y<3.38?1.638:(p.y<4.26?1.494:1.353);
      float cap=across*14.;
      float kick=radius*.181*pow(min(1.,abs(across)/radius),6.);
      float fall=level+kick-p.y;
      float aa=clamp(fwidth(cap),.01,.95);
      if(k==29.){
        vec2 q=vec2(fract(cap+.5)-.5,(fall-.046)*14.);
        float r=length(q);
        float ring=1.-smoothstep(.018,.045+aa*.46,abs(r-.305));
        float stud=1.-smoothstep(.052,.094+aa*.48,r);
        float petals=abs(r-.16-.044*cos(6.*atan(q.y,q.x+.00001)));
        float flower=(1.-smoothstep(.009,.034+aa*.36,petals))*(1.-aa);
        col=vec3(.027,.028,.023)+vec3(.42,.162,.04)*(ring*.57+stud+.39*flower)*(.49+.75*lit);
      }else{
        float beam=edgeBand(cap,.23,aa);
        float edgeGlow=exp(-abs(radius-offset)*5.);
        col=base*(.22+.65*beam+.23*grain.g)+vec3(.26,.093,.022)*edgeGlow*lit*(.31+beam);
      }
    }
    if(k==31.){
      // Diamond fretwork has open centres, with tiny brass pins where strips cross.
      float h=p.y<1.87?1.26:(p.y<2.8?1.93:(p.y<3.8?2.89:3.87));
      float span=max(abs(p.x),abs(p.z));
      vec2 q=vec2(wall.x*6./span,(p.y-h-.1655)*9.35);
      vec2 uv=vec2(q.x+q.y,q.x-q.y);
      vec2 scale=fwidth(uv);
      float f1=edgeBand(uv.x,.077,scale.x);
      float f2=edgeBand(uv.y,.077,scale.y);
      if(max(f1,f2)<.35)discard;
      col=base*(light+.35)+vec3(.63,.26,.057)*f1*f2*(.47+.55*lit);
    }
  `,
};
