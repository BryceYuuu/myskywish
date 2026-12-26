import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {bankTower,busan,fernsehturm,namsan,needle} from '../src/components/city3d/landmarks/seven-skylines';

test('circular lookouts unwrap complete bays across diagonal faces and meet behind a post',()=>{
  for(const [build,y,count,levels] of [
    [needle,1.13,24,1],[needle,14.39,48,1],[bankTower,28.74,36,2],
    [fernsehturm,20.41,36,1],[namsan,11.65,40,3],[busan,9.85,32,1]
  ] as const){
    const m=new DistrictModel();
    build(m);
    const first=m.xyz.findIndex((value,k)=>k%3===1&&value===y&&m.ink[(k-1)/3*4+3]===98);
    assert.ok(first>0,build.name);
    const start=(first-1)/3;
    for(const j of [0,1]){
      const head=start+j*(count+1);
      assert.deepEqual(m.xyz.slice(head*3,head*3+3),m.xyz.slice((head+count)*3,(head+count)*3+3));
      for(let i=0;i<=count;i++){
        const offset=4*(head+i);
        assert.deepEqual(m.ink.slice(offset,offset+4),[i,j*levels,m.ink[start*4+2],98]);
      }
    }
    let faces=0;
    for(let k=0;k<m.ids.length;k+=3){
      const a=m.ids[k];
      if(a<start || a>=start+2*(count+1))continue;
      const cols=m.ids.slice(k,k+3).map(i=>m.ink[i*4]);
      assert.equal(Math.max(...cols)-Math.min(...cols),1);
      faces++;
    }
    assert.equal(faces,2*count);
  }
});
