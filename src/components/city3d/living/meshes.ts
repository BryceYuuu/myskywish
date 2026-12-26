import {DynamicDrawUsage,InstancedBufferAttribute,type BufferGeometry} from 'three';
import {birdShape} from './birds';
import {ornamentShape} from './ornaments';
import {swarm} from './aerial';
import {passages,crossings} from './itineraries';

function rig(shape:BufferGeometry,instances:number) {
  const joints=new InstancedBufferAttribute(new Float32Array(instances*4),4);
  joints.setUsage(DynamicDrawUsage);
  shape.setAttribute('joints',joints);
  return {shape,joints,instances};
}

export function livingShapes(id:string){
  const p=passages[id],channel=crossings[id];
  const parts=[rig(birdShape(p.species),p.flock+5),rig(ornamentShape(p),swarm(p.float))];
  if(channel)parts.push(rig(ornamentShape({float:channel.hull,paint:channel.shade,trim:channel.trim}),1));
  return parts;
}

/** Report each static vertex/index stream once, plus matrices and joint data
 * for all instances. Triangles account for every visible instance. */
export function livingMetrics(id:string) {
  let vertices=0,triangles=0,meshBytes=0,instances=0,drawCalls=0;
  let label=passages[id]?.label??'';
  if(crossings[id]&&!passages[id].formation)label+=crossings[id].hull==='launch'?'、灯船':'、风帆';
  if(passages[id])for(const b of livingShapes(id)){
    drawCalls++;
    vertices+=b.shape.getAttribute('position').count;
    triangles+=b.shape.index!.count*b.instances/3;
    instances+=b.instances;
    meshBytes+=b.shape.index!.array.byteLength+b.instances*16*4;
    for(const attr of Object.values(b.shape.attributes))meshBytes+=attr.array.byteLength;
    b.shape.dispose();
  }
  return {vertices,triangles,meshBytes,instances,drawCalls,label};
}
