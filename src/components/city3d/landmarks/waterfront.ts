import {DistrictModel, signs, tau, ivory, wood, slate, type V} from './district-kit';
import {gallery} from './heritage';
import {steel, ice, stone, brass, trace, steps} from './places';

const enamel=0xf1f3ef, blue=0x284d67, red=0xb23c26;

function promenade(m:DistrictModel,rx:number,rz:number,top:number){
  const loop=(y:number,k:number)=>Array.from({length:72},(_,i):V=>
    [Math.cos(i*tau/72)*rx*k,y,Math.sin(i*tau/72)*rz*k]);
  m.surface([loop(-1.5,1.08),loop(top,1),loop(top,0)],stone,8);
  trace(m,loop(top-.09,1.003),.052,brass,10);
  for(const [i,[x,y,z]] of loop(top,.95).entries()){
    if(i%3===0)m.lamp(x,y+.12,z,.068);
    if(i>=38 && i<=69 && i%2===0)m.tree(x*.96,y,z*.96,.51+.43*Math.sin(i)**2);
  }
}

// Separate convex shell leaves curve around each glazed foyer. The inner
// semicircle is recessed to keep the opening legible from either side.
export function shells(m:DistrictModel){
  promenade(m,16.6,8.6,1.12);
  for(const [x,z,r,lean] of [[-4.9,-.6,5.5,-.13],[5.83,1.2,3.67,.19]]){
    const p=(angle:number,t:number,s:number):V=>{
      const v=t*Math.sin(angle);
      const a=r*t*Math.cos(angle)*(.94+.19*v),h=r*(.74+v);
      const b=r*(.068+.445*(1-t*t)*(.91-.29*v))*s;
      return [x+a*Math.cos(lean)+b*Math.sin(lean),1.16+h,z-a*Math.sin(lean)+b*Math.cos(lean)];
    };
    const arc=(t:number,s:number)=>Array.from({length:65},(_,i)=>p(i*tau/64,t,s));
    m.surface([arc(1,-1),arc(1,1)],0x122e47,16);
    for(const s of signs){
      const levels=Array.from({length:10},(_,j)=>arc(j/9,s));
      m.surface(levels,enamel,22,false);
      for(let j=0;j<64;j++){
        const a=j*tau/64;
        const edge=Math.sin(a);
        if(edge>-.57){
          // Fan each seam from the foot. A folded strip shares its vertices
          // along the curve, and has no hidden back face inside the shell.
          const rib=Array.from({length:15},(_,k):V[]=>{
            const t=k/14;
            const dx=t*Math.cos(a),dy=-.68+(edge+.68)*t;
            const [px,py,pz]=p(Math.atan2(dy,dx),Math.hypot(dx,dy),s);
            const width=j%3 ? .021 : .038;
            const u=(edge+.68)*width,v=-Math.cos(a)*width;
            return [[px-u,py-v,pz],[px,py,pz+s*width*1.36],[px+u,py+v,pz]];
          });
          m.surface(rib,j%3?steel:enamel,j%6===0?17:0,false);
        }
        if(s===1)m.beam(p(a,1,-1),p(a,1,1),.039,enamel);
      }
      for(const k of [.97,1])trace(m,arc(k,s),.028,k===1?ivory:ice,k===1?10:17,false);
    }
    m.box(x,1.12,z,2*r,.81,.94*r,blue,16);
    for(const s of signs){
      for(let i=-7;i<=7;i++)m.box(x+i*r/7,1.13,z+s*r*.471,.065,.93,.13,ivory);
      m.box(x,1.95,z+s*r*.48,r*2.1,.095,.52,ivory,17);
    }
    steps(m,x,z+r*.5+1.32,4.8,1.32,9,.15);
  }
  // The map's low resolution sea grid omits the narrow approach to Yeli Island.
  const path=(t:number):V=>[-12-61*t,1.03,-3-35*t+5*Math.sin(t*3.14)];
  for(let i=0;i<26;i++){
    const a=path(i/26),b=path((i+1)/26);
    m.box(a[0],-1.1,a[2],.36,2,1.18,stone,5);
    m.surface([a,b].map(([x,y,z]):V[]=>[[x,y,z-1],[x,y,z+1],[x,y-.31,z+1],[x,y-.31,z-1]]),stone,8);
    for(const s of signs)m.beam([a[0],1.17,a[2]+s],[b[0],1.17,b[2]+s],.037,ivory,10);
  }
}

// Both large bridges use a longitudinal deck. Matching lane and edge coordinates
// keep the running lights on the roadway, including the descending approaches.
function roadway(m:DistrictModel,length:number,w:number,h:number,flat:number){
  const level=(z:number)=>h-(h-.11)*Math.max(0,(Math.abs(z)-flat)/(length-flat));
  for(const [a,b] of [[-length,-flat],[-flat,flat],[flat,length]]){
    const y=level(a),v=level(b);
    m.surface([a,b].map((z):V[]=>[[-w,level(z),z],[w,level(z),z],[w,level(z)-.32,z],[-w,level(z)-.32,z]]),slate);
    for(const s of signs){
      const edge=s*w;
      m.beam([edge,y-.086,a],[edge,v-.086,b],.074,ivory,10);
      m.beam([edge,y+.18,a],[edge,v+.18,b],.026,steel);
      for(const k of [.09,.55])m.beam([edge*k,y+.016,a],[edge*k,v+.016,b],.017,ivory);
      m.beam([edge*.34,y+.054,a],[edge*.34,v+.054,b],.032,red,s<0?13:12);
    }
  }
  for(let i=-Math.floor(length);i<=length;i++)for(const s of signs){
    const x=w*s,y=level(i);
    m.box(x,y,i,.043,.2,.049,steel);
    if(i%4===0){
      m.beam([x,y,i],[x,y+.74,i],.039,steel);
      m.lamp(x,y+.75,i,.079);
    }
  }
}

export function century(m:DistrictModel){
  roadway(m,36,1.65,2.16,24);
  for(const side of signs){
    const z=side*12.6;
    m.box(0,-1.1,z,5,1.62,2.7,stone,5);
    for(const s of signs){
      const x=1.98*s;
      m.beam([x,.45,z],[x,3.3,z],.28,ivory);
      m.beam([x,3.3,z],[s*.92,12.1,z],.25,enamel,0,.155);
      m.beam([x+s*.26,3.3,z],[s*1.08,12.1,z],.047,ice,17);
      for(const d of signs)for(let i=1;i<=14;i++){
        const y=6.93+i*.35;
        m.beam([s*(2.39-.121*y),y,z],[s*1.61,2.17,z+d*i*.871],.027,enamel,i%3===0?17:0);
      }
      m.lamp(.93*s,12.21,z,.106);
      for(const k of [25,30,34])m.box(s,-1,side*k,.32,2.91-(k-25)*.155,.81,ivory,5);
    }
    for(const y of [5.21,10.47,11.77])m.box(0,y,z,4.59-.218*y,.25,.37,enamel,17);
  }
}

// Five steel through-truss spans with arched upper chords and transverse bracing.
export function ironBridge(m:DistrictModel){
  roadway(m,13.8,.72,1.04,11.35);
  for(let i=0;i<=5;i++){
    const z=-11.35+i*4.54;
    m.box(0,-.72,z,2.08,1.53,.52,stone,14);
    m.box(0,.57,z,2.23,.17,.66,ivory);
    // Stepped cutwaters, bearing plates and exposed truss shoes.
    for(const s of signs){
      const x=s*.795;
      m.box(x,.74,z,.37,.11,.46,slate);
      for(const edge of signs){
        m.beam([x+.15*edge,.77,z],[x,1.16,z],.057,steel);
        m.box(x+.132*edge,.85,z,.064,.047,.39,brass);
      }
      m.surface([[-.12,.34],[.49,.284],[.56,.22]].map(([h,d]):V[]=>[
        [s*1.03,h,z-d],[s*(1.02+d),h,z],[s*1.03,h,z+d],
      ]),stone,14);
    }
    if(i===5)break;
    const point=(k:number,s:number):V=>[s*.795,1.93+.84*Math.sin(k*Math.PI/10),z+k*.454];
    for(let k=0;k<=10;k++){
      m.beam(point(k,-1),point(k,1),.032,steel);
      if(k<10)m.beam(point(k,-1),point(k+1,1),.024,steel);
      for(const s of signs){
        const a=point(k,s),b=point(k+1,s);
        m.box(a[0]+s*.045,a[1]-.092,a[2],.051,.158,.176,0x52646d);
        for(const dz of signs)m.box(a[0]+s*.076,a[1]-.041,a[2]+dz*.046,.019,.034,.037,steel);
        m.beam([a[0],1,a[2]],a,.038,steel);
        if(k<10){
          m.beam(a,b,.063,0x6f8b93);
          m.beam([a[0],a[1]+.078,a[2]],[b[0],b[1]+.078,b[2]],.027,brass,10);
          m.beam([a[0],1.04,a[2]],b,.036,ivory);
          m.beam(a,[b[0],1.04,b[2]],.023,steel);
          // A gusset clamps the two diagonal ties at their actual crossing.
          const t=(a[1]-1.04)/(a[1]+b[1]-2.08);
          const y=1.04+(b[1]-1.04)*t,z0=a[2]+t*(b[2]-a[2]);
          m.box(a[0]+s*.037,y-.077,z0,.036,.154,.102,0x52646d);
        }
      }
    }
  }
}

export function qingming(m:DistrictModel){
  m.bridge(0,3.41,.57,.34,1.35);
  for(const s of signs){
    m.box(s*4.17,-1.6,0,4.9,1.97,18.12,stone,14);
    for(let i=0;i<3;i++)m.box(s*(1.43+i*.103),-.21,.03,.24,.25+i*.13,17.98,stone,5);
    for(let j=-3;j<=3;j++){
      if(!j)continue;
      const z=j*2.54,h=1.56+.52*Math.cos(3*j+s)**2;
      const x=s*4.52;
      m.box(x,.37,z,3.48,h,2.44,0xebe1ca,5);
      for(let k=-2;k<=2;k++)m.box(x-s*1.82,.42,z+.55*k,.084,h-.14,.068,wood);
      for(const v of [.64,1.08,1.46])m.box(x-s*1.81,v,z,.051,.057,2.35,wood);
      m.box(x-s*1.75,.59,z,.092,h-.72,2.26,wood,3);
      m.roof(x,.34+h,z,4.13,2.85,.89,slate,.39);
      m.box(s*2.5,1.32,z,.78,.09,2.52,wood);
      m.box(s*2.49,.36,z-1.12,.122,1.36,.13,wood);
      m.lamp(s*2.19,1.21,z,.111);
      for(const d of signs)m.box(s*1.77,.3,z+d*.68,.099,.31,.09,stone);
    }
    m.tree(s*3.49,.32,s*1.31,.91);
    for(let j=-8;j<=8;j++)m.lamp(s*1.68,.27,j,.049);
  }
}

export function chaoran(m:DistrictModel){
  promenade(m,9,7.6,.61);
  m.box(0,.53,0,7.38,.52,5.63,stone,14);
  steps(m,0,4.38,2.95,1.06,10,.17);
  for(let i=0;i<4;i++){
    const y=1.03+i*1.42,w=5.75-i*.74,d=w*.71;
    m.box(0,y,0,w,1.45,d,red,3);
    gallery(m,0,y,0,w,d,1.17,6);
    m.roof(0,y+1.12,0,w+1.93,d+1.88,i===3?1.44:.84,0x766048,.57,12);
  }
  m.crest(0,7.73,0,2.54,.91,brass);
  for(const s of signs){
    m.hall(s*5.27,.61,0,2.52,2.46,1.12,slate,red);
    m.tree(s*6.35,.6,-1.85,1.13);
    m.tree(s*5.96,.58,3.13,.98);
  }
}

export function centennial(m:DistrictModel){
  promenade(m,12,8,.44);
  // Curled leaves of the open book. Each course terminates in a separate bronze edge.
  for(const s of signs){
    const leaf=(t:number,z:number,y:number):V=>[s*t*7.42,.53+y+.34*t+2.86*t**4+.091*t*z,z];
    for(let j=0;j<4;j++){
      const rows=Array.from({length:37},(_,i)=>[leaf(i/36,-3.94,j*.102),leaf(i/36,3.94,j*.102)]);
      m.surface(rows,ivory,8,false);
      for(let k=0;k<2;k++)trace(m,rows.map(row=>row[k]),.041,brass,j===3?10:0,false);
    }
    // Bronze footprints are set into the curved stone pages, heel then toe.
    for(let i=1;i<=18;i++){
      const t=i/20, z=(i%2?.17:-.17)+.73;
      for(const [u,r,len] of [[0,.064,.006],[.012,.086,.009]]){
        m.surface([t+u-len,t+u+len].map(v=>[leaf(v,z-r,.312),leaf(v,z+r,.312)]),0x805330,19,false);
      }
    }
    for(const end of signs){
      const row=Array.from({length:37},(_,j)=>leaf(j/36,end*3.94,.3));
      m.surface([row,Array.from({length:37},(_,j)=>leaf(j/36,end*3.94,0))],0x997655,14,false);
    }
    // Seal the turned-up ends of all four stone sheets with stepped bronze fillets.
    for(let j=0;j<3;j++){
      const lip=(inset:number,y:number)=>signs.map(t=>leaf(1-inset,t*3.94,y+j*.102));
      m.surface([lip(0,0),lip(.002,.028),lip(.002,.086),lip(0,.102)],brass,19,false);
    }
    for(let j=0;j<11;j++){
      const x=s*(8.71+.54*Math.cos(j));
      m.lamp(x,.66,j-5,.11);
      if(j%2===0)m.tree(x+s,.4,j-5,.74);
    }
    for(let i=1;i<=22;i++){
      const p=leaf(i/24,-2.41,.34);
      m.orb(p[0],p[1],p[2]+.12*(i%2),.083,.041,0xad783a,19);
    }
  }
}
