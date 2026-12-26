/** Index the original map, without shipping a second copy of the city's polygons. */
import {readFileSync, writeFileSync} from 'node:fs';
import {CITIES_3D} from '../src/lib/city3d';
import {decodeCity, makeTerrain, readDem, UNIT, type CityFile} from '../src/components/city3d/city-data';
import {districts,quarters} from '../src/components/city3d/districts';
import {SCULPT_EXCLUDES} from '../src/components/city3d/landmarks/excludes';

const root='public/assets/city3d/';
const round=(n:number)=>Math.round(n*100)/100;
const sq=(x:number,z:number)=>x*x+z*z;
const distance=(p:{x:number;z:number},q:{x:number;z:number})=>Math.hypot(p.x-q.x,p.z-q.z);
async function survey(id:string,name:string){
  const map:CityFile=decodeCity(JSON.parse(readFileSync(root+id+'.json','utf8')));
  const dem=map.dem!;
  const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(root+dem.src)).buffer,dem.grid),
    dem.grid,map.radius/10,2.2*(dem.relief??1),!!dem.sea);
  const sites=SCULPT_EXCLUDES[id]??[];
  const buildings=map.buildings.flatMap(({p,h,f},index)=>{
    if(f||h<4||h>900||p.length<6)return [];
    let x=0,z=0,area=0;
    for(let i=0;i<p.length;i+=2){
      x+=p[i];z+=p[i+1];
      area+=p[i]*p[(i+3)%p.length]-p[i+1]*p[(i+2)%p.length];
    }
    x/=p.length*UNIT/2; z/=p.length*UNIT/2;
    area=Math.abs(area)/(2*UNIT*UNIT);
    if(area<.27||Math.hypot(x,z)>map.radius/10*.93||sites.some(([a,b,r,min=4])=>h/10>=min&&sq(x-a,z-b)<r*r))return [];
    return [{x,z,h:h/10,index,area,ground:terrain.at(x,z)}];
  });
  const candidates=buildings.filter(b=>b.area<150&&map.buildings[b.index].p.length<=96);
  const grid=new Map<string,number>();
  for(const b of candidates){
    const key=Math.round(b.x/21)+','+Math.round(b.z/21);
    grid.set(key,(grid.get(key)??0)+1);
  }
  const labels=map.labels.map(l=>({x:l.x/10,z:l.z/10,name:l.name}));
  // Reward recognisable street walls near named places and compact high-rise groups.
  const score=(b:typeof candidates[number])=>{
    const density=grid.get(Math.round(b.x/21)+','+Math.round(b.z/21))??0;
    const nearest=Math.min(90,...labels.map(l=>distance(l,b)));
    return Math.log(1+b.h)*3.2+Math.log(1+Math.min(30,b.area))+.96*Math.log(1+density)
      -Math.hypot(b.x,b.z)/145-nearest/18- Math.max(0,b.ground-12)*.09;
  };
  const ranked=candidates.map(b=>({b,s:score(b)})).sort((a,b)=>b.s-a.s);
  const hero=ranked.find(({b})=>{
    let neighbours=0;
    for(const other of candidates){
      if(distance(b,other)<48 && Math.abs(other.ground-b.ground)<5 && ++neighbours>=16)return true;
    }
    return false;
  })?.b??ranked[0]?.b;
  if(!hero)throw Error('No city block in '+id);
  const {x,z,ground,h}=hero;
  const nearest=labels.sort((a,b)=>distance(a,hero)-distance(b,hero))[0];
  const title=nearest&&distance(nearest,hero)<32?nearest.name+'周边':name+'街景';
  const tall=candidates.filter(b=>b.h>=5&&distance(b,hero)<140).length;
  const limit=tall>=60?38:tall>=12?30:22;
  const selected=candidates.filter(b=>distance(b,hero)<Math.max(54,h*2)&&Math.abs(b.ground-ground)<Math.max(5,h))
    .sort((a,b)=>distance(a,hero)/(1+Math.min(2,a.h*.1))-distance(b,hero)/(1+Math.min(2,b.h*.1)))
    .slice(0,limit);
  const span=Math.max(15,Math.min(55,distance(selected.at(-1)!,hero)+7));
  const range=Math.max(24,h*1.84+6,Math.sqrt(hero.area)*3.8,Math.min(41,span*1.22));
  const y=ground+Math.max(1.45,h*.51);
  const pitch=h>14?.27:h>6?.37:.51;
  const local=buildings.filter(b=>distance(b,hero)<range*2.5&&b.index!==hero.index);
  let best=Infinity,dx=0,dz=0;
  for(let k=0;k<24;k++){
    const angle=(k+.35)*Math.PI/12,c=Math.cos(angle),s=Math.sin(angle);
    let loss=0;
    for(const b of local){
      const u=b.x-x,v=b.z-z,front=u*c+v*s;
      if(front<=0)continue;
      const side=Math.abs(u*s-v*c),r=Math.sqrt(b.area)*.62;
      if(side>range*.27+r)continue;
      const overlap=Math.max(0,b.ground+b.h-y-pitch*front+h*.38);
      loss+=overlap*(r+.2)/(1+Math.max(0,side-r)**2);
    }
    for(const t of [.4,.65,1,1.5,2])loss+=Math.max(0,terrain.at(x+range*t*c,z+range*t*s)-y-pitch*range*t+1)*25;
    if(loss<best){best=loss;dx=c*range;dz=s*range;}
  }
  const roads=map.roads.flatMap(({p,w},i)=>{
    const edges=[];
    for(let j=2;j<p.length;j+=2){
      const ax=p[j-2]/UNIT,az=p[j-1]/UNIT,bx=p[j]/UNIT,bz=p[j+1]/UNIT;
      const len=Math.hypot(ax-bx,az-bz),d=Math.hypot((ax+bx)/2-x,(az+bz)/2-z);
      if(len>1.9&&len<19&&d<Math.max(21,span))edges.push({i,j,d:d/(1+Math.min(1,w*.08))});
    }
    return edges;
  }).sort((a,b)=>a.d-b.d).slice(0,15).map(({i,j})=>[i,j]);
  return {title,x:round(x),z:round(z),y:round(y),height:round(h),span:round(span),offset:[round(dx),round(range*pitch),round(dz)],
    parcels:selected.map(b=>b.index),roads};
}
async function main(){
  const results:Record<string,Awaited<ReturnType<typeof survey>> & {code:number}>={};
  // Keep existing shader / light palette IDs stable as cities leave the generated set.
  let next=1+Math.max(99,...Object.values(districts).map(d=>d?.code??0));
  for(const {id,name} of CITIES_3D){
    if(id==='cn-hangzhou'||(districts[id] && !quarters[id]))continue;
    const data=await survey(id,name);
    results[id]={...data,code:districts[id]?.code??next++};
    console.log(id,data.title,data.parcels.length,data.roads.length,data.height,data.y);
  }
  writeFileSync('src/components/city3d/quarters.json','{\n'+Object.entries(results).map(([id,d])=>'  '+JSON.stringify(id)+':'+JSON.stringify(d)).join(',\n')+'\n}\n');
}
void main();
