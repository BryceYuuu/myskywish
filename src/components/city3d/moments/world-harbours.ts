import {
  scene, front, arch, awning, stock, counter, lamp, garland, disk, palm, pot, bike, table,
  parasol, tram, tide, hull, stack, wheel, market, signs, tau, cream, rust,
  ink, blue, sky, teal, jade, honey, rose, red, wood, wine, white
} from './world-kit';
import type {Moment} from './types';

export const harbours: Record<string,Moment>={
  'in-mumbai':scene(['海门黑黄车','海門黑黃車','Taxi by the Gateway','海門の黄黒タクシー'],'gulls',
    [[-.65,.62,.86,white,'wave'],[.2,.71,-1.9,teal,'look'],[1.21,.52,-.5,rose,'sip']],m=>{
      front(m,-.68,1.7,'dome',0xbd794c,teal,.756);
      front(m,1.014,1.6,'arch',cream,rust,.59);
      palm(m,1.5,.08,1.078);
      tram(m,-.39,.237,ink,.919,'oldtimer');
      m.box(-.39,.339,.237,.586,.058,.461,honey);
      m.box(-.39,.397,.237,.144,.048,.092,honey,1);
      m.box(-.39,.225,.474,.861,.039,.016,honey);
      awning(m,.811,.514,-.087,.915,rust);
      stock(m,.814,.764,teal,.21,4,'bowls');
      pot(m,-1.41,.139,wood,.33,honey);
    }),
  'in-new-delhi':scene(['红砂岩花市','紅砂岩花市','Marigold Court','マリーゴールドの庭'],'butterflies',
    [[-.47,.65,.7,rose,'chat'],[.12,.59,-1.1,white,'chat'],[1.28,.75,-1.83,blue,'photo']],m=>{
      front(m,0,1.47,'dome',rust,cream,.797);
      for(const s of signs){
        front(m,s*1.242,.93,'arcade',rust,cream,.578);
        parasol(m,1.085*s,.184,s<0?rose:rust,.325,.526,honey);
        pot(m,s*1.541,.178,teal,.312);
        pot(m,s*.811,.327,red,.273,honey);
        for(let i=0;i<4;i++){
          const x=s*(.184+.132*i);
          m.box(x,.101,.036,.026,.475,.029,wood);
          for(let j=0;j<6;j++)m.orb(x,.55-j*.062,.047,.037,.036,j===2?rose:honey,0,5,2);
        }
      }
      garland(m,-1.534,1.534,.687,.086,16,[honey,red,cream],true);
    }),
  'it-rome':scene(['拱廊冰淇淋','拱廊冰淇淋','Gelato under the Arches','回廊のジェラート'],'doves',
    [[-.2,.582,-2.64,blue,'look'],[.32,.65,-.92,cream,'chat'],[-1.23,.539,.341,red,'walk']],m=>{
      front(m,-.693,2.034,'arcade',0xe7a06a,rust,.884);
      front(m,1.076,1.339,'palace',0xe8bc72,jade,.644);
      awning(m,-.438,.704,-.079,1.636,jade,cream,.482);
      counter(m,-.376,1.058,wine,.208);
      for(let i=0;i<5;i++){
        const x=(i-2)*.173-.376;
        m.lathe(x,.219,[[.174,.018],[.303,.052],[.31,.055]],0xd19a50,0,8);
        m.orb(x,.325,.219,.059,.057,[rose,cream,jade,rust,honey][i],0,8,4);
      }
      for(const s of signs)disk(m,-.376+s*.37,.065,.331,.06,ink);
      bike(m,-1.343,.128,rust,true);table(m,1.063,.227,jade);parasol(m,1.353,.134,red,.331);
      pot(m,.466,.13,wood,.273,rose);
    }),
  'jp-kyoto':scene(['枫下和伞','楓下和傘','Parasols under Maples','紅葉と和傘'],'leaves',
    [[-.18,.649,-2.35,wine,'fan'],[.46,.66,-2.1,cream,'photo'],[-1.02,.583,1.63,teal,'look']],m=>{
      front(m,-.59,1.926,'machiya',0xc8915e,ink,.736);
      front(m,1.051,1.204,'tile',white,wood,.529);
      for(let i=0;i<3;i++){
        const x=(i-1)*.507-.504,y=i===1?.309:.278,c=[wine,cream,teal][i];
        m.box(x,0,.204,.032,y,.032,wood);
        disk(m,x,y,.234,.225,c,0,0,24);
        disk(m,x,y,.24,.203,i===1?red:cream,0,.185,24);
        for(let j=0;j<18;j++){
          const a=j*tau/18;
          m.beam([x,y,.277],[x+.223*Math.sin(a),y+.223*Math.cos(a),.236],.0037,wood);
        }
        disk(m,x,y,.285,.031,honey,10);
      }
      parasol(m,1.142,.19,wine,.371,.601,red);
      table(m,.671,.219,cream,'tea');pot(m,-1.466,.172,wood,.357,red);
    }),
  'jp-tokyo':scene(['赤灯小巷','赤燈小巷','Red Lantern Alley','赤提灯の路地'],'swallows',
    [[-.676,.572,2.591,sky,'sip'],[-.29,.659,-1.718,cream,'chat'],[.65,.592,-2.164,wine,'look'],[1.486,.717,-1.383,jade,'walk']],m=>{
      front(m,-1.161,1.114,'loft',0x575968,ink,.964);
      front(m,.116,1.343,'machiya',0xad6b3e,ink,.673);
      front(m,1.328,.948,'flat',0x725355,wood,.81);
      for(const [x,c] of [[-1.45,rose],[-.811,sky],[1.136,red],[1.574,cream]]){
        m.box(x,.476,-.017,.142,.582,.093,ink);
        m.box(x,.491,.035,.118,.55,.037,c,11);
        for(let i=0;i<3;i++)disk(m,x,.587+i*.162,.056,.04,ink,0,.027,8);
        m.beam([x,.559,-.172],[x,.559,-.01],.019,wood);
        m.beam([x,.835,-.22],[x,.835,-.01],.019,wood);
      }
      for(let i=0;i<5;i++)m.box(-.291+.201*i,.368,.039,.184,.184,.02,wine,4);
      stock(m,.11,1.174,wood,.228,6,'bowls');
      garland(m,-.701,.916,.667,.18,9,[red,red,honey]);
      bike(m,-1.239,.218,teal,true);
    }),
  'ke-nairobi':scene(['珠饰工坊','珠飾工坊','Beadwork Courtyard','ビーズ工房'],'butterflies',
    [[-.54,.51,1.43,blue,'look'],[.011,.652,-2.829,honey,'photo'],[.81,.499,-.614,white,'wave']],m=>{
      front(m,.672,1.753,'arcade',0xc98248,ink,.684);
      front(m,-1.046,1.46,'flat',0xe4b962,teal,.796);
      awning(m,-.209,.691,-.082,1.93,red,ink,.374);
      counter(m,-.106,1.497,teal,.201);
      for(let i=-2;i<=2;i++){
        const x=-.106+i*.284;
        m.box(x,.161,.157,.018,.308,.027,wood);
        for(let n=0;n<4;n++)disk(m,x,.326,.18+n*.002,.122-n*.021,market[(n+i+6)%6],0,.102-n*.021);
      }
      stock(m,1.058,.59,wood,.144,3,'drums');palm(m,-1.478,.112,.935);
    }),
  'kr-seoul':scene(['南山锁墙','南山鎖牆','Namsan Love Locks','南山の恋の鍵'],'petals',
    [[-.168,.609,-2.742,rose,'wave'],[.119,.607,2.76,cream,'look'],[-.931,.845,2.171,teal,'photo']],m=>{
      front(m,-1.156,1.097,'tile',white,teal,.514);
      front(m,1.156,1.107,'tile',red,ink,.628);
      for(const s of signs)m.box(s*.809,0,.188,.048,.816,.045,ink);
      for(let i=0;i<=5;i++)m.box(0,.136+i*.106,.199,1.631,.016,.02,wood);
      for(let i=0;i<=14;i++){
        const x=(i-7)*.106;
        m.box(x,.133,.205,.009,.534,.012,ink);
        for(let j=0;j<=4;j++){
          const y=.145+j*.105;
          if((Math.abs(i-7)>j+2)||(j===4&&Math.abs(i-7)<2))continue;
          m.box(x,y,.225,.082,.062,.043,[red,rose,cream][(i*2+j)%3]);
          arch(m,x,y+.061,.232,.022,honey,.008,10);
        }
      }
      garland(m,-.808,.808,.839,.2,9,[rose,cream,red]);
      pot(m,-1.342,.245,blue);pot(m,1.383,.234,wood);
    }),
  'mx-mexico-city':scene(['剪纸长街','剪紙長街','Papel Picado Lane','切り紙の通り'],'butterflies',
    [[-1.227,.536,.619,rose,'wave'],[-.456,.731,1.814,teal,'photo'],[.411,.529,-.823,white,'play']],m=>{
      front(m,-1.171,1.16,'arch',rose,teal,.75);
      front(m,-.008,1.063,'flat',honey,blue,.94);
      front(m,1.091,1.052,'palace',sky,wine,.63);
      garland(m,-1.591,1.539,.745,.143,22,market,true);
      garland(m,-1.55,1.59,.842,.034,17,[rose,sky,honey]);
      stock(m,-.667,.845,wine,.18,5,'fruit');
      pot(m,1.415,.144,blue,.341,honey);
      // A seven-point piñata under the centre span.
      m.beam([.507,.619,.159],[.507,.458,.159],.006,wood);
      m.orb(.507,.38,.161,.111,.105,rose,0,9,4);
      for(let i=0;i<7;i++){
        const a=tau*i/7;
        m.beam([.507+.07*Math.cos(a),.38+.07*Math.sin(a),.16],[.507+.23*Math.cos(a),.38+.23*Math.sin(a),.186],.052,market[i%6],0,.005);
      }
    }),
  'ng-lagos':scene(['剧场鼓坊','劇場鼓坊','Theatre Drum Makers','劇場前の太鼓工房'],'swallows',
    [[-.788,.51,-1.252,sky,'chat'],[-.19,.659,2.73,white,'look'],[.629,.513,-.88,honey,'play']],m=>{
      front(m,-.829,1.811,'deco',0xdf9751,teal,.712);front(m,.93,1.58,'arch',jade,cream,.643);
      for(let i=-2;i<=2;i++){
        const x=.438*i;
        m.box(x,.207,.058,.369,.39,.019,market[(i+3)%6],4);
        for(const s of signs)m.beam([x+s*.129,.267,.083],[x,.523,.083],.016,cream);
      }
      stock(m,0,1.373,red,.266,7,'drums');
      palm(m,1.408,.17);stack(m,-1.364,.159,wood,.373);garland(m,-1.391,1.47,.66,.244,12,market,true);
    }),
  'nl-amsterdam':scene(['运河花车','運河花車','Tulip Cycle Stand','運河の花自転車'],'petals',
    [[.147,.655,-2.04,rust,'photo'],[.859,.743,-1.519,teal,'walk'],[-1.219,.634,.417,honey,'look']],m=>{
      front(m,-1.09,1.014,'canal',rust,ink,.749);
      front(m,.026,1.091,'canal',0x2d5360,white,.886);
      front(m,1.12,.984,'timber',0xcc7039,wood,.757);
      for(const s of signs)bike(m,s*1.116,.225,s<0?red:teal,true);
      for(let i=0;i<5;i++)pot(m,(i-2)*.202,.102,wood,.25+.059*(i%2),[red,honey,rose,cream,red][i]);
      awning(m,.013,.672,-.1,1.123,jade);
    }),
  'nz-auckland':scene(['白帆码头','白帆碼頭','White Sails Wharf','白帆の桟橋'],'gulls',
    [[-.994,.798,.736,cream,'wave'],[-.164,.811,-2.581,blue,'photo'],[1.116,.85,-1.94,honey,'look']],m=>{
      tide(m,-.573,2.461,teal);hull(m,-.668,.061,1.74,blue,'sail');
      front(m,1.19,.975,'nordic',red,white,.611);
      stack(m,.997,.208,wood);pot(m,1.623,.125,blue);
      m.box(.595,.021,.15,.043,1.08,.061,wood);
      garland(m,-.663,.589,.922,.041,9,[red,white,blue],true);
      // Timber float, coiled lines and a chain of fenders on the yacht.
      m.box(-1.626,.02,-.194,.237,.039,.983,wood);
      for(let i=0;i<8;i++)m.box(-1.626,.057,-.632+i*.117,.247,.023,.108,0xc9915c);
      for(let i=0;i<3;i++){
        const z=-.598+.388*i;
        m.lathe(-1.669,z,[[.058,.041],[.268,.043],[.268,0]],wood,0,8);
        for(let j=0;j<3;j++)m.lathe(-1.669,z,[[.141+j*.027,.049],[.153+j*.027,.055],[.166+j*.027,.049]],cream,0,8);
      }
      for(let j=0;j<7;j++){
        const x=-1.238+j*.191,z=.274-.012*(j-3)**2;
        m.beam([x,.221,z-.027],[x,.144,z],.005,wood);
        m.orb(x,.118,z,.034,.063,j%2?red:white,0,6,3);
      }
      garland(m,.616,1.618,.643,.05,6,[white,honey]);
      disk(m,1.298,.364,.11,.145,red,0,.087);
      for(const s of signs)m.box(1.298+s*.135,.318,.121,.034,.078,.021,white);
    }),
  'nz-wellington':scene(['山坡红缆车','山坡紅纜車','Hillside Cable Car','丘の赤いケーブルカー'],'leaves',
    [[-.558,.687,2.4,blue,'wave'],[.213,.723,-1.119,honey,'look'],[1.27,.554,-1.279,white,'photo']],m=>{
      front(m,-.783,1.65,'nordic',0xcaaf84,wine,.62);
      front(m,.905,1.592,'timber',white,jade,.771);
      tram(m,-.305,.225,red,1.543,'funicular');
      pot(m,-1.421,.137,teal);pot(m,1.41,.133,rust,.315);
      m.box(.888,0,.133,.047,.841,.042,wood);
      bike(m,.92,.327,jade,true);
      garland(m,-1.511,-.243,.679,-.027,5,[white,honey]);
      disk(m,.888,.848,.157,.126,white);disk(m,.888,.848,.163,.119,red,0,.089);disk(m,.888,.848,.179,.049,red);
    }),
  'pe-lima':scene(['木阳台织市','木陽台織市','Balcony Textile Market','木のバルコニーと織物市'],'doves',
    [[-.132,.575,2.846,sky,'look'],[-.606,.817,.91,red,'chat'],[1.153,.58,-1.842,wood,'photo']],m=>{
      front(m,0,3.307,'arch',0xdf9837,wood,.86);
      for(const s of signs){
        m.box(s*1.143,.558,-.045,.883,.382,.333,wood);
        for(let i=-3;i<=3;i++)m.box(s*1.143+i*.117,.656,.127,.087,.204,.021,honey,3);
        m.box(s*1.143,.926,-.048,.948,.047,.398,wine);
        pot(m,s*1.324,.329,blue,.246,red);
      }
      stock(m,0,1.441,teal,.193,6,'boxes');
      for(const s of signs){
        for(let i=-3;i<=3;i++){
          const x=s*1.143+i*.113;
          disk(m,x,.601,.129,.048,cream,0,.032,4);
          m.box(x,.871,.127,.101,.035,.022,0xc48d51);
        }
        lamp(m,s*.626,.678,.051,.06);
      }
      for(let i=-3;i<=3;i++)m.box(0,.466+.039*i,.037,.641,.038,.027,market[(i+6)%6],4);
    }),
  'ph-manila':scene(['马尼拉彩车','馬尼拉彩車','Jeepney Stop','マニラのジプニー'],'swallows',
    [[-.43,.667,-2.94,white,'look'],[.834,.662,-.669,rose,'fan'],[1.395,.534,-1.3,blue,'wave']],m=>{
      front(m,-.837,1.701,'palace',cream,ink,.689);front(m,.867,1.578,'arcade',honey,wood,.751);
      tram(m,.04,.236,blue,1.285,'bus');
      m.box(.781,.121,.236,.223,.171,.419,red);wheel(m,.785,.078,.451,.078);
      m.box(.037,.561,.236,1.314,.033,.469,red);
      for(let i=-5;i<=5;i++)disk(m,.105*i,.176,.47,.037,market[(i+6)%6]);
      m.box(.007,.594,.236,.328,.096,.152,honey,1);
      for(const s of signs){
        for(let i=0;i<4;i++)disk(m,.251*s+.076*i*s,.646,.341,.041,white,10,.024,10);
        m.box(.349*s,.59,.237,.328,.035,.265,teal);
        lamp(m,s*.471,.656,.349,.032);
      }
      palm(m,-1.413,.061,.976);
      pot(m,1.417,.194,jade,.24,honey);
    }),
  'pt-lisbon':scene(['黄电车站','黃電車站','Yellow Tram Stop','黄色い市電の停留所'],'gulls',
    [[-.845,.644,.51,blue,'wave'],[.144,.613,2.151,rose,'photo'],[.978,.69,-2.07,teal,'walk']],m=>{
      front(m,-1.063,1.22,'palace',cream,blue,.82);front(m,.633,2.063,'arcade',0xffc966,rust,.714);
      tram(m,-.185,.221,honey,1.39);
      for(let i=0;i<7;i++)for(let j=0;j<4;j++){
        const x=.757+i*.121,y=.126+j*.12;
        m.box(x,y,-.012,.119,.118,.044,white);
        disk(m,x,y+.055,.012,.049,blue,0,.015,4);
      }
      m.box(-1.388,0,.286,.053,.868,.067,teal);
      lamp(m,-1.388,.93,.286,.065);
    }),
  'se-stockholm':scene(['彩屋热饮','彩屋熱飲','Old Town Cocoa','旧市街のココア'],'snow',
    [[-.217,.532,1.2,red,'sip'],[.329,.571,-1.246,teal,'sip'],[-1.426,.531,.998,cream,'walk']],m=>{
      front(m,-1.085,1.017,'nordic',honey,ink,.826);front(m,.031,1.101,'canal',rust,white,.881);front(m,1.129,.946,'nordic',0xdeb28b,teal,.641);
      awning(m,0,.533,-.098,1.055,wine);
      for(const s of signs){table(m,s*.911,.156,wine);pot(m,s*1.474,.116,teal,.267,white);}
      garland(m,-1.41,1.473,.824,.168,10,[cream,honey]);
    }),

  'th-bangkok':scene(['湄南长尾船','湄南長尾船','Chao Phraya Longtail','川辺のロングテール船'],'fireflies',
    [[-.331,.832,2.397,cream,'photo'],[.538,.812,-2.713,rose,'fan'],[1.347,.507,-1.411,blue,'wave']],m=>{
      tide(m,-.61,2.382,teal);hull(m,-.741,.016,1.611,rust,'awning');
      m.beam([.529,.078,.043],[-.219,.26,.051],.021,ink);
      m.box(-.049,.177,.079,.131,.129,.127,ink);
      for(let i=0;i<4;i++)m.box(-1.486+i*.032,.151,.019,.029,.116,.107,market[i],4);
      front(m,1.187,1.04,'thai',cream,rust,.704);palm(m,1.501,.116,.739);
      stock(m,.894,.563,wood,.169,3,'fruit');
      garland(m,-1.083,-.359,.409,.207,5,[rose,honey]);
    }),
  'tr-istanbul':scene(['穹顶灯铺','穹頂燈鋪','Mosaic Lamp Bazaar','モザイクランプ店'],'doves',
    [[-.893,.602,1.545,red,'chat'],[-.184,.541,-2.96,white,'look'],[.641,.655,-2.49,blue,'photo']],m=>{
      front(m,0,1.338,'dome',0xe8ad77,teal,.796);
      for(const s of signs){
        front(m,s*1.213,.994,'arch',0xc47757,ink,.619);
        table(m,s*1.197,.173,red,'tea');
      }
      for(let i=-3;i<=3;i++){
        const x=i*.192,y=.463+.126*Math.cos(i*2);
        m.beam([x,.726,-.158],[x,.712,.175],.011,wood);
        m.beam([x,.712,.172],[x,y,.172],.005,honey,10);
        lamp(m,x,y,.172,.078,market[i+3]??sky);
        m.lathe(x,.172,[[y-.026,.081],[y+.006,.081]],honey,10,10);
      }
      stock(m,0,1.186,teal,.231,6,'bowls');
    }),
  'vn-hanoi':scene(['花市单车','花市單車','Flower Seller’s Bicycle','花売りの自転車'],'petals',
    [[-.681,.495,-2.531,white,'fan'],[.202,.636,-1.3,blue,'chat'],[.992,.665,-1.749,wine,'walk']],m=>{
      front(m,-.51,2.14,'palace',0xf0bd64,teal,.745);front(m,1.131,1.009,'loft',0xd0775b,jade,.83);
      bike(m,-.411,.248,teal,true);bike(m,.982,.183,red,true);
      for(let i=0;i<5;i++)pot(m,-.91+.308*i,.037,wood,.302+.069*Math.cos(i),[red,white,rose,honey,red][i]);
      parasol(m,-1.356,.146,cream,.341,.577,0xf1c991);
      awning(m,1.082,.629,-.082,.891,teal);
    }),
  'za-cape-town':scene(['彩巷阶梯','彩巷階梯','Bo-Kaap Steps','カラフルな石段'],'gulls',
    [[-.361,.64,1.793,blue,'photo'],[.423,.534,-.468,rose,'wave'],[1.162,.563,-1.576,cream,'chat']],m=>{
      for(let i=-1;i<=1;i++){
        const x=i*1.129;
        front(m,x,1.073,'flat',[rose,teal,honey][i+1],ink,.619+.122*(i+1));
        for(let j=0;j<4;j++)m.box(x,0,.212-j*.076,.42,.035*(j+1),.086,white);
        m.box(x,.124,-.045,.234,.325,.072,[blue,honey,red][i+1]);
        disk(m,x,.383,.001,.072,cream,0,.053);
        pot(m,x+.352,.134,blue,.267,wine);
      }
      for(const i of [-1,0,1])lamp(m,1.129*i,.539+i*.063,.038,.043);bike(m,-.593,.297,jade);
    }),
};
