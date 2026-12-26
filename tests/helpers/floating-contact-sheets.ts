import sharp, { type OverlayOptions } from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { CITY_SCENES, DREAM_CITY, URBAN_SCENES } from '../../src/lib/city-scenes';

const directory='docs/screenshots/floating-runtime-audit';
const scenes=[...Object.values(CITY_SCENES),URBAN_SCENES.modern,URBAN_SCENES.historic,DREAM_CITY];
const label=(text:string,width:number)=>Buffer.from(`<svg width="${width}" height="28"><rect width="100%" height="100%" fill="#171c2c"/><text x="10" y="19" fill="#f2eee8" font-size="14" font-family="Arial">${text.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text></svg>`);

export async function sourceContactSheets(){
  await mkdir(`${directory}/sources`,{recursive:true});
  const manifest:{scene:string;light:string;path:string;width:number|undefined;height:number|undefined}[]=[];
  for(let offset=0;offset<scenes.length;offset+=6){
    const batch=scenes.slice(offset,offset+6),tileWidth=668,tileHeight=404,images:OverlayOptions[]=[];
    for(const [row,scene] of batch.entries())for(const [col,light] of ['day','night'].entries()){
      const path=light==='day'?scene.dayImage:scene.image,metadata=await sharp(`public${path}`).metadata();
      const tile=await sharp(`public${path}`).resize(tileWidth,376,{fit:'contain',background:'#111725'}).flatten({background:'#111725'}).png().toBuffer();
      images.push({input:tile,left:col*tileWidth,top:row*tileHeight+28},{input:label(`${scene.id} | ${light} | original ${metadata.width} x ${metadata.height}`,tileWidth),left:col*tileWidth,top:row*tileHeight});
      manifest.push({scene:scene.id,light,path,width:metadata.width,height:metadata.height});
    }
    await sharp({create:{width:tileWidth*2,height:tileHeight*batch.length,channels:3,background:'#111725'}}).composite(images).png().toFile(`${directory}/sources/sheet-${Math.floor(offset/6)+1}.png`);
  }
  await writeFile(`${directory}/sources/manifest.json`,JSON.stringify({kind:'Unmodified source artwork, resized only for review; 33 profiles / 66 day-night assets; dream-city source only, no public route',assets:manifest},null,2));
}

export async function runtimeContactSheets(){
  const accessible=scenes.filter(scene=>scene.id!=='dream-city'),summaries:unknown[]=[];
  await mkdir(`${directory}/contact-sheets`,{recursive:true});
  for(let offset=0;offset<accessible.length;offset+=8){
    const batch=accessible.slice(offset,offset+8),tileWidth=600,tileHeight=445,images:OverlayOptions[]=[];
    for(const [cityRow,scene] of batch.entries()){
      const evidence=JSON.parse(await readFile(`${directory}/runtime/${scene.id}/evidence.json`,'utf8'));
      summaries.push({scene:scene.id,city:evidence.city,actualWishes:evidence.actualWishes,writes:evidence.writes,errors:evidence.errors,looks:evidence.samples.map((sample:{light:string;direction:string;gpu:{uniforms:unknown;calibration:unknown}})=>({light:sample.light,direction:sample.direction,uniforms:sample.gpu.uniforms,calibration:sample.gpu.calibration}))});
      for(const [col,light] of ['day','night'].entries()){
        const direction=light==='day'?'left':'right';
        images.push({input:await sharp(`${directory}/runtime/${scene.id}/${light}-${direction}.png`).resize(tileWidth,417).png().toBuffer(),left:col*tileWidth,top:cityRow*tileHeight+28},
          {input:label(`${scene.id} ${light} ${direction} | wishes ${evidence.actualWishes}`,tileWidth),left:col*tileWidth,top:cityRow*tileHeight});
      }
    }
    await sharp({create:{width:tileWidth*2,height:tileHeight*batch.length,channels:3,background:'#111725'}}).composite(images).png().toFile(`${directory}/contact-sheets/sheet-${Math.floor(offset/8)+1}.png`);
  }
  await writeFile(`${directory}/runtime-summary.json`,JSON.stringify({kind:'32 public journeys, real API GET-only sessions; 256 normal-motion GPU/raster samples and 64 panorama screenshots plus Seoul/Dubai details; same GPU program calibrated with straight lines and restored before screenshots',scenes:summaries},null,2));
}
if(process.argv[1]?.endsWith('floating-contact-sheets.ts')){
  void(async()=>{if(process.argv.includes('--runtime'))await runtimeContactSheets();else await sourceContactSheets();})().catch(error=>{console.error(error);process.exitCode=1;});
}
