import { Model,type V } from './model';

export const ivory=0xf3dfb8, gold=0xe3932c, wood=0x743021, cinnabar=0xbf3821, slate=0x34404a;
export const signs=[-1,1];
// Material 100 belongs to the fixed Qinhuai paper screens, 101–105 to their figures.
export const smallFirInk=106;
export const tau=Math.PI*2;
export type { V };
export class DistrictModel extends Model {
  // Ranges into the shared district buffers, used for placement and model audits.
  firs:{x:number;z:number;base:number;height:number;first:number;vertices:number;triangles:number;lights:number}[]=[];
  measureFir(x:number,z:number,base:number,height:number,build:()=>void,lights:()=>number) {
    const first=this.xyz.length/3, start=this.ids.length;
    build();
    this.firs.push({x,z,base,height,first,vertices:this.xyz.length/3-first,
      triangles:(this.ids.length-start)/3,lights:lights()});
  }
  trees:number[]=[];
  willows:number[]=[];
  blossoms:number[]=[];
  bulbs:number[]=[];
  garlands:[V,V][]=[];
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,kind=0) {
    const row=(v:number):V[]=>[[x-w/2,v,z-d/2],[x+w/2,v,z-d/2],[x+w/2,v,z+d/2],[x-w/2,v,z+d/2]];
    const low=row(y).map(p=>this.point(p,color,kind));
    const top=row(y+h).map(p=>this.point(p,color,kind));
    this.join(low,top);
    this.ids.push(top[0],top[1],top[2],top[0],top[2],top[3],low[0],low[2],low[1],low[0],low[3],low[2]);
  }
  // Kind 96 uses ink as UV plus a stable per-room value. A curved head
  // can have several segments, all looking into the same room.
  glassPanel(rows:[V,V][],height:number) {
    const [x,y,z]=rows[0][0];
    const key=Math.floor(255*(.5+.5*Math.sin(x*91.17+y*61.11+z*34.9)));
    const end=rows[rows.length-1][0];
    const length=Math.hypot(end[0]-x,end[2]-z);
    if(length<1e-6 || height<=0)return;
    let previous:number[]=[];
    for(const [low,top] of rows){
      const u=Math.min(255,Math.round(255*Math.hypot(low[0]-x,low[2]-z)/length));
      const vk=Math.min(255,Math.round(255*(top[1]-y)/height));
      const ids=[this.point(low,u*65536+key,96),this.point(top,u*65536+vk*256+key,96)];
      if(previous.length)this.join(previous,ids,false);
      previous=ids;
    }
  }
  // Encoded full-bay counts are registered to the existing horizontal
  // rails and upright piers. The third byte offsets the light pattern.
  curtainWall(a:V,b:V,c:V,d:V,bays:number,floors:number) {
    const key=Math.floor(255*(.5+.5*Math.sin(a[0]*7.31+a[1]*9.32+a[2]*6.9)));
    const base=[this.point(a,key,98),this.point(b,bays*65536+key,98)];
    const crown=[this.point(c,floors*256+key,98),this.point(d,bays*65536+floors*256+key,98)];
    this.join(base,crown,false);
  }
  sash(x:number,y:number,z:number,width:number,height:number) {
    const corners=(d:number,out:number):V[]=>[
      [x-width*.5-out,y-out,z+d],[x-width*.5-out,y+height+out,z+d],
      [x+width*.5+out,y+height+out,z+d],[x+width*.5+out,y-out,z+d],
    ];
    const [a,b,c,d]=corners(.012,0);
    this.glassPanel([[a,b],[d,c]],height);
    // Inset glass, four real side returns and a proud edge. Omit the
    // invisible box back behind the wall.
    this.surface([corners(.012,0),corners(.049,.013)],0x66554a);
  }
  tree(x:number,y:number,z:number,r:number) {
    this.trees.push(x,y+r,z,r);
  }
  willow(x:number,y:number,z:number,r:number) {
    this.willows.push(x,y+r,z,r);
  }
  blossom(x:number,y:number,z:number,r:number) {
    this.blossoms.push(x,y+r,z,r);
  }
  lamp(x:number,y:number,z:number,r=.13){
    this.bulbs.push(x,y,z);
    this.orb(x,y,z,r,r*1.28,0xff9a34,1,6,3);
  }
  roof(x:number,y:number,z:number,w:number,d:number,h:number,color:number,hip=.6,cols=8) {
    // Curved tile planes terminate in an upturned eave. All four ridges have separate trim.
    const trim=color===gold?0xffc356:0x758087;
    const point=(u:number,v:number,s:number):V=>[x+u*w*.5*(1-hip*v), y+h*(.09+.86*v*v+.21*u**6*(1-v)**2),z+s*d*.5*(1-v)];
    for(const s of signs){
      const rows:V[][]=[];
      for(const v of [0,.23,.51,.76,1]) rows.push(Array.from({length:cols+1},(_,i)=>point(i*2/cols-1,v,s)));
      this.surface(rows,color,2,false);
      // Continuous courses share every interior joint. Avoid overlapping beams at each tile.
      const r=h*.051;
      this.surface(rows[0].map(([x,y,z]):V[]=>[
        [x,y-r,z-r],[x,y+r,z-r],[x,y+r,z+r],[x,y-r,z+r],
      ]),trim);
      for(const u of signs){
        for(let i=0;i<4;i++) {
          const j=u<0?0:cols;
          this.beam(rows[i][j],rows[i+1][j],h*.045,trim);
        }
      }
      const side:V[][]=[];
      for(const v of [0,.23,.51,.76,1]) side.push([point(s,v,-1),point(s,v,1)]);
      this.surface(side,color,2,false);
    }
    this.beam(point(-1,1,1),point(1,1,1),h*.081,trim);
    this.box(x,y-.07*h,z,w*.93,h*.19,d*.93,0x412522);
    this.box(x,y-.095*h,z,w*.93,h*.042,d*.93,0xf6af54,10);
  }
  // Turned ridge ends and glazed finials on the exposed uppermost roof.
  crest(x:number,y:number,z:number,width:number,h:number,color:number) {
    const r=width*.5;
    this.box(x,y,z,width,.16*h,.23*h,color);
    this.box(x,y+.14*h,z,width+.09*h,.059*h,.25*h,0xffb653,10);
    for(const s of signs){
      this.beam([x+s*r,y,z],[x+s*(r+.14*h),y+.36*h,z],.159*h,color,0,.112*h);
      this.beam([x+s*(r+.14*h),y+.32*h,z],[x+s*(r-.071*h),y+.59*h,z],.106*h,color,0,.028*h);
      this.orb(x+s*(r+.16*h),y+.33*h,z,.093*h,.085*h,0xf6c672,10,6,3);
      for(let i=0;i<3;i++)this.box(x+s*(r-h*(.28+i*.19)),y+.19*h,z,.106*h,(.22-i*.05)*h,.11*h,color);
    }
  }
  hall(x:number,y:number,z:number,w:number,d:number,h:number,roof=gold,wall=cinnabar) {
    this.box(x,y,z,w,h,d,wall,3);
    for(const s of signs){
      const n=Math.max(3,Math.floor(w/h*2));
      for(let j=0;j<=n;j++) {
        const px=x-w/2+w*j/n;
        this.box(px,y,z+s*d*.512,h*.081,h,h*.08,wall);
      }
    }
    this.roof(x,y+h,z,w+h*.94,d+h*.97,h*.66,roof,.51);
  }
  bridge(z:number,span:number,width:number,base:number,rise:number) {
    const rows:V[][]=[];
    const path=(x:number)=>base+rise*(1-(x/span)**2);
    for(let i=0;i<=32;i++){
      const x=span*(i/16-1),top=path(x),low=(rise+base-.43)*Math.sqrt(Math.max(0,1-(x/(span*.72))**2))-.14;
      rows.push([[x,low,z-width],[x,top,z-width],[x,top,z+width],[x,low,z+width]]);
      for(const side of signs){
        const p=z+side*(width-.045);
        if(i%2===0) this.box(x,top-.076,p,.105,.56,.105,ivory);
        if(i) for(const v of [.16,.4])this.beam([x,top+v,p],[x-span/16,path(x-span/16)+v,p],.039,ivory);
        if(i>0 && low>0) this.beam([x,low,z+side*width],rows[i-1][side===1?3:0],.074,0x92785f);
      }
    }
    this.surface(rows,0xdbc6a6,5);
  }
}

export function ferry(traditional:boolean,shanghai=false) {
  const m=new DistrictModel();
  const row=(z:number,r:number,h:number):V[]=>[[-r*.72,h-.19,z],[-r,h+.23,z],[r,h+.23,z],[r*.72,h-.19,z]];
  m.surface([row(-1.75,.23,.1),row(-1.1,.52,0),row(.98,.52,0),row(1.75,.04,.18)],0x602d19);
  m.box(0,.23,0,.86,.38,2,0xffc57b,3);
  if(traditional){
    const canopy=(z:number,r:number)=>Array.from({length:11},(_,i):V=>[Math.cos(i*Math.PI/10)*r,.44+Math.sin(i*Math.PI/10)*r,z]);
    m.surface([canopy(-1.08,.5),canopy(.94,.5)],slate,0,false);
    for(const z of [-1.07,-.52,.32,.93])m.surface([canopy(z-.026,.514),canopy(z+.026,.514)],0xad7b48,0,false);
    m.beam([.24,.59,-.96],[.85,-.04,-2.23],.031,wood);
  }else{
    m.box(0,.61,-.22,.75,.32,1.36,ivory,3);
    m.box(0,.93,-.22,1,.098,1.55,ivory);
  }
  if(shanghai) {
    m.box(0,.59,0,1.03,.073,2.23,ivory);
    m.box(0,1.03,-.22,.83,.044,1.47,0x325074);
    m.beam([0,1,-.41],[0,1.46,-.41],.034,ivory);
    m.beam([-.18,1.33,-.41],[.18,1.33,-.41],.022,ivory);
    m.lamp(0,1.47,-.41,.045);
    for(const side of signs) {
      const x=side*.49;
      m.beam([x,.79,-1.09],[x,.79,1.09],.019,gold);
      for(let j=-3;j<=3;j++){
        m.box(x,.65,j*.35,.026,.14,.026,ivory);
        m.box(side*.434,.24,j*.32,.035,.36,.046,0x293950);
      }
      for(let j=-2;j<=2;j++)m.box(side*.38,.65,j*.31-.22,.029,.29,.048,0x293950);
      m.beam([x,.27,-1],[x,.27,1],.03,gold,10);
    }
  }
  for(const side of signs) m.lamp(side*.37,.57,.95,.075);
  return m.finish();
}
