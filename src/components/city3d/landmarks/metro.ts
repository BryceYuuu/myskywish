import {DistrictModel,signs,tau,ivory, type V} from './district-kit';
import {plaza,trace,ice,steel,brass} from './places';

import {gulouSteps} from './eastern-details';

const glass=16, neon=17, spectrum=18;
type Profile=(t:number,a:number)=>V;
// Rings and the mullions share the same profile, including on asymmetric curtain walls.
export function envelope(m:DistrictModel,point:Profile,cols:number,rows:number,color:number,accent:number,step:number) {
  const loop=(t:number)=>Array.from({length:cols},(_,i)=>point(t,tau*i/cols));
  const wall=Array.from({length:rows+1},(_,i)=>loop(i/rows));
  m.surface(wall,color,glass);
  for(let j=0;j<cols;j++){
    const main=j%step===0;
    trace(m,wall.map(row=>row[j]),main?.062:.023,main?accent:steel,main?neon:0,false);
  }
  for(let k=1;k<=rows;k++)if(k===rows || k%5===0)trace(m,wall[k],k===rows?.092:.034,accent,neon);
  const rim=wall[rows];
  const hub:V=[0,0,0];
  for(const p of rim)for(let k=0;k<3;k++)hub[k]+=p[k]/cols;
  m.surface([rim,rim.map(()=>hub)],0x425469);
}

// Concentric rails and posts around open observation decks share the main mesh.
export function galleryRail(m:DistrictModel,x:number,y:number,z:number,r:number,h:number,count:number,color:number) {
  for(const lift of [.18,1]){
    const level=y+h*lift;
    m.lathe(x,z,[[level,r],[level+.043,r]],color,lift===1?neon:0,count);
  }
  for(let i=0;i<count;i++){
    const a=tau*i/count,px=x+r*Math.cos(a),pz=z+r*Math.sin(a);
    m.beam([px,y,pz],[px,y+h,pz],.024,steel);
  }
}

export function aerial(m:DistrictModel,x:number,y:number,z:number,h:number){
  const at=(t:number)=>y+h*t;
  m.lathe(x,z,[[y,.32],[at(.4),.24],[at(.7),.15],[at(1),.039]],steel,0,12);
  for(let j=0;j<7;j++)m.lathe(x,z,[[at(j/7),.35-j*.041],[at((j+.29)/7),.34-j*.041]],j%2?0xfc5258:ivory,neon,12);
  m.orb(x,at(1),z,.13,.18,0xff4356,11);
}

export const cantonProfile=(t:number,a:number):V=>[
  (1-t)*5.35*Math.cos(a)+t*3.38*Math.cos(a+2.56),.22+45.1*t,
  (1-t)*4.46*Math.sin(a)+t*3.13*Math.sin(a+2.56)];
export const pingAnProfile=(t:number,a:number):V=>{
  const r=4.54-1.31*t-.48*t*t;
  return [r*Math.cos(a),.2+52.8*t,r*Math.sin(a)];
};

export function canton(m:DistrictModel){
  plaza(m,9.6);
  // Straight generators between rotated ellipses create the offset waist.
  const point=cantonProfile;
  m.lathe(0,0,[[0,1.34],[31,1.12],[39,1.38],[46,.82]],0x374672,glass,24);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    m.beam(point(0,a),point(1,a),.086,ice,spectrum,.058);
    for(let j=0;j<44;j++){
      const p=point(j/44,a);
      m.beam(p,point(j/44,a+tau/24),.031,steel,spectrum);
      m.beam(p,point((j+1)/44,a+tau/24),.022,steel);
    }
  }
  for(const [y,r,h] of [[1,5.21,1.6],[10,2.89,1.45],[34,1.93,1.91],[39,2.34,4.2],[43.2,2.79,1.72]]){
    m.lathe(0,0,[[y,r*.9],[y+h,r],[y+h,0]],0x275588,glass,36);
    for(const v of [y,y+h])m.lathe(0,0,[[v,r],[v+.15,r]],ivory,neon,36);
    // Recessed observation floors behind the tower's diagonal exoskeleton.
    const levels=Math.ceil(h/.64);
    for(let j=1;j<levels;j++){
      const t=j/levels, radius=r*(.9+.1*t), floor=y+h*t;
      m.lathe(0,0,[[floor-.066,radius],[floor-.045,radius+.063],[floor+.021,radius+.063],[floor+.04,radius]],steel,0,36);
    }
    for(let j=0;j<36;j+=2){
      const a=tau*(j+.5)/36;
      m.beam([.9*r*Math.cos(a),y,.9*r*Math.sin(a)],[r*Math.cos(a),y+h,r*Math.sin(a)],.036,steel);
    }
  }
  // Tilted double track and individually glazed capsules above the lattice.
  const rail=(a:number,r:number,dy:number):V=>[r*Math.cos(a),45.53+.51*Math.sin(a)+dy,r*Math.sin(a)];
  for(const r of [2.77,3.16])trace(m,Array.from({length:64},(_,j)=>rail(j*tau/64,r,0)),.052,ice,neon);
  for(let j=0;j<16;j++){
    const a=j*tau/16, [x,y,z]=rail(a,3,.41);
    m.beam(rail(a,2.46,-.67),rail(a,3.16,0),.053,ivory);
    m.orb(x,y,z,.34,.39,0x2d688d,glass,10,6);
    m.lathe(x,z,[[y-.24,.28],[y-.17,.33]],brass,neon,10);
    m.lathe(x,z,[[y+.14,.34],[y+.24,.29],[y+.39,0]],ice,neon,10);
    // Slender curved frames sit on the actual glass vertices, meeting both collars.
    for(let k=0;k<10;k+=2){
      const t=tau*(k+.5)/10;
      const frame=(r:number,h:number):V=>[x+r*Math.cos(t),y+h,z+r*Math.sin(t)];
      trace(m,[frame(.312,-.17),frame(.342,0),frame(.322,.14)],.014,steel,0,false);
    }
  }
  // The open spiral walk wraps the service core between observation floors.
  for(const height of [0,.27]) {
    const path=Array.from({length:161},(_,j):V=>{
      const a=tau*j/32,t=.265+.45*j/160;
      const [x,y,z]=point(t,a);
      return [x*.96,y+height,z*.96];
    });
    trace(m,path,height?.023:.072,height?brass:steel,height?neon:0,false);
  }
  galleryRail(m,0,44.92,0,2.74,.41,32,ivory);
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    m.beam([Math.cos(a)*5.24,1,Math.sin(a)*5.24],[Math.cos(a)*5.85,.23,Math.sin(a)*5.85],.095,ivory);
  }
  // Inclined outer carriage supports and the window frames of the two sky lobbies.
  for(let i=0;i<48;i++){
    const a=i*tau/48, x=Math.cos(a),z=Math.sin(a);
    m.beam(rail(a,2.77,0),rail(a,3.16,0),.034,steel);
    if(i%3===0)for(const side of signs){
      const b=a+side*.088;
      m.beam(rail(b,3,.18),rail(b,3,.64),.025,brass);
    }
    for(const [y,r,h] of [[39,2.34,4.2],[43.2,2.79,1.72]]){
      m.beam([x*r*.91,y,z*r*.91],[x*r*1.01,y+h,z*r*1.01],.029,ice);
    }
    // Glazed concourse beneath the radial shade fins.
    m.beam([x*5.82,.27,z*5.82],[x*6.02,1.12,z*6.02],.044,steel);
    m.beam([x*5.13,1.73,z*5.13],[x*6.54,1.14,z*6.54],.041,ivory);
    if(i%4===0){
      m.beam([x*6.22,.25,z*6.22],[x*6.51,1.16,z*6.51],.071,brass);
      m.lamp(x*6.5,1.09,z*6.5,.116);
    }
  }
  m.lathe(0,0,[[.24,5.77],[1.13,5.97]],0x315270,glass,48);
  m.lathe(0,0,[[1.08,6.52],[1.16,6.52],[1.71,5.08]],0x718493,0,48);
  m.lathe(0,0,[[1.05,6.55],[1.12,6.55]],0xffbf64,neon,48);
  galleryRail(m,0,2.59,0,5.13,.26,48,steel);
  aerial(m,0,45,0,15);
}

export function pingAn(m:DistrictModel){
  plaza(m,9.8,false);
  const point=pingAnProfile;
  envelope(m,point,8,26,0x366787,0x92daff,2);
  for(let i=0;i<8;i++){
    const a=i*tau/8,top:V=[.33*Math.cos(a),59.9,.33*Math.sin(a)];
    const p=point(1,a),q=point(1,a+tau/8);
    m.surface([[p,q],[top,[.33*Math.cos(a+tau/8),59.9,.33*Math.sin(a+tau/8)]]],i%2?0x456479:0x6d8d9c,glass,false);
    for(const sign of signs){
      const rail=(t:number):V=>{
        const [x,y,z]=point(t,a);
        return [x*1.04+sign*.137*Math.sin(a),y,z*1.04-sign*.137*Math.cos(a)];
      };
      trace(m,[rail(0),rail(.5),rail(1),top],.092,steel,0,false);
    }
    // Stainless fins follow the flat facets, keeping the glass recessed even at the tip.
    const facade=(t:number,u:number):V=>{
      const l=point(t,a),r=point(t,a+tau/8);
      return [(l[0]*(1-u)+r[0]*u)*1.014,l[1],(l[2]*(1-u)+r[2]*u)*1.014];
    };
    for(let j=1;j<8;j++){
      const u=j/8, main=j===1||j===7;
      const row=Array.from({length:9},(_,k)=>facade(k/8,u));
      trace(m,row,main ? .048 : .021,main?ivory:steel,0,false);
    }
    for(let j=3;j<40;j++){
      const t=j/40;
      m.beam(facade(t,0),facade(t,1),.025,0x485861);
    }
    for(const t of [.946,.974,.991])m.beam(facade(t,0),facade(t,1),.043,ivory,neon);
    // Recessed crown fins rake at different angles under the outer spire.
    const apex:V=[0,59.89,0];
    m.beam(top,apex,.082,steel);
    for(let j=1;j<5;j++){
      const u=j/5;
      const a0:V=[p[0]*(1-u)+q[0]*u,53,p[2]*(1-u)+q[2]*u];
      const a1:V=[top[0]+.068*Math.cos(a),59.81,top[2]+.068*Math.sin(a)];
      m.beam(a0,a1,.026,j===2?brass:ice,j===2?neon:0);
    }
    for(const t of [.16,.34,.52,.7,.88]){
      const deck=[0,.006,.017].map(d=>Array.from({length:7},(_,j)=>{
        const v=point(t+d,a+j*tau/48),k=d===.006?1.045:1.01;
        return [v[0]*k,v[1],v[2]*k] as V;
      }));
      m.surface(deck,steel,0,false);
      trace(m,deck[1],.033,ice,neon,false);
    }
    m.beam(p,top,.068,ice,neon);
    for(let j=0;j<5;j++)m.beam(point(j*.2,a),point(j*.2+.2,a+tau/8),.048,steel);
  }
  for(let i=0;i<4;i++){
    const w=13-i,d=12-i,y=i*.77;
    m.box(0,y,0,w,.78,d,0x506579,glass);
    m.box(0,y+.68,0,w+.17,.11,d+.17,steel);
    m.box(0,y+.63,0,w+.12,.052,d+.12,0xffca79,neon);
    for(const s of signs)for(let j=-8;j<=8;j++){
      m.box(j*w/17,y,d*s*.5,.062,.7,.09,ivory);
      m.box(w*s*.5,y,j*d/17,.09,.7,.062,ivory);
    }
  }
  for(const s of signs){
    m.box(0,1.28,s*6.48,6.42,.16,1.84,steel);
    m.box(0,1.23,s*6.48,6.33,.058,1.83,0xffbe70,neon);
    for(const t of signs){
      const foot:V=[2.54*t,.24,7.16*s];
      for(const h of signs)m.beam(foot,[2.54*t+h*.63,1.3,7.16*s],.07,ivory);
      for(let j=0;j<4;j++)m.tree(7.65*s,.24,t*(j+1)*1.12,.74+.18*Math.sin(j));
    }
  }
  m.orb(0,59.94,0,.16,.19,0xff3654,11);
}

export function panda(m:DistrictModel){
  plaza(m,8.6);
  m.lathe(0,0,[[.15,4.6],[.95,4.6],[1.6,2.82],[2,1.36],[15,.89],[25,.79]],0xaba7ac,0,24);
  for(const [y,r,h] of [[1.4,3.56,1],[14.1,1.54,.72],[18.2,3.34,3.56],[22,2.09,1.84],[24.3,1.23,.73]]){
    m.lathe(0,0,[[y,.88],[y+h*.31,r],[y+h*.77,r],[y+h,r*.7],[y+h,.53]],0x455786,glass,32);
    for(let j=1;j<=3;j++)m.lathe(0,0,[[y+h*.22*j,r+.08],[y+h*.22*j+.09,r+.08]],j===2?ice:brass,spectrum,32);
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    m.beam([2.42*Math.cos(a),1.42,2.42*Math.sin(a)],[.93*Math.cos(a),17.85,.93*Math.sin(a)],.059,ivory,neon);
    m.beam([1.07*Math.cos(a),16,1.07*Math.sin(a)],[3.4*Math.cos(a),19.46,3.4*Math.sin(a)],.064,brass);
  }
  for(const [y,r] of [[14.8,1.5],[20.94,3.36],[23.38,2.12],[24.84,1.26]]){
    galleryRail(m,0,y,0,r,.31,24,ice);
  }
  for(let i=0;i<24;i++){
    const a=i*tau/24,pt=(r:number,y:number):V=>[r*Math.cos(a),y,r*Math.sin(a)];
    m.beam(pt(3.39,19.22),pt(3.39,20.96),.045,steel);
    m.beam(pt(2.33,21.79),pt(3.43,20.96),.063,i%3?ivory:brass,i%3?0:neon);
    m.beam(pt(.81,23.61),pt(1.46,24.57),.031,steel);
  }
  // Separate the observation deck glazing from the tapered steel skirt.
  for(let j=0;j<24;j++){
    const a=j*tau/24,b=(j+1)*tau/24;
    const pt=(angle:number,r:number,y:number):V=>[r*Math.cos(angle),y,r*Math.sin(angle)];
    m.beam(pt(a,3.36,19.29),pt(b,2.04,18.48),.037,steel);
    m.beam(pt(a,2.13,22.5),pt(a,2.13,23.46),.039,ivory);
    m.beam(pt(a,2.14,22.97),pt(b,2.14,22.97),.036,brass);
    m.beam(pt(a,4.59,.41),pt(a,4.59,.95),.067,steel);
  }
  m.lathe(0,0,[[.41,4.62],[.92,4.62]],0x345274,glass,48);
  m.lathe(0,0,[[.91,4.65],[.99,4.65]],brass,neon,48);
  aerial(m,0,24.94,0,9);
}

export function zifeng(m:DistrictModel){
  plaza(m,9.6);
  // Staggered triangular volumes wrap the tall service spine.
  for(const [x,z,r,h] of [[0,0,5.34,31],[.4,-.5,4.45,36.4],[-.56,-.95,3.57,38.2]]){
    const point=(t:number,a:number):V=>{
      const width=r*(1-t*.14)*(1+.16*Math.sin(3*a));
      return [x+width*Math.cos(a),h*t,z+width*Math.sin(a)];
    };
    envelope(m,point,18,15,0x294b68,0xfec678,6);
  }
  for(let i=0;i<9;i++)m.box(-1.4,36+i*.36,-1.7,3.9-i*.22,.18,3.71-i*.22,steel,i%2?neon:0);
  for(let j=0;j<12;j++){
    const x=-3.17+j*.29;
    m.box(x,36.3,-3.51,.13,2.59-.087*j,.32,ivory,j%3===0?neon:0);
  }
  // Layered mechanical penthouse and stepped tower buttress.
  for(let i=0;i<5;i++) {
    const y=25+i*1.47;
    m.box(2.83-i*.32,y,-2.77,2.43,1.49,2.88,0x305378,glass);
    for(let j=0;j<5;j++)m.box(2.83-i*.32,y+.23*j,-4.25,2.51,.072,.086,j===4?brass:steel,j===4?neon:0);
  }
  galleryRail(m,-1.36,38.93,-1.76,1.18,.37,20,brass);
  aerial(m,-1.36,39.12,-1.76,5.88);
  gulouSteps(m);
}

export function sails(m:DistrictModel){
  for(const sign of signs){
    const x=5.2*sign,z=5.55*sign;
    const point=(t:number,a:number):V=>{
      const full=2.1+1.88*Math.sin(t*2.55);
      const span=full*(1-.77*t**5);
      return [x+sign*(t*t*3.46-1.21)+span*Math.cos(a),.2+29.9*t-2.9*t**5*(1+sign*Math.cos(a)),z+Math.sin(a)*(2.41-.86*t)];
    };
    envelope(m,point,32,30,0x267597,0x93dfff,8);
    for(const end of [0,Math.PI])trace(m,Array.from({length:31},(_,j)=>point(j/30,end)),.118,ivory,neon,false);
    // Shade fins along both flanks follow the curved glass to the tip.
    for(let j=1;j<29;j++){
      const row=Array.from({length:33},(_,i)=>{
        const a=tau*i/32,[px,py,pz]=point(j/30,a);
        return [px+.063*Math.cos(a),py,pz+.063*Math.sin(a)] as V;
      });
      m.surface([row,row.map(([px,py,pz]):V=>[px,py+.051,pz])],ivory,0,false);
    }
    for(const side of signs){
      const arc=Array.from({length:33},(_,i)=>point(1,side*Math.PI*i/32));
      trace(m,arc,.083,ivory,neon,false);
    }
    for(let j=0;j<4;j++)m.box(x,j*.42,z,10.6-j*.5,.43,7.9-j*.37,0x466078,glass);
    for(let i=-4;i<=4;i++)m.lamp(x+i,.54,z+4.11);
  }
  m.box(0,-.46,0,10.6,1.03,9,stoneColor,8);
  for(const side of signs)for(let i=-4;i<=4;i++)m.tree(side*4.9,.5,i, .7);
}
const stoneColor=0xb8a986;

export function millennium(m:DistrictModel){
  plaza(m,8.9);
  const profile=(t:number)=>2.43+1.42*Math.sin(.47+t*2.96)-.23*t;
  const point=(t:number,a:number):V=>[profile(t)*Math.cos(a),.23+27.36*t,profile(t)*Math.sin(a)];
  envelope(m,point,36,28,0x825c30,0xffab3d,6);
  for(let j=0;j<=52;j++){
    const t=j/52,y=.23+t*27.36,r=profile(t)+.14;
    m.lathe(0,0,[[y,r-.1],[y+.076,r],[y+.136,r]],j%3?brass:0xffdb78,j%3?0:neon,32);
  }
  for(let j=0;j<24;j++){
    const a=j*tau/24, at=(r:number,y:number):V=>[r*Math.cos(a),y,r*Math.sin(a)];
    m.beam(at(1.77,27.43),at(1.23,28.34),.053,brass);
    m.beam(at(3.94,.25),at(3.59,2.73),.071,ivory,0,.043);
  }
  galleryRail(m,0,27.55,0,1.87,.38,32,brass);
  for(let i=0;i<3;i++)m.lathe(0,0,[[28.38+i*.17,1.21-i*.24],[28.46+i*.17,1.21-i*.24],[28.47+i*.17,0]],brass,neon,32);
  m.lathe(0,0,[[27.6,1.68],[28.3,1.23],[28.4,0]],brass,neon,24);
  for(const side of signs)for(let i=0;i<13;i++){
    const x=side*(4.35+.29*i),h=2.8-i*.15;
    m.box(x,0,0,.27,h,6.94,0x526374,glass);
    m.box(x,h,0,.32,.16,7.15,ivory);
  }
}

export function mayWind(m:DistrictModel){
  plaza(m,9.1);
  m.lathe(0,0,[[.2,1.2],[.77,.94],[1.38,.71],[1.4,0]],0xbe2617,19,28);
  for(let i=0;i<5;i++)m.lathe(0,0,[[.22+i*.11,3.5-i*.29],[.33+i*.11,3.5-i*.29],[.33+i*.11,0]],ivory,5,36);
  // Concentric bronze stair nosings and recessed ground lights.
  for(let i=0;i<5;i++){
    const y=.331+i*.11,r=3.5-i*.29;
    m.lathe(0,0,[[y-.04,r+.01],[y,r+.01],[y,r-.03]],brass,0,48);
  }
  // Swept hollow steel ribbons with an off-axis vortex.
  for(let band=0;band<9;band++){
    const rows:V[][]=[];
    for(let i=0;i<=64;i++){
      const t=i/64,a=t*tau*1.31+band*1.14;
      const y=.74+band*.45+t*.91;
      const r=.49+1.52*Math.sin(Math.PI*(y-.19)/5.91);
      const at=(dr:number,h:number):V=>[.44*Math.sin(y*1.14)+(r+dr)*Math.cos(a),y+h+.28*Math.sin(a+.5),.77*(r+dr)*Math.sin(a)];
      rows.push([at(0,0),at(.21,.03),at(.2,.31),at(-.05,.28)]);
    }
    m.surface(rows,0xca2f20,19);
    // Faceted steel returns under the rolled edge of each red ribbon.
    for(let j=2;j<64;j+=4){
      const edge=rows[j];
      m.beam(edge[1],edge[2],.016,0x8d3020,19);
      m.beam(edge[0],edge[1],.019,0x793124,19);
    }
    trace(m,rows.map(r=>r[2]),.023,0xed5d27,neon,false);
    // Turn the cut edge into a chamfer with a recessed end plate. Keep
    // the inset on the axis of the ribbon rather than the vertical axis.
    for(const j of [0,64]) {
      const row=rows[j],inside=rows[j===0?1:63];
      const inset=row.map((p,i):V=>{
        const q=row[(i+2)%4];
        return p.map((v,k)=>v+.13*(q[k]-v)+.18*(inside[i][k]-v)) as V;
      });
      m.surface([row,inset],0xad3522,19);
      m.surface([[inset[0],inset[1]],[inset[3],inset[2]]],0x88211a,19,false);
    }
  }
  // A radial granite compass and recessed uplights sit just outside the red helix.
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    const at=(r:number,h:number):V=>[r*Math.cos(a),h,r*Math.sin(a)];
    const reach=i%4===0?5.48:4.59;
    const tip=(r:number,w:number):V[]=>signs.map(t=>[
      r*Math.cos(a)+t*w*Math.sin(a),.246,r*Math.sin(a)-t*w*Math.cos(a)
    ]);
    m.surface([tip(3.58,.16),tip(reach,.013)],0x374e69,0,false);
    if(i%2===0){
      const [x,,z]=at(3.68,.26);
      m.lathe(x,z,[[.23,.16],[.34,.144],[.36,.08]],steel,0,10);
      m.orb(x,.35,z,.092,.053,0xffc798,neon);
    }
  }
  for(const s of signs)for(let i=0;i<11;i++){
    m.box(s*(4.2+.26*i),.21,i-5,.48,.26,1.05,ivory,5);
    if(i%2===0)m.lamp(s*(4.2+.26*i),.54,i-5,.087);
  }
}

export function tianjinEye(m:DistrictModel){
  const hub=7.91;
  const at=(a:number,r:number,d:number):V=>[r*Math.cos(a),hub+r*Math.sin(a),d];
  m.box(0,.53,0,3.63,.51,29.8,0x485565);
  // The deck spans the quays. Ease each end down to the two gently curving roads.
  for (const end of signs) {
    const atRamp = (i:number, side:number, up=0):V => {
      const t=i/8;
      const shift=end<0 ? -1.49*t*t : -.12*t;
      return [shift+side, 1.04-1.025*t*t*(3-2*t)+up, end*(14.9+i)];
    };
    const steps=Array.from({length:9},(_,i)=>i);
    m.surface(steps.map(i=>[atRamp(i,-1.815),atRamp(i,1.815),atRamp(i,1.815,-.53),atRamp(i,-1.815,-.53)]),0x485565);
    for (const side of signs) {
      for (let i=0;i<8;i++) {
        m.beam(atRamp(i,1.74*side,.068),atRamp(i+1,1.74*side,.068),.052,ivory);
        m.beam(atRamp(i,.45*side,.015),atRamp(i+.59,.45*side,.015),.019,ivory);
        if (i%3===0) m.lamp(...atRamp(i,1.74*side,.13),.07);
      }
      m.box(1.4*side,-.42,13.9*end,.65,1.,.91,stoneColor);
      m.box(1.75*side,1.04,14.1*end,.11,.12,1.7,ivory);
    }
  }
  for(const s of signs){
    m.box(s*1.72,1.1,0,.057,.11,26.7,brass,10);
    for(let j=-13;j<=13;j++){
      m.box(s*1.75,.99,j,.071,.41,.073,steel);
      if(j%3===0){
        m.box(s*1.75,.96,j,.072,1.53,.072,steel);
        m.lamp(s*1.75,2.52,j,.11);
      }
    }
    m.box(s*1.75,1.39,0,.069,.052,26.63,ivory);
    m.box(s*.82,1.06,0,.093,.061,26.7,ice,12);
    // Suspended box girder, deck cross-braces and flared hub housings.
    for(let i=-12;i<12;i++){
      const p:V=[s*1.8,.31,i],q:V=[s*1.8,.73,i+.5];
      m.beam(p,q,.043,steel);
      m.beam(q,[s*1.8,.31,i+1],.043,steel);
      m.box(s*1.79,.31,i+.5,.119,.074,1.01,ivory);
      m.box(s*.45,1.046,i,.045,.016,.63,ivory);
    }
    for(const [r,d,ink] of [[.83,1.31,steel],[.65,1.44,ice],[.42,1.52,steel],[.31,1.61,brass]]){
      const ring=Array.from({length:36},(_,i)=>at(tau*i/36,r,s*d));
      m.surface([ring,ring.map(()=>[0,hub,s*d] as V)],ink,0);
      trace(m,ring,.044,ink,neon);
    }
    for(let i=0;i<16;i++){
      const [x,y,z]=at(i*tau/16,.55,s*1.5);
      m.orb(x,y,z,.061,.061,ivory,neon,6,3);
    }
    for(const z of [-9,9])m.box(s*1.31,-.5,z,.72,1.16,1.09,stoneColor);
    for(const d of signs){
      m.beam([s*5.3,.12,2*d],[0,hub,1.23*d],.194,ivory,0,.31);
      m.beam([s*5.3,.38,2.21*d],[0,hub,1.47*d],.036,ice,neon);
      m.box(s*5.3,-.81,d*2,1.71,1.43,1.64,stoneColor);
    }
    for(const r of [5.64,6.12]){
      trace(m,Array.from({length:96},(_,j)=>at(j*tau/96,r,s*.38)),.057,ivory,neon);
    }
  }
  // Balusters, arched lamps and the bolted shoes of the four main supports.
  for(const s of signs){
    for(let j=-13;j<13;j++)for(const offset of [.25,.5,.75])
      m.beam([s*1.75,1.05,j+offset],[s*1.75,1.4,j+offset],.017,steel);
    for(let j=-12;j<=12;j+=3){
      m.beam([s*1.75,2.37,j],[s*1.29,2.64,j],.039,steel);
      m.beam([s*1.29,2.64,j],[s*1.16,2.59,j],.048,ivory);
      m.lamp(s*1.16,2.54,j,.07);
    }
    for(const d of signs){
      const x=s*5.3,z=d*2;
      m.box(x,.62,z,1.42,.14,1.39,steel);
      m.box(x,.76,z,1.23,.065,1.22,ice,neon);
      for(const side of signs)for(let j=-2;j<=2;j++)
        m.box(x+j*.22,.825,z+side*.48,.073,.069,.073,ivory);
    }
  }
  m.beam([0,hub,-1.42],[0,hub,1.42],.34,steel);
  // Fixed hubs and radial gussets clear the moving gondolas.
  for(const s of signs){
    const center:V=[0,hub,1.46*s];
    for(let j=0;j<16;j++){
      const a=tau*j/16;
      m.beam(at(a,.29,s*1.57),at(a,.61,s*1.48),.034,0x728092);
    }
    m.beam(center,[0,hub,s*1.62],.21,0x485565,0,.155);
  }
  for(let j=0;j<48;j++){
    const a=j*tau/48, spoke=m.ink.length;
    for(const s of signs){
      m.beam(at(a,.26,.84*s),at(a+.12,5.68,s*.38),.019,ivory);
      m.beam(at(a,5.64,s*.38),at(a+tau/48,6.12,-s*.38),.038,steel);
    }
    // Flag moving pieces in the material byte to keep the whole bridge in one mesh.
    for(let k=spoke+3;k<m.ink.length;k+=4)m.ink[k]+=32;
    const [x,y]=at(a,6.21,0), cabin=m.ink.length;
    m.box(x,y-.23,0,.42,.42,.87,0x425374,glass);
    for(const s of signs){
      m.box(x,y-.14,s*.447,.37,.227,.027,0x457ba6,21);
      m.box(x,y-.175,s*.459,.46,.041,.033,brass);
      m.beam([x-.19,y+.16,s*.43],[x-.09,y+.24,s*.25],.026,ivory);
      m.beam([x+.19,y+.16,s*.43],[x+.09,y+.24,s*.25],.026,ivory);
    }
    for(const h of [-.22,.18])m.box(x,y+h,0,.47,.069,.93,h>0?ice:brass,neon);
    for(const side of signs){
      m.box(x+side*.203,y-.22,0,.036,.39,.9,ivory);
      m.box(x,y-.22,side*.449,.034,.39,.038,steel);
    }
    m.orb(x,y,.44,.092,.112,0xffc275,1);
    for(let k=cabin+3;k<m.ink.length;k+=4)m.ink[k]+=64;
  }
}
