import {cityHash} from '../city-data';

// Local coordinates shared by the tiered timber galleries and their lights.
export function hongyaBay(level:number,index:number){
  return {
    x:(index-4.5)*5.48,
    y:1.65+level*3.84,
    h:2.15+cityHash(level*15+index)*1.59,
    width:4.47+.47*cityHash(index*level+7),
    front:-5+level*4.6-1.44-cityHash(index*11+level)*.87,
    stairs:level>0 && index%4===level,
  };
}
