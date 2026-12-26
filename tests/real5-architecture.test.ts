import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';

test('stone, timber and glass sections have solid ends and only an embedded back seam',()=>{
  const profiles=new Set<string>();
  for(const kind of [5,23,16]){
    const m=new DistrictModel(),w=kind===23?.18:.7;
    m.surface([[[0,0,0],[w,0,0]],[[0,.64,0],[w,.64,0]]],0x997155,kind,false);
    const first=m.ids.length;
    detailElevations(m,[0,0,-1],0);
    const edges=new Map<string,number>();
    const normals=[new Set<number>(),new Set<number>()];
    for(let i=first;i<m.ids.length;i+=3){
      const ids=m.ids.slice(i,i+3);
      for(let j=0;j<3;j++){
        const a=ids[j],b=ids[(j+1)%3],key=[Math.min(a,b),Math.max(a,b)].join('/');
        edges.set(key,(edges.get(key)??0)+1);
      }
      const [a,b,c]=ids.map(v=>m.xyz.slice(v*3,v*3+3));
      if(a[0]===b[0]&&b[0]===c[0]){
        const signedArea=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]);
        assert.ok(Math.abs(signedArea)>1e-9);
        normals[a[0]===0?0:1].add(Math.sign(signedArea));
      }
    }
    assert.deepEqual(normals.map(n=>n.size),[1,1]);
    assert.equal(new Set([...normals[0],...normals[1]]).size,2);
    for(const [edge,n] of edges){
      if(n===2)continue;
      assert.equal(n,1);
      for(const i of edge.split('/'))assert.ok(m.xyz[Number(i)*3+2]>0);
    }
    const depths=m.xyz.slice(12).filter((_,i)=>i%3===2);
    const scale=Math.abs(Math.min(...depths));
    profiles.add(depths.filter(d=>d<0).map(d=>(d/scale).toFixed(2)).join('/'));
  }
  assert.equal(profiles.size,3);
});

test('dense street models reuse end vertices within the original 800-vertex reserve',()=>{
  const m=new DistrictModel();
  for(let i=0;i<55000;i++)m.point([0,0,0],0,0);
  for(let i=0;i<120;i++){
    m.surface([[[i,0,0],[i+.7,0,0]],[[i,.64,0],[i+.7,.64,0]]],0x997155,5,false);
  }
  assert.equal(detailElevations(m,[0,0,-1],0),800);
  assert.ok(m.ids.every(i=>i<m.xyz.length/3));
});
