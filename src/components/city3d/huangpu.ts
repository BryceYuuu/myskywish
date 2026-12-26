// World coordinates to the local frame used by the Bund and its promenade.
export function bundLocal(x:number,y:number,z:number):[number,number,number]{
  const c=Math.cos(.08),s=Math.sin(.08);
  return [(x-47)*c+(z+123)*s,y,(z+123)*c-(x-47)*s];
}

// Shore samples in the map's 10 m grid, every 6 units starting at z = -180.
// Interpolate the same edge for the promenade mesh, trees and footprint exclusion.
const puxi = [69,66,65,63,61,61,60,60,60,61,61,63,65,66,69,72,75,80,83,88,94,100,107,115,119,127,135,141,147];
const pudong = [149,135,124,116,110,108,104,102,102,104,105,108,113,115,124,130,136,146,150,157,163,168,175,183,185,193,196,200,207];

export function shoreX(z:number,east:boolean) {
  const bank=east?pudong:puxi;
  const t=Math.max(0,Math.min((z+180)/6,bank.length-1));
  const i=Math.min(bank.length-2,Math.floor(t));
  return bank[i]+(t-i)*(bank[i+1]-bank[i]);
}
// Inland edge of Zhongshan Road follows the curved pavement in front of the Bund.
export function avenueX(z:number) {
  const t=z+123;
  const edge=shoreX(z,false);
  return Math.min(edge-6.5,Math.max(edge-14,52+.0039*t*t-.08*t));
}
export function onPromenade(x:number,z:number) {
  if(z < -174 || z > -12) return false;
  return Math.abs(x-shoreX(z,true))<4 || (x>=avenueX(z)-.8 && x<=shoreX(z,false)+1);
}

export function huangpuRoute(t:number,i:number):[number,number,number,number]{
  const a=t*.025+i*1.57;
  const z=Math.sin(a)*52;
  const x=33+12*Math.cos(a)+.49*Math.max(0,z);
  return [x,.29,z,Math.atan2(-12*Math.sin(a)+(z>0?25.48*Math.cos(a):0),52*Math.cos(a))];
}
