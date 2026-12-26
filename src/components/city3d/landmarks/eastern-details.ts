import {DistrictModel,signs,tau,type V} from './district-kit';
import {brass,steel,trace} from './places';
import {walkers} from './street-life';

type Face=(x:number,y:number,d:number)=>V;
const side=(a:number):Face=>(x,y,d)=>[x*Math.cos(a)+d*Math.sin(a),y,d*Math.cos(a)-x*Math.sin(a)];

export function harbourFin(a:number,t:number):V{
  const r=2.76*(1-.046*Math.cos(4*a))*(1-.14*t);
  const h=1.23+2.12*Math.abs(Math.sin(a*2))**1.55;
  return [r*Math.cos(a),38.28+t*h,.85*r*Math.sin(a)];
}

export function exchangeCrown(m:DistrictModel,point:(t:number,a:number)=>V){
  // Recess the plant screen behind the forty existing fins. The curved crown
  // remains open above this service enclosure and the tips retain their profile.
  const ring=(v:number):V[]=>Array.from({length:80},(_,i)=>{
    const [x,y,z]=harbourFin(tau*i/80,v);
    return [x*.958,y,z*.958];
  });
  m.surface([ring(0),ring(.54),ring(.89)],0x4b7186,27);
  trace(m,ring(.89),.033,0xdaebeb,22);
  for(let i=0;i<40;i++){
    const a=tau*i/40;
    const [x,y,z]=harbourFin(a,1);
    m.beam([x,y,z],[x*.79,y-.21,z*.79],.058,steel);
    m.beam([x*.79,y-.21,z*.79],[x*.8,39.21,z*.8],.04,0x435671);
    if(i%10===5)m.orb(x,y+.044,z,.075,.087,0xd85b37,28);
  }
  for(const t of [.24,.49,.73]){
    const belt=(v:number)=>Array.from({length:40},(_,i):V=>{
      const [x,y,z]=point(v,i*tau/40);
      return [x*1.019,y,z*1.019];
    });
    m.surface([belt(t-.023),belt(t-.003)],0x213748,27);
    trace(m,belt(t-.024),.054,steel,19);
  }
  // Splayed steel struts below the glazed entrance and a rooftop garden.
  for(let i=-5;i<=5;i++){
    const z=i*.471;
    m.beam([5.44,1.56,z],[7.13,1.323,z],.036,steel,22);
    if(i<5)m.surface([[[5.44,1.56,z],[7.13,1.323,z]],[[5.44,1.56,z+.47],[7.13,1.323,z+.47]]],0x578594,6,false);
    if(i%2===0)for(const s of signs)m.beam([6.37,.24,z],[6.96,1.33,z+.334*s],.052,0xc5ccd3,22);
  }
  m.box(6.54,.038,0,1.94,.204,5.27,0xaca69a,8);
  m.box(7.144,1.278,0,.094,.065,4.76,0xe1d296,10);
  for(const s of signs){
    m.box(s*4.55,1.768,0,.81,.112,6.76,0x778a67);
    for(let j=-3;j<=3;j++)m.tree(s*4.636,1.87,j*.995,.256+.074*Math.cos(j*2));
  }
  walkers(m,.244,[[6.9,.716,0x7c534a],[6.82,.61,0x3a4859],[6.66,-1.14,0x445055]]);
}

export function bambooClouds(m:DistrictModel){
  // Four façades, eight inverse tapers. A small folded scroll wraps each
  // joint. Its paired spirals have a common stem, like the silver ruyi.
  for(let j=0;j<4;j++){
    const at=side(j*tau/4);
    for(let tier=0;tier<8;tier++){
      const y=14.82+tier*3.6;
      for(const s of signs){
        const knot:V[]=[];
        for(let i=0;i<=14;i++){
          const a=-Math.PI*.72+i*.413,r=.347-.0149*i;
          knot.push(at(s*(.386+r*Math.cos(a)),y-.528+r*Math.sin(a),2.964));
        }
        // A continuous silver ribbon shares each joint across adjacent turns.
        m.surface(knot.map(([x,y,z]):V[]=>[[x,y-.041,z],[x,y+.041,z]]),0xb7c9c3,19,false);
        m.beam(at(0,y-.975,2.95),knot[0],.054,0xcbc095,19);
        m.beam(at(s*2.31,y-.091,2.92),at(s*2.46,y+.318,2.97),.087,0x497976,15,.044);
        m.beam(at(s*2.46,y+.318,2.97),at(s*2.63,y+.356,2.99),.043,brass,10);
        m.beam(at(s*.27,y-.1,2.87),at(s*.35,y-.296,2.969),.032,steel);
      }
      m.beam(at(0,y-.57,2.962),at(0,y-1.135,2.962),.058,steel,22);
      m.beam(at(-2.25,y-.204,2.913),at(2.25,y-.204,2.913),.044,0x65c7b0,27);
    }
    // Round coin with a square piercing at the waist of the tower.
    const coin=(r:number):V[]=>Array.from({length:32},(_,i)=>{
      const a=i*tau/32,d=r||.284/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
      return at(Math.cos(a)*d,10.91+d*Math.sin(a),2.96);
    });
    m.surface([coin(1.13),coin(0)],0x7b6745,19);
    for(const r of [0,.99,1.15])trace(m,coin(r),.056,brass,10);
    for(const s of signs)m.beam(at(s*.33,10.18,2.442),at(s*.33,10.355,2.966),.111,0x38675a);
  }
  // Sloping glass lanterns over the mall, with paired bronze ribs.
  for(const s of signs){
    for(let i=-4;i<=4;i++){
      const z=i*.861;
      m.beam([s*4.06,2.571,z],[s*4.93,3.29,z],.044,0x588580,15);
      m.beam([s*4.93,3.29,z],[s*5.81,2.571,z],.044,0x588580,15);
    }
    m.surface([-3.44,3.44].map((z):V[]=>[[s*4.06,2.556,z],[s*4.93,3.278,z],[s*5.81,2.556,z]]),0x265d63,6,false);
    for(const z of [-3.45,3.45])m.surface([[[s*4.06,2.56,z],[s*5.81,2.56,z]],[[s*4.93,3.278,z],[s*4.93,3.278,z]]],0x375861,6,false);
  }
  walkers(m,.24,[[5.545,5.54,0x9a6751],[5.69,5.631,0x737676],[-1.27,5.86,0x606877]]);
}

export function gulouSteps(m:DistrictModel){
  // A deep reveal alongside the glazed vertical spine. The east fins step
  // down with the penthouse and conceal the equipment behind a ventilated veil.
  for(let j=0;j<9;j++){
    const x=-3.004+j*.398,y=39.05-.156*j;
    m.box(x,31.06,-3.846,.107,y-31.06,.376,steel,22);
    if(j!==8)m.box(x+.199,31.05,-3.747,.352,y-31.272,.191,0x35475c,27);
  }
  for(let j=0;j<=8;j++)m.box(-1.44,31.24+j*.733,-3.986,3.31,.054,.108,0x919fa9,19);
  // Folded blade on the northeast corner. Ground floor sits on the retail terrace.
  {
    const flank=(o:number):V[]=>[[3.69+o,2.48,-4.202+o],[3.47+o,24.99,-4.012+o],[2.783+o,31.78,-3.452+o]];
    m.surface([flank(-.31),flank(.31)],0x28465e,16,false);
    trace(m,flank(-.31),.088,0xd3b087,19,false);
    trace(m,flank(.31),.051,0xf2d888,28,false);
  }
  const curve=(r:number,y:number):V[]=>Array.from({length:25},(_,i)=>{
    const a=-2.267+i*.103;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  });
  for(let i=0;i<4;i++){
    const y=.25+i*.632,r=7.97-i*.283;
    m.surface([curve(r,y),curve(r,y+.631)],0x364853,6,false);
    m.surface([curve(r+.094,y+.63),curve(r+.094,y+.722),curve(3.684,y+.722)],0xada193,14,false);
    trace(m,curve(r+.133,y+.596),.047,i%2?brass:steel,i%2?10:19,false);
    for(let j=0;j<=24;j++){
      const a=-2.267+j*.103;
      m.box(r*Math.cos(a),y,r*Math.sin(a),.1,.644,.118,0x968573,19);
    }
    for(const j of [0,24]){
      const a=-2.267+j*.103;
      m.surface([y,y+.631].map((h):V[]=>[curve(r,h)[j],[3.36*Math.cos(a),h,3.36*Math.sin(a)]]),0x686259,16,false);
    }
  }
  for(let j=0;j<8;j++)m.box(.22,.244+.04*j,-8.864+.113*j,2.663,.046,.141,0xbfa789,5);
  for(let i=0;i<8;i++)m.tree(6.39*Math.cos(-1.54+.195*i),2.875,6.39*Math.sin(-1.54+.195*i),.31+.093*Math.cos(i));
  walkers(m,.247,[[-1.66,-8.41,0x694447],[1.7,-8.06,0x564076],[2.123,-8.359,0x304457]]);
}

export function changanCorners(m:DistrictModel){
  for(let j=0;j<4;j++){
    const at=side(j*tau/4);
    // Roof lanterns hang from the eave, with just the silk and tassel free to swing.
    for(const s of signs)for(const tier of [0,1]){
      const x=s*(2.91-.407*tier),z=3.056-.397*tier,y=3.635+1.39*tier;
      const [u,,v]=at(x,y,z);
      m.beam([u,y,v],[u,y-.22,v],.016,0x6f3b28);
      m.lathe(u,v,[[y-.203,.069],[y-.248,.129],[y-.438,.127],[y-.51,.071]],0xc94725,27,12);
      m.lathe(u,v,[[y-.511,.079],[y-.544,.045],[y-.668,.037]],brass,28,8);
    }
    for(const s of signs){
      for(let i=0;i<5;i++){
        const u=s*(.94+i*.448);
        m.beam(at(u,2.018,3.021),at(u,2.171,3.094),.063,0x817057,5);
        m.beam(at(u-.132,2.17,3.099),at(u+.132,2.17,3.099),.038,0xb3a383,14);
      }
    }
    for(let i=-3;i<=3;i++){
      const x=i*.657;
      for(let level=0;level<3;level++){
        const d=.105+.072*level,y=3.077+level*.096;
        m.beam(at(x-d,y,2.66+level*.065),at(x+d,y,2.66+level*.065),.047,level===1?0x3b7063:0x982e1b);
        for(const s of signs)m.beam(at(x+.71*s*d,y,2.54),at(x+s*d,y+.056,2.847),.034,0xc9853f,20);
      }
    }
    // Carved timber lozenges, coloured fascia and miniature ridge animals.
    for(let level=0;level<2;level++){
      const y=3.169+level*1.39,d=2.535-.432*level;
      for(let k=-3;k<=3;k++){
        const x=k*(.622-.096*level);
        const diamond=[at(x-.219,y,d),at(x,y+.082,d),at(x+.219,y,d),at(x,y-.082,d)];
        trace(m,diamond,.018,brass,20);
        m.surface([diamond,diamond.map(()=>at(x,y,d+.026))],0x37767b,15);
      }
      for(const s of signs)for(let i=0;i<4;i++){
        const a=(3.039-.411*level-i*.174)*s;
        const [u,,v]=at(a,y,Math.abs(a));
        const b=y+.561-i*.019;
        m.lathe(u,v,[[b-.13,.061],[b+.027,.054],[b+.063,.024],[b+.102,.035],[b+.149,0]],0xc99147,20,6);
      }
    }
    // Glazed parapet posts and a covered pedestrian underpass entrance outside each lane.
    for(const s of signs){
      const x=s*6.18;
      m.surface([10.47,11.77].map((z):V[]=>[at(x-.843,.244,z),at(x-.843,.766,z),at(x,.924,z),at(x+.843,.766,z),at(x+.843,.244,z)]),0x4e786e,6,false);
      for(let i=0;i<=4;i++){
        const z=10.47+i*.325;
        trace(m,[at(x-.843,.231,z),at(x-.843,.766,z),at(x,.924,z),at(x+.843,.766,z),at(x+.843,.231,z)],.027,0x6e6552,19,false);
      }
      m.surface([10.43,11.805].map((z):V[]=>[at(x-.923,-.64,z),at(x-.923,.244,z),at(x+.923,.244,z),at(x+.923,-.64,z)]),0x948c7f,8,false);
    }
  }
  walkers(m,2.226,[[1.25,2.995,0x29313e],[1.393,2.93,0xb14c3d],[-1.54,2.899,0x577493]]);
}
