import assert from 'node:assert/strict';
import {test} from 'node:test';
import {treeGeometry} from '../src/components/city3d/foliage';
import {Vector2} from 'three';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {bakeRelief, districtMaterial, shadowSlope} from '../src/components/city3d/landmarks/district-material';
import {buildHangzhouSite} from '../src/components/city3d/landmarks/hangzhou-model';
import {makeUniforms} from '../src/components/city3d/city-shaders';

test('ground projection follows the world sun for rotated sites',()=>{
  const light=new Vector2(.66/.57,.47/.57);
  for(const yaw of [0,-1.57,.6,.207,.35,Math.PI]){
    const slope=shadowSlope(yaw);
    const world=slope.rotateAround(new Vector2(),-yaw);
    assert.ok(world.distanceTo(light)<1e-6);
  }
});

test('tree silhouettes share the relief map and moving objects stay out of the bake',()=>{
  const m=new DistrictModel();
  m.box(0,0,0,3,1,3,0,7);
  m.box(0,1,0,4,2,4,0,32);
  const mesh=m.finish(), span=24, yaw=.63;
  const empty=bakeRelief(mesh,span);
  assert.ok(empty.image.data);
  assert.equal(empty.image.data.some(n=>n>0),false);
  const trees=new Float32Array([0,3,0,.92, 500,4,-300,.55]);
  const map=bakeRelief(mesh,span,trees,yaw);
  const mat=districtMaterial(makeUniforms(),map,span,false,yaw);
  const slope=shadowSlope(yaw);
  assert.ok(mat.uniforms.reliefSlope.value.equals(slope));
  assert.ok(map.image.data);
  assert.equal(map.image.data.byteLength,768*768);
  const x=Math.floor((.5+3*slope.x/span)*768),z=Math.floor((.5+3*slope.y/span)*768);
  assert.ok(map.image.data[z*768+x]>=18);
  assert.equal(map.image.data[384*768+384],0);
  mat.dispose();map.dispose();empty.dispose();mesh.dispose();
});

test('West Lake tree instances each retain one compact shadow caster',()=>{
  for(const i of [0,1,3,4]){
    const g=buildHangzhouSite(i),ink=g.getAttribute('ink');
    assert.deepEqual(Object.keys(g.attributes).sort(),['ink','position']);
    assert.ok(g.index!.array instanceof Uint16Array);
    let low=0,high=0;
    for(let j=0;j<ink.count;j++){
      if(ink.getW(j)===32)low++;
      if(ink.getW(j)===255)high++;
    }
    assert.ok(low>0);
    assert.equal(low,high);
    assert.equal(low,(g.trees.length+g.willows.length)/4);
    if(i===1)assert.equal(g.willows.length,8);
    const index=g.index!.array;
    for(let j=0;j<index.length;j+=3){
      const crown=ink.getW(index[j])>=32;
      if(crown!==(ink.getW(index[j+1])>=32) || crown!==(ink.getW(index[j+2])>=32))
        assert.fail('Crown crossed a material boundary');
    }
    g.dispose();
  }
});

test('forest and street trees share bounded templates with one vec4 per planting',()=>{
  for(const [species,count,triangles] of [
    ['forest',25000,8], ['park',950,24], ['broadleaf',693,150],
    ['broadleaf',132,540], ['blossom',8,540], ['willow',12,900],
  ] as const){
    const locations=new Float32Array(count*4);
    for(let i=0;i<count;i++)locations.set([i,1,0,1],4*i);
    const g=treeGeometry(locations,species);
    assert.equal(g.instanceCount,count);
    assert.equal(g.attributes.crown.array,locations);
    assert.ok(g.index!.count<=triangles*3);
    assert.ok(g.index!.array instanceof Uint16Array);
    const {position,normal,leaf}=g.attributes;
    assert.equal(position.count,normal.count);
    assert.equal(position.count,leaf.count);
    for(const attr of [position,normal,leaf])assert.ok(attr.array.every(Number.isFinite));
    const index=g.index!.array;
    for(let j=0;j<index.length;j+=3) {
      const wood=leaf.getX(index[j])<0;
      for(const v of [index[j],index[j+1],index[j+2]]){
        assert.ok(v<position.count);
        assert.equal(leaf.getX(v)<0,wood);
      }
    }
    if(species!=='forest') {
      g.computeBoundingBox();
      assert.ok(g.boundingBox!.min.y<=-1);
      assert.ok(g.boundingBox!.max.y>1);
    }
    g.dispose();
  }
});

test('willows reproduce the same shoots with fixed roots and flexible hanging tips',()=>{
  const locations=new Float32Array([3,1,2,1]);
  const a=treeGeometry(locations,'willow'), b=treeGeometry(locations,'willow');
  assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
  const {position,leaf}=a.attributes;
  let tips=0,roots=0;
  for(let i=0;i<leaf.count;i++){
    if(leaf.getX(i)<0 && position.getY(i)<-1){
      assert.equal(leaf.getZ(i),0);
      roots++;
    }
    if(leaf.getZ(i)===1 && position.getY(i)<0)tips++;
  }
  assert.ok(roots>=4 && tips>10);
  a.dispose(); b.dispose();
});
