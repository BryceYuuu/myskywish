import {DistrictModel,ivory,signs,tau,slate,wood,type V} from './district-kit';
import {brass,steel,stone,plaza,steps,trace} from './places';

const glass=16,lit=17,night=0x1c354f,cyan=0x7adcff,amber=0xffbd64,pearl=0xe6e6de;
const radial=(a:number,r:number,y:number,x=0):V=>[x+Math.cos(a)*r,y,Math.sin(a)*r];
function cornice(m:DistrictModel,y:number,r:number,t:number,tone:number,kind=0,x=0){
  m.lathe(x,0,[[y-t,r-.12],[y-t*.54,r],[y+t*.54,r],[y+t,r-.12]],tone,kind,32);
}
function gallery(m:DistrictModel,y:number,r:number,h:number,n=36){
  // Unwrap each lookout once around its circumference. World-axis projection
  // flickers on 45-degree facets. Duplicate only the seam behind a mullion.
  const levels=Math.max(1,Math.round(h/.86));
  const key=Math.round(113*y)%255;
  const row=(floor:number)=>Array.from({length:n+1},(_,i)=>{
    const a=i%n*tau/n;
    return m.point(radial(a,r-.023,y+h*floor/levels),i*65536+floor*256+key,98);
  });
  m.join(row(0),row(levels),false);
  for(let j=0;j<n;j++){
    const a=j*tau/n;
    m.beam(radial(a,r,y),radial(a,r,y+h),.026,steel);
  }
  for(const v of [y,y+h])cornice(m,v,r+.12,.059,amber,lit);
}
function arcade(m:DistrictModel,x:number,z:number,w:number,d:number,y:number,h:number){
  m.box(x,y,z,w,h,d,night,glass);
  m.box(x,y+h,z,w+.24,.13,d+.24,stone,5);
  for(const s of signs){
    const face=z+s*(d*.5+.13);
    m.box(x,y+h-.09,face,w+.25,.063,.055,amber,lit);
    const n=Math.ceil(w/.68);
    for(let i=0;i<=n;i++){
      const a=x+w*(i/n-.5);
      m.box(a,y,face,.078,h,.09,ivory);
      if(i%3===1)m.lamp(a,y+h-.19,face+s*.08,.066);
    }
  }
}
function promenade(m:DistrictModel,w:number,d:number,depth=2.2){
  m.box(0,-depth,0,w*2,depth+.23,d*2,stone,8);
  for(const s of signs){
    m.box(0,.23,s*(d-.71),w*2,.027,.08,brass);
    for(let i=-5;i<=5;i++){
      const x=i*(w-.41)/5,z=s*(d-.48);
      if(i===0)continue;
      if(i%2===0){
        m.lathe(x,z,[[.23,.39],[.5,.46],[.52,0]],slate,5,10);
        m.tree(x,.5,z,.71+.13*Math.cos(i));
      }else{
        m.beam([x,.23,z],[x,1.33,z],.038,night);
        m.lamp(x,1.4,z,.09);
      }
    }
  }
}

// Two interlocking squares per shaft, with a narrow rib along every outer tip.
export const twinX=5.35;
export const twinLevels=[[.23,3.17],[8.1,3.17],[9.4,2.91],[22.6,2.91],[23.4,2.57],
  [29.8,2.57],[30.6,2.14],[34.6,2.14],[35.4,1.7],[37.7,1.7],[39.4,.87]];
export function petronas(m:DistrictModel){
  promenade(m,9.75,7.55);
  arcade(m,0,-4.62,17.4,3.25,.24,2.68);
  for(const s of signs){
    const x=s*twinX;
    const ring=(y:number,r:number)=>Array.from({length:16},(_,j)=>radial(j*tau/16,r*(j%2?.766:1),y,x));
    for(let i=1;i<twinLevels.length;i++){
      const [y,r]=twinLevels[i-1],[h,q]=twinLevels[i];
      const a=ring(y,r),b=ring(h,q);
      m.surface([a,b],0x47778a,glass);
      for(let j=0;j<16;j++)m.beam(a[j],b[j],j%2?.039:.062,j%2?steel:pearl);
      for(let v=h;v>y+.1;v-=.44){
        const radius=r+(q-r)*(v-y)/(h-y)+.069;
        m.surface([ring(v-.036,radius),ring(v+.036,radius)],v===h?cyan:steel,v===h?lit:0);
      }
    }
    m.lathe(x,0,[[39.38,.92],[40.55,.58],[41.3,.26],[44.3,.121],[45.2,.028]],pearl,0,16);
    for(let i=0;i<7;i++)cornice(m,39.46+.254*i,1.04-.098*i,.073,amber,lit,x);
    m.lamp(x,45.2,0,.099);
    arcade(m,s*5.42,4.13,6.55,1.74,.23,1.43);
    for(const t of signs){
      m.beam([x*.84,10.45,.79*t],[0,16.94,.57*t],.112,steel);
      m.beam([x*.84,10.45,.79*t],[0,16.94,-.57*t],.049,pearl);
    }
  }
  m.box(0,16.87,0,7.55,1.07,1.24,night,glass);
  for(const y of [16.86,17.39,17.92])m.box(0,y,0,7.59,.088,1.4,ivory);
  for(const s of signs)for(let i=-9;i<=9;i++)m.box(i*.35,16.9,s*.639,.043,1,.045,steel);
}

export function needle(m:DistrictModel){
  promenade(m,6.42,5.94);
  arcade(m,-3.98,.4,2.56,4.2,.23,.96);
  // A glazed garden pavilion and the curved pedestrian canopy behind it.
  for(let i=0;i<9;i++){
    const a=(i-4)*.25;
    const x=3.85+1.01*Math.sin(a),z=2.84*Math.cos(a)-1.75;
    m.lathe(x,z,[[.22,.089],[1.05,.062],[1.43,.41],[1.51,.46],[1.61,0]],i%2?cyan:pearl,i%2?17:0,9);
    m.lamp(x,1.26,z,.084);
  }
  for(let j=0;j<22;j++){
    const a=tau*j/22;
    const p=radial(a,1.64,.25);
    m.beam(p,radial(a,.94,1.11),.061,steel);
    m.beam(radial(a,1.6,1.11),radial(a,1.88,1.46),.033,brass);
  }
  gallery(m,1.13,1.58,.39,24);
  m.lathe(0,0,[[.23,1.72],[.94,1.5],[1.22,.66],[14.18,.59]],night,glass,18);
  for(let j=0;j<3;j++){
    const a=tau*j/3;
    for(const s of signs){
      const rail=([[.25,2.18],[3.3,1.54],[8.55,.86],[10.3,.92],[12.5,1.23],[13.99,2.08]] as const)
        .map(([h,r])=>radial(a+s*.23/r,r,h));
      trace(m,rail,.117,pearl,0,false);
      for(let k=1;k<rail.length;k++)m.beam(rail[k-1],radial(a,.66,rail[k][1]),.041,steel);
    }
    m.beam(radial(a,.67,.3),radial(a,.67,13.92),.061,amber,lit);
  }
  m.lathe(0,0,[[13.3,.71],[13.8,1.67],[14.2,2.31],[14.36,2.36],[14.41,1.98]],pearl,0,48);
  gallery(m,14.39,2.09,.99,48);
  m.lathe(0,0,[[15.4,2.46],[15.66,2.09],[15.92,.82],[16.22,.48],[16.28,.23],[18.4,.033]],0xe09837,0,48);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    m.beam(radial(a,.86,13.4),radial(a,2.36,14.3),.029,steel);
    m.beam(radial(a,2.11,14.4),radial(a,2.56,15.24),.025,pearl);
  }
  cornice(m,15.25,2.58,.039,cyan,lit);
  // Glazed guard panels lean away from the outdoor observation deck.
  for(let j=0;j<48;j++){
    const lean=(t:number)=>[radial(t,2.22,14.65),radial(t,2.51,15.17)];
    m.surface([lean(tau*(j+.06)/48),lean(tau*(j+.94)/48)],0x44667c,glass,false);
    m.beam(radial(tau*j/48,.83,15.92),radial(tau*j/48,2.1,15.66),.021,pearl);
  }
  m.lamp(0,18.4,0,.087);
}

// A rounded square narrows continuously up to the perforated lantern.
export function salesRadius(y:number){return 3.18-1.34*(y/32.6)**2;}
export function salesPoint(a:number,y:number,extra=0):V{
  const r=salesRadius(y)+extra;
  const shape=(t:number)=>r*Math.sign(t)*Math.pow(Math.abs(t),.76);
  return [shape(Math.cos(a)),y,shape(Math.sin(a))];
}
export function salesforce(m:DistrictModel){
  promenade(m,7.36,6.46);
  arcade(m,0,-4.72,13.76,2.37,.23,1.36);
  for(let j=-8;j<=8;j++)m.tree(j*.77,1.71,-4.74,.48+.13*Math.cos(j));
  for(let i=-13;i<=13;i++){
    const x=i*.487,y=1.9+.36*Math.cos(i*.42);
    m.beam([x,.24,-3.38],[x+.31,y,-3.23],.049,pearl);
    m.beam([x-.19,y,-3.23],[x+.32,y,-3.23],.053,cyan,lit);
  }
  const ring=(y:number,d=0)=>Array.from({length:40},(_,i)=>salesPoint(i*tau/40,y,d));
  const rows=Array.from({length:17},(_,i)=>ring(.22+i*1.78));
  m.surface(rows,0x346585,glass);
  m.surface([rows.at(-1)!,ring(30.41),ring(32.6)],0x4a88ba,17);
  for(let i=1;i<=74;i++){
    const y=.25+i*.435;
    m.surface([ring(y-.041,.041),ring(y+.037,.041)],i%9?steel:cyan,i%9?0:lit);
  }
  for(let j=0;j<40;j++){
    const a=j*tau/40;
    trace(m,Array.from({length:14},(_,i)=>salesPoint(a,.28+i*2.48,.043)),.023,steel,0,false);
    m.beam(salesPoint(a,28.7,.045),salesPoint(a,32.6,.045),.037,pearl);
  }
  m.surface([ring(32.6),ring(32.54,-1.24),ring(31.9,-1.26)],steel);
  m.lathe(0,0,[[31.8,.73],[31.86,0]],slate);
}

export const bankLevels=[[.26,13.88,3.21],[13.88,20.3,2.86],[20.3,23.83,2.55],[23.83,26.8,2.32],[26.8,28.73,2.08]];
export function bankTower(m:DistrictModel){
  promenade(m,6.28,6.39);
  for(const s of signs)arcade(m,s*4.75,-1.4,2.22,6.85,.23,1.13);
  steps(m,0,6.31,4.8,.68,10);
  for(const [y,h,r] of bankLevels){
    const ring=(v:number,d:number)=>Array.from({length:48},(_,i)=>radial(i*tau/48,r+d+(i%12<6?.175:0),v));
    const a=ring(y,0),b=ring(h,0);
    m.surface([a,b],0x364257,glass);
    for(let i=0;i<48;i++)m.beam(a[i],b[i],i%6===0?.129:.049,0xdec3a3);
    for(let v=h;v>y;v-=.41)m.surface([ring(v-.064,.046),ring(v,.046)],0xcfb495);
    m.surface([ring(h-.19,.084),ring(h,.084),ring(h,-.51)],ivory);
    m.surface([ring(h-.235,.09),ring(h-.18,.09)],amber,lit);
  }
  gallery(m,28.74,1.84,1.98);
  m.lathe(0,0,[[30.71,1.97],[31,1.76],[31,0]],pearl,0,36);
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    m.beam(radial(a,1.92,28.77),radial(a,1.92,30.77),.036,i%4?steel:amber,i%4?0:lit);
  }
  cornice(m,30.93,1.9,.065,amber,lit);
}

function aerial(m:DistrictModel,y:number,top:number,width:number){
  for(let i=0;i<14;i++){
    const low=y+(top-y)*i/14,h=y+(top-y)*(i+1)/14,r=width*(1-.056*i);
    m.lathe(0,0,[[low,r],[h,r],[h,r*.9]],i%2?0xbf392c:pearl,0,12);
    if(i%3===0)cornice(m,h,r+.084,.043,ivory);
    if(i%4===1)m.lamp(r,h,0,.071);
  }
  m.lamp(0,top,0,.094);
}
export function fernsehturm(m:DistrictModel){
  plaza(m,7.87);
  // Folded fan roofs over the two entrance halls.
  for(const s of signs){
    arcade(m,4.41*s,0,3.65,4.71,.23,1.18);
    for(let i=-6;i<6;i++){
      const tip=(j:number):V=>[s*(7.12-.038*j*j),1.87+(j%2===0?.66:0),j*.69];
      const foot=(j:number):V=>[s*1.27,1.48,j*.36];
      m.surface([[foot(i),foot(i+1)],[tip(i),tip(i+1)]],i%2?steel:pearl,0,false);
      m.beam(tip(i),foot(i),.043,pearl);
    }
  }
  m.lathe(0,0,[[.22,1.63],[3.4,1.24],[12,.94],[20.8,.76]],0xdacdb8,5,36);
  const ring=(i:number)=>Array.from({length:36},(_,j)=>{
    const a=(i/16-.5)*Math.PI;
    return radial(tau*(j+.5*(i%2))/36,1.86*Math.cos(a),20.77+1.86*Math.sin(a));
  });
  for(let i=0;i<16;i++){
    if(i>=7&&i<10)continue;
    const a=ring(i),b=ring(i+1);
    m.surface([a,b],i%2?0x879aa7:0xc4ced7);
    for(let j=0;j<36;j++)m.beam(a[j],b[j],.016,pearl);
  }
  gallery(m,20.41,1.84,1.07);
  m.lathe(0,0,[[22.42,.84],[23.6,.65],[24.16,.39]],steel,0,20);
  for(const h of [22.6,23.18,23.75])cornice(m,h,1.05,.082,pearl);
  aerial(m,24.1,36.8,.34);
}

function lookout(m:DistrictModel,x:number,z:number){
  m.box(x,.22,z,3.37,.39,2.84,stone,5);
  for(const s of signs)for(let i=-1;i<=1;i++){
    m.lathe(x+1.25*i,z+s,[[.61,.14],[.81,.13],[.89,.076],[1.94,.078]],wood,0,8);
    m.box(x+i*1.25,1.88,z+s,.42,.18,.4,0x1c674d);
    m.lamp(x+i*1.25,1.67,z+s*1.16,.083);
  }
  m.roof(x,2,z,3.89,3.32,.92,0x385c62,.74,12);
  m.crest(x,2.89,z,1.09,.45,brass);
}

// Namsan's Palgakjeong has eight open bays, not a rectangular hall.
// Keep the stone steps behind the curved fence; the flying eaves can
// extend over the path, clear of the handrails and lanterns below.
function palgakjeong(m:DistrictModel,x:number,z:number){
  const jade=0x286b62,vermillion=0xa13b27;
  const at=(j:number,r:number,h:number):V=>{
    const a=(j+.5)*tau/8;
    return [x+r*Math.cos(a),h,z+r*Math.sin(a)];
  };
  const cap=(radius:number,edgeY:number,centerY:number,tone:number,kind:number)=>{
    const center=m.point([x,centerY,z],tone,kind);
    const ring=Array.from({length:8},(_,i)=>m.point(at(i,radius,edgeY),tone,kind));
    for(let i=0;i<8;i++)m.ids.push(ring[i],center,ring[(i+1)%8]);
  };
  m.lathe(x,z,[[.215,1.69],[.34,1.69],[.34,1.59],[.47,1.59],[.47,1.49],[.59,1.49]],stone,5);
  cap(1.49,.59,.59,stone,5);
  for(let j=0;j<8;j++){
    const [px,,pz]=at(j,1.244,0);
    m.lathe(px,pz,[[.59,.141],[.726,.136],[.773,.086]],ivory,5);
    m.lathe(px,pz,[[.766,.094],[1.925,.078]],vermillion);
    m.beam(at(j,1.244,1.824),at(j+1,1.244,1.824),.095,jade);
    m.beam(at(j,1.342,1.839),at(j+1,1.342,1.839),.021,amber);
    for(const s of signs){
      m.beam(at(j,1.244,1.567),at(j+s*.226,1.24,1.798),.041,jade);
      m.beam(at(j,1.24,1.763),at(j+s*.174,1.603,2.001),.049,vermillion);
    }
    m.beam(at(j,1.142,1.884),at(j,1.825,2.084),.067,jade);
    if(j%2===1){
      m.beam(at(j,1.632,1.972),at(j,1.632,2.08),.018,brass);
      m.lamp(...at(j,1.632,1.901),.078);
    }
  }
  m.lathe(x,z,[[1.887,1.21],[1.964,1.96,.23]],jade,0,8,6);
  m.lathe(x,z,[[1.964,1.96,.23],[2.031,1.96,.23]],ivory,0,8,6);
  m.lathe(x,z,[[2.031,1.96,.23],[2.14,1.45,.07],[2.46,.78],[3.018,.115]],0x33475a,2,8,6);
  for(let j=0;j<8;j++){
    trace(m,[at(j,1.99,2.28),at(j,1.45,2.222),at(j,.78,2.48),at(j,.115,3.032)],.038,0x768183,0,false);
  }
  m.lathe(x,z,[[2.964,.19],[3.089,.142],[3.236,.046]],brass);
  cap(.046,3.236,3.29,brass,0);
}
export function namsan(m:DistrictModel){
  promenade(m,6.48,5.96,3.8);
  // Step the retaining wall down towards the forest on the south slope.
  for(let j=0;j<3;j++){
    const y=-1.04-j*1.03;
    m.box(0,y-2.87,6.15+.79*j,13.1+j*.47,2.87,1.52,slate,5);
    for(let i=-9;i<=9;i++){
      const x=i*.714+.12*Math.sin(j*6+i);
      m.tree(x,y,6.4+.77*j,.64+.31*Math.cos(i*4+j));
    }
  }
  for(let j=0;j<13;j++)m.tree(6.79,-.97,-4.95+j*.86,.97+.21*Math.cos(j));
  palgakjeong(m,-3.53,1.98);
  arcade(m,1.12,-2.8,8.8,3.56,.24,1.67);
  arcade(m,3.55,-2.94,3.51,2.64,2.04,.94);
  // The wraparound observation fence follows the edge of the mountain terrace.
  for(let i=-16;i<=16;i++){
    const x=.356*i,z=4.42-.035*x*x;
    m.box(x,.24,z,.053,1.07,.056,steel);
    if(i<16)for(let k=0;k<4;k++){
      const y=.56+.24*k;
      m.beam([x,y,z],[x+.356,y,4.42-.035*(x+.356)**2],.022,k===3?amber:slate,k===3?lit:0);
      m.box(x+.134,y-.065,z,.093,.122,.06,[0xc1364d,0xf1b859,0x38a1a8][(i+18+k)%3]);
    }
  }
  m.lathe(0,0,[[.24,1.44],[2.74,1.11],[10.8,.76],[11.63,1.87]],pearl,5,32);
  for(let j=0;j<18;j++){
    const a=j*tau/18;
    m.beam(radial(a,1.26,2.02),radial(a,.78,10.82),.036,cyan,lit);
  }
  gallery(m,11.65,1.86,2.57,40);
  for(const [y,r] of [[10.6,1.44],[11.6,2.08],[12.48,1.97],[13.36,1.98],[14.23,2.12],[14.68,1.36]])cornice(m,y,r,.127,pearl);
  // Maintenance catwalk below the drum. Join the existing outer rim to
  // the concrete shaft and give each radial strut its own bearing.
  m.lathe(0,0,[[10.424,.745],[10.544,1.388],[10.648,1.338],[10.648,.745]],steel,0,32);
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    m.beam(radial(a,.776,10.065),radial(a,1.33,10.542),.043,pearl);
    m.beam(radial(a,1.376,10.627),radial(a,1.376,10.986),.019,steel);
    m.beam(radial(a,1.376,10.986),radial(a+tau/16,1.376,10.986),.021,steel);
    m.beam(radial(a,1.016,11.01),radial(a,2.006,11.564),.048,slate);
  }
  m.lathe(0,0,[[14.2,2.09],[14.6,1.32],[15.23,.73],[15.49,.48]],steel);
  aerial(m,15.46,23.68,.39);
}

export function busan(m:DistrictModel){
  plaza(m,5.9,false);
  m.lathe(0,0,[[-2.9,7.21],[-1.21,6.61],[-.52,6.39],[.12,5.83]],0x596549,5,48);
  for(let j=0;j<39;j++){
    const a=tau*j/39;
    if(Math.sin(a)<-.91)continue;
    m.tree(...radial(a,6.19,-.69),.68+.19*Math.cos(j*2.39));
  }
  for(let k=0;k<3;k++)cornice(m,.41+.22*k,1.71-.084*k,.062,brass);
  lookout(m,3.37,1.17);
  arcade(m,-2.55,2.18,3.68,1.94,.23,.9);
  steps(m,0,-3.37,2.33,.53,9);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    if(Math.sin(a)>-.7)m.tree(...radial(a,5.45,.23),.74+.26*Math.sin(i*13));
  }
  m.lathe(0,0,[[.24,1.68],[1.24,1.21],[2.19,.71],[8.31,.46],[9.4,.89],[9.83,1.47]],pearl,0,28);
  for(let j=0;j<12;j++){
    const a=tau*j/12;
    m.beam(radial(a,.731,2.13),radial(a,.479,8.34),.031,j%2?steel:amber,j%2?0:lit);
    m.beam(radial(a,.49,8.39),radial(a,1.48,9.84),.037,steel);
  }
  gallery(m,9.85,1.44,1.23,32);
  cornice(m,10.41,1.57,.052,pearl);
  // Flared octagonal eaves and upturned tips above the harbour lookout.
  m.lathe(0,0,[[11.11,1.78,.19],[11.32,1.33,.09],[11.54,.81],[11.74,.32],[12,.042]],0x345364,2,8,5);
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    m.beam(radial(a,1.78,11.3),radial(a,.33,11.74),.032,brass);
    m.lamp(...radial(a,1.78,11.29),.054);
  }
}
