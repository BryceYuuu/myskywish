import type {DistrictModel as M,V} from '../landmarks/district-kit';

const I=0x293d54,C=0xffecd0,G=0xf9bf56,R=0xdb4530,W=0x804d33,J=0x258677,A=0xef8543,F=0xf693ac,T=0x5dcfdb,B=0x3766ad,V=0x855eac;
const sides=[-1,1],tau=2*Math.PI;
// Attach to the first visitor's existing knit hat, right satchel or back.
// Joint 33 follows the head turn. Joint 32 follows the chest.
function band(m:M,c:number,wide=false){
  m.lathe(0,0,wide?[[.196,.065],[.2,.064],[.204,.037]]:[[.199,.04],[.21,.035]],c,33,10);
}
function sash(m:M,c:number,h=.096){
  m.lathe(0,0,[[h,.035],[h+.01,.034]],c,32,9);
}
function bow(m:M,c:number,head=false){
  const x=head?-.029:0,y=head?.212:.146,z=head?.023:.035,k=head?33:32;
  for(const s of sides)m.beam([x,y,z],[x+s*.019,y+s*.003,z],.002,c,k,.009);
  m.box(x,y-.005,z+.003,.01,.011,.008,G,k);
}
function pin(m:M,n:number,c:number,head=true){
  const x=head?-.031:-.014,y=head?.211:.134,z=head?.021:.032,k=head?33:32;
  for(let i=0;i<n;i++)m.beam([x,y,z],[x+.017*Math.cos(i*tau/n),y+.017*Math.sin(i*tau/n),z+.004],.002,c,k,.005);
  m.box(x,y-.004,z+.004,.01,.009,.005,G,k);
}
function scarf(m:M,c:number,edge:number,wrap=false){
  m.lathe(0,0,[[.142,.038],[.158,.037]],c,32,8);
  for(const s of sides){
    const z=wrap?.031:-.032;
    m.beam([s*.017,.145,z],[s*.025,.099+s*.009,z*1.27],.009,c,32,.006);
    m.box(s*.025,.095+s*.009,z*1.28,.016,.007,.016,edge,32);
  }
}
function badge(m:M,c:number,columns=2){
  m.box(.029,.078,.019,.028,.035,.038,c,32);
  m.box(.029,.1,.034,.031,.012,.021,G,32);
  for(let i=0;i<columns;i++)m.beam([.019+i*.02/(columns-1),.087,.039],[.019+i*.02/(columns-1),.104,.039],.002,C,32);
}
function pack(m:M,c:number,trim:number){
  m.box(0,.083,-.037,.063,.053,.033,c,32);
  m.box(0,.107,-.057,.065,.031,.012,trim,32);
  for(const s of sides)m.beam([.021*s,.149,.017],[.021*s,.126,-.057],.004,trim,32);
  m.box(0,.101,-.067,.013,.016,.006,G,32);
}
function bib(m:M,c:number,trim:number){
  m.box(0,.074,.032,.055,.065,.007,c,32);
  for(const s of sides)m.beam([s*.023,.15,.021],[s*.014,.136,.035],.003,trim,32);
  m.box(0,.083,.037,.034,.019,.007,trim,32);
}
function roll(m:M,c:number,vertical=false){
  const a:V=vertical?[.019,.072,-.049]:[-.05,.111,-.05],b:V=vertical?[-.027,.192,-.041]:[.05,.111,-.05];
  m.beam(a,b,.014,c,32);
  for(const t of [.21,.79]){
    const at=(u:number):V=>[a[0]*(1-u)+b[0]*u,a[1]*(1-u)+b[1]*u,a[2]*(1-u)+b[2]*u];
    m.beam(at(t-.043),at(t+.043),.016,W,32);
  }
}
function plume(m:M,c:number,pair=false){
  m.beam([-.027,.206,.017],[-.057,.251,.005],.005,c,33,.002);
  for(const s of sides)m.beam([-.042,.227,.011],[-.053+s*.011,.246+s*.008,.006],.009,c,33,.001);
  if(pair)m.beam([-.026,.213,.018],[-.036,.261,.024],.007,G,33,.001);
}
function ears(m:M,c:number,bear=false){
  for(const s of sides)m.orb(s*(bear?.027:.036),bear?.222:.181,-.004,.014,.016,c,33,5,3);
}
function shades(m:M,c:number){
  for(const s of sides){
    m.box(.015*s,.173,.033,.026,.014,.005,c,33);
    m.beam([.028*s,.182,.031],[s*.034,.182,-.003],.002,I,33);
  }
  m.box(0,.18,.036,.016,.002,.003,G,33);
}
function brim(m:M,c:number){
  m.box(0,.196,.043,.054,.005,.031,c,33);
}
const wardrobe:Record<string,[string,(m:M)=>void]>={
  'cn-beijing':['风筝铺燕翼帽结',m=>{band(m,B);bow(m,R,true);sash(m,G)}],
  'cn-shanghai':['照相师领结与镜片',m=>{bow(m,I);shades(m,W)}],
  'cn-hangzhou':['采茶宽檐青绦',m=>{band(m,G,true);scarf(m,J,C)}],
  'cn-guangzhou':['早茶跑堂镶边围裙',m=>{bib(m,C,R);bow(m,R)}],
  'cn-shenzhen':['光廊反光骑行镜',m=>{shades(m,T);brim(m,I);sash(m,T)}],
  'cn-chengdu':['熊猫圆耳茶帽',m=>{ears(m,I,true);band(m,C)}],
  'cn-chongqing':['索道客登山卷毯',m=>{pack(m,I,A);roll(m,R)}],
  'cn-xian':['鼓手绯红束腰与翎饰',m=>{sash(m,R);plume(m,R,true);band(m,G)}],
  'cn-wuhan':['书摊竹简行囊',m=>{pack(m,J,W);roll(m,C,true)}],
  'us-new-york':['黄色报童帽与邮袋',m=>{brim(m,G);band(m,I);badge(m,G,3)}],
  'us-boston':['码头防水背带围裙',m=>{bib(m,A,I);band(m,C)}],
  'us-chicago':['湖风双尾长围巾',m=>{scarf(m,T,I,true);brim(m,B)}],
  'us-los-angeles':['片场遮阳镜与丝结',m=>{shades(m,I);bow(m,F,true)}],
  'us-san-francisco':['缆车查票斜纹帽',m=>{brim(m,I);band(m,G);badge(m,0x963d39,2)}],
  'us-seattle':['咖啡店松绿围裙',m=>{bib(m,J,C);brim(m,W)}],
  'gb-london':['红亭邮差制服帽',m=>{brim(m,I);band(m,R);pack(m,R,I)}],
  'gb-edinburgh':['双层格纹领巾',m=>{scarf(m,R,J,true);sash(m,J,.146);sash(m,I,.137)}],
  'gb-manchester':['工蜂双色别针',m=>{pin(m,4,G,false);band(m,I);sash(m,G)}],
  'gb-birmingham':['黄铜花轮帽章',m=>{pin(m,7,G);band(m,J)}],
  'gb-liverpool':['唱片店大耳机',m=>{ears(m,R);band(m,I);brim(m,B)}],
  'gb-glasgow':['温室蓟花绒帽',m=>{pin(m,6,V);plume(m,J)}],
  'gb-oxford':['学院撞色围巾书卷',m=>{scarf(m,I,C);roll(m,G,true)}],
  'gb-cambridge':['康河草帽与水色领结',m=>{band(m,C,true);bow(m,T)}],
  'tw-taipei':['夜市围兜花章',m=>{bib(m,V,F);pin(m,4,F)}],
  'sg-singapore':['兰花宽沿遮阳帽',m=>{band(m,C,true);pin(m,5,V)}],
  'my-kuala-lumpur':['月凧双翎发夹',m=>{plume(m,B,true);bow(m,F,true);band(m,T)}],
  'my-penang':['三轮车夫藤帽腰封',m=>{band(m,G,true);sash(m,J);badge(m,R,2)}],
  'my-johor-bahru':['菠萝叶束帽饰',m=>{plume(m,J,true);pin(m,5,G)}],
  'my-malacca':['红屋花车绢花领',m=>{pin(m,5,F,false);bow(m,C,true);sash(m,R)}],
  'cn-huaian':['运河夜游红穗围巾',m=>{scarf(m,R,G);pin(m,3,G)}],
  'cn-changchun':['胶片放映员帽沿镜',m=>{brim(m,W);shades(m,B);band(m,C)}],
  'cn-changsha':['湘绣五瓣花襟',m=>{pin(m,5,R,false);bow(m,G,true)}],
  'cn-dalian':['帆手蓝白领巾',m=>{scarf(m,C,B,true);band(m,B)}],
  'cn-fuzhou':['茉莉白花青围兜',m=>{pin(m,5,C);bib(m,J,G)}],
  'cn-guilin':['竹筏斗笠与索绳',m=>{m.lathe(0,0,[[.19,.065],[.196,.064],[.243,.003]],G,33,10);sash(m,W);roll(m,J)}],
  'cn-guiyang':['银花双耳坠',m=>{for(const s of sides)m.beam([.034*s,.184,0],[.036*s,.155,.006],.002,C,33,.007);pin(m,6,C);band(m,I)}],
  'cn-haikou':['椰林墨镜遮阳帽',m=>{band(m,G,true);shades(m,J)}],
  'cn-harbin':['冰灯毛绒耳罩',m=>{ears(m,C);band(m,T);sash(m,V)}],
  'cn-hefei':['天鹅白翎帽扣',m=>{plume(m,C);bow(m,T,true);sash(m,F)}],
  'cn-hohhot':['毡帽蓝缎金腰封',m=>{band(m,B);sash(m,G);bow(m,B,true);roll(m,R)}],
  'cn-jinan':['莲瓣粉帽青穗',m=>{pin(m,6,F);band(m,J);sash(m,T)}],
  'cn-kunming':['花市绣球背袋',m=>{pack(m,V,J);pin(m,4,F)}],
  'cn-lanzhou':['面师白帽蓝边围裙',m=>{band(m,C);bib(m,C,B);sash(m,B)}],
  'cn-lhasa':['彩条围腰金色领针',m=>{sash(m,R,.082);sash(m,T);sash(m,G,.11);pin(m,3,G,false)}],
  'cn-nanchang':['晚霞双翎与红领巾',m=>{plume(m,A,true);scarf(m,0x963d39,G)}],
  'cn-nanning':['果市绿叶花襟',m=>{bib(m,G,J);pin(m,4,J,false)}],
  'cn-ningbo':['藏书人青衿纸卷',m=>{roll(m,C,true);scarf(m,J,G,true)}],
  'cn-qingdao':['帆社水手帽徽',m=>{pin(m,4,C);brim(m,I);band(m,B);sash(m,R)}],
  'cn-shenyang':['弓坊羽箭背囊',m=>{pack(m,W,R);roll(m,G,true);m.beam([-.021,.182,-.041],[-.034,.218,-.05],.008,R,32,.003)}],
  'cn-shijiazhuang':['蒸汽列车铜领章',m=>{brim(m,I);pin(m,3,G,false);badge(m,I)}],
  'cn-suzhou':['纸伞坊粉缎蝴蝶结',m=>{bow(m,F,true);bow(m,T);sash(m,C)}],
  'cn-taiyuan':['醋坊棕红罩衫',m=>{bib(m,W,R);sash(m,G);band(m,0x963d39)}],
  'cn-tianjin':['年画铺彩纸筒',m=>{pack(m,B,G);roll(m,R,true)}],
  'cn-urumqi':['织毯商腰箱与花帽',m=>{pin(m,3,T);band(m,V);badge(m,W)}],
  'cn-xiamen':['琴房黑领结白花',m=>{bow(m,I);pin(m,5,C)}],
  'cn-xining':['酥油花金瓣胸针',m=>{pin(m,6,G,false);band(m,R);sash(m,J)}],
  'cn-yinchuan':['葡萄藤紫色围兜',m=>{bib(m,V,J);plume(m,J)}],
  'cn-zhengzhou':['青铜工坊交领背带',m=>{bib(m,J,W);sash(m,G,.129);brim(m,B)}],
  'hk-hong-kong':['叮叮车绿制服帽檐',m=>{band(m,G);brim(m,J);badge(m,I,3);sash(m,C)}],
  'mo-macau':['蛋挞师奶油领巾',m=>{bib(m,G,C);bow(m,J);band(m,C)}],
  'ae-dubai':['金市锦缎包扣',m=>{sash(m,J);badge(m,G,3);bow(m,G,false)}],
  'ar-buenos-aires':['探戈红花黑领结',m=>{pin(m,6,R);bow(m,I)}],
  'au-melbourne':['电车司机绿沿金章',m=>{brim(m,J);pin(m,5,G);sash(m,I)}],
  'au-sydney':['渡轮救生背心',m=>{bib(m,A,G);sash(m,C,.137);sash(m,C,.109)}],
  'br-sao-paulo':['画商帆布包与画卷',m=>{pack(m,C,R);roll(m,T,true)}],
  'ca-toronto':['枫色帽章与肩带',m=>{pin(m,5,R);band(m,C);roll(m,R)}],
  'ca-vancouver':['水上飞行员耳机',m=>{ears(m,I);brim(m,R);sash(m,A)}],
  'ch-zurich':['钟表匠金色镜架',m=>{shades(m,G);bib(m,W,C)}],
  'cl-santiago':['观景客双搭扣背包',m=>{pack(m,A,B);m.box(.014,.092,-.057,.012,.011,.013,C,32)}],
  'co-bogota':['咖啡农草编宽沿帽',m=>{band(m,G,true);bib(m,W,R)}],
  'de-berlin':['小熊绒帽涂鸦腰带',m=>{ears(m,W,true);sash(m,T);band(m,G)}],
  'eg-cairo':['河风蓝穗披巾',m=>{scarf(m,B,G);band(m,C);sash(m,A)}],
  'es-barcelona':['彩瓷圆贴帽带',m=>{pin(m,5,T);band(m,G);brim(m,R)}],
  'es-madrid':['吉他手红缎腰封',m=>{sash(m,R);bow(m,R);plume(m,I)}],
  'fi-helsinki':['港口毛线帽橙耳罩',m=>{ears(m,A);band(m,B);brim(m,C)}],
  'fr-paris':['旧书摊印花丝巾',m=>{scarf(m,R,C,true);bow(m,I,true)}],
  'gh-accra':['鼓市三彩织纹绶带',m=>{sash(m,G,.107);sash(m,J,.118);sash(m,R,.129);bow(m,G,true)}],
  'id-jakarta':['旧城单车粉帽宽檐',m=>{band(m,F,true);bow(m,B,true);brim(m,C)}],
};

// The kit is cut from two patterns. Fit each piece to the corresponding
// elliptical chest or rotating head, preserving the brim and waist heights.
export const eastWear:typeof wardrobe=Object.fromEntries(
  Object.entries(wardrobe).map(([id,[label,cut]])=>[id,[label,(m:M)=>{
    const start=m.xyz.length;
    cut(m);
    for(let i=start;i<m.xyz.length;i+=3){
      const isHat=m.ink[i/3*4+3]===33;
      m.xyz[i]*=isHat?.548:.885;
      m.xyz[i+2]*=isHat?.55:.566;
      if(isHat)m.xyz[i+1]=.199+(m.xyz[i+1]-.196)*.597;
    }
  }]]),
);
