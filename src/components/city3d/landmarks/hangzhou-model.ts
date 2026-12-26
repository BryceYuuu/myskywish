import { DistrictModel, type V } from './district-kit';
import { causewayX, suBridges } from '../west-lake';
import { cityHash } from '../city-data';
import { leifeng, leifengY } from '../leifeng';
import {eastLight} from '../carving/east-light';
import {eastStone} from '../carving/east-stone';

const tau = 2 * Math.PI;
const brass = 0xe5a557, wood = 0x912e1c, dark = 0x442430, jade = 0x23606a, stone = 0xd6c6ab;
const lamp = 0xffac49, silk = 0xff5925;

// The static shadow pass uses the original site mesh. Six points per tree
// preserve a soft shadow without drawing all the leaves into the shadow map.
class Garden extends DistrictModel {
  plant(x:number,y:number,z:number,r:number,willow=false) {
    (willow?this.willows:this.trees).push(x,y+r,z,r);
    const low=this.point([x,y+r*.48,z],0,32);
    const high=this.point([x,y+r*2,z],0,255);
    const ring=Array.from({length:4},(_,i)=>this.point(
      [x+r*Math.cos(i*tau/4),y+r*1.18,z+r*Math.sin(i*tau/4)],0,144));
    for(let i=0;i<4;i++){
      const a=ring[i], b=ring[(i+1)%4];
      this.ids.push(low,a,b,high,b,a);
    }
  }
  finish() {
    return Object.assign(super.finish(),{
      trees:new Float32Array(this.trees),willows:new Float32Array(this.willows),
    });
  }
}

function pagoda(m: Garden, liuhe: boolean) {
  const tiers = liuhe ? 13 : 5, base = 1.64, tile = liuhe ? 0x24454b : jade;
  // Garden knoll, stone plinth, stepped approach and processional lanterns.
  m.lathe(0,0,liuhe ? [[-1,12],[.34,10],[.76,6.2],[1,4.4],[1,.01]]
    : [[-1,25],[.34,23],[.76,21.6],[1,19],[1,.01]],0x335943,0,24);
  const first=m.xyz.length;
  m.lathe(0,0,[[.65,4.45],[1.04,4.26],[1.08,4.37],[1.18,4.37],[1.2,3.68],[1.49,3.6],[1.53,3.72],[base,3.72],[base,.001]],stone);
  for (let i=0;i<16;i++) {
    const z=7.5-i*.29, h=.52+i*.074;
    m.surface([[[-1,h-.11,z],[1,h-.11,z]], [[-1,h,z],[1,h,z]], [[-1,h,z-.31],[1,h,z-.31]]],stone,0,false);
  }
  for (const sign of [-1,1]) {
    m.beam([sign*1.08,.6,7.5],[sign*1.08,1.77,3.25],.1,stone);
    for(let i=0;i<5;i++) {
      const h=.5+i*.29,z=7.45-i*1.04,x=sign*1.33;
      m.beam([x,h-.3,z],[x,h+.62,z],.065,wood);
      m.orb(x,h+.6,z,.17,.21,lamp,1);
      m.lathe(x,z,[[h+.79,.25],[h+.95,.015]],tile);
    }
  }
  let y=base;
  for (let i=0;i<tiers;i++) {
    const f=i/(tiers-1), r=(liuhe?2.02:2.15)*(1-.41*f), h=(liuhe?.63:1.38)*(1-.14*f);
    const top=y+h, e=r*(liuhe?1.48:1.53), lip=liuhe?.14:.3;
    m.lathe(0,0,[[y,r],[top,r]],wood);
    m.lathe(0,0,[[y+h*.21,r+.012],[y+h*.77,r+.012]],lamp,2);
    m.lathe(0,0,[[y-.04,r*1.2],[y+.04,r*1.26],[y+.11,r*1.26],[y+.12,r]],dark);
    for (let j=0;j<8;j++) {
      const a=tau*(j+.5)/8, c=Math.cos(a),s=Math.sin(a);
      const p=(rr:number,yy:number):V=>[c*rr,yy,s*rr];
      const nextAngle=a+tau/8;
      if(!liuhe || i%2===0) for(let k=1;k<=5;k++) {
        const t=k/6, x=r*1.24*((1-t)*c+t*Math.cos(nextAngle)),z=r*1.24*((1-t)*s+t*Math.sin(nextAngle));
        m.beam([x,y+.08,z],[x,y+.32,z],.023,wood);
      }
      if(!liuhe){
        // The outer galleries of Leifeng have a continuous timber handrail,
        // with a low lattice of paired diagonals between the carved posts.
        const rail=(t:number,h:number):V=>[r*1.24*((1-t)*c+t*Math.cos(nextAngle)),y+h,
          r*1.24*((1-t)*s+t*Math.sin(nextAngle))];
        m.beam(rail(0,.332),rail(1,.332),.033,wood);
        m.beam(rail(0,.098),rail(0,.398),.043,wood);
        m.beam(rail(0,.398),rail(0,.447),.049,brass,3,.024);
        // One section at each upright, shared by the two adjoining braces.
        const dx=.014*Math.cos(a+tau/16),dz=.014*Math.sin(a+tau/16);
        m.surface(Array.from({length:7},(_,k):V[]=>{
          const [x,h,z]=rail(k/6,k%2?.293:.166);
          return [[x-dx,h-.014,z-dz],[x+dx,h-.014,z+dz],
            [x+dx,h+.014,z+dz],[x-dx,h+.014,z-dz]];
        }),wood);
      }
      // Interlocked cantilever arms and short columns beneath each corner bell.
      const outer=e*.9;
      const face=(dr:number,t:number,level:number):V=>[c*dr-s*t,level,s*dr+c*t];
      for(const sign of [-1,1]){
        m.beam(face(r*1.14,0,top-h*.27),face(outer,sign*.23,top-.055),.047,jade);
        m.beam(face(outer,sign*.29,top-.04),face(outer,0,top+lip*.28),.035,brass,3);
      }
      if(!liuhe || i%2===0){
        const apex=top+lip;
        m.lathe(e*c,e*s,[[apex-.43,.085],[apex-.38,.081],[apex-.295,.031]],brass,3,8);
        m.beam(p(e,apex-.41),p(e,apex-.56),.018,silk,1);
      }
      m.beam(p(r*1.16,y+.08),p(r*1.16,top),liuhe?.046:.067,wood);
      m.beam(p(r*1.16,top-h*.24),p(e-.13,top+lip*.82),.05,brass);
      if(!liuhe || i%2===0) {
        const x=e*c,z=e*s;
        m.beam([x,top+lip,z],[x,top+lip-.23,z],.013,brass);
        m.orb(x,top+lip-.3,z,.072,.103,silk,1);
        if(j===0) for (const dh of [.15,.3]) m.lathe(0,0,[[y+dh,r*1.24],[y+dh+.032,r*1.24]],brass,3);
      }
    }
    // Bracket clusters and paired lattice screens recessed behind the outer gallery.
    for(let j=0;j<8;j++){
      const a=tau*(j+.5)/8;
      const post=(angle:number,reach:number,dy:number):V=>[Math.cos(angle)*reach,y+h*dy,Math.sin(angle)*reach];
      m.beam(post(a-.111,r*1.15,.81),post(a+.111,r*1.15,.81),.041,jade);
      m.beam(post(a-.164,r*1.17,.87),post(a+.164,r*1.17,.87),.033,brass,3);
      if(!liuhe || i%2===0)for(const delta of [.19,.39,.59]){
        m.beam(post(a+delta,r*.994,.17),post(a+delta,r*.994,.79),.031,wood);
      }
    }
    // Lacquered fascia and recessed fretwork behind each copper drip edge.
    if(!liuhe||i%2===0){
      const band=(radius:number,y0:number):V[]=>Array.from({length:8},(_,j)=>{
        const a=tau*(j+.5)/8;
        return [Math.cos(a)*radius,y0,Math.sin(a)*radius];
      });
      m.surface([band(r*1.16,top-h*.19),band(r*1.17,top-h*.12)],jade);
      m.surface([band(r*1.175,top-h*.19),band(r*1.175,top-h*.17)],brass,3);
      for(let j=0;j<8;j++){
        const a=tau*(j+.5)/8;
        const post=(angle:number,dy:number):V=>[r*1.16*Math.cos(angle),top-h*dy,r*1.16*Math.sin(angle)];
        for(const s of [-1,1])m.beam(post(a,.37),post(a+s*.17,.16),.023,wood);
      }
    }
    // The under-eaves, gold drip edge and concave roof are separate surfaces.
    m.lathe(0,0,[[top-.15,r],[top-.07,e,lip]],dark,0,8,6);
    m.lathe(0,0,[[top-.07,e,lip],[top,e,lip]],brass,3,8,6);
    const cap=i===tiers-1, peak=top+(cap?1.23:h*.31);
    const roof=m.xyz.length;
    m.lathe(0,0,[[top,e,lip],[top+.075,e*.84,lip*.45],[top+(cap?.38:h*.14),r*1.08,lip*.1],[peak,cap?.12:r*.85]],tile,5,8,6);
    for (let j=0;j<8;j++) {
      // Raised tile rolls. Sample the tessellated eave itself so both feet
      // of each roll meet the sloped facets even beside the upturned hips.
      for(const k of liuhe?[3]:[2,3,4]){
        const rows=[0,1,2].map(ring=>{
          const q=roof+3*(48*ring+6*j+k),p=m.xyz;
          const foot=(d:number):V=>[p[q]+(p[q+d]-p[q])*.14,
            p[q+1]+(p[q+1+d]-p[q+1])*.14,p[q+2]+(p[q+2+d]-p[q+2])*.14];
          const crest:V=[p[q],p[q+1]+(liuhe?.022:.036)*(1-.16*ring),p[q+2]];
          return [foot(-3),crest,foot(3)];
        });
        m.surface(rows,liuhe?0x385960:0x357c7f,5,false);
      }
      const a=tau*(j+.5)/8, p=(rr:number,yy:number):V=>[Math.cos(a)*rr,yy,Math.sin(a)*rr];
      const b=p(e*.84,top+.09+lip*.45);
      m.beam(p(e*1.04,top+lip+.07),b,.026,brass,3);
      m.beam(b,p(cap?.12:r*.85,peak+.02),.022,brass,3);
    }
    y=cap?peak:top+h*.14;
  }
  m.lathe(0,0,[[y-.15,.25],[y+.5,.115],[y+1.64,.008]],brass,3);
  for(let j=0;j<6;j++) m.orb(0,y+.16+j*.18,0,.24-j*.027,.084,brass,3,8);
  m.orb(0,y+1.52,0,.069,.1,lamp,1);
  // Bake the architecture once, before computing bounds and planting the garden.
  if (!liuhe) for (let i=first;i<m.xyz.length;i+=3) {
    m.xyz[i]*=leifeng.scale;
    m.xyz[i+1]=leifengY(m.xyz[i+1]);
    m.xyz[i+2]*=leifeng.scale;
  }
  function plant(a:number,r:number,y:number,size:number,gap:number) {
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    if (z>0 && Math.abs(x)<gap) return;
    if (liuhe) return m.plant(x,y,z,size);
    // Move the two existing rings just outside the terrace. Keep the steps open.
    const radius=24+(r-4.65)*.49;
    const dx=z>0 ? Math.sign(x)*Math.max(10,Math.abs(x)*radius/r) : x*radius/r;
    m.plant(dx,y-.45,z*radius/r,size);
  }
  for (let i=0;i<132;i++) {
    const r=4.65+cityHash(i*3.4)*6.7;
    plant(i*2.39996,r,.9-(r-4.65)*.115,.5+cityHash(i*8)*.98,2.4);
  }
  for(let i=0;i<110;i++) {
    plant(i*2.4,12+cityHash(i+4.7)*10,-.62,1.1+cityHash(i*.66)*1.53,4);
  }
}

function bridge(m: Garden) {
  const profile=(x:number)=> .4+1.48*Math.max(0,1-(x/8.5)**2);
  const rows:V[][]=[];
  for(const s of [-1,1])m.plant(s*10.4,.22,2,3.08,true);
  for(let i=0;i<=40;i++) {
    const x=(i-20)*.45,y=profile(x),arch=1.48*Math.sqrt(Math.max(0,1-(x/3.55)**2))-.18;
    rows.push([[x,arch,-1.18],[x,y,-1.18],[x,y,1.18],[x,arch,1.18]]);
    for(const s of [-1,1]){
      const z=1.12*s;
      if(i%2===0) {
        m.beam([x,y-.05,z],[x,y+.63,z],.069,stone);
        m.orb(x,y+.65,z,.095,.11,stone);
      }
      if(i>0){
        const x0=x-.45;
        for(const h of [.15,.47]) m.beam([x0,profile(x0)+h,z],[x,y+h,z],.043,stone);
        m.beam([x0,profile(x0)-.1,z*1.06],[x,y-.1,z*1.06],.047,brass,3);
      }
    }
  }
  m.surface(rows,stone,9);
  for(const s of [-1,1]) {
    m.lathe(s*13,0,[[-.6,6.5],[.46,5.5],[.48,0]],0x607446);
    for(let j=0;j<24;j++)m.plant(s*(10+cityHash(j)*6),.36,Math.sin(j*2.6)*3.7,1+cityHash(j+3)*1.45);
    for(const z of [-1.3,1.3]){
      const x=s*8;
      m.beam([x,0,z],[x,2.85,z],.065,dark);
      m.orb(x,2.46,z,.29,.42,silk,1,10);
      m.lathe(x,z,[[2.83,.42],[3.07,.015]],jade);
    }
  }
}

function pools(m: Garden) {
  for(const [x,z] of [[0,-5],[8.5,4.5],[-8.5,5.5]]) {
    m.lathe(x,z,[[-.55,1.35],[.23,1.33],[.32,1.43],[.52,1.43],[.69,.79],[.98,.69]],stone,0,16);
    m.orb(x,1.56,z,.94,.89,stone,0,16,10);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      m.orb(x+.875*Math.sin(a),1.59,z+.875*Math.cos(a),.196,.21,lamp,1,8);
    }
    m.lathe(x,z,[[2.18,.47],[2.35,1.18],[2.46,1.18],[2.68,.47],[2.79,.15]],0x8b8171,0,12);
    m.orb(x,2.92,z,.24,.29,stone);
    m.orb(x,3.28,z,.16,.22,stone);
  }
}

function gate(m: Garden) {
  // Local X follows the line joining the mapped tower centroids.
  const map=(x:number,y:number,z:number):V=>[.617*x+.787*z,y,-.787*x+.617*z];
  for(const s of [-1,1]){
    const shell:V[][]=[];
    const edge=(t:number,k:number,z:number) => {
      const centre=5.58+1.32*Math.sin(t*Math.PI)-.95*t;
      const half=2.26-.6*t+.33*Math.cos(t*tau);
      const x=s*(centre+half*k);
      return map(x,t*31+Math.pow(t,6)*k*1.35,z*(1-.21*t));
    };
    for(let i=0;i<=36;i++){
      const t=i/36;
      shell.push([edge(t,-1,-1.35),edge(t,-.75,-1.85),edge(t,.75,-1.85),edge(t,1,-1.35),
        edge(t,1,1.35),edge(t,.75,1.85),edge(t,-.75,1.85),edge(t,-1,1.35)]);
      if(i===0)continue;
      for (const k of [-1,1])for(const z of [-1.39,1.39]){
        m.beam(edge((i-1)/36,k,z),edge(t,k,z),.108,brass,3);
      }
      if(i%3===0||i>33)for(let j=0;j<8;j++){
        m.beam(shell[i][j],shell[i][(j+1)%8],.047,i>33?lamp:0x82baca,i>33?3:0);
      }
    }
    m.surface(shell,0x347593,6);
    for(const p of shell[36])m.beam(p,map(s*4.6,31,0),.12,brass,3);
    m.surface([shell[36],Array(8).fill(map(s*4.6,31,0))],0x347593);
  }
  const arch:V[][]=[];
  for(let i=0;i<=36;i++) {
    const x=i/3-6, y=10.3-6.9*Math.pow(x/6,2);
    arch.push([map(x,y,-1.48),map(x,y+1.6,-1.48),map(x,y+1.6,1.48),map(x,y,1.48)]);
    if(i>0)for(let j=0;j<4;j++)m.beam(arch[i-1][j],arch[i][j],.13,brass,3);
  }
  m.surface(arch,0x286381,6);
  m.lathe(0,0,[[-.2,9.3],[.38,9.1],[.43,0]],stone,0,24);
}

function qianjiang(m: Garden){
  m.lathe(0,0,[[-.2,24],[.14,23],[.14,0]],0x4a6779,8,48);
  for (let i=0;i<5;i++) {
    const r=12+i*2.45;
    m.lathe(0,0,[[.15,r],[.15,r+.065]],brass,3,64);
  }
  for(let i=0;i<90;i++){
    const a=i*tau/90,x=Math.sin(a)*21.7,z=Math.cos(a)*21.7;
    if(i%3===0) {
      m.beam([x,.1,z],[x,1.1,z],.042,dark);
      m.orb(x,1.18,z,.14,.18,lamp,1);
    } else m.plant(x,.15,z,.7+cityHash(i)*.7);
  }
  m.lathe(-8.7,10.9,[[-.2,6],[1,5.8],[1.1,0]],stone,0,24);
  m.orb(-8.7,5.1,10.9,4.32,4.32,0xd99b39,7,36,24);
  for(let j=-6;j<=6;j++) {
    const y=j*.62,r=Math.sqrt(4.32**2-y**2);
    m.lathe(-8.7,10.9,[[5.08+y,r+.035],[5.14+y,r+.035]],brass,3,36);
  }
  m.lathe(9.6,-12.5,[[-.3,6],[.72,5.8],[.78,4.4],[3.6,3.8],[3.6,0]],0x548999,6,32);
  const moon:V[][]=[];
  for(let i=0;i<=32;i++){
    const t=i/32, x=9.6*Math.cos(t*Math.PI),h=.37+5.1*Math.sin(Math.PI*t);
    moon.push([[x+9.6,h,-12.5],[x+9.6,h-2.1*Math.sin(t*Math.PI),-8.1],[x+9.6,h-2.1*Math.sin(t*Math.PI),-16.9]]);
    if(i) m.beam(moon[i-1][0],moon[i][0],.1,lamp,3);
  }
  m.surface(moon,0xc8dee6);
}

export function buildHangzhouSite(index: number) {
  const model=new Garden();
  [()=>pagoda(model,false),()=>bridge(model),()=>pools(model),()=>pagoda(model,true),()=>qianjiang(model),()=>gate(model)][index]();
  if(index===0){
    eastStone['cn-hangzhou'][1](model);
    eastLight['cn-hangzhou'][1](model);
  }
  return model.finish();
}

// Arched stone spans, footpath, lanterns and pavilions form one indexed draw.
export function buildCauseway() {
  return causewayModel().finish();
}

export function causewayModel() {
  const m=new Garden();
  const path:V[][]=[];
  for(let z=-19;z<=235;z++){
    const x=causewayX(z);
    if(suBridges.some(site=>Math.abs(z-site[1])<4)) {
      if(path.length>1) m.surface(path,0xd2ac74,10);
      path.length=0;
      continue;
    }
    path.push([[x-2.32,-.5,z],[x-2.32,.65,z],[x+2.32,.65,z],[x+2.32,-.5,z]]);
    if(z%7===0) {
      for(const side of [-1,1]) {
        m.beam([x+side*.97,.52,z],[x+side*.97,1.83,z],.068,dark);
        m.orb(x+side*.97,1.9,z,.23,.33,lamp,1);
      }
    }
  }
  m.surface(path,0xd2ac74,10);
  for(const [,center] of suBridges) {
    const rows:V[][]=[];
    const at=(s:number,h:number):V=>[causewayX(center+s)+h, .67+2.01*(1-(s/6)**2),center+s];
    for(let i=-12;i<=12;i++){
      const s=i*.5;
      const low=2.35*Math.sqrt(Math.max(0,1-(s/4.45)**2))-.42;
      const a=at(s,-2.32), b=at(s,2.32);
      rows.push([[a[0],low,a[2]],a,b,[b[0],low,b[2]]]);
      for(const side of [-2.15,2.15]){
        const p=at(s,side);
        if(i%2===0){
          m.beam(p,[p[0],p[1]+.83,p[2]],.103,stone,10);
          // Carved collars and pointed stone caps on the six causeway bridges.
          const h=p[1]+.82;
          m.lathe(p[0],p[2],[[h,.135],[h+.063,.144],[h+.132,.092],[h+.19,0]],stone,10,6);
        }
        if(i>-12) {
          const q=at(s-.5,side);
          m.beam([p[0],p[1]+.64,p[2]],[q[0],q[1]+.64,q[2]],.094,stone,10);
        }
      }
    }
    m.surface(rows,0xfee0b5,10);
  }
  for(const [x,z] of [[-214,113],[-194,124],[-243,36],[-214,35],[-205,181],[-112,178]]){
    m.lathe(x,z,[[-.4,5.16],[.8,4.76],[1.,3.95],[1.7,3.95],[1.73,0]],0x82734e,10);
    for (const angle of [-1.65,-.94,-.37,.22,.58,2.13,2.48,2.83]) {
      const bx=x+4.5*Math.cos(angle),bz=z+4.5*Math.sin(angle);
      m.plant(bx,-.15,bz,1.26);
    }
    for(let j=0;j<8;j++){
      const a=(j+.5)*tau/8, px=x+2.52*Math.cos(a),pz=z+2.52*Math.sin(a);
      m.beam([px,1.6,pz],[px,5.12,pz],.17,wood);
      m.orb(px,4.1,pz,.38,.62,lamp,1);
    }
    m.lathe(x,z,[[4.75,2.5],[4.99,4.92,.87],[5.13,4.88,.83],[5.6,3.21,.34],[7.75,.14]],0x304646,5,8,4);
    m.orb(x,7.9,z,.26,.51,brass,3);
  }
  return m;
}
