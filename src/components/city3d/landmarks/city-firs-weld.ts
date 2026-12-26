import type {DistrictModel} from './district-kit';

// On the two largest sites, share the repeated ridge and gable seams, dial
// centres and spherical poles. A fixed-size cache favours nearby surfaces
// without building a string map of the city. A collision only loses a hit.
export function weldJoints(m:DistrictModel,first:number) {
  const {xyz,ink,ids}=m;
  const count=xyz.length/3-first;
  const Index=xyz.length/3<65535?Uint16Array:Uint32Array;
  const remap=new Index(count),cache=new Index(8192);
  let n=first;
  for(let v=first;v<first+count;v++){
    const p=v*3,i=v*4;
    const key=(Math.imul(Math.round(xyz[p]*1000),73856093)
      ^Math.imul(Math.round(xyz[p+1]*1000),19349663)
      ^Math.imul(Math.round(xyz[p+2]*1000),83492791)) & (cache.length-1);
    const prev=cache[key]-1,q=prev*3,j=prev*4;
    if(prev>=0 && xyz[p+1]===xyz[q+1] && Math.abs(xyz[p]-xyz[q])<1e-9 && Math.abs(xyz[p+2]-xyz[q+2])<1e-9
      && ink[i]===ink[j] && ink[i+1]===ink[j+1] && ink[i+2]===ink[j+2] && ink[i+3]===ink[j+3]){
      remap[v-first]=prev;
      continue;
    }
    for(let k=0;k<3;k++)xyz[n*3+k]=xyz[p+k];
    for(let k=0;k<4;k++)ink[n*4+k]=ink[i+k];
    cache[key]=n+1;
    remap[v-first]=n++;
  }
  xyz.length=n*3;
  ink.length=n*4;
  let end=0;
  const vertex=(i:number)=>i<first?i:remap[i-first];
  for(let j=0;j<ids.length;j+=3){
    const a=vertex(ids[j]),b=vertex(ids[j+1]),c=vertex(ids[j+2]);
    if(a===b||a===c||b===c)continue;
    ids[end++]=a;ids[end++]=b;ids[end++]=c;
  }
  ids.length=end;
}
