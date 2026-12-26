// Some old, generated filler blocks sit beyond the mapped coastline. Exclude
// only fully submerged filler, retaining original mapped building footprints.
// Run after baking surfaces, before baking neighbouring streets.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decodeCity} from '../src/components/city3d/city-data';
import {world} from '../src/components/city3d/living/world';
import {laneSite} from '../src/components/city3d/neighborhood/site';
const base='public/assets/city3d/';
const atlas:Record<string,number[]>={};
for(const id of Object.keys(world).sort()){
  if(id==='cn-hangzhou')continue;
  const file=decodeCity(JSON.parse(readFileSync(base+id+'.json','utf8')));
  const [cx,cz]=laneSite(id);
  const mask=gunzipSync(readFileSync(base+'surfaces/'+id+'.bin'));
  const wet=(x:number,z:number)=>{
    const i=Math.floor(512+x*5120/file.radius),j=1023-Math.floor(512+z*5120/file.radius);
    return mask[4*(i+1024*j)]>205;
  };
  for(const {p,f} of file.buildings){
    if(!f||p.length<6)continue;
    let x=0,z=0;
    for(let k=0;k<p.length;k+=2){x+=p[k];z+=p[k+1]}
    x/=50*p.length;z/=50*p.length;
    if(Math.hypot(x-cx,z-cz)>136||!wet(x,z))continue;
    let land=0;
    for(let k=0;k<p.length;k+=2)if(!wet(p[k]/100,p[k+1]/100))land++;
    if(land)continue;
    for(let i=0;i<12;i++)if(!wet(x+2.8*Math.sin(i*Math.PI/6),z+2.8*Math.cos(i*Math.PI/6)))land++;
    if(land<2)(atlas[id]??=[]).push(Math.round(x*10)*65536+Math.round(z*10));
  }
}
writeFileSync('src/components/city3d/neighborhood/tide.json',JSON.stringify(atlas)+'\n');
console.log(Object.keys(atlas).length,Object.values(atlas).flat().length);
