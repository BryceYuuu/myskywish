import {districts} from '../districts';
import {leifeng} from '../leifeng';
import {qinhuai} from '../nanjing/river';

// The opening of Nanjing is on the Qinhuai, not at the Zifeng Tower.
// Hangzhou has a separate lake renderer and no regular district.
export function laneSite(id:string):readonly [number,number,number,number,number]{
  if(id==='cn-nanjing')return [qinhuai.x,qinhuai.z-1,qinhuai.halfWidth,14,0];
  if(id==='cn-hangzhou')return [leifeng.x,leifeng.z,10,10,0];
  return districts[id]!.site;
}
