'use client';
import {lazy, Suspense} from 'react';
import type {SculptProps} from './kit';
import type {Study} from './places';
import {districts,quarters} from '../districts';
import {prepareSculpt} from './registry';
import {loadStudy} from './study-loader';

type SceneModule = {default: React.ComponentType<SculptProps>; build?:Study; surrounds?:Study};
type Load = () => Promise<SceneModule>;
const scenes: Record<string, Load> = {
  'cn-huaian': () => import('./huaian').then(m=>({default:m.default,build:m.huaian})),
  'cn-beijing': () => import('./palace').then(m=>({default:m.default,build:m.palace})),
  'cn-suzhou': () => import('./pingjiang').then(m=>({default:m.default,build:m.canal})),
  'cn-chongqing': () => import('./hongya').then(m=>({default:m.default,build:m.hongya})),
  'cn-shanghai': () => import('./bund').then(m=>({default:m.default,build:m.bund})),
};

function studyScene(id: string): Load {
  return async () => {
    const [{default: Scene}, study] = await Promise.all([import('./study-scene'), loadStudy(id)]);
    return {default: (props: SculptProps) => <Scene {...props} study={study}/>,
      build:quarters[id] ? undefined : study.build, surrounds:study.surrounds};
  };
}

// Share the loader with React.lazy, including a refined study's closure.
// Failed hints must not poison retries. This cache contains code only.
const views = Object.fromEntries(Object.keys(districts).map(id => {
  const fetch = scenes[id] ?? studyScene(id);
  let pending:Promise<SceneModule>|undefined;
  const load=()=>pending??=fetch().catch(error=>{pending=undefined;throw error;});
  return [id, {load, View: lazy(load)}];
}));

export function prepareDistrict(id: string, signal?:AbortSignal, mounted?:()=>boolean) {
  const scene=views[id]?.load();
  if(scene && signal) {
    void Promise.all([scene,import('./district-preparation')]).then(([module,{primeDistrict}])=>{
      if(module.build && !signal.aborted && !mounted?.())primeDistrict(id,module.build,module.surrounds,signal);
    }).catch(()=>{ /* The ordinary renderer can always build from scratch. */ });
  }
  return Promise.all([scene, prepareSculpt(id)]);
}

export function DistrictLandmarks(props:SculptProps) {
  const View = views[props.cityId]?.View;
  return View ? <Suspense fallback={null}><View {...props}/></Suspense> : null;
}
