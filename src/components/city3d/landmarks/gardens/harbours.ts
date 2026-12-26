import {signs,type V} from '../district-kit';
import {type Site,type Plan,ivory,basalt} from './site';
import {quay} from './shores';

// The colourful houses originally occupied a rectangle isolated by the coarse
// harbour mask. A working wharf reaches both the slopes and the shore road.
// The ferry crosses in front at local z = 7.9–8.8, clear of the two arms.
function keelung(s:Site){
  const {m}=s;
  const ochre=0xc38347,cedar=0x754839,indigo=0x305a76;
  quay(s,[[-19,1.35],[-16,.8],[-12,-.5],[-7.8,-.5]],2.84,.30,0xa49077);
  quay(s,[[7.8,-1.8],[13,-1.8],[16,-2.1],[19.7,-1.1]],2.95,.29,0xb4a186);
  quay(s,[[-13,-2.35],[-10,-4.9],[-7.65,-6.3],[.8,-6.3],[8.7,-6.3],[11.8,-3.1]],2.6,.275,0x9c917e);
  m.box(-.2,-1.2,-6.91,15.8,1.47,2.21,basalt,5);
  // Fish auction sheds with ridged metal roofs and striped awnings.
  for(let j=0;j<11;j++){
    const x=(j-5)*1.38,z=-6.99+.16*Math.sin(j*2.6),h=1.22+.43*Math.cos(j)**2;
    const tone=[0x548188,0xc47857,0xdabc82,ivory,0x99ac87][j%5];
    m.box(x,.27,z,1.29,h,1.53,tone,3);
    m.roof(x,h+.27,z,1.45,1.68,.41,j%3?indigo:0x89534a,.85,3);
    m.box(x,.41,z+.784,.98,.71,.044,0x34251e);
    m.box(x,1.21,z+.91,1.28,.063,.48,j%2?ochre:indigo,14);
    for(const side of signs){
      m.box(x+side*.451,.47,z+.825,.078,.61,.038,cedar);
      m.box(x+side*.24,.65,z+.823,.29,.247,.04,0xffc17b,1);
    }
  }
  for(const sign of signs){
    const x=sign*9.9,z=sign>0?-.48:1.02;
    m.box(x,-.98,z+1.15,1.55,1.19,2.81,0x745844,8);
    for(let k=0;k<6;k++)m.box(x,.214,z+.44*k,1.56,.048,.076,cedar);
    for(const side of signs)m.lathe(x+side*.66,z+2.36,[[-.83,.085],[.50,.085],[.52,0]],cedar,5,6);
    m.beam([x,.23,z+.35],[x,2.65,z+.35],.069,indigo);
    m.beam([x,2.53,z+.35],[x+sign*1.36,2.81,z+.35],.062,ochre);
    m.beam([x+sign*1.32,2.81,z+.35],[x+sign*1.32,1.33,z+.35],.014,cedar);
    m.lamp(x,2.68,z+.35,.095);
    for(let i=0;i<6;i++)s.tree(sign*(8.55+i*1.15),sign>0?-2.84:-1.36,.48+.27*s.rand(),'oak',.31);
  }
}

function ruyi(s:Site){
  const {m}=s;
  // Steps down to the curved boardwalk. Leave the northern launch fairway clear.
  const rim:Plan[]=[[-18.9,-10],[-16.6,-7.2],[-14.4,-3.57],[-10.9,-1.27],[-9,-1.26],[-9,-7.68],[-7.5,-9.84],[-2.78,-10.36],[3.8,-10.36],[8.3,-9.8],[10.13,-8.21],[10.5,-4.6],[12.45,-3.2],[15,-6.2],[15.35,-11.4],[16.51,-16.9],[16.7,-22]];
  quay(s,rim,1.36,.281,0xc6b497);
  for(let i=0;i<5;i++)m.box(1.5,.19-i*.041,-10.83-i*.162,7.37-i*.28,.093,.168,0x907962,5);
  for(let i=0;i<13;i++){
    const x=16.83+.51*Math.cos(.47*i),z=-6.4-1.08*i;
    s.tree(x,z,.69+.45*s.rand(),'poplar');
  }
  s.track([[-5.61,9.8],[-4.55,12.4],[-5.23,15.2],[-6.9,18.67],[-5.3,20.41],[-3.11,21.4],[2.15,20.1],[5,16.2],[5.67,9.8]],1.26,0xb38157);
  s.grove(62,-.2,17.8,4.25,4.65,.82,'oak');
  s.grove(24,-15.28,1.12,3.43,2.31,.98,'cedar');
  for(let i=0;i<14;i++)s.marker(-5.6+10.6*(i%2),10.5+1.24*Math.floor(i/2),.42);
  for(let i=0;i<9;i++)m.willow(-9.35,.28,-.5-i*.84,.62+.19*s.rand());
}

// A narrow double row of coconut palms at either landing of Century Bridge.
function haikou(s:Site){
  for(const side of signs)for(const bank of signs){
    const walk:Plan[]=[];
    for(let i=0;i<9;i++){
      const x=side*(2.35+.026*i*i),z=bank*(32+i*1.26);
      walk.push([x,z]);
      if(i%2===1)s.marker(x,z,.6);
      else s.palm(x+.8*side,z,1.75+s.rand()*.84);
    }
    s.track(walk,.82,0xd0af86,.144);
  }
}

function yeli(s:Site){
  // Match the existing curved access bridge. Extend the loop on the shell
  // side with a resting area and a line of sail-shaped shade cloths.
  const {m}=s;
  const path:Plan[]=Array.from({length:32},(_,i)=>{
    const a=-2.88+i*2.79/31;
    return [16.85*Math.cos(a),9.15*Math.sin(a)];
  });
  quay(s,path,1.54,1.108,0xb1906c);
  for(let i=0;i<8;i++){
    const x=-8.4+2.42*i,z=-8.81*Math.sqrt(1-(x/16.85)**2);
    m.beam([x,1.1,z],[x,2.31,z],.038,ivory);
    const row:V[][]=[];
    for(let j=0;j<=6;j++){
      const d=j/6;
      row.push([[x+1.69*d,2.31-.57*d,z-.78*d],[x+1.69*d,2.31-.41*d,z+.67*d]]);
    }
    m.surface(row,i%2?ivory:0x5ca8b0,3,false);
    m.box(x+.58,1.12,z,.83,.17,.27,0x87553c,8);
  }
}
export const harbours:Record<string,(s:Site)=>void>={
  'tw-keelung':keelung,'cn-zhengzhou':ruyi,'cn-haikou':haikou,'cn-zhuhai':yeli,
};
