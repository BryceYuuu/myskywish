import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {loadStudy} from '../src/components/city3d/landmarks/study-loader';
import {primeDistrict,primaryDistrictModel} from '../src/components/city3d/landmarks/district-preparation';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {carveArchitecture} from '../src/components/city3d/carving/architecture';
import {districts} from '../src/components/city3d/districts';

test('idle slices, early handoff and cancellation leave the original landmark intact', async () => {
  const tasks=new Map<number,()=>void>();
  let handle=0;
  const original=Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{
    requestIdleCallback(cb:()=>void){ tasks.set(++handle,cb); return handle; },
    cancelIdleCallback(id:number){ tasks.delete(id); },
  }});
  const advance=()=>{
    const [id,run]=[...tasks][0];
    tasks.delete(id);run();
  };
  try {
    for(const city of ['cn-shenzhen','cn-yangzhou','gb-edinburgh']){
      const {build,surrounds}=await loadStudy(city);
      const {site,opening}=districts[city]!;
      const expected=new DistrictModel();
      build(expected);
      surrounds?.(expected);
      detailElevations(expected,opening[1],site[4]);
      carveArchitecture(expected,city);
      for(const count of [0,1,2,3]){
        const signal=new AbortController();
        let calls=0;
        const draw=(model:DistrictModel)=>{calls++;build(model);};
        primeDistrict(city,draw,surrounds,signal.signal);
        for(let i=0;i<count;i++)advance();
        const actual=primaryDistrictModel(city,draw,surrounds);
        assert.equal(calls,1);
        assert.deepEqual(actual,expected,city);
        assert.equal(tasks.size,0);
        signal.abort();
      }
      const controller=new AbortController();
      primeDistrict(city,build,surrounds,controller.signal);
      advance();
      controller.abort();
      assert.equal(tasks.size,0);
      primeDistrict(city,build,surrounds,controller.signal);
      assert.equal(tasks.size,0);
    }
  }finally{
    if(original)Object.defineProperty(globalThis,'window',original);
    else Reflect.deleteProperty(globalThis,'window');
  }
});
