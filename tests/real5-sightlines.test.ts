import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {streetSites} from '../src/components/city3d/moments/loader';
import {laneSite} from '../src/components/city3d/neighborhood/site';
import {plans} from '../src/components/city3d/neighborhood/plans';

test('the street stage and tapered camera corridor clear existing lane roofs and tree crowns',()=>{
  for(const [id,[x,,z,yaw]] of Object.entries(streetSites)){
    if(!plans[id])continue;
    const [cx,cz]=laneSite(id),c=Math.cos(yaw),s=Math.sin(yaw);
    const lots=readFileSync('public/assets/city3d/lanes/'+id+'.bin');
    for(let i=0;i<lots.length;i+=8){
      const dx=cx+(lots.readUInt16BE(i)-32768)*.1-x;
      const dz=cz+(lots.readUInt16BE(i+2)-32768)*.1-z;
      const width=lots[i+4]*.05,depth=lots[i+5]*.05;
      const u=dx*c-dz*s,v=dx*s+dz*c;
      const radius=width?.46*Math.hypot(width,depth)+.15:depth;
      if(Math.abs(u)>2.15+radius||v< -1-radius||v>5+radius)continue;
      // Lane vertices rotate in the opposite direction to the camera basis.
      const angle=lots[i+7]*Math.PI/128+yaw,co=Math.cos(angle),si=Math.sin(angle);
      for(let j=-5;j<=25;j++){
        const half=Math.max(.65,2.15-.21*Math.max(0,j/5-1));
        for(let k=-12;k<=12;k++){
          const a=k*half/12-u,b=j/5-v;
          const inside=width
            ? Math.abs(a*co+b*si)<.46*width+.08 && Math.abs(b*co-a*si)<.46*depth+.08
            : a*a+b*b<depth*depth;
          assert.ok(!inside,id+' blocked by lane lot '+i/8);
        }
      }
    }
  }
});
