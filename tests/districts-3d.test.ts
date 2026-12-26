import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera, Vector3} from 'three';
import {districts, districtView, districtOpening} from '../src/components/city3d/districts';
import {getSculptExclude} from '../src/components/city3d/landmarks/excludes';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {bakeRelief} from '../src/components/city3d/landmarks/district-material';
import {bund} from '../src/components/city3d/landmarks/bund';
import {hongya} from '../src/components/city3d/landmarks/hongya';
import {palace} from '../src/components/city3d/landmarks/palace';
import {huaian} from '../src/components/city3d/landmarks/huaian';
import {canal} from '../src/components/city3d/landmarks/pingjiang';
import {buildingGeometryBuffers,decodeCity,flatTerrain,type CityFile} from '../src/components/city3d/city-data';

for (const [city,build] of Object.entries({shanghai:bund,chongqing:hongya,beijing:palace,suzhou:canal,huaian})) {
  const id = 'cn-'+city;
  const scene = districts[id]!;
  test(id+' has reachable landmarks in both orientations and suppresses overlapping map blocks',()=>{
    const file = decodeCity(JSON.parse(readFileSync('public/assets/city3d/'+id+'.json','utf8')) as CityFile);
    const exclude=getSculptExclude(id)!;
    const [x,z,w,,a]=scene.site;
    assert.ok(exclude(x,z,1));
    assert.ok(exclude(x+(w-.1)*Math.cos(a),z-(w-.1)*Math.sin(a),1));
    assert.ok(!exclude(-500,500,1));
    for (const name of Object.keys(scene.labels)) assert.ok(file.labels.some(l=>l.name===name), name);
    for (const shot of [scene.opening,...Object.values(scene.labels)]) {
      for (const aspect of [390/844,1,1080/660]) {
        const opening=shot===scene.opening;
        const view=opening ? districtOpening(scene,aspect) : districtView(shot,aspect);
        const camera=new PerspectiveCamera(38,aspect,.22,32000);
        camera.position.set(...view.position);
        camera.lookAt(...view.target);
        camera.updateMatrixWorld();
        const point=new Vector3(...view.target).project(camera);
        if (opening) {
          const center=new Vector3(x,5,z).project(camera);
          assert.ok(Math.abs(center.x)<1 && Math.abs(center.y)<1 && Math.abs(center.z)<1);
        }
        assert.ok(Math.abs(point.x)<.001 && Math.abs(point.y)<.001 && Math.abs(point.z)<1);
      }
    }
    const packed=buildingGeometryBuffers(file,false,flatTerrain,exclude);
    assert.ok(packed.nor instanceof Int8Array && packed.seed instanceof Uint16Array);
  });
  test(id+' uses one indexed model and a single-channel shadow texture', t=>{
    const m=new DistrictModel();
    build(m);
    const g=m.finish(), index=g.index!;
    const pos=g.getAttribute('position');
    assert.equal(g.getAttribute('ink').count,pos.count);
    assert.ok(g.boundingSphere && Number.isFinite(g.boundingSphere.radius));
    assert.ok(index.array instanceof Uint16Array);
    assert.ok(index.array.every(i=>i<pos.count));
    const trees=new Float32Array([...m.trees,...m.willows,...m.blossoms]);
    assert.ok(trees.every(Number.isFinite) && m.bulbs.every(Number.isFinite));
    for(const batch of [m.trees,m.willows,m.blossoms]){
      assert.equal(batch.length%4,0);
      for(let i=3;i<batch.length;i+=4)assert.ok(batch[i]>0);
    }
    if(build===huaian || build===canal)assert.ok(m.willows.length>=8);
    if(build===canal)assert.ok(m.blossoms.length>0);
    assert.equal(m.bulbs.length%3,0);
    const bytes=index.array.byteLength+pos.count*16+trees.byteLength+4*m.bulbs.length;
    t.diagnostic(JSON.stringify({bytes,vertices:pos.count,triangles:index.count/3}));
    assert.ok(bytes<3*1024*1024);
    const map=bakeRelief(g,160,trees);
    assert.ok(map.image.data);
    assert.equal(map.image.data.byteLength,768*768);
    assert.ok(map.image.data.some(x=>x>0));
    map.dispose();
    g.dispose();
  });
}
