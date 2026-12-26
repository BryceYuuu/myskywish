import type {Moment} from './types';
import sites from './sites.json';

export const streetSites:Record<string,number[]>=sites;

// Each entry point shares a kit of local objects. The site catalogue follows
// the atlas order. Do not include all three model libraries in a city bundle.
const siteIds=Object.keys(sites);
export async function loadMoment(id:string):Promise<Moment | undefined>{
  const index=siteIds.indexOf(id);
  if(index<0)return;
  const pack=index<78?await import('./east'):index<156?await import('./world'):await import('./west');
  const scene='east' in pack?pack.east[id]:'world' in pack?pack.world[id]:pack.west[id];
  return {...scene, wear:pack.wardrobe[id], craft:pack.displays[id]};
}
export function streetView(site:number[],aspect:number){
  const [x,y,z,yaw]=site;
  const d=4.55;
  const azimuth=yaw+(Math.sin(x*11)>0?1:-1)*(aspect<.85?.138:.245);
  const height=Math.max(2.08,Math.min(3.38,2.57+aspect*.75)/Math.min(aspect,1.65));
  return {
    position:[x+Math.sin(azimuth)*d,y+1.62,z+Math.cos(azimuth)*d] as [number,number,number],
    target:[x,y+.43,z] as [number,number,number],
    zoom:2*Math.hypot(d,1.19)*Math.tan(19*Math.PI/180)/height,
  };
}

export function keepStreetClear(site:number[]){
  const [ox,,oz,yaw]=site,c=Math.cos(yaw),s=Math.sin(yaw);
  return (x:number,z:number)=>{
    const dx=x-ox,dz=z-oz,depth=dx*s+dz*c;
    return depth>-1.68&&depth<5.3&&Math.abs(dx*c-dz*s)<2.95;
  };
}
