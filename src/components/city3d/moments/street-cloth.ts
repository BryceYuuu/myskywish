import type {DistrictModel as M,V} from '../landmarks/district-kit';

// Only the loose edge moves. The tensioned seam is shared with the
// canopy and pinned to its frame. The interpolated kind is also a UV.
export function valance(m:M,a:V,b:V,drop:number,c:number){
  const top=[m.point(a,c,26),m.point(b,c,26)];
  const edge=(u:number,d:number)=>m.point([
    a[0]+(b[0]-a[0])*u,a[1]-d*drop,a[2]+(b[2]-a[2])*u
  ],c,27);
  const l=edge(.014,.69),mid=edge(.5,1),r=edge(.986,.69);
  m.ids.push(top[0],top[1],mid,top[0],mid,l,top[1],r,mid);
}
