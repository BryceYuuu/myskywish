import type {DistrictModel as M,V} from '../landmarks/district-kit';

const white=0xffebc7, ink=0x192238, saffron=0xffad25, red=0xd33535, rose=0xfd6c82, teal=0x067d72,
  sky=0x64dddf, blue=0x2a529d, clay=0x994936, green=0x6eac47, gold=0xe4ad4d, wine=0x8c2140;

// The numbers below are thousandths of the visitor's local unit. Head and coat
// ornaments use different joints so a pin follows a nod while a scarf stays put.
const v=(x:number,y:number,z:number):V=>[x/1000,y/1000,z/1000];
function tie(m:M,p:V,q:V,r:number,c:number,k=32,t=r){
  m.beam(v(...p),v(...q),r/1000,c,k,t/1000);
}
function wrap(m:M,y:number,r:number,h:number,c:number,head=false,upper=r){
  m.lathe(0,0,[[y/1000,r/1000],[(y+h)/1000,upper/1000]],c,head?33:32,head?9:10);
}
function pin(m:M,p:V,r:number,n:number,c:number,k=32){
  const [x,y,z]=p;
  const center=m.point(v(x,y,z+(z<0?-2:2)),c,k);
  const edge=Array.from({length:n},(_,i)=>m.point(v(x+Math.cos(i*2*Math.PI/n)*r,y+Math.sin(i*2*Math.PI/n)*r,z),c,k));
  edge.forEach((a,i)=>m.ids.push(center,a,edge[(i+1)%n]));
}
function brim(m:M,r:number,c:number,h=201){
  wrap(m,h,r,3,c,true,34);
  wrap(m,h+3,35,6,c,true,34);
}
function lapels(m:M,c:number,d:number,drop=111){
  for(const s of [-1,1]){
    tie(m,[23*s,151,23],[0,drop,34],4,c,32,2);
    tie(m,[23*s,151,-18],[0,drop,-34],3,d,32,2);
  }
}
function tails(m:M,c:number,d:number,y=144,k=32){
  const z=k===33?-42:-34;
  tie(m,[-4,y,z],[-14,y-42,z-8],4,c,k,7);
  tie(m,[2,y,z],[13,y-33,z-6],5,d,k,4);
}
function pack(m:M,w:number,h:number,c:number,flap:number){
  m.box(0,.089,-.041,w/1000,h/1000,.025,c,32);
  m.box(0,.079+h/1000,-.045,w/1000+.003,.013,.024,flap,32);
  for(const s of [-1,1])tie(m,[18*s,149,6],[13*s,106,-49],2.6,flap);
}
function flower(m:M,p:V,c:number,d:number,k=33){
  for(let i=0;i<5;i++)pin(m,[p[0]+9*Math.cos(i*1.257),p[1]+9*Math.sin(i*1.257),p[2]],6,6,c,k);
  pin(m,[p[0],p[1],p[2]+(p[2]<0?-3:3)],6,7,d,k);
}
function earmuffs(m:M,c:number,d:number){
  for(const s of [-1,1]){
    tie(m,[s*31,223,0],[s*38,183,0],3,d,33);
    m.orb(s*.036,.181,0,.013,.014,c,33,5,3);
  }
}
function apron(m:M,c:number,d:number,bottom=76){
  for(const s of [-1,1])tie(m,[s*19,153,21],[s*14,129,34],2,d);
  m.surface([[v(-14,131,34),v(14,131,34)],[v(-18,102,33),v(18,102,33)],[v(-27,bottom,37),v(27,bottom,37)]],c,32,false);
  tie(m,[-18,99,35],[18,99,35],2,d);
  wrap(m,98,34,6,d);
}
function plume(m:M,s:number,h:number,c:number,d:number){
  tie(m,[28*s,203,-18],[44*s,h-9,-24],2,d,33,6);
  tie(m,[44*s,h-9,-24],[39*s,h,-26],6,c,33,1);
}
function star(m:M,p:V,r:number,c:number,k=32){
  const [x,y,z]=p;
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    tie(m,p,[x+Math.sin(a)*r,y+Math.cos(a)*r,z],r*.33,c,k,.6);
  }
}

const patterns:Record<string,[string,(m:M)=>void]>={
  'in-mumbai':['黑黄车队斜肩带',m=>{lapels(m,ink,saffron,99);wrap(m,99,34,8,saffron);pin(m,[0,101,-36],7,4,ink)}],
  'in-new-delhi':['万寿菊帽花',m=>{flower(m,[-19,207,-36],saffron,red);wrap(m,145,37,9,green)}],
  'it-rome':['月桂叶发带',m=>{wrap(m,204,36,5,green,true);for(const s of [-1,1])for(let j=0;j<3;j++)tie(m,[s*(8+j*9),206,-34+j*4],[s*(15+j*9),216,-33+j*4],3,green,33,1)}],
  'jp-kyoto':['绛红花结腰封',m=>{wrap(m,97,35,16,wine);flower(m,[0,106,-37],rose,gold,32);tails(m,wine,rose,104)}],
  'jp-tokyo':['电车通勤双扣背囊',m=>{pack(m,49,55,ink,teal);for(const s of [-1,1])tie(m,[12*s,102,-56],[12*s,137,-56],2,white)}],
  'ke-nairobi':['草原遮阳帽颈帘',m=>{brim(m,54,gold);m.surface([[v(-27,205,-31),v(27,205,-31)],[v(-29,143,-43),v(29,143,-43)]],clay,33,false);pin(m,[0,163,-45],9,4,ink,33)}],
  'kr-seoul':['南山爱心锁坠',m=>{lapels(m,white,rose,123);for(const s of [-1,1])pin(m,[s*5,123,-36],6,8,red);pin(m,[0,118,-37],8,4,red)}],
  'mx-mexico-city':['老城宽檐彩带',m=>{brim(m,64,clay,202);wrap(m,209,35,5,green,true);tails(m,red,white,202,33)}],
  'ng-lagos':['靛蓝织纹披肩',m=>{wrap(m,128,39,23,blue,false,35);wrap(m,131,40,5,gold);for(let i=-2;i<=2;i++)pin(m,[i*11,141,-39],5,4,white)}],
  'nl-amsterdam':['郁金香胸针',m=>{tie(m,[-16,115,30],[-16,136,32],1,green);flower(m,[-16,137,33],red,saffron,32);pack(m,36,37,green,clay)}],
  'nz-auckland':['帆船黄救生领',m=>{wrap(m,128,41,20,saffron,false,39);lapels(m,saffron,white,112);wrap(m,129,42,4,ink)}],
  'nz-wellington':['缆车红风帽',m=>{wrap(m,199,44,17,red,true,37);wrap(m,216,37,13,red,true,17);tails(m,white,red,144)}],
  'pe-lima':['安第斯彩织腰带',m=>{wrap(m,95,35,7,wine);wrap(m,102,34,6,saffron);wrap(m,108,34,6,teal);tails(m,saffron,wine,105)}],
  'ph-manila':['彩车三色领巾',m=>{wrap(m,144,38,11,red);tails(m,blue,saffron,151);pin(m,[0,145,-37],8,8,white)}],
  'pt-lisbon':['瓷砖花纹肩包',m=>{pack(m,48,39,white,blue);for(const s of [-1,1])for(const t of [-1,1])pin(m,[s*9,103+7*t,-55],6,4,blue)}],
  'se-stockholm':['雪地针织耳罩',m=>earmuffs(m,white,wine)],
  'th-bangkok':['茉莉花环项圈',m=>{wrap(m,144,38,10,teal);for(let i=-3;i<=3;i++)pin(m,[9*i,139+i*i,-39+i*i],5,6,white);tails(m,teal,saffron)}],
  'tr-istanbul':['蓝眼护符领结',m=>{lapels(m,blue,gold,121);for(const s of [-1,1]){pin(m,[0,122,36*s],11,10,blue);pin(m,[0,122,39*s],7,8,white);pin(m,[0,122,42*s],4,6,ink)}}],
  'vn-hanoi':['莲叶斗笠',m=>{wrap(m,202,62,34,white,true,8);wrap(m,202,62,3,clay,true,59);tails(m,teal,rose,207,33)}],
  'za-cape-town':['双色山行背包',m=>{pack(m,52,58,sky,rose);tie(m,[-27,112,-56],[27,112,-56],4,white);pin(m,[0,115,-61],10,3,ink)}],
  'gr-athens':['陶匠蓝边围裙',m=>{apron(m,white,blue);pin(m,[0,114,36],9,8,blue);pin(m,[0,114,39],5,8,white)}],
  'jp-osaka':['章鱼烧师傅头巾',m=>{wrap(m,198,43,11,white,true,36);pin(m,[0,204,43],7,9,red,33);tails(m,red,white,202,33)}],
  'jp-sapporo':['雪花绒帽',m=>{wrap(m,199,43,13,blue,true,38);star(m,[0,206,-43],12,white,33);m.orb(0,.226,0,.012,.012,white,33,5,3)}],
  'jp-fukuoka':['博多织细条腰封',m=>{wrap(m,92,36,17,blue);wrap(m,94,37,3,white);wrap(m,101,37,4,rose);pin(m,[0,101,-38],9,4,white)}],
  'jp-naha':['扶桑花帽带',m=>{brim(m,51,white);flower(m,[22,209,-28],red,saffron)}],
  'kr-busan':['鱼市防水围挡',m=>{apron(m,teal,white,64);wrap(m,203,38,5,sky,true);tie(m,[-17,92,38],[17,92,38],3,sky)}],
  'th-chiang-mai':['纸伞匠肩披',m=>{wrap(m,118,42,29,rose,false,34);wrap(m,116,43,6,wine);flower(m,[0,134,-40],white,gold,32)}],
  'th-phuket':['海风草帽飘带',m=>{brim(m,58,saffron,200);tails(m,sky,white,202,33);pin(m,[-20,204,33],7,5,rose,33)}],
  'vn-ho-chi-minh-city':['摩托头盔白中线',m=>{wrap(m,196,42,20,red,true,30);wrap(m,216,31,10,red,true,7);tie(m,[0,204,-41],[0,228,-6],4,white,33);tie(m,[0,228,-6],[0,206,41],4,white,33)}],
  'vn-da-nang':['竹篮船桨手笠',m=>{wrap(m,201,58,27,clay,true,14);wrap(m,199,59,5,gold,true,56);lapels(m,white,teal)}],
  'id-bali':['鸡蛋花耳饰',m=>{flower(m,[-29,195,15],white,saffron);wrap(m,93,34,16,clay);tails(m,gold,white,106)}],
  'qa-doha':['珍珠串肩链',m=>{for(let i=-4;i<=4;i++)pin(m,[7*i,123+i*i,34-i*i*.75],4,7,white);tails(m,white,wine,149)}],
  'np-kathmandu':['登山睡袋背架',m=>{pack(m,51,56,ink,red);tie(m,[-32,147,-49],[32,147,-49],9,saffron);for(const s of [-1,1])tie(m,[18*s,137,-59],[18*s,156,-59],2,ink)}],
  'us-washington':['星章绶带',m=>{tie(m,[24,147,24],[-24,96,31],6,blue);tie(m,[24,147,-24],[-24,96,-31],6,blue);star(m,[-3,119,37],10,white);wrap(m,99,35,6,red)}],
  'us-miami':['海滩粉白遮阳檐',m=>{brim(m,55,rose);wrap(m,209,35,5,sky,true);for(let i=-1;i<=1;i++)pin(m,[15*i,207,-36],5,5,white,33)}],
  'us-las-vegas':['霓虹羽饰',m=>{plume(m,-1,248,rose,blue);plume(m,1,239,white,rose);star(m,[0,206,-38],10,saffron,33)}],
  'us-philadelphia':['自由钟铜扣背带',m=>{pack(m,41,39,clay,ink);pin(m,[0,112,-59],9,9,gold);tie(m,[0,107,-62],[0,120,-62],1,ink)}],
  'us-houston':['棒球队鸭舌帽',m=>{m.box(0,.198,.038,.061,.004,.037,ink,33);wrap(m,204,38,15,blue,true,24);star(m,[0,208,-38],10,saffron,33)}],
  'us-atlanta':['剧院引座员领花',m=>{lapels(m,wine,gold);for(const s of [-1,1])tie(m,[0,141,36],[13*s,142,35],3,red,32,7);pin(m,[0,141,41],5,5,gold)}],
  'us-san-diego':['海军翻领',m=>{lapels(m,white,white,118);m.box(0,.123,-.033,.051,.029,.006,blue,32);tie(m,[-24,125,-37],[24,125,-37],2,white);tails(m,blue,white,126)}],
  'us-honolulu':['花环项饰',m=>{for(let i=0;i<11;i++){const a=i*2*Math.PI/11;pin(m,[38*Math.sin(a),143-8*Math.cos(a),39*Math.cos(a)],7,6,[rose,white,saffron][i%3])}wrap(m,138,38,8,green)}],
  'us-new-orleans':['爵士礼帽',m=>{brim(m,49,ink);wrap(m,206,34,18,ink,true,32);wrap(m,207,35,6,wine,true);plume(m,1,235,gold,white)}],
  'us-denver':['落基山雪镜',m=>{earmuffs(m,blue,sky);m.box(0,.195,.033,.058,.012,.007,ink,33);tie(m,[-21,197,37],[20,197,37],3,sky,33)}],
  'cn-sanya':['椰叶沙滩帽',m=>{brim(m,61,white);plume(m,-1,235,green,teal);plume(m,-1,247,teal,green);pin(m,[-30,209,-21],7,7,saffron,33)}],
  'cn-zhuhai':['贝壳胸针披肩',m=>{lapels(m,teal,sky,115);for(let i=-3;i<=3;i++)tie(m,[0,112,36],[4*i,126-i*i,37],1,white,32,2)}],
  'cn-wuxi':['泥塑匠绣花兜',m=>{apron(m,red,ink,82);flower(m,[0,115,37],white,saffron,32)}],
  'cn-yangzhou':['茶楼香囊',m=>{wrap(m,94,35,7,teal);tie(m,[24,98,26],[27,78,33],2,gold);pin(m,[27,77,35],10,6,wine);tails(m,gold,teal,97)}],
  'cn-shaoxing':['船夫乌毡帽',m=>{wrap(m,199,47,19,ink,true,42);wrap(m,218,42,5,ink,true,7);wrap(m,200,48,4,clay,true);tails(m,blue,white)}],
  'cn-quanzhou':['簪花围',m=>{flower(m,[-23,209,-31],red,white);flower(m,[21,206,-31],white,gold);wrap(m,202,39,7,green,true)}],
  'cn-luoyang':['牡丹团花腰饰',m=>{wrap(m,98,36,11,rose);flower(m,[0,105,-39],wine,saffron,32);wrap(m,111,34,5,white)}],
  'cn-dali':['蓝染菱花背袋',m=>{pack(m,43,44,blue,white);for(let i=-1;i<=1;i++){pin(m,[12*i,106,-55],6,4,white);pin(m,[12*i,106,-58],3,4,blue)}}],
  'cn-lijiang':['七星披肩',m=>{wrap(m,119,39,29,ink,false,36);for(let i=-3;i<=3;i++)pin(m,[9*i,130+i*i,-41+i*i],4,6,white);tails(m,sky,white,128)}],
  'cn-yantai':['葡萄藤别针',m=>{lapels(m,green,clay);for(let i=0;i<3;i++)for(let j=0;j<=i;j++)pin(m,[-12+7*j-3.5*i,119+i*6,33],4,7,wine)}],
  'cn-weihai':['邮差绿挎包',m=>{pack(m,57,35,teal,green);for(const s of [-1,1])tie(m,[24*s,118,-58],[0,102,-58],2,white)}],
  'tw-kaohsiung':['港口反光马甲',m=>{wrap(m,109,38,34,saffron,false,37);wrap(m,116,39,5,white);wrap(m,127,39,4,white);tie(m,[0,111,39],[0,143,38],2,ink)}],
  'it-venice':['船夫平顶草帽',m=>{brim(m,57,gold);wrap(m,207,34,14,gold,true);wrap(m,219,34,3,white,true,1);wrap(m,208,35,6,red,true)}],
  'it-florence':['画匠多彩围兜',m=>{apron(m,clay,white,69);for(let i=-2;i<=2;i++)pin(m,[i*6,109+i*2,37],4,5,[white,teal,ink,red,saffron][i+2])}],
  'it-milan':['斜绸宽檐礼帽',m=>{brim(m,56,ink);tie(m,[-27,202,27],[22,215,29],4,white,33);plume(m,1,244,rose,red)}],
  'at-vienna':['燕尾礼服金扣',m=>{lapels(m,ink,ink,112);for(const s of [-1,1])for(let i=0;i<3;i++)pin(m,[s*8,102+i*11,36],3,6,gold);tails(m,ink,ink,104)}],
  'cz-prague':['钟盘别针',m=>{wrap(m,132,36,12,blue);pin(m,[0,135,-39],13,12,gold);pin(m,[0,135,-42],10,12,blue);tie(m,[0,135,-45],[6,141,-45],1,white);tie(m,[0,135,-45],[-4,138,-45],1,white)}],
  'hu-budapest':['电车检票包',m=>{pack(m,46,33,wine,clay);for(const s of [-1,1])tie(m,[13*s,94,-56],[13*s,121,-57],2,gold);pin(m,[0,114,-59],6,4,white)}],
  'de-munich':['羽毛毡帽',m=>{brim(m,51,teal);plume(m,-1,255,white,white);wrap(m,208,34,7,clay,true);pin(m,[-27,209,-22],6,7,gold,33)}],
  'dk-copenhagen':['新港海员领巾',m=>{wrap(m,142,37,12,white);wrap(m,146,38,4,blue);tails(m,white,blue,144);pin(m,[0,144,-39],7,7,red)}],
  'no-oslo':['峡湾拼色护耳',m=>{earmuffs(m,rose,ink);tie(m,[-19,213,28],[19,213,28],3,white,33)}],
  'ie-dublin':['三叶草领饰',m=>{lapels(m,teal,green,119);for(let j=0;j<3;j++)pin(m,[7*Math.sin(2.094*j),128+7*Math.cos(2.094*j),37],6,8,green);tie(m,[0,128,38],[3,113,38],2,green)}],
  'be-brussels':['华夫铺方格围裙',m=>{apron(m,wine,white);for(const s of [-1,1]){tie(m,[s*9,83,38],[s*9,124,38],1,gold);tie(m,[-14,103+9*s,38],[14,103+9*s,38],1,gold)}}],
  'is-reykjavik':['冰岛彩织圆肩',m=>{wrap(m,123,39,26,white,false,35);for(let i=-3;i<=3;i++)pin(m,[9*i,136,-39+i*i],6,4,i%2?teal:red);wrap(m,123,39,5,blue)}],
  'cn-dunhuang':['飞天长飘带',m=>{wrap(m,139,37,13,clay);tails(m,rose,sky,147);tie(m,[-14,105,-42],[-35,86,-47],7,rose,32,2);tie(m,[13,114,-40],[37,93,-48],4,sky,32,2)}],
  'cn-kashgar':['花砖几何绣帽',m=>{wrap(m,199,42,18,teal,true,36);wrap(m,217,36,5,ink,true,1);for(let i=-2;i<=2;i++)pin(m,[i*12,208,-40+2*i*i],6,4,white,33)}],
  'cn-qinhuangdao':['灯塔观鸟镜带',m=>{lapels(m,ink,white,116);for(const s of [-1,1]){tie(m,[8*s,118,39],[8*s,97,44],6,ink,32,7);pin(m,[s*8,101,51],5,8,sky)}}],
  'cn-kaifeng':['灯市流苏发绳',m=>{tails(m,red,gold,199,33);pin(m,[0,201,-44],9,4,red,33);for(const s of [-1,1])tie(m,[12*s,205,-39],[24*s,169,-39],2,gold,33,4)}],
  'cn-jingdezhen':['青花靛边陶工裙',m=>{apron(m,blue,white);for(let i=-1;i<=1;i++)pin(m,[i*11,108,36],6,6,white);pin(m,[0,112,38],4,5,blue)}],
  'cn-beihai':['珍珠贝扣软帽',m=>{brim(m,46,rose);for(let i=-2;i<=2;i++)pin(m,[12*i,208,-36+2*i*i],5,7,white,33)}],
  'cn-zhangye':['丹霞彩条头巾',m=>{wrap(m,200,42,8,clay,true,39);wrap(m,208,39,5,saffron,true,36);wrap(m,213,36,6,red,true,31);tails(m,clay,saffron,204,33)}],
  'cn-chengde':['棋盘石子腰扣',m=>{wrap(m,94,35,14,green);for(let i=-2;i<=2;i++)pin(m,[i*9,101,-36+i*i],5,8,i%2?ink:white);tails(m,green,gold,99)}],
  'cn-datong':['面馆棉布围巾',m=>{apron(m,ink,clay,67);wrap(m,142,38,12,white);tails(m,white,clay,146)}],
  'tw-taichung':['珍奶杯随行袋',m=>{tie(m,[-21,148,21],[24,104,27],3,teal);m.lathe(.03,.025,[[.071,.012],[.101,.017]],clay,32,7);m.box(.03,.101,.026,.033,.006,.033,white,32);tie(m,[31,104,26],[36,117,25],2,ink);for(let j=-1;j<=1;j++)pin(m,[30+j*7,78,39],4,6,ink)}],
  'tw-tainan':['赤崁花灯结',m=>{tails(m,red,wine);pin(m,[0,142,-36],12,6,red);for(const s of [-1,1])tie(m,[-6,142+s*9,-39],[6,142+s*9,-39],2,gold);wrap(m,139,37,6,wine)}],
};

// The base costume uses elliptical sections. Bend each ornament onto the same
// profile before street.ts applies the visitor's scale, heading and translation.
export const worldWear:Record<string,[string,(m:M)=>void]>={};
for(const [city,[name,dress]] of Object.entries(patterns)){
  worldWear[city]=[name,m=>{
    const start=m.xyz.length;
    dress(m);
    for(let j=start;j<m.xyz.length;j+=3){
      const head=m.ink[j/3*4+3]===33;
      const y=m.xyz[j+1];
      m.xyz[j]*=head ? .564 : .774+.091*Math.min(1,Math.max(0,(y-.102)/.026));
      m.xyz[j+2]*=head ? .567 : .575;
      if(head&&y>.22)m.xyz[j+1]=.22+(y-.22)*.69;
    }
  }];
}
