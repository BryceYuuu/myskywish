/** One shared index, in order of distance from the landmark. Each prefix is a
 * complete view of a larger square, with towers retained in the first one. */
export const extents=[132,172,224,300,390,510,660,830,1080] as const;

type Point={x:number;y:number};
type Anchor={x:number;z:number};
export function footprintBand(ring:readonly Point[],focus:Anchor,height:number){
  if(height>=9)return 0;
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(const p of ring){
    minX=Math.min(p.x,minX);maxX=Math.max(p.x,maxX);
    minZ=Math.min(p.y,minZ);maxZ=Math.max(p.y,maxZ);
  }
  const radius=Math.max(minX-focus.x,focus.x-maxX,minZ-focus.z,focus.z-maxZ);
  let i=0;
  while(i<extents.length&&radius>extents[i])i++;
  return i;
}

export function visibleBand(focus:Anchor,camera:Anchor,projection:ArrayLike<number>,far:number){
  if(!(far>0&&projection[0]>0&&projection[5]>0))return extents.length;
  // cityAir finishes fading by 1.46 times the far distance. Protect the
  // diagonal rays as well as the centre, including zoomed-out portrait views.
  const r=Math.max(Math.abs(camera.x-focus.x),Math.abs(camera.z-focus.z))+
    1.46*far*Math.hypot(1,1/projection[0],1/projection[5]);
  let i=0;
  while(i<extents.length&&r>extents[i])i++;
  return i;
}
