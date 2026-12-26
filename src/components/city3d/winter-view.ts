import {cityOpening} from './opening-composition';
import {teahouseView} from './nanjing/river';
import {winterFocus} from './winter-focus';

const tan=Math.tan(19*Math.PI/180);
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));

// In streets with tall buildings, look down the open side of the block.
// Orbit the original subject, only for the winter shot.
const streetViews:Record<string,[turn:number,lift:number]>={
  'us-chicago':[50,16],
  'us-new-york':[-15,8],
  'cn-nanning':[15,8],
  'gb-edinburgh':[0,28],
  'tw-taichung':[-55,5],
  'cn-qinhuangdao':[0,15],
  'kr-jeju':[50,16],
  'cn-dongguan':[33,13],
  'cn-dalian':[20,20],
  'us-boston':[-20,20],
  'gb-cambridge':[0,15],
  'cn-suzhou':[-10,7],
  'cn-lanzhou':[-30,-4],
  'cn-tianjin':[20,6],
  'cn-haikou':[0,10],
  'cn-shaoxing':[0,10],
  'cn-nanjing':[10,5],
  'us-orlando':[-25,-4],
};
// Wider views already fill the screen. In portrait, bring small scenes closer.
const closer:Record<string,number>={
  'cn-chongqing':.55,'cn-lhasa':.45,'cn-suzhou':.26,'cn-shaoxing':.3,
  'za-cape-town':.35,'cn-lijiang':.55,'no-oslo':.42,'br-rio-de-janeiro':.35,
  'kh-phnom-penh':.36,'de-hamburg':.5,'fr-nice':.66,'pl-krakow':.42,
  'gb-bath':.45,'us-st-louis':.25,'cn-beijing':.24,'cn-guiyang':.21,'tw-taichung':.32,
};
function winterOpening(id:string,aspect:number){
  const opening=cityOpening(id,aspect);
  const detail=closer[id];
  const shot=detail?{...opening,zoom:opening.zoom*(1+detail*clamp((1.6-aspect)/1.08,0,1))}:opening;
  if(id==='cn-hangzhou'){
    // Centre the gap between Su Causeway and Leifeng Pagoda in the lake panorama.
    const portrait=clamp((1.28-aspect)/.8,0,1);
    const [tx,ty,tz]=shot.target;
    const dx=shot.position[0]-tx,dz=shot.position[2]-tz;
    const shift=.165-.144*portrait-.014*clamp((.56-aspect)/.1,0,1);
    const target:[number,number,number]=[tx+dz*shift,ty-dz*.018,tz-dx*shift];
    return {...shot,target,zoom:shot.zoom*(1.03+.325*portrait-.175*clamp((.53-aspect)/.12,0,1))};
  }
  const offset=streetViews[id];
  if(!offset)return shot;
  const [x,y,z]=shot.target;
  const dx=shot.position[0]-x,dy=shot.position[1]-y,dz=shot.position[2]-z;
  const rad=Math.PI/180;
  const yaw=Math.atan2(dx,dz)+offset[0]*rad;
  const extraLift=id==="tw-taichung"?7*clamp((aspect-.52)/.48,0,1):0;
  const rise=Math.atan2(dy,Math.hypot(dx,dz))+(offset[1]+extraLift)*rad;
  // Keep the camera behind the lakeside path. The original wide camera
  // skims the near bank, magnifying individual bulbs across the pavilion.
  const distance=Math.max(id==='tw-taichung'?18.5:0,Math.hypot(dx,dy,dz));
  const flat=distance*Math.cos(rise);
  const position:[number,number,number]=[
    x+flat*Math.sin(yaw),y+distance*Math.sin(rise),z+flat*Math.cos(yaw),
  ];
  return {...shot,position};
}

// Aim at the existing landmark and its tree together. Both stay fixed in world space
// when the user pans or zooms. No runtime scene traversal or depth queries.
export function winterView(id:string,aspect:number){
  const shot=winterOpening(id,aspect);
  const bounds=winterFocus[id];
  if(!bounds||id==='cn-hangzhou')return shot;
  const [x,ground,z,h]=bounds;
  const [px,py,pz]=shot.position;
  const [tx,ty,tz]=shot.target;
  const dx=tx-px,dy=ty-py,dz=tz-pz;
  const flat=Math.hypot(dx,dz),distance=Math.hypot(flat,dy);
  const rx=-dz/flat,rz=dx/flat;
  const pitch=dy/distance,forward=flat/distance;
  const ox=x-px,oz=z-pz;
  const right=ox*rx+oz*rz,along=ox*rz-oz*rx;
  const depth=(y:number)=>Math.max(.2,along*forward+(y-py)*pitch);
  const unit=shot.zoom/tan;
  const vertical=(y:number)=>((y-py)*forward-along*pitch)*unit/depth(y);
  const horizontal=right*unit/(depth(ground+h*.45)*aspect);
  const bottom=vertical(ground),top=vertical(ground+h);
  const radius=h*.276*unit/(depth(ground+h*.24)*aspect);
  const narrow=clamp((1.18-aspect)/.4,0,1);
  // Reserve the bottom quarter for the arrival card and the top for controls.
  const floor=.72-.25*narrow, ceiling=.78-.18*narrow;
  const fit=Math.min(id==="cn-nanjing"?1-.22*narrow:1,1.12/(Math.abs(horizontal)+radius),(.22+floor)/Math.max(.01,-bottom),
    (ceiling+.22)/Math.max(.01,top),(.72+floor)/Math.max(.01,top-bottom));
  const shift=Math.sign(horizontal)*clamp((Math.abs(horizontal)+radius)*fit-.81,0,.34);
  const rise=clamp(Math.min(0,bottom*fit+floor)+Math.max(0,top*fit-ceiling),-.22,.22);
  const span=distance/(unit*fit);
  const target:[number,number,number]=[
    tx+span*(rx*shift-rz*pitch*rise),
    Math.min(py-flat*.032,ty+span*forward*rise),
    tz+span*(rz*shift+rx*pitch*rise),
  ];
  return {position:shot.position,target,zoom:shot.zoom*fit};
}

export const landmarkView=(id:string,aspect:number,winter:boolean)=>
  winter?winterView(id,aspect):cityOpening(id,aspect);

// Nanjing arrives at the inhabited riverfront in either season. Keep the
// landmark button independent so the tower and the winter fir remain reachable.
export const arrivalView=(id:string,aspect:number,winter:boolean)=>
  id==='cn-nanjing'?teahouseView(aspect):landmarkView(id,aspect,winter);
