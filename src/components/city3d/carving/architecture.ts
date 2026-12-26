import type {DistrictModel} from '../landmarks/district-kit';
import {eastStone} from './east-stone';
import {westStone} from './west-stone';
import {worldStone} from './world-stone';

import {eastLight} from './east-light';
import {westLight} from './west-light';
import {worldLight} from './world-light';

type Work=[string,(model:DistrictModel)=>void];
export const stone:Record<string,Work>={
  ...eastStone,...worldStone,...westStone,
  'cn-nanjing':['紫峰塔冠百叶与秦淮戏楼鎏金字',m=>{
    // Three triangular fins supporting the observation ring above Gulou.
    for (let i=0;i<12;i++){
      const a=i*Math.PI/6, x=Math.cos(a), z=Math.sin(a);
      const u=-1.36+x*1.17,v=-1.76+z*1.17;
      m.beam([u,38.88,v],[u,39.20,v],.028,0xb8b7ab);
      if(i%4===0) m.beam([u,39.15,v],[-1.36+x*.14,40.54,-1.76+z*.14],.046,0xeebe77);
    }
    m.lathe(-1.36,-1.76,[[39.15,1.18],[39.22,1.19],[39.23,1.10]],0xead19a,0,24);
  }],
};

export const lighting:Record<string,Work>={
  ...eastLight,...worldLight,...westLight,
  'cn-nanjing':['紫峰十二星与秦淮戏台莲灯',m=>{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      m.orb(-1.36+Math.cos(a)*1.185,39.205,-1.76+Math.sin(a)*1.185,
        .059,.075,i%4===0?0xffbd64:0xaceafa,1,5,2);
    }
  }],
};

export function carveArchitecture(m:DistrictModel,id:string){
  stone[id]?.[1](m);
  lighting[id]?.[1](m);
}
