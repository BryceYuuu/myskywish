import {District} from './district';
import {type DistrictModel, type V, ivory,signs,tau} from './district-kit';
import {avenueX,shoreX,huangpuRoute,bundLocal as local} from '../huangpu';
import {cityHash} from '../city-data';
import type {SculptProps} from './kit';

const brass=0xe49e48, copper=0x3c756c;
function riverfront(m:DistrictModel) {
  const road:V[][]=[],headlights:V[][]=[],taillights:V[][]=[];
  const lane=(z:number,t:number)=>local(avenueX(z)*(1-t)+(shoreX(z,false)-3)*t,.27,z);
  for(let i=0;i<=108;i++) {
    const z=-174+i*1.5;
    road.push([lane(z,0),lane(z,1)]);
    for(const t of [.29,.71]) {
      const [x,,p]=lane(z,t);
      const tracks=t<.5?headlights:taillights;
      tracks.push([[x-.10,.29,p],[x+.10,.29,p]]);
    }
    if(!i) continue;
    for(const t of [.08,.92]) m.beam(lane(z-1.5,t),lane(z,t),.041,ivory);
    m.beam(lane(z-1.5,.5),lane(z-.6,.5),.065,brass);
  }
  m.surface(road,0x414459,0,false);
  m.surface(headlights,0x414459,12,false);
  m.surface(taillights,0x414459,13,false);
  for(const east of [false,true]) {
    const sign=east?1:-1;
    const at=(z:number,inset:number,y:number)=>local(shoreX(z,east)+sign*inset,y,z);
    const rows:V[][]=[];
    for(let i=0;i<=108;i++) {
      const z=-174+i*1.5;
      rows.push([at(z,-.47,-.38),at(z,-.47,.61),at(z,3.15,.61),at(z,3.15,-.35)]);
      if(i) {
        for(const h of [.47,1.06]) m.beam(at(z-1.5,-.48,h),at(z,-.48,h),.048,h<1?brass:ivory,h<1?10:0);
        m.beam(at(z,-.43,.6),at(z,-.43,1.09),.047,copper);
      }
      if(i%2===0) {
        const [x,,p]=at(z,.45,0);
        m.box(x,.59,p,.085,1.18,.085,copper);
        m.lamp(x,1.82,p,.186);
        if(i%8!==0){
          const [tx,,tz]=at(z,2.76,0);
          m.tree(tx,.54,tz,.75+cityHash(i)*.57);
        }
      }
    }
    m.surface(rows,0xc4ae8f,8);
    // Floating ferry landing and two covered waiting pavilions.
    const z=east?-143:-108;
    const [x,,p]=at(z,-1.95,0);
    m.box(x,-.12,p,3.74,.64,9.7,0x554946,5);
    m.box(x,.51,p,3.86,.13,9.84,ivory);
    for(const end of signs){
      m.box(x,.64,p+end*2.16,2.83,.86,3.09,0x343647,3);
      m.box(x,1.51,p+end*2.16,3.04,.17,3.22,copper);
      for (const side of signs) {
        m.box(x+side*1.51,.6,p+end*2.16,.075,1,.088,brass);
        m.lamp(x+side*1.75,.89,p+end*4.56,.13);
      }
    }
  }
  // The elevated circular footbridge has an open centre, two rows of railings and radial ramps.
  const [x,,z]=local(132,0,-146);
  const point=(a:number,r:number,h:number):V=>[x+Math.cos(a)*r,h,z+Math.sin(a)*r];
  const section=(r:number,h:number)=>Array.from({length:64},(_,i)=>point(i*tau/64,r,h));
  m.surface([section(7.3,1.55),section(8.86,1.55),section(8.86,1.93),section(7.3,1.93),section(7.3,1.55)],ivory);
  for (const r of [7.3,8.86]) m.surface([section(r,1.94),section(r,2.19)],brass,10);
  for (let i=0;i<16;i++){
    const a=tau*i/16;
    m.beam(point(a,8,0),point(a,8,1.75),.18,0x8f8178);
    if(i%4===0){
      m.beam(point(a,8.8,1.72),point(a,15,.1),.49,ivory);
      // Twin bronze handrails step down to the four approaches.
      for(const side of signs){
        const edge=(r:number,h:number)=>point(a+side*.46/r,r,h);
        m.beam(edge(8.8,2.61),edge(15,.99),.049,brass,10);
        for(let j=0;j<7;j++){
          const r=8.8+j*1.03,h=2.61-.27*j;
          m.beam(edge(r,h),edge(r,h-.48),.033,ivory);
        }
      }
    }
  }
  m.lathe(x,z,[[.04,5.88],[.32,5.88],[.33,0]],0x398072,5,32);
  for(let i=0;i<10;i++){
    const [tx,,tz]=point(tau*i/10,4.52,.31);
    m.tree(tx,.31,tz,1.06);
  }
}

// Recessed round heads and projecting keystones, in the same batch as the limestone piers.
function arcade(m:DistrictModel,x:number,y:number,z:number,s:number) {
  const arch=(r:number,d:number)=>Array.from({length:11},(_,j):V=>{
    const a=j*Math.PI/10;
    return [x+s*d,y+r*Math.sin(a),z+r*Math.cos(a)];
  });
  m.surface([arch(.297,.01),arch(0,.01)],0x443025,3,false);
  m.surface([arch(.299,.01),arch(.299,.12),arch(.386,.12),arch(.386,.01)],ivory,14,false);
  m.box(x+s*.14,y+.253,z,.115,.203,.125,ivory,14);
}

function customsClock(m:DistrictModel,x:number,h:number,z:number){
  const faceY=h+3.72;
  m.box(x,h,z,3.32,5.26,3.32,ivory);
  for(const y of [.48,2.27,5.11,5.49]){
    m.box(x,h+y,z,3.64,.19,3.64,ivory);
    m.box(x,h+y+.19,z,3.56,.061,3.56,brass,10);
  }
  for(let i=0;i<4;i++){
    const angle=i*tau/4;
    const pt=(d:number,y:number,r:number):V=>[x+r*Math.cos(angle)-d*Math.sin(angle),faceY+y,z+r*Math.sin(angle)+d*Math.cos(angle)];
    for(const t of [-1,-.5,0,.5,1])m.beam(pt(t,-2.88,1.67),pt(t,-1.53,1.67),.135,0x76482a,3);
    const circle=(r:number,depth:number)=>Array.from({length:32},(_,j)=>pt(r*Math.cos(j*tau/32),r*Math.sin(j*tau/32),depth));
    m.surface([circle(1.15,1.66),circle(1.16,1.82),circle(.99,1.84)],copper);
    m.surface([circle(1,1.83),circle(0,1.83)],ivory,1);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      const hand=(r:number)=>pt(r*Math.cos(a),r*Math.sin(a),1.86);
      m.beam(hand(.77),hand(.95),.042,0x361f20);
    }
    for(let j=0;j<60;j++){
      if(j%5===0)continue;
      const a=tau*j/60;
      m.beam(pt(.91*Math.cos(a),.91*Math.sin(a),1.865),pt(.978*Math.cos(a),.978*Math.sin(a),1.865),.017,0x693f2a);
    }
    for(const s of signs){
      m.beam(pt(s*1.43,-1.16,1.78),pt(s*1.43,1.29,1.78),.117,ivory,14);
      m.beam(pt(s*1.43,1.26,1.78),pt(s*1.43,1.41,1.78),.156,brass,10);
    }
    for(const [r,y] of [[.69,.4],[-.47,.36]])m.beam(pt(0,0,1.92),pt(r,y,1.92),.061,0x25172a);
  }
  m.lathe(x,z,[[h+5.56,2.49],[h+6.16,1.67],[h+7.37,.44],[h+7.42,0]],copper,0,4);
  m.beam([x,h+7,z],[x,h+8.54,z],.08,brass,10);
}

export function bund(m:DistrictModel) {
  riverfront(m);
  // Masonry parapet balusters and the projecting portico of the domed bank.
  for(const side of signs){
    for(let j=-5;j<=5;j++){
      const z=4.445+j*.68;
      m.box(-5.3+side*3.9,7.04,z,.18,.41,.145,ivory,14);
    }
    for(let i=0;i<7;i++) {
      const z=4.445+(i-3)*.94;
      const x=-5.3+side*5.14;
      m.lathe(x,z,[[1.74,.26],[2,.28],[2.22,.19],[5.36,.159],[5.52,.22],[5.68,.29]],ivory,14,12);
      m.lathe(x,z,[[5.41,.21],[5.46,.21]],brass,10,12);
    }
    m.box(-5.3+side*4.89,1.52,4.445,1.28,.28,6.55,ivory,14);
    m.box(-5.3+side*4.89,5.65,4.445,1.34,.31,6.75,ivory,14);
  }
  // Plant the signature bend opposite the Bund, preserving the river channel.
  for(let i=0;i<840;i++){
    const x=104+cityHash(i+2)*114, z=-169+cityHash(i*5.1)*118;
    if (x<109+.0057*(z+139)**2 || z> -118+(x-109)*.82 || z< -160-(x-116)*.36)continue;
    if(x<shoreX(z,true)+5 || Math.hypot(x-145,z+153)<8 || Math.hypot(x-132,z+146)<12)continue;
    const dx=x-47,dz=z+123;
    m.tree(dx*.997+dz*.08,0,dz*.997-dx*.08,1+cityHash(i*1.72)*1.49);
  }
  // Waterside promenade with a curved quay, lamps and plane trees.
  for(let i=-46;i<=46;i++) {
    const x=5.2+i*i*.0039;
    m.box((x-3)/2,-.32,i,x+3,1.07,1.05,0xc0a782,5);
    m.box(x,.61,i,.31,.35,1.15,ivory);
    m.box(x-.3,1,i,.092,.06,1.16,ivory,10);
    if(i%3===0) {
      m.tree(x-2.5,.43,i,1.19+cityHash(i)*.64);
      m.box(x-.59,.68,i,.095,1.56,.091,copper);
      m.lamp(x-.59,2.28,i,.17);
    }
  }
  for(let i=0;i<10;i++) {
    const z=(i-4.5)*8.89, x=-5.33+z*z*.0016;
    const h=i===5?6.65:3.57+cityHash(i+1)*3.44;
    const c=[0xc79c6e,0xd8c6a5,0xe8ceac,0xb4957f,ivory][i%5];
    const colonnade=i===5||i===3||i===8;
    m.box(x,0,z,8.32,h,8.32,c,14);
    for(const y of [.48,h*.34,h*.92,h])m.box(x,y,z,8.68,.22,8.72,c,14);
    m.box(x,h+.15,z,6.91,.38,7.51,0x66574b);
    for(const s of signs) {
      m.box(x+s*3.24,0,z,1.97,h+.39,8.49,c,14);
      m.box(x+s*4.32,h-.14,z,.34,.13,8.63,c,14);
      m.box(x+s*4.49,h-.07,z,.051,.045,8.57,brass,10);
      if(colonnade){
        m.box(x+s*4.53,h*.32,z,.93,.2,6.56,c,14);
        m.box(x+s*4.53,h*.88,z,.96,.22,6.6,c,14);
        for(let j=-3;j<=3;j++){
          const px=x+s*4.83,pz=z+j;
          m.lathe(px,pz,[[h*.32,.236],[h*.39,.236],[h*.41,.176],[h*.82,.14],[h*.845,.21],[h*.89,.234]],ivory,14,10);
        }
      }
      for(let j=0;j<9;j++){
        const p=z+(j-4)*.9;
        m.box(x+s*4.25,h*.37,p,.035,h*.46,.61,0x494043,3);
        if(i%2===0)arcade(m,x+s*4.27,h*.83,p,s);
        m.box(x+s*4.28,h*.36,p,.21,.11,.73,c,14);
        m.box(x+s*4.29,h*.37,p,.048,h*.46,.041,0x694833);
        m.box(x+s*4.29,.63,p,.045,h*.21,.45,0xc78f5b,3);
        m.box(x+s*4.34,h*.34,p+.32,.17,h*.58,.133,c,14);
        m.box(x+s*4.35,h*.35,p+.29,.018,h*.54,.034,ivory,10);
      }
    }
    for(const side of signs){
      m.box(x+side*3.9,h+.39,z,.18,.31,8.33,ivory);
      m.box(x,h+.39,z+side*4,8.18,.31,.17,ivory);
      if(i!==4 && i!==5 && i!==1 && i!==8) {
        m.box(x,h+.48,z+side*1.9,3.81,.47,2.19,0x514749);
        m.box(x,h+.96,z+side*1.9,3.4,.055,1.84,0x70a4a5,6);
        for(let j=-2;j<=2;j++) m.box(x+j*.68,h+.97,z+side*1.9,.067,.114,1.93,brass);
      }
    }
    if(i===5){
      for(let j=0;j<16;j++) {
        const a=tau*j/16;
        const rim=(r:number,dy:number):V=>[x+Math.cos(a)*r,h+dy,z+Math.sin(a)*r];
        m.beam(rim(2.27,.32),rim(2.27,1.69),.106,ivory);
        m.beam(rim(2.57,1.74),rim(2.16,2.97),.052,brass);
        m.beam(rim(2.16,2.97),rim(1.21,3.74),.052,brass);
        m.beam(rim(1.21,3.74),rim(.22,4.07),.052,brass);
      }
      m.lathe(x,z,[[h,2.25],[h+1.6,2.25],[h+1.74,2.44]],ivory,3,12);
      m.lathe(x,z,[[h+1.74,2.55],[h+2.97,2.13],[h+3.74,1.17],[h+4.05,.19]],copper,15,32);
      m.beam([x,h+4,z],[x,h+5.38,z],.102,ivory);
    }else if(i===4){
      customsClock(m,x,h,z);
    }else if(i===1 || i===8){
      m.lathe(x,z,[[h+.2,4.2],[h+3.4,1.4],[h+3.61,0]],copper,15,4);
    }
  }
}
export default function Bund(props:SculptProps){return <District {...props} build={bund} span={114} route={huangpuRoute} count={4} scale={2.31}/>;}
