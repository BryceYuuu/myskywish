import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { enterHangzhou, mockPublic, sampleWish } from '../tests/helpers/globe';

// Read-only, serial performance probe. Run the same command before and after.
// The clean 8 s trace never reads layout. A separate 8 s trajectory window does.
const label=process.argv[2]||'baseline';
const output=`test-results-flow-performance/${label}`;
const percentile=(values:number[],q:number)=>[...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*q))]??0;
async function main(){
  await mkdir(output,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const summaries=[];
  try{for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
    const name=viewport.width===390?'mobile':'desktop';
    const context=await browser.newContext({viewport,baseURL:'http://127.0.0.1:3002',reducedMotion:'no-preference'});
    const page=await context.newPage(),errors:string[]=[];
    // tsx keeps function names using this helper inside serialized evaluators.
    await page.addInitScript('window.__name = (value) => value;');
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-03-20T04:00:00Z'));
    await mockPublic(page,Array.from({length:80},(_,i)=>sampleWish(`flow-wish-${String(i).padStart(5,'0')}`)));
    await enterHangzhou(page);await page.mouse.move(12,12);await page.waitForTimeout(1000);
    await page.screenshot({path:`${output}/${name}-start.png`});
    const session=await context.newCDPSession(page);await session.send('Performance.enable');
    const metrics=async()=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]));
    await session.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.frame,toplevel,blink.user_timing',transferMode:'ReturnAsStream'});
    const before=await metrics();
    const timing=await page.evaluate(async()=>new Promise<{frames:number[];longTasks:{start:number;duration:number}[];cloudFrames:number;elapsed:number;count:number}>(resolve=>{
      const frames:number[]=[],longTasks:{start:number;duration:number}[]=[],cloud=document.querySelector<HTMLElement>('[data-testid="city-backdrop"]')!;
      const cloudStart=Number(cloud.dataset.frame),observer=new PerformanceObserver(list=>{for(const entry of list.getEntries())longTasks.push({start:entry.startTime,duration:entry.duration});});
      observer.observe({entryTypes:['longtask']});let start=0,last=0;
      const frame=(now:number)=>{if(!start)start=now;if(last)frames.push(now-last);last=now;
        if(now-start>=8000){observer.disconnect();resolve({frames,longTasks,cloudFrames:Number(cloud.dataset.frame)-cloudStart,elapsed:now-start,count:document.querySelectorAll('.sky-lantern[data-flow-slot]').length});}
        else requestAnimationFrame(frame);};requestAnimationFrame(frame);
    }));
    const after=await metrics();
    const completed=new Promise<{stream:string}>((resolve,reject)=>session.once('Tracing.tracingComplete',payload=>payload.stream?resolve({stream:payload.stream}):reject(new Error('Chrome did not return a trace stream'))));await session.send('Tracing.end');
    const {stream}=await completed;let trace='';
    while(true){const chunk=await session.send('IO.read',{handle:stream});trace+=chunk.base64Encoded?Buffer.from(chunk.data,'base64').toString():chunk.data;if(chunk.eof)break;}
    await session.send('IO.close',{handle:stream});
    await writeFile(`${output}/${name}-trace.json.gz`,gzipSync(trace));
    const events=JSON.parse(trace).traceEvents as {name:string;dur?:number;ph:string;ts:number}[];
    const eventsOf=(name:string)=>events.filter(event=>event.name===name&&event.ph==='X');
    const draws=events.filter(event=>event.name==='DrawFrame'&&event.ph==='I').map(event=>event.ts).sort((a,b)=>a-b);
    const drawIntervals=draws.slice(1).map((time,index)=>(time-draws[index])/1000);
    const compositor={drawn:draws.length,dropped:events.filter(event=>event.name==='DroppedFrame'&&event.ph==='I').length,fps:draws.length/(timing.elapsed/1000),p50:percentile(drawIntervals,.5),p95:percentile(drawIntervals,.95),p99:percentile(drawIntervals,.99),max:Math.max(...drawIntervals)};
    const traceStats=Object.fromEntries(['Layout','UpdateLayoutTree','Paint','CompositeLayers','RunTask'].map(name=>{const matching=eventsOf(name);return[name,{count:matching.length,totalMs:matching.reduce((sum,event)=>sum+(event.dur??0),0)/1000,maxMs:Math.max(0,...matching.map(event=>(event.dur??0)/1000))}]}));
    const trajectory=await page.evaluate(async()=>new Promise<{time:number;lights:{id:string;generation:string;x:number;y:number;left:number;top:number;width:number;height:number}[]}[]>(resolve=>{
      const samples:{time:number;lights:{id:string;generation:string;x:number;y:number;left:number;top:number;width:number;height:number}[]}[]=[],start=performance.now();let last=0;
      const frame=(now:number)=>{if(now-last>=50){last=now;samples.push({time:now-start,lights:[...document.querySelectorAll<HTMLElement>('.sky-lantern[data-flow-slot]')].filter(element=>element.getAttribute('aria-hidden')==='false').map(element=>{
        const paper=element.querySelector('.sky-lantern-paper')!.getBoundingClientRect();return{id:element.dataset.ideaId!,generation:element.dataset.flowGeneration!,x:paper.x+paper.width/2,y:paper.y+paper.height/2,left:paper.x,top:paper.y,width:paper.width,height:paper.height};})});}
        if(now-start>=8000)resolve(samples);else requestAnimationFrame(frame);};requestAnimationFrame(frame);
    }));
    const movement={comparisons:0,stationary:0,downward:0,maxDownward:0,overlapFrames:0,maxOverlaps:0};
    trajectory.forEach((sample,index)=>{let overlaps=0;for(let i=0;i<sample.lights.length;i++){const point=sample.lights[i];
      if(index){const old=trajectory[index-1].lights.find(value=>value.id===point.id&&value.generation===point.generation);if(old){movement.comparisons++;const dy=point.y-old.y;if(Math.abs(dy)<.005)movement.stationary++;if(dy>.1)movement.downward++;movement.maxDownward=Math.max(movement.maxDownward,dy);}}
      for(let j=i+1;j<sample.lights.length;j++){const other=sample.lights[j];if(point.left<other.left+other.width&&point.left+point.width>other.left&&point.top<other.top+other.height&&point.top+point.height>other.top)overlaps++;}}
      if(overlaps)movement.overlapFrames++;movement.maxOverlaps=Math.max(movement.maxOverlaps,overlaps);
    });
    const names=['LayoutCount','LayoutDuration','RecalcStyleCount','RecalcStyleDuration','ScriptDuration','TaskDuration'];
    const summary={label,name,viewport,elapsed:timing.elapsed,count:timing.count,raf:{count:timing.frames.length,meanMs:timing.frames.reduce((a,b)=>a+b,0)/timing.frames.length,p50:percentile(timing.frames,.5),p95:percentile(timing.frames,.95),p99:percentile(timing.frames,.99),max:Math.max(...timing.frames),over25ms:timing.frames.filter(value=>value>25).length,over50ms:timing.frames.filter(value=>value>50).length},compositor,cloudFPS:timing.cloudFrames/(timing.elapsed/1000),longTasks:timing.longTasks,metrics:Object.fromEntries(names.map(name=>[name,after[name]-before[name]])),traceStats,trajectory:movement,errors};
    summaries.push(summary);await writeFile(`${output}/${name}.json`,JSON.stringify({summary,timing,trajectory},null,2));
    await page.screenshot({path:`${output}/${name}-end.png`});console.log(JSON.stringify(summary));
    await session.detach();await context.close();
  }}finally{await browser.close();}
  await writeFile(`${output}/summary.json`,JSON.stringify(summaries,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
