import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { enterHangzhou, mockPublic, sampleWish } from '../tests/helpers/globe';

async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:1440,height:1000},baseURL:'http://127.0.0.1:3002',reducedMotion:'no-preference'});
    const page=await context.newPage();await page.addInitScript('window.__name = (value) => value;');
    await page.clock.setFixedTime(new Date('2026-03-20T04:00:00Z'));
    await mockPublic(page,Array.from({length:80},(_,i)=>sampleWish(`flow-wish-${String(i).padStart(5,'0')}`)));
    await enterHangzhou(page);await page.mouse.move(12,12);await page.waitForTimeout(800);
    const session=await context.newCDPSession(page),frames:{time:number;data:string}[]=[];
    session.on('Page.screencastFrame',event=>{if(frames.length<900)frames.push({time:event.metadata.timestamp??Date.now()/1000,data:event.data});void session.send('Page.screencastFrameAck',{sessionId:event.sessionId}).catch(()=>{});});
    await session.send('Page.startScreencast',{format:'jpeg',quality:84,maxWidth:1440,maxHeight:1000,everyNthFrame:1});
    await page.waitForTimeout(8400);await session.send('Page.stopScreencast');
    await session.detach();await context.close();
    const directory=resolve('test-results-flow-performance/optimized/video-frames'),output=resolve('docs/screenshots/lantern-flow');
    await mkdir(directory,{recursive:true});await mkdir(output,{recursive:true});
    const entries=[];
    for(let index=0;index<frames.length;index++){
      const path=`${directory}/${String(index).padStart(5,'0')}.jpg`;await writeFile(path,Buffer.from(frames[index].data,'base64'));
      entries.push(`file '${path}'\nduration ${Math.max(.001,(frames[index+1]?.time??frames[index].time+1/60)-frames[index].time).toFixed(6)}`);
    }
    await writeFile(`${directory}/frames.txt`,entries.join('\n'));
    execFileSync('/opt/homebrew/bin/ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',`${directory}/frames.txt`,'-t','8','-r','60','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',`${output}/lantern-flow-smooth-8s.mp4`]);
    execFileSync('/opt/homebrew/bin/ffmpeg',['-hide_banner','-loglevel','error','-y','-i',`${output}/lantern-flow-smooth-8s.mp4`,'-vf',"select='eq(n,0)+eq(n,240)+eq(n,479)',scale=720:-1,tile=3x1",'-frames:v','1',`${output}/flow-smooth-contact-sheet.jpg`]);
    await writeFile(`${directory}/capture.json`,JSON.stringify({frames:frames.length,sourceDuration:frames.at(-1)!.time-frames[0].time,sourceFPS:frames.length/(frames.at(-1)!.time-frames[0].time),note:'Real-time CDP capture; no animation-clock manipulation. MP4 is 8 s at 60 fps; capture overhead is separate from the performance benchmark.'},null,2));
    console.log(JSON.stringify({frames:frames.length,sourceDuration:frames.at(-1)!.time-frames[0].time,output:`${output}/lantern-flow-smooth-8s.mp4`}));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
