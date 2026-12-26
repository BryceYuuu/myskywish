import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NoColorSpace, SRGBColorSpace } from 'three';
import { groundTextures, flatTerrain, type CityFile } from '../src/components/city3d/city-data';
import { receiveLakeGround } from '../src/components/city3d/city-geometry-client';
import type { LakeBitmaps } from '../src/components/city3d/city-geometry.worker';

function fixture(failAt = -1) {
  const released: number[]=[], consumed: number[]=[], canvases: {width:number}[]=[];
  const images = [0,1,2].map(id => ({width:1024,height:1024,close:()=>released.push(id)})) as unknown as ImageBitmap[];
  const lake: LakeBitmaps={images,canopy:new Float32Array([1,2,3,4])};
  const document = {
    createElement() {
      const c = {
        width: 1, height: 1,
        getContext(mode: string) {
          if (mode==='2d') return {drawImage(){},getImageData(){return {data:new Uint8Array(256*256*4).fill(9)}}};
          assert.equal(mode,'bitmaprenderer');
          if (consumed.length===failAt) return null;
          return {transferFromImageBitmap:(bitmap: ImageBitmap)=>consumed.push(images.indexOf(bitmap))};
        }
      };
      canvases.push(c);
      return c;
    }
  };
  const initial=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:document});
  try {
    return { released, consumed, canvases, result: receiveLakeGround(lake), lake };
  } finally {
    if (initial) Object.defineProperty(globalThis,'document',initial);
    else Reflect.deleteProperty(globalThis,'document');
  }
}

test('West Lake worker layers keep original texture settings through duplicate render and disposal',()=>{
  const { released, consumed, result, lake }=fixture();
  assert.deepEqual(consumed,[0,1,2]);
  assert.deepEqual(released,[]);
  assert.ok(result);
  const file:CityFile={city:'杭州',radius:8000,attribution:'',buildings:[],roads:[],water:[],rivers:[],green:[],labels:[]};
  for(let i=0;i<2;i++){
    const images=groundTextures(file,1024,undefined,flatTerrain,result);
    assert.equal(images.day.image,result.day);
    assert.equal(images.night.image,result.night);
    assert.equal(images.water.image,result.mask);
    assert.equal(images.canopy,lake.canopy);
    assert.equal(images.waterMask,result.waterMask);
    assert.equal(images.waterMask.length,256*256);
    assert.equal(images.waterMask[0],9);
    for(const texture of [images.day,images.night,images.water]){
      assert.equal(texture.image.width,1024);
      assert.equal(texture.image.height,1024);
      assert.equal(texture.colorSpace,texture===images.water?NoColorSpace:SRGBColorSpace);
      assert.ok(texture.flipY && texture.generateMipmaps);
      assert.equal(texture.anisotropy,4);
      texture.dispose();
    }
  }
});

test('failed bitmap transfer releases both consumed canvas stores and unused bitmaps',()=>{
  for(let n=0;n<3;n++){
    const {released,consumed,canvases,result}=fixture(n);
    assert.equal(result,undefined);
    assert.deepEqual(consumed,[0,1,2].slice(0,n));
    assert.deepEqual(released,[0,1,2].slice(n));
    assert.ok(canvases.slice(0,n).every(c=>c.width===0));
  }
});
