import {fit,rim} from './street-cycle';
import {valance} from './street-cloth';
import {frond,spray} from './street-garden';
import type {DistrictModel as M, V} from '../landmarks/district-kit';
import type {Moment} from './types';
export type { M,V };

export const cream=0xffe4b9, rust=0xa7422b, ink=0x242438, blue=0x2367a6, sky=0x77cdc9, teal=0x157875,
  jade=0x398660, honey=0xffb435, rose=0xe75a73, red=0xd53132, wood=0x78402b, wine=0x912440, white=0xfff2d6;
export const signs=[-1,1], tau=Math.PI*2, market=[red,cream,teal,honey,rose,blue];

export function scene(title:Moment['title'],mood:Moment['mood'],people:Moment['people'],build:Moment['build']):Moment {
  return {title,mood,people,build};
}

// Discs and rings face the visitor. A strip of facets keeps the counters open.
export function disk(m:M,x:number,y:number,z:number,r:number,c:number,k=0,inner=0,n=16){
  const row=(t:number):V[]=>Array.from({length:n},(_,i)=>[x+t*Math.cos(i*tau/n),y+t*Math.sin(i*tau/n),z]);
  if(inner)m.surface([row(r),row(inner)],c,k);
  else {
    const center=m.point([x,y,z],c,k),ids=row(r).map(v=>m.point(v,c,k));
    ids.forEach((p,i)=>m.ids.push(center,p,ids[(i+1)%n]));
  }
}
export function lamp(m:M,x:number,y:number,z:number,r=.045,c=honey){
  m.orb(x,y,z,r,r*1.2,c,c===honey?1:11,8,3);
  for(const s of signs)m.box(x,y+s*r*1.13-r*.11,z,r*1.05,r*.22,r*1.05,ink);
  if(m.bulbs.length<36)m.bulbs.push(x,y,z+.038);
}
export function garland(m:M,a:number,b:number,y:number,z:number,n:number,colours:number[],flags=false){
  const at=(i:number):V=>[a+(b-a)*i/n,y-.105*Math.sin(Math.PI*i/n),z-.028*Math.sin(Math.PI*2*i/n)];
  for(let i=0;i<n;i++){
    const from=at(i),to=at(i+1),[x,h,d]=at(i+.5),c=colours[i%colours.length];
    m.beam(from,to,.0035,ink);
    if(flags)m.surface([[from,to],[[x-.016,h-.127,d+.025],[x+.016,h-.127,d+.025]]],c,4,false);
    else lamp(m,x,h-.042,d,.035,c);
  }
}
export function arch(m:M,x:number,y:number,z:number,r:number,c:number,thick=.032,k=0){
  const row=(a:number):V[]=>Array.from({length:13},(_,i)=>[x+a*Math.cos(i*Math.PI/12),y+a*Math.sin(i*Math.PI/12),z]);
  m.surface([row(r),row(r+thick)],c,k,false);
}
export function awning(m:M,x:number,y:number,z:number,w:number,c:number,c2=cream,depth=.3){
  const n=Math.max(5,Math.floor(w/.106)|1),d=w/n;
  for(let i=0;i<n;i++) {
    const a=x-w*.5+d*i,b=a+d;
    const front:V[]=[[a,y-.1,z+depth],[b,y-.1,z+depth]];
    const color=i%2?c2:c;
    m.surface([[[a,y,z],[b,y,z]],[[a,y-.035,z+depth*.56],[b,y-.035,z+depth*.56]],front],color,15,false);
    valance(m,front[0],front[1],.052,color);
  }
  for(const s of signs)m.beam([x+s*w*.48,y-.22,z],[x+s*w*.48,y-.1,z+depth],.009,ink);
}
type Style='tile'|'machiya'|'thai'|'timber'|'nordic'|'canal'|'arch'|'arcade'|'deco'|'civic'|'dome'|'flat'|'bazaar'|'alpine'|'loft'|'palace';
// The sill of every shop faces +Z. Projecting cornices, arches, and upper
// floors are real profiles so the silhouettes hold up from an oblique angle.
export function front(m:M,x:number,w:number,style:Style,wall:number,trim:number,h=.67){
  const tile=['tile','machiya','thai'].includes(style);
  const gable=['timber','nordic','canal','alpine'].includes(style);
  const arc=['arch','arcade','dome','bazaar'].includes(style);
  m.box(x,0,-.46,w,h,.61,wall,style==='loft'||style==='canal'?20:arc||style==='civic'||style==='deco'||style==='palace'?19:21);
  m.box(x,0,-.46,w+.035,.055,.67,trim);
  m.box(x,h-.071,-.46,w+.045,.029,.67,trim);
  m.box(x,h-.012,-.46,w+.072,.028,.72,cream);
  const bays=Math.max(2,Math.round(w/(tile?.31:arc?.455:.402))),u=(w-.084)/bays;
  for(let i=0;i<bays;i++){
    const px=x+(i-(bays-1)/2)*u;
    const y=i===(bays>>1)&&!arc?.068:.108, height=h-y-.135,rad=Math.min(u*.356,.175);
    m.box(px,y-.022,-.143,u*.83,height+.041,.03,trim);
    m.box(px,y,-.123,u*.71,height,.02,0xffc67e,i%2===0?12:3);
    m.box(px,y-.035,-.119,u*.87,.029,.07,tile?wood:cream);
    if(arc){
      const base=h-.133-rad;
      m.box(px,base,-.106,u*.82,rad+.015,.013,trim);
      disk(m,px,base,-.096,rad,0xffc16a,3);
      m.box(px,base-.009,-.09,rad*2,.012,.008,0xffc16a,3);
      arch(m,px,base,-.082,rad,cream,.021);
      m.box(px,base-.008,-.077,.036,rad+.015,.02,trim);
      m.box(px,base-.01,-.078,rad*2,.016,.021,trim);
    }else{
      m.box(px,y+height*.66,-.106,u*.72,.016,.018,trim);
      m.box(px,y,-.105,.015,height,.018,trim);
      if(tile||style==='timber')for(const s of signs)m.box(px+s*u*.205,y,-.107,.009,height,.014,trim);
      if(['loft','civic','palace'].includes(style)){
        m.box(px,h-.116,-.115,u*.86,.025,.055,cream);
        m.box(px,y+height*.36,-.105,u*.72,.014,.019,trim);
      }
    }
  }
  for(let i=0;i<=bays;i++){
    const px=x+(i-bays/2)*u,c=tile||style==='timber'?trim:cream;
    m.box(px,.05,-.105,.046,h-.072,.097,c);
    m.box(px,h-.127,-.096,.076,.044,.121,c);
    m.box(px,.04,-.09,.067,.065,.13,trim);
  }
  if(tile) {
    m.roof(x,h,-.46,w+.16,.906,style==='thai'?.27:.19,trim,style==='machiya'?.09:.53);
    for(const s of signs){
      m.beam([x+s*w*.42,h-.05,-.056],[x+s*w*.42,h-.158,.012],.007,wood);
      lamp(m,x+s*w*.42,h-.173,.013,.05,style==='machiya'?red:honey);
      if(style==='thai')m.beam([x+s*w*.485,h+.038,-.016],[x+s*(w*.5+.075),h+.24,-.011],.035,honey,10,.004);
    }
  }else if(gable) {
    const rise=style==='alpine'?.27:Math.min(.36,w*.29);
    if(style==='canal') {
      for(let i=0;i<4;i++)m.box(x,h+.083*i,-.203,w*(.92-.21*i),.084,.127,wall);
      m.box(x,h+.32,-.196,w*.35,.04,.16,cream);
    }else{
      for(const s of signs){
        m.surface([[[x+s*w*.5,h,-.16],[x,h,-.16]],[[x,h+rise,-.16],[x,h+rise,-.16]]],wall,0,false);
        m.surface([[[x+s*(w*.5+.046),h-.03,-.883],[x+s*(w*.5+.046),h-.03,-.047]],
          [[x,h+rise,-.883],[x,h+rise,-.047]]],trim,2,false);
        m.beam([x+s*(w*.5+.046),h-.03,-.047],[x,h+rise,-.047],.02,cream);
      }
    }
    disk(m,x,h+.105,-.123,.073,cream);
    disk(m,x,h+.105,-.118,.051,honey,1);
    if(style==='timber'||style==='alpine')for(const s of signs)m.beam([x+s*w*.41,h,-.097],[x+s*w*.19,h+.14,-.097],.017,trim);
  }else if(style==='dome'||style==='bazaar'){
    const d=Math.min(w*.45,.31);
    m.lathe(x,-.46,[[h,d],[h+.061,d],[h+.084,d*1.04],[h+.172,.8*d],[h+.266,d*.3],[h+.29,0]],trim,2,14);
    m.lathe(x,-.46,[[h+.263,.042],[h+.33,.019],[h+.385,.005]],honey,10);
    for(const s of signs)m.box(x+s*w*.455,h,-.23,.074,.102,.083,wall);
  }else if(style==='deco'){
    for(let i=0;i<3;i++){
      m.box(x,h+.061*i,-.33,w*(.85-.21*i),.061,.37,wall);
      m.box(x,h+.061*i,-.128,w*(.86-.21*i),.022,.019,trim,11);
    }
    for(let i=-1;i<=1;i++)m.box(x+i*.053,h-.065,-.11,.023,.36-.04*Math.abs(i),.064,cream);
  }else if(style==='civic'||style==='palace'){
    m.box(x,h,-.46,w+.096,.046,.753,trim);
    if(style==='civic')for(const s of signs){
      m.surface([[[x+s*w*.5,h+.045,-.148],[x,h+.045,-.148]],[[x,h+.255,-.148],[x,h+.255,-.148]]],wall,0,false);
      m.beam([x+s*(w*.5+.04),h+.045,-.129],[x,h+.255,-.129],.02,cream);
    }else{
      m.box(x,h+.04,-.411,w*.94,.164,.537,wall);
      for(let i=0;i<bays;i++)m.box(x+(i-(bays-1)*.5)*u,h+.069,-.136,u*.48,.098,.03,cream,3);
      m.box(x,h+.2,-.41,w,.033,.59,trim);
    }
  }else{
    m.box(x,h+.01,-.435,w+.015,.063,.637,wall);
    m.box(x,h+.074,-.43,w+.04,.019,.681,trim);
  }
}
export function counter(m:M,x:number,w:number,c:number,z=.237,h=.152){
  m.box(x,0,z,w,h,.232,c);
  m.box(x,h,z,w+.04,.022,.272,cream);
  m.box(x,.021,z,w+.01,.024,.24,wood);
  for(const s of signs)m.box(x+s*w*.455,.047,z+.12,.02,h-.047,.016,honey,10);
}
export function stock(m:M,x:number,w:number,c:number,z=.237,count=5,shape:'vases'|'fruit'|'boxes'|'bowls'|'bread'|'drums'|'books'='vases'){
  counter(m,x,w,c,z);
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*w*.89/count,pigment=market[i%6];
    if(shape==='vases') {
      const r=Math.min(.056,w*.39/count),h=.314+.039*Math.sin(i*3.7);
      m.lathe(u,z,[[.174,r*.55],[.237,r],[h-.04,r*.68],[h-.025,r*.41],[h,r*.53],[h,r*.22]],i%2===0?cream:c,0,9);
      m.lathe(u,z,[[.212,r*.918],[.23,r*1.026]],i%2===0?c:cream,0,9);
    }
    if(shape==='drums'){
      m.lathe(u,z,[[.174,.047],[.204,.035],[.279,.071],[.289,.069],[.289,0]],i%2?wood:c,0,9);
      m.lathe(u,z,[[.277,.073],[.303,.074],[.303,0]],cream,0,9);
      for(let n=0;n<6;n++){const a=n*tau/6;m.beam([u+.037*Math.cos(a),.204,z+.037*Math.sin(a)],[u+.072*Math.cos(a+.3),.275,z+.072*Math.sin(a+.3)],.005,honey);}
    }
    if(shape==='bowls'){
      m.lathe(u,z,[[.174,.035],[.218,.069],[.226,.068],[.22,.055],[.2,.034]],cream,0,10);
      m.lathe(u,z,[[.214,.054],[.227,.014],[.228,0]],pigment,0,8);
    }
    if(shape==='fruit')for(let j=0;j<5;j++)m.orb(u+(j%2-.5)*.056,.206+(j===4?.044:0),z+(Math.floor(j/2)%2-.5)*.06,.033,.032,[honey,red,jade][i%3],0,5,3);
    if(shape==='boxes'||shape==='books'){
      for(let j=0;j<(shape==='books'?5:3);j++){
        const step=shape==='books'?.026:.04;
        m.box(u,.174+j*step,z,w*.75/count,step-.005,.125,market[(i+j)%6]);
      }
    }
    if(shape==='bread')for(const s of signs){
      m.orb(u,.209,z+s*.047,.053,.036,0xe6a034,0,7,3);
      m.box(u,.241,z+s*.047,.068,.007,.012,cream);
    }
  }
}

export function palm(m:M,x:number,z:number,h=.87){
  m.beam([x,0,z],[x+.042,h,z],.032,wood,0,.018);
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    const point=(r:number,y:number,w=0):V=>[x+.042+r*Math.cos(a)+w*Math.sin(a),h+y,z+r*Math.sin(a)-w*Math.cos(a)];
    const tip=i%2?.262:.207;
    frond(m,[[point(0,0,-.007),point(0,0,.007)],
      [point(.13,.119,-.055),point(.13,.119,.055)],[point(tip,.06,-.036),point(tip,.06,.036)],
      [point(tip+.03,i%2?-.10:.024,-.008),point(tip+.03,i%2?-.10:.024,.008)]],i%3?jade:0x8aaf43);
  }
  for(const s of signs)m.orb(x+.035+s*.042,h-.02,z+.02,.046,.059,0x9b6728,0,6,3);
}
export function pot(m:M,x:number,z:number,c:number,h=.27,flowers=rose){
  m.lathe(x,z,[[0,.061],[.022,.062],[.098,.08],[.105,.086],[.118,.085],[.118,0]],c,25,8);
  spray(m,x,z,flowers,h,0xffedca,5);
}
export function parasol(m:M,x:number,z:number,c:number,r=.367,h=.59,c2=cream){
  m.beam([x,0,z],[x,h+.04,z],.012,wood);
  m.box(x-.005,0,z,.185,.031,.185,ink);
  for(let i=0;i<14;i++){
    const pt=(j:number,w:number,y:number):V=>[x+Math.cos(tau*j/14)*w*r,h-y,z+Math.sin(tau*j/14)*w*r];
    const row=(u:number)=>[pt(u,.025,0),pt(u,.76,.089),pt(u,1,.149)];
    const a=row(i),b=row(i+1),color=i%2?c:c2;
    m.surface([a,b],color,15,false);
    valance(m,a[2],b[2],r*.098,color);
    m.surface([[pt(i,.025,-.003),pt(i+.04,.025,-.003)],[pt(i,.76,.086),pt(i+.04,.76,.086)],
      [pt(i,1,.146),pt(i+.04,1,.146)]],cream,0,false);
  }
  m.orb(x,h+.023,z,.021,.022,honey,10,6,3);
}
export function table(m:M,x:number,z:number,c:number,mode:'cups'|'chess'|'tea'='cups'){
  m.lathe(x,z,[[0,.082],[.031,.028],[.116,.019],[.144,.156],[.156,.153],[.156,0]],wood,0,12);
  if(mode==='chess'){
    m.box(x,.156,z,.188,.013,.188,cream);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      if((i+j)%2)m.box(x+i*.036,.169,z+j*.036,.036,.003,.036,ink);
      if(Math.abs(j)===2)m.lathe(x+i*.036,z+j*.036,[[.172,.013],[.189,.007],[.201,.01],[.214,0]],j<0?red:sky,0,5);
    }
  }else{
    for(const s of signs){
      m.lathe(x+s*.092,z,[[.156,.024],[.212,.03],[.212,.022],[.2,0]],c,0,8);
      m.box(x+s*.232,.074,z,.105,.023,.106,c);
      m.box(x+s*.232,0,z,.061,.075,.061,ink);
    }
    if(mode==='tea') {
      m.orb(x,.211,z,.051,.055,c,0,8,4);
      m.lathe(x,z,[[.248,.044],[.263,.011],[.276,.005]],honey,10);
      m.beam([x-.015,.198,z],[x-.073,.259,z],.021,c,0,.009);
      arch(m,x,.217,z-.007,.061,honey,.008,10);
    }
  }
}
export function wheel(m:M,x:number,y:number,z:number,r:number,spoked=false){
  disk(m,x,y,z,r,ink,0,spoked?r*.83:0);
  disk(m,x,y,z+.005,r*.58,cream,0,spoked?r*.48:0,10);
  disk(m,x,y,z+.008,r*.2,wood,0,0,7);
  if(spoked)for(let i=0;i<5;i++){
    const a=i*tau/10,dx=Math.cos(a)*r,d=Math.sin(a)*r;
    m.beam([x-dx,y-d,z],[x+dx,y+d,z],.0048,cream);
  }
}
export function bike(m:M,x:number,z:number,c:number,basket=false){
  const start=m.xyz.length;
  for(const s of signs)rim(m,x+.161*s,z,.1);
  const saddle:V=[x-.062,.237,z],pedal:V=[x-.026,.085,z],fork:V=[x+.124,.225,z];
  for(const p of [saddle,pedal])for(const q of [[x-.161,.1,z] as V,fork])m.beam(p,q,.0075,c);
  m.beam(saddle,pedal,.0075,c);
  m.beam([x+.161,.1,z],[x+.104,.299,z],.0075,c);
  m.box(x-.066,.237,z,.083,.022,.053,ink);
  m.box(x+.104,.294,z,.022,.021,.132,ink);
  if(basket)m.lathe(x+.185,z,[[.221,.035],[.309,.057],[.315,.057],[.312,.04]],honey,0,8);
  // Flower baskets have custom stems built in a separate carving pass.
  else fit(m,start,x,z,.61);
}
export function tram(m:M,x:number,z:number,c:number,w=1.42,mode:'streetcar'|'funicular'|'bus'|'oldtimer'='streetcar'){
  const car=mode==='oldtimer',rail=mode!=='bus'&&!car, roof=car?.365:.57;
  if(rail)for(const s of signs)m.box(x,0,z+.138*s,w+.21,.013,.021,ink);
  for(const s of signs)for(const j of signs)wheel(m,x+w*.302*s,.098,z+j*.223,.093);
  m.box(x,.102,z,w,.151,.445,c);
  m.box(x,.216,z,w+.012,.021,.451,cream);
  m.box(x,.121,z,w+.022,.017,.456,ink);
  const bodyW=car?w*.57:w*.945;
  m.box(x,.245,z,bodyW,roof-.245,.412,cream);
  const bays=car?3:Math.floor(bodyW/.194);
  for(let i=0;i<bays;i++){
    const a=x+(i-(bays-1)*.5)*bodyW/bays;
    m.box(a,.271,z,bodyW/bays-.021,roof-.314,.42,0xffcc85,i%2?12:3);
    if(!car)m.box(a,.433,z,bodyW/bays-.021,.012,.427,wood);
  }
  m.box(x,roof-.033,z,bodyW+.054,.038,.453,mode==='funicular'?c:ink);
  for(const s of signs){
    if(!car)m.box(x+s*bodyW*.47,.269,z,.026,.245,.352,0xffdc9f,3);
    m.orb(x+s*(w*.5-.052),.169,z+.226,.026,.026,honey,1,5,3);
  }
  if(rail){
    m.box(x,roof+.004,z,w*.54,.049,.276,c);
    for(const s of signs){
      m.beam([x-s*.144,roof+.043,z],[x,roof+.161,z],.009,ink);
      m.beam([x,roof+.161,z],[x-s*.118,roof+.258,z],.009,ink);
    }
    m.box(x,roof+.257,z,.34,.016,.049,wood);
  }
}
export function tide(m:M,x:number,w:number,c=blue){
  m.box(x,0,-.127,w,.018,1.472,c,13);
  m.box(x,.012,.601,w,.064,.079,wood);
  for(let i=0;i<5;i++){
    const a=x+w*(i-2)*.226;
    m.lathe(a,.58,[[.012,.033],[.173,.028],[.182,0]],wood,0,7);
    m.lathe(a,.58,[[.12,.034],[.145,.034]],cream,0,7);
  }
}
export function hull(m:M,x:number,z:number,w:number,c:number,sail:'none'|'sail'|'double'|'cabin'|'awning'|'gondola'='none'){
  const row=(h:number,b:number,d:number):V[]=>Array.from({length:12},(_,i)=>{
    const a=tau*i/12;
    return [x+Math.cos(a)*w*b*.5,h+(Math.cos(a)**6)*(sail==='gondola'?.118:.042),z+Math.sin(a)*d];
  });
  m.surface([row(.024,.74,.064),row(.111,.97,.181),row(.169,1,.21)],c);
  m.surface([row(.167,1,.211),row(.187,1.01,.212),row(.176,.98,.191)],honey,10);
  m.surface([row(.17,.97,.19),row(.135,.7,.104),row(.133,.65,0)],wood);
  if(sail==='cabin'||sail==='awning'){
    for(const s of signs)for(const j of signs)m.box(x+s*w*.211,.139,z+j*.132,.023,.275,.023,wood);
    if(sail==='cabin') {
      m.box(x,.171,z,w*.489,.175,.302,cream);
      for(const s of signs)m.box(x+s*w*.11,.217,z,w*.167,.1,.311,sky,3);
    }
    m.box(x,.388,z,w*.55,.038,.389,cream);
    m.box(x,.426,z,w*.47,.028,.345,c);
  }
  if(sail==='sail'||sail==='double'){
    m.beam([x,.124,z],[x,1.01,z],.016,wood);
    for(const s of signs){
      const top=s<0?.956:.806;
      m.surface([[[x+s*.02,top,z],[x+s*.03,top,z]],
        [[x+s*.02,.56,z],[x+s*w*.17,.56,z+.104]],
        [[x+s*.02,.25,z],[x+s*w*.357,.302,z]]],s===1&&sail==='double'?c:cream,0,false);
    }
    m.surface([[[x,1,z],[x,.901,z]],[[x+.165,.964,z],[x+.165,.942,z]]],red,4,false);
  }
  if(sail==='gondola'){
    m.box(x-w*.47,.206,z,.038,.197,.047,cream);
    for(let i=0;i<4;i++)m.box(x-w*.47-.045,.257+.035*i,z,.087,.019,.028,cream);
    m.box(x-.081,.175,z,.226,.076,.247,red);
    m.beam([x+.081,.039,z+.261],[x+.363,.414,z-.033],.008,wood);
  }
}
export function board(m:M,x:number,y:number,z:number,c:number,h=.646){
  const outline:V[]=[[-.056,.011],[-.083,.156],[-.068,.68],[0,1],[.068,.68],[.083,.156],[.056,.011]].map(([dx,t]):V=>[x+dx,y+h*t,z]);
  m.surface([outline,outline.map(([a,b,d])=>[a,b,d-.026])],cream);
  m.surface([outline.slice(0,4),outline.slice(3).reverse()],c,0,false);
  m.box(x,y+.02,z+.008,.018,h-.037,.008,cream);
  m.box(x,y+.16,z+.009,.146,.038,.008,cream);
}
export function stack(m:M,x:number,z:number,c:number,y=.32){
  m.lathe(x,z,[[0,.15],[y*.07,.153],[y*.11,.134],[y*.46,.14],[y*.84,.118],[y*.96,.135],[y,.135],[y,0]],c,0,12);
  for(const t of [.21,.79])m.lathe(x,z,[[t*y,.15],[t*y+.022,.15]],ink,0,12);
}

