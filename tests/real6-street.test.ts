import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Triangle,Vector3} from 'three';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {loadMoment,streetSites} from '../src/components/city3d/moments/loader';
import {eastCraft} from '../src/components/city3d/carving/east-craft';
import {heights} from '../src/components/city3d/moments/visitors';
import {valance} from '../src/components/city3d/moments/street-cloth';
import {frond} from '../src/components/city3d/moments/street-garden';

test('fabric and fronds use stationary roots and a flexible edge in one indexed surface',()=>{
  const m=new DistrictModel();
  valance(m,[0,.42,.12],[.5,.42,.12],.06,0xaa3211);
  frond(m,[[[0,.8,0],[.01,.8,0]],[[.13,.9,0],[.15,.9,0]]],0x318661);
  const kinds=m.ink.filter((_,i)=>i%4===3);
  assert.deepEqual(kinds,[26,26,27,27,27,29,29,30,30]);
  assert.equal(new Set(m.ids).size,kinds.length);
  assert.deepEqual(m.xyz.slice(0,6),[0,.42,.12,.5,.42,.12]);
  assert.ok(m.xyz[3*3+1]<m.xyz[3*2+1]);
});

test('each tartan fringe starts inside the folded hem rather than a flat display plane',async()=>{
  const scene=await loadMoment('gb-edinburgh');
  assert.ok(scene?.craft);
  const panels=new DistrictModel(), fringe=new DistrictModel(), original=new DistrictModel();
  eastCraft['gb-edinburgh'][1](original);
  scene.build(panels);
  scene.craft[1](fringe);
  const hem:number[][]=[];
  for(let i=0;i<panels.xyz.length/3;i++){
    if(panels.ink[4*i+3]===28 && panels.xyz[3*i+1]<.14)hem.push(panels.xyz.slice(3*i,3*i+3));
  }
  assert.equal(hem.length,7*9);
  assert.equal(fringe.xyz.length,7*5*8*3);
  for(let i=0;i<fringe.xyz.length;i+=24)for(let offset=0;offset<12;offset+=3){
    // Test both sides of every folded strand individually, including the ridges.
    const root=fringe.xyz.slice(i+offset,i+offset+3);
    const j=hem.findIndex(row=>row[0]>=root[0]);
    assert.ok(j>0&&j%9!==0);
    const a=hem[j-1],b=hem[j],t=(root[0]-a[0])/(b[0]-a[0]);
    const thickness=original.xyz[i+offset+2]-.168;
    assert.ok(Math.abs(a[2]+t*(b[2]-a[2])+thickness-root[2])<1e-8);
    assert.ok(root[1]>a[1]&&root[1]<a[1]+.012);
  }
});

test('the centre of each visitor clears the local display, including five points on walking paths',async()=>{
  const tri=new Triangle(),centre=new Vector3(),closest=new Vector3();
  for(const id of Object.keys(streetSites)){
    const scene=await loadMoment(id);
    assert.ok(scene);
    const props=new DistrictModel();
    scene.build(props);
    scene.craft?.[1](props);
    for(const [i,[x,z,heading,,action]] of scene.people.entries()){
      const scale=heights[i],radius=.023*scale;
      const path=action==='walk'?[-.072,-.036,0,.036,.072]:[0];
      for(const d of path)for(const y of [.029,.081,.131,.182]){
        centre.set(x+d*scale*Math.sin(heading),y*scale,z+d*scale*Math.cos(heading));
        for(let j=0;j<props.ids.length;j+=3){
          tri.a.fromArray(props.xyz,props.ids[j]*3);
          tri.b.fromArray(props.xyz,props.ids[j+1]*3);
          tri.c.fromArray(props.xyz,props.ids[j+2]*3);
          if(Math.max(tri.a.z,tri.b.z,tri.c.z)<centre.z-radius)continue;
          tri.closestPointToPoint(centre,closest);
          if(centre.distanceToSquared(closest)<radius*radius)assert.fail(id+' '+action+' intersects the display at '+y);
        }
      }
    }
  }
});
