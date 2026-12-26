import type {V} from '../landmarks/model';
import {MovingModel} from './body';
import type {Species} from './itineraries';

// Shoulder at the origin, beak pointing down +X. Every section of the
// leading edge and the flight feathers shares the same wrist hinge.
const ivory=0xfff6e2,ink=0x243148,slate=0x657895,amber=0xffb442;
type Plumage=[body:number,cap:number,coverts:number,tips:number,beak:number,span:number];
const plumage:Record<Species,Plumage>={
  parrot:[0x32b979,0xffbd31,0x20a955,0x2457af,ink,.443],
  egret:[ivory,ivory,0xfffdf1,0xdbecfa,amber,.48],
  ibis:[ivory,ink,ivory,0x384664,ink,.51],
  tern:[ivory,ink,0xe0edfa,ink,0xee5322,.55],
  gull:[ivory,ivory,0xd2e4fc,ink,amber,.5],
  goose:[0xe0cfb2,ink,0xae8964,0x513e38,amber,.49],
  crane:[ivory,0xda402d,ivory,ink,amber,.51],
  hawk:[0xb97a45,0xffd494,0x80442b,0x382534,amber,.53],
  magpie:[ivory,ink,0x2d597a,ink,ink,.41],
  dove:[0xf6ece2,ivory,0xeeeff8,0x97aed0,0xdb7644,.41],
  beeEater:[0x24bdaf,0xffb242,0xff9044,0x006078,ink,.43],
  swift:[0xffdfc0,ink,0x36516e,0x202739,ink,.54],
};

export function birdShape(species:Species){
  const m=new MovingModel();
  const [body,cap,coverts,tips,bill,span]=plumage[species];
  const wader=species==='egret'||species==='crane'||species==='ibis';
  const extended=wader||species==='goose';
  const swept=species==='tern'||species==='swift';
  const fan=species==='hawk'||species==='crane'||species==='ibis'||species==='goose';
  const folded=species==='egret';
  const neck=folded?.156:wader?.267:extended?.227:.138;
  const head=extended?.083:.05;
  const depth=swept?.76:species==='dove'?1.14:1;
  const sides=[-1,1];
  const darkBack=species==='magpie'||species==='swift'||species==='gull'||species==='tern'||species==='goose';
  const mantle=darkBack?coverts:body;
  // A deep breast and tapered keel, short tail coverts and a folded or
  // outstretched neck give the birds different silhouettes at street scale.
  const sections:V[][]=[];
  for(const [x,y,r] of [[-.192,.011,.006],[-.105,.002,.036],[.008,0,.055],[.087,.004,.041],[.134,.034,.014]]){
    const ring:V[]=[];
    for(let i=0;i<8;i++){
      const a=Math.PI*.25*i;
      ring.push([x,y+depth*r*Math.cos(a),depth*r*.84*Math.sin(a)]);
    }
    sections.push(ring);
  }
  // Preserve a light breast under the darker saddle. The coverts narrow
  // into the neck so even a small bank reveals the plumage change.
  let last:number[]=[];
  for(let j=0;j<sections.length;j++){
    const row=sections[j].map((p,i)=>m.point(p,(i===0||i===1||i===7)&&j<4?mantle:body,0));
    if(last.length)m.join(last,row);
    last=row;
  }
  if(extended){
    const n:V=[neck,head,0],bend:V=folded?[.087,.061,0]:[neck-.06,head-.007,0];
    const base:V=[.109,.007,0];
    m.beam([.06,.006,0],base,.023,body,0,.018);
    m.beam(base,bend,.018,body,0,.014);
    m.beam(bend,n,.014,species==='goose'?ink:body,0,.016);
  }
  m.orb(neck,head,0,extended?.029:.035,.032,cap,0,7,4);
  const beakEnd=neck+(wader?.142:species==='tern'||species==='beeEater'?.092:.072);
  m.beam([neck+.015,head-.003,0],[beakEnd,head-.012,0],.013,bill,0,.002);
  if(species==='hawk'||species==='ibis')m.beam([beakEnd-.018,head-.011,0],[beakEnd+.007,head-.031,0],.005,bill,0,.001);
  for(const side of sides){
    m.orb(neck+.009,head+.005,side*(extended?.024:.029),.006,.006,ink,0,4,2);
    if(species==='goose'||species==='magpie'||species==='beeEater'){
      const cheek:V[]=[[neck-.025,head-.012,side*.014],[neck-.012,head-.022,side*.019],
        [neck+.018,head-.013,side*.027],[neck-.01,head,side*.034]];
      const patch=cheek.map(p=>m.point(p,species==='beeEater'?ink:ivory,0));
      m.ids.push(patch[0],patch[1],patch[3],patch[1],patch[2],patch[3]);
    }
    if(wader){
      const foot:V=[-.344,-.012,side*.021];
      m.beam([-.046,-.014,side*.016],foot,.005,ink,0,.003);
      m.beam(foot,[-.39,-.019,side*.031],.003,amber,0,.001);
    }
    const long=species==='magpie'||species==='beeEater'||species==='parrot';
    const tail=long?-.403:swept?-.33:-.24;
    // Forked streamers, tapered trains or a broad raptor fan. Split the
    // vanes at their tips, keeping all of them anchored under the rump.
    const blades=fan?4:3;
    const width=swept?.096:fan?.086:long?.051:.064;
    for(let i=0;i<blades;i++){
      const u=i/blades,v=(i+1)/blades;
      const tip=(q:number)=>swept?-.205-.125*q*q:tail+(long?.133:.026)*q*q;
      const vane=(q:number,distal:boolean):V=>distal
        ?[tip(q),.024+.016*q,side*q*width]
        :[-.121,.004+.008*q,side*q*.036];
      m.surface([[vane(u,false),vane(v,false)],[vane(u,true),vane(v-.026,true)]],
        long||swept?tips:fan&&i===blades-1?coverts:body,12,false);
    }
    const arc=(z:number,x:number,y:number,c:number):V[]=>[
      [x,y,side*z],[x-c*.31,y+.018,side*z],[x-c,y-.003,side*z],[x-c*.37,y-.008,side*z],
    ];
    const wrist=arc(.252,.1,.039,fan?.184:.142);
    m.surface([
      arc(.018,.068,.012,.157),arc(.144,.065,.026,swept?.12:.171),wrist,
      arc(.345,.066,.038,fan?.152:.116),
    ],coverts,1);
    const sweep=swept?-.126:fan?-.038:.008;
    const count=fan?7:5;
    for(let j=0;j<count;j++){
      const q=j/(count-1), x=.071-.156*q;
      const midZ=.341-.026*q,endZ=span-(fan?.067:.142)*q*q;
      const tipX=sweep-q*(fan?.136:.064);
      const section=(z:number,p:number,y:number,w:number):V[]=>[
        [p-w,y,side*z],[p,y+.006,side*z],[p+w,y-.002,side*z],
      ];
      const end=section(endZ,tipX,.01-.021*q,.002);
      const start=section(.251,x,.043-.003*q,.026);
      const mid=section(midZ,x*.68+tipX*.32,.039-.005*q,.024);
      // A narrow, lighter rachis runs down the middle of each primary.
      // Shared vertices avoid a moving seam at the wrist when it flexes.
      const inner=start.map(p=>m.point(p,coverts,1));
      const outer=mid.map((p,k)=>m.point(p,k===1?coverts:tips,1));
      m.join(inner,outer,false);
      m.join(outer,end.map(p=>m.point(p,tips,1)),false);
    }
    if(species==='magpie'||species==='dove'||species==='hawk'||species==='beeEater'){
      m.surface([[[.048,.045,side*.16],[-.085,.031,side*.16]],[[.068,.055,side*.198],[-.074,.04,side*.192]]],
        species==='beeEater'?0x16cbbf:species==='dove'?0xb5cce2:ivory,1,false);
    }
  }
  return m.finish();
}
