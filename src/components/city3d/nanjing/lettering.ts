import letters from './letters.json';
import type {DistrictModel,V} from '../landmarks/district-kit';

// Ma Shan Zheng (OFL), baked by scripts/bake-river-lettering.mjs.
// Only visible gold faces go into the opaque river mesh.
export function gild(m:DistrictModel,text:readonly (keyof typeof letters)[],em:number,spacing:number,
  plane:(x:number,y:number)=>V,kind:number){
  for(const [i,c] of text.entries()){
    const {xy,indices}=letters[c],start=m.xyz.length/3;
    const offset=(i-(text.length-1)/2)*spacing;
    for(let j=0;j<xy.length;j+=2){
      m.point(plane(offset+xy[j]*em/1000,xy[j+1]*em/1000),0xffda83,kind);
    }
    for(const index of indices)m.ids.push(start+index);
  }
}
