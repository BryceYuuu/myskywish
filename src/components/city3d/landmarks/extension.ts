import type {Terrain} from '../city-data';
import type {DistrictModel} from './district-kit';
import {waterside} from './waterside';
import {heart} from './heart';
import {landscape} from './gardens';
import {worldDetail} from './world-detail';
import {frontage} from './frontage';

// Keep the runtime scene and the offline geometry audit on the same path.
// Only the primary district owns these additions, including in winter.
export function extendDistrict(model:DistrictModel,id:string,terrain:Terrain){
  waterside(model,id,terrain);
  heart(model,id,terrain);
  frontage(model,id,terrain);
  worldDetail(model,id,terrain);
  return landscape(model,id,terrain);
}
