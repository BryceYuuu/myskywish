import {frond,spray} from './street-garden';
import { type DistrictModel, type V, signs, tau } from '../landmarks/district-kit';

export const cream=0xffebbf, black=0x302639, wood=0x834336, red=0xec493b,
  orange=0xfc8635, honey=0xffbe4d, mint=0x62d2b3, jade=0x167975, blue=0x375daa,
  sky=0x77bfe2, violet=0x835296, pink=0xf3859c, leaf=0x42775d, brick=0xad5340;
type Style='cafe'|'arch'|'pavilion'|'noren'|'bazaar'|'brick'|'deco'|'rail'|'alpine'|'stage'|'island'|'tudor';
type Point=[number,number];
const steps=(n:number)=>Array.from({length:n},(_,i)=>i);

/** A narrow street frontage with a recessed shop floor and its own craft display.
 * All pieces stay in one district buffer, including sign outlines and small lamps. */
export class Street {
  constructor(readonly m:DistrictModel){}
  path(points:Point[],z:number,r:number,c:number,k=0){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1], [u,v]=points[i];
      this.m.beam([x,y,z],[u,v,z],r,c,k);
    }
  }
  face(p:Point[],z:number,c:number,k=0){
    const a=p.map(([x,y])=>this.m.point([x,y,z],c,k));
    for(let i=2;i<a.length;i++)this.m.ids.push(a[0],a[i-1],a[i]);
  }
  disc(x:number,y:number,z:number,r:number,c:number,k=0,v=r){
    this.face(steps(16).map(i=>[x+Math.cos(i*tau/16)*r,y+Math.sin(i*tau/16)*v]),z,c,k);
  }
  lamp(x:number,y:number,z:number,c=cream,r=.038){
    this.m.orb(x,y,z,r,r*1.23,c,1,8,4);
    for(const s of signs)this.m.box(x,y+s*r, z,r*1.45,.014,r*1.45,black);
    if(this.m.bulbs.length<36)this.m.bulbs.push(x,y,z+.012);
  }
  pot(x:number,z:number,c:number,h=.28){
    const m=this.m;
    m.lathe(x,z,[[0,.056],[.092,.076],[.096,.083],[.114,.083],[.118,.068],[.12,0]],wood,25,8);
    spray(m,x,z,c,h,cream,7);
  }
  palm(x:number,z:number){
    const m=this.m;
    m.lathe(x,z,[[0,.069],[.52,.04],[.89,.052]],wood,0,7);
    for(let i=0;i<9;i++){
      const a=i*tau/9,s=Math.sin(a),c=Math.cos(a);
      const row=(r:number,h:number,w:number):V[]=>[-w,0,w].map(u=>[x+c*r-s*u,h- Math.abs(u)*.47,z+s*r+c*u]);
      frond(m,[row(.005,.86,.008),row(.17,1.02+(i%2)*.1,.081),row(.33,.94,.067),row(.435,.7+.12*(i%3),.004)],i%2?leaf:0x7aa654);
    }
    for(const s of signs)m.orb(x+s*.064,.834,z+.051,.052,.068,honey,0,6,3);
  }
  flag(x:number,z:number,a:number,b:number,h=1.09){
    this.m.lathe(x,z,[[0,.061],[.064,.02],[h,.014]],black,0,7);
    const dir=x<0?1:-1;
    for(const j of [0,1])this.face([[x,h-j*.1],[x+dir*.35,h-j*.1-.026],[x+dir*.35,h-j*.1-.126],[x,h-j*.1-.1]],z,j?a:b,4);
    this.m.orb(x,h+.02,z,.023,.026,honey,10,6,3);
  }
  wheel(x:number,y:number,z:number,r:number,c:number){
    this.disc(x,y,z,r,black);
    this.disc(x,y,z+.005,r*.8,cream);
    this.disc(x,y,z+.009,r*.58,c,10);
    this.disc(x,y,z+.013,r*.27,black);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      this.path([[x,y],[x+r*.67*Math.sin(a),y+r*.67*Math.cos(a)]],z+.012,.006,cream);
    }
  }
  // Front wall at z = -.30. Its centre is kept free for a larger piece of local craft.
  front(style:Style,base:number,trim:number,w=2.94,x=0){
    const m=this.m,half=w/2,step=w/5;
    const east=style==='pavilion'||style==='noren', arch=style==='arch'||style==='bazaar';
    const light=style==='stage'||style==='deco';
    const frame=east||style==='tudor'?wood:light?trim:cream;
    const h=arch?.86:style==='rail'?.82:.736;
    m.box(x,0,-.61,w,h,.56,base,style==='brick'?20:arch||light||style==='rail'?19:21);
    m.box(x,0,-.57,w+.046,.079,.691,black);
    m.box(x,.046,-.52,w+.048,.052,.72,trim);
    m.box(x,h-.08,-.565,w+.055,.054,.646,frame);
    for(const i of [-2,-1,0,1,2]){
      const u=x+i*step,r=step*.387;
      m.box(u,.11,-.318,2*r+.033,.513,.055,black);
      m.box(u,.14,-.283,2*r-.015,.446,.027,cream,i!==0?12:3);
      if(arch){
        const arc=steps(13).map((n):Point=>[u-r*Math.cos(n*Math.PI/12),.535+.21*Math.sin(n*Math.PI/12)]);
        this.face(arc,-.269,cream,3);
        this.path(arc,-.245,.027,frame);
        for(const n of [2,4,6,8,10])this.path([[u,.535],arc[n]],-.244,.008,trim);
      }
      for(const s of signs){
        m.box(u+s*r,.1,-.244,.027,.52,.119,frame);
        m.box(u+s*r*.33,.12,-.249,.012,.452,.023,trim);
      }
      for(const y of [.13,.47,.571])m.box(u,y,-.235,2*r,.017,.058,trim);
      if(i===0){
        m.box(u,.083,-.236,.18,.45,.065,trim);
        m.box(u,.256,-.197,.128,.235,.018,cream,3);
        m.box(u,.112,-.194,.114,.096,.013,black);
        m.box(u+.058,.213,-.179,.018,.016,.016,honey,10);
        for(let j=0;j<3;j++)m.box(u,.028*j,-.138-j*.032,.58-.035*j,.028,.218-j*.021,cream);
      }
      if(i!==0&&style!=='rail'){
        m.box(u,.084,-.218,step*.92,.051,.153,frame);
        for(let j=-2;j<=2;j++)m.box(u+.32*step*j/2,.594,-.261,.039,.066,.069,j%2?frame:trim);
      }
    }
    for(const s of signs){
      const u=x+s*(half-.047);
      m.box(u,.08,-.203,.09,h-.07,.123,frame);
      m.box(u,.075,-.181,.13,.103,.19,trim);
      m.box(u,h-.147,-.164,.14,.052,.176,trim);
      this.lamp(u,.468,-.096,east?red:cream,.046);
      m.box(u,.517,-.123,.106,.018,.15,black);
    }
    if(east){
      const archRow=(r:number,y:number,d:number):V[]=>steps(13).map(j=>[x+(j-6)/6*r,y+.088*Math.pow((j-6)/6,6),d]);
      const ridges=[archRow(half-.23,.984,-.625),archRow(half-.081,.806,-.378),archRow(half+.105,.694,-.035)];
      m.surface(ridges,style==='noren'?0x394151:trim,2,false);
      m.surface([ridges[0],archRow(half+.098,.719,-.945)],trim,2,false);
      for(let j=0;j<13;j++){
        for(const [a,b] of [[0,1],[1,2]])m.beam(ridges[a][j],ridges[b][j],.013,black);
        if(j)m.beam(ridges[2][j-1],ridges[2][j],.023,frame);
        m.orb(...ridges[2][j],.018,.02,honey,10,5,2);
      }
      m.box(x,.981,-.63,w-.382,.052,.078,black);
      for(const s of signs)m.beam([x+s*(half-.2),1,-.632],[x+s*half,1.12,-.632],.03,trim);
      if(style==='noren')for(let i=-3;i<=3;i++){
        m.box(x+i*.204,.414,-.066,.199,.255,.016,i%2?base:trim,4);
        this.disc(x+i*.204,.557,-.047,.038,cream,4);
      }
      else for(const i of [-2,-1,1,2]){
        const u=x+i*step;
        m.box(u,.53,-.046,.009,.145,.012,wood);
        this.lamp(u,.493,-.04,red,.066);
        m.box(u,.316,-.04,.018,.088,.018,honey);
      }
    }else if(style==='tudor'||style==='alpine'){
      for(const i of [-1,0,1]){
        const u=x+i*w/3,dx=w/6,top=i===0?1.19:1.052;
        this.face([[u-dx,.73],[u,top],[u+dx,.73]],-.326,cream);
        for(const s of signs){
          m.surface([[[u,top,-.916],[u,top,-.16]],[[u+s*dx,.727,-.916],[u+s*dx,.727,-.16]]],trim,2,false);
          m.beam([u,top,-.16],[u+s*dx,.727,-.16],.034,wood);
          m.beam([u+s*.06,.756,-.3],[u+s*.181,.9,-.3],.018,wood);
        }
        m.box(u,.727,-.308,.041,top-.73,.053,wood);
        this.disc(u,.85,-.268,.075,trim);this.disc(u,.85,-.261,.046,cream,3);
        if(style==='alpine')for(const s of signs)for(let j=0;j<7;j++){
          const t=(j+.5)/7,y=top+(.727-top)*t;
          m.lathe(u+s*t*dx,-.136,[[y,.016],[y-.036-.022*(j%3),0]],0xc5e6f9,0,5);
        }
      }
    }else if(style==='cafe'||style==='island'||style==='bazaar'){
      for(let i=0;i<21;i++){
        const u=x-half+i*w/21,b=u+w/21;
        const c=i%2?(style==='island'?honey:cream):trim;
        m.surface([[[u,h-.054,-.282],[b,h-.054,-.282]],[[u,h-.176,.063],[b,h-.176,.063]],[[u,h-.25,.063],[b,h-.25,.063]]],c,15,false);
        this.disc((u+b)/2,h-.25,.063,(b-u)/2,c,0,.034);
      }
      if(style==='island'){
        m.lathe(x,-.52,[[h,.42],[.924,.18],[1.002,0]],honey,2,12);
        this.lamp(x,1,-.52);
      }else if(style==='bazaar'){
        for(let i=-6;i<=6;i++)m.box(x+w*i/13,h,-.609,w/22,.115,.57,base);
      }else{
        m.box(x,h,-.61,w+.068,.048,.68,cream);
        m.box(x,h+.039,-.628,w-.127,.087,.52,base);
        for(let i=-9;i<=9;i++)m.box(x+w*i/20,h+.059,-.309,.056,.096,.045,cream);
      }
    }else if(style==='rail'){
      const row=(z:number):V[]=>steps(21).map(i=>[x-half*Math.cos(i*Math.PI/20),.78+.367*Math.sin(i*Math.PI/20),z]);
      const a=row(-.016);
      m.surface([row(-.915),a],trim,2,false);
      this.face(a.map(([u,y])=>[u,y]),-.037,sky,3);
      for(let i=0;i<=20;i++){
        if(i)m.beam(a[i-1],a[i],.024,frame);
        if(i%2===0)m.beam([x,.79,-.023],a[i],.011,black);
      }
      m.box(x,.75,-.114,w,.052,.245,black);
    }else{
      for(const i of [0,1,2])m.box(x,h+i*.047,-.566,w+.084-.055*i,.048,.675-.047*i,i%2?trim:frame);
      if(light){
        m.box(x,.551,-.122,w*.81,.142,.404,black);
        for(const i of [-1,1])m.box(x,.612+i*.058,-.11,w*.825,.016,.415,trim,11);
        for(let i=-12;i<=12;i++)m.box(x+i*w*.031,.607,.085,.029,.029,.018,i%2?cream:trim,1);
        for(let i=0;i<3;i++)m.box(x,.806+i*.105,-.605,.893-i*.25,.139,.569,base);
        for(let i=-3;i<=3;i++)m.box(x+i*.101,.743,-.296,.018,.401-.065*Math.abs(i),.027,trim,11);
      }else if(style==='brick'){
        for(const s of signs){
          m.box(x+s*half*.81,h,-.629,.165,.376,.183,brick);
          m.box(x+s*half*.81,h+.328,-.629,.215,.043,.22,black);
        }
        for(let i=-8;i<=8;i++)m.box(x+i*w*.055,h-.115,-.213,.059,.085,.114,cream);
      }else for(let i=-4;i<=4;i++)m.lathe(x+i*w/10,-.573,[[h+.134,.061],[h+.19,.063],[h+.25,0]],trim,0,6);
    }
    if(style==='stage'){
      for(const s of signs)for(let j=0;j<6;j++)m.lathe(x+s*(.63+.065*j),-.112,[[.06,.052],[.52,.048]],j%2?brick:red,0,6);
      m.box(x,0,.084,2.09,.061,.72,wood);
    }
  }
}
