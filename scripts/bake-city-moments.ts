/** Offline sightline survey. Run with tsx when a district, DEM or footprint changes.
 * Sample the rendered surface (including the polar ground mesh), not just the DEM.
 * Only the selected pose ships to clients. Units are ten metres.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import type {BufferGeometry} from 'three';
import {CITIES_3D} from '../src/lib/city3d';
import {decodeCity,makeTerrain,readDem,UNIT} from '../src/components/city3d/city-data';
import {extendDistrict} from '../src/components/city3d/landmarks/extension';
import {laneModels} from '../src/components/city3d/neighborhood/blocks';
import {plans} from '../src/components/city3d/neighborhood/plans';
import {streetSites,streetView} from '../src/components/city3d/moments/loader';
import {districts} from '../src/components/city3d/districts';
import {groundGeometry} from '../src/components/city3d/ground-geometry';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {princesStreet} from '../src/components/city3d/landmarks/princes-street';
import {secondaryStudies,studies} from '../src/components/city3d/landmarks/studies';
import {bund} from '../src/components/city3d/landmarks/bund';
import {palace} from '../src/components/city3d/landmarks/palace';
import {hongya} from '../src/components/city3d/landmarks/hongya';
import {canal} from '../src/components/city3d/landmarks/pingjiang';
import {huaian} from '../src/components/city3d/landmarks/huaian';
import {buildHangzhouSite} from '../src/components/city3d/landmarks/hangzhou-model';
import {hangzhouShots} from '../src/components/city3d/hangzhou-views';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {carveArchitecture} from '../src/components/city3d/carving/architecture';

const builders:typeof studies={...studies,'cn-shanghai':bund,'cn-beijing':palace,'cn-chongqing':hongya,'cn-suzhou':canal,'cn-huaian':huaian};
const base='public/assets/city3d/';
async function survey(id:string){
  const f=decodeCity(JSON.parse(readFileSync(base+id+'.json','utf8'))),dem=f.dem!,R=f.radius/10;
  const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(base+dem.src)).buffer,dem.grid),
    dem.grid,R,2.2*(dem.relief??1),!!dem.sea);
  const d=districts[id],hz=hangzhouShots[0];
  // Place the tea stall beside the foot of the steps, looking across the approach.
  const [ox,oz]=d?.site??[hz.x-9,hz.z+46];
  const yaw=d?Math.atan2(d.opening[1][0],d.opening[1][2]):.35;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const n=350,k=5,mid=n/2;
  const ground=new Float32Array(n*n).fill(-100),top=ground.slice();
  const u=(x:number,z:number)=>mid+k*((x-ox)*c-(z-oz)*s);
  const v=(x:number,z:number)=>mid+k*((x-ox)*s+(z-oz)*c);
  function block(x0:number,x1:number,z0:number,z1:number,y:number){
    for(let j=Math.max(0,Math.floor(z0));j<=Math.min(n-1,Math.ceil(z1));j++)
      for(let i=Math.max(0,Math.floor(x0));i<=Math.min(n-1,Math.ceil(x1));i++)
        top[j*n+i]=Math.max(top[j*n+i],y);
  }
  function draw(g:BufferGeometry,x=0,y=0,z=0,a=0,grid=top){
    const p=g.attributes.position.array,t=g.index!.array;
    const cos=Math.cos(a),sin=Math.sin(a);
    for(let i=0;i<p.length;i+=3){
      const wx=x+p[i]*cos+p[i+2]*sin,wz=z-p[i]*sin+p[i+2]*cos;
      p[i]=u(wx,wz);p[i+1]+=y;p[i+2]=v(wx,wz);
    }
    for(let i=0;i<t.length;i+=3){
      const A=t[i]*3,B=t[i+1]*3,C=t[i+2]*3;
      const ax=p[A],az=p[A+2],bx=p[B],bz=p[B+2],cx=p[C],cz=p[C+2];
      const l=Math.min(ax,bx,cx),r=Math.max(ax,bx,cx),b=Math.min(az,bz,cz),h=Math.max(az,bz,cz);
      if(r<0||h<0||l>=n||b>=n)continue;
      const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
      if(grid===top&&Math.abs(det)<1.5){block(l,r,b,h,Math.max(p[A+1],p[B+1],p[C+1]));continue}
      if(Math.abs(det)<1e-6)continue;
      for(let j=Math.max(0,Math.ceil(b));j<=Math.min(n-1,h);j++)for(let q=Math.max(0,Math.ceil(l));q<=Math.min(n-1,r);q++){
        const f=((q-ax)*(cz-az)-(j-az)*(cx-ax))/det,g=((j-az)*(bx-ax)-(q-ax)*(bz-az))/det;
        if(f>=-1e-5&&g>=-1e-5&&f+g<=1.00001)
          grid[j*n+q]=Math.max(grid[j*n+q],p[A+1]*(1-f-g)+p[B+1]*f+p[C+1]*g);
      }
    }
    g.dispose();
  }
  const steep=id==='cn-chongqing';
  draw(groundGeometry(R,terrain,id,steep?114:72,steep?246:160),0,0,0,0,ground);
  top.set(ground);
  if(!d)draw(buildHangzhouSite(0),hz.x,terrain.at(hz.x,hz.z),hz.z);
  for(const site of [d,d?.secondary]){
    if(!site)continue;
    const [x,z,,,a]=site.site,y=site.code>=5?terrain.at(x,z):0;
    const m=new DistrictModel();
    (site===d?builders:secondaryStudies)[id]!(m);
    if(id==='gb-edinburgh'&&site===d)princesStreet(m);
    detailElevations(m,site.opening[1],a);
    if(site===d){
      carveArchitecture(m,id);
      const park=extendDistrict(m,id,terrain);
      if(park)m.trees.push(...park);
    }
    draw(m.finish(),x,y,z,a);
    for(const trees of [m.trees,m.willows,m.blossoms])for(let i=0;i<trees.length;i+=4){
      const wx=x+trees[i]*Math.cos(a)+trees[i+2]*Math.sin(a),wz=z-trees[i]*Math.sin(a)+trees[i+2]*Math.cos(a);
      const dx=u(wx,wz),dz=v(wx,wz),r=trees[i+3]*k;
      block(dx-r,dx+r,dz-r,dz+r,y+trees[i+1]+trees[i+3]);
    }
  }
  // Include already baked houses and canopies. They do not appear in the
  // map polygons, but a roof or a single tree can fill the entire street shot.
  if(plans[id]){
    const {geometry,trees}=laneModels(id,terrain,readFileSync(base+'lanes/'+id+'.bin'));
    const {origin,sizeData}=geometry.attributes;
    for(let i=0;i<geometry.instanceCount;i++){
      const x=origin.getX(i),z=origin.getZ(i),r=Math.hypot(sizeData.getX(i),sizeData.getY(i))+.15;
      block(u(x,z)-r*k,u(x,z)+r*k,v(x,z)-r*k,v(x,z)+r*k,999);
    }
    for(let i=0;i<trees.length;i+=4){
      const x=u(trees[i],trees[i+2]),z=v(trees[i],trees[i+2]),r=trees[i+3]*k;
      block(x-r,x+r,z-r,z+r,999);
    }
    geometry.dispose();
  }
  const exclude=getSculptExclude(id);
  for(const {p,h} of f.buildings){
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,x=0,z=0;
    for(let i=0;i<p.length;i+=2){
      const wx=p[i]/UNIT,wz=p[i+1]/UNIT,dx=u(wx,wz),dz=v(wx,wz);
      x+=wx;z+=wz;
      minX=Math.min(minX,dx);maxX=Math.max(maxX,dx);minZ=Math.min(minZ,dz);maxZ=Math.max(maxZ,dz);
    }
    if(minX>=n||minZ>=n||maxX<0||maxZ<0||exclude?.(2*x/p.length,2*z/p.length,h/10))continue;
    // The bounding box of a courtyard or long, oblique building can cover
    // entire streets. Fill the actual footprint on each survey scan line.
    const row:number[]=[];
    for(let j=Math.max(0,Math.ceil(minZ));j<=Math.min(n-1,maxZ);j++){
      row.length=0;
      for(let i=0,last=p.length-2;i<p.length;last=i,i+=2){
        const a=v(p[last]/UNIT,p[last+1]/UNIT),b=v(p[i]/UNIT,p[i+1]/UNIT);
        if((a>j)===(b>j))continue;
        const l=u(p[last]/UNIT,p[last+1]/UNIT),r=u(p[i]/UNIT,p[i+1]/UNIT);
        row.push(l+(r-l)*(j-a)/(b-a));
      }
      row.sort((a,b)=>a-b);
      for(let i=0;i+1<row.length;i+=2)block(row[i],row[i+1],j,j,999);
    }
  }
  let score=Infinity,best:number[]=[];
  // Score a 43 m frontage and a tapered clear corridor to the eye, favouring
  // level surfaces on the public side of the building, slightly off axis.
  for(let j=9;j<n-28;j+=2)for(let i=13;i<n-13;i+=2){
    const dx=(i-mid)/k,dz=(j-mid)/k,x=ox+dx*c+dz*s,z=oz-dx*s+dz*c;
    const target=d?Math.min(18,Math.max(5,d.opening[0][1]-terrain.at(ox,oz)+2)):0;
    const cost=Math.abs(dz-target)*.93+Math.abs(dx)*1.45+Math.max(0,-dz)*1.9;
    if(cost>=score||Math.hypot(x,z)>R*.98)continue;
    let hi=-100,lo=100,cap=-100;
    for(let q=-7;q<=7;q++)for(let l=-12;l<=12;l++){
      const t=(j+q)*n+i+l;
      hi=Math.max(hi,ground[t]);lo=Math.min(lo,ground[t]);cap=Math.max(cap,top[t]);
    }
    for(let q=8;q<=26;q++){
      const w=Math.ceil(11-(q-8)*.27);
      for(let l=-w;l<=w;l++)cap=Math.max(cap,top[(j+q)*n+i+l]-(q-8)*.038);
    }
    if(cap>=999)continue;
    let eye=-Infinity;
    for(const aspect of [.46,1.8]){
      const [ex,,ez]=streetView([x,0,z,yaw],aspect).position;
      eye=Math.max(eye,terrain.at(ex,ez));
    }
    const y=Math.max(hi,cap,eye-.86)+.084;
    const value=cost+Math.max(0,y-hi-.16)*31+(hi-lo)*14+Math.max(0,-y)*10;
    if(value<score){score=value;best=[x,y,z,yaw]}
  }
  if(!best.length||score>200)throw Error(id+' / '+score);
  if(score>34)console.log(id,Math.round(score));
  return best.map((v,i)=>Number(v.toFixed(i===3?5:3)));
}
async function main(){
  // Limited rebakes retain atlas order, which determines the lazy street pack.
  const selected=new Set(process.argv.slice(2));
  for(const id of selected)if(!Object.hasOwn(streetSites,id))throw Error('Unknown street '+id);
  const rows:string[]=[];
  for(const {id} of CITIES_3D)if(id!=='cn-nanjing'){
    const shot=selected.size&&!selected.has(id)?streetSites[id]:await survey(id);
    rows.push('  '+JSON.stringify(id)+': '+JSON.stringify(shot));
  }
  writeFileSync('src/components/city3d/moments/sites.json','{\n'+rows.join(',\n')+'\n}\n');
}
void main();
