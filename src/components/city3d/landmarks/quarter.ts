import {ShapeUtils,Vector2} from 'three';
import {UNIT,type CityFile,type Terrain} from '../city-data';
import {quarters} from '../districts';
import {resolveCityPalette} from '../city-theme';
import {DistrictModel,ivory,type V} from './district-kit';
import {brass,steel} from './places';

const glass=16,metal=0x334256;
const heritage=new Set(['euro-classic','mediterranean','cn-imperial']);

// Non-rectangular low buildings cannot use a rectangular roof instance.
// Subdivide the actual concave polygon, raising interior samples according to
// distance from the closest eave. Shared samples give neighbouring faces the
// same height, including the valleys around inner corners.
function tiledRoof(m:DistrictModel,ring:V[],top:number,tone:number,steep:boolean){
  const contour=ring.map(([x,,z])=>new Vector2(x,z));
  const faces=ShapeUtils.triangulateShape(contour,[]);
  const edges=contour.map((a,i)=>{
    const b=contour[(i+1)%contour.length],dx=b.x-a.x,dz=b.y-a.y;
    return {a,dx,dz,den:Math.max(1e-9,dx*dx+dz*dz)};
  });
  const ids=new Map<string,number>();
  function sample(x:number,z:number){
    const key=Math.round(x*1000)+','+Math.round(z*1000);
    const existing=ids.get(key);
    if(existing!==undefined)return existing;
    let dist=Infinity;
    for(const {a,dx,dz,den} of edges){
      const u=x-a.x,v=z-a.y,t=Math.max(0,Math.min(1,(u*dx+v*dz)/den));
      dist=Math.min(dist,(u-t*dx)**2+(v-t*dz)**2);
    }
    const h=Math.sqrt(dist)*(steep ? .61 : .39);
    const vertex=m.point([x,top+.045+Math.min(steep ? .84 : .61,h),z],tone,2);
    ids.set(key,vertex);
    return vertex;
  }
  for(const face of faces){
    const [a,b,c]=face.map(i=>contour[i]);
    const n=4;
    let prev:number[]=[];
    for(let i=0;i<=n;i++){
      const row:number[]=[];
      for(let j=0;j<=n-i;j++){
        row.push(sample((a.x*(n-i-j)+b.x*i+c.x*j)/n,(a.y*(n-i-j)+b.y*i+c.y*j)/n));
        if(!i)continue;
        m.ids.push(prev[j],prev[j+1],row[j]);
        if(j)m.ids.push(prev[j],row[j],row[j-1]);
      }
      prev=row;
    }
  }
}

/** Dress the actual walls in the extrusion pass. The underlying map still owns
 * every footprint, party wall and roof. All ornament shares one indexed mesh. */
export function buildQuarter(m:DistrictModel,id:string,map:CityFile,terrain:Terrain){
  const plan=quarters[id]!;
  const {x,z}=plan,origin=terrain.at(x,z);
  const palette=resolveCityPalette(id);
  const warm=parseInt(palette.landmarkWarm.slice(1),16);
  const cool=parseInt(palette.landmarkCool.slice(1),16);
  const historic=heritage.has(palette.id);
  const tiles=palette.roofs.map(s=>parseInt(s.slice(1),16));
  const wallColors=palette.walls.map(s=>parseInt(s.slice(1),16));
  // Reserve a share for every building, including streets with complex outlines.
  const budget=36000;
  let used=0;
  for(const [rank,index] of plan.parcels.entries()){
    const b=map.buildings[index];
    // Keep the base map usable during a rolling update of the map assets.
    if(!b || b.f || b.p.length<6)continue;
    const ring:V[]=[];
    let y=Infinity,area=0;
    for(let i=0;i<b.p.length;i+=2){
      const px=b.p[i]/UNIT,pz=b.p[i+1]/UNIT;
      y=Math.min(y,terrain.at(px,pz)-origin-.2);
      area+=px*b.p[(i+3)%b.p.length]-pz*b.p[(i+2)%b.p.length];
      ring.push([px-x,0,pz-z]);
    }
    const height=b.h/10,top=y+height;
    const tower=height>5.5,stone=wallColors[index%4];
    const outline=ring.map((a,j)=>{
      const c=ring[(j+1)%ring.length],dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz);
      return {a,dx,dz,len};
    }).filter(edge=>edge.len>.28).sort((a,b)=>b.len-a.len);
    const start=m.xyz.length/3;
    const allowance=rank===0?6000:Math.floor((budget-used)/(plan.parcels.length-rank));
    if(!tower && ring.length!==4 && ring.length*15<allowance*.5 && palette.id!=='desert-gold'){
      tiledRoof(m,ring,top,tiles[index%4],historic);
    }
    for(const [side,{a,dx,dz,len}] of outline.entries()){
      const left=()=>allowance-(m.xyz.length/3-start);
      if(left()<48)break;
      const nx=Math.sign(area)*dz/len,nz=-Math.sign(area)*dx/len;
      const at=(t:number,h:number,d=.055):V=>[a[0]+dx*t+nx*d,h,a[2]+dz*t+nz*d];
      const bar=(h:number,r:number,color:number,kind=0,d=.066)=>m.beam(at(0,h,d),at(1,h,d),r,color,kind);
      const facade=(low:number,high:number,d:number,color:number,kind:number)=>
        m.surface([[at(0,low,d),at(1,low,d)],[at(0,high,d),at(1,high,d)]],color,kind,false);
      // Anchor the window grid to the surveyed facade, behind raised courses.
      facade(y+.05,top,.042,tower?0x365672:stone,tower?glass:26);
      bar(top,.053,stone);
      bar(top-.071,.019,tower?cool:warm,17);
      m.beam(at(0,y),at(0,top+.08),.045,tower?steel:stone);
      const storey=Math.min(.56,height*.45);
      if(len>.64){
        facade(y+.12,y+storey,.065,0x714c36,3);
        bar(y+storey,.041,brass);
        m.garlands.push([at(.02,top+.076,.11),at(.98,top+.076,.11)]);
      }
      if(side===0&&len>.85&&height>.7&&left()>100){
        const l=.5-Math.min(.39,.88/len),r=1-l;
        const h=y+storey+.06;
        m.surface([[at(l,h,.08),at(r,h,.08)],[at(l,h-.05,.39),at(r,h-.05,.39)]],
          tower?steel:historic?0x833a31:0x24535a,0,false);
        m.beam(at(l,h-.05,.39),at(r,h-.05,.39),.022,warm,17);
        for(const t of [l,r])m.beam(at(t,h,.09),at(t,y+.08,.09),.033,brass);
        m.lamp(...at(.5,h-.1,.26),.055);
      }
      const bays=Math.min(rank===0?20:9,Math.floor(len/(tower ? .49 : .59)));
      for(let j=1;j<bays&&left()>16;j++){
        const u=j/bays;
        m.beam(at(u,y+storey),at(u,top+.046),tower ? .022 : .033,tower?steel:stone);
        if(!tower&&historic&&left()>40){
          const w=Math.min(.16/len,.4/bays);
          for(const sign of [-1,1])m.beam(at(u+sign*w,top-.26),at(u,top-.1),.022,ivory);
        }
      }
      for(let h=top-(tower?1.52:.48);h>y+storey+.22&&left()>=16;h-=tower?1.52:.48){
        bar(h,.021,tower?metal:stone);
        if(tower&&rank<4)bar(h+.051,.013,cool,17);
      }
    }
    used+=m.xyz.length/3-start;
  }
  // Sample both sides of real streets, including the local elevation at each post.
  for(const [index,j] of plan.roads){
    if(!map.roads[index] || j<2 || j+1>=map.roads[index].p.length)continue;
    const {p,w}=map.roads[index],ax=p[j-2]/UNIT,az=p[j-1]/UNIT;
    const dx=p[j]/UNIT-ax,dz=p[j+1]/UNIT-az,len=Math.hypot(dx,dz);
    if(!len)continue;
    for(const s of [-1,1]){
      const edge=s*(Math.max(.43,w/10)*.5+.115)/len;
      const pos=(t:number):V=>{
        const px=ax+t*dx+edge*dz,pz=az+t*dz-edge*dx;
        return [px-x,terrain.at(px,pz)-origin,pz-z];
      };
      const [px,y,pz]=pos(.24);
      m.beam([px,y-.11,pz],[px,y+.59,pz],.024,metal);
      m.lamp(px,y+.64,pz,.069);
      if(len>3)m.tree(...pos(.69),.39+Math.min(.35,w*.015));
      const [qx,h,qz]=pos(.89);
      m.beam([px,y+.024,pz],[qx,h+.024,qz],.026,stoneKerb);
    }
  }
}
const stoneKerb=0xab9988;
