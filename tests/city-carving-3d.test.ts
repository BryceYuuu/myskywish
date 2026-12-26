import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {CITIES_3D} from '../src/lib/city3d';
import {carveArchitecture,lighting,stone} from '../src/components/city3d/carving/architecture';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {buildHangzhouSite} from '../src/components/city3d/landmarks/hangzhou-model';
import {loadMoment,streetSites} from '../src/components/city3d/moments/loader';
import {streetModel} from '../src/components/city3d/moments/street';
import {buildTeahouse,teaRoom} from '../src/components/city3d/nanjing/teahouse';
import {buildQinhuai} from '../src/components/city3d/nanjing/waterfront';
import {cityOpening,compositions} from '../src/components/city3d/opening-composition';

const ids=CITIES_3D.map(city=>city.id).sort();
const streetIds=ids.filter(id=>id!=='cn-nanjing');
type Detail = [string,(model:DistrictModel)=>void];

function validate(m:DistrictModel,key:string){
  const count=m.xyz.length/3;
  assert.ok(Number.isInteger(count)&&count>=3,key);
  assert.equal(m.ink.length,count*4,key);
  assert.ok(m.xyz.every(x=>Number.isFinite(Math.fround(x))),key);
  assert.ok(m.ink.every(x=>Number.isInteger(x)&&x>=0&&x<=255),key);
  assert.ok(m.ids.length>=3&&m.ids.length%3===0,key);
  assert.ok(m.ids.every(v=>Number.isInteger(v)&&v>=0&&v<count),key);
  // A nonempty index list can still draw nothing if every face is collapsed.
  let visible=false;
  for(let i=0;i<m.ids.length&&!visible;i+=3){
    const a=m.ids[i]*3,b=m.ids[i+1]*3,c=m.ids[i+2]*3;
    const dx=m.xyz[b]-m.xyz[a],dy=m.xyz[b+1]-m.xyz[a+1],dz=m.xyz[b+2]-m.xyz[a+2];
    const ex=m.xyz[c]-m.xyz[a],ey=m.xyz[c+1]-m.xyz[a+1],ez=m.xyz[c+2]-m.xyz[a+2];
    visible=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex)>1e-10;
  }
  assert.ok(visible,key);
}

function detail(work:Detail|undefined,key:string,allowed:number[]){
  assert.ok(work&&work[0].trim(),key);
  const m=new DistrictModel();
  work[1](m);
  validate(m,key);
  assert.ok(m.ink.every((v,i)=>i%4!==3||allowed.includes(v)),key);
  assert.equal(m.bulbs.length+m.trees.length+m.willows.length+m.blossoms.length+m.garlands.length,0,key);
  return m;
}

// Compare complete local additions at GPU precision. Shared fittings, clothing
// patterns and palette variants are fine. A whole copied scene must be caught.
function record(shapes:Map<string,string>,id:string,...models:DistrictModel[]){
  const digest=createHash('sha256');
  for(const m of models){
    digest.update(new Float32Array(m.xyz));
    digest.update(new Uint32Array(m.ids));
  }
  const hash=digest.digest('hex');
  assert.ok(!shapes.has(hash),id+' repeats the geometry of '+shapes.get(hash));
  shapes.set(hash,id);
}

test('all 234 cities have independent opening, carving and lighting entries',()=>{
  assert.equal(ids.length,234);
  for(const map of [compositions,stone,lighting])assert.deepEqual(Object.keys(map).sort(),ids);
  assert.deepEqual(Object.keys(streetSites).sort(),streetIds);
  const shapes=new Map<string,string>();
  for(const id of ids){
    for(const aspect of [390/844,16/9]){
      const shot=cityOpening(id,aspect,id==='cn-nanjing');
      assert.ok([...shot.target,...shot.position,shot.zoom].every(Number.isFinite)&&shot.zoom>0,id);
    }
    const masonry=detail(stone[id],id+' stone',[0,14,19]);
    const glow=detail(lighting[id],id+' lighting',[1,3,10,17,21]);
    assert.ok((masonry.ids.length+glow.ids.length)/3<=600,id);
    record(shapes,id,masonry,glow);
    // A real district never starts empty. Check that indices in both passes
    // are relative to the appended vertices and the previous face survives.
    const merged=new DistrictModel();
    merged.box(0,0,0,1,1,1,0);
    const offset=merged.xyz.length/3,start=merged.ids.length;
    const original=merged.ids.slice();
    carveArchitecture(merged,id);
    assert.equal(merged.xyz.length,offset*3+masonry.xyz.length+glow.xyz.length,id);
    assert.equal(merged.ids.length,start+masonry.ids.length+glow.ids.length,id);
    assert.deepEqual(merged.ids.slice(0,start),original,id);
    assert.ok(masonry.ids.every((index,i)=>merged.ids[start+i]===index+offset),id);
    assert.ok(glow.ids.every((index,i)=>merged.ids[start+masonry.ids.length+i]===index+offset+masonry.xyz.length/3),id);
  }
});

test('each of 233 street close-ups adds fitted clothing and a crafted object exactly once',async()=>{
  const shapes=new Map<string,string>();
  for(const id of streetIds){
    const scene=await loadMoment(id);
    assert.ok(scene,id);
    const wear=detail(scene.wear,id+' wear',[32,33]);
    const craft=detail(scene.craft,id+' craft',[0,1,2,3,4,10,11,12,13]);
    assert.ok(wear.ids.length/3<100&&craft.ids.length/3<400,id);
    assert.ok(wear.xyz.every((v,i)=>i%3===1?v>.035&&v<.27:Math.abs(v)<.085),id);
    assert.ok(craft.xyz.every((v,i)=>Math.abs(v)<=[1.95,1.25,.96][i%3]),id);
    record(shapes,id,wear,craft);
    const plain=streetModel({...scene,wear:undefined,craft:undefined});
    const full=streetModel(scene);
    assert.equal(full.ids.length-plain.ids.length,wear.ids.length+craft.ids.length,id);
    assert.equal(full.xyz.length-plain.xyz.length,wear.xyz.length+craft.xyz.length,id);
    assert.deepEqual(full.bulbs,plain.bulbs,id);
    assert.ok(full.xyz.length/3<65536,id+' exceeds 16-bit street indices');
  }
});

test('Leifeng detailing is present in the scaled Hangzhou site mesh',()=>{
  const work=new DistrictModel();
  carveArchitecture(work,'cn-hangzhou');
  const site=buildHangzhouSite(0);
  try{
    const positions=site.getAttribute('position').array;
    const ink=site.getAttribute('ink').array;
    assert.deepEqual(positions.slice(-work.xyz.length),new Float32Array(work.xyz));
    assert.deepEqual(ink.slice(-work.ink.length),new Uint8Array(work.ink));
  }finally{site.dispose()}
});

test('Qinhuai keeps the tea-room people, props and lights in its waterfront pass',async()=>{
  assert.equal(await loadMoment('cn-nanjing'),undefined);
  const room=new DistrictModel(),river=new DistrictModel();
  buildTeahouse(room);
  buildQinhuai(river);
  validate(room,'Qinhuai');
  const count=(m:DistrictModel,k:number)=>m.ink.filter((v,i)=>i%4===3&&v===k).length;
  for(const kind of [100,101,102,103,104,105]){
    assert.ok(count(room,kind)>0,'missing tea-room material '+kind);
    assert.equal(count(river,kind),count(room,kind));
  }
  assert.ok(room.bulbs.length>=4*3&&room.bulbs.length%3===0&&room.bulbs.every(Number.isFinite));
  // Tea service sits on the first table, away from the moving sleeves.
  const dining=teaRoom.x-teaRoom.bay;
  const onTable=room.xyz.some((x,i)=>i%3===0&&Math.abs(x-dining)<.067
    &&room.xyz[i+1]>teaRoom.y+.229&&room.xyz[i+1]<teaRoom.y+.283
    &&Math.abs(room.xyz[i+2]-teaRoom.z-.06)<.031&&room.ink[i/3*4+3]===0);
  assert.ok(onTable,'missing tea service');
  // The attendant has a visibly higher head than the seated guests.
  const top=(kind:number)=>Math.max(...room.xyz.filter((_,i)=>i%3===1&&room.ink[(i-1)/3*4+3]===kind));
  assert.ok(top(104)>top(105),'attendant height');
  // Tea sign projects forward from the screens. Moving hands, fan and tray
  // must stay inside the room, between the paper and the outer handrail.
  assert.ok(room.xyz.some((v,i)=>i%3===2&&v>teaRoom.z+.26&&room.ink[(i-2)/3*4+3]===17));
  for(let i=0;i<room.xyz.length/3;i++){
    const kind=room.ink[i*4+3];
    if(kind<102||kind>105)continue;
    const depth=room.xyz[3*i+2]-teaRoom.z;
    assert.ok(depth>.0095&&depth<.15,'moving prop outside tea room');
  }
});
