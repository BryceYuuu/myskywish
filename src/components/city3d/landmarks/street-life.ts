import {DistrictModel,signs} from './district-kit';

// Roughly 1.7 m including the head, using the same ten-metre scale as the street.
// Keep silhouettes in the static packet. The moving elements live in the shader.
export function walkers(m:DistrictModel,y:number,places:[number,number,number][]){
  for(const [i,[x,z,coat]] of places.entries()){
    const scale=1+.07*Math.sin(13*i);
    const h=(v:number)=>y+v*scale;
    m.lathe(x,z,[[h(.067),.026],[h(.11),.022],[h(.137),.027],[h(.144),.013]],coat,0,6);
    m.orb(x,h(.159),z,.016,.019,i%2?0xc08d65:0x915d41,0,5,3);
    m.orb(x,h(.171),z,.016,.011,0x332520,0,5,2);
    for(const s of signs){
      const offset=s*(i%2?.018:-.016);
      m.beam([x+s*.011,h(.077),z],[x+s*.012,y,z+offset],.009,0x303341);
      m.beam([x+s*.024,h(.129),z],[x+s*.033,h(.079),z-offset],.008,coat);
    }
  }
}
