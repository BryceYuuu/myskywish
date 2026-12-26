import {DistrictModel,signs,ivory,slate,wood,tau} from '../district-kit';
import letters from './signs.json';

export const granite=0xb6a690, bronze=0x5c6b58, dark=0x3e2b23, pale=0xecdabb, saffron=0xe5ab56;
type Letter=keyof typeof letters;

// Flat gold inlay from the OFL Ma Shan Zheng font, as for the river signs.
// The JSON contains only the twenty-two outlines used on these buildings.
export function sign(m:DistrictModel,words:Letter[],x:number,y:number,z:number,em:number){
  const w=em*(words.length*1.18+.74),h=em*1.41;
  m.box(x,y-h*.5,z,w,h,.079,0xaf844b,14);
  m.box(x,y-h*.5+.016,z+.042,w-.034,h-.032,.021,0x261e20);
  words.forEach((char,j)=>{
    const {xy,indices}=letters[char],base=m.xyz.length/3;
    const dx=(j-(words.length-1)*.5)*em*1.18;
    for(let i=0;i<xy.length;i+=2)
      m.point([x+dx+xy[i]*.001*em,y+xy[i+1]*.001*em,z+.059],0xffdb89,17);
    for(const i of indices)m.ids.push(base+i);
  });
}

export function stair(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,n:number,d:number){
  for(let j=0;j<n;j++){
    const a=z+d*(j+.5),b=h*(1-j/n);
    m.box(x,y-.019,a,w,b+.019,d+.003,granite,14);
    m.box(x,y+b-.026,a+d*.47,w+.018,.026,.027,pale);
  }
  for(const s of signs){
    const a=x+s*w*.506;
    m.beam([a,y+h+.059,z],[a,y+.073,z+n*d],.054,pale);
    for(const j of [0,n]){
      m.box(a,y,z+j*d,.129,h*(1-j/n)+.229,.129,granite,14);
      m.orb(a,y+h*(1-j/n)+.228,z+j*d,.066,.072,pale,0,6,3);
    }
  }
}

export function stoneLamp(m:DistrictModel,x:number,y:number,z:number){
  m.lathe(x,z,[[y,.158],[y+.051,.16],[y+.13,.083],[y+.384,.071],[y+.458,.169],[y+.484,.171]],granite,14,6);
  m.lamp(x,y+.572,z,.085);
  for(const s of signs)for(const t of signs)m.box(x+s*.086,y+.477,z+t*.086,.025,.2,.025,bronze);
  m.lathe(x,z,[[y+.666,.201],[y+.688,.209],[y+.811,.056],[y+.834,.071],[y+.911,0]],slate,2,6);
}

export function burner(m:DistrictModel,x:number,y:number,z:number){
  m.lathe(x,z,[[y,.411],[y+.058,.398],[y+.104,.358],[y+.104,0]],granite,14,8);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    m.beam([x+.228*Math.cos(a),y+.096,z+.228*Math.sin(a)],
      [x+.183*Math.cos(a),y+.316,z+.183*Math.sin(a)],.044,bronze,0,.064);
  }
  m.lathe(x,z,[[y+.222,.146],[y+.32,.291],[y+.43,.302],[y+.515,.267],[y+.551,.322],[y+.594,.319],[y+.594,0]],bronze,19,12);
  m.lathe(x,z,[[y+.419,.307],[y+.45,.302]],saffron,17,12);
  for(const s of signs){
    const a=x+s*.401;
    m.beam([x+s*.282,y+.416,z],[a,y+.553,z],.035,bronze);
    m.beam([a,y+.533,z],[a,y+.709,z],.032,bronze);
    m.beam([a,y+.708,z],[x+s*.321,y+.69,z],.033,saffron);
  }
  for(const i of [-1,0,1]){
    m.beam([x+i*.041,y+.58,z],[x+i*.081,y+.849,z],.011,wood);
    m.orb(x+i*.081,y+.849,z,.014,.014,0xe46639,10,5,2);
  }
}

export function hangingLight(m:DistrictModel,x:number,y:number,z:number,r=.082){
  m.beam([x,y+.091,z],[x,y+.27,z],.009,dark);
  m.orb(x,y,z,r,r*1.19,0xd84c28,0,8,4);
  m.lathe(x,z,[[y-.76*r,.81*r],[y-.18*r,1.05*r],[y+.23*r,1.04*r],[y+.76*r,.8*r]],0xef5627,10,8);
  for(const s of signs)m.box(x,y+1.08*s*r,z,r*.77,.029,r*.77,saffron,17);
  m.beam([x,y-1.19*r,z],[x,y-2.12*r,z],.012,0xc6301d);
  m.bulbs.push(x,y,z);
}

export function bed(m:DistrictModel,x:number,y:number,z:number,w:number,d:number){
  m.box(x,y-.014,z,w,.113,d,granite,14);
  m.box(x,y+.098,z,w-.109,.047,d-.109,0x4a6543);
  for(let i=0;i<5;i++){
    const u=x+w*(i-2)*.16,v=z+.183*d*Math.sin(i*7);
    m.orb(u,y+.146,v,Math.min(.167,d*.34),.129+.045*Math.sin(i*4),0x416943,0,7,3);
    m.orb(u+.053,y+.238,v+.067,.057,.067,i%2?0xb33839:ivory,0,6,2);
  }
}
