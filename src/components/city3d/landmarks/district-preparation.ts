import {districts} from '../districts';
import {carveArchitecture} from '../carving/architecture';
import {detailElevations} from './elevation';
import {DistrictModel} from './district-kit';
import type {Study} from './places';

// Only the terrain-independent prefix can run during the map download.
// The renderer always owns the result exclusively. It adds the current
// terrain, seasonal display, shadows and materials to it exactly once.
function districtSteps(id:string,build:Study,surrounds?:Study) {
  const {opening,site}=districts[id]!;
  const model=new DistrictModel();
  const steps=[
    () => build(model),
    () => { surrounds?.(model); detailElevations(model,opening[1],site[4]); },
    () => carveArchitecture(model,id),
  ];
  return {id,build,surrounds,model,steps};
}

type Draft=ReturnType<typeof districtSteps> & {release:()=>void};
let current:Draft|undefined;

// One in-flight district, no retained model cache. Idle work never gates
// presentation. A cached city may already be ready before the first slice.
export function primeDistrict(id:string,build:Study,surrounds:Study|undefined,signal:AbortSignal) {
  if(signal.aborted)return;
  current?.release();
  let cancel:(()=>void)|undefined;
  const draft={...districtSteps(id,build,surrounds),release};
  current=draft;
  function release(){
    cancel?.();
    signal.removeEventListener('abort',release);
    if(current===draft)current=undefined;
  }
  function advance(){
    if(current!==draft||signal.aborted)return;
    try { draft.steps.shift()?.(); }
    catch { release(); return; } // Preserve the renderer's normal error handling.
    if(draft.steps.length)schedule();
  }
  function schedule(){
    if(typeof window.requestIdleCallback==='function'){
      const handle=window.requestIdleCallback(advance);
      cancel=()=>window.cancelIdleCallback(handle);
    } else {
      const handle=window.setTimeout(advance,8);
      cancel=()=>window.clearTimeout(handle);
    }
  }
  signal.addEventListener('abort',release,{once:true});
  schedule();
}

export function primaryDistrictModel(id:string,build:Study,surrounds?:Study){
  const pending=current;
  const match=pending?.id===id && pending.build===build && pending.surrounds===surrounds;
  const draft=match ? pending : districtSteps(id,build,surrounds);
  if(match)pending.release();
  for(const step of draft.steps)step();
  return draft.model;
}
