import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const directory = join(process.cwd(), 'public/assets/earth-tiles');
type Tile = {path:string;z:number;x:number;y:number;width:number;height:number;bounds:[number,number,number,number];bytes:number;sha256:string};
const manifest = JSON.parse(readFileSync(join(directory,'manifest.json'),'utf8')) as {
  source:{path:string;sha256:string;width:number;height:number};licenseUrl:string;
  projection:{tileSize:number;minzoom:number;maxzoom:number;northLatitude:number;southLatitude:number};
  tileCount:number;tileBytes:number;tiles:Tile[];
};
const checksum=(buffer:Buffer)=>createHash('sha256').update(buffer).digest('hex');
const near=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

test('NASA本地瓦片来源可追溯，85张完整512像素XYZ图片总量小于1MB',async()=>{
  assert.equal(manifest.projection.tileSize,512);
  assert.equal(manifest.projection.minzoom,0);assert.equal(manifest.projection.maxzoom,3);
  assert.equal(manifest.tileCount,85);assert.equal(manifest.tiles.length,85);
  assert.equal(new Set(manifest.tiles.map(tile=>tile.path)).size,85);
  assert.equal(checksum(readFileSync(join(process.cwd(),'public',manifest.source.path))),manifest.source.sha256);
  assert.equal(manifest.licenseUrl,'https://www.nasa.gov/nasa-brand-center/images-and-media/');
  const files=readdirSync(directory,{recursive:true}).filter((name):name is string=>typeof name==='string'&&name.endsWith('.webp'));
  assert.equal(files.length,85);
  let bytes=0;
  for(let z=0;z<=3;z++)for(let x=0;x<2**z;x++)for(let y=0;y<2**z;y++){
    const path=`${z}/${x}/${y}.webp`,tile=manifest.tiles.find(tile=>tile.path===path);
    assert.ok(tile,path);assert.deepEqual([tile.z,tile.x,tile.y],[z,x,y]);
    const image=readFileSync(join(directory,path));bytes+=image.length;
    assert.equal(image.length,tile.bytes,path);assert.equal(checksum(image),tile.sha256,path);
    const metadata=await sharp(image).metadata();
    assert.equal(metadata.format,'webp');assert.equal(metadata.width,512);assert.equal(metadata.height,512);
  }
  assert.equal(bytes,manifest.tileBytes);assert.ok(bytes<1_000_000);
  assert.ok(readFileSync(join(directory,'0/0/0.webp')).length<30_000,'首片适合优先请求');
});

test('XYZ边界符合Web Mercator金标准，城市落入正确瓦片且无经纬空隙',()=>{
  const tile=(path:string)=>manifest.tiles.find(tile=>tile.path===path)!;
  const world=tile('0/0/0.webp').bounds;
  near(world[0],-180);near(world[1],-85.0511287798066);near(world[2],180);near(world[3],85.0511287798066);
  const northWest=tile('2/0/0.webp').bounds;
  near(northWest[0],-180);near(northWest[1],66.51326044311186);near(northWest[2],-90);
  near(tile('3/6/3.webp').bounds[3],40.97989806962013);
  for(const [path,lat,lng]of [['3/6/3.webp',30.25,120.17],['3/2/3.webp',40.71,-74.01],['3/3/2.webp',51.51,-.13],['3/7/4.webp',-33.87,151.21]] as const){
    const [w,s,e,n]=tile(path).bounds;assert.ok(lng>=w&&lng<e&&lat>s&&lat<=n,path);
  }
  for(const current of manifest.tiles){
    const [w,s,e,n]=current.bounds;
    assert.ok(w<e&&s<n&&w>=-180&&e<=180&&s>=-85.052&&n<=85.052);
    if(current.x+1<2**current.z)near(e,tile(`${current.z}/${current.x+1}/${current.y}.webp`).bounds[0]);
    if(current.y+1<2**current.z)near(s,tile(`${current.z}/${current.x}/${current.y+1}.webp`).bounds[3]);
  }
});

test('实际像素与NASA原始地理位置对齐，高纬控制点拒绝等距经纬图直接拉伸',async()=>{
  const source=await sharp(join(process.cwd(),'public',manifest.source.path)).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(source.info.width,4096);assert.equal(source.info.height,2048);assert.equal(source.info.channels,3);
  // Broad interiors avoid coastline aliasing. Iceland/Siberia/Greenland especially
  // distinguish true Mercator reprojection from stretching a 2:1 source to a square.
  const controls=[['Iceland',64.7,-18.5],['Siberia',60,90],['Egypt',24,28],['Australia',-25,133],['Pacific',10,-140],['Greenland',72,-42]] as const;
  for(const [name,latitude,longitude]of controls){
    const u=(longitude+180)/360;
    const v=(1-Math.asinh(Math.tan(latitude*Math.PI/180))/Math.PI)/2;
    const gx=Math.floor(u*4096),gy=Math.floor(v*4096);
    const actual=await sharp(join(directory,`3/${Math.floor(gx/512)}/${Math.floor(gy/512)}.webp`)).extract({left:gx%512,top:gy%512,width:1,height:1}).removeAlpha().raw().toBuffer();
    const sx=Math.round(u*4096-.5),sy=Math.round((.5-latitude/180)*2048-.5),offset=(sy*4096+sx)*3;
    const expected=source.data.subarray(offset,offset+3);
    const error=actual.reduce((sum,value,index)=>sum+Math.abs(value-expected[index]),0)/3;
    assert.ok(error<18,`${name}: reprojection color error ${error}`);
  }
});
