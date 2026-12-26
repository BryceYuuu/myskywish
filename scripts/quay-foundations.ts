import type {CityFile} from '../src/components/city3d/city-data';
import {districts} from '../src/components/city3d/districts';
import {waterways} from '../src/components/city3d/living/world';

// Survey windows, east and south of each local landmark in 10 m units.
// These bounds select groups of surveyed buildings, never rectangles to fill.
// Each marked texel needs evidence from a real building footprint. Keep the
// open water between finger piers and leave isolated offshore objects alone.
type Window=[number,number,number,number];
const wharves:Record<string,Window[]>={
  'us-boston':[[47,58,-5,0],[45,97,59,99]],
  'cn-haikou':[[-47,-37,-90,-78]],
  'hk-hong-kong':[[51,67,15,24],[82,91,28,31],[32,42,-3,13],[-38,30,-39,-13]],
  'ca-vancouver':[[-11,-7,5,11],[-117,-102,-82,-66]],
  'us-honolulu':[[-63,93,50,134],[-61,-51,3,17],[-116,-93,-83,-53],
    [-97,-64,-107,-82],[-85,-76,-3,5],[-70,-56,70,88],[-54,-22,-106,-90]],
  'cn-sanya':[[-120,-67,17,63]],
  'it-venice':[[-33,-18,-120,-106],[41,68,-129,-116],[22,32,42,53],
    [118,130,-46,-40],[-2,13,91,114]],
  'dk-copenhagen':[[89,117,-79,-65]],
  'no-oslo':[[25,34,12,25],[-127,-111,-40,-27],[-10,19,39,73],[10,14,19,23]],
};

export const quayCities=Object.keys(wharves);
// In these harbours the coarse elevation grid marks whole street blocks
// as sea. Confine the repair to the mapped street frontage. In Oslo the
// angled fingers remain distinct, with the slipway open between them.
type Shore=[number,number][];
const fronts:Partial<Record<string,Shore[]>>={
  'cn-sanya':[
    [[-131,42],[-124,38],[-114,38],[-105,30],[-93,20],[-79,13],
      [-62,4],[-55,-3],[-53,-9],[-45,-13],[-38,-11],[-35,-3],
      [-38,12],[-47,25],[-72,40],[-99,56],[-114,69],[-125,71],[-132,61]],
  ],
  'us-honolulu':[
    [[-71,-10],[-56,-18],[-37,12],[15,40],[79,49],[140,78],
      [140,128],[112,144],[79,140],[62,150],[31,135],[17,134],
      [-10,143],[-28,138],[-53,113],[-69,108],[-60,86],[-57,59],
      [-45,43],[-54,25]],
    [[-113,-110],[-86,-117],[-51,-113],[-30,-115],[-12,-91],
      [-33,-88],[-50,-74],[-67,-85],[-77,-96],[-100,-84],[-120,-65]],
  ],
  'us-boston':[
    [[40,98],[54,78],[48,75],[56,62],[67,65],[71,60],[79,56],
      [92,63],[81,81],[88,85],[95,77],[104,83],[100,109],[73,110]],
  ],
  'no-oslo':[
    [[-12,63],[20,39],[23,43],[-8,67]],
    [[-7,71],[23,46],[25,53],[0,76]],
    [[29,9],[37,12],[30,30],[24,28]],
  ],
};
export function quayFoundations(id:string,data:Uint8Array,file:CityFile){
  const windows=wharves[id];
  if(!windows)return 0;
  const [cx,cz]=districts[id]!.site;
  const stride=1024,scale=5120/file.radius;
  const px=(n:number)=>512+n*scale/100;
  const blocked=new Uint8Array(stride*stride);
  const lots=new Set<number>();
  // Even-odd winding retains islands inside a lake or harbour polygon.
  function polygon(rings:number[][],put:(index:number)=>void){
    let ymin=Infinity,ymax=-Infinity;
    for(const a of rings)for(let j=1;j<a.length;j+=2){
      const v=px(a[j]);ymin=Math.min(v,ymin);ymax=Math.max(v,ymax);
    }
    for(let y=Math.max(0,Math.ceil(ymin-.5));y<Math.min(stride,ymax-.5);y++){
      const hits:number[]=[];
      for(const a of rings)for(let j=0,k=a.length-2;j<a.length;k=j,j+=2){
        const l=px(a[k+1]),r=px(a[j+1]);
        if((l>y+.5)!==(r>y+.5))hits.push(px(a[k])+(px(a[j])-px(a[k]))*(y+.5-l)/(r-l));
      }
      hits.sort((a,b)=>a-b);
      for(let j=1;j<hits.length;j+=2){
        for(let x=Math.max(0,Math.ceil(hits[j-1]-.5));x<Math.min(stride,hits[j]-.5);x++)
          put(x+y*stride);
      }
    }
  }
  function channel(ax:number,az:number,bx:number,bz:number,r:number){
    const dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1;
    for(let y=Math.max(0,Math.floor(Math.min(az,bz)-r));y<Math.min(stride,Math.max(az,bz)+r);y++){
      for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-r));x<Math.min(stride,Math.max(ax,bx)+r);x++){
        const u=x+.5-ax,v=y+.5-az,t=Math.min(1,Math.max(0,(u*dx+v*dz)/q));
        if((u-dx*t)**2+(v-dz*t)**2<=r*r)blocked[x+y*stride]=1;
      }
    }
  }
  for(const rings of file.water)polygon(rings,k=>{blocked[k]=1});
  for(const {p,w} of file.rivers)for(let j=2;j<p.length;j+=2)
    channel(px(p[j-2]),px(p[j-1]),px(p[j]),px(p[j+1]),w*.05*scale+.75);
  const voyage=waterways[id];
  if(voyage){
    const [a,b,c,d]=voyage.path;
    channel(px(a*100),px(b*100),px(c*100),px(d*100),(voyage.beam+4*voyage.size)*scale+1);
  }
  // The corresponding regular renderer uses the vertex mean as its anchor.
  // Small houses can be narrower than one texel, so keep that sample too.
  for(const {p,f} of file.buildings){
    if(f||p.length<6)continue;
    let x=0,z=0;
    for(let j=0;j<p.length;j+=2){x+=p[j];z+=p[j+1]}
    x/=p.length*50;z/=p.length*50;
    const u=x-cx,v=z-cz;
    if(!windows.some(([left,right,top,bottom])=>u>=left&&u<=right&&v>=top&&v<=bottom))continue;
    if(Math.hypot(u,v)>136)continue;
    polygon([p],k=>lots.add(k));
    lots.add(Math.floor(512+x*scale)+stride*Math.floor(512+z*scale));
  }
  // Fill only narrow seams between nearby footprints, up to two samples
  // along the same row or column. No dilation into neighbouring channels.
  const pads=new Set(lots);
  for(const k of lots)for(const d of [1,stride]){
    if(lots.has(k+2*d))pads.add(k+d);
    if(lots.has(k+3*d)){pads.add(k+d);pads.add(k+2*d)}
  }
  // A small frontage may connect adjoining onshore buildings. Never extend
  // this to empty bays, river beds or the swept envelope of a sailing route.
  for(const shore of fronts[id]??[]){
    const ring=shore.flatMap(([x,z])=>[(cx+x)*100,(cz+z)*100]);
    polygon([ring],k=>pads.add(k));
  }
  let changed=0;
  for(const k of pads){
    const p=4*(k^((stride-1)*stride));
    if(blocked[k]||!data[p])continue;
    data[p]=0;
    changed++;
  }
  return changed;
}
