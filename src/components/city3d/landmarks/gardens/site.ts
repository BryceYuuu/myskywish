import {groundSampler} from '../../ground-geometry';
import {districts} from '../../districts';
import type {Terrain} from '../../city-data';
import {type DistrictModel,signs,tau,type V} from '../district-kit';

export type Plan = [number,number];
export const basalt=0x776e60, ivory=0xe1cfaf, shale=0x42516a;
export type Grove='poplar'|'fir'|'cedar'|'maple'|'olive'|'oak'|'cypress';
// Keep every footpath in the same local coordinate frame as the district.
function groundAt(id:string,terrain:Terrain) {
  const [cx,cz,,,yaw]=districts[id]!.site;
  const c=Math.cos(yaw),s=Math.sin(yaw),base=terrain.at(cx,cz);
  const at=groundSampler(terrain.elevation?.radiusWorld??800,terrain,id);
  return (lx:number,lz:number)=>at(cx+c*lx+s*lz,cz-s*lx+c*lz)-base;
}

/** Garden masonry joins the district mesh. Trees use one instanced batch
 * with the shared foliage atlas and wind shader. */
export class Site {
  readonly ground:(x:number,z:number)=>number;
  readonly park:number[]=[];
  private seed:number;
  private lanes:[number,number,number,number,number][]=[];
  constructor(readonly m:DistrictModel,id:string,terrain:Terrain) {
    this.ground=groundAt(id,terrain);
    this.seed=districts[id]!.code*101+5;
  }
  rand(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  // Small rocks, flower beds and ridges share a low irregular profile.
  mound(x:number,y:number,z:number,rx:number,rz:number,h:number,tone:number,kind=0){
    const m=this.m,a=this.rand()*tau;
    const rings=[[],[]] as [number[],number[]];
    const peak=m.point([x+rx*.19,y+h,z-rz*.15],tone,kind);
    for(let j=0;j<5;j++){
      const r=.89+.23*this.rand(),q=a+j*tau/5;
      const u=rx*r*Math.cos(q),v=rz*r*Math.sin(q);
      rings[0].push(m.point([x+u,y-h*.47,z+v],tone,kind));
      rings[1].push(m.point([x+.81*u,y+h*(.39+.35*this.rand()),z+.81*v],tone,kind));
    }
    m.join(...rings);
    for(let i=0;i<5;i++)m.ids.push(peak,rings[1][i],rings[1][(i+1)%5]);
  }
  // On a steep slope both the toe and the shoulder need their own elevations.
  // A flat bottom leaves a dark gap beneath the downhill edge.
  outcrop(x:number,z:number,rx:number,rz:number,h:number,tone:number){
    const a=this.rand()*tau,y=this.ground(x,z),rows:number[][]=[[],[],[]];
    const peak=this.m.point([x+.12*rx,y+h,z-.19*rz],tone,30);
    for(let j=0;j<9;j++){
      const r=.83+.28*this.rand(),q=a+j*tau/9;
      const u=rx*r*Math.cos(q),v=rz*r*Math.sin(q),e=this.ground(x+u,z+v);
      rows[0].push(this.m.point([x+u,Math.min(y,e)-.6,z+v],tone,30));
      rows[1].push(this.m.point([x+.91*u,e+h*(.16+.23*this.rand()),z+.91*v],tone,30));
      rows[2].push(this.m.point([x+.65*u,.74*y+.26*e+h*(.56+.34*this.rand()),z+.65*v],tone,30));
    }
    this.m.join(rows[0],rows[1]);
    this.m.join(rows[1],rows[2]);
    for(let i=0;i<9;i++)this.m.ids.push(peak,rows[2][i],rows[2][(i+1)%9]);
  }
  tree(x:number,z:number,r:number,style:Grove='oak',base=this.ground(x,z)){
    const column=style==='poplar'||style==='cypress';
    const size=r*(column?.81:style==='cedar'?1.1:style==='olive'?.87:1);
    const y=base+size*(style==='cedar'?.66:style==='olive'?.92:.97);
    this.park.push(x,y,z,size);
    // Upright crowns share the same trunk, but catch the wind at two levels.
    if(column||(style==='fir'&&this.rand()<.38))
      this.park.push(x+.067*r,y+r*(column?.81:.62),z-.061*r,size*.68);
    if(style==='maple'&&this.rand()<.24)
      this.park.push(x+.41*r,base+.46*r,z-.46*r,size*.6);
  }
  palm(x:number,z:number,h:number){
    const m=this.m,y=this.ground(x,z),q=this.rand()*tau;
    const p:V=[x+h*.098,y+h,z];
    m.beam([x,y-.15,z],p,h*.032,0x8b6546,0,h*.018);
    for(let i=0;i<9;i++){
      const a=i*2.4+q,r=h*(.39+.17*this.rand()),u=Math.cos(a),v=Math.sin(a);
      const to=(d:number,b:number,dy:number):V=>[p[0]+r*(d*u-b*v),p[1]+r*dy,z+r*(d*v+b*u)];
      const high=i%2?.41:.19;
      m.surface([[p,p],[to(.52,-.14,high),to(.39,.16,high+.07)],[to(1,0,high-.58),to(.98,.046,high-.56)]],i%3?0x638741:0x96a54d,4,false);
    }
  }
  grove(count:number,cx:number,cz:number,w:number,d:number,scale:number,style:Grove='oak',allow?:(x:number,z:number)=>boolean){
    // Staggered cohorts, aligned with the slopes rather than the street grid.
    const tilt=this.rand()*tau;
    for(let i=0;i<count;i++){
      const a=i*2.399963+tilt,rad=Math.sqrt((i+.7)/count);
      const x=cx+Math.cos(a)*rad*w+scale*(this.rand()-.5),z=cz+Math.sin(a)*rad*d+scale*(this.rand()-.5);
      if(allow&&!allow(x,z))continue;
      const size=(.64+this.rand()*.72)*scale;
      if(this.lanes.some(([u,v,dx,dz,half])=>{
        const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
        return (x-u-dx*t)**2+(z-v-dz*t)**2<(size*.88+half)**2;
      }))continue;
      this.tree(x,z,size,style);
    }
  }
  // Ground-following strips use both banks of the path, not just the centre.
  // Raised walls have a top course and buried toes.
  track(path:Plan[],width:number,color:number,height=.065,kind=8){
    const top:V[][]=[],sides:V[][][]=[[],[]];
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
      if(len<.001)continue;
      this.lanes.push([x,z,dx,dz,width/2]);
      const count=Math.ceil(len/1.1);
      for(let j=i===1?0:1;j<=count;j++){
        const row:V[]=[];
        for(const [k,s] of signs.entries()){
          const rate=s*width*.5/len;
          const u=x+dx*j/count-dz*rate,v=z+dz*j/count+dx*rate;
          const y=this.ground(u,v);
          const p:V=[u,y+height,v];
          row.push(p);
          if(height>.11)sides[k].push([[u,y-.36,v],p]);
        }
        top.push(row);
      }
    }
    this.m.surface(top,color,kind,false);
    if(height>.11)for(const side of sides)this.m.surface(side,color,5,false);
  }
  marker(x:number,z:number,h=.57,base=this.ground(x,z)){
    this.m.box(x,base-.1,z,.085,h+.1,.085,basalt);
    this.m.box(x,base+h,z,.155,.18,.155,0xf8ba70,1);
    this.m.bulbs.push(x,base+h+.1,z);
    this.m.box(x,base+h+.18,z,.19,.044,.19,shale);
  }
  lodge(x:number,z:number,w:number,d:number,h:number,roof=shale,wall=0x883d29){
    const m=this.m,y=Math.max(...signs.flatMap(a=>signs.map(b=>this.ground(x+a*w*.5,z+b*d*.5))))+.16;
    const floor=Math.min(...signs.flatMap(a=>signs.map(b=>this.ground(x+a*w*.5,z+b*d*.5))))-.22;
    m.box(x,floor,z,w+.22,y-floor,d+.22,0xb09c7f,5);
    m.box(x,y,z,w,h,d,wall,3);
    m.roof(x,y+h,z,w+.57,d+.57,h*.61,roof,.54,4);
    for(const s of signs)this.marker(x+w*.41*s,z+d*.54,h*.68,y);
  }
}
