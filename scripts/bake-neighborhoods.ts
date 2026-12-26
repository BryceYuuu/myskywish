/** Compile illustrated secondary streets to eight bytes per lot. All clipping
 * and packing is offline; a phone only expands the selected city's instances.
 * Run after baking the terrain and the packed water atlases.
 */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decodeCity,makeTerrain,readDem} from '../src/components/city3d/city-data';
import {groundSampler} from '../src/components/city3d/ground-geometry';
import {districts} from '../src/components/city3d/districts';
import {laneSite} from '../src/components/city3d/neighborhood/site';
import {levelQuays} from '../src/components/city3d/nanjing/river';
import {siteLimits,streets} from './lot-constraints';
import {canals,getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {plans} from '../src/components/city3d/neighborhood/plans';
const root='public/assets/city3d/';
mkdirSync(root+'lanes',{recursive:true});
const blocked=1, meadow=2, asphalt=3, water=4, lot=5, bush=6;
async function bake(id:string){
  const plan=plans[id]!,d=districts[id]!, [cx,cz,hw,hd,yaw]=laneSite(id);
  const limits=siteLimits(id);
  const file=decodeCity(JSON.parse(readFileSync(root+id+'.json','utf8')));
  const {src,grid,sea,relief}=file.dem!;
  const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(root+src)).buffer,grid),
    grid,file.radius/10,2.2*(relief??1),!!sea);
  if(id==='cn-nanjing')levelQuays(terrain.elevation);
  const height=groundSampler(file.radius/10,terrain,id);
  const wet=id==='cn-hangzhou'?null:gunzipSync(readFileSync(root+'surfaces/'+id+'.bin'));
  const {axis,span,rise,reach,style}=plan, tall=style==='metro';
  const lanes=streets(cx,cz,reach);
  const step=Math.max(tall?.41:.22,reach/618),half=Math.ceil((reach+12)/step),side=2*half+1;
  const mask=new Uint8Array(side*side);
  let seed=321;
  for(const char of id)seed=(Math.imul(31,seed)+char.charCodeAt(0))>>>0;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const px=(x:number)=>(x/100-cx)/step+half,pz=(z:number)=>(z/100-cz)/step+half;
  function poly(paths:number[][],type:number){
    let lo=side,hi=-1,left=side,right=-1;
    for(const a of paths)for(let i=0;i<a.length;i+=2){
      const x=px(a[i]),z=pz(a[i+1]);lo=Math.min(lo,z);hi=Math.max(hi,z);left=Math.min(left,x);right=Math.max(right,x);
    }
    if(left>side-1||right<0||lo>side-1||hi<0)return;
    for(let y=Math.max(0,Math.ceil(lo));y<=Math.min(hi,side-1);y++){
      const hits:number[]=[];
      for(const a of paths)for(let k=0,j=a.length-2;k<a.length;j=k,k+=2){
        const u=pz(a[k+1]),v=pz(a[j+1]);
        if((u>y)!==(v>y))hits.push(px(a[k])+(px(a[j])-px(a[k]))*(y-u)/(v-u));
      }
      hits.sort((a,b)=>a-b);
      for(let j=0;j+1<hits.length;j+=2)for(let x=Math.max(0,Math.ceil(hits[j]));x<=Math.min(side-1,hits[j+1]);x++)mask[y*side+x]=type;
    }
  }
  for(const g of file.green)poly(g.r,meadow);
  for(const {p,w} of file.roads){
    const r=(w*.05+.24)/step;
    for(let i=2;i<p.length;i+=2){
      const x=px(p[i-2]),z=pz(p[i-1]),dx=px(p[i])-x,dz=pz(p[i+1])-z;
      if(Math.min(x,x+dx)>side+r||Math.min(z,z+dz)>side+r||Math.max(x,x+dx)<-r||Math.max(z,z+dz)<-r)continue;
      lanes.add(p[i-2],p[i-1],p[i],p[i+1]);
      const n=Math.ceil(Math.hypot(dx,dz)*1.45);
      for(let k=0;k<n;k++){
        const a=x+dx*k/n,b=z+dz*k/n;
        for(let j=Math.max(0,Math.ceil(b-r));j<=Math.min(side-1,b+r);j++)
          for(let l=Math.max(0,Math.ceil(a-r));l<=Math.min(side-1,a+r);l++)
            if((l-a)**2+(j-b)**2<=r*r)mask[j*side+l]=asphalt;
      }
    }
  }
  if(!wet){
    // The lake renderer owns its own mask. Use the original water rings here.
    for(const paths of file.water)poly(paths,water);
    for(const {p,w} of file.rivers){
      const r=Math.max(1,w*.05/step);
      for(let j=2;j<p.length;j+=2){
        const x=px(p[j-2]),z=pz(p[j-1]),dx=px(p[j])-x,dz=pz(p[j+1])-z;
        const n=Math.ceil(Math.hypot(dx,dz));
        for(let a=0;a<n;a++){
          const u=x+dx*a/n,v=z+dz*a/n;
          for(let k=Math.max(0,Math.floor(u-r));k<=Math.min(side-1,u+r);k++)
            for(let m=Math.max(0,Math.floor(v-r));m<=Math.min(side-1,v+r);m++)mask[m*side+k]=water;
        }
      }
    }
  }
  const skip=getSculptExclude(id);
  for(const {p,h,f} of file.buildings){
    let x=0,z=0;
    for(let j=0;j<p.length;j+=2){x+=p[j];z+=p[j+1]}
    if(!skip?.(x/(50*p.length),z/(50*p.length),h/10,!!f))poly([p],blocked);
  }
  // Protect the hand-built paths, hillsides and park terraces in local space.
  const parks:Record<string,number[]>={'cn-jiayuguan':[-35,58,-26,31],
    'cn-taiyuan':[-36,40,-23,35],'in-new-delhi':[-34,34,-37,23],
    'jp-kyoto':[-22,22,-43,14],'jp-naha':[-27,15,-15,29]};
  parks['tw-keelung']=[-19.65,20,-8.8,2.5];
  parks['cn-zhengzhou']=[-18,18,-21,22];
  parks['cn-haikou']=[-5,5,-44,44];
  const park=parks[id];
  const [ex,ez]=canals[id]??[hw+1,hd+1],c=Math.cos(yaw),s=Math.sin(yaw);
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const x=(i-half)*step,z=(j-half)*step;
    const tx=Math.floor(512+(cx+x)*5120/file.radius),tz=Math.floor(512+(cz+z)*5120/file.radius);
    const k=i+j*side;
    if(park){
      const localX=x*c-z*s,localZ=x*s+z*c;
      if(localX>=park[0]&&localX<=park[1]&&localZ>=park[2]&&localZ<=park[3])mask[k]=blocked;
    }
    if(wet&&wet[4*(tx+(1023-tz)*1024)]>80)mask[k]=water;
    if(limits.closePlace(cx+x,cz+z))mask[k]=blocked;
    if(Math.hypot(cx+x,cz+z)>file.radius/10-3 || (Math.abs(x*c-z*s)<ex+.22&&Math.abs(x*s+z*c)<ez+.22))mask[k]=blocked;
  }
  const lots:number[]=[];
  function add(x:number,z:number,w:number,depth:number,h:number,angle:number){
    const a=Math.round(x*10)+32768,b=Math.round(z*10)+32768;
    // For vegetation reuse the two unused height/yaw bytes for ground height.
    // Bit 15 distinguishes these records from legacy tree locations.
    const y=Math.round(height(cx+(a-32768)*.1,cz+(b-32768)*.1)*50)+16384;
    const tree=!w&&y>0&&y<32768;
    lots.push(a>>8,a&255,b>>8,b&255,Math.round(20*w),Math.round(20*depth),
      tree?(y>>8)|128:Math.min(255,Math.round(h*10)),tree?y&255:Math.round(angle*128/Math.PI)&255);
  }
  // Test every cell of the oriented lot (not just its centre). The clearance
  // allowance covers the roof overhang and quantisation during transfer.
  function fits(x:number,z:number,w:number,depth:number,angle:number,tree=false){
    // Validate the decoded position and rotation, including after rounding.
    x=Math.round(x*10)*.1;z=Math.round(z*10)*.1;
    angle=Math.round(angle*128/Math.PI)*Math.PI/128;
    if(!tree){
      w=Math.round(w*20)/20;depth=Math.round(depth*20)/20;
    }
    const co=Math.cos(angle),si=Math.sin(angle),r=Math.hypot(w,depth)*.5+.46;
    const x0=Math.max(0,Math.floor(half+(x-r)/step)),x1=Math.min(side-1,Math.ceil(half+(x+r)/step));
    const z0=Math.max(0,Math.floor(half+(z-r)/step)),z1=Math.min(side-1,Math.ceil(half+(z+r)/step));
    if(height(cx+x,cz+z)<-.19)return false;
    const points:number[]=[];
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const u=(i-half)*step-x,v=(j-half)*step-z;
      if(Math.abs(u*co+v*si)>w*.5+.13||Math.abs(v*co-u*si)>depth*.5+.13)continue;
      const k=j*side+i;
      if(mask[k]&&!(tree&&mask[k]===meadow))return false;
      points.push(k);
    }
    if(!points.length)return false;
    if(!tree){
      // A coastline can just clip a wall even when every outer corner is
      // dry. Check the actual wall (0.46 of the packed span on either side).
      if(wet)for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
        const dx=x+w*.46*(i/4)*co-depth*.46*(j/4)*si;
        const dz=z+w*.46*(i/4)*si+depth*.46*(j/4)*co;
        const tx=Math.floor(512+(cx+dx)*(5120/file.radius));
        const tz=Math.floor(512+(cz+dz)*(5120/file.radius));
        if(wet[4*(tx+(1023-tz)*1024)]>=128)return false;
      }
      const levels:number[]=[];
      for(const a of [-.5,.5])for(const b of [-.5,.5]){
        const u=cx+x+a*w*co-b*depth*si,v=cz+z+a*w*si+b*depth*co;
        const tx=Math.floor(512+u*5120/file.radius),tz=Math.floor(512+v*5120/file.radius);
        if(wet&&wet[4*(tx+(1023-tz)*1024)]>80)return false;
        levels.push(height(u,v));
      }
      if(Math.max(...levels)-Math.min(...levels)>Math.min(1.45,w*.37))return false;
    }
    for(const k of points)mask[k]=tree?bush:lot;
    return true;
  }
  const slope=style==='ridge', garden=style==='garden', desert=style==='earth';
  const width=span*1.25, depth=span*.94;
  const candidates:{x:number;z:number;angle:number;rank:number;dist:number;line:number}[]=[];
  // Each long lane has a shared setback. Cross streets split the frontage into
  // short groups, then the next band turns to face the adjoining avenue.
  const limit=Math.ceil(reach/depth*1.25);
  for(let j=-limit;j<=limit;j++){
    const setback=(random()-.5)*.76*width;
    const t=(j+.49)*depth+Math.floor(j/3)*.62;
    for(let i=-limit;i<=limit;i++){
      const l=(i+.29)*width+setback+Math.floor(i/5)*.87,dist=Math.hypot(l,t);
      if(dist>reach)continue;
      const scale=dist/reach;
      const bend=.63*Math.sin(.102*l+.046*t)+.37*Math.cos(.13*t);
      const u=l+span*(.55*bend+.17*(random()-.5));
      const v=t+span*(.56*bend+.22*(random()-.5));
      const x=u*Math.cos(axis)-v*Math.sin(axis),z=u*Math.sin(axis)+v*Math.cos(axis);
      const corner=Math.sin(Math.floor(i/3)*32+Math.floor(j/4)*5.6);
      const rot=(corner>.63||i%5===0?Math.PI/2:0)+.088*bend+(random()-.5)*.095;
      candidates.push({x,z,angle:axis+rot,rank:scale*.56+random()*(.44+scale*.34),dist,line:j});
    }
  }
  candidates.sort((a,b)=>a.rank-b.rank);
  const budget=tall?970:780;
  const greenBelt=(x:number,z:number,r:number)=> {
    if(id==='cn-jiayuguan')return x<17||z>36||Math.sin(x*.17+z*.043)<-.26;
    if(id==='jp-kyoto')return z< -21||x< -15;
    if(id==='cn-taiyuan')return x>39&&z>16;
    if(id==='cn-chengde')return z< -9||x>20||x< -33;
    if(id==='cn-dali')return x< -24&&z<21 || r>67&&z<0;
    if(id==='cn-turpan')return (x<-19&&z>0)||(x>16&&z>23);
    if(id==='cn-jilin'||id==='tw-taitung')return r<22;
    if(id==='ae-abu-dhabi')return r<25;
    if(id==='gh-accra')return z>7;
    if(id==='se-stockholm')return z>5;
    return limits.garden(x,z);
  };
  const [ox,,oz]=d?.opening[1]??[0,0,-45],len=Math.hypot(ox,oz);
  for(const {x,z,angle,dist,line} of candidates){
    const along=(x*ox+z*oz)/len,focus=along>0&&along<len+4&&Math.abs(x*oz-z*ox)/len<2+along*.17;
    if(lots.length>=budget*8)break;
    if(greenBelt(x,z,dist)||random()<(slope?.21:desert||garden?.16:tall?.02:.09))continue;
    if(dist>reach*.64&&random()<(dist/reach-.64)*2.54)continue;
    const far=dist/reach;
    const road=lanes.nearest(x,z);
    if(road.distance>12&&!desert||road.distance>15)continue;
    const bearing=road.distance<7?road.axis+Math.round((angle-road.axis)*2/Math.PI)*Math.PI/2:angle;
    const w=span*(.74+.43*random()),depth=span*(.43+.38*random());
    const stand=tall&&dist>20&&random()<.24;
    const h=focus?Math.min(rise*.6,1.2):rise*(stand?1.05+random()*1.22 : .46+.78*random()+(random()<.14?.66:0))*(.91+.17*far);
    if(height(cx+x,cz+z)+h+.7>limits.ceiling(x,z,.55*Math.hypot(w,depth)))continue;
    if(fits(x,z,w,depth,bearing))add(x,z,w,depth,h,bearing);
    else if((tall||Math.abs(line)%3!==2)&&fits(x,z,w*.67,depth*.73,bearing))add(x,z,w*.67,depth*.73,h*.84,bearing);
  }
  const count=lots.length/8;
  // Broken groves fill hillside, park and lane edges. Clusters use a second
  // shared instance mesh. The same exclusion grid protects roads and waterways.
  const trees=desert?210:slope||garden?420:360;
  for(let k=0;k<trees*8&&lots.length/8<count+trees;k++){
    const a=random()*2*Math.PI,dist=reach*(.09+.92*Math.pow(random(),park?.7:1.5));
    const x=Math.cos(a)*dist,z=Math.sin(a)*dist;
    const centre=mask[Math.round(half+x/step)+Math.round(half+z/step)*side];
    const forest=centre===meadow||greenBelt(x,z,dist);
    if(centre&&centre!==meadow||!forest&&random()<.45)continue;
    if(!forest&&lanes.nearest(x,z).distance>12)continue;
    for(let j=0;j<(forest?8:3)&&lots.length/8<count+trees;j++){
      const u=x+random()*5-2.5,v=z+random()*5-2.5;
      const radius=(.41+.55*random())*(forest?1.32:.96)*(tall?1.55:1);
      if(height(cx+u,cz+v)+radius*2.1>limits.ceiling(u,v,radius))continue;
      if(fits(u,v,radius*1.21,radius*1.21,0,true))add(u,v,0,radius,radius*(1.1+random()*.72),0);
    }
  }
  console.log(id,count,lots.length/8-count,lots.length);
  writeFileSync(root+'lanes/'+id+'.bin',new Uint8Array(lots));
}
async function main(){
  const ids=process.argv.slice(2);
  for(const id of (ids.length?ids:Object.keys(plans))){
    if(!plans[id])throw new Error('Unknown neighbourhood '+id);
    await bake(id);
  }
}
void main();
