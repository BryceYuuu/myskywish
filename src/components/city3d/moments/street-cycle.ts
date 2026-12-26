import type {DistrictModel as M,V} from '../landmarks/district-kit';

// Use thin wheel spokes instead of heavy golden cylinders. The hub and
// inset alloy rim remain readable through the frame at oblique angles.
export function rim(m:M,x:number,z:number,r:number){
  function ring(radius:number,d:number):V[]{
    return Array.from({length:16},(_,i)=>[x+radius*Math.cos(i*Math.PI/8),r+radius*Math.sin(i*Math.PI/8),z+d]);
  }
  m.surface([ring(r,-.005),ring(r,.005),ring(.9*r,.005)],0x262736);
  const inner=ring(.9*r,.005),center=m.point([x,r,z],0xb39d74,10);
  const hub=Array.from({length:8},(_,i)=>m.point([x+.013*Math.cos(i*Math.PI/4),r+.013*Math.sin(i*Math.PI/4),z+.007],0xaf9173,10));
  for(let i=0;i<8;i++){
    m.ids.push(center,hub[i],hub[(i+1)%8]);
    const a=inner[i],b=inner[i+8],dx=.016*(a[1]-r),dy=.016*(x-a[0]);
    const line=(p:V):V[]=>[[p[0]+dx,p[1]+dy,z],[p[0]-dx,p[1]-dy,z]];
    m.surface([line(a),line(b)],0xaab6be,0,false);
  }
}

export function fit(m:M,start:number,x:number,z:number,scale:number){
  for(let i=start;i<m.xyz.length;i+=3){
    m.xyz[i]=x+(m.xyz[i]-x)*scale;
    m.xyz[i+1]*=scale;
    m.xyz[i+2]=z+(m.xyz[i+2]-z)*scale;
  }
}
