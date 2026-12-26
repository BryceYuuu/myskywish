import {valance} from './street-cloth';
import {frond,spray} from './street-garden';
import type {DistrictModel as M, V} from '../landmarks/district-kit';
export type {M,V};
export const cream=0xffe4b0, brass=0xe3ab50, red=0xc62d27, wood=0x774336, ink=0x223349, jade=0x18716a, paper=0xfff3db;
export const sides=[-1,1], tau=Math.PI*2;

/** Place subassemblies in the same buffer, with local axes and optional scale. */
export function at(m:M,x:number,y:number,z:number,yaw:number,run:()=>void,scale=1){
  const a=m.xyz.length,b=m.bulbs.length;
  run();
  const c=scale*Math.cos(yaw),s=scale*Math.sin(yaw);
  for(const [p,start] of [[m.xyz,a],[m.bulbs,b]] as const)for(let i=start;i<p.length;i+=3){
    const xx=p[i],zz=p[i+2];
    p[i]=x+c*xx+s*zz; p[i+1]=y+p[i+1]*scale;p[i+2]=z+c*zz-s*xx;
  }
}
export function lamp(m:M,x:number,y:number,z:number,r=.05,color=0xffb75d){
  m.orb(x,y,z,r,r*1.25,color,1,8,4);
  if(m.bulbs.length<36)m.bulbs.push(x,y,z+.7*r);
  for(const k of sides)m.box(x,y+k*r*1.05-.008,z,r*1.3,.016,r*1.3,brass,10);
}
export function drape(m:M,x:number,y:number,z:number,width:number,color:number,flags=false,n=9){
  const pt=(i:number):V=>[x+width*(i/n-.5),y-.13*Math.sin(Math.PI*i/n),z];
  for(let i=1;i<=n;i++){
    const a=pt(i-1),b=pt(i);
    m.beam(a,b,.006,ink);
    const inset=.434*(b[0]-a[0]);
    if(flags)m.surface([[a,b],[[a[0]+inset,a[1]-.142,z+.026], [b[0]-inset,b[1]-.142,z+.026]]], [color,cream,red][i%3],4,false);
    else m.orb(b[0],b[1]-.015,z,.024,.032,i%2?cream:color,i%2?1:11,5,2);
  }
}
// A recessed timber screen with a low rail and separate transom.
export function screen(m:M,x:number,y:number,z:number,w:number,h:number,trim:number,panes=3){
  m.box(x,y,z,w,h,.026,0xf6b76a,12);
  for(let k=0;k<=panes;k++)m.box(x+w*(k/panes-.5),y,z+.024,.018,h,.03,trim);
  for(const a of [0,.79,1])m.box(x,y+h*a,z+.024,w+.035,.019,.035,trim);
  for(const k of sides)m.box(x+k*(w*.46),y-.03,z-.09,.046,h+.11,.18,trim);
}
// Front at z≈0. Roof width includes overhang.
export function court(m:M,x:number,w:number,facade=0xffe4b0,trim=wood,tile=0x354456,h=.46,lantern=true){
  const n=Math.max(2,Math.round(w/.53)),bay=(w-.28)/n;
  m.box(x,0,-.386,w-.24,.09,.95,0x847572);
  m.box(x,.07,-.438,w-.28,h-.07,.776,facade,21);
  m.box(x,.081,-.057,w-.26,.03,.063,trim);
  m.box(x,h-.061,-.03,w-.212,.069,.078,trim);
  m.box(x,h-.029,-.023,w-.16,.013,.091,brass,10);
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)*.5)*bay;
    screen(m,a,.135,-.047,bay-.10,h-.213,trim,4);
    for(const s of sides)m.box(a+s*bay*.38,h-.132,.014,.016,.052,.031,trim);
  }
  for(let i=0;i<=n;i++){
    const a=x+(i-n*.5)*bay;
    m.lathe(a,.032,[[.072,.047],[.117,.047],[.132,.026],[h-.07,.026],[h-.035,.045]],trim,0,6);
    m.box(a,h-.065,.052,.13,.052,.105,trim);
    m.box(a,h-.054,.11,.082,.016,.018,brass,10);
  }
  m.roof(x,h,-.362,w,1.092,.24,tile,.27,10);
  m.crest(x,h+.218,-.362,w*.748,.118,tile);
  if(lantern)for(const s of sides){
    const u=x+s*(w*.5-.228);
    m.beam([u,h,.145],[u,h-.119,.145],.005,brass);
    lamp(m,u,h-.153,.145,.074,0xee5224);
    m.box(u,h-.302,.145,.017,.07,.018,red,4);
  }
}
export function arch(m:M,x:number,y:number,z:number,r:number,depth:number,edge:number,fill:number,kind=0){
  const line=(rad:number,offset:number):V[]=>Array.from({length:13},(_,i)=>[x+rad*Math.cos(i*Math.PI/12),y+rad*Math.sin(i*Math.PI/12),z+offset]);
  m.surface([line(.002,0),line(r,0)],fill,kind,false);
  m.surface([line(r,-depth),line(r,.009),line(r+.032,.009),line(r+.032,-depth)],edge,0,false);
}
export function awning(m:M,x:number,y:number,z:number,w:number,color:number,n=9){
  const row=(a:number):V[]=>[[a,y,z],[a,y-.025,z+.106],[a,y-.072,z+.189],[a,y-.128,z+.234]];
  for(let j=0;j<n;j++){
    const x0=x+w*(j/n-.5),x1=x0+w/n,c=j%2?paper:color;
    const left=row(x0),right=row(x1);
    m.surface([left,right],c,15,false);
    valance(m,left[3],right[3],.063,c);
  }
}
export function arcade(m:M,x:number,w:number,n:number,wall:number,trim:number,top:'shutters'|'gable'|'deco'|'clock'|'cornice',h=.64){
  const bay=w/n;
  m.box(x,0,-.49,w,.078,.888,0xb5a599,0);
  m.box(x,.076,-.51,w-.045,h-.076,.78,wall,top==='gable'?20:top==='shutters'?21:19);
  m.box(x,h-.046,-.492,w+.045,.045,.84,trim);
  m.box(x,h,-.49,w+.073,.03,.866,cream);
  m.box(x,h+.03,-.47,w+.036,.023,.826,ink,2);
  for(let j=0;j<n;j++){
    const a=x+bay*(j-(n-1)/2),r=Math.min(bay*.346,h*.26);
    const v=h*.81-r;
    m.box(a,.087,-.111,r*2,v-.083,.047,0xf2b274,12);
    arch(m,a,v,-.086,r,.112,trim,0xf2ae62,3);
    for(const s of sides){
      m.box(a+s*(r+.016),.061,-.106,.034,v-.048,.096,trim);
      m.box(a+s*bay*.445,.034,-.053,.055,h-.091,.124,trim);
      m.box(a+s*bay*.445,.015,-.046,.082,.084,.138,ink);
      m.box(a+s*bay*.445,h-.113,-.046,.093,.029,.145,cream);
    }
    m.box(a,v,-.07,r*2.09,.021,.045,trim);
    m.box(a,.082,-.064,.022,v+r-.078,.034,trim);
    if(top==='shutters'){
      m.box(a,h+.019,-.51,bay-.023,.29,.765,wall);
      screen(m,a,h+.059,-.117,bay*.53,.186,trim);
      for(const s of sides)m.box(a+s*bay*.354,h+.044,-.10,bay*.13,.224,.021,jade);
      m.box(a,h+.31,-.49,bay+.02,.042,.858,trim,2);
      m.box(a,h+.34,-.48,bay,.028,.862,cream);
    }else if(top==='gable'){
      const pts=(z:number):V[]=>[[a-bay*.494,h+.04,z],[a,h+.291,z],[a+bay*.494,h+.04,z]];
      m.surface([pts(-.099),pts(-.888)],trim,2,false);
      m.surface([pts(-.111),[[a-bay*.494,h+.034,-.111],[a,h+.034,-.111],[a+bay*.494,h+.034,-.111]]],wall,0,false);
      for(const s of sides)m.beam([a,h+.294,-.092],[a+s*bay*.496,h+.046,-.092],.015,cream);
      disc(m,a,h+.136,-.087,.063,ink,cream,10);
    }
    if(j%2===0)lamp(m,a,h-.089,.01,.026);
  }
  if(top==='deco'){
    for(let i=-2;i<=2;i++){
      const u=x+i*.091,a=h+.312-.072*Math.abs(i);
      m.box(u,h-.11,-.209,.088,a-h+.12,.36,wall);
      m.box(u,h-.084,-.024,.028,a-h+.062,.026,0xffc384,11);
    }
    for(const s of sides)for(let j=0;j<3;j++)m.box(x+s*w*.308,h+.012+j*.033,-.103,w*.267,.012,.158,cream,10);
  }
  if(top==='clock'){
    m.box(x,h,-.29,.39,.312,.475,wall);
    m.lathe(x,-.29,[[h+.291,.337],[h+.357,.336],[h+.534,.073],[h+.57,.006]],trim,2,4);
    clock(m,x,h+.159,-.023,.128);
  }
}
export function disc(m:M,x:number,y:number,z:number,r:number,rim:number,face:number,kind=0,n=14){
  const ring=(radius:number,d:number):V[]=>Array.from({length:n},(_,i)=>[x+Math.cos(tau*i/n)*radius,y+Math.sin(tau*i/n)*radius,z+d]);
  m.surface([ring(r,-.022),ring(r,.006),ring(.85*r,.006)],rim,0);
  m.surface([ring(.85*r,.004),ring(0,.004)],face,kind);
}
export function clock(m:M,x:number,y:number,z:number,r:number){
  disc(m,x,y,z,r,ink,cream,1,20);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    m.box(x+r*.69*Math.cos(a),y+r*.69*Math.sin(a)-.008,z+.013,.012,.017,.012,ink);
  }
  m.beam([x,y,z+.021],[x+.5*r,y+.34*r,z+.021],.007,ink);
  m.beam([x,y,z+.021],[x-.32*r,y+.16*r,z+.021],.011,wood);
}
/** Tiled sunshade with radiating ribs, finial and alternating scallops. */
export function parasol(m:M,x:number,z:number,r:number,c:number,h=.52,second=paper){
  m.box(x,0,z,.017,h+.41*r,.017,wood);
  const p=(a:number,l:number,t:number):V=>[x+l*r*Math.cos(a),h+t*r,z+l*r*Math.sin(a)];
  for(let i=0;i<12;i++){
    const a=i*tau/12,b=a+tau/12;
    const row=(v:number)=>[p(v,0,.41),p(v,.53,.28),p(v,1,.02)];
    const left=row(a),right=row(b),color=i%2?c:second;
    m.surface([left,right],color,15,false);
    valance(m,left[2],right[2],r*.107,color);
    m.surface([[left[0],p(a+.023,0,.41)],[left[1],p(a+.023,.53,.28)],[left[2],p(a+.014,1,.02)]]
      .map(points=>points.map(([x,y,z])=>[x,y+.003,z])),cream,0,false);
  }
  lamp(m,x,h+.41*r,z,.029);
}
/** Cypress, citrus or blossom cut as faceted sprays in ceramic tubs. */
export function plant(m:M,x:number,z:number,c:number,h=.54,style:'palm'|'bamboo'|'flower'|'topiary'='flower'){
  m.lathe(x,z,[[0,.055],[.017,.058],[.094,.083],[.102,.087],[.12,.086],[.12,0]],style==='bamboo'?ink:0xa5543f,25,9);
  if(style==='flower'||style==='bamboo'){
    spray(m,x,z,c,h,cream,style==='bamboo'?6:7,style==='bamboo');
    return;
  }
  if(style==='topiary'){
    m.box(x,.115,z,.037,h*.55,.037,wood);
    m.lathe(x,z,[[h*.52,.009],[h*.59,.183],[h*.97,.054],[h,.002]],c,0,10);
    return;
  }
  m.beam([x,.11,z],[x+.046,h,z],.026,0x905233,0,.018);
  for(let i=0;i<8;i++){
    const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a),hi=h*(.83+.16*Math.cos(i*3.9));
    const row=(r:number,y:number,w:number,lift:number):V[]=>[-1,0,1].map(s=>
      [x+.046+dx*r+s*w*dz,y+(s?0:lift),z+dz*r-s*w*dx]);
    frond(m,[row(0,h,.009,.004),row(.144,h+.065,.046,.032),row(.323,hi-.075,.005,.004)],i%2?jade:c);
  }
}
export function deck(m:M,x:number,z:number,w:number,edge:number,h=.1,d=.42){
  m.box(x,0,z,w,h,d,wood);
  m.box(x,h*.72,z,w+.015,.018,d+.014,edge,10);
  const n=Math.max(3,Math.round(w/.148));
  for(let i=0;i<n;i++)m.box(x+w*((i+.5)/n-.5),h,z,w/n-.006,.013,d+.012,i%2?0xbd8862:0xd3a573);
}
export function counter(m:M,x:number,z:number,w:number,c:number,h=.174){
  m.box(x,.018,z,w-.035,h-.032,.225,c);
  m.box(x,.008,z,w,.032,.25,ink);
  m.box(x,h-.027,z,w+.01,.027,.264,wood);
  m.box(x,h-.035,z,w+.011,.01,.265,brass,10);
  for(const s of sides)m.box(x+s*(w*.5-.048),.031,z+.114,.029,h-.055,.022,brass);
}
// Elliptical canopy, tapered supports and amber underscore.
export function canopy(m:M,x:number,w:number,color:number,h=.61,tilt=.14){
  function station(i:number,outside:number):V {
    const u=i/16-.5;
    return [x+u*w,h+Math.cos(u*4.4)*.103+tilt*u+outside*.049,-.286+outside*.563];
  }
  for(let i=0;i<16;i++){
    const a=station(i,1),b=station(i+1,1);
    m.surface([[a,station(i,-1)],[b,station(i+1,-1)]],i%2?color:cream,2,false);
    m.beam(a,b,.016,0x79eefa,11);
    if(i%2===0)m.beam(a,station(i,-1),.015,ink);
    if(i===1||i===14||i===8){
      const t=station(i,-.65);
      m.beam([t[0]-.087,0,t[2]],t,.039,ink);
      lamp(m,t[0],a[1]-.097,.188,.036);
      m.beam([t[0],a[1]-.077,.188],[t[0],a[1]-.012,.188],.007,brass);
    }
  }
}

