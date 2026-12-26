import {cityOpening} from '../src/components/city3d/opening-composition';
import {keepStreetClear,streetSites} from '../src/components/city3d/moments/loader';
import {inLeifengGarden} from '../src/components/city3d/leifeng';
import {onPromenade} from '../src/components/city3d/huangpu';
import {laneSite} from '../src/components/city3d/neighborhood/site';
import {districts,withinDistrict} from '../src/components/city3d/districts';

// In addition to the existing building and park masks, keep reflective water,
// walk-in scenes and the axis of both opening cameras clear.
export function siteLimits(id:string){
  const [cx,cz]=laneSite(id);
  const street=streetSites[id]&&keepStreetClear(streetSites[id]);
  const secondary=districts[id]?.secondary;
  const closePlace=(x:number,z:number)=>{
    if(street?.(x,z)||secondary&&withinDistrict(secondary,x,z))return true;
    if(id==='cn-hangzhou')return inLeifengGarden(x,z)||z<234&&x< -100||Math.abs(x-cx)<19&&z<282;
    if(id==='cn-shanghai')return onPromenade(x,z);
    if(id==='cn-nanjing')return Math.abs(z-cz)<4.45 && Math.abs(x-cx)<32;
    return false;
  };
  const views=[390/844,16/9].map(aspect=>{
    const {position:[x,y,z],target:[tx,ty,tz]}=cityOpening(id,aspect,true);
    const r=Math.max(.001,Math.hypot(x-tx,z-tz));
    const ux=(x-tx)/r,uz=(z-tz)/r;
    return (a:number,b:number,half:number)=>{
      const dx=a-tx,dz=b-tz,along=dx*ux+dz*uz;
      if(along<0||along>r+half||Math.abs(dx*uz-dz*ux)>half+.225*along+1.25)return Infinity;
      return ty+along*(y-ty)/r-1.7;
    };
  });
  function ceiling(x:number,z:number,r:number){
    return Math.min(views[0](cx+x,cz+z,r),views[1](cx+x,cz+z,r));
  }
  // Open squares, garden axes and coastal stretches without continuous map polygons.
  const garden=(x:number,z:number)=>{
    if(id==='cn-hangzhou')return x<20&&z<59||x< -7;
    if(id==='cn-lhasa')return z>8&&Math.abs(x)<29||z< -15&&Math.abs(x)<40;
    if(id==='cn-beijing')return Math.abs(x)<27&&z>34||Math.abs(x)<44&&z< -51;
    if(id==='cn-zhengzhou')return x*x+z*z<29*29;
    if(id==='cn-shanghai')return Math.abs(x-10)<13&&z> -53&&z<58;
    if(id==='cn-haikou')return Math.abs(z)<25||Math.abs(x)<10;
    if(id==='cn-zhuhai')return x> -56&&z<89;
    if(id==='cn-xiamen')return x<6&&z>5;
    if(id==='tw-keelung')return z>16&&x> -9;
    if(id==='cn-dunhuang')return z>12||x>28;
    if(id==='cn-taian')return z< -12&&Math.abs(x)<12;
    if(id==='us-washington')return Math.abs(z)<17&&x<33;
    return false;
  };
  return {closePlace,ceiling,garden};
}

// Spatial buckets for nearby street directions. Work is done by the asset
// compiler only. Perpendicular houses can form courts off the same street.
export function streets(cx:number,cz:number,reach:number){
  const cell=8,offset=Math.ceil(reach/cell)+2,stride=offset*2+1;
  type Segment={x:number;z:number;dx:number;dz:number;inv:number;axis:number};
  const buckets=new Map<number,Segment[]>();
  const key=(x:number,z:number)=>Math.floor(x/cell)+offset+(Math.floor(z/cell)+offset)*stride;
  function add(x:number,z:number,u:number,v:number){
    x=x/100-cx;z=z/100-cz;u=u/100-cx;v=v/100-cz;
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(len<.45)return;
    const line={x,z,dx,dz,inv:1/(len*len),axis:Math.atan2(dz,dx)};
    const steps=Math.ceil(len/(cell*.5));
    let previous=-1;
    for(let j=0;j<=steps;j++){
      const a=x+dx*j/steps,b=z+dz*j/steps;
      if(Math.abs(a)>reach+cell||Math.abs(b)>reach+cell)continue;
      const k=key(a,b);if(k===previous)continue;
      const list=buckets.get(k)??[];list.push(line);buckets.set(k,list);previous=k;
    }
  }
  function nearest(x:number,z:number){
    const k=key(x,z);let distance=Infinity,axis=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const list=buckets.get(k+i+j*stride);
      if(!list)continue;
      for(const l of list){
        const a=x-l.x,b=z-l.z,t=Math.max(0,Math.min(1,(a*l.dx+b*l.dz)*l.inv));
        const d=(a-l.dx*t)**2+(b-l.dz*t)**2;
        if(d<distance){distance=d;axis=l.axis}
      }
    }
    return {distance:Math.sqrt(distance),axis};
  }
  return {add,nearest};
}
