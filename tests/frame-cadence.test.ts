import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrameCadence } from '../src/lib/frame-cadence';

test('idle motion keeps its requested cadence across ordinary, early and high-refresh display clocks', () => {
  for (const rate of [30,60]) for(const refresh of [60,64,90,120,144]) {
    const renderDue=createFrameCadence(), rendered:number[]=[];
    for(let frame=0;frame<refresh*10;frame++) {
      const timestamp=frame*1000/refresh + (frame%3===1?.25:0);
      if(renderDue(timestamp,rate)) rendered.push(timestamp);
    }
    assert.ok(Math.abs(rendered.length-rate*10)<=2,`${rate} fps on ${refresh} Hz produced ${rendered.length} frames`);
    const gaps=rendered.slice(1).map((time,index)=>time-rendered[index]).sort((a,b)=>a-b);
    assert.ok(gaps[Math.floor(gaps.length/2)]<1000/rate+1000/refresh*.55,`median drift on ${refresh} Hz`);
  }
});

test('long pauses and direct camera changes render immediately without a catch-up burst', () => {
  const renderDue=createFrameCadence();
  assert.equal(renderDue(0,30),true);assert.equal(renderDue(16,30),false);
  assert.equal(renderDue(20,60),true,'interaction switches cadence immediately');
  assert.equal(renderDue(21,60,true),true,'camera refresh is not delayed');
  assert.equal(renderDue(22,60),false);
  assert.equal(renderDue(60000,30),true,'resuming does not replay missed frames');
  assert.equal(renderDue(60001,30),false);
  assert.equal(renderDue(60033,30),true);
});
