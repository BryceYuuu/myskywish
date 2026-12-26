import { signs, tau, type V } from '../landmarks/district-kit';
import {Street, cream, black, wood, red, honey, jade, sky, pink, leaf} from './west-kit';

export class Display extends Street {
  // Hanging motifs use a second dark band, so the silhouette holds against lit windows.
  medallion(x:number,y:number,z:number,r:number,c:number,n=8){
    this.disc(x,y,z,r,black); this.disc(x,y,z+.006,r*.88,honey,10);
    this.disc(x,y,z+.012,r*.77,c);
    for(let j=0;j<n;j++){
      const t=tau*j/n;
      const p=(d:number,v:number):[number,number]=>[x+r*(d*Math.cos(t)-v*Math.sin(t)),y+r*(d*Math.sin(t)+v*Math.cos(t))];
      this.face([p(.07,0),p(.405,.124),p(.72,0),p(.405,-.124)],z+.019,cream,11);
    }
    this.disc(x,y,z+.023,.14*r,honey,1);
  }
  counter(x:number,w:number,c=wood,y=.16,z=.19){
    const m=this.m;
    m.box(x,.019,z,w-.067,y-.019,.248,c);
    m.box(x,0,z,w,.031,.267,black);
    m.box(x,y,z,w+.02,.031,.284,honey);
    for(let i=0;i<7;i++)m.box(x+(i-3)*w*.135,.049,z+.125,.012,y-.05,.021,cream);
  }
  canopy(x:number,z:number,c:number,r=.37,y=.57){
    const m=this.m;
    m.lathe(x,z,[[0,.092],[.026,.092],[.041,.015],[y+.103,.012]],black,0,7);
    for(let i=0;i<12;i++){
      const e=(k:number,h:number,d:number):V=>[x+d*Math.cos(tau*(k+i)/12),h,z+d*Math.sin(tau*(k+i)/12)];
      m.surface([[e(0,y+.09,.004),e(1,y+.09,.004)],[e(0,y,r),e(1,y,r)],[e(0,y-.038,r),e(1,y-.038,r)]],i%2?cream:c,0,false);
      m.beam([x,y+.091,z],e(0,y+.002,r),.005,honey,10);
    }
    this.lamp(x,y+.115,z,cream,.022);
  }
  // Bowl-shaped leaves with pointed tips.
  lotus(x:number,y:number,z:number,r:number,c=pink){
    const m=this.m;
    for(let j=0;j<12;j++){
      const a=j*tau/12,scale=j%2?.69:1;
      const p=(d:number,h:number,u:number):V=>[x+r*(Math.cos(a)*d*scale-Math.sin(a)*u),y+r*h/scale,z+r*(Math.sin(a)*d*scale+Math.cos(a)*u)];
      m.surface([[p(.02,0,0),p(.02,0,.003)],[p(.52,.21,.28),p(.52,.21,-.28)],[p(1,.69,0),p(1,.69,.01)]],j%2?cream:c,11,false);
      m.beam(p(.47,.21,0),p(1,.69,0),.007,honey,10);
    }
    this.lamp(x,y+r*.4,z,honey,r*.28);
  }
  produce(x:number,c:number,two:number=leaf){
    this.counter(x,.89,jade);
    for(let j=0;j<3;j++)for(let i=0;i<9;i++)
      this.m.orb(x+(i-4)*.091,.236+j*.009,.12+j*.076,.047,.05,i>=5?two:c,0,6,3);
    for(const s of signs)this.m.box(x+s*.415,.196,.178,.021,.107,.251,wood);
  }
  jar(x:number,y:number,z:number,c:number,r=.095){
    const m=this.m;
    m.lathe(x,z,[[y,r*.72],[y+r*.56,r],[y+r*1.42,r*.92],[y+r*1.73,r*.58],[y+r*1.88,r*.59],[y+r*1.88,0]],c,0,10);
    for(const s of signs)m.lathe(x,z,[[y+r*(1+s*.288),r],[y+r*(1+s*.288)+.015,r]],honey,10,10);
    m.lathe(x,z,[[y+r*1.88,r*.68],[y+r*2,r*.57],[y+r*2.14,.006]],wood,0,8);
  }
  frame(x:number,z:number,c:number,a:number){
    const m=this.m;
    for(const s of signs)m.beam([x+s*.186,.014,z],[x,.66,z-.066],.017,wood);
    m.box(x,.147,z,.387,.398,.061,black);
    m.box(x,.165,z+.034,.35,.357,.01,c);
    this.disc(x-.086,.419,z+.05,.061,cream,11);
    for(const i of [-1,1])this.face([[x-.17,.166],[x+.121*i,.32+.053*i],[x+.172,.166]],z+.054+.003*i,i===1?a:jade);
    for(let i=0;i<3;i++)m.box(x+.051*i-.084,.202+i*.022,z+.066,.083,.006,.006,cream);
    m.box(x,.136,z+.024,.468,.027,.117,honey);
  }
  books(x:number,c:number){
    this.counter(x,.88,wood,.132);
    for(let j=0;j<2;j++){
      this.m.box(x,.164+j*.127,.137,.842,.016,.14,wood);
      for(let i=0;i<15;i++){
        const u=x+(i-7)*.053,v=.181+.127*j;
        this.m.box(u,v,.139,.051,.093+.008*(i%4),.099,[c,cream,jade,red,honey,sky][(i+j*3)%6]);
        this.m.box(u,v+.033,.191,.038,.011,.007,honey,10);
      }
    }
  }
  // Chassis, wheel wells, framed quarter windows and metallic fenders.
  car(x:number,c:number,kind:'classic'|'racer'|'sedan'|'bus'){
    const m=this.m,bus=kind==='bus',race=kind==='racer',low=race?.148:.25;
    const w=bus?1.76:1.34;
    m.box(x,.071,.152,w,.108,.385,c);
    m.box(x,.105,.15,w+.042,.029,.405,cream);
    m.box(x,.141,.15,w-.08,race?.052:.09,.398,c);
    if(!race){
      const top=bus?.528:.374;
      m.box(x-.08,low-.044,.14,bus?w-.204:.762,top-low+.046,.323,black);
      const n=bus?8:3;
      for(let i=0;i<n;i++)m.box(x-.08+(bus?.193:.25)*(i-(n-1)/2),.241,.303,bus?.169:.218,top-.266,.027,bus?cream:sky,bus?12:0);
      m.box(x-.08,top,.16,bus?w-.142:.802,.036,.365,kind==='sedan'?c:cream);
      if(kind==='classic')this.face([[x-.612,.23],[x-.45,.348],[x-.431,.23]],.32,cream);
      if(bus)for(let i=-4;i<=4;i++)m.box(x+i*.167,.19,.361,.112,.018,.012,cream,11);
    }else{
      m.box(x-.16,.177,.157,.24,.06,.201,black);
      m.orb(x-.13,.239,.189,.061,.058,honey,0,8,4);
      m.box(x-.522,.182,.135,.065,.119,.152,c);
      m.box(x-.551,.295,.134,.19,.052,.459,black);
      this.disc(x+.102,.151,.357,.065,cream);this.path([[x+.074,.169],[x+.124,.169],[x+.099,.105]],.363,.009,black);
    }
    for(const s of signs){
      const u=x+s*w*.321;
      for(const v of [.009,.336])m.box(u,.024,v,.156,.123,.079,black);
      this.wheel(u,.101,.381,.101,race?honey:black);
      this.lamp(x+s*w*.475,.173,.343,s===1?cream:red,.024);
      if(!race)m.box(x+.062*s,.212,.37,.058,.013,.009,honey,10);
    }
  }
  boat(x:number,z:number,c:number,sail=true){
    const m=this.m;
    const hull=(w:number,y:number,d:number):V[]=>[[-w,.0],[-.65*w,d],[.63*w,d],[w,0],[.63*w,-d],[-w*.65,-d]].map(([i,j])=>[x+i,Math.abs(i)>.91*w?y+.055:y,z+j]);
    m.surface([hull(.501,.019,.069),hull(.676,.19,.157),hull(.624,.19,.137),hull(.493,.07,.054)],c);
    m.surface([hull(.679,.157,.152),hull(.681,.178,.161)],cream,11);
    for(let i=-2;i<=2;i++)m.box(x+i*.175,.136,z,.067,.033,.268,wood);
    m.box(x-.072,.071,z,.021,sail?.943:.549,.03,wood);
    if(sail){
      this.face([[x-.053,.94],[x-.053,.266],[x+.55,.266]],z+.024,cream);
      this.face([[x-.112,.832],[x-.51,.31],[x-.112,.27]],z,c);
      this.face([[x-.052,.613],[x+.129,.613],[x+.179,.557],[x-.052,.557]],z+.03,c);
    }else{
      m.box(x-.254,.16,z,.424,.213,.216,cream);m.box(x-.254,.364,z,.509,.036,.288,c);
      for(let i=-1;i<=1;i++)m.box(x-.25+i*.13,.219,z+.118,.107,.118,.032,sky,3);
    }
    this.lamp(x-.067,sail?1.02:.656,z,cream,.029);
    for(const s of signs)m.box(x+s*.29,0,z,.07,.045,.29,black);
  }
  guitar(x:number,z:number,c:number,electric=false){
    const m=this.m;
    this.disc(x,.245,z,.231,c,11,.225);
    this.disc(x,.449,z,.167,c,11,.146);
    this.disc(x,.326,z+.006,.085,electric?cream:black);
    m.box(x,.38,z+.021,.08,.543,.047,wood);
    m.box(x,.905,z+.021,.116,.142,.061,c,11);
    for(let i=0;i<9;i++)m.box(x,.51+i*.043,z+.048,.081,.008,.006,cream);
    for(let i=-1;i<=1;i++)m.box(x+i*.019,.203,z+.06,.005,.772,.004,honey,10);
    for(let i=0;i<3;i++)m.box(x,.932+i*.037,z+.017,.172,.016,.022,cream);
    m.box(x,.173,z+.051,.162,.033,.038,black);
    m.box(x,0,z,.338,.046,.162,wood);
  }
  recital(x:number,c:number,h=.309){
    const m=this.m;
    m.box(x,0,.094,.812,h,.234,black);
    m.box(x,.075,.237,.798,.027,.088,c);
    m.box(x,h-.037,.267,.854,.043,.142,black);
    for(let i=0;i<20;i++){
      const u=x+(i-9.5)*.041;
      m.box(u,h,.273,.038,.019,.114,cream);
      if(i%7!==2&&i%7!==6)m.box(u+.019,h+.014,.241,.021,.019,.079,black);
    }
    m.box(x,h+.014,.15,.848,.147,.054,c);
    for(const s of signs)m.box(x+s*.086,h+.074,.205,.153,.129,.016,cream);
  }
  clock(x:number,y:number,z:number,r:number){
    this.disc(x,y,z,r,black);this.disc(x,y,z+.005,r*.884,cream,1);
    for(let i=0;i<12;i++){
      const t=tau*i/12;
      this.path([[x+r*.696*Math.sin(t),y+r*.696*Math.cos(t)],[x+r*.84*Math.sin(t),y+r*.84*Math.cos(t)]],z+.015,.007,wood);
    }
    this.path([[x-.49*r,y+.345*r],[x,y],[x+.614*r,y+.407*r]],z+.022,.01,black);
  }
  obelisk(x:number,z:number,c:number,crown:number){
    this.m.lathe(x,z,[[0,.215],[.081,.208],[.114,.136],[.69,.096],[.724,.167],[.772,.171],[.799,.119]],c,0,8);
    this.m.lathe(x,z,[[.796,.137],[.936,.165],[1.079,.031],[1.173,0]],crown,10,12);
    for(let j=0;j<4;j++)this.m.box(x,.153+j*.143,z+.1,.068,.102,.03,cream,3);
    this.lamp(x,.889,z+.149,honey);
  }
  arch(x:number,z:number,r:number,y:number,c:number){
    const m=this.m;
    for(const s of signs){
      m.box(x+s*r,0,z,.079,y,.137,c);m.box(x+s*r,.051,z,.147,.077,.199,wood);
    }
    const arc=Array.from({length:17},(_,i):Point=>[x-r*Math.cos(Math.PI*i/16),y+r*Math.sin(Math.PI*i/16)]);
    this.path(arc,z,.052,c);
    for(let j=0;j<17;j+=2)this.lamp(arc[j][0],arc[j][1],z+.063,cream,.022);
  }
}
type Point=[number,number];

