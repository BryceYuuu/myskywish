import {InstancedBufferGeometry,InstancedBufferAttribute,Float32BufferAttribute} from 'three';
import {laneSite} from './site';
import {groundSampler} from '../ground-geometry';
import type {Terrain} from '../city-data';
import {plans} from './plans';

// An open-bottom plinth, overhanging eaves and two slopes. The facade UVs
// run along a wall, so shared lane orientation never skews the window bays.
function houseTemplate(flat:boolean){
  const vertices:number[]=[],parts:number[]=[],indices:number[]=[];
  const ring=(i:number,y:number,w=1,d=1):number[]=>[i===0||i===3?-w:w,y,i<2?-d:d];
  const panel=(a:number[],b:number[],c:number[],d:number[],part:number)=>{
    const i=vertices.length/3;
    vertices.push(...a,...b,...c,...d);
    parts.push(-1,0,part, 1,0,part, -1,1,part, 1,1,part);
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  };
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    panel(ring(i,0),ring(j,0),ring(i,1),ring(j,1),i%2);
    panel(ring(i,1),ring(j,1),ring(i,1.05),ring(j,1.05),2);
    panel(ring(i,1.05),ring(j,1.05),ring(i,2),ring(j,2),3+(i%2)*.25);
  }
  // Slopes meet a raised ridge. A flat deck instead supports a smaller
  // mechanical penthouse. Encode the rings once, size them per lot on the GPU.
  const top=flat?4:3;
  if(flat) panel(ring(0,2),ring(1,2),ring(3,2),ring(2,2),4);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    panel(ring(i,top-1),ring(j,top-1),ring(i,top),ring(j,top),flat?6+i%2:5);
  }
  panel(ring(0,top),ring(1,top),ring(3,top),ring(2,top),flat?8:4);
  const g=new InstancedBufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.setAttribute('part',new Float32BufferAttribute(parts,3));
  g.setIndex(indices);
  return g;
}

export function laneModels(id:string,terrain:Terrain,lots:Uint8Array){
  const [cx,cz]=laneSite(id),plan=plans[id]!;
  const ground=groundSampler(terrain.elevation?.radiusWorld??800,terrain,id);
  const trees:number[]=[],origins:number[]=[],sizes:number[]=[];
  const flat=plan.style==='metro'||plan.style==='earth';
  for(let k=0;k+7<lots.length;k+=8){
    const x=cx+((lots[k]*256+lots[k+1])-32768)*.1;
    const z=cz+((lots[k+2]*256+lots[k+3])-32768)*.1;
    const w=lots[k+4]*.05,d=lots[k+5]*.05,h=lots[k+6]*.1;
    if(!w){
      const y=lots[k+6]&128?((lots[k+6]&127)*256+lots[k+7]-16384)/50:ground(x,z);
      trees.push(x,y+d*.94,z,d);
      continue;
    }
    const angle=lots[k+7]*Math.PI/128,co=Math.cos(angle),si=Math.sin(angle);
    let low=ground(x,z),high=low;
    for(const a of [-.5,.5])for(const b of [-.5,.5]){
      const top=ground(x+a*w*co-b*d*si,z+a*w*si+b*d*co);
      low=Math.min(low,top);high=Math.max(high,top);
    }
    const seed=((k>>3)*.61803399)%1;
    const pitch=flat?.084:Math.min(.78,d*(plan.style==='snow'?.45:plan.style==='ridge'?.33:.24));
    origins.push(x,low-.081,z,angle);
    sizes.push(w*.46,d*.46,high-low+h+.081,pitch*(.62+.73*seed));
  }
  const geometry=houseTemplate(flat);
  geometry.setAttribute('origin',new InstancedBufferAttribute(new Float32Array(origins),4));
  geometry.setAttribute('sizeData',new InstancedBufferAttribute(new Float32Array(sizes),4));
  geometry.instanceCount=origins.length/4;
  return {geometry,trees:new Float32Array(trees)};
}
