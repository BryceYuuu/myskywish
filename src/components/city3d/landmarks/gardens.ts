import type {Terrain} from '../city-data';
import type {DistrictModel} from './district-kit';
import {Site} from './gardens/site';
import {courts} from './gardens/courts';
import {hills} from './gardens/hills';
import {harbours} from './gardens/harbours';
import {shores} from './gardens/shores';

const landscapes:Partial<Record<string,(site:Site)=>void>>={...courts,...hills,...shores,...harbours};

// The shared tree shader picks one of four canopy tones at each location.
export const gardenColors:Partial<Record<string,string[]>>={
  'cn-jiayuguan':['#788341','#627939','#a18e40','#647944'],
  'cn-taiyuan':['#325c3d','#49673f','#8c7336','#c07d39'],
  'in-new-delhi':['#416234','#688c3f','#7b8c42','#4e6333'],
  'kh-siem-reap':['#365f32','#407945','#598234','#739043'],
  'jp-kyoto':['#416237','#983522','#c2692b','#547139'],
  'jp-naha':['#456c35','#568447','#7f9242','#376b4d'],
  'kr-seoul':['#385932','#486e39','#416850','#a47534'],
  'gr-athens':['#898e5a','#768357','#48613e','#74906f'],
  'gb-edinburgh':['#635a37','#6c7a3e','#45563c','#835035'],
  'au-sydney':['#447461','#548260','#638653','#456343'],
  'qa-doha':['#707441','#647941','#7a8736','#527642'],
  'cn-kaifeng':['#68893b','#8c9e4a','#547c31','#66854d'],
  'tw-taichung':['#637237','#3f6d40','#8d6d37','#a35530'],
};

export function landscape(m:DistrictModel,id:string,terrain:Terrain):Float32Array|undefined {
  const draw=landscapes[id];
  if(!draw)return;
  const site=new Site(m,id,terrain);
  draw(site);
  return new Float32Array(site.park);
}
