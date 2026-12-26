import type {Terrain} from '../city-data';
import {districts} from '../districts';
import type {DistrictModel, V} from './district-kit';
import {chengde,dali,quanzhou} from './heart/courts';
import {jingdezhen,turpan,zhenjiang,zunyi} from './heart/streets';
import {nanning,stockholm} from './heart/terraces';

const courtyards:Partial<Record<string,(m:DistrictModel)=>void>>={
  'cn-dali':dali,'cn-chengde':chengde,'cn-quanzhou':quanzhou,
  'cn-zhenjiang':zhenjiang,'cn-turpan':turpan,'cn-zunyi':zunyi,
  'cn-jingdezhen':jingdezhen,'cn-nanning':nanning,'se-stockholm':stockholm,
};

export function heart(m:DistrictModel,id:string,terrain:Terrain):void{
  const draw=courtyards[id];
  if(!draw)return;
  draw(m);
  if(id!=='cn-dali'&&id!=='cn-chengde'&&id!=='cn-nanning')return;
  // Retaining faces below the level precinct follow the original DEM downhill.
  const [x,z,w,d,yaw]=districts[id]!.site,c=Math.cos(yaw),s=Math.sin(yaw),base=terrain.at(x,z);
  const at=(u:number,v:number)=>terrain.at(x+u*c+v*s,z-u*s+v*c)-base;
  const corners=[[w,d],[-w,d],[-w,-d],[w,-d],[w,d]];
  for(let j=0;j<4;j++){
    const [ax,az]=corners[j],[bx,bz]=corners[j+1];
    m.surface(Array.from({length:13},(_,i):V[]=>{
      const u=ax+(bx-ax)*i/12,v=az+(bz-az)*i/12;
      return [[u,.181,v],[u*1.012,Math.min(-.41,at(u,v)-.193),v*1.012]];
    }),id==='cn-chengde'?0x875444:0x827c72,5,false);
  }
}
