// Offline only. Run this file with tsx to refit the furniture if district
// paving changes. No ray tests or height maps are allocated during a visit.
import {writeFileSync} from 'node:fs';
import {DistrictModel} from '../district-kit';
import {districts} from '../../districts';
import {cityOpening} from '../../opening-composition';
import {studies} from '../studies';
import {bund} from '../bund';
import {palace} from '../palace';
import {hongya} from '../hongya';
import {canal} from '../pingjiang';
import {huaian} from '../huaian';
import {detailElevations} from '../elevation';
import {carveArchitecture} from '../../carving/architecture';
import {christmasDisplay,holidayLights} from '../christmas';
import {makeUniforms} from '../../city-shaders';
import {PerspectiveCamera,Vector3} from 'three';
import {motifs} from './motifs';

const builders:typeof studies={...studies,'cn-shanghai':bund,'cn-beijing':palace,'cn-chongqing':hongya,'cn-suzhou':canal,'cn-huaian':huaian};
const rnd=(n:number)=>Math.round(n*1000)/1000;
const previous=Object.keys(motifs).map(id=>({id}));
function layout(id:string){
  const d=districts[id]!,[cx,cz,half,l,yaw]=d.site,w=id==='cn-shanghai'?26:half,C=Math.cos(yaw),S=Math.sin(yaw);
  const model=new DistrictModel();
  builders[id](model);
  detailElevations(model,d.opening[1],yaw);
  carveArchitecture(model,id);
  const display=christmasDisplay(id,0,'christmas');
  const original=model.ids.length;
  if(display){
    const h=holidayLights(model,makeUniforms(),display);
    h.geometry.dispose();h.material.dispose();
  }
  const {ids,xyz:p,ink}=model;
  const pitch=w*l>360?.085:.042;
  const width=Math.ceil(w/pitch)*2+1,depth=Math.ceil(l/pitch)*2+1;
  const X=(x:number)=>Math.round(x/pitch+(width-1)/2),Z=(z:number)=>Math.round(z/pitch+(depth-1)/2);
  const idx=(i:number,j:number)=>j*width+i;
  const h=new Float32Array(width*depth).fill(-100),safe=new Uint8Array(h.length);
  // Project the entire winter mesh including all covered stalls, steps and roofs.
  for(let k=0;k<ids.length;k+=3){
    const a=ids[k]*3,b=ids[k+1]*3,c=ids[k+2]*3;
    const ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2];
    const ua=bx-ax,va=bz-az,ub=cx-ax,vb=cz-az,D=ua*vb-va*ub;
    if(Math.abs(D)<1e-9)continue;
    const lo=Math.max(0,X(Math.min(ax,bx,cx))),hi=Math.min(width-1,X(Math.max(ax,bx,cx)));
    const top=Math.max(0,Z(Math.min(az,bz,cz))),bottom=Math.min(depth-1,Z(Math.max(az,bz,cz)));
    const color=ids[k]*4,kind=ink[color+3];
    const plate=k<original&&([0,5,8,14,26].includes(kind)||id==='gb-cardiff'&&kind===4)&&Math.abs(p[a+1]-p[b+1])+Math.abs(p[a+1]-p[c+1])<.002&&
      (id==='gb-cardiff'||kind===8||ink[color]>=90&&ink[color+2]<ink[color]*1.32)&&Math.abs(D)>.21;
    for(let j=top;j<=bottom;j++)for(let i=lo;i<=hi;i++){
      const x=(i-(width-1)/2)*pitch-ax,z=(j-(depth-1)/2)*pitch-az;
      const u=(x*vb-z*ub)/D,v=(z*ua-x*va)/D;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const y=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]),b0=idx(i,j);
      if(y>h[b0]){
        h[b0]=y;
        if(plate||k>=original||kind===7)safe[b0]=plate?1:0;
      }
    }
  }
  for(const grove of [model.trees,model.willows,model.blossoms]){
    for(let k=0;k<grove.length;k+=4){
      const i0=X(grove[k]),j0=Z(grove[k+2]),r=grove[k+3]/pitch*.73;
      for(let j=Math.max(0,Math.floor(j0-r));j<=Math.min(depth-1,j0+r);j++)
        for(let i=Math.max(0,Math.floor(i0-r));i<=Math.min(width-1,i0+r);i++)
          if((i-i0)**2+(j-j0)**2<r*r)h[idx(i,j)]=100;
    }
  }
  function lens(aspect:number){
    const view=cityOpening(id,aspect,false);
    const cam=new PerspectiveCamera(38,aspect,.22,32000);
    cam.position.set(...view.position);cam.zoom=view.zoom;cam.lookAt(...view.target);
    cam.updateMatrixWorld();cam.updateProjectionMatrix();
    const pos=new Vector3();
    return (x:number,y:number,z:number)=>pos.set(cx+x*C+z*S,y,cz-x*S+z*C).project(cam);
  }
  const wide=lens(1.78),phone=lens(.462);
  const [tx,,tz]=d.opening[0],[dx,,dz]=d.opening[1];
  const camX=(tx+dx-cx)*C-(tz+dz-cz)*S,camZ=(tx+dx-cx)*S+(tz+dz-cz)*C;
  const cap: number=({'cn-chongqing':1.82,'cn-suzhou':.86,'cn-shanghai':.63,'gb-cardiff':1.301,
    'cn-changsha':2.42,'cn-guiyang':1.81,'cn-nanchang':2.02,'ca-vancouver':.81,'cn-zhuhai':1.13} as Record<string,number>)[id]??.66;
  const picks:{x:number;y:number;z:number;r:number;weight:number;side:number;rot:number}[]=[];
  const candidates:number[]=[];
  const stride=Math.max(2,Math.round(.146/pitch));
  for(let j=4;j<depth-4;j+=stride)for(let i=4;i<width-4;i+=stride){
    const k=idx(i,j);
    if(safe[k]&&h[k]>=.09&&h[k]<cap)candidates.push(k);
  }
  const cross=Math.hypot(dx,dz);
  const pref=Math.min(1.44,Math.max(1,cross*.035));
  for(const k of candidates){
    const i=k%width,j=Math.floor(k/width),x=(i-(width-1)/2)*pitch,z=(j-(depth-1)/2)*pitch,y=h[k];
    const rot=Math.round(Math.atan2(camX-x,camZ-z)*2/Math.PI),turned=Math.abs(rot)%2===1;
    const u=wide(x,y+.22,z),v=phone(x,y+.22,z);
    const outside=+!(Math.abs(u.x)<.935&&Math.abs(u.y)<.92),missed=+!(Math.abs(v.x)<.93&&Math.abs(v.y)<.89);
    if(id==='cn-shanghai'&&Math.abs(y-.61)>.015)continue;
    if(id==='cn-changsha'&&Math.abs(y-2.41)>.01||id==='cn-guiyang'&&Math.abs(y-1.8)>.01)continue;
    if(id==='cn-chongqing'&&y<1.75)continue;
    if(id==='cn-suzhou'&&(y<.83||Math.abs(x)>7))continue;
    let radius=0;
    for(const r of [pref,pref*.86,.75,.6,.49]){
      const a=Math.ceil((r*(turned?.3:.52)+.04)/pitch),b=Math.ceil((r*(turned?.52:.3)+.04)/pitch);
      if(i<a||i+a>=width||j<b||j+b>=depth)continue;
      let ok=true;
      check: for(let q=j-b;q<=j+b;q++)for(let n=i-a;n<=i+a;n++){
        const f=idx(n,q);
        if(!safe[f]||h[f]>y+.052||h[f]<y-.028){ok=false;break check}
      }
      if(ok){radius=r;break}
    }
    if(!radius)continue;
    let blocked=0;
    const dist=Math.hypot(x-camX,z-camZ);
    for(let t=.1;t<dist;t+=.16){
      const a=X(x+(camX-x)*t/dist),b=Z(z+(camZ-z)*t/dist);
      if(a<0||a>=width||b<0||b>=depth)break;
      if(h[idx(a,b)]>y+.24+(d.opening[1][1]-y+d.opening[0][1])*t/dist){blocked=1;break}
    }
    const center=Math.abs(u.x)<.15?1:0;
    const off=Math.min(3,Math.abs(Math.abs(u.x)-.48)+Math.abs(u.y+.524));
    const weight=3.2*radius/pref-2.7*outside-1.37*missed-3.5*blocked-1.13*center-off;
    picks.push({x,y,z,r:radius,weight,side:Math.sign(u.x),rot});
  }
  const selected:typeof picks=[];
  for(let i=0;i<3;i++){
    let next;
    let best=-Infinity;
    for(const p of picks){
      const nearest=Math.min(...selected.map(q=>Math.hypot(q.x-p.x,q.z-p.z)));
      if(nearest<1.27*p.r+.56)continue;
      const score=p.weight+(i===1&&p.side!==selected[0]?.side?1.56:0)+Math.min(.93,nearest*.22);
      if(score>best){best=score;next=p}
    }
    if(next)selected.push(next);
  }
  return {placements:selected.map(p=>[p.x,p.y,p.z,p.r,p.rot].map(rnd)),n:model.xyz.length/3};
}
const seats:Record<string,number[][]>={};
for(const r of previous){
  const {placements,n}=layout(r.id);
  seats[r.id]=motifs[r.id][0].includes(' ')?placements:[];
  if(seats[r.id].length<motifs[r.id][0].split(' ').length&&motifs[r.id][0].includes(' '))throw Error(r.id+' needs additional paving');
  if(n>60000)console.log('Monitor 16-bit vertex budget',r.id,n);
}
console.log('Counts:',Object.keys(seats).length,Object.values(seats).flat().length);
if(process.argv.includes('--save')&&previous.length===197){
  const lines=Object.entries(seats).map(([id,entries])=>"  '"+id+"':"+JSON.stringify(entries)+",");
  writeFileSync('src/components/city3d/landmarks/world-detail/plots.ts',[
    '// Compiled from the individual district meshes, including winter obstructions.',
    '// Local centre, pavement height, depth coordinate, scale, quarter turn.',
    'export const plots:Record<string,[number,number,number,number,number][]>= {',...lines,'};',''
  ].join('\n'));
}
