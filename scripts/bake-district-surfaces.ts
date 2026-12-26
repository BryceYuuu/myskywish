/**
 * Rebuild after changing the streets, parks or water data. Run with
 * node --import tsx scripts/bake-district-surfaces.ts using @napi-rs/canvas
 * as a build-time tool. No extra renderer is bundled in the game.
 */
import {quayFoundations} from './quay-foundations';
import {restoreHarbour} from './harbour-water';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { canalWorld } from '../src/components/city3d/li-canal';
import { channel } from '../src/components/city3d/landmarks/canal-banks';
import { getSculptExclude } from '../src/components/city3d/landmarks/excludes';
import { districts, streetBounds, withinDistrict } from '../src/components/city3d/districts';
import { type CityFile, decodeCity, groundTextures, readDem, makeTerrain } from '../src/components/city3d/city-data';

const { createCanvas } = createRequire(import.meta.url)('@napi-rs/canvas');
Object.defineProperty(globalThis, 'document', {value:{createElement:()=>createCanvas(1,1)}});
const base = 'public/assets/city3d/';
const size = 1024;
mkdirSync(base+'surfaces', {recursive:true});
const linear = Array.from({length:256},(_,i) => i<=10 ? i/3294.6 : ((i/255+.055)/1.055)**2.4);
// Reuse alpha at a different scale. Mid-grey is neutral, shadows are dark and
// roads are light. A single bilinear lookup preserves the tiny streets near the camera.
function streetDetail(file: CityFile, id: string) {
  const [cx, cz, radius] = streetBounds(districts[id]!);
  const scale = size / (2 * radius);
  const ctx: CanvasRenderingContext2D = createCanvas(size, size).getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  ctx.setTransform(scale, 0, 0, scale, size / 2 - cx * scale, size / 2 - cz * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const path = (points: number[]) => {
    ctx.moveTo(points[0] / 100, points[1] / 100);
    for (let j = 2; j < points.length; j += 2) ctx.lineTo(points[j] / 100, points[j + 1] / 100);
  };
  const exclude = getSculptExclude(id);
  ctx.beginPath();
  for (const {p, h, f} of file.buildings) {
    if (f || p.length < 6 || Math.max(Math.abs(p[0]/100-cx), Math.abs(p[1]/100-cz)) > radius + 25) continue;
    let x = 0, z = 0;
    for (let j = 0; j < p.length; j += 2) { x += p[j]; z += p[j+1]; }
    if (exclude?.(x/(50*p.length), z/(50*p.length), h/10)) continue;
    path(p);
    ctx.closePath();
  }
  for (const [width, tone] of [[1.8, 105], [.95, 77], [.43, 42]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = 'rgb('+tone+','+tone+','+tone+')';
    ctx.stroke();
  }
  const roads = file.roads.filter(({p}) => {
    for (let j = 0; j < p.length; j += 2) {
      if (Math.max(Math.abs(p[j]/100-cx), Math.abs(p[j+1]/100-cz)) < radius+60) return true;
    }
    return false;
  });
  // Draw kerbs first, then continuous asphalt across intersections.
  const widths = [...new Set(roads.map(r => r.w))];
  for (const kerb of [true, false]) {
    ctx.strokeStyle = kerb ? '#eeeeee' : '#aaaaaa';
    for (const w of widths) {
      ctx.beginPath();
      for (const r of roads) if (r.w === w) path(r.p);
      ctx.lineWidth = Math.max(.43, w / 10) + (kerb ? .29 : 0);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  for (const r of roads) if (r.w >= 12) path(r.p);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = .078;
  ctx.setLineDash([.34, .75]);
  ctx.stroke();
  if(id==='cn-huaian'){
    // Reserve zero for the two narrow branches around Zhongzhou Island.
    ctx.fillStyle='#000';
    ctx.beginPath();
    for(const [x,z] of channel){
      const [wx,,wz]=canalWorld(x,0,z);
      ctx.lineTo(wx,wz);
    }
    ctx.fill();
  }
  return ctx.getImageData(0, 0, size, size).data;
}

// The coarse coastal DEM includes the piers as dry land. Restore the water
// between them, leaving the mapped buildings and ferry terminals themselves intact.
const quays: Record<string, [number,number][]> = {
  'cn-haikou': [[-182,-218],[-141,-200],[-153,-176],[-181,-172]],
  'cn-wuxi': [[212.8,-37.6],[215,-39.2],[226.1,-24.2],[223.9,-22.6]],
  'hk-hong-kong': [[-175,34],[-55,34],[-55,105],[-78,99],[-105,88],[-142,78],[-175,71]],
  'mo-macau': [[-226,-96],[-197,-103],[-182,-102],[-143,-110],[-128,-117],[-128,-67],[-226,-67]],
};

async function bake(id:string) {
  const file=decodeCity(JSON.parse(readFileSync(base+id+'.json','utf8')));
  let sea;
  if(file.dem?.sea) {
    const dem=file.dem, bytes=Uint8Array.from(readFileSync(base+dem.src));
    sea=makeTerrain(await readDem(bytes.buffer,dem.grid),dem.grid,file.radius/10,2.2,true).sea;
  }
  const textures=groundTextures(file,size,sea);
  const pixels=(key:'day'|'night'|'water') => (textures[key].image as HTMLCanvasElement)
    .getContext('2d')!.getImageData(0,0,size,size).data;
  const quay=quays[id];
  if(quay){
    const ctx=(textures.water.image as HTMLCanvasElement).getContext('2d')!;
    const k=size/(file.radius/5);
    ctx.save();
    ctx.fillStyle='#fff';
    ctx.setTransform(k,0,0,k,size/2,size/2);
    ctx.beginPath();
    for(const [x,z] of quay)ctx.lineTo(x,z);
    ctx.fill();
    ctx.restore();
  }
  const day=pixels('day'), night=pixels('night'), water=pixels('water');
  const data=new Uint8Array(size*size*4);
  const streets = streetDetail(file, id);
  if(id==='cn-haikou' || id==='cn-lanzhou' || id==='cn-wuxi'){
    // The deck is now a mesh. Its rasterized road would obscure the reflections below it.
    const scene=districts[id]!,[x,z,r]=streetBounds(scene);
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      if(withinDistrict(scene,x+(i+.5-size/2)*2*r/size,z+(j+.5-size/2)*2*r/size))
        streets[(j*size+i)*4]=128;
    }
  }
  // Quantize the softly filtered lighting masks for download, retaining 8-bit shorelines.
  const mask = (value: number) => Math.max(0, Math.min(255, Math.round(value / 16) * 16));
  // RGB = city water, vegetation and warm road light. A = local streets and contact shadows.
  for (let i=0;i<data.length;i+=4) {
    const j=i ^ ((size-1)*4*size);
    data[j]=water[i];
    data[j+1]=mask((linear[day[i+1]]-linear[day[i]])*4096);
    data[j+2]=mask(255*linear[night[i]]);
    data[j+3]=mask(streets[i]);
  }
  restoreHarbour(id,data,file.radius/10);
  quayFoundations(id,data,file);
  const packed=gzipSync(data,{level:9});
  writeFileSync(base+'surfaces/'+id+'.bin',packed);
  console.log(id,packed.length);
}

async function main() {
  const ids=process.argv.slice(2);
  for(const id of ids.length?ids:Object.keys(districts)){
    if(!districts[id])throw new Error('Unknown district '+id);
    await bake(id);
  }
}
void main();
