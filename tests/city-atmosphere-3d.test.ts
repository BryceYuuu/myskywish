import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LinearMipmapLinearFilter, PerspectiveCamera, RedFormat, RepeatWrapping, Vector2, Vector3 } from 'three';
import { SKY_FIELD_SIZE, skyField } from '../src/lib/sky-field';
import { lightSky } from '../src/components/city3d/city-3d';
import { cityBearing, districts, districtOpening } from '../src/components/city3d/districts';
import { hangzhouShots, westLakeView } from '../src/components/city3d/hangzhou-views';
import { makeUniforms } from '../src/components/city3d/city-shaders';
import { castMask, needsShadowUpdate, setShadowProjection, shadowLayer, shadowMaterial, shadowSize } from '../src/components/city3d/city-shadows';
import { shadowSlope } from '../src/components/city3d/landmarks/district-material';
import { waterfrontMask } from '../src/components/city3d/huangpu-reflection';

test('the sky shares a periodic CPU field and releases each scene texture independently', () => {
  const a=makeUniforms().uCloudMap.value, b=makeUniforms().uCloudMap.value;
  assert.notEqual(a,b);
  assert.equal(a.image.data,b.image.data);
  assert.equal(a.image.data,skyField());
  assert.equal(a.image.data!.byteLength,64*1024);
  assert.equal(a.format,RedFormat);
  assert.equal(a.minFilter,LinearMipmapLinearFilter);
  assert.equal(a.generateMipmaps,true);
  assert.equal(a.wrapS,RepeatWrapping);
  assert.equal(a.wrapT,RepeatWrapping);
  a.dispose();
  const tile=skyField(), n=SKY_FIELD_SIZE;
  // Compare edge transitions with ordinary neighbouring samples in both axes.
  for (const row of [true,false]) {
    const at=(i:number,j:number)=>tile[row ? i*n+j : j*n+i];
    let seam=0,interior=0;
    for(let i=0;i<n;i++){
      seam+=Math.abs(at(i,0)-at(i,n-1));
      for(let j=1;j<n;j++)interior+=Math.abs(at(i,j)-at(i,j-1));
    }
    assert.ok(interior>0 && seam<interior*1.5/(n-1));
  }
  b.dispose();
});

test('dusk sky, local relief and city shadow projection agree across all rotated districts',()=>{
  for(const [id, district] of Object.entries(districts)){
    const u=makeUniforms();
    u.uDistrict.value=district!.code;
    u.uDusk.value=1;
    u.uDay.value=0;
    const bearing=cityBearing(id);
    lightSky(u,bearing);
    const center=new Vector3(11,2,-35);
    setShadowProjection(u,center,90);
    const slope=u.uShadowSlope.value;
    const disc=u.uDiscDir.value;
    assert.ok(Math.abs(disc.length()-1)<1e-6);
    assert.ok(slope.clone().normalize().dot(new Vector2(-disc.x,-disc.z).normalize())>.9999,id);
    const yaw=district!.site[4];
    const local=shadowSlope(yaw,bearing).rotateAround(new Vector2(),-yaw);
    assert.ok(local.distanceTo(slope)<1e-6,id);
    const projected=(world:Vector3)=>new Vector2(world.x-center.x,world.z-center.z).addScaledVector(slope,world.y-center.y);
    assert.ok(projected(center.clone().addScaledVector(u.uSunDir.value,14)).length()<1e-6);
  }
});

test('cached shadow pass has a bounded single channel and never overlaps the mirror-only layer',()=>{
  assert.equal(shadowSize(true)**2,100*1024);
  assert.equal(shadowSize(false)**2,256*1024);
  assert.equal(waterfrontMask&castMask,1);
  assert.ok(castMask & (1<<shadowLayer));
  const u=makeUniforms(), last=u.uSunDir.value.clone();
  const mat=shadowMaterial(u);
  assert.equal(mat.depthTest,false);
  assert.equal(mat.depthWrite,false);
  assert.equal(mat.uniforms.uShadowMap,undefined);
  assert.ok(needsShadowUpdate(u,last,0));
  u.uShadowReady.value=1;
  assert.ok(!needsShadowUpdate(u,last,100));
  // Switching to the overview changes visibility, never the world-space shadow.
  u.uHangzhou.value=1;
  u.uFogNear.value=900;
  assert.ok(!needsShadowUpdate(u,last,1));
  assert.equal(mat.uniforms.uLakeScale,undefined);
  u.uSunDir.value.set(1,0,0);
  assert.ok(!needsShadowUpdate(u,last,.1));
  assert.ok(needsShadowUpdate(u,last,.5));
  setShadowProjection(u,new Vector3(),100);
  assert.ok(u.uShadowSlope.value.length()<3.5);
  u.uSunI.value=0;
  assert.ok(!needsShadowUpdate(u,last,100));
  mat.dispose();
});

test('intermediate screen widths keep both banks of the Huangpu and the West Lake pagoda in frame',()=>{
  for(let i=40;i<=180;i+=2){
    const aspect=i/100;
    const camera=new PerspectiveCamera(38,aspect,.22,32000);
    for(const [view,points] of [
      [districtOpening(districts['cn-shanghai']!,aspect),[[47,5,-123],[203.25,64,-83.29],[145.22,49,-153.56]]],
      [westLakeView(aspect),[[-126.9,0,229.9],[-126.9,hangzhouShots[0].spire!,229.9]]],
    ] as const){
      camera.position.fromArray(view.position);
      camera.lookAt(new Vector3().fromArray(view.target));
      camera.updateMatrixWorld();
      for(const coords of points){
        const projected=new Vector3(...coords).project(camera);
        assert.ok(Math.abs(projected.x)<1 && Math.abs(projected.y)<1 && Math.abs(projected.z)<1,
          JSON.stringify({aspect,coords,projected}));
      }
    }
  }
});
