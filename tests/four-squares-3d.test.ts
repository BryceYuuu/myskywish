import {test} from 'node:test';
import assert from 'node:assert/strict';
import {districts, quarters} from '../src/components/city3d/districts';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {squareFinishes} from '../src/components/city3d/landmarks/square-finishes';
import {nightPoster,WINTER_POSTER_VERSION} from '../src/lib/city-continents';
import {cityPosterUrl,citySurfacePath,CITY_SCENE_VERSION} from '../src/lib/city3d';
import {studies} from '../src/components/city3d/landmarks/studies';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {hasThemedDisplay} from '../src/components/city3d/landmarks/christmas';

test('the new landmarks, tree uniforms and framed poster pairs agree',()=>{
  for(const id of ['gr-athens','jp-nagoya','us-new-orleans','gb-leeds']){
    assert.ok(districts[id]?.portrait && !quarters[id] && hasThemedDisplay(id),id);
    const model=new DistrictModel();
    studies[id](model);
    const finish=squareFinishes[id]!;
    if(finish.foliage)assert.equal(finish.foliage.length,4,id);
    assert.ok(model.trees.length>0 && model.ink.every((n,i)=>i%4!==3 || n<32),id);
    for(const portrait of [false,true]){
      // Both orientations of each season advance together. Ground masks stay cached.
      const version=cityPosterUrl(id,portrait).split('?')[1];
      assert.equal(nightPoster(id,portrait).split('?')[1],'v='+WINTER_POSTER_VERSION);
      assert.equal(version,cityPosterUrl(id,!portrait).split('?')[1]);
      assert.equal(citySurfacePath(id),'surfaces/'+id+'.bin?v='+CITY_SCENE_VERSION);
    }
  }
});

test('the replacement sites leave the streets outside the square intact',()=>{
  const [x,z,,,a]=districts['us-new-orleans']!.site;
  const cleared=getSculptExclude('us-new-orleans')!;
  const at=(u:number,v:number)=>cleared(x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v,2);
  assert.ok(at(0,6.5) && at(-4.4,5.1) && at(4.3,8.2));
  assert.ok(!at(-6,7) && !at(6,7) && !at(0,13.4));
  assert.ok(getSculptExclude('jp-nagoya')!(41.25,-67.35,1.4));
  assert.ok(getSculptExclude('gb-leeds')!(10.6,-1.9,3.3));
});
