import {approach} from './approach';
import * as THREE from 'three';
import {DistrictModel,type V} from '../landmarks/district-kit';
import type {Moment,Visitor} from './types';
import {heights,sleeve} from './visitors';

// Each articulated pose shares the street's index and draw. The last two
// ink bytes of information (actor number and joint) fit in the material id.
export const gestures=['wave','look','sip','photo','chat','fan','play','walk'] as const;
function visitor(m:DistrictModel,[x,z,angle,coat,action]:Visitor,i:number,wear?:Moment['wear']) {
  const start=m.xyz.length;
  const k=32+i*8,skin=[0xce875f,0xf3bc8b,0xb77a51,0xf5c598,0x915037][(i+coat)%5];
  const hair=[0x312536,0x301f1c,0x61322b,0x1d2330,0x9b5933][(i+coat)%5];
  const dark=0x23243a,pants=[0x39455b,0x5a4240,0x29364a][i%3],trim=i%2?0xffbf56:0xffead0;
  const walking=action==='walk',long=(coat+i)%3===1&&!walking;
  // Cross sections [height, half width, half depth, fore-aft offset].
  // The shoulder seam, wrist, chin and heel stay separate in profile.
  type Section=[number,number,number,number?];
  function loft(rows:Section[],colour:number,joint:number,cx=0,sides=8){
    m.surface(rows.map(([y,w,d,cz=0])=>Array.from({length:sides},(_,j):V=>{
      const a=j*Math.PI*2/sides;
      return [cx+w*Math.cos(a),y,cz+d*Math.sin(a)];
    })),colour,joint);
  }
  for(const sign of [-1,1]){
    const leg=k+(sign>0?3:4),foot=walking?0:sign*(action==='photo'?.015:action==='chat'?-.011:.007);
    const cx=sign*.013;
    loft([[.012,.007,.008,foot],[.029,.008,.009,foot*.7],[.055,.010,.011,.003+foot*.45],
      [.08,.012,.014,-.002],[.098,.011,.013]],pants,leg,cx,6);
    loft([[0,.008,.015,foot+.005],[.004,.009,.015,foot+.005]],0x473933,leg,cx,6);
    loft([[.004,.009,.015,foot+.005],
      [.011,.008,.012,foot+.003],[.016,.007,.007,foot]],dark,leg,cx,6);
  }
  const hem=long?.053:.081;
  loft([[hem,.029,.019],[.09,.025,.017],[.101,.022,.015],
    [.135,.030,.018],[.148,.029,.016],[.154,.021,.013],[.157,.009,.009]],coat,k);
  loft([[hem,.0295,.0194],[hem+.003,.029,.019]],trim,k);
  loft([[.145,.009,.008],[.164,.007,.008],[.175,.009,.008,.002]],skin,k);
  loft([[.151,.017,.013],[.16,.012,.010],[.161,.009,.009]],trim,k);
  // Folded facing, back yoke, welt pockets and a closure shaped around
  // the waist. Keep the middle open for the city's own apron or sash.
  for(const sign of [-1,1]){
    const j=sign;
    m.surface([[[j*.006,.154,.012],[j*.02,.15,.01]],
      [[j*.004,.143,.018],[j*.014,.14,.017]],[[j*.002,.121,.018],[j*.003,.122,.018]]],trim,k,false);
    m.surface([[[j*.005,.138,-.019],[j*.02,.14,-.014]],
      [[j*.008,.134,-.018],[j*.022,.137,-.013]]],pants,k,false);
    m.beam([j*.014,.099,.013],[j*.023,.088,.009],.0015,pants,k);
  }
  m.beam([0,.121,.017],[0,.091,.017],.0015,trim,k,.001);
  m.beam([0,.091,.017],[0,hem,.0195],.001,trim,k,.0013);
  // Tapered jaw, cheeks, brow, hairline and a low bun or swept fringe.
  loft([[.168,.005,.006,.006],[.173,.010,.011,.005],[.183,.014,.015,.002],
    [.193,.0145,.0155,.001],[.201,.009,.012],[.204,.002,.002]],skin,k+1);
  loft([[.174,.011,.008,-.007],[.187,.015,.012,-.004],[.194,.016,.016],
    [.203,.012,.012,-.001],[.206,.001,.001]],hair,k+1);
  for(const sign of [-1,1]){
    m.beam([sign*.004,.186,.016],[sign*.008,.1867,.0145],.0012,dark,k+1,.001);
    m.beam([sign*.013,.18,.002],[sign*.014,.185,.002],.002,skin,k+1);
    m.beam([sign*.013,.193,.008],[sign*.011,.189,.011],.003,hair,k+1,.0015);
  }
  m.beam([0,.185,.016],[0,.18,.019],.0015,skin,k+1,.002);
  m.beam([-.003,.176,.015],[.003,.176,.015],.0009,0x9e4945,k+1);
  if(i===0){
    m.lathe(0,0,[[.199,.023],[.202,.024],[.203,.019],[.217,.013],[.22,.001]],coat,k+1);
    wear?.[1](m);
  }else if(i%2===1){
    m.orb(0,.202,-.014,.009,.009,hair,k+1,6,3);
    m.beam([-.011,.199,-.014],[.011,.205,-.014],.0015,trim,k+1);
  }else{
    m.beam([-.018,.15,.011],[.022,.098,.016],.0026,0x613733,k);
    m.box(.023,.077,.012,.017,.023,.016,0x9c5031,k);
    m.box(.023,.092,.013,.019,.009,.018,0xc98340,k);
  }
  for(const sign of [-1,1])sleeve(m,sign,k,action,coat,trim,skin);
  const c=Math.cos(angle),s=Math.sin(angle),size=heights[i];
  for(let j=start;j<m.xyz.length;j+=3){
    const a=m.xyz[j]*size,b=m.xyz[j+2]*size;
    m.xyz[j]=x+c*a+s*b;m.xyz[j+1]*=size;m.xyz[j+2]=z-s*a+c*b;
  }
}

// Box corner coordinates live in the low bit of each colour channel.
// This keeps the existing vertex stride and stays registered to a shop
// even after the artist turns the entire stall to face the walking lane.
class StreetModel extends DistrictModel {
  override box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,kind=0){
    const first=this.ink.length;
    if((kind===3||kind===12)&&w>.08&&h>.07)kind=kind===3?16:17;
    else if(kind===0&&w>.07&&h>.045)kind=18;
    super.box(x,y,z,w,h,d,color,kind);
    if(kind<16||kind>21)return;
    // DistrictModel.box emits the four base corners then the four top corners.
    for(let i=0;i<8;i++){
      const a=first+i*4;
      this.ink[a]=(this.ink[a]&254)|((i^(i>>1))&1);
      this.ink[a+1]=(this.ink[a+1]&254)|(i>>2);
      this.ink[a+2]=(this.ink[a+2]&254)|((i>>1)&1);
    }
  }
}

export function streetModel(scene:Moment){
  const m=new StreetModel();
  scene.build(m);
  scene.craft?.[1](m);
  const stone=scene.mood==='snow'?0xabaead:scene.mood==='petals'?0xc09580:scene.mood==='leaves'?0xb68564:0x859099;
  // Retaining wall below the paving. Leave the centre of the steps open.
  m.box(0,-1.3,0,4.19,1.24,2.12,0x574949);
  m.box(0,-.082,0,4.24,.082,2.16,stone,14);
  approach(m,scene,stone);
  for(let i=0;i<3;i++)m.box(0,-.36,1.13+i*.107,1.2,.35-i*.014,.11,stone,14);
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++)m.box(sign*(1.46+j*.14),-.062,1.08,.135,.087,.13,0xd0b79b);
    for(const z of [-.87,.97]){
      const x=2.035*sign;
      m.box(x,0,z,.091,.086,.091,0x39404a);
      m.box(x,.086,z,.064,.078,.064,0xffb456,1);
      m.box(x,.164,z,.092,.015,.092,0x343544);
    }
  }
  scene.people.forEach((v,i)=>visitor(m,v,i,scene.wear));
  return m;
}

// Rasterise a small contact mask once, on the CPU. Soft shadows remain on
// the pavement even when the phone disables cascaded or real-time shadows.
export function pavement(m:DistrictModel,walker=-1) {
  const width=160,height=88,pixels=new Uint8Array(width*height*4);
  const p=m.xyz,t=m.ids;
  for(let i=0;i<t.length;i+=3){
    // A moving visitor casts two live contact shadows, never a baked ghost.
    if(walker>=0 && Math.floor((m.ink[t[i]*4+3]-32)/8)===walker)continue;
    const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
    if(Math.max(p[a+1],p[b+1],p[c+1])<=0)continue;
    const ax=p[a]*36+80,az=p[a+2]*36+44,bx=p[b]*36+80,bz=p[b+2]*36+44,cx=p[c]*36+80,cz=p[c+2]*36+44;
    const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
    if(Math.abs(det)<.001)continue;
    for(let j=Math.max(0,Math.ceil(Math.min(az,bz,cz)));j<=Math.min(height-1,Math.max(az,bz,cz));j++){
      for(let q=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));q<=Math.min(width-1,Math.max(ax,bx,cx));q++){
        const u=((q-ax)*(cz-az)-(j-az)*(cx-ax))/det,v=((j-az)*(bx-ax)-(q-ax)*(bz-az))/det;
        if(u<0||v<0||u+v>1)continue;
        const y=p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v;
        const offset=(j*width+q)*4;
        pixels[offset]=Math.max(pixels[offset],220/(1+4*y));
        const x=q+Math.round(y*13),z=j+Math.round(y*8);
        if(x<width&&z<height)pixels[(z*width+x)*4+1]=155;
      }
    }
  }
  // Store warm pools in the blue channel, with no per-pixel lamp loop at runtime.
  for(let n=0;n<m.bulbs.length;n+=3){
    const x=m.bulbs[n]*36+80,z=m.bulbs[n+2]*36+44;
    for(let j=Math.max(0,Math.round(z)-37);j<Math.min(height,z+37);j++)
      for(let q=Math.max(0,Math.round(x)-37);q<Math.min(width,x+37);q++){
        const i=(j*width+q)*4+2;
        pixels[i]=Math.min(255,pixels[i]+183/(1+((q-x)**2+(j-z)**2)*.009));
      }
  }
  const tex=new THREE.DataTexture(pixels,width,height);
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
