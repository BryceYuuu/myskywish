import {eastCraft} from '../carving/east-craft';
import type {Moment, Mood, Visitor} from './types';
import {type M, type V, at, lamp, cream as C, brass as G, red as R, wood as W, ink as I, jade as J, paper as P,
  sides, tau, drape, screen, court, arch, awning, arcade, disc, clock, parasol, plant, deck, counter, canopy} from './east-space';
import {beacon,avenueLamp,kite,cart,tea,trays,books,bike,tram,sampan,camera,music,cab,panda,cargo,pages,pavilion,wharf,ribbon,ticker} from './east-market';

const B=0x3974ae, A=0xeb8739, F=0xf67e95, T=0x56b7b3, L=0x759450, VIO=0x8068ab, D=0x9d3938;
const scene=(title:Moment['title'],mood:Mood,people:Visitor[],build:(m:M)=>void):Moment=>({
  title,mood,people,
  build(m){
    // Seat the ends of splayed legs and wheel rims flush with the pavement.
    const start=m.xyz.length;
    build(m);
    for(let i=start+1;i<m.xyz.length;i+=3)if(m.xyz[i]<0)m.xyz[i]=0;
  },
});
// The seven panels use the same folded hem for the cloth and its tassels.
function tartanZ(i:number,u:number,t:number){
  return .168+.015*Math.sin(15*u+i*.73+t)*(.86-.38*t)+.014*t;
}

export const east:Record<string,Moment>={
  'cn-beijing':scene(['胡同风筝铺','胡同風箏鋪','Hutong Kite Shop','胡同の凧屋'],'swallows',
    [[-.77,.51,2.43,J,'photo'],[-.42,.55,-2.84,G,'wave'],[.61,.74,2.56,R,'look'],[1.16,.62,-1.76,P,'chat']],m=>{
      court(m,-.26,2.65,0x8b8680,0x97261e,I,.56);
      counter(m,-.123,.218,1.019,R);
      kite(m,-.184,.588,.265,.39,0x1779a0,true);
      kite(m,.356,.462,.29,.26,0xd52926);
      kite(m,-1.345,1.002,.157,.353,R,true);
      plant(m,-1.617,.086,L,.517,'bamboo');
      cart(m,1.121,.012,.727,0x933028);
      for(let i=0;i<6;i++){
        const x=.85+.109*i,h=.482-.024*(i%3);
        m.beam([x,.217,.012],[x,h,.012],.007,G);
        for(let j=0;j<4;j++)m.orb(x,h-.058*j,.012,.027,.03,0xe33621,11,6,3);
      }
      drape(m,-.25,.463,.2,1.73,G);
    }),
  'cn-shanghai':scene(['外滩照相馆','外灘照相館','Bund Photo Studio','外灘の写真館'],'gulls',
    [[-.45,.648,-2.52,R,'photo'],[.523,.551,-.43,C,'wave'],[.71,.505,-.88,J,'chat'],[1.46,.716,-1.98,G,'walk']],m=>{
      arcade(m,-.376,2.33,3,0xcba384,I,'deco',.718);
      awning(m,-.384,.584,-.036,1.296,D);
      at(m,-.31,0,.284,.41,()=>camera(m,0,0),.46);
      for(const side of sides){
        m.box(-.383+side*.812,.132,.059,.269,.306,.058,W);
        disc(m,-.383+side*.812,.308,.101,.094,G,side>0?B:C);
      }
      at(m,1.186,0,.174,-.28,()=>cargo(m,0,0,0x683130),.61);
      plant(m,-1.601,.229,F,.332);
    }),
  'cn-hangzhou':scene(['西湖炒茶坊','西湖炒茶坊','West Lake Tea Roasting','西湖の製茶小屋'],'fireflies',
    [[-.853,.592,2.665,J,'look'],[-.092,.491,-1.711,A,'fan'],[.736,.64,2.1,C,'sip'],[1.315,.635,-1.85,B,'chat']],m=>{
      court(m,-.53,2.19,P,W,0x26514c,.498);
      trays(m,-.54,.191,1.21,J,0x8caf36,'tea');
      parasol(m,1.017,.016,.43,0x82994e,.41,0xf6d798);
      tea(m,1.017,.245,J);
      for(const s of sides)plant(m,-.54+s*1.109,-.156,0x72b273,s>0?.781:.571,'bamboo');
      for(let i=0;i<3;i++)disc(m,-1.058+.44*i,.649,.018,.103,W,0x9dad43);
    }),
  'cn-guangzhou':scene(['骑楼早茶','騎樓早茶','Dim Sum Arcade','騎楼の朝飲茶'],'swallows',
    [[-1.18,.538,.63,F,'sip'],[-.54,.596,-1.44,J,'chat'],[.251,.64,2.76,R,'photo'],[.951,.59,-1.89,T,'wave']],m=>{
      arcade(m,0,3.12,4,0xedbd83,0xf7e1af,'shutters',.567);
      awning(m,.328,.539,.024,1.987,J,11);
      tea(m,-.99,.26,R);
      trays(m,.36,.27,1.398,0x9a4a27,C,'steamer');
      plant(m,1.505,.193,F,.422);
    }),
  'cn-shenzhen':scene(['鹏城光廊','鵬城光廊','Shenzhen Light Arcade','深圳の光の回廊'],'fireflies',
    [[-1.12,.414,1.47,F,'chat'],[-.58,.461,2.23,C,'look'],[.326,.702,-2.664,T,'photo'],[.966,.475,-1.74,A,'walk']],m=>{
      canopy(m,-.327,2.405,T,.874,.232);
      for(let i=0;i<14;i++){
        const h=.318+.27*(.5+.5*Math.cos(i*1.201));
        m.box(-1.368+i*.151,.018,-.436,.107,h,.129,I);
        m.box(-1.368+i*.151,h-.099,-.369,.071,.089,.021,i%2?0x56e4d3:0xff826a,11);
      }
      ribbon(m,-.209,.051,0x69effb,'wave');
      ticker(m,-1.046,.054,.714,.403,I);
      for(let j=0;j<7;j++)m.box(-1.312+j*.087,.085,.054,.053,.083+.013*(j%3),.087,j%2?T:F,11);
      for(let i=0;i<3;i++){
        const a=1.026+i*.219,h=.44+.158*i;
        m.lathe(a,-.072,[[0,.119],[h,.056],[h+.037,0]],i%2?VIO:B,0,6);
        lamp(m,a,h+.032,-.072,.057);
      }
    }),
  'cn-chengdu':scene(['竹影盖碗茶','竹影蓋碗茶','Bamboo Teahouse','竹林の茶館'],'butterflies',
    [[-.902,.665,-2.33,G,'photo'],[-.19,.516,1.72,T,'sip'],[.572,.576,-.43,F,'fan'],[1.226,.479,-1.65,I,'chat']],m=>{
      court(m,.329,2.273,0xddb084,W,I,.447);
      panda(m,-.946,.103); tea(m,.486,.243,J);
      plant(m,-1.441,-.181,L,.91,'bamboo'); plant(m,-.623,-.148,J,.74,'bamboo');
      plant(m,1.44,.17,0xd3dc79,.572,'bamboo');
      parasol(m,.192,-.017,.483,0xca4734,.432,0xfa9652);
    }),
  'cn-chongqing':scene(['江岸索道站','江岸索道站','River Cableway','川辺のロープウェイ'],'swallows',
    [[-.263,.717,-2.617,C,'photo'],[.077,.397,2.13,J,'look'],[.853,.562,1.65,G,'wave'],[1.17,.563,-1.552,R,'chat']],m=>{
      for(let i=0;i<9;i++)m.box(-1.369+.149*i,0,.159,.151,.538-.056*i,.431,0xb4987a);
      court(m,.947,1.613,0xc98256,R,I,.658);
      for(const s of sides){
        m.beam([-1.743,1.21,.068+s*.107],[1.688,.809,.068+s*.107],.009,I);
        m.box(-1.694,0,.09+s*.114,.057,1.214,.068,I);
      }
      m.box(-.34,1.023,.064,.094,.018,.256,W);
      m.box(-.34,.859,.064,.04,.177,.044,I);
      m.box(-.34,.534,.064,.669,.159,.316,R);
      m.box(-.34,.693,.064,.657,.177,.311,0x7bb7c9,12);
      m.box(-.34,.865,.064,.706,.046,.366,R,2);
      for(let i=0;i<=5;i++)m.box(-.671+i*.132,.655,.064,.023,.221,.328,R);
      m.box(-.34,.64,.064,.675,.03,.339,C);
      for(const s of sides)lamp(m,-.34+.263*s,.596,.247,.023);
      drape(m,.997,.495,.202,1.203,R);
      trays(m,.987,.223,.926,R,0xff8353,'bowls');
    }),
  'cn-xian':scene(['长安鼓市','長安鼓市','Chang’an Drum Fair','長安の太鼓市'],'leaves',
    [[-.961,.52,1.627,W,'play'],[-.332,.706,-2.456,F,'photo'],[.625,.61,2.835,B,'play'],[1.29,.609,-1.52,C,'look']],m=>{
      court(m,0,3.123,0x973f27,D,0xc67f27,.689);
      drape(m,0,.609,.197,2.554,R,false,15);
      for(const s of sides)music(m,s*.568,.163,D,true);
      for(const s of sides)at(m,s*1.328,0,.201,-s*.41,()=>music(m,0,0,R,true),.617);
      lamp(m,0,.451,.182,.096,R);
    }),
  'cn-wuhan':scene(['黄鹤书摊','黃鶴書攤','Yellow Crane Books','黄鶴の書店'],'petals',
    [[-1.09,.608,2.692,R,'photo'],[-.337,.549,1.337,C,'chat'],[.436,.414,-2.989,J,'look'],[1.046,.446,-1.902,F,'walk']],m=>{
      court(m,.533,2.199,0xe8b778,R,I,.584);
      books(m,.536,.054,1.229,W);
      pages(m,-.988,.128,.88,W);
      const wing:V=[-.988,.68,.049];
      for(const s of sides)m.surface([[wing,[-.981,.552,.078]],[[-.98+s*.267,.925,.05],[-.976+s*.216,.617,.076]],[[-.983+s*.45,1.04,.033],[-.97+s*.348,.89,.026]]],P,4,false);
      m.beam([-.983,.175,.026],wing,.013,G);
      m.beam(wing,[-.889,.74,.119],.037,C,0,.011);
      plant(m,1.529,.17,F);
    }),

  'us-new-york':scene(['街角黄出租','街角黃出租','Yellow Cab Corner','街角の黄色いタクシー'],'doves',
    [[-.974,.571,.807,C,'wave'],[-.214,.609,-1.72,J,'chat'],[.831,.69,-2.684,G,'photo'],[1.289,.631,1.61,R,'walk']],m=>{
      arcade(m,-.395,2.37,3,0xa65f4a,I,'deco',.727);
      ticker(m,-.57,.027,1.37,.509,I);
      books(m,-.785,.122,.751,I,2);
      cab(m,.435,.193,0xffbb25);
      cart(m,1.22,-.041,.576,B);
      parasol(m,1.234,-.025,.349,G,.562,B);
      for(const s of sides)lamp(m,1.212+.159*s,.266,-.011,.034,R);
    }),
  'us-boston':scene(['海港龙虾市','海港龍蝦市','Harbor Lobsters','港のロブスター市場'],'gulls',
    [[-.637,.633,2.33,A,'walk'],[.244,.566,-2.715,C,'photo'],[1.333,.489,-1.877,J,'look']],m=>{
      arcade(m,-.207,2.59,3,0xb26249,C,'gable',.537);awning(m,-.207,.469,-.031,1.919,R);
      trays(m,-.342,.291,1.392,J,R,'bowls');
      m.orb(-.205,.641,.055,.085,.153,R);
      for(const s of sides){
        m.orb(-.205+s*.13,.719,.068,.068,.083,R);
        for(let i=0;i<3;i++)m.beam([-.207,.52+i*.046,.056],[-.207+s*.156,.488+i*.041,.066],.014,R);
      }
      wharf(m,1.245,.11,.751,B,3);
    }),
  'us-chicago':scene(['云门光影','雲門光影','Cloud Gate Reflections','雲の彫刻広場'],'doves',
    [[-.731,.621,2.028,J,'photo'],[.34,.576,-.979,R,'wave'],[.814,.463,-1.758,C,'walk']],m=>{
      canopy(m,0,3.199,I,.859,.008);ticker(m,.145,-.536,2.486,.484,B);
      deck(m,0,.015,1.394,B,.069,.69);
      const ribs:V[][]=[];
      for(let i=0;i<=28;i++){
        const a=i*Math.PI/28,u=Math.cos(a),r=Math.sin(a);
        const row:V[]=[];
        for(let k=0;k<18;k++){
          const b=k*tau/18;
          row.push([.658*u,.31+.139*r**6+.235*r*Math.sin(b)-.147*u**6,.038+.334*r*Math.cos(b)]);
        }
        ribs.push(row);
      }
      m.surface(ribs,0x9ccee4,10);
      for(const s of sides)avenueLamp(m,1.076*s,-.187,I,.733);
      for(const s of sides)plant(m,1.3*s,.144,T,.598,'topiary');
    }),
  'us-los-angeles':scene(['片场灯影','片場燈影','Studio Lights','映画の撮影所'],'fireflies',
    [[-.858,.521,2.13,C,'photo'],[.239,.625,-.97,R,'wave'],[.738,.443,-1.672,B,'chat']],m=>{
      arcade(m,.075,2.521,3,0xf7c883,R,'deco',.646);ticker(m,.023,.091,1.892,.536,I);
      for(const s of sides)plant(m,s*1.515,-.119,0xb0c054,.91,'palm');
      camera(m,-.588,.198,I,true);
      deck(m,.591,.156,.829,R,.068);
      for(let i=0;i<8;i++)m.beam([.246+.092*i,.437,.199],[.306+.092*i,.539,.199],.023,i%2?C:I);
    }),
  'us-san-francisco':scene(['坡道铛铛车','坡道鐺鐺車','Cable Car Stop','坂道のケーブルカー'],'gulls',
    [[-.91,.571,.77,R,'wave'],[-.285,.633,-1.216,G,'walk'],[.737,.517,-2.367,T,'photo']],m=>{
      for(let i=-1;i<=1;i++)arcade(m,.898*i,.781,1,[B,D,J][i+1],C,'gable',.59+.073*(i+1));
      tram(m,-.157,.261,1.103,0xa62730);
      bike(m,1.141,.271,G,true);
      lamp(m,-1.528,.628,.068,.059);m.box(-1.528,0,.068,.038,.592,.038,I);
    }),
  'us-seattle':scene(['雨巷咖啡','雨巷咖啡','Rainy Day Coffee','雨の路地カフェ'],'leaves',
    [[-.758,.542,-1.551,G,'chat'],[.09,.61,3.079,B,'sip'],[.639,.543,-1.894,F,'photo'],[1.141,.437,-.468,C,'sip']],m=>{
      arcade(m,.232,2.28,3,0x954935,J,'cornice'); awning(m,.267,.516,.014,1.962,J);
      parasol(m,-1.169,-.048,.465,0x3799c8);tea(m,-1.172,.191,G);
      counter(m,.374,.248,1.304,W);
      m.lathe(.304,.248,[[.174,.134],[.422,.179],[.429,.143],[.401,.149]],C,0,14);
      m.lathe(.304,.248,[[.401,.15],[.401,0]],W,0,14);
      disc(m,.497,.305,.247,.079,P,J);
      disc(m,.304,.321,.421,.086,J,G,10);
      for(let j=0;j<3;j++){
        const x=.668+.116*j;
        m.lathe(x,.249,[[.174,.042],[.312,.055],[.328,.064],[.339,.001]],j%2?J:C,0,10);
        m.lathe(x,.249,[[.302,.063],[.321,.064],[.327,.003]],W,0,9);
      }
      plant(m,1.394,.196,L,.536,'topiary');
    }),
  'gb-london':scene(['红亭钟声','紅亭鐘聲','The Red Phone Box','赤い電話ボックス'],'doves',
    [[-1.184,.531,1.388,J,'chat'],[-.719,.518,-.881,C,'photo'],[.184,.733,2.69,R,'look'],[1.314,.567,-1.851,B,'wave']],m=>{
      arcade(m,-.257,2.263,3,0xb09471,0xf3ce93,'clock',.62);
      for(const s of sides)plant(m,-.257+s*.743,.248,J,.471,'topiary');
      m.box(.994,.016,.204,.415,.752,.337,R);
      screen(m,.994,.15,.386,.302,.416,D,4);
      for(let i=1;i<5;i++)m.box(.994,.15+.081*i,.415,.321,.012,.023,D);
      m.box(.994,.618,.377,.326,.074,.021,C,1);
      m.box(.994,.746,.192,.457,.038,.412,R);
      m.lathe(.994,.192,[[.784,.278],[.825,.18],[.832,.052]],R,2,4);
      m.box(.994,0,.196,.456,.065,.414,I);
      bike(m,-.234,.301,R);
      avenueLamp(m,-1.367,.096,I,.862);
      avenueLamp(m,1.526,.066,I,.862);
    }),
  'gb-edinburgh':scene(['格纹围巾铺','格紋圍巾鋪','Tartan Scarves','タータンの店'],'leaves',
    [[-.872,.519,1.812,C,'chat'],[-.315,.58,-.586,G,'look'],[.515,.56,2.67,T,'photo']],m=>{
      arcade(m,-.077,2.852,4,0x9d8b79,I,'gable',.668);
      ticker(m,0,.143,2.108,.494,G);
      for(let i=-3;i<=3;i++){
        const a=i*.276,h=.097+.034*Math.cos(i*6);
        // The fringe stays registered to its own cloth, while each
        // draped panel gathers differently at the rail.
        const folds:V[][]=Array.from({length:5},(_,j)=>{
          const t=j/4;
          return Array.from({length:9},(_,k)=>{
            const u=k/8-.5;
            return [a+u*(.238-.024*t),h+t*(.398-h),tartanZ(i,u,t)];
          });
        });
        m.surface(folds,i%2?0x9c343c:0x11685e,28,false);
      }
      plant(m,-1.297,.229,VIO,.439);
    }),
  'gb-manchester':scene(['工蜂机房','工蜂機房','Worker Bee Workshop','働き蜂の工房'],'doves',
    [[-.72,.489,1.438,D,'look'],[.243,.711,-2.726,J,'photo'],[1.018,.583,-1.968,G,'walk']],m=>{
      arcade(m,.068,2.783,4,0xa34b32,I,'gable');ticker(m,-.747,.078,1.101,.438,I);
      for(let j=0;j<3;j++){
        const a=.407*j-.257;disc(m,a,.229,.21,.192,I,G,10,12);
        for(let k=0;k<8;k++)m.box(a+.175*Math.cos(.785*k),.202+.175*Math.sin(.785*k),.23,.062,.053,.021,I);
      }
      for(const s of sides)m.orb(.084+s*.193,.629,.059,.196,.094,C,11,9,4);
      m.orb(.084,.534,.191,.116,.156,G,10,10,6);
      for(let j=0;j<3;j++)m.box(.084,.458+.052*j,.287,.176,.019,.029,I);
    }),
  'gb-birmingham':scene(['金环书市','金環書市','Brass Ring Books','金の輪の本市'],'leaves',
    [[-.837,.482,1.15,R,'walk'],[.182,.57,-2.881,G,'photo'],[.92,.49,3.141,B,'look']],m=>{
      canopy(m,.053,2.776,C,.72,-.109);
      for(let i=-3;i<=3;i++)disc(m,i*.331,.594,-.489,.249,G,i%2?I:W,0,16);
      books(m,.786,.013,.805,I);books(m,-.799,-.127,.776,G);pages(m,0,.183,.685,B);
    }),
  'gb-liverpool':scene(['码头唱片行','碼頭唱片行','Dockside Records','港のレコード店'],'gulls',
    [[-1.107,.612,.916,B,'chat'],[-.403,.512,-.282,A,'play'],[.413,.615,-2.13,C,'look']],m=>{
      arcade(m,.057,2.457,3,0xb95234,I,'cornice',.653);
      for(let i=0;i<4;i++){
        disc(m,-.591+i*.421,.512,.016,.192,I,0x263953,0,20);
        disc(m,-.591+i*.421,.512,.026,.079,C,i%2?R:G,11);
      }
      deck(m,-.169,.154,1.357,G,.037);music(m,.027,.174,A);wharf(m,1.286,.103,.79,D,3);
    }),
  'gb-glasgow':scene(['玻璃花房','玻璃花房','Winter Glasshouse','冬の温室'],'butterflies',
    [[-.934,.49,.337,F,'wave'],[-.098,.522,2.704,T,'photo'],[.946,.604,-2.701,C,'look']],m=>{
      arcade(m,0,2.497,5,J,C,'cornice',.581);
      m.lathe(0,-.435,[[.594,.471],[.764,.405],[.913,.224],[.941,0]],T,0,14);
      for(let i=0;i<12;i++)m.beam([.466*Math.sin(tau*i/12),.632,-.435+.466*Math.cos(tau*i/12)],[0,.977,-.435],.012,G);
      trays(m,.313,.213,1.282,J,F,'flowers');plant(m,-.936,.142,VIO,.462);
    }),
  'gb-oxford':scene(['圆顶旧书店','圓頂舊書店','Radcliffe Books','丸屋根の古書店'],'leaves',
    [[-.625,.447,2.964,D,'look'],[.169,.53,-.57,C,'chat'],[.481,.559,-1.43,J,'sip']],m=>{
      arcade(m,-.492,2.188,3,0xbf935a,G,'cornice',.787);
      books(m,-.621,.067,1.416,W,4);
      clock(m,-.461,.654,.011,.15);
      bike(m,.991,.205,I,true);plant(m,1.458,-.084,R,.494);
    }),
  'gb-cambridge':scene(['康河撑篙','康河撐篙','Cam Punting','ケム川の舟遊び'],'swallows',
    [[-.997,.686,.982,D,'walk'],[.033,.592,2.916,B,'photo'],[1.024,.664,-1.286,J,'look']],m=>{
      arcade(m,-.169,2.438,4,0xcfa772,I,'gable',.599);
      sampan(m,-.118,.227,2.202,I);
      m.beam([.657,.029,.436],[1.24,1.137,.091],.012,W);
      plant(m,-1.437,-.011,0xdba445,.695,'topiary');
      bike(m,1.366,.31,D);
    }),

  'tw-taipei':scene(['夜市珍奶','夜市珍奶','Bubble Tea Night','夜市のタピオカ'],'fireflies',
    [[-.879,.55,2.352,B,'sip'],[-.098,.674,-.986,C,'photo'],[.493,.511,-2.812,R,'look'],[1.287,.688,-1.263,F,'chat']],m=>{
      arcade(m,-.278,2.432,4,0xc38157,J,'shutters',.466);
      awning(m,-.562,.413,-.01,1.634,R);
      trays(m,-.353,.315,1.342,T,G,'drink');
      m.lathe(1.115,.009,[[0,.146],[.573,.232],[.621,.259],[.638,.002]],0xf9ae73,0,12);
      m.beam([1.115,.591,.009],[1.194,.912,.009],.031,R);disc(m,1.115,.39,.211,.112,J,C,11);
      for(let i=0;i<11;i++)m.orb(1.115+.16*Math.sin(2.41*i),.049+.07*(i%2),.122+.015*Math.cos(i),.041,.041,W);
      drape(m,.109,.79,.025,2.65,F);
    }),
  'sg-singapore':scene(['滨湾兰花园','濱灣蘭花園','Bay Orchid Garden','湾岸の蘭園'],'butterflies',
    [[-.78,.557,-1.648,R,'look'],[-.274,.53,1.53,J,'chat'],[.707,.669,-2.996,C,'photo']],m=>{
      for(const s of sides){
        const x=s*.823,h=s>0?.987:.695;
        m.lathe(x,-.355,[[0,.234],[.187,.097],[h*.58,.084],[h,.492],[h+.022,.002]],s>0?VIO:J,0,12);
        for(let i=0;i<12;i++){
          const a=i*tau/12;
          m.beam([x+.08*Math.sin(a),h*.47,-.355+.08*Math.cos(a)],[x+.537*Math.sin(a),h+.041,-.355+.537*Math.cos(a)],.012,i%2?F:G,11);
        }
        lamp(m,x,h,-.31,.081,F);
      }
      drape(m,0,.698,.087,1.64,F);
      trays(m,.151,.104,1.469,J,0xd863bf,'flowers');
      for(const s of sides)plant(m,s*1.348,.189,F,.516);
    }),
  'my-kuala-lumpur':scene(['月亮风筝','月亮風箏','Moon Kite Fair','月凧の市'],'swallows',
    [[-.776,.53,2.478,A,'wave'],[-.042,.589,-2.91,J,'photo'],[1.143,.463,-1.936,P,'look']],m=>{
      arcade(m,-.117,2.891,4,0xffbe5d,0x158d9c,'cornice',.695);
      drape(m,-.105,.728,.008,2.838,J,true,11);
      cart(m,-.604,.187,1.029,J);
      plant(m,-1.382,.179,F,.48);
      for(const s of sides){
        kite(m,.081+.736*s,.697,.174,s===1?.627:.369,s>0?B:F,true);
        arch(m,.081+.736*s,.574,.199,s>0?.23:.134,.027,C,G,10);
      }
      plant(m,1.399,.105,J,.78,'palm');
    }),
  'my-penang':scene(['槟城三轮车','檳城三輪車','Penang Trishaws','ペナンの三輪車'],'gulls',
    [[-.733,.557,.175,A,'photo'],[.047,.494,1.782,F,'chat'],[.795,.523,-.85,T,'walk']],m=>{
      for(const s of sides)arcade(m,s*.668,1.303,2,s>0?T:0xfeab6c,C,'shutters',s>0?.581:.493);
      cargo(m,-.265,.229,R);
      parasol(m,.905,.097,.335,G,.58,B); trays(m,.882,.245,.634,D,L,'fruit');
    }),
  'my-johor-bahru':scene(['柔佛菠萝摊','柔佛菠蘿攤','Johor Pineapples','ジョホールのパイン'],'butterflies',
    [[-.974,.581,-2.42,P,'wave'],[-.203,.609,.635,B,'chat'],[.644,.581,-1.976,J,'photo']],m=>{
      arcade(m,-.436,2.028,3,0xffcb7b,P,'shutters',.548);
      awning(m,-.39,.467,-.013,1.926,L);
      trays(m,-.317,.24,1.256,J,0xf0b331,'fruit');
      plant(m,1.421,-.397,L,.879,'palm');
      m.orb(.976,.268,.13,.233,.274,G,0,12,7);
      for(let i=0;i<11;i++)m.beam([.976,.479,.133],[.961+.193*Math.cos(i*2.6),.783+.09*Math.sin(i),.126+.135*Math.sin(i*2.6)],.056,i%2?L:J,0,.002);
    }),
  'my-malacca':scene(['红屋花车','紅屋花車','Red Square Flower Cart','赤い広場の花車'],'gulls',
    [[-1.163,.479,1.912,R,'look'],[-.359,.567,-2.4,T,'photo'],[.559,.522,.185,C,'wave'],[1.241,.603,-.557,B,'walk']],m=>{
      arcade(m,-.057,2.728,4,D,C,'clock',.525);
      for(const s of sides)cargo(m,.149+s*.652,.131,s>0?F:G);
      for(const s of sides)plant(m,s*1.436,.084,s>0?F:R,.586);
      drape(m,-.08,.536,.147,2.51,G);
    }),
  'cn-huaian':scene(['运河灯船','運河燈船','Canal Lantern Boat','運河の灯籠船'],'fireflies',
    [[-.708,.703,2.535,C,'photo'],[.344,.649,2.51,D,'look'],[1.06,.522,-.993,J,'fan']],m=>{
      court(m,-.156,2.761,P,W,I,.518);
      sampan(m,-.343,.183,1.922,R);
      wharf(m,1.202,.145,.894,W,4);
      for(let i=-3;i<=3;i++)lamp(m,-.334+.212*i,.53+.069*Math.cos(i*.73),.143,.041,i%2?R:C);
      plant(m,-1.646,.031,L,.73,'bamboo');
    }),
  'cn-changchun':scene(['老电影工坊','老電影工坊','Film Reel Studio','映画フィルム工房'],'snow',
    [[-.829,.652,1.85,C,'wave'],[-.124,.582,-1.356,T,'chat'],[.884,.537,-2.769,A,'photo']],m=>{
      arcade(m,-.129,2.545,3,0xa86544,C,'deco',.617);
      camera(m,.359,.222,I,true);
      ticker(m,-.808,.214,1.032,.467,I);
      for(let i=0;i<4;i++)disc(m,-1.153+.241*i,.308,.19,.117,I,i%2?B:C,0,11);
      plant(m,1.32,.03,J,.694,'topiary');
    }),
  'cn-changsha':scene(['湘绣灯屏','湘繡燈屏','Hunan Silk Embroidery','湖南刺繍の灯り'],'fireflies',
    [[-.704,.468,.582,T,'fan'],[.041,.674,-2.797,C,'photo'],[1.074,.571,-1.838,R,'look']],m=>{
      court(m,.029,2.942,C,D,0x313942,.663);
      for(let i=-2;i<=2;i++){
        const a=i*.396;
        screen(m,a,.024,.162,.344,.418+.085*Math.cos(i),D,1);
        for(let j=0;j<5;j++)m.orb(a+.089*Math.cos(j*tau/5),.261+.089*Math.sin(j*tau/5),.217,.056,.052,i%2?F:R,0,6,3);
        disc(m,a,.263,.249,.047,G,C,1,8);
      }
      plant(m,-1.382,.043,F,.486);
    }),
  'cn-dalian':scene(['星海帆影','星海帆影','Xinghai Sails','星海の帆影'],'gulls',
    [[-.874,.635,-2.514,F,'look'],[-.291,.605,2.887,B,'photo'],[.979,.583,-.431,P,'walk']],m=>{
      wharf(m,0,-.238,3.351,B,9);
      beacon(m,-1.304,-.528,.871,D);
      for(let j=0;j<3;j++){
        const x=.812+.201*j;
        m.box(x,0,-.526,.022,.534+.085*j,.022,I);
        m.box(x,.089,-.526,.084,.163,.085,B);
        lamp(m,x,.554+.085*j,-.526,.041);
      }
      sampan(m,.421,.058,1.763,P,true);
      at(m,-.989,0,.094,.086,()=>sampan(m,0,0,1.282,0xf09853,true),.626);
      plant(m,1.626,.101,0x72acc2,.437);
    }),
  'cn-fuzhou':scene(['茉莉窨茶','茉莉窨茶','Jasmine Tea House','ジャスミン茶房'],'butterflies',
    [[-.827,.59,1.149,J,'sip'],[-.386,.629,-1.349,C,'chat'],[.798,.683,2.889,F,'look']],m=>{
      court(m,-.081,2.863,P,W,I,.489,false);
      for(const s of sides){
        plant(m,1.477*s,.123,P,.411);
        for(let i=0;i<3;i++)m.box(s*(1.284-i*.127),.491,-.447,.127,.271+.089*i,.531,P);
      }
      tea(m,-.816,.239,T);trays(m,.559,.206,1.152,J,P,'flowers');
    }),
  'cn-guilin':scene(['漓江竹筏','漓江竹筏','Li River Rafts','漓江の竹いかだ'],'swallows',
    [[-.827,.54,.542,G,'walk'],[.224,.672,-2.445,F,'photo'],[.942,.535,-1.81,P,'chat']],m=>{
      m.box(0,.017,-.082,2.64,.037,.841,0x438588,13);
      for(let i=0;i<11;i++){
        const z=-.314+.05*i;
        m.beam([-1.043,.081,z],[1.108,.081,z],.022,i%2?0xc8ac59:0xd6b873);
        m.beam([-1.23,.167,z],[-1.043,.081,z],.021,G);
      }
      for(const s of sides)plant(m,1.433*s,-.148,L,.821,'bamboo');
      at(m,-.448,.091,.017,0,()=>{parasol(m,0,0,.38,A);tea(m,0,.026,W)},.771);
      m.beam([.373,.082,.162],[1.039,1.042,-.167],.011,W);
      wharf(m,.07,-.566,3.014,W,6);
      // Two cormorants with curved necks, pale throats and hooked bills.
      for(const x of [.474,.805]){
        m.orb(x,.183,-.057,.103,.087,I);
        m.beam([x,.187,-.057],[x-.066,.322,-.047],.036,I);
        m.orb(x-.066,.33,-.047,.057,.054,I);
        m.orb(x-.088,.344,-.004,.012,.013,G,0,5,3);
        m.orb(x-.067,.293,.004,.028,.037,P);
        m.beam([x-.106,.328,-.044],[x-.199,.313,-.042],.019,A,0,.003);
      }
    }),
  'cn-guiyang':scene(['银饰工坊','銀飾工坊','Silverwork Atelier','銀細工の工房'],'leaves',
    [[-.891,.533,2.161,P,'look'],[-.293,.579,-2.725,A,'photo'],[.829,.492,-1.556,B,'walk']],m=>{
      court(m,-.078,2.731,0x9c6438,W,I,.668);
      counter(m,-.068,.186,1.721,B);
      for(let k=-2;k<=2;k++){
        disc(m,.31*k,.381,.173,.148,0xe1eff3,I,0,16);
        disc(m,.31*k,.381,.186,.084,T,C,11,9);
        for(let i=-2;i<=2;i++)m.beam([.31*k+i*.039,.301,.182],[.31*k+i*.047,.195,.184],.009,P,10);
      }
      drape(m,-.045,.664,.207,2.461,B,true,10);
    }),
  'cn-haikou':scene(['椰风小站','椰風小站','Coconut Corner','ココナッツ売店'],'gulls',
    [[-.713,.619,-2.981,J,'sip'],[.023,.649,1.112,C,'chat'],[.736,.616,-1.101,R,'wave']],m=>{
      arcade(m,-.479,1.877,3,0xf4bd76,0xefeccc,'shutters',.517);
      awning(m,-.49,.51,.005,1.556,T);trays(m,-.462,.241,1.265,W,L,'fruit');
      plant(m,1.285,-.161,L,.965,'palm');tea(m,.865,.201,J);
      for(let j=0;j<4;j++)m.orb(1.253+.097*Math.cos(j*1.571),.79,-.119+.105*Math.sin(j*1.571),.083,.088,L);
    }),
  'cn-harbin':scene(['冰灯长廊','冰燈長廊','Ice Lantern Arcade','氷の灯り回廊'],'snow',
    [[-1.191,.531,.86,C,'wave'],[-.562,.581,-.895,R,'photo'],[.42,.573,2.954,D,'look'],[.967,.663,.838,I,'walk']],m=>{
      arcade(m,0,2.354,3,0x80ccec,P,'clock',.572);
      for(let i=-3;i<=3;i++){
        const x=.439*i,h=.162+.069*Math.abs(i);
        m.lathe(x,.242,[[0,.164],[.065,.176],[.069,.148],[h,.14],[h+.021,.174],[h+.156,.013]],i%2?T:B,0,6);
        m.lathe(x,.242,[[h-.024,.148],[h,.144]],0x65ddff,11,6);
        lamp(m,x,h+.147,.242,.046,i%2?T:F);
      }
      drape(m,0,.645,.245,2.714,T,false,13);
    }),
  'cn-hefei':scene(['天鹅湖灯会','天鵝湖燈會','Swan Lake Lights','白鳥湖の灯り'],'fireflies',
    [[-.627,.566,2.85,T,'photo'],[.58,.571,.154,J,'wave'],[1.09,.536,-1.652,F,'chat']],m=>{
      canopy(m,.084,2.934,T,.749,-.221);
      ribbon(m,-.578,.038,0xef827d,'heart');
      trays(m,.537,.174,1.218,I,0x58e1df,'lanterns');
      for(const s of sides)plant(m,1.411*s,.128,P,.569);
      drape(m,0,.654,-.294,2.591,F);
    }),

  'cn-hohhot':scene(['毡房琴声','氈房琴聲','Fiddle by the Yurt','ゲルの馬頭琴'],'swallows',
    [[-.824,.586,2.82,C,'photo'],[-.113,.493,-2.71,B,'play'],[.83,.69,-1.99,A,'look']],m=>{
      for(const [x,r] of [[-.758,.593],[.639,.477]]){
        const z=-.275;
        m.lathe(x,z,[[0,r],[r*.77,r],[r*.877,r*1.04],[r*1.311,.196],[r*1.36,.174],[r*1.36,.018]],P,0,20);
        for(const h of [.09,.67,.796])m.lathe(x,z,[[r*h,r*1.054],[r*(h+.071),r*1.054]],B,0,20);
        m.lathe(x,z,[[r*1.31,.2],[r*1.414,.157],[r*1.445,0]],B,2,12);
        screen(m,x,.01,z+r,.283,.339,R);
        for(let i=0;i<16;i++){
          const a=i*tau/16;
          m.beam([x+r*Math.cos(a),r*.855,z+r*Math.sin(a)],[x+.19*Math.cos(a),r*1.332,z+.19*Math.sin(a)],.009,B);
        }
      }
      // Horsehead fiddle with bridge, two strings, scroll and bow.
      m.box(-.09,0,.19,.309,.076,.182,I);
      m.box(-.09,.076,.19,.252,.209,.123,D);
      m.box(-.09,.088,.254,.232,.18,.017,C);
      m.box(-.09,.271,.189,.051,.441,.06,W);
      m.beam([-.09,.665,.19],[-.17,.721,.19],.063,W,0,.036);
      for(const s of sides){
        m.box(-.09+s*.044,.574+s*.03,.19,.075,.022,.04,G);
        m.beam([-.09+s*.023,.083,.265],[-.09+s*.019,.64,.224],.004,G);
      }
      m.beam([-.347,.161,.278],[.214,.356,.29],.012,I);
      music(m,1.338,.012,R,true);
      drape(m,-.01,.786,.05,1.47,B,true,7);
      for(const s of sides)avenueLamp(m,1.503*s,-.331,B,.751);
    }),
  'cn-jinan':scene(['泉畔莲灯','泉畔蓮燈','Lotus Spring','泉の蓮灯り'],'fireflies',
    [[-.764,.603,2.767,C,'fan'],[.55,.66,-2.41,T,'photo'],[1.14,.56,-1.86,G,'walk']],m=>{
      pavilion(m,-1.128,-.287,J,.527);
      wharf(m,.368,-.552,1.883,W);
      m.box(.414,.008,-.097,1.942,.028,1.049,T,13);
      for(let i=0;i<3;i++){
        const x=.347+.299*i,z=-.163,h=i===1?.637:.467;
        m.lathe(x,z,[[.03,.196],[.074,.127],[.144,.066],[h,.031],[h+.034,0]],0x76e4ea,13,10);
        for(const s of sides){
          m.beam([x,h-.031,z],[x+.07*s,h+.023,z+.051],.018,P);
          m.orb(x+.085*s,h-.038,z+.093,.018,.032,P);
        }
      }
      for(const [x,z] of [[-.32,.18],[.05,-.164],[.527,.21],[1.2,.035]]){
        m.lathe(x,z,[[.034,.138],[.056,.162],[.056,.001]],J,0,9);
        for(let k=0;k<8;k++)m.beam([x,.062,z],[x+.112*Math.cos(k*tau/8),.185,z+.112*Math.sin(k*tau/8)],.044,F,0,.006);
        lamp(m,x,.148,z,.049);
      }
      plant(m,1.476,-.214,L,.745,'bamboo');
    }),
  'cn-kunming':scene(['斗南花车','斗南花車','Dounan Flower Cart','斗南の花車'],'butterflies',
    [[-1.01,.564,2.67,J,'look'],[.316,.605,2.37,F,'wave'],[1.085,.539,-1.61,G,'chat']],m=>{
      canopy(m,-.231,2.683,L,.712,-.232);
      drape(m,-.243,.629,-.082,2.121,A,true);
      trays(m,-.682,.073,1.193,J,F,'flowers');
      at(m,.674,0,.047,-.266,()=>{
        cargo(m,0,0,T);
        for(let i=0;i<6;i++)m.orb(-.254+i*.054,.382,.055,.06,.071,i%2?F:G);
      });
      plant(m,-1.464,.186,VIO,.588);
      plant(m,1.337,-.231,R,.698);
      parasol(m,1.171,-.364,.439,F,.769);
    }),
  'cn-lanzhou':scene(['金城拉面馆','金城拉麵館','Jincheng Noodle Bar','金城の牛肉麺'],'swallows',
    [[-.749,.518,2.795,T,'look'],[-.412,.558,-2.68,R,'sip'],[.863,.658,-2.178,I,'photo']],m=>{
      court(m,-.053,2.85,C,D,0x396764,.627);
      trays(m,-.551,.184,1.255,J,B,'bowls');
      counter(m,.611,.184,.821,W);
      m.lathe(.611,.184,[[.17,.091],[.205,.138],[.336,.261],[.345,.248],[.329,.047]],P,0,16);
      m.lathe(.611,.184,[[.307,.239],[.322,.255]],B,0,16);
      for(const s of sides)m.beam([.497,.338+s*.01,.187],[.876,.75+s*.016,.212],.012,D);
      for(let i=0;i<8;i++){
        const a=.654+i*.014,b=.525+i*.015;
        m.beam([a,b,.189],[a-.043,.439,.24],.007,C);
        m.beam([a-.043,.439,.24],[a-.018,.326,.218],.007,C);
      }
      plant(m,1.434,.034,L,.658,'bamboo');
    }),
  'cn-lhasa':scene(['日光经幡','日光經幡','Sunlit Prayer Flags','陽光のタルチョ'],'snow',
    [[-.848,.624,2.684,R,'look'],[.04,.542,-2.347,C,'photo'],[.62,.634,1.32,J,'walk']],m=>{
      for(const [x,w,h] of [[-.93,.935,.68],[0,.96,.885],[.93,.935,.583]]){
        m.box(x,.002,-.413,w,h,.804,P);
        m.box(x,h-.092,-.413,w+.035,.098,.849,D);
        m.box(x,h,-.413,w+.07,.042,.881,I);
        for(const s of sides){
          screen(m,x+s*.213,h-.411,-.014,.223,.256,I,2);
          m.box(x+s*.213,h-.146,.012,.315,.045,.099,G);
          m.lathe(x+s*.342,-.127,[[h+.04,.073],[h+.073,.063],[h+.091,.021],[h+.204,.008]],G,10,8);
        }
      }
      for(const s of sides)m.box(1.386*s,.004,.138,.029,1.095,.03,W);
      drape(m,0,1.046,.138,2.77,B,true,13);
      deck(m,0,.166,2.176,R,.066,.226);
      for(let i=0;i<8;i++){
        const x=(i-3.5)*.268;
        m.lathe(x,.17,[[.072,.022],[.104,.033],[.112,.097],[.298,.097],[.326,.068],[.339,.024],[.35,.006]],G,10,10);
        m.lathe(x,.17,[[.155,.099],[.194,.099]],D,0,10);
      }
      for(const s of sides)lamp(m,1.386*s,1.107,.138,.036);
    }),
  'cn-nanchang':scene(['赣江落霞','贛江落霞','Gan River Sunset','贛江の夕焼け'],'swallows',
    [[-.891,.608,2.61,T,'photo'],[.28,.549,-.183,G,'wave'],[1.2,.652,-1.938,C,'fan']],m=>{
      pavilion(m,-1.089,-.283,R,.541);
      wharf(m,-.561,.254,1.475,D);
      sampan(m,.702,.012,1.607,D);
      disc(m,.738,.753,-.371,.389,A,0xff8451,11,22);
      for(let i=0;i<5;i++){
        const x=.418+.263*i,y=.746+.092*Math.sin(i*1.671);
        for(const s of sides)m.beam([x,y,-.211],[x+.121*s,y+.079,-.272],.022,I,0,.004);
      }
      plant(m,-1.461,.141,F,.425);
      drape(m,-.008,.513,-.337,1.691,A);
    }),
  'cn-nanning':scene(['邕城果档','邕城果檔','Yongcheng Fruit Stall','邕城の果物屋'],'butterflies',
    [[-1.23,.496,2.211,P,'walk'],[-.338,.544,3.02,B,'look'],[.534,.692,-2.44,R,'sip']],m=>{
      arcade(m,-.07,2.419,4,0xf1c565,J,'shutters',.551);
      awning(m,-.31,.544,-.046,1.829,L);
      trays(m,-.352,.175,1.714,J,A,'fruit');
      cart(m,.902,.183,.643,R);
      for(let i=0;i<5;i++)m.orb(.723+.085*i,.25,.192,.056,.071,0xb1c34d);
      for(const s of sides)plant(m,1.414*s,-.074,L,s<0?.852:.991,'palm');
    }),
  'cn-ningbo':scene(['天一阁晒书','天一閣曬書','Tianyi Book Courtyard','天一閣の虫干し'],'leaves',
    [[-.884,.594,2.817,VIO,'look'],[.132,.63,-2.392,C,'photo'],[1.11,.581,-1.823,J,'chat']],m=>{
      court(m,-.265,2.631,P,W,I,.544,false);
      books(m,-.891,.103,.786,D,4);
      pages(m,.06,.15,.789,J);
      lamp(m,.652,.315,.187,.061);
      m.box(.652,0,.187,.032,.292,.036,W);
      plant(m,1.36,-.186,J,.795,'bamboo');
      parasol(m,1.149,-.058,.367,G,.547);
      tea(m,1.164,.062,B);
    }),
  'cn-qingdao':scene(['红瓦帆社','紅瓦帆社','Red Tile Sailing Club','赤瓦のヨットクラブ'],'gulls',
    [[-.963,.573,2.666,R,'chat'],[-.562,.64,-2.159,B,'look'],[.744,.689,-2.618,F,'photo']],m=>{
      arcade(m,-.858,1.488,2,0xf2c394,0xaf4125,'gable',.593);
      awning(m,-.836,.536,-.042,.885,B);
      wharf(m,-.816,.281,1.43,I,4);
      sampan(m,.714,-.037,1.502,B,true);
      for(const s of sides){
        const x=-.803+s*.386;
        disc(m,x,.201,.351,.111,R,P);
        disc(m,x,.201,.362,.053,P,B);
      }
      drape(m,.204,.862,-.221,1.019,R,true,5);
      beacon(m,1.337,-.553,.774,D);
      for(const s of sides)lamp(m,-.833+s*.622,.413,.129,.043);
    }),
  'cn-shenyang':scene(['盛京弓坊','盛京弓坊','Shengjing Bowyers','盛京の弓工房'],'snow',
    [[-.861,.586,2.493,G,'look'],[.444,.548,-2.728,T,'photo'],[1.267,.635,-1.448,C,'walk']],m=>{
      court(m,0,2.805,D,0x7f2528,G,.591);
      music(m,-.991,.204,D,true);
      for(let j=0;j<3;j++){
        const x=-.28+.367*j;
        m.box(x,0,.204,.196,.064,.116,I);
        for(let k=0;k<8;k++){
          const a=(i:number):V=>[x+.129*Math.sin(i*Math.PI/8),.044+.066*i,.202];
          m.beam(a(k),a(k+1),.014,k===4?G:W);
        }
        m.box(x,.041,.202,.006,.539,.007,C);
      }
      m.lathe(.955,.193,[[0,.092],[.214,.106],[.242,.106],[.243,.003]],W);
      for(let j=0;j<6;j++)m.beam([.962,.15,.205],[.879+.039*j,.471,.216],.007,R);
    }),

  'cn-shijiazhuang':scene(['正太旧车站','正太舊車站','Zhengtai Steam Depot','正太鉄道の駅'],'leaves',
    [[-.964,.562,2.319,T,'wave'],[-.118,.611,2.991,D,'photo'],[.84,.586,-2.328,C,'look']],m=>{
      arcade(m,-.682,1.72,3,0xcb926d,D,'clock',.588);
      for(const s of sides)m.box(.226,.008,.072+.147*s,2.469,.022,.032,I);
      for(let j=0;j<14;j++)m.box(-.917+.174*j,.002,.073,.065,.018,.422,W);
      m.box(.242,.118,.061,1.672,.083,.392,R);
      m.box(-.266,.181,.061,.573,.358,.396,J);
      m.box(-.266,.532,.061,.618,.048,.437,I,2);
      screen(m,-.266,.282,.254,.398,.202,G);
      m.beam([-.023,.333,.079],[1.015,.333,.079],.157,I);
      m.lathe(.862,.078,[[.403,.065],[.57,.068],[.682,.114],[.695,.118],[.695,.004]],I,0,10);
      m.lathe(.327,.079,[[.402,.083],[.564,.083],[.595,0]],G,10,8);
      for(let i=0;i<5;i++){
        const x=-.421+.327*i;
        disc(m,x,.131,.264,.119,I,D);
        disc(m,x,.131,.275,.051,G,I);
        m.box(x,.077,.292,.28,.022,.017,G);
      }
      lamp(m,1.011,.331,.216,.061);
      plant(m,1.333,-.112,L,.786,'topiary');
      ticker(m,-1.062,.132,.643,.52,J);
    }),
  'cn-suzhou':scene(['平江纸伞','平江紙傘','Pingjiang Paper Parasols','平江路の紙傘'],'petals',
    [[-.866,.61,2.681,A,'fan'],[.112,.729,-2.571,J,'photo'],[.904,.546,-1.579,C,'chat']],m=>{
      court(m,-.396,2.226,P,0x56372f,I,.523,false);
      for(const [x,y,r,c] of [[-1.302,.486,.319,D],[-.697,.606,.391,F],[-.142,.39,.306,T]])parasol(m,x,.101,r,c,y,c===F?P:C);
      trays(m,.339,.155,.472,W,T,'pottery');
      // White moon gate, masonry rim and a bamboo grove behind the opening.
      plant(m,1.14,-.419,L,.83,'bamboo');
      const arc=(r:number,z:number):V[]=>Array.from({length:28},(_,i)=>[1.132+r*Math.cos(tau*i/28),.444+r*Math.sin(tau*i/28),z]);
      m.surface([arc(.442,-.219),arc(.442,.006),arc(.381,.006),arc(.381,-.219)],P);
      m.surface([arc(.391,.011),arc(.371,.011),arc(.371,-.22)],I);
      for(const s of sides)m.box(1.132+.358*s,0,-.109,.171,.231,.218,P);
      wharf(m,1.096,.168,1.015,W,3);
    }),
  'cn-taiyuan':scene(['老陈醋坊','老陳醋坊','Shanxi Vinegar Yard','山西の黒酢蔵'],'swallows',
    [[-1.198,.563,2.369,B,'look'],[-.062,.584,2.791,C,'sip'],[.576,.596,-2.443,R,'chat']],m=>{
      court(m,-.038,2.747,0x938877,D,I,.554);
      for(let i=0;i<5;i++){
        const x=(i-2)*.427,h=i%2?.272:.362;
        m.lathe(x,.173,[[0,.121],[h*.58,.19],[h*.899,.142],[h,.133],[h+.024,.152],[h+.036,.011]],i%2?0x4a2d33:0x8a442f,0,12);
        m.lathe(x,.173,[[h,.152],[h+.036,.158],[h+.066,.072],[h+.068,.004]],D,0,12);
        m.lathe(x,.173,[[h*.563,.192],[h*.602,.192]],G,10,12);
        disc(m,x,h*.558,.373,.063,G,R);
      }
      plant(m,1.402,.056,G,.485);
      drape(m,-.021,.514,.106,1.515,D,true,7);
    }),
  'cn-tianjin':scene(['海河年画社','海河年畫社','Haihe Print Studio','海河の年画工房'],'doves',
    [[-1.142,.637,2.22,P,'walk'],[.093,.566,-2.499,B,'look'],[.956,.558,-1.86,F,'wave']],m=>{
      arcade(m,-.282,2.543,4,0xe8bf87,0x80362a,'gable',.625);
      awning(m,-.272,.595,-.026,1.619,D);
      for(let i=0;i<4;i++){
        const x=-.84+.377*i;
        m.box(x,.063,.144,.336,.382,.046,W);
        m.box(x,.085,.169,.292,.341,.016,P);
        m.box(x,0,.138,.211,.069,.184,I);
        disc(m,x,.279,.198,.108,G,[D,T,B,R][i],11);
        for(const s of sides)m.beam([x,.232,.213],[x+.111*s,.291,.217],.026,F,0,.005);
      }
      at(m,1.027,0,.102,-.238,()=>cargo(m,0,0,J));
      plant(m,-1.345,.207,F,.506);
    }),
  'cn-urumqi':scene(['巴扎织毯','巴扎織毯','Bazaar Carpets','バザールの絨毯'],'swallows',
    [[-1.077,.628,2.55,T,'photo'],[-.158,.561,-2.67,P,'look'],[1,.525,-1.32,F,'chat']],m=>{
      arcade(m,-.014,2.794,5,0xe4a365,0x965036,'cornice',.647);
      for(const s of sides){
        const x=.832*s;
        m.lathe(x,-.393,[[.672,.311],[.803,.287],[.924,.166],[1.022,.034],[1.142,.006]],T,2,12);
        lamp(m,x,1.054,-.393,.039);
      }
      for(let j=0;j<3;j++){
        const x=-.811+.453*j,c=[D,J,VIO][j];
        m.box(x,.039,.054,.411,.539,.036,c);
        for(const s of sides){
          m.box(x+s*.169,.047,.077,.025,.516,.012,G);
          for(const k of sides)m.beam([x,.311+.229*k,.087],[x+s*.151,.312,.087],.012,C);
        }
        disc(m,x,.311,.108,.101,G,c===J?A:J);
        for(let k=0;k<8;k++)m.box(x+(k-3.5)*.052,.008,.058,.024,.039,.019,C,4);
      }
      trays(m,.897,.134,.927,G,L,'fruit');
      plant(m,-1.403,.076,D,.424);
    }),
  'cn-xiamen':scene(['鼓浪屿琴房','鼓浪嶼琴房','Gulangyu Piano Room','鼓浪嶼のピアノ'],'gulls',
    [[-.276,.481,3.1415,P,'play'],[.668,.672,-2.192,J,'photo'],[1.288,.574,-1.854,F,'fan']],m=>{
      arcade(m,-.454,1.89,3,0xd17656,P,'gable',.65);
      deck(m,-.299,.147,1.298,G,.063,.43);
      m.box(-.299,.076,.093,.892,.327,.275,I);
      m.box(-.299,.397,.094,.934,.033,.291,W);
      m.box(-.299,.239,.261,.93,.034,.151,I);
      for(let i=0;i<22;i++){
        const x=-.718+i*.04;
        m.box(x,.271,.294,.038,.026,.118,P);
        if(i%7!==2&&i%7!==6)m.box(x+.019,.294,.273,.019,.018,.064,I);
      }
      disc(m,-.299,.345,.248,.04,G,I);
      parasol(m,.947,-.093,.476,R,.538);
      tea(m,.927,.059,J);
      plant(m,1.429,-.18,L,.888,'palm');
      plant(m,-1.284,.201,F,.523);
    }),
  'cn-xining':scene(['湟水酥油花','湟水酥油花','Huangshui Butter Flowers','湟水のバター花'],'snow',
    [[-.95,.513,2.84,F,'look'],[.19,.71,-2.51,C,'photo'],[1.071,.526,-1.36,J,'wave']],m=>{
      court(m,-.019,2.86,P,D,0x498780,.627,false);
      counter(m,-.034,.17,1.905,D);
      for(let j=-2;j<=2;j++){
        const x=j*.382,y=.617-.075*Math.abs(j);
        m.box(x,.175,.163,.042,y-.174,.045,G);
        disc(m,x,y,.177,.183,G,J);
        for(let i=0;i<8;i++){
          const a=i*tau/8;
          m.beam([x,y,.211],[x+.143*Math.cos(a),y+.143*Math.sin(a),.227],.051,j%2?P:F,0,.01);
        }
        lamp(m,x,y,.245,.045);
      }
      for(const s of sides)plant(m,s*1.275,.113,G,.481);
    }),
  'cn-yinchuan':scene(['贺兰葡萄架','賀蘭葡萄架','Helan Grape Arbor','賀蘭山の葡萄棚'],'butterflies',
    [[-.835,.559,2.137,P,'chat'],[.202,.61,-2.721,VIO,'look'],[1.214,.62,-1.582,J,'sip']],m=>{
      for(const s of sides)for(const j of sides)m.box(1.19*s,0,-.245+j*.421,.069,.756,.069,W);
      for(const j of sides)m.box(0,.701,-.245+j*.421,2.79,.093,.083,W);
      for(let i=0;i<12;i++){
        const x=(i-5.5)*.239;
        m.box(x,.782,-.245,.091,.045,1.111,W);
        m.orb(x,.821,.07,.153,.088,i%2?L:J,0,6,3);
        if(i%3===0)lamp(m,x,.558,.18,.052);
        else for(let k=0;k<6;k++)m.orb(x+.049*Math.sin(k*2),.696-k*.039,.172+.04*Math.cos(2*k),.047,.055,VIO,0,6,3);
      }
      trays(m,-.386,.089,1.106,D,VIO,'fruit');
      tea(m,.675,.083,B);
      for(const s of sides)plant(m,s*1.429,.074,L,.621,'topiary');
    }),
  'cn-zhengzhou':scene(['商都青铜坊','商都青銅坊','Shang Bronze Studio','商都の青銅工房'],'fireflies',
    [[-.916,.579,2.431,T,'look'],[.334,.616,-2.478,C,'photo'],[.998,.587,-1.822,G,'walk']],m=>{
      court(m,.016,2.861,0x9d633f,W,I,.642);
      deck(m,-.337,.084,1.242,G,.077,.542);
      const bronze=0x44827b;
      for(const s of sides)for(const t of sides)m.lathe(-.331+s*.234,.071+.154*t,[[.084,.058],[.298,.076]],bronze,10,8);
      m.box(-.331,.276,.071,.681,.298,.479,bronze,10);
      for(const y of [.295,.487,.565])m.box(-.331,y,.071,.725,.026,.507,G,10);
      for(const s of sides){
        const x=-.331+s*.227;
        arch(m,x,.578,.144,.094,.047,bronze,I);
        disc(m,x,.418,.336,.071,G,J);
      }
      trays(m,.779,.176,.77,D,J,'pottery');
      plant(m,-1.197,.15,L,.67,'bamboo');
    }),
  'hk-hong-kong':scene(['维港叮叮车','維港叮叮車','Harbour Ding Ding','ビクトリア湾のトラム'],'gulls',
    [[-1.108,.567,2.471,P,'wave'],[-.496,.624,2.488,G,'photo'],[.688,.64,-2.128,F,'chat'],[1.243,.676,-1.57,C,'walk']],m=>{
      arcade(m,-.079,2.989,5,0xe19869,0x734732,'shutters',.658);
      tram(m,-.334,.203,1.488,0x168367,true);
      for(const [x,y,c] of [[-1.236,.94,R],[.59,.821,T],[1.202,1.047,F]]){
        m.box(x,y-.531,.032,.182,.532,.13,I);
        m.box(x,y-.528,.102,.165,.495,.017,c,11);
        for(let j=0;j<4;j++)m.box(x,y-.482+j*.122,.118,.121,.063,.013,I);
      }
      awning(m,.955,.486,.053,.968,R);
      trays(m,.938,.187,.852,D,C,'steamer');
      m.box(-.052,1.05,.194,2.967,.006,.012,I);
    }),
  'mo-macau':scene(['议事亭蛋挞','議事亭蛋撻','Senado Egg Tarts','セナド広場のエッグタルト'],'doves',
    [[-.961,.527,2.684,A,'sip'],[-.144,.627,-2.626,J,'photo'],[.795,.579,-1.232,C,'walk']],m=>{
      arcade(m,-.017,2.741,5,0xffce72,P,'shutters',.639);
      awning(m,-.533,.571,-.06,1.366,J);
      counter(m,-.529,.147,1.328,T);
      for(let i=0;i<6;i++)for(const s of sides){
        const x=-1.06+i*.209,z=.151+s*.062;
        m.lathe(x,z,[[.174,.057],[.211,.076],[.217,.065],[.213,.006]],0xc47039,0,9);
        m.orb(x,.214,z,.061,.014,G,0,8,3);
      }
      parasol(m,.857,.01,.39,0xf59168,.539);
      tea(m,.796,.156,T);
      for(const s of sides)plant(m,s*1.409,.148,L,.561,'topiary');
    }),

  'ae-dubai':scene(['河湾黄金市','河灣黃金市','Creek Gold Souk','クリークの黄金市場'],'gulls',
    [[-.942,.541,2.301,P,'look'],[-.306,.616,-2.163,G,'photo'],[.914,.676,-1.736,J,'sip']],m=>{
      arcade(m,-.374,2.362,4,0xe7b779,0x9e542e,'cornice',.602);
      // Wind tower with crossed beams and gold pendants on dark velvet.
      m.box(-1.173,.64,-.512,.522,.485,.508,C);
      for(let j=0;j<3;j++)m.box(-1.32+.143*j,.73,-.253,.111,.321,.034,W);
      for(const s of sides)m.box(-1.173,.883+s*.127,-.47,.69,.029,.083,W);
      m.box(-1.173,1.098,-.512,.579,.071,.564,0xd99056);
      counter(m,-.494,.158,1.486,W);
      for(let j=0;j<5;j++){
        const x=-1.069+.286*j;
        m.box(x,.17,.16,.232,.227,.146,I);
        for(const s of sides)m.beam([x,.217,.251],[x+s*.088,.394,.251],.009,G,10);
        disc(m,x,.246,.259,.043,G,j%2?T:G,11,9);
      }
      drape(m,-.41,.591,.112,2.078,G);
      avenueLamp(m,-1.422,.167,W,.694);
      plant(m,1.471,-.345,L,.947,'palm');
      at(m,.963,0,.11,0,()=>sampan(m,0,0,1.409,D,true),.823);
    }),
  'ar-buenos-aires':scene(['小路探戈','小路探戈','Caminito Tango','カミニートのタンゴ'],'doves',
    [[-.781,.534,.616,D,'play'],[-.031,.566,1.317,R,'chat'],[.22,.574,-1.492,I,'chat'],[.987,.671,-1.777,G,'photo']],m=>{
      for(const [x,h,c] of [[-.91,.581,0x289bca],[-.016,.716,R],[.878,.535,G]]){
        arcade(m,x,.851,1,c,c===G?J:C,'shutters',h);
        for(let i=0;i<8;i++)m.box(x-.358+.103*i,h+.038,.052,.016,.133,.02,I);
        m.box(x,h+.162,.053,.791,.018,.03,I);
        m.box(x,h+.034,-.022,.794,.027,.174,W);
      }
      deck(m,-.168,.155,1.525,W,.061);
      // Folded bellows and two banks of buttons.
      for(let i=0;i<13;i++)m.box(-.627+.034*i,.079,.14,.029,.261,i%2?.216:.161,i%2?I:D);
      for(const s of sides){
        const x=-.423+s*.261;
        m.box(x,.077,.138,.113,.279,.227,I);
        for(let j=0;j<4;j++)for(const k of sides)m.box(x+.022*k,.117+.054*j,.258,.021,.02,.019,C);
      }
      music(m,.885,.172,W);
      plant(m,1.437,.147,R,.536);
      drape(m,-.056,.781,.095,2.479,B,true,11);
    }),
  'au-melbourne':scene(['弗林德斯电车','弗林德斯電車','Flinders Street Tram','フリンダース通りのトラム'],'doves',
    [[-1.175,.544,1.296,R,'walk'],[-.633,.668,.344,C,'wave'],[.482,.611,-2.767,T,'photo']],m=>{
      arcade(m,-.255,2.617,4,0xe49e44,0x425b55,'clock',.639);
      for(let j=0;j<5;j++)clock(m,-.941+.336*j,.543,.021,.106);
      tram(m,.049,.237,1.65,0x166349);
      m.box(.041,.118,.423,1.653,.042,.018,G);
      plant(m,-1.446,.212,J,.558,'topiary');
      ticker(m,1.318,.068,.572,.567,J);
      bike(m,1.349,.235,D);
    }),
  'au-sydney':scene(['环形码头渡轮','環形碼頭渡輪','Circular Quay Ferry','サーキュラーキーのフェリー'],'gulls',
    [[-1.164,.574,2.35,T,'wave'],[-.447,.657,2.476,P,'photo'],[.79,.61,1.688,G,'walk']],m=>{
      canopy(m,-.17,2.964,P,.832,.296);
      wharf(m,-.153,-.286,2.574,J,8);
      m.box(.26,.011,.142,2.173,.029,.576,0x3897b7,13);
      m.lathe(.251,.124,[[.024,.081],[.038,.176],[.139,.254],[.141,.001]],J,0,16);
      m.beam([-.631,.141,.121],[1.123,.141,.121],.119,J,0,.127);
      for(const s of sides)disc(m,.251+.472*s,.262,.319,.07,R,P);
      for(let j=0;j<2;j++){
        const w=1.519-.404*j,h=.178+j*.186;
        m.box(.251,h,.121,w,.163,.354,G);
        m.box(.251,h+.04,.121,w-.022,.097,.362,I);
        for(let i=0;i<8;i++)m.box(.251+(i/7-.5)*w,h+.024,.121,.026,.128,.37,G);
        m.box(.251,h+.161,.121,w+.059,.039,.414,P);
      }
      m.box(.207,.543,.121,.193,.133,.189,J);
      for(const s of sides)lamp(m,.251+s*.661,.369,.299,.039);
      plant(m,1.423,-.056,L,.836,'palm');
      ticker(m,-1.119,.045,.641,.529,J);
    }),
  'br-sao-paulo':scene(['红廊画市','紅廊畫市','Paulista Art Market','パウリスタの絵画市'],'butterflies',
    [[-.932,.551,2.764,P,'look'],[.135,.624,-2.368,F,'photo'],[.879,.553,-1.371,J,'chat']],m=>{
      // Suspended glazed room, exposed scarlet rails and the free span below.
      m.box(0,.479,-.392,2.774,.453,.854,I);
      screen(m,0,.51,.058,2.649,.373,J,16);
      for(const s of sides){
        const z=-.352+.513*s;
        for(const k of sides)m.box(1.267*k,0,z,.132,1.144,.109,R);
        m.box(0,1.034,z,2.896,.125,.109,R);
      }
      for(let i=0;i<5;i++){
        const x=(i-2)*.423;
        m.box(x,.023,.154,.378,.363,.056,W);
        m.box(x,.043,.189,.344,.327,.014,[J,B,A,VIO,G][i]);
        disc(m,x-.055,.236,.22,.095,C,i%2?F:R);
        for(let j=0;j<4;j++)m.box(x-.119+.083*j,0,.223,.068,.03+.042*((j+i)%4),.018,I);
      }
      for(const s of sides)plant(m,s*1.537,-.085,L,.712,'palm');
      drape(m,0,.486,.246,2.49,G);
      for(const s of sides){
        plant(m,1.58*s,.287,s>0?F:R,.484);
        for(let i=0;i<4;i++)lamp(m,(.343+.246*i)*s,.954,.165,.027);
      }
    }),
  'ca-toronto':scene(['枫叶街车','楓葉街車','Maple Streetcar','メープルの市電'],'leaves',
    [[-1.022,.586,1.218,W,'look'],[.185,.518,-.682,C,'wave'],[1.056,.668,-2.371,G,'photo']],m=>{
      arcade(m,.004,2.831,5,0xa46147,I,'gable',.634);
      tram(m,.151,.194,1.745,0xde3628);
      m.box(.151,.132,.375,1.726,.043,.019,P);
      cart(m,-1.118,.173,.583,D);
      parasol(m,-1.082,.111,.376,R,.582);
      for(let j=0;j<4;j++){
        const x=-1.322+.125*j;
        m.lathe(x,.201,[[.226,.047],[.332,.047],[.359,.017],[.384,.016],[.384,.001]],0xc56123,0,7);
        m.lathe(x,.201,[[.251,.048],[.31,.048]],C,0,7);
      }
      plant(m,1.434,.069,R,.674);
    }),
  'ca-vancouver':scene(['海港水上飞机','海港水上飛機','Harbour Seaplane','港の水上飛行機'],'gulls',
    [[-.847,.601,2.248,F,'wave'],[.157,.586,-2.48,C,'photo'],[.86,.56,-1.741,J,'look']],m=>{
      wharf(m,-.02,-.615,2.987,J,8);
      m.box(.147,.004,-.038,2.291,.024,1.029,T,13);
      at(m,.128,0,-.133,-.398,()=>{
        for(const s of sides){
          m.beam([-.495,.076,s*.18],[.589,.086,s*.18],.054,B,0,.038);
          m.beam([.566,.079,s*.18],[.715,.116,s*.18],.04,B,0,.011);
          for(const k of sides)m.beam([.058+k*.215,.286,0],[.07+k*.193,.091,s*.18],.018,I);
          m.beam([.124,.326,0],[.108,.509,.563*s],.017,I);
          m.box(.199,.503,.449*s,.33,.061,.298,R);
        }
        m.beam([-.857,.353,0],[.286,.359,0],.044,P,0,.153);
        m.beam([.25,.359,0],[.623,.359,0],.152,R,0,.109);
        m.box(.185,.422,0,.412,.082,.239,I);
        m.box(.198,.503,0,.332,.063,.865,P);
        m.box(-.722,.37,0,.299,.028,.396,R);
        m.surface([[[-.855,.361,0],[-.86,.659,0]],[[-.548,.361,0],[-.753,.659,0]]],R,0,false);
        m.beam([.637,.189,-.139],[.637,.539,.139],.028,I);
        lamp(m,.676,.359,0,.043);
      });
      for(const s of sides)plant(m,1.338*s,-.039,L,s>0?.632:.944,'topiary');
      ticker(m,-1.072,.173,.604,.513,B);
      beacon(m,1.048,-.638,.785,R);
      for(let i=0;i<3;i++){
        const x=.912+.171*i;
        m.orb(x,.082,.322,.064,.064,i%2?A:P);
        m.lathe(x,.322,[[.104,.047],[.132,.048],[.153,.02]],R,0,8);
      }
    }),
  'ch-zurich':scene(['河畔钟表匠','河畔鐘錶匠','Limmat Watchmaker','リマト川の時計屋'],'snow',
    [[-.951,.628,2.58,C,'photo'],[.07,.541,-2.224,B,'look'],[.895,.58,-1.886,R,'chat']],m=>{
      arcade(m,-.033,2.589,3,0xe8bc84,J,'clock',.602);
      awning(m,-.053,.553,-.037,1.132,D);
      counter(m,-.072,.157,1.547,W);
      for(let i=-2;i<=2;i++){
        const x=-.072+i*.29,y=.275+.034*Math.abs(i);
        m.box(x,.169,.123,.176,y-.149,.069,I);
        clock(m,x,y,.182,.098+.012*Math.abs(i));
        lamp(m,x,y+.128+.01*Math.abs(i),.181,.019);
      }
      for(const s of sides)plant(m,s*1.351,.086,L,.592,'topiary');
    }),
  'cl-santiago':scene(['山坡缆车','山坡纜車','Hillside Funicular','丘のケーブルカー'],'leaves',
    [[-1.111,.538,2.417,C,'photo'],[-.291,.521,.845,R,'chat'],[.776,.586,-1.811,B,'look']],m=>{
      arcade(m,-1.138,.915,1,0xf7bb6f,D,'gable',.581);
      for(const s of sides)m.beam([-.703,.033,-.164+.176*s],[1.539,.906,-.164+.176*s],.024,I,10);
      for(let i=0;i<14;i++){
        const x=-.666+.163*i,h=.038+.0636*i;
        m.box(x,0,-.164,.069,h,.064,W);
        m.box(x,h,-.164,.071,.024,.484,W);
      }
      for(let j=0;j<2;j++){
        const x=-.211+j*1.078,h=.348+j*.422;
        m.box(x,h-.119,-.141,.548,.169,.413,J);
        screen(m,x,h-.035,.07,.476,.191,J);
        m.box(x,h+.161,-.141,.639,.053,.529,R,2);
        lamp(m,x-.235,h+.037,.114,.032);
      }
      plant(m,1.377,.135,L,.538,'topiary');
      plant(m,-1.419,.076,R,.478);
      ticker(m,.281,.147,.545,.354,J);
      plant(m,-.526,.206,F,.374);
    }),

  'co-bogota':scene(['山城咖啡摊','山城咖啡攤','Andean Coffee Stand','山の街の珈琲屋'],'butterflies',
    [[-1.144,.566,.811,R,'chat'],[-.738,.578,-.779,I,'sip'],[.71,.597,-2.342,F,'look']],m=>{
      arcade(m,-.202,2.478,4,0xf3b04d,0x216981,'shutters',.573);
      awning(m,-.178,.558,-.036,1.453,D);
      counter(m,-.238,.199,1.239,J);
      for(const s of sides){
        const x=-.238+s*.302;
        m.lathe(x,.198,[[.175,.111],[.215,.129],[.357,.118],[.379,.131],[.409,.063],[.409,.003]],s>0?G:I,10,12);
        m.beam([x-.095,.228,.204],[x-.195,.369,.204],.036,G,0,.021);
        m.lathe(x,.312,[[.177,.041],[.248,.056],[.248,.047],[.239,.004]],C,0,8);
      }
      trays(m,.851,.132,.756,D,F,'flowers');
      plant(m,-1.284,.106,J,.619,'palm');
      plant(m,1.398,.067,VIO,.698);
    }),
  'de-berlin':scene(['东边画廊','東邊畫廊','East Side Mural','イーストサイドの壁画'],'doves',
    [[-.844,.562,2.39,G,'photo'],[.264,.58,.267,R,'wave'],[1.062,.634,-1.991,I,'walk']],m=>{
      for(let i=0;i<11;i++){
        const x=-1.398+.277*i,h=.788+.04*Math.cos(i*.761);
        m.box(x,0,-.216,.274,h,.139,[0x3278ac,T,G,F,D,J][i%6]);
        m.box(x,h,-.215,.271,.042,.163,C);
        m.box(x,.064,-.116,.276,.058,.072,I);
        const y=.469+.182*Math.cos(i*.86);
        disc(m,x,y,-.103,.117,i%2?I:P,i%2?G:D);
        for(const s of sides)m.beam([x,y,-.068],[x+s*.131,.314,-.065],.023,s>0?I:P);
      }
      bike(m,-.868,.134,D);
      // The bear's head and muzzle emerge from the painted wall.
      m.orb(.357,.425,.023,.249,.243,0x263957,0,12,7);
      for(const s of sides){
        m.orb(.357+s*.176,.613,.051,.091,.096,I);
        m.orb(.357+s*.085,.471,.237,.029,.034,P);
      }
      m.orb(.357,.356,.237,.119,.072,C);
      m.orb(.357,.381,.328,.041,.038,I);
      plant(m,1.389,.168,L,.442);
    }),
  'eg-cairo':scene(['尼罗河帆影','尼羅河帆影','Nile Felucca','ナイルの帆船'],'gulls',
    [[-.911,.609,2.494,T,'wave'],[-.255,.623,2.037,P,'photo'],[1.146,.568,-1.76,G,'fan']],m=>{
      arcade(m,-.865,1.297,2,0xe4b468,0xb27047,'cornice',.584);
      awning(m,-.866,.561,-.036,1.178,B);
      trays(m,-.923,.172,1.091,D,T,'pottery');
      plant(m,-1.556,.067,L,.908,'palm');
      sampan(m,.721,.047,1.584,P,true);
      m.beam([.413,.169,.023],[1.407,1.141,.029],.018,W);
      m.surface([[[.432,.2,.026],[.721,.217,.143]],[[1.384,1.1,.027],[1.162,.304,.088]]],C,4,false);
      plant(m,1.497,-.393,L,.891,'palm');
      wharf(m,.483,-.443,1.621,B,5);
    }),
  'es-barcelona':scene(['彩瓷长椅','彩瓷長椅','Mosaic Bench','モザイクのベンチ'],'butterflies',
    [[-1.079,.611,1.988,P,'look'],[.071,.594,-2.765,R,'photo'],[.717,.553,-1.682,J,'fan']],m=>{
      arcade(m,-.085,2.519,4,0xffd699,B,'gable',.58);
      for(let i=0;i<24;i++){
        const x=-1.267+.107*i,z=.167+.094*Math.cos(i*.58),h=.209+.081*Math.sin(i*.81);
        m.box(x,.004,z,.112,.102,.183,0xe2a451);
        m.box(x,.107,z,.111,.029,.213,P);
        m.box(x,.128,z-.083,.114,h,.046,B);
        for(let j=0;j<3;j++)m.box(x,.134+j*h/3,z-.056,.101,h/3-.006,.014,[G,J,T,P,B,D,F][(i+3*j)%7]);
      }
      for(const s of sides){
        const x=1.46*s;
        m.lathe(x,-.197,[[0,.129],[.209,.108],[.411,.157],[.518,.084],[.804,.071],[.874,.134],[.941,.011]],s>0?A:B,0,10);
        lamp(m,x,.976,-.197,.084);
        plant(m,x,.134,F,.427);
      }
    }),
  'es-madrid':scene(['马约尔吉他','馬約爾吉他','Plaza Mayor Guitar','マヨール広場のギター'],'doves',
    [[-.731,.537,.71,R,'play'],[-.194,.611,-.764,P,'fan'],[.846,.591,-1.628,B,'photo']],m=>{
      arcade(m,-.011,2.891,5,0xb44f34,C,'shutters',.646);
      for(let i=-2;i<=2;i++){
        const x=i*.577;
        m.box(x,.71,.022,.434,.031,.163,I);
        m.box(x,.809,.098,.434,.019,.025,I);
        for(let j=-2;j<=2;j++)m.box(x+j*.101,.718,.094,.013,.101,.016,I);
      }
      deck(m,-.612,.179,1.353,D,.084);
      at(m,-.711,.091,.158,.252,()=>music(m,0,0,0xc66c2d));
      m.box(-.293,.101,.212,.239,.213,.197,W);
      parasol(m,.746,.096,.473,R,.587);
      tea(m,.723,.144,G);
      drape(m,-.039,.633,.127,2.752,G);
    }),
  'fi-helsinki':scene(['港口鲑鱼市','港口鮭魚市','Harbour Salmon Market','港のサーモン市場'],'gulls',
    [[-1.143,.63,2.614,B,'look'],[-.297,.571,-2.151,G,'chat'],[.688,.578,-2.017,R,'photo']],m=>{
      wharf(m,-.031,-.431,2.988,I,7);
      for(const s of sides){
        const x=.661*s;
        parasol(m,x,-.156,.614,A,s>0?.637:.541,s>0?D:P);
        counter(m,x,.135,1.116,I);
        for(let i=0;i<3;i++){
          const u=x+(i-1)*.353;
          m.orb(u,.252,.147,.103,.073,s>0?0xd3775f:0x9dbfda,0,10,5);
          m.beam([u-.09,.25,.133],[u-.175,.251,.135],.015,D,0,.064);
          m.orb(u+.065,.271,.222,.012,.013,I,0,5,2);
          m.beam([u-.045,.311,.138],[u-.093,.358,.142],.026,A,0,.002);
        }
      }
      ticker(m,-.033,-.34,.725,.75,B);
      drape(m,0,.51,.039,1.337,G,true,7);
      plant(m,1.429,.02,L,.761,'topiary');
    }),
  'fr-paris':scene(['塞纳旧书摊','塞納舊書攤','Seine Booksellers','セーヌ川の古書屋'],'leaves',
    [[-1.179,.511,2.796,F,'look'],[-.322,.566,-2.936,I,'sip'],[.66,.713,-2.351,C,'photo'],[1.155,.508,-1.884,B,'chat']],m=>{
      wharf(m,-.001,-.375,3.006,I,7);
      for(const s of sides){
        const x=-.578+.434*s;
        books(m,x,.033,.806,0x20564c);
        m.surface([[[x-.427,.367,-.022],[x-.427,.569,.197]],[[x+.427,.367,-.022],[x+.427,.569,.197]]],0x236554,2,false);
        for(const k of sides)m.beam([x+.403*k,.344,.126],[x+.403*k,.567,.197],.009,G);
      }
      // Open-air painter, box easel and a tiny landscape in relief.
      const x=.879;
      for(const s of sides)m.beam([x+s*.24,.013,.256],[x,.713,.006],.022,W);
      m.beam([x,0,-.291],[x,.647,.006],.019,W);
      m.box(x,.209,.151,.538,.391,.049,W);
      m.box(x,.237,.179,.492,.336,.021,0x82bbda);
      disc(m,x+.109,.482,.209,.056,P,G);
      for(const s of sides)m.beam([x+s*.104,.253,.217],[x,.551,.217],.017,I,0,.006);
      m.box(x,.237,.213,.49,.058,.017,J);
      m.box(x,.325,.218,.187,.017,.016,I);
      for(const s of sides){
        m.lathe(1.507*s,-.342,[[0,.082],[.106,.063],[.124,.035],[.811,.02],[.853,.096]],I,0,8);
        lamp(m,1.507*s,.904,-.342,.081);
        m.lathe(1.507*s,-.342,[[.982,.123],[1.072,.006]],I,2,6);
      }
      plant(m,.373,.161,F,.467);
    }),
  'gh-accra':scene(['阿克拉鼓市','阿克拉鼓市','Accra Drum Market','アクラの太鼓市'],'butterflies',
    [[-1.121,.519,2.184,P,'look'],[.013,.533,2.864,G,'play'],[.713,.597,-1.996,T,'photo']],m=>{
      canopy(m,-.062,2.825,G,.773,-.117);
      for(let i=0;i<5;i++){
        const x=-.963+.461*i;
        m.box(x,.053,-.348,.439,.671,.036,J);
        for(let k=0;k<6;k++)for(let j=0;j<3;j++)m.box(x+.142*(j-1),.057+.107*k,-.322,.14,.099,.023,[G,R,L,I,A][(k+2*j+3*i)%5],4);
      }
      for(let j=-2;j<=2;j++){
        const x=j*.503,h=j%2?.316:.437;
        m.lathe(x,.151,[[.006,.142],[.061,.144],[h*.52,.078],[h*.833,.167],[h,.175],[h,.005]],j%2?W:D,0,10);
        m.lathe(x,.151,[[h-.032,.181],[h+.018,.181],[h+.019,.001]],C,0,10);
        for(let k=0;k<10;k++){
          const a=k*tau/10;
          m.beam([x+.175*Math.cos(a),h,.151+.175*Math.sin(a)],[x+.077*Math.cos(a+.324),h*.51,.151+.077*Math.sin(a+.324)],.006,G);
        }
      }
      plant(m,1.482,-.069,L,.954,'palm');
    }),
  'id-jakarta':scene(['老城彩单车','老城彩單車','Kota Tua Bicycles','旧市街の自転車'],'swallows',
    [[-1.199,.493,1.663,C,'wave'],[-.337,.637,2.839,B,'photo'],[.942,.529,-1.131,F,'walk']],m=>{
      arcade(m,.055,2.524,4,P,D,'clock',.557);
      awning(m,.053,.524,-.026,.945,J);
      for(let j=0;j<4;j++){
        const x=-.971+j*.648,c=[F,J,G,T][j];
        at(m,x,0,.17,.308,()=>bike(m,0,0,c,true,1));
        m.lathe(x-.177,.244,[[.361,.133],[.381,.131],[.392,.069],[.446,.051],[.447,.002]],c,0,10);
      }
      for(const s of sides)plant(m,s*1.455,-.107,L,s>0?.944:.811,'palm');
    }),
};

export {eastWear as wardrobe} from '../carving/east-wear';
// The original brass shutter and bellows use the previous world-space
// origin. Rebase the whole assembly at the same pivot as the tripod.
const shutter=eastCraft['cn-shanghai'];
const fringe=eastCraft['gb-edinburgh'];
export const displays:typeof eastCraft={...eastCraft,
  'gb-edinburgh':[fringe[0],m=>{
    const start=m.xyz.length;
    fringe[1](m);
    for(let j=start;j<m.xyz.length;j+=3){
      const x=m.xyz[j],i=Math.round(x/.276),u=(x-.276*i)/.238;
      const a=Math.floor(8*u)/8,b=a+.125;
      m.xyz[j+2]+=tartanZ(i,a,0)*(b-u)*8+tartanZ(i,b,0)*(u-a)*8-.168;
    }
  }],
  'cn-shanghai':[shutter[0],m=>at(m,-.31,0,.284,.41,()=>{
    at(m,.31,0,-.209,0,()=>shutter[1](m));
  },.46)],
};
