import { windowGlassGLSL } from '../window-glass';
import { smallFirInk } from './district-kit';
import { finishesGLSL } from './finishes';
import * as THREE from 'three';
import {commonUniformsGLSL, type Light} from '../city-shaders';

const RELIEF_SIZE=768;

// Project the world-space sun onto the rotated local ground plane.
export function shadowSlope(yaw:number,bearing?:readonly [number,number]) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const [x,z]=bearing??[-.66,-.47];
  return new THREE.Vector2(-x*c+z*s,-x*s-z*c).divideScalar(bearing ? .63 : .57);
}

// An ellipsoid in light space approximates a tree crown. Only stamp its projected footprint
// once, sharing the single-channel building atlas with no additional mesh or shadow pass.
function bakeCrowns(data:Uint8Array,trees:Float32Array,slope:THREE.Vector2,span:number) {
  const scale=RELIEF_SIZE/span;
  const length=slope.length(),dx=slope.x/length,dz=slope.y/length;
  const stretch=1+length*length;
  for(let i=0;i<trees.length;i+=4){
    const height=trees[i+1],radius=trees[i+3]*.88;
    if(radius<=0 || height+radius<=0)continue;
    const cx=RELIEF_SIZE*.5+(trees[i]+height*slope.x)*scale;
    const cz=RELIEF_SIZE*.5+(trees[i+2]+height*slope.y)*scale;
    const reach=radius*scale*Math.sqrt(stretch);
    const startX=Math.max(0,Math.floor(cx-reach)),endX=Math.min(RELIEF_SIZE,cx+reach);
    const startZ=Math.max(0,Math.floor(cz-reach)),endZ=Math.min(RELIEF_SIZE,cz+reach);
    for(let z=startZ;z<endZ;z++)for(let x=startX;x<endX;x++){
      const a=(x+.5-cx)/scale,b=(z+.5-cz)/scale;
      const along=a*dx+b*dz,across=b*dx-a*dz;
      const d=radius*radius-across*across-along*along/stretch;
      if(d<=0)continue;
      const top=height+along*length/stretch+Math.sqrt(d/stretch);
      const index=z*RELIEF_SIZE+x;
      data[index]=Math.max(data[index],Math.min(255,Math.round(top*6)));
    }
  }
}

export function bakeRelief(geometry:THREE.BufferGeometry, span:number,trees?:Float32Array,yaw=0,bearing?:readonly [number,number]) {
  const slope=shadowSlope(yaw,bearing);
  const size=RELIEF_SIZE, data=new Uint8Array(size*size), pos=geometry.getAttribute('position');
  const uv=new Float32Array(pos.count*2);
  const ink=geometry.getAttribute('ink');
  for(let i=0;i<pos.count;i++){
    uv[2*i]=size*(.5+(pos.getX(i)+pos.getY(i)*slope.x)/span);
    uv[2*i+1]=size*(.5+(pos.getZ(i)+pos.getY(i)*slope.y)/span);
  }
  const ids=geometry.index!.array;
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2];
    const kind=ink.getW(a);
    if(kind===7 || (kind>=32 && kind<96))continue;
    const ax=uv[a*2],ay=uv[a*2+1],bx=uv[b*2],by=uv[b*2+1],cx=uv[c*2],cy=uv[c*2+1];
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay;
    const det=dx*ey-dy*ex;
    if(Math.abs(det)<.001)continue;
    // A sample is always at the pixel centre. Exclude empty rows and
    // columns before evaluating barycentric coordinates for small details.
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(size-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(size-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(x1<x0||y1<y0)continue;
    const ha=pos.getY(a),hb=pos.getY(b),hc=pos.getY(c);
    for(let y=y0;y<=y1;y++){
      const row=y*size,ku=(y+.5-ay)*ex,lv=(y+.5-ay)*dx;
      for(let x=x0;x<=x1;x++){
        const u=x+.5-ax;
        const k=(u*ey-ku)/det,l=(lv-u*dy)/det;
        if(k<0||l<0||k+l>1) continue;
        const h=(1-k-l)*ha+k*hb+l*hc;
        const idx=row+x;
        data[idx]=Math.max(data[idx],Math.min(255,Math.round(h*6)));
      }
    }
  }
  if(trees?.length)bakeCrowns(data,trees,slope,span);
  const map=new THREE.DataTexture(data,size,size,THREE.RedFormat);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export type DistrictFinish={foliage?:string[];vertex?:string;texture?:()=>THREE.DataTexture;fragment:string};

export function districtMaterial(u:Light, shadow:THREE.Texture,span:number,boat=false,yaw=0,bearing?:readonly [number,number],finish?:DistrictFinish,street?:THREE.Texture) {
  const ornament=finish?.texture?.();
  const material=new THREE.ShaderMaterial({
    uniforms:{...u,...(ornament ? {uOrnament:{value:ornament}} : {}),streetField:{value:street??null},relief:{value:shadow},reliefSlope:{value:shadowSlope(yaw,bearing)},extent:{value:span},boat:{value:boat?1:0}},
    side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 ink;
      varying vec4 paint;
      varying vec3 p,w;
      uniform float uTime;
      void main(){
        p=position;
        float kind=ink.w;
        if(kind==4. || kind==${smallFirInk}.){
          p.x+=(kind==${smallFirInk}. ? .012 : .088)*sin(uTime*1.1+p.y*1.7+p.z);
          kind=4.;
        }
        ${finish?.vertex ?? ''}
        if(kind>=32. && kind<96.){
          // Tianjin Eye. Rotate each spoke, translate each cabin by its pivot's displacement.
          float a=uTime*.037;
          mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
          vec2 offset=p.xy-vec2(0.,7.91);
          if(kind>=64.){
            float sector=6.2831853/48.;
            float phase=floor(atan(offset.y,offset.x)/sector+.5)*sector;
            offset=6.21*vec2(cos(phase),sin(phase));
            kind-=64.;
          }else kind-=32.;
          p.xy+=turn*offset-offset;
        }
        vec3 pigment=pow(ink.rgb/255.,vec3(2.2));
        if(kind==96.)pigment=ink.rgb/255.;
        if(kind==98.)pigment=ink.rgb*vec3(1.,1.,1./255.);
        paint=vec4(pigment,kind);
        w=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`
      ${commonUniformsGLSL}
      ${finishesGLSL}
      ${windowGlassGLSL}
      uniform float extent,boat;
      uniform sampler2D relief,streetField;
      ${ornament ? 'uniform sampler2D uOrnament;' : ''}
      uniform vec2 reliefSlope;
      float occlusion(vec2 uv,float y){
        float gap=texture2D(relief,uv).r*42.5-y;
        return smoothstep(.19,.89,gap);
      }
      float shelter(vec3 p,float dist){
        vec2 uv=.5+(p.xz+p.y*reliefSlope)/extent;
        if(boat>.5 || any(greaterThan(abs(uv-.5),vec2(.499))))return 0.;
        float center=occlusion(uv,p.y);
        if(dist>100.)return center;
        // A weighted cross softens low sun penumbrae on nearby terraces and eaves.
        vec2 tap=vec2(.96/${RELIEF_SIZE}.0,0.);
        float ring=occlusion(uv+tap,p.y)+occlusion(uv-tap,p.y)
          +occlusion(uv+tap.yx,p.y)+occlusion(uv-tap.yx,p.y);
        return mix(center,center*.36+ring*.16,1.-smoothstep(55.,100.,dist));
      }
      varying vec3 p,w;
      varying vec4 paint;
      void main(){
        vec3 n=normalize(cross(dFdx(w),dFdy(w)));
        vec3 v=normalize(cameraPosition-w);
        float dist=length(cameraPosition-w);
        float k=floor(paint.a+.5);
        vec3 base=k==98.?vec3(.044,.102,.164):(k==96.?vec3(.083,.067,.058):paint.rgb);
        float cover=shelter(p,dist);
        float shade=1.-cover*.79;
        float sun=max(0.,dot(n,uSunDir))*shade;
        float side=.5+.5*dot(n,normalize(vec3(.6,.5,.8)));
        float lit=max(uNight,uDusk*.88);
        vec3 gold=vec3(1.,.42,.103);
        vec3 light=vec3(.148,.171,.223)*(.56+.68*side)*(.67+.33*shade)+uSunColor*sun*uSunI*1.15;
        light=mix(light,vec3(.024,.042,.091)*(.5+.81*side),uNight);
        // Warm reflected light rises from the street. Sheltered walls retain cool sky fill.
        float facing=1.-abs(n.y);
        float street=exp(-max(p.y,0.)*.36);
        light+=vec3(.102,.049,.021)*facing*street*(.41+.59*lit);
        light+=vec3(.023,.036,.064)*cover*(.35+.65*side);
        vec3 col=base*light;
        // Use local normals for texture projection so a rotated site keeps the same grain.
        vec3 localN=normalize(cross(dFdx(p),dFdy(p)));
        vec2 wall=vec2(abs(localN.z)>abs(localN.x)?p.x:p.z,p.y);
        vec2 plane=abs(localN.y)>.62?p.xz:wall;
        vec4 grain=grainAt(plane*.47);
        vec3 reflectedRay=reflect(-v,n);
        float rimLight=pow(1.-clamp(dot(v,n),0.,1.),3.);
        float glint=pow(max(dot(reflectedRay,uSunDir),0.),24.)*uSunI;
        if(k==0.){
          // Fibres align vertically on posts and run along the top of rails.
          float timber=smoothstep(.015,.11,base.r-1.34*base.g);
          float grainLine=plane.x*33.+grain.a*2.+grain.g*.31;
          float fibre=edgeBand(grainLine,.11,fwidth(grainLine))-.22;
          float pores=grain.g*.84+grain.a*.32-.14*fibre;
          col*=1.+mix(.38*grain.b+.31*grain.r,pores,timber);
          float varnish=pow(max(0.,dot(reflectedRay,uSunDir)),7.)*uSunI;
          col+=vec3(.113,.066,.036)*timber*(.69+.54*grain.a)*shade*(varnish+.37*rimLight);
          col+=(.09*rimLight+.41*glint)*base;
          col+=base*timber*(.12+.14*lit)*(.25+.75*shade);
          col+=base*(1.-timber)*.085*lit*side;
        }
        if(k==1.) col+=gold*(.72+lit*(1.86+.21*sin(2.*uTime+p.y)));
        if(k==2.){
          vec2 roof=abs(localN.x)>abs(localN.z)?p.zx:p.xz;
          // Raking light across ridge caps, with cool tiles in the lee.
          float rake=.5+.5*dot(n,normalize(vec3(-.42,.79,.46)));
          col+=base*(.075+.22*lit)*(.32+.68*rake)*(.51+.49*shade);
          col+=vec3(.043,.065,.091)*rimLight*(.43+.57*rake);
          col+=mix(vec3(.014,.026,.041),uHorizon*.22,rimLight)*(.46+shade);
          col=glazedCourses(col,roof*vec2(8.6,6.4),base,grain.a,sun);
          col+=vec3(1.,.62,.23)*(.05+.95*base.r)*pow(max(dot(reflect(-v,n),uSunDir),0.),14.)*.46;
        }
        // Traditionally glazed timber remains diffuse. Inset slate-blue
        // window units, in contrast, use the clear glazing model below.
        bool clearPane=k==3. && base.b>base.r*1.06 && boat<.5;
        if(((k==3. && !clearPane) || k==23.) && abs(n.y)<.5){
          vec2 cell=wall*(boat>.5?vec2(4.,3.1):vec2(2.04,1.54));
          // Narrow timber bays at the canal, with a transom over the paper screen.
          if(k==23.){
            cell=wall*vec2(5.45,1.5)-vec2(0.,.94);
            if(p.y>1.93 && max(abs(p.x),abs(p.z))<1.)cell.y=p.y-1.936;
          }
          vec2 f=fract(cell);
          vec2 aa=fwidth(cell);
          float frame=max(edgeBand(cell.x,.086,aa.x),edgeBand(cell.y,.147,aa.y));
          float room=h1(floor(cell*vec2(.5,1.)));
          float screen=lattice(cell*vec2(2.,3.));
          vec3 paper=mix(vec3(.23,.11,.042),vec3(.069,.037,.027),f.y);
          paper+=gold*lit*(.26+1.23*room)*(.72+.28*shade);
          if(k==23.){
            frame=max(frame,edgeBand(cell.y-.49,.027,aa.y));
            // Transom lattice and warm diffusion through the lower paper panels.
            float diamond=lattice(vec2(cell.x+cell.y*3.,cell.x-cell.y*3.));
            screen=max(screen,diamond*smoothstep(.47,.52,f.y));
            float diffusion=.21+.79*lit;
            paper*=vec3(1.21,.85,.5)*(.46+1.14*f.y)*(.9+grain.g*.27);
            paper+=vec3(.34,.12,.037)*diffusion*(1.-abs(f.x*2.-1.));
            paper*=.84+.16*cos(cell.x*2.3);
          }
          float reveal=edgeBand(cell.x,.143,aa.x);
          float lintel=edgeBand(cell.y-.806,.072,aa.y);
          float distanceFade=smoothstep(.32,1.1,max(aa.x,aa.y));
          float roomLevel=mix(.38+1.13*smoothstep(.19,.8,room),.91,distanceFade);
          paper*=mix(1.,roomLevel,.73*lit)*(1.-.36*reveal-.23*lintel);
          vec2 drift=roomRay(w,cell,v,n)*.058;
          vec2 curtain=f+drift;
          float recess=smoothstep(.0,.19,min(min(curtain.x,1.-curtain.x),1.-curtain.y));
          paper*=mix(.58+.42*recess,1.,distanceFade);
          paper+=skyBand(reflectedRay)*(.026+.11*rimLight)*shade;
          col=mix(col*(1.+grain.g*.6),paper,(1.-frame)*(1.-.74*screen));
          col+=gold*lit*.041*frame;
          if(uIsShanghai>.5 && boat<.5){
            float offices=.36+.64*smoothstep(.09,.56,room);
            col*=mix(vec3(.34,.41,.52),vec3(1.,.82,.64),lit*offices);
          }
        }
        // A panel with its own UVs already has a modelled frame. Never
        // superimpose a second repetitive floor grid over that opening.
        if((k==6. || k==16. || k==26. || k==96. || k==98. || clearPane) && abs(n.y)<.65){
          bool office=k==6. || k==16. || k==98.;
          bool fitted=k==96.;
          vec2 pitch=k==6.?vec2(3.5,2.4):vec2(3.12,2.42);
          vec2 grid=office?wall*pitch:wall*vec2(2.11,2.07);
          if(k==98.)grid=paint.xy;
          if(fitted)grid=clamp(paint.xy,vec2(.0001),vec2(.9999));
          vec2 aa=max(fwidth(grid),vec2(.001));
          vec2 slope=roomRay(w,grid,v,n);
          vec2 id=floor(grid)+(k==98.?floor(paint.z*137.+.5):0.);
          float suite=h1(vec2(floor(id.x/3.),id.y)+uDistrict*.27);
          float floorKey=h1(vec2(id.y,uDistrict*.72));
          float key=fitted?paint.b:h1(id+uDistrict*1.23);
          float level=smoothstep(.39,.68,office?.65*suite+.35*floorKey:key);
          float farPane=smoothstep(.22,.82,max(aa.x,aa.y));
          float power=lit*mix(.077+(office?1.58:1.04)*level,.41+.14*floorKey,farPane);
          power*=suiteLight(office?suite:key,fitted?key:floorKey,office?1.:0.,1.-farPane);
          if(k==98.)power*=1.18;
          vec3 lamp=office?mix(vec3(.55,.79,1.),vec3(1.,.676,.36),smoothstep(.37,.86,floorKey))
                          :mix(vec3(1.,.44,.14),vec3(1.,.79,.45),key);
          vec3 image=windowSky(reflectedRay,rimLight,min(p.y*.055,1.),uDistrict*.22,lit);
          vec3 casing=col+base*.064*lit;
          vec2 inset=vec2(.175,.145);
          if(office){
            inset=k==98.?vec2(.018,.055):vec2(.043,.099);
            float arc=.5+.5*sin(dot(reflectedRay,vec3(6.7,2.2,4.7))+p.y*.13);
            image=image*vec3(.58,.83,1.)+base*(.062+.17*sun)+vec3(.058,.105,.157)*pow(arc,5.);
            casing=base*(.11+.48*sun)+vec3(.018,.029,.047)*(.61+.39*side);
          }else if(fitted || clearPane){
            casing=vec3(.128,.095,.069)*(.38+.61*sun);
            inset=fitted?vec2(.027,.032):vec2(.018,.029);
            image*=.62;
          }
          col=glazedBay(grid,aa,slope,inset,casing,image,lamp,power,key,office?1.:0.,lit);
          col*=.81+.19*shade;
        }
        if(k==97.){
          // MASP. Both exhibition floors are open plans behind the physical
          // steel frame. Project the sightline to the gallery, art stands and
          // suspended ceiling rails, independently of the exterior mullions.
          float upper=step(2.2,p.y);
          float floorY=mix(1.216,2.293,upper);
          float dy=mix(.929,.527,upper);
          vec2 grid=vec2(wall.x/.44,(p.y-floorY)/dy);
          vec2 slope=roomRay(w,grid,v,n)*vec2(dy/.44,1.);
          vec2 aa=max(fwidth(grid),vec2(.001));
          float h=clamp(grid.y,.001,.999);
          float hit=min(2.34,mix(h,1.-h,step(.0,slope.y))/max(abs(slope.y),.0001));
          vec2 inside=vec2(grid.x,h)+hit*slope;
          float ceiling=step(.994,inside.y);
          float cove=sashLine(h,.035,aa.y)+sashLine(h-1.,.045,aa.y);
          float panel=abs(fract(inside.x*.28)-.5);
          float spread=.6+.4*cos(inside.x*1.78);
          vec3 hall=mix(vec3(.097,.092,.081),vec3(.29,.266,.22),smoothstep(.0,.75,inside.y));
          hall*=.47+.49*spread;
          hall*=1.-.34*sashLine(panel-.41,.026,aa.x);
          float track=sashLine(inside.y-.909,.018,aa.y)*step(2.33,hit);
          float spot=sashLine(panel-.23,.045,aa.x);
          float floorLight=exp(-abs(panel-.23)*12.)*(1.-smoothstep(.05,.45,inside.y));
          hall+=vec3(.133,.103,.069)*floorLight*lit;
          hall+=vec3(.54,.397,.222)*spot*track;
          hall+=vec3(.48,.394,.235)*ceiling*sashLine(fract(hit*1.53)-.5,.047,aa.y);
          // Two layers of easels. Vary the centres, dimensions and edges
          // so that a gallery is visible through one continuous glass sheet.
          for(int i=0;i<2;i++){
            float depth=1.39-float(i)*.87;
            vec2 display=vec2(grid.x,h)+slope*depth;
            float centre=display.x*.493+.36*upper+.38*float(i);
            float key=h1(vec2(floor(centre),upper+depth));
            float extent=.119+.098*key;
            vec2 uv=vec2(fract(centre)-.5,display.y-.49);
            float mask=step(depth,hit)*smoothstep(.13,.31,key);
            float border=max(abs(uv.x)-extent,abs(uv.y)-.139-.104*(1.-key));
            float mount=mask*(1.-smoothstep(-.009,.009,border));
            float stand=mask*sashLine(uv.x,.012,aa.x)*step(display.y,.38);
            float stroke=noise(uv*vec2(15.,22.)+key*49.);
            vec3 pigment=mix(vec3(.056,.079,.083),vec3(.316,.149,.059),stroke);
            pigment=mix(pigment,vec3(.27,.25,.184),smoothstep(.0,.11,uv.y-.128*stroke));
            vec3 printColor=mix(pigment,vec3(.044,.033,.028),smoothstep(-.021,-.008,border));
            hall=mix(hall,printColor,mount)*(1.-.64*stand);
          }
          // Ceiling light bar and the diagonal shadow of the outer fins.
          vec2 inner=vec2(grid.x,h)+slope*.23;
          float rail=sashLine(inner.y-.84,.021,aa.y)*step(.23,hit);
          hall=hall*vec3(1.,.908,.756)*(.54+1.63*lit);
          hall+=rail*vec3(.78,.628,.404)*(.38+lit)*step(.12,fract(inner.x*.5));
          vec3 image=windowSky(reflectedRay,rimLight,.3,.64,lit);
          float fin=abs(fract(grid.x+.23*h+.5)-.5);
          float reflectedLight=.5+.5*cos(reflectedRay.x*14.+reflectedRay.z*7.+wall.x*.39);
          image+=vec3(.064,.118,.156)*reflectedLight*reflectedLight*(1.-.69*lit);
          col=hall*(.68-.38*rimLight)+image*vec3(.56,.87,1.09)+vec3(.003,.016,.021);
          col*=(1.-.53*cove)*(.72+.28*smoothstep(.0,.18,fin));
        }
        if(k==24.){
          // Backlit silk, with darker bindings and a warm core.
          float rib=edgeBand(p.y*58.,.056,fwidth(p.y)*58.);
          float core=pow(max(0.,dot(v,n)),2.)*(1.-abs(localN.y));
          col=vec3(.74,.038,.014)*(.31+.29*shade+.77*lit);
          col+=vec3(1.,.297,.058)*lit*core*1.45;
          col*=1.-.27*rib+.17*grain.g;
        }
        if(k==25.){
          float lantern=pow(abs(sin(p.y*3.18)),3.);
          col+=base*(.17+.75*lit*lantern+.22*rimLight)*(1.+grain.g*.74);
          float gleam=pow(max(0.,dot(reflectedRay,normalize(vec3(.83,.15,.53)))),12.);
          col*=.61+.42*side+.42*grain.g;
          col+=gold*lit*(.023+.068*rimLight+.19*gleam);
        }
        if(k==14.){
          vec2 tile=wall*vec2(1.35,3.14);
          vec2 footprint=fwidth(tile);
          tile.x+=.5*mod(floor(tile.y),2.);
          float wash=pow(.5+.5*cos(p.z*6.98+p.y*.068),3.);
          vec3 stone=cutStone(tile,footprint,grain,vec2(.018,.033),sun,facing);
          col=base*stone*(light+vec3(1.,.587,.24)*lit*(.12+.32*wash)*(.45+.55*shade));
          col*=.73+.27*smoothstep(.42,2.,p.y);
        }
        if(k==15.){
          float verdigris=.68+.57*noise(p.xz*3.+p.y)+grain.a*.81;
          float shine=pow(max(dot(reflect(-v,n),uSunDir),0.),16.);
          col=base*verdigris*(light+.18)+vec3(.39,.69,.77)*shine*.32;
          vec2 seams=wall*vec2(2.4,4.);
          vec2 footprint=fwidth(seams);
          seams.x+=.5*mod(floor(seams.y),2.);
          float groove=max(edgeBand(seams.x,.035,footprint.x),edgeBand(seams.y,.058,footprint.y));
          float roll=edgeBand(seams.x-.067,.03,footprint.x);
          col+=vec3(.056,.085,.072)*roll*(.14+.63*sun+.56*rimLight);
          col+=vec3(.009,.063,.055)*lit*(.78+.61*side);
          col*=1.055+.23*(h1(floor(seams))-.5)*(1.-smoothstep(.31,1.,max(footprint.x,footprint.y)))-.31*groove;
          col+=vec3(.034,.061,.05)*rimLight;
        }
        if(k==4.){
          float cluster=noise(p.xz*8.+p.y*3.7);
          col+=base*(.03+.27*side)*(.49+cluster)+vec3(.004,.012,.004);
          col+=base*rimLight*(.14+.11*lit);
          col*=.91+.42*grain.a;
        }
        if(k==5. || k==8.){
          vec2 grid=k==8.?p.xz*vec2(1.5,2.):plane*vec2(1.43,3.);
          vec2 footprint=fwidth(grid);
          grid.x+=.5*mod(floor(grid.y),2.);
          vec3 reliefColor=cutStone(grid,footprint,grain,vec2(.019,.033),sun,facing);
          col+=base*(.08+.12*lit)*(.54+.46*shade);
          // Sky catches polished areas between paving joints.
          if(k==8.)col+=uHorizon*(.03+.15*rimLight)*smoothstep(-.27,.19,grain.a)*shade;
          col*=reliefColor;
          if(k==5.){
            float wash=pow(.5+.5*cos(wall.x*3.62),3.);
            float lift=exp(-max(0.,p.y-.36)*.52);
            col+=base*vec3(.53,.259,.087)*lit*facing*lift*(.19+.81*wash);
            col*=.72+.32*side+.14*sun;
          }
        }
        ${finish?.fragment ?? ''}
        if(k==7.){
          vec2 q=p.xz;
          float a=noise(q*vec2(1.8,9.)+uTime*.83),b=noise(q*vec2(.8,3.8)-uTime*.61);
          float edge=smoothstep(2.,5.4,abs(q.x)+a*.7);
          float flare=pow(max(0.,sin(q.x*1.83+b*1.97)),12.)*smoothstep(.52,.87,a);
          col=mix(vec3(.014,.106,.098),vec3(.004,.033,.042),edge*.86+.14*b);
          col*=.43+.64*shade;
          col+=vec3(.05,.092,.085)*a*b+vec3(.069,.093,.117)*pow(1.-abs(v.y),3.);
          col*=1.-.72*uNight;
          col+=gold*(.31+lit)*flare*(.11+.79*edge);
          col+=vec3(.074,.119,.104)*smoothstep(.66,.99,a*b);
        }
        if(k==17.)col+=base*(.17+.93*lit)*(.59+.41*side);
        // Engraved, gilded lintels and the glazed panels of rose windows.
        if(k==20.){
          vec2 panel=vec2(wall.x*2.3,wall.y*4.2);
          float fret=edgeBand(panel.x+panel.y,.062,fwidth(panel.x+panel.y));
          fret=max(fret,edgeBand(panel.x-panel.y,.062,fwidth(panel.x-panel.y)));
          col=base*(light+.25+.12*grain.g)+gold*fret*(.22+.26*lit)*shade;
        }
        if(k==21.)col=base*(.61+1.21*lit+.24*side)+.15*rimLight+glint*.31;
        if(k==22.){
          // The translucent theatre shells catch the warm sky along their edges.
          float pearl=.5+.5*cos(.47*p.y+.63*p.x+.21*uTime);
          vec3 silk=mix(vec3(.21,.47,.71),vec3(.89,.60,.46),pearl);
          col=base*(light+.11)+silk*(.16+.32*lit+.24*rimLight);
          col+=skyBand(reflectedRay)*(.13+.39*rimLight)+.24*glint;
        }
        if(k==18.){
          vec3 hue=.51+.49*cos(vec3(.3,2.4,4.5)+p.y*.166-uTime*.34);
          float sweep=.5+.5*cos(p.y*.43-p.x*.36+uTime*.59);
          col=base*(.09+.43*sun+.22*side)+(.14+.86*lit)*hue*(.24+.46*sweep+.33*rimLight);
          col+=vec3(.46,.76,.91)*glint*.74;
        }
        if(k==19.){
          float panel=.55+.42*dot(n,normalize(vec3(.9,.7,.6)));
          float sheen=pow(max(0.,dot(reflectedRay,normalize(vec3(.65,.55,.45)))),9.);
          float joint=edgeBand(atan(p.z,p.x)*3.81972,.019,fwidth(p.x)*1.5);
          col=base*(.054+.73*panel*panel+.28*sun+.089*lit+.26*grain.b)*(1.-.32*joint);
          col+=vec3(.38,.176,.083)*rimLight+vec3(.68,.34,.22)*sheen;
          col+=vec3(1.,.62,.34)*pow(max(dot(reflect(-v,n),uSunDir),0.),31.)*.48;
        }
        if(k==10.) col+=gold*(.046+lit*1.27);
        if(k==11.) col+=vec3(1.,.07,.005)*(.32+.68*lit);
        if(k==13.) col+=vec3(1.,.08,.015)*(.16+lit*1.8)*pow(.5+.5*sin(p.z*1.6-uTime*3.),11.);
        if(k==12.) col+=vec3(1.,.76,.34)*(.16+lit*1.8)*pow(.5+.5*sin(p.z*1.6+uTime*3.*sign(p.x)),11.);
        if(k==5. || k==8. || k==14. || k==0. || k==2.){
          col*=1.-cover*(.13+.14*max(0.,n.y))*(1.-.65*uNight);
        }
        // The little pools belong to the fixtures, so they stay put during orbit.
        ${street ? `
        if(p.y<3.1 && k!=7. && k!=1. && k!=10. && k!=17. && k!=21.){
          vec2 uv=p.xz/min(extent,88.);
          vec2 field=texture2D(streetField,uv+.5).rg;
          field*=1.-smoothstep(.45,.5,max(abs(uv.x),abs(uv.y)));
          float decay=exp(-max(0.,p.y-.33)*1.85);
          col*=1.-field.r*decay*(.31+.34*abs(n.y));
          col+=vec3(1.,.48,.158)*(.048+base*.53)*lit*field.g*decay*(1.-.44*field.r);
        }` : ''}
        gl_FragColor=vec4(finishColor(cityAir(col,w,dist)),1.);
      }`,
  });
  if(ornament)material.addEventListener('dispose',()=>ornament.dispose());
  return material;
}
