'use client';

import {usePlanet} from './app-shell';
import AmbientAtmosphere from './ambient-atmosphere';
import WinterSnowOverlay from './winter-snow-overlay';
import Explorer from './explorer';

export default function GlobeHome() {
  const {reducedMotion,publishing,snowfall}=usePlanet();
  return <>
    <AmbientAtmosphere reducedMotion={reducedMotion} paused={publishing} snowfall={snowfall}/>
    <WinterSnowOverlay active={snowfall} reducedMotion={reducedMotion} paused={publishing} density={1}/>
    <Explorer/>
  </>;
}
