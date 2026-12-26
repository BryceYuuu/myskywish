import {type DistrictModel, type V, signs,tau} from '../landmarks/district-kit';

const cream=0xffecd0, ink=0x252035, orange=0xf48732, red=0xf24f48, rose=0xe77199,
  brass=0xffc754, jade=0x307964, mint=0x54cfb4, navy=0x38528c, sky=0x6ec8ef,
  tan=0xba7441, plum=0x82466c, steel=0xaeb4c4;
type Detail=[string,(m:DistrictModel)=>void];

// Millimetres in the local visitor mesh. Head and coat follow different joints.
// Broad designs on the back stay visible when the visitor faces the shop.
class Tailor {
  constructor(readonly m:DistrictModel){}
  piece(x:number,y:number,z:number,w:number,h:number,d:number,c:number,k=32){
    this.m.box(x,y,z,w,h,d,c,k);
  }
  cord(a:V,b:V,w:number,c:number,k=32){
    this.m.beam(a,b,w,c,k);
  }
  braid(y:number,r:number,h:number,c:number,k=33){
    this.m.lathe(0,0,[[y,r],[y+h,r]],c,k,8);
  }
  hat(brim:number,top:number,c:number){
    this.m.lathe(0,0,[[196,brim],[200,brim],[202,38],[top,23],[top,0]],c,33,8);
  }
  emblem(x:number,y:number,z:number,r:number,c:number,n:number,k=32){
    const center=this.m.point([x,y,z+Math.sign(z)*2],c,k);
    const ring=Array.from({length:2*n},(_,i)=>{
      const t=tau*i/(2*n),a=i%2?r*.49:r;
      return this.m.point([x+Math.sin(t)*a,y+Math.cos(t)*a,z],c,k);
    });
    ring.forEach((v,i)=>this.m.ids.push(v,center,ring[(i+1)%ring.length]));
  }
  pack(c:number,strap:number){
    this.piece(0,89,-35,45,51,22,c);
    this.piece(0,125,-41,48,12,16,strap);
    for(const d of signs)this.cord([d*19,146,12],[d*17,134,-38],3,strap);
  }
  apron(c:number){
    this.piece(0,78,32,48,56,5,c);
    this.piece(0,102,34,62,8,5,cream);
    for(const d of signs)this.cord([d*23,154,-8],[d*12,129,33],3,c);
  }
  scarf(c:number,edge:number){
    this.braid(143,36,13,c,32);
    this.cord([-11,149,-33],[14,94,-36],7,c);
    this.cord([-7,151,-31],[-21,113,-34],6,c);
    for(const j of [0,1])this.piece(12,99+j*8,-43,13,3,4,edge);
  }
  plume(c:number,tilt=1){
    this.cord([26*tilt,205,-21],[45*tilt,245,-34],3,brass,33);
    this.cord([34*tilt,222,-28],[50*tilt,243,-34],6,c,33);
  }
  ribbon(c:number){
    for(const d of signs){
      this.m.beam([0,201,-35],[d*21,207,-33],3,c,33,9);
      this.cord([0,203,-38],[d*10,176,-43],3.8,c,33);
    }
    this.piece(0,198,-39,9,9,8,cream,33);
  }
  ear(c:number){
    this.cord([-33,188,-2],[-27,221,-4],3,c,33);
    this.cord([33,188,-2],[27,221,-4],3,c,33);
    this.piece(0,219,-3,57,5,8,c,33);
    for(const d of signs)this.piece(d*34,172,1,8,19,21,c,33);
  }
}
function outfit(title:string,design:(p:Tailor)=>void):Detail{
  return [title,m=>{
    const at=m.xyz.length;
    design(new Tailor(m));
    // Millimetre tailoring template fitted to the elliptical torso and narrow cap.
    for(let i=at;i<m.xyz.length;i+=3){
      const head=m.ink[4*i/3+3]===33;
      m.xyz[i]*=head?.000553:.000866;
      m.xyz[i+1]=head?.2+(m.xyz[i+1]-200)*.00075:m.xyz[i+1]*.001;
      m.xyz[i+2]*=head?.000562:.000564;
    }
  }];
}

export const westWear:Record<string,Detail>={
  'tw-hualien':outfit('画具袋与三支画笔',p=>{
    p.pack(tan,navy);
    for(const d of [-1,0,1]){
      p.cord([d*7,119,-46],[d*14,154,-52],2,cream);
      p.cord([d*14,154,-52],[d*16,161,-53],3,[red,jade,sky][d+1]);
    }
  }),
  'ru-moscow':outfit('剧院丝绒披肩',p=>{
    p.scarf(plum,brass);p.emblem(-18,149,31,9,brass,7);p.plume(red);
  }),
  'ru-saint-petersburg':outfit('彩蛋金星绒帽',p=>{
    p.braid(201,37,13,navy);p.braid(214,33,3,brass);
    for(const d of signs)p.emblem(0,207,38*d,8,brass,8,33);
  }),
  'uz-samarkand':outfit('八角星花帽',p=>{
    p.m.lathe(0,0,[[198,41],[226,38],[231,0]],navy,33,8);
    for(const d of signs)p.emblem(0,212,38*d,12,mint,8,33);
    p.braid(199,42,4,cream);
  }),
  'ma-marrakesh':outfit('铜灯匠流苏帽',p=>{
    p.m.lathe(0,0,[[199,36],[239,28],[239,0]],red,33,8);
    p.cord([0,240,-2],[-26,240,-21],2,ink,33);p.cord([-26,240,-21],[-29,215,-25],4,ink,33);
    p.braid(205,36,4,brass);
  }),
  'br-rio-de-janeiro':outfit('电车售票员檐帽',p=>{
    p.braid(201,38,9,brass);p.piece(0,197,35,58,5,31,navy,33);
    p.piece(0,96,-33,56,19,6,brass);p.piece(0,103,-37,43,4,5,navy);
  }),
  'cu-havana':outfit('白麻草帽黑缎带',p=>{p.hat(55,234,cream);p.braid(202,39,8,ink);p.plume(red,-1)}),
  'ca-montreal':outfit('枫叶针织围脖',p=>{p.scarf(red,cream);p.emblem(0,210,-35,13,red,7,33);p.braid(216,32,4,cream)}),
  'au-perth':outfit('双肩水手领',p=>{
    p.piece(0,112,-31,53,36,5,navy);
    for(const s of signs){p.cord([s*23,148,-33],[0,118,-36],3,cream);p.cord([s*24,148,16],[0,119,35],3,cream)}
    p.braid(205,38,9,cream);
  }),
  'mn-ulaanbaatar':outfit('草原绸腰带',p=>{
    p.braid(92,35,15,brass,32);p.braid(93,36,3,red,32);
    p.cord([-22,102,-29],[-31,63,-27],6,brass);p.emblem(0,103,-35,10,red,6);
    p.cord([-22,151,18],[23,107,28],3,brass);
  }),
  'kz-almaty':outfit('苹果绣花背袋',p=>{
    p.pack(jade,cream);p.m.orb(0,108,-46,11,12,red,32,6,3);
    p.cord([0,116,-47],[9,125,-48],3,brass);
  }),
  'lk-colombo':outfit('莲瓣茶师围裙',p=>{p.apron(cream);p.emblem(0,116,37,13,rose,6);p.ribbon(rose)}),
  'mv-male':outfit('多尼船救生背心',p=>{
    for(const d of signs)p.piece(15*d,97,-30,27,47,16,orange);
    for(const y of [104,124])p.piece(0,y,-39,56,5,3,cream);
    p.braid(145,35,7,orange,32);
  }),
  'cn-foshan':outfit('醒狮绒球双耳',p=>{
    p.braid(204,38,11,red);
    for(const d of signs)p.m.orb(d*28,223,-2,11,13,brass,33,5,3);
    p.emblem(0,211,-38,11,cream,6,33);
  }),
  'cn-dongguan':outfit('兰花结发带',p=>{p.ribbon(mint);p.emblem(0,209,-44,11,plum,5,33);p.braid(199,39,5,jade)}),
  'cn-wenzhou':outfit('瓯绣双蝶披帛',p=>{
    p.scarf(rose,cream);
    for(const d of signs)p.emblem(10*d,133,-43,12,brass,4);
  }),
  'cn-shantou':outfit('工夫茶盘扣衫',p=>{
    p.cord([-14,154,25],[13,130,31],2,cream);
    for(const j of [0,1,2])p.piece(13,102+12*j,31,14,3,5,cream);
    p.ribbon(jade);
  }),
  'cn-jiujiang':outfit('烟水篷船斗笠',p=>{
    p.m.lathe(0,0,[[193,57],[196,57],[238,1]],tan,33,12);
    p.braid(201,51,4,cream);
    for(const d of signs)p.cord([d*39,203,6],[0,149,24],1.5,tan,33);
  }),
  'cn-yueyang':outfit('诗卷布囊',p=>{
    p.pack(navy,ink);
    p.cord([-25,100,-50],[6,158,-48],6,cream);
    p.cord([2,152,-48],[7,161,-48],7,red);
    p.cord([0,120,-51],[-17,129,-51],2,brass);
  }),
  'cn-yichang':outfit('橙园条纹遮阳帽',p=>{p.hat(51,231,orange);p.braid(201,39,5,cream);p.emblem(0,211,-36,9,jade,5,33)}),
  'cn-zunyi':outfit('辣椒串粗布围腰',p=>{
    p.apron(navy);
    for(const i of [-1,0,1])p.m.beam([-19+i*7,107,37],[-19+i*7,87,42],4,red,32,1);
    p.braid(202,37,5,red);
  }),
  'cn-jiayuguan':outfit('驿站防沙头巾',p=>{
    p.braid(196,44,11,tan);p.braid(208,37,7,cream);
    p.cord([-17,204,-31],[-24,128,-37],9,tan,33);
    p.cord([0,204,-34],[19,137,-37],9,tan,33);
    p.piece(0,158,27,47,14,10,tan,33);
  }),
  'cn-turpan':outfit('葡萄纹方帽',p=>{
    p.piece(0,201,-1,63,23,61,jade,33);p.piece(0,224,-1,61,9,61,cream,33);
    for(const i of [-1,0,1])p.emblem(i*17,215,-34,9,i?brass:rose,6,33);
  }),
  'cn-taian':outfit('登山背包与睡垫',p=>{
    p.pack(red,ink);p.cord([-31,137,-50],[31,137,-50],9,sky);
    for(const d of signs)p.cord([d*19,127,-58],[d*19,146,-58],2,navy);
    p.braid(195,43,5,cream);
  }),
  'cn-zhenjiang':outfit('醋坊裁边围裙',p=>{
    p.apron(tan);p.piece(0,85,37,31,14,4,ink);p.cord([-18,141,-29],[17,101,-32],3,tan);p.cord([18,141,-29],[-17,101,-32],3,tan);
  }),

  'jp-nagoya':outfit('金鯱双鳍帽',p=>{
    for(const d of signs){
      p.cord([d*19,206,5],[d*36,233,-8],5,brass,33);
      p.cord([d*36,233,-8],[d*27,245,-14],4,brass,33);
    }
    p.braid(198,41,5,navy);p.emblem(0,206,-33,12,brass,6,33);
  }),
  'jp-hiroshima':outfit('折鹤腰结',p=>{
    p.braid(102,33,14,plum,32);
    for(const d of signs)p.m.beam([0,113,-33],[d*22,125,-46],7,cream,32,1);
    p.cord([0,108,-36],[12,137,-45],3,red);
    p.ribbon(red);
  }),
  'kr-jeju':outfit('柑橘园橙色绒帽',p=>{
    p.braid(200,38,13,orange);p.m.orb(0,226,-2,10,11,orange,33,6,3);
    p.cord([0,231,-2],[17,237,-7],4,jade,33);p.braid(198,42,4,cream);
  }),
  'kh-siem-reap':outfit('方格手织披巾',p=>{p.scarf(red,cream);for(const d of signs)p.piece(7*d,145,-35,3,11,4,cream)}),
  'kh-phnom-penh':outfit('珠市垂穗发带',p=>{
    p.braid(201,37,7,brass);
    for(const d of signs){
      p.cord([d*26,205,-20],[d*34,177,-21],2,brass,33);
      p.m.orb(d*34,174,-21,5,8,mint,33,5,2);
    }
  }),
  'mm-yangon':outfit('漆伞背带',p=>{
    p.cord([-31,80,-31],[26,173,-34],2,tan);
    p.m.beam([27,166,-32],[-11,108,-35],2,red,32,13);
    p.cord([-19,151,-21],[20,108,-37],3,brass);
    p.braid(201,38,7,ink);p.ribbon(cream);
  }),
  'ae-abu-dhabi':outfit('白庭金边长披风',p=>{
    p.m.beam([0,142,-17],[0,61,-15],19,cream,32,24);
    for(const d of signs)p.cord([d*18,144,-36],[d*23,59,-39],2,brass);
    p.braid(202,37,9,cream);p.braid(208,38,5,ink);
  }),
  'de-hamburg':outfit('琴键燕尾领',p=>{
    p.scarf(ink,cream);
    for(const d of signs)p.cord([0,147,31],[d*13,151,28],5,red);
    for(const j of [-1,0,1])p.cord([3+j*5,120,-43],[1+j*5,127,-43],2,cream);
  }),
  'fr-nice':outfit('蔚蓝花帽',p=>{p.hat(56,229,tan);p.braid(201,38,7,sky);p.emblem(15,207,-36,13,rose,6,33)}),
  'es-seville':outfit('舞裙红花与发梳',p=>{
    p.emblem(21,211,-34,17,red,6,33);p.ribbon(ink);
    for(const x of [-18,-10,-2])p.cord([x,208,-29],[x,234,-36],3,brass,33);
  }),
  'it-naples':outfit('披萨师白布帽',p=>{
    p.m.lathe(0,0,[[199,36],[218,37],[232,46],[245,34],[245,0]],cream,33,8);
    p.braid(201,37,5,red);p.braid(144,33,8,jade,32);
  }),
  'pl-krakow':outfit('琥珀串与羽饰',p=>{
    p.plume(red);
    for(let i=-2;i<=2;i++)p.piece(i*6,127+i*i,31,5,6,5,brass);
  }),
  'us-dallas':outfit('孤星宽边牛仔帽',p=>{
    p.m.lathe(0,0,[[205,57],[199,48],[201,36],[234,28],[234,0]],tan,33,8);
    p.braid(202,37,6,ink);p.emblem(0,208,-37,10,brass,5,33);
  }),
  'us-austin':outfit('吉他拨片背带',p=>{
    p.cord([-23,146,-18],[26,82,-28],7,ink);
    for(let j=0;j<4;j++)p.emblem(-18+12*j,139-15*j,-31,6,brass,3);
    p.ear(orange);
  }),
  'us-san-antonio':outfit('彩船绳结披肩',p=>{p.scarf(mint,red);p.emblem(0,205,-39,13,orange,8,33)}),
  'us-phoenix':outfit('沙漠补水包',p=>{
    p.pack(orange,tan);p.piece(22,99,-42,11,32,15,sky);
    p.cord([22,131,-42],[26,152,-7],2,navy);p.braid(204,36,6,jade);
  }),
  'us-portland':outfit('玫瑰书袋',p=>{
    p.pack(cream,jade);p.emblem(0,109,-48,14,red,7);p.cord([-13,139,-38],[-15,149,-37],4,navy);
  }),
  'us-minneapolis':outfit('湖岸雪帽与耳罩',p=>{p.ear(red);p.braid(203,37,4,cream);p.braid(211,34,5,navy)}),
  'us-detroit':outfit('汽修连体服背标',p=>{
    p.piece(0,114,-30,48,22,6,navy);
    for(let i=-2;i<=2;i++)p.piece(i*8,119,-34,5,13,3,steel);
    p.braid(101,33,7,ink,32);
  }),
  'us-nashville':outfit('流苏马甲',p=>{
    p.piece(0,109,-31,51,29,7,tan);
    for(let j=-3;j<=3;j++)p.cord([7*j,112,-33],[8*j,84+4*(j%2),-36],2,brass);
    p.emblem(0,127,-36,12,cream,5);
  }),
  'us-orlando':outfit('天鹅羽饰帽',p=>{p.plume(cream);p.plume(cream,-1);p.braid(203,38,8,rose);p.ribbon(sky)}),
  'us-salt-lake-city':outfit('雪镜与肩背雪杖',p=>{
    p.piece(0,195,-34,52,15,11,navy,33);p.braid(197,39,7,sky);
    for(const d of signs){
      p.cord([d*23,66,-31],[-d*22,167,-38],2,steel);
      p.cord([-d*18,159,-37],[-d*26,176,-39],4,ink);
    }
  }),
  'us-pittsburgh':outfit('钢桥工装反光带',p=>{
    p.braid(99,34,8,brass,32);
    for(const d of signs)p.cord([d*17,141,-24],[-d*19,101,-31],4,cream);
    p.hat(43,227,brass);
  }),
  'us-baltimore':outfit('蟹笼双肩渔筐',p=>{
    p.pack(tan,cream);for(const y of [97,108,119])p.piece(0,y,-46,49,3,3,ink);
    p.emblem(0,111,-50,9,red,8);
  }),
  'us-st-louis':outfit('明轮船领航帽',p=>{p.hat(44,226,cream);p.braid(201,39,8,navy);p.emblem(0,208,-38,11,brass,8,33)}),
  'us-kansas-city':outfit('琴师黑礼帽',p=>{p.hat(47,246,ink);p.braid(208,37,7,plum);p.plume(cream)}),
  'us-charlotte':outfit('王冠镶宝石帽带',p=>{
    p.braid(211,34,7,brass);
    for(let i=0;i<7;i++){
      const v=i*tau/7;
      p.m.beam([31*Math.sin(v),214,31*Math.cos(v)],[31*Math.sin(v),232,31*Math.cos(v)],7,brass,33,1);
    }
    p.emblem(0,218,-35,7,plum,4,33);
  }),
  'us-cleveland':outfit('唱片耳机',p=>{p.ear(ink);for(const d of signs)p.piece(38*d,177,1,4,11,11,red,33)}),
  'us-san-jose':outfit('芯片工程师工作牌',p=>{
    p.piece(0,98,-32,34,35,5,jade);
    for(const d of signs)for(let j=0;j<3;j++)p.piece(d*19,105+8*j,-32,8,4,4,brass);
    p.piece(0,106,-37,17,17,6,ink);
  }),
  'us-sacramento':outfit('果园草帽',p=>{p.hat(57,227,brass);p.braid(202,38,6,jade);p.emblem(8,205,-38,10,orange,7,33)}),
  'us-anchorage':outfit('驭手毛皮护耳',p=>{
    p.braid(198,41,10,cream);for(const d of signs)p.cord([d*32,206,-7],[d*33,163,-13],9,tan,33);
    p.scarf(navy,sky);
  }),
  'us-tampa':outfit('灯塔红白救生带',p=>{
    p.pack(cream,red);
    for(const y of [98,115])p.piece(0,y,-47,47,6,5,red);
    p.braid(199,42,6,navy);
  }),
  'gb-leeds':outfit('呢绒格子围巾',p=>{
    p.scarf(jade,red);for(const d of signs)p.cord([d*8,143,-41],[d*8+21,102,-41],1,brass);
    p.braid(203,37,4,tan);
  }),
  'gb-bristol':outfit('热气球飞行眼镜',p=>{
    p.braid(201,39,8,ink);for(const d of signs)p.m.orb(d*15,208,34,10,10,sky,33,6,3);
  }),
  'gb-newcastle':outfit('邮差红色挎包',p=>{
    p.cord([24,147,-21],[-31,96,-29],4,ink);p.piece(-26,72,-22,34,29,25,red);
    p.piece(-26,89,-36,36,9,4,cream);p.braid(204,37,8,navy);p.emblem(-26,84,-39,6,brass,4);
  }),
  'gb-cardiff':outfit('水仙花别针',p=>{p.ribbon(red);p.emblem(-16,211,-39,13,brass,6,33);p.braid(201,38,8,jade)}),
  'gb-belfast':outfit('船厂蓝工帽',p=>{p.hat(41,231,navy);p.braid(201,40,5,cream);p.braid(101,34,7,orange,32)}),
  'gb-york':outfit('糖果条纹蝴蝶结',p=>{p.ribbon(rose);p.braid(201,39,7,cream);p.braid(210,35,6,rose)}),
  'gb-bath':outfit('温泉白浴巾',p=>{
    p.scarf(cream,sky);p.braid(202,38,8,cream);p.piece(21,208,-26,26,13,19,cream,33);
  }),
  'us-indianapolis':outfit('方格赛车服',p=>{
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)p.piece(i*14,102+13*j,-33,14,13,5,(i+j)%2?cream:ink);
    p.braid(201,37,5,red);
  }),
  'us-milwaukee':outfit('白翼双肩徽章',p=>{
    for(const d of signs)for(let i=0;i<4;i++)p.m.beam([0,111-i*3,-32],[d*(14+i*4),143-i*5,-34],4,cream,32,1);
    p.braid(201,39,6,sky);
  }),
  'us-memphis':outfit('鼓手斜挎鼓棒',p=>{
    p.pack(ink,navy);
    for(const d of signs)p.cord([8*d,111,-48],[21*d,167,-46],3,brass);
    p.braid(204,37,5,rose);
  }),
  'tw-taoyuan':outfit('桃花灯结',p=>{p.ribbon(rose);p.emblem(0,208,-44,14,rose,5,33);p.emblem(0,208,-47,6,brass,5,33)}),
  'tw-hsinchu':outfit('玻璃匠护目带',p=>{p.apron(tan);p.braid(202,39,6,navy);p.piece(0,202,34,46,14,9,mint,33)}),
  'tw-keelung':outfit('雨港防水背盖',p=>{
    p.pack(navy,orange);p.piece(0,116,-46,53,17,6,brass);p.braid(197,44,6,brass);
  }),
  'tw-yilan':outfit('葱摊小围裙',p=>{p.apron(jade);p.emblem(0,92,37,9,cream,5);p.ribbon(cream)}),
  'tw-chiayi':outfit('米铺交叉肩带',p=>{
    for(const d of signs)p.cord([21*d,147,-20],[-18*d,92,-31],4,cream);
    p.braid(92,34,8,red,32);p.piece(0,201,-34,46,9,8,red,33);
  }),
  'tw-taitung':outfit('音乐村彩织肩袋',p=>{
    p.pack(plum,red);for(const j of [0,1,2,3])p.piece(0,93+j*8,-48,43,6,4,[jade,brass,rose,mint][j]);
  }),
  'tw-nantou':outfit('采茶竹笠',p=>{
    p.m.lathe(0,0,[[194,54],[197,54],[231,14],[233,0]],brass,33,10);
    p.braid(204,47,4,jade);p.emblem(0,209,-43,9,jade,3,33);
  }),
  'tw-miaoli':outfit('山线列车长帽',p=>{
    p.m.lathe(0,0,[[198,39],[213,42],[225,35],[228,0]],navy,33,8);
    p.piece(0,195,36,58,6,31,ink,33);p.braid(199,41,6,brass);p.emblem(0,213,42,8,cream,5,33);
  }),
  'cn-jilin':outfit('雾凇雪晶披巾',p=>{p.scarf(sky,navy);p.emblem(0,207,-35,14,cream,6,33);p.braid(196,42,6,cream)}),
  'cn-luzhou':outfit('酒坊红封头巾',p=>{
    p.braid(197,42,12,red);p.ribbon(red);p.emblem(0,211,-42,9,brass,4,33);
  }),
};
