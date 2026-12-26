import {blade,flower} from './street-garden';
import type {DistrictModel} from '../landmarks/district-kit';
import type {Moment} from './types';

// A foreground at a second depth gives the arcade parallax as the camera
// descends. Keep the centre open and below the shopkeepers' sightline.
export function approach(m:DistrictModel,scene:Moment,stone:number){
  const mood=scene.mood,wood=0x633d34,metal=0x384354;
  const waterside=mood==='gulls'||mood==='fireflies';
  const leaves=mood==='snow'?0x417369:mood==='leaves'?0xc47725:mood==='petals'?0xf38594:0x528363;
  const flourishes=mood==='snow'?0xe8efe9:mood==='leaves'?0xffc452:mood==='petals'?0xffd4ce:0x88a956;
  const flowers=[0xffac36,0xff7256,0xf7e0ac,0xb579c2][scene.title[0].charCodeAt(0)%4];
  const side=scene.people[0][0]<-.7?1:-1;
  const floor=-.031;
  // Two short wings beside the steps. A bench on one side and a lamp
  // post with a hanging basket on the other, or paired mooring posts.
  for(const s of [-1,1]){
    const x=s*1.27;
    m.box(x,-.67,1.63,1.33,.67+floor,1.13,stone,14);
    // Keep the post below head height and at the edge of the walking lane.
    const a=s*(waterside?.656:.824);
    if(waterside){
      for(const z of [1.17,1.59,2.02]){
        m.lathe(a,z,[[floor,.044],[.21,.04],[.219,.054],[.238,.054],[.244,0]],metal,0);
        m.lathe(a,z,[[.138,.041],[.159,.041]],0xe69637,10);
      }
      for(const y of [.104,.19])for(let j=0;j<2;j++){
        const z=1.17+j*.425;
        m.beam([a,y,z],[a,y-.043,z+.212],.006,wood);
        m.beam([a,y-.043,z+.212],[a,y,z+.425],.006,wood);
      }
    }else if(side===s){
      for(const z of [1.28,1.67]){
        m.box(s*.72,floor,z,.13,.107,.027,metal);
        m.box(s*.785,.067,z,.018,.129,.02,metal);
      }
      for(let i=0;i<4;i++){
        m.box(s*(.647+.04*i),.07,1.477,.034,.015,.548,wood);
        if(i<3)m.box(s*.785,.107+.031*i,1.477,.015,.025,.548,wood);
      }
    }else{
      m.lathe(a,1.52,[[floor,.049],[.057,.044],[.075,.021],[.28,.014],[.295,.055],[.31,.055]],metal,0,6);
      m.lathe(a,1.52,[[.309,.038],[.444,.062]],0xffd78b,1,6);
      m.lathe(a,1.52,[[.443,.078],[.472,.051],[.503,.011],[.514,0]],metal,0,6);
      for(let j=0;j<6;j++){
        const t=j*Math.PI/3,dx=Math.cos(t),dz=Math.sin(t);
        m.beam([a+.038*dx,.31,1.52+.038*dz],[a+.063*dx,.446,1.52+.063*dz],.004,metal);
      }
      m.bulbs.push(a,.38,1.59);
    }
    const base=s*(waterside?.904:.747);
    m.box(base,floor,1.991,.42,.152,.362,wood);
    m.box(base,.109,1.991,.436,.026,.38,0xbc9258,10);
    for(let j=0;j<10;j++){
      const q=base+.163*Math.sin(j*5.57),z=2.007+.116*Math.cos(j*2.4);
      const y=.172+.094*Math.sin(j*6.94)**2;
      const root:[number,number,number]=[q,.135,z];
      for(let k=-1;k<=1;k++)blade(m,root,j*2.4+k*2.07,.106,y-.09,.042,k===1?flourishes:leaves);
      if(j%2){
        m.beam(root,[q,y+.062,z],.004,leaves,23);
        flower(m,q,y+.062,z,.039,flowers,j*.81);
      }
    }
  }
  // The last metre of the camera approach stays in the same material as
  // the adjacent promenade. Leave water at its mapped elevation.
  m.box(0,-.69,2.745,2.92,.644,1.114,stone,14);
  m.box(0,-.47,1.802,1.26,.425,.792,stone,14);
  if(waterside){
    for(let j=0;j<18;j++){
      const z=1.465+j*.105;
      m.box(0,-.046,z,1.20,.026,.101,j%3===1?0x97644d:0x885942,22);
      for(const s of [-1,1])m.box(s*.523,-.019,z,.012,.002,.012,0x4c3c34);
    }
    for(const s of [-1,1])m.box(s*.579,-.021,2.354,.024,.007,1.89,0xd7a663,10);
  }else {
    for(const s of [-1,1])m.box(s*.56,-.045,2.354,.043,.013,1.89,0xc39e69,10);
  }
}
