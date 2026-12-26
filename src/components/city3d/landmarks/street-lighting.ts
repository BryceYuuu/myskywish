import * as THREE from 'three';

// One 72 KiB two-channel field per site. R stores soft contact at the foot of
// walls and piers. G is the ground footprint of nearby lanterns and shop lights.
// The existing projected shadow map stays independent of this vertical projection.
export const STREET_SIZE=192;
export function streetLighting(mesh:THREE.BufferGeometry,bulbs:readonly number[],span:number){
  const size=STREET_SIZE, data=new Uint8Array(size*size*2);
  const scale=size/Math.min(span,88);
  const pos=mesh.attributes.position, ink=mesh.attributes.ink, ids=mesh.index!.array;
  function stamp(x:number,z:number,r:number,channel:number,strength:number){
    const cx=size*.5+x*scale-.5,cz=size*.5+z*scale-.5;
    const reach=Math.max(1.27,r*scale),weight=1/(reach*reach);
    const endX=Math.min(size-1,Math.floor(cx+reach)),endZ=Math.min(size-1,Math.floor(cz+reach));
    for(let v=Math.max(0,Math.ceil(cz-reach));v<=endZ;v++){
      const dz=(v-cz)*(v-cz);
      for(let u=Math.max(0,Math.ceil(cx-reach));u<=endX;u++){
        const f=1-((u-cx)*(u-cx)+dz)*weight;
        if(f<=0)continue;
        const i=(v*size+u)*2+channel;
        data[i]=Math.max(data[i],Math.round(255*strength*f*f*f));
      }
    }
  }
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2],k=ink.getW(a);
    if(k===7||k===8||(k>=32&&k<96)||k===4||k===1||k===10)continue;
    const y=pos.getY(a),h=pos.getY(b),top=pos.getY(c);
    if(y>1.12||y<-.55||Math.abs(h-y)<.26||Math.abs(top-h)>.035)continue;
    // Interpolate the grounded edge of the paired wall, accounting for its taper.
    const d=i+5<ids.length&&ids[i+3]===a&&ids[i+4]===c?ids[i+5]:a;
    if(Math.abs(pos.getY(d)-y)>.06)continue;
    const x=pos.getX(a),z=pos.getZ(a),dx=pos.getX(d)-x,dz=pos.getZ(d)-z;
    const steps=Math.min(size,Math.ceil(Math.hypot(dx,dz)*scale));
    for(let j=0;j<=steps;j++){
      const t=j/Math.max(steps,1);
      stamp(x+t*dx,z+t*dz,.79,0,Math.min(1,Math.abs(h-y)));
    }
  }
  for(let i=0;i<bulbs.length;i+=3){
    const h=bulbs[i+1];
    if(h>3.25||h<0)continue;
    stamp(bulbs[i],bulbs[i+2],1.25+.65*h,1,1-h*.22);
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RGFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}
