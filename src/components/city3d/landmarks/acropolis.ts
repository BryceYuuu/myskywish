import {DistrictModel,signs,tau,type V} from './district-kit';
import {walkers} from './street-life';
import {trace} from './places';
import {pediment} from './city-arches';
import {cityHash} from '../city-data';

const marble=0xead5b2, worn=0xc7af8a, core=0xb29876;

// The long axis runs towards the eastern porch. Drums have a slight entasis,
// with an abacus above each echinus and narrow grooves cut into the silhouette.
function doric(m:DistrictModel,x:number,z:number,height:number,seed:number){
  const complete=height===1;
  const drum=(y:number,r:number):V[]=>Array.from({length:40},(_,i)=>{
    const a=tau*i/40,d=r*(i%2?.938:1);
    return [x+d*Math.cos(a),.43+y,z+d*Math.sin(a)];
  });
  m.surface([drum(0,.099),drum(height*.36,.096),drum(height*.93,.077)],
    [0xe9d4b2,0xdbc39d,0xf1dfc0,0xe2c7a5][seed%4],27);
  if(!complete){m.lathe(x,z,[[.43+height*.92,.078],[.43+height*.94,0]],worn);return}
  m.lathe(x,z,[[1.35,.076],[1.37,.091],[1.385,.086],[1.42,.122]],marble,14,12);
  m.box(x,1.42,z,.234,.041,.234,marble);
}

function caryatids(m:DistrictModel){
  const x=4.15,z=-2.63;
  m.box(x,-.64,z,1.38,1.06,2.52,worn,5);
  m.box(x,.42,z,1.18,.79,2.23,marble,5);
  m.box(x,1.21,z,1.38,.091,2.49,worn,14);
  pediment(m,x,z+1.27,1.3,1.39,.21,2.52,marble);
  for(let i=0;i<6;i++){
    const u=x-.59+i*.236;
    m.lathe(u,z+1.26,[[.42,.068],[.51,.052],[1.16,.04],[1.21,.074]],marble,14);
  }
  // South porch, four figures on the front, two returns.
  m.box(3.32,.23,z-.39,.67,.43,.91,core,5);
  for(const [u,v] of [[3.1,-.75],[3.1,-.51],[3.1,-.27],[3.1,-.03],[3.39,-.75],[3.39,-.03]]){
    m.lathe(u,z+v,[[.66,.077],[.86,.049],[.94,.054],[1,.039],[1.065,.071],[1.09,.032],[1.16,.045],[1.19,.08]],marble,14);
  }
  m.box(3.315,1.18,z-.39,.69,.12,1.01,marble,5);
}

export function acropolis(m:DistrictModel){
  // Tie the exposed south escarpment into the sloping DEM, avoiding a flat plinth.
  const rim=(e:number,t:number):V[]=>Array.from({length:58},(_,i)=>{
    const a=i*tau/58, r=1+.047*Math.sin(5*a)+.054*cityHash(i);
    const x=.94+Math.cos(a)*4.61*r*t,z=-.91+Math.sin(a)*8.29*r*t;
    return [x,e+(e<0?.48:.066)*cityHash(i+31),z];
  });
  m.surface([rim(-6.12,1.41),rim(-1.14,1.04),rim(-.38,1),rim(.155,.97)],0xa99884,30);
  m.surface([rim(.155,.97),rim(.18,.63),rim(.16,0)],0xd1be9f,29);
  for(let i=0;i<4;i++)m.box(0,.135+i*.073,0,3.46-.106*i,.076,7.28-.1*i,i%2?worn:marble,5);
  // Eight columns across by seventeen deep. The lost central bays expose the cella.
  for(const s of signs){
    for(let i=0;i<8;i++)doric(m,(i-3.5)*.405,s*3.294,1,i+2);
    for(let i=1;i<16;i++)doric(m,s*1.4175,(i-8)*.41175,
      (s<0?[6,7,8,9]:[7,8]).includes(i)?.14+.46*cityHash(i):1,i);
    for(const [y,h,w] of [[1.46,.127,.242],[1.587,.125,.22],[1.71,.05,.31]]){
      m.box(0,y,s*3.294,2.835+w,h,w,y===1.587?worn:marble,14);
      for(const side of signs){
        const bays=side<0?(s<0?5:6):6;
        m.box(side*1.4175,y,s*(3.17-bays*.205875),w,h,bays*.41175,y===1.587?worn:marble,14);
      }
    }
    for(let j=-7;j<=7;j++)m.box(j*.2025,1.588,s*3.41,.081,.12,.027,0xe8cfac,14);
    for(const e of signs){
      const a:V=[e*1.53,1.78,s*3.31],b:V=[e*(s>0?.72:.13),s>0?1.955:2.07,s*3.31];
      m.beam(a,b,.042,marble);
      m.surface([[a,b],[[a[0],1.75,a[2]],[b[0],1.75,b[2]]]],worn,5,false);
      for(let j=0;j<10;j++){
        m.box(e*1.54,1.59,s*(3.24-.206*j),.03,.12,.084,marble);
        m.box(e*.88,.43,s*(2.08-.215*j),.168,.17+Math.pow(1-j/11,1.24)*.92,.221,
          j%3?worn:core,5);
      }
    }
    for(let j=0;j<6;j++)m.lathe((j-2.5)*.36,s*2.65,[[.43,.074],[1.39,.062],[1.44,.109]],worn,14);
    m.box(0,1.44,s*2.65,2.02,.15,.2,worn,5);
    for(const j of signs)m.box(j*.64,.43,s*1.96,.61,1.12,.16,marble,5);
    m.box(0,1.42,s*1.96,1.78,.17,.18,worn,14);
    for(let j=0;j<6;j++)m.orb(s*1.95,.23,(j-2.5)*.94,.028,.036,0xffd892,1);
  }
  caryatids(m);
  walkers(m,.213,[[-.615,3.96,0x58546b],[-.543,4.015,0x963b32],[1.021,4.25,0x435767],[1.23,4.32,0xd5bc98],[-2.17,1.49,0x6e8e99]]);
  // Excavated foundations, stone drums and ropes along the public route.
  for(let i=0;i<96;i++){
    const x=(i%3?-1:1)*(1.88+cityHash(i+32)*1.13),z=cityHash(i+47)*10.5-5.63;
    if(x>2.7&&z<0)continue;
    m.box(x,.112,z,.12+.22*cityHash(i+14),.126+.16*cityHash(i+8),.184,i%3?core:worn,5);
  }
  for(const s of signs){
    const rope:V[]=[];
    for(let i=0;i<14;i++){
      const p:V=[1.75*s,.366,-3.58+i*.555];
      m.beam([p[0],.168,p[2]],p,.011,0x554840);
      rope.push(p);
    }
    trace(m,rope,.005,0x675643,0,false);
  }
  // Blue and white ensign, fly edge pinned only at the mast in the vertex shader.
  m.lathe(1.82,5.94,[[.17,.62],[.42,.59],[.43,0]],worn,5,18);
  m.beam([1.82,.43,5.94],[1.82,2.09,5.94],.018,marble);
  for(let i=0;i<9;i++){
    const row=(y:number):V[]=>Array.from({length:21},(_,j)=>[1.82+.04*j,y,5.94]);
    m.surface([row(2.05-i*.05),row(2-i*.05)],i%2?0xfffdf1:0x2563a4,28,false);
  }
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=1.82+.05*j,y=2.05-.05*i;
    m.surface([[[x,y,5.946],[x+.05,y,5.946]],[[x,y-.05,5.946],[x+.05,y-.05,5.946]]],i===2||j===2?0xfffdf1:0x2563a4,28,false);
  }
  for(let i=0;i<43;i++){
    const a=i*.13-2.63;
    const x=.94+4.87*Math.cos(a),z=-.91+8.52*Math.sin(a);
    const r=.29+cityHash(i+1)*.65;
    m.orb(x,-.61-.67*cityHash(i),z,r,r+.35,0x938371,30,5,3);
    if(i%3===0)m.tree(x,-.79,z,.28+cityHash(i+3)*.49);
  }
}
