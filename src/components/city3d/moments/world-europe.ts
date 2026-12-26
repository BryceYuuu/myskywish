import {
  scene, front, arch, awning, stock, counter, lamp, garland, disk, pot, bike, table, parasol,
  tram, tide, hull, stack, market, signs, tau, cream, rust, ink, blue,
  sky, teal, jade, honey, rose, red, wood, wine, white, type M
} from './world-kit';
import type {Moment} from './types';

function clock(m:M,x:number,y:number,z:number,r:number,c:number,hour:number){
  disk(m,x,y,z,r+.024,honey,10,0,30);disk(m,x,y,z+.005,r,c,0,0,30);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    m.beam([x+.82*r*Math.sin(a),y+.82*r*Math.cos(a),z+.016],[x+.966*r*Math.sin(a),y+.966*r*Math.cos(a),z+.016],i%3?.006:.012,white);
  }
  for(const [a,d] of [[hour*tau/12,.541],[.88,.783]])m.beam([x,y,z+.022],[x+d*r*Math.sin(a),y+d*r*Math.cos(a),z+.022],.013,honey,10,.007);
  disk(m,x,y,z+.038,r*.085,cream,1);
}
export const europe:Record<string,Moment>={
  'it-venice':scene(['贡多拉渡口','貢多拉渡口','Gondola Landing','ゴンドラの渡し場'],'gulls',
    [[-.882,.814,2.78,red,'photo'],[.237,.79,-1.08,cream,'wave'],[1.189,.731,-2.272,teal,'look']],m=>{
      front(m,-.736,1.845,'arch',0xe9ab85,wine,.868);front(m,.989,1.512,'palace',cream,teal,.739);
      tide(m,.025,3.577,teal);hull(m,-.263,.223,2.166,ink,'gondola');
      for(const [x,z,y] of [[-1.501,.096,.821],[1.126,.309,.675],[1.536,.108,.913]]){
        for(let i=0;i<11;i++)m.lathe(x,z,[[i*y/11,.046],[(i+1)*y/11,.046]],i%2?cream:blue,0,8);
        m.lathe(x,z,[[y,.077],[y+.026,.068],[y+.111,.016]],honey,10,8);
      }
      garland(m,-1.429,1.491,.809,.035,11,[honey,white]);
    }),
  'it-florence':scene(['街角写生架','街角寫生架','Piazza Easels','広場のイーゼル'],'doves',
    [[-.746,.503,2.224,teal,'look'],[.087,.668,-1.7,cream,'photo'],[1.1,.606,-.753,rose,'chat']],m=>{
      front(m,0,3.198,'arcade',0xebac72,rust,.781);
      for(let i=-1;i<=1;i++){
        const x=i*.676;
        for(const s of signs)m.beam([x+s*.223,0,.239],[x,.69,.128],.016,wood);
        m.beam([x,0,.001],[x,.648,.143],.016,wood);
        m.box(x,.206,.216,.585,.035,.086,wood);
        m.box(x,.239,.211,.516,.371,.033,cream);
        m.box(x,.268,.234,.478,.312,.026,[sky,0xef9872,0x859ec9][i+1]);
        disk(m,x+.117,.507,.255,.056,cream);
        m.box(x,.278,.255,.473,.083,.025,i===0?wine:teal);
        disk(m,x-.079,.382,.276,.098,rust);
        m.box(x-.079,.291,.28,.21,.112,.011,white);
        m.box(x-.077,.473,.275,.029,.064,.018,cream);
      }
      parasol(m,-1.219,.139,teal,.448,.787);table(m,1.328,.165,red);
      pot(m,-1.507,.274,wood,.298,honey);lamp(m,1.298,.546,.078,.061);lamp(m,.91,.544,.079,.055);
    }),
  'it-milan':scene(['拱廊帽饰店','拱廊帽飾店','Galleria Milliner','回廊の帽子店'],'doves',
    [[-.817,.563,.541,red,'chat'],[-.172,.514,-2.474,cream,'look'],[.798,.643,-2.288,sky,'photo']],m=>{
      front(m,0,3.214,'dome',0xd9b080,teal,.839);
      awning(m,0,.648,-.054,2.306,ink,0x442e3a);
      counter(m,-.041,2.167,ink,.194);
      for(let i=-3;i<=3;i++){
        const x=i*.286-.041,y=.361-.024*Math.abs(i);
        m.lathe(x,.2,[[.174,.067],[.195,.017],[y,.012],[y+.021,.036]],honey,10,8);
        m.lathe(x,.2,[[y,.126],[y+.022,.123],[y+.027,.079],[y+.109,.072],[y+.114,0]],market[(i+3)%6],0,10);
        m.lathe(x,.2,[[y+.032,.081],[y+.054,.082]],ink,0,10);
        m.orb(x+.054,y+.064,.268,.028,.027,cream,0,5,2);
      }
      for(const s of signs)pot(m,s*1.35,.186,ink,.401,white);
    }),
  'at-vienna':scene(['咖啡馆夜曲','咖啡館夜曲','Café Nocturne','夜想曲のカフェ'],'leaves',
    [[-.503,.471,2.974,cream,'play'],[.546,.518,-1.681,rose,'look'],[1.106,.615,-1.223,teal,'sip']],m=>{
      front(m,0,3.271,'palace',0xeabb89,white,.759);
      awning(m,.911,.595,-.091,1.145,wine);
      m.box(-.399,.187,.117,1.083,.266,.256,ink);
      m.box(-.399,.424,.119,1.132,.042,.289,wood);
      for(const s of signs){
        m.box(-.399+s*.482,0,.148,.066,.232,.289,ink);
        lamp(m,-.399+s*.402,.561,.092,.07);
      }
      for(let i=0;i<28;i++){
        const x=-.871+i*.035;
        m.box(x,.218,.312,.033,.022,.149,white);
        if(![2,6].includes(i%7))m.box(x+.018,.24,.272,.014,.018,.092,ink);
      }
      m.box(-.399,.321,.256,.238,.134,.011,white);
      for(let i=-2;i<3;i++)m.box(-.399,.386+i*.018,.263,.194,.007,.01,wood);
      table(m,.882,.214,wine,'tea');pot(m,1.482,.104,wood,.361,red);
      garland(m,-1.386,1.419,.716,.163,9,[honey,white]);bike(m,-1.337,.194,teal);
    }),
  'cz-prague':scene(['星盘钟楼','星盤鐘樓','Astronomical Clock','天文時計の塔'],'swallows',
    [[-.674,.533,2.156,teal,'photo'],[.156,.657,-2.933,white,'look'],[.97,.541,.641,rose,'walk']],m=>{
      front(m,0,1.168,'nordic',0xc39568,ink,.859);
      for(const s of signs)front(m,s*1.142,1.044,'arch',s<0?cream:0xf3ad84,wine,s<0?.633:.733);
      m.box(0,.042,.012,.759,.84,.212,0x836044);
      clock(m,0,.632,.128,.263,0x264968,10);
      disk(m,0,.563,.144,.151,sky,0,.142,25);disk(m,.123,.502,.155,.051,honey,1);
      clock(m,0,.18,.126,.143,teal,7);
      for(const s of signs){
        m.box(s*.37,.017,.14,.072,.856,.091,cream);lamp(m,s*.373,.867,.138,.052);
        pot(m,1.461*s,.23,wood,.267,red);
      }
      stock(m,-.892,.791,wood,.134,4,'drums');table(m,.998,.127,teal);
    }),
  'hu-budapest':scene(['多瑙黄电车','多瑙黃電車','Danube Yellow Tram','ドナウの黄色い電車'],'leaves',
    [[-.716,.734,2.726,blue,'wave'],[.236,.72,-1.921,cream,'photo'],[1.285,.573,-1.37,red,'look']],m=>{
      front(m,-.112,3.101,'dome',cream,rust,.793);
      tram(m,-.22,.241,honey,1.963);
      for(const x of [-1.48,1.351]){
        m.lathe(x,.245,[[0,.053],[.138,.041],[.173,.018],[.895,.018],[.991,.008]],ink,0,7);
        m.beam([x,.698,.243],[x,.842,.404],.012,ink);lamp(m,x,.816,.415,.059);
      }
      m.beam([-1.479,.85,.245],[1.351,.85,.245],.008,ink);
      bike(m,1.087,.136,red,true);pot(m,1.601,.102,teal,.33,white);
    }),
  'de-munich':scene(['蓝白碱水铺','藍白鹼水鋪','Bavarian Pretzels','プレッツェルの屋台'],'doves',
    [[-.623,.54,2.61,blue,'look'],[.146,.693,-1.837,cream,'photo'],[1.254,.535,-.543,rose,'sip']],m=>{
      front(m,-.529,2.197,'timber',cream,wood,.801);front(m,1.167,1.076,'nordic',0xeab56d,wine,.619);
      awning(m,-.524,.675,-.077,2.121,blue);
      stock(m,-.472,1.814,wood,.167,7,'bread');
      for(let i=0;i<5;i++){
        const x=-1.114+i*.321;
        m.box(x,.298,.217,.012,.242,.015,wood);
        for(const s of signs){
          disk(m,x+s*.056,.376,.233,.077,0xb85921,0,.045,12);
          m.beam([x-s*.096,.433,.254],[x+s*.079,.314,.254],.019,0xd68134);
        }
      }
      table(m,.993,.207,blue);stack(m,1.464,.173,wood,.374);
      garland(m,-1.506,1.413,.767,.213,19,[blue,white],true);
    }),
  'dk-copenhagen':scene(['新港彩帆','新港彩帆','Nyhavn Sails','ニューハウンの帆'],'gulls',
    [[-.851,.857,2.146,red,'look'],[.147,.804,-2.256,sky,'photo'],[1.164,.56,.921,cream,'wave']],m=>{
      for(let i=-2;i<=2;i++)front(m,.676*i,.616,i===0?'canal':'nordic',[honey,red,blue,cream,teal][i+2],ink,[.746,.891,.84,.646,.771][i+2]);
      tide(m,-.632,2.231,blue);hull(m,-.612,.201,1.734,wine,'double');
      table(m,.912,.153,blue);bike(m,1.449,.203,red,true);
      garland(m,-1.453,1.629,.647,.039,15,[red,white],true);
    }),
  'no-oslo':scene(['冰白滨台','冰白濱臺','Fjord Promenade','フィヨルドの白い岸辺'],'snow',
    [[-.758,.731,2.417,rose,'photo'],[.127,.576,-1.373,white,'look'],[.997,.615,-.243,blue,'sip']],m=>{
      front(m,.643,2.12,'flat',white,teal,.798);
      for(let i=0;i<7;i++){
        const x=-1.583+i*.278,h=.199+i*.123;
        m.box(x,0,-.349,.276,h,.785,i%2?0xb5d9dc:sky);
        m.box(x,h,-.362,.281,.065,.838,white);
        m.box(x,.017,.057,.235,h-.057,.04,blue,3);
      }
      tide(m,-.872,1.796,teal);hull(m,-.839,.326,1.423,white,'cabin');
      for(let j=0;j<3;j++)m.beam([-.992+.123*j,.454,.291],[-.915+.123*j,.636,.284],.022,red,0,.031);
      parasol(m,.652,.096,teal,.429,.642,white);table(m,.649,.156,sky,'tea');
      bike(m,1.349,.251,wine,true);pot(m,1.622,.059,blue,.256,white);
    }),
  'ie-dublin':scene(['红门竖琴馆','紅門豎琴館','Red Door Harp','赤い扉のハープ亭'],'leaves',
    [[-.792,.534,.78,cream,'play'],[-.193,.537,-1.917,blue,'look'],[.873,.581,-.737,red,'sip']],m=>{
      front(m,-.413,2.257,'loft',0x9a2025,ink,.859);front(m,1.183,.85,'arch',jade,cream,.686);
      m.box(-.297,.465,.017,.864,.354,.123,jade);
      m.box(-.297,.447,.041,.911,.04,.136,honey,10);
      for(const s of signs){
        m.beam([-.297,.477,.087],[-.297+s*.247,.786,.087],.021,honey,10);
        lamp(m,-.297+.667*s,.561,.119,.066);
      }
      m.beam([-.544,.785,.087],[-.049,.785,.087],.023,honey,10);
      for(let i=-4;i<5;i++)m.box(-.295+i*.043,.477+Math.abs(i)*.053,.094,.008,.304-.053*Math.abs(i),.01,cream);
      for(const x of [-1.333,-.977,1.345])stack(m,x,.151,wood,.298);
      table(m,.809,.171,jade);pot(m,.226,.127,jade,.341,red);
    }),
  'be-brussels':scene(['金边华夫铺','金邊華夫鋪','Golden Waffles','黄金のワッフル店'],'doves',
    [[-.892,.493,.557,white,'sip'],[-.11,.514,-2.568,rose,'look'],[.612,.663,-1.819,teal,'photo']],m=>{
      for(let i=-1;i<=1;i++)front(m,i*1.051,.983,'canal',[0xb56e45,cream,0xc98f52][i+1],wood,i===0?.876:.682);
      awning(m,0,.595,-.076,1.84,red);
      counter(m,0,1.582,wood,.214);
      for(let i=-3;i<=3;i++){
        const x=i*.214;
        m.box(x,.174,.228,.184,.186,.051,i%2?0xe4983f:0xc77735);
        for(let j=-2;j<=2;j++){
          m.box(x+j*.032,.176,.251,.009,.181,.012,honey);
          m.box(x,.264+j*.032,.251,.18,.009,.012,honey);
        }
        m.orb(x,.357,.224,.059,.067,white,0,6,3);m.orb(x+.029,.406,.213,.029,.028,red,0,5,3);
      }
      table(m,-1.216,.161,rose);pot(m,1.212,.154,wood,.362,red);
    }),
  'is-reykjavik':scene(['彩虹毛衣店','彩虹毛衣店','Rainbow Knitwear','虹通りのニット店'],'snow',
    [[-.712,.615,2.217,rose,'photo'],[.275,.551,-2.351,sky,'look'],[.995,.649,-1.218,cream,'chat']],m=>{
      for(let i=-1;i<=1;i++)front(m,1.133*i,1.043,'nordic',[blue,white,rust][i+1],i===0?red:ink,.817-.218*Math.abs(i));
      for(let i=0;i<6;i++){
        const x=(i-2.5)*.211,c=[red,0xff8131,honey,jade,blue,0x934192][i];
        m.box(x,-.008,.467,.209,.009,.889,c);
        m.box(x,.305,.109,.152,.202,.052,c);m.box(x,.382,.11,.203,.106,.052,c);
        for(let j=-1;j<=1;j++)disk(m,x+j*.045,.42,.142,.022,white,0,0,4);
        m.box(x,.307,.138,.151,.018,.009,cream);
      }
      m.box(0,.504,.1,1.502,.026,.055,wood);
      for(const s of signs)m.box(.724*s,0,.101,.049,.584,.059,wood);
      garland(m,-1.469,1.478,.657,.086,11,[honey,white]);
      stock(m,-1.144,.682,blue,.207,4,'boxes');bike(m,1.235,.176,teal,true);
    }),
};
