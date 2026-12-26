import type { FloatingCityProfile } from './floating-city-types';

/** Existing, visually approved Beijing calibration. Kept as a single source so
 * legacy helper calls and the scene catalog cannot drift apart. */
export const BEIJING_FLOATING_PROFILE:FloatingCityProfile = {
  id:'beijing',sourceWidth:1672,sourceHeight:941,baseDepth:.025,palette:'beijing',
  landmarks:[
    {id:'temple',label:'天坛',u:.355,v:.49,bounds:{left:.294,top:.321,right:.418,bottom:.559}},
    {id:'palace',label:'故宫',u:.557,v:.40,bounds:{left:.46,top:.292,right:.667,bottom:.481}},
    {id:'wall',label:'长城',u:.165,v:.31,bounds:{left:.08,top:.229,right:.25,bottom:.38}},
    {id:'cbd',label:'国贸天际线',u:.853,v:.27,bounds:{left:.802,top:.115,right:.951,bottom:.399}},
  ],
  depthPlates:[
    {bounds:{left:0,top:.13,right:.29,bottom:.43},featherX:.065,featherY:.10,depth:-.19},
    {bounds:{left:.78,top:.02,right:.99,bottom:.43},featherX:.06,featherY:.10,depth:-.22},
    {bounds:{left:.445,top:.26,right:.705,bottom:.57},featherX:.055,featherY:.09,depth:.005},
    {bounds:{left:.065,top:.47,right:.23,bottom:.66},featherX:.055,featherY:.09,depth:.16},
    {bounds:{left:.70,top:.56,right:.975,bottom:.91},featherX:.055,featherY:.09,depth:.23},
    {bounds:{left:.291,top:.285,right:.437,bottom:.88},featherX:.055,featherY:.10,depth:.27},
  ],
};

/** Uncalibrated artwork never silently inherits another city's buildings. */
export const NEUTRAL_FLOATING_PROFILE:FloatingCityProfile = {
  id:'uncalibrated',sourceWidth:1672,sourceHeight:941,baseDepth:0,landmarks:[],depthPlates:[],palette:'coast',
};

export function floatingProfileFor(scene:{id:string;floatingProfile?:FloatingCityProfile}) {
  return scene.floatingProfile ?? (scene.id==='beijing'?BEIJING_FLOATING_PROFILE:NEUTRAL_FLOATING_PROFILE);
}

export function floatingSourceAspect(profile:FloatingCityProfile) {
  return (profile.sourceHeight??Math.round(profile.sourceWidth*941/1672))/profile.sourceWidth;
}
