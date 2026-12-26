import {squareFinishes} from './square-finishes';
import {useMemo} from 'react';
import {districts,quarters} from '../districts';
import type {SculptProps} from './kit';
import {District} from './district';
import type {loadStudy} from './study-loader';
import {buildQuarter} from './quarter';
import type {DistrictModel} from './district-kit';

export default function StudyScene({study,...props}: SculptProps & {study: Awaited<ReturnType<typeof loadStudy>>}){
  const {cityId,file,terrain}=props;
  const {site,opening,secondary}=districts[cityId]!;
  const plan=quarters[cityId];
  const build=useMemo(()=>plan&&file
    ? (model:DistrictModel)=>buildQuarter(model,cityId,file,terrain)
    : study.build,[plan,file,cityId,terrain,study.build]);
  const span=plan?plan.span*3+plan.height:Math.max(site[2],site[3])*2.8+opening[0][1]*3;
  const {second,surrounds,finish}=study;
  return build?<>
    <District {...props} build={build} span={span}
      surrounds={surrounds}
      finish={finish??squareFinishes[cityId]}/>
    {secondary && second && <District {...props} secondary build={second}
      span={Math.max(secondary.site[2],secondary.site[3])*2.8+secondary.opening[0][1]*3}/>}
  </>:null;
}
