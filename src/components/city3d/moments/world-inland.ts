import {
  scene, front, arch, awning, stock, counter, lamp, garland, disk, palm, pot, bike, table,
  tide, hull, signs, tau, cream, rust, ink, blue, sky, teal, jade,
  honey, rose, red, wood, wine, white, type M, type V
} from './world-kit';
import type {Moment} from './types';

function gate(m:M,x:number,w:number,c:number){
  for(const s of signs){
    const u=x+w*s*.435;
    m.lathe(u,.129,[[0,.078],[.064,.073],[.09,.048],[.749,.046],[.783,.078]],c,0,8);
    lamp(m,u-s*.123,.523,.143,.063,red);
  }
  m.box(x,.657,.113,w,.124,.232,c);
  m.box(x,.601,.113,w+.061,.056,.267,honey);
  m.roof(x,.765,.105,w+.293,.61,.141,ink,.819);
  for(let j=-1;j<=1;j++)disk(m,x+j*.116,.714,.236,.044,honey,10,0,4);
}

export const inland:Record<string,Moment>={
  'cn-dunhuang':scene(['沙州飞绸','沙州飛綢','Shazhou Silks','沙州の絹の市'],'fireflies',
    [[-.746,.538,2.498,blue,'look'],[.076,.631,-2.627,white,'photo'],[.913,.525,-1.432,red,'fan']],m=>{
      front(m,0,3.348,'bazaar',0xde9152,teal,.746);
      for(let i=0;i<9;i++){
        const x=(i-4)*.292,c=[jade,rust,cream,teal,honey,rose,blue,red,cream][i];
        const row=(dx:number):V[]=>Array.from({length:11},(_,k)=>[x+dx+.129*Math.sin(.551*k+i),.868-.061*k,.085+.061*Math.sin(k*.6)]);
        m.surface([row(-.104),row(.104)],c,4,false);
        for(const s of signs)m.surface([row(.082*s),row(.093*s)].map(r=>r.map(([x,y,z]):V=>[x,y,z+.004])),honey,4,false);
      }
      stock(m,-.552,1.475,teal,.232,7,'vases');stock(m,.887,1.014,wood,.236,5,'boxes');
      for(const s of signs)lamp(m,s*1.467,.643,.147,.089);
    }),
  'cn-kashgar':scene(['花砖手鼓铺','花磚手鼓鋪','Tilework Drum Shop','タイルと手太鼓の店'],'doves',
    [[-.737,.505,1.889,honey,'look'],[-.117,.537,-1.36,rose,'play'],[.913,.664,-1.995,sky,'photo']],m=>{
      front(m,-.149,2.984,'bazaar',0xe0a762,teal,.862);
      for(const x of [-1.413,-.541,.391,1.202]){
        m.box(x,0,-.01,.146,.792,.073,teal);
        for(let i=0;i<7;i++){
          disk(m,x,.088+i*.109,.035,.064,white,0,0,4);
          disk(m,x,.088+i*.109,.039,.04,i%2?blue:honey,0,0,4);
        }
      }
      stock(m,-.371,1.787,wood,.181,7,'drums');
      for(const x of [-1.118,-.101,.807]){disk(m,x,.491,.113,.163,wood);disk(m,x,.491,.118,.146,cream);disk(m,x,.491,.122,.114,rust,0,.101,9);}
      table(m,1.101,.181,teal,'tea');pot(m,1.552,.03,blue,.285,rose);
      garland(m,-1.252,1.321,.838,.146,8,[honey,teal]);
    }),
  'cn-qinhuangdao':scene(['鸽巢灯塔','鴿巢燈塔','Beacon by the Sea','海辺の灯台'],'gulls',
    [[-.86,.669,2.121,red,'photo'],[.204,.793,-1.898,white,'wave'],[1.11,.782,-2.803,teal,'look']],m=>{
      front(m,-.626,2.065,'nordic',cream,red,.584);tide(m,.991,1.546,teal);hull(m,1.102,.112,1.131,blue,'double');
      const x=-.332,z=.198;
      for(let i=0;i<5;i++)m.lathe(x,z,[[i*.145,.205-i*.017],[i*.145+.145,.188-i*.017]],i%2?red:white,0,12);
      m.lathe(x,z,[[.725,.149],[.754,.198],[.781,.198],[.781,0]],ink,0,14);
      m.lathe(x,z,[[.782,.121],[.963,.12]],honey,1,10);
      m.lathe(x,z,[[.954,.153],[1.056,.017],[1.114,.009]],red,0,10);
      for(let j=0;j<10;j++){
        const a=j*tau/10;
        m.box(x+.123*Math.cos(a),.775,z+.123*Math.sin(a),.014,.193,.014,wood);
      }
      m.bulbs.push(x,.891,z+.124);
      bike(m,-1.157,.213,teal,true);pot(m,-1.537,.066,red,.334,white);
      garland(m,-1.458,-.43,.692,.083,7,[blue,cream]);
    }),
  'cn-kaifeng':scene(['汴梁灯棚','汴梁燈棚','Bianliang Lanterns','汴梁の灯籠市'],'fireflies',
    [[-.948,.547,1.837,red,'look'],[-.083,.526,-.887,cream,'fan'],[.758,.688,-2.711,sky,'photo']],m=>{
      front(m,0,3.012,'tile',0xe0a566,wood,.842);
      m.box(0,.709,.143,2.736,.041,.066,wood);
      for(const s of signs)m.box(1.318*s,0,.147,.045,.806,.044,wood);
      for(let i=-4;i<=4;i++){
        const x=i*.284,r=.105-.016*Math.abs(i%2),h=.435+.089*Math.abs(i%2),c=[red,rose,honey,teal,cream][Math.abs(i)];
        m.beam([x,.741,.149],[x,h,.149],.008,ink);
        lamp(m,x,h,.148,r,c);
        for(let j=-2;j<=2;j++)m.beam([x+j*.01,h-r,.148],[x+j*.014,h-r-.091,.148],.004,red);
        disk(m,x,h,.149+r,.056,c===cream?red:cream,0,.041,4);
      }
      stock(m,0,1.776,rust,.19,7,'boxes');
      for(const s of signs)pot(m,s*1.472,.205,teal,.282,honey);
    }),
  'cn-jingdezhen':scene(['御窑青花坊','御窯青花坊','Blue and White Kiln','御窯の染付工房'],'swallows',
    [[-.894,.523,2.106,sky,'look'],[.076,.646,-1.969,cream,'photo'],[.903,.558,-.772,blue,'chat']],m=>{
      for(let i=-1;i<=1;i++){
        const x=1.077*i,r=.483,y=i===0?.576:.317;
        m.box(x,0,-.447,.989,y,.751,rust);m.box(x,.022,-.06,.898,y-.01,.042,wood);
        const rim=(z:number):V[]=>Array.from({length:17},(_,j)=>[x+r*Math.cos(j*Math.PI/16),y+r*Math.sin(j*Math.PI/16),z]);
        m.surface([rim(-.833),rim(-.041)],0xad4f38,2,false);
        arch(m,x,y,-.055,.001,wood,r-.001);
        arch(m,x,y,-.047,.001,honey,r*.816,12);
        for(let j=0;j<4;j++)arch(m,x,y,-.031,.368+j*.037,j%2?rust:0xca7955,.03);
        for(let j=-2;j<=2;j++)m.box(x+j*.137,.067,-.02,.018,y+.283-j*j*.025,.023,wood);
      }
      counter(m,0,2.31,blue,.131);
      for(let i=-4;i<5;i++){
        const x=i*.248,h=.546-.054*Math.abs(i);
        m.lathe(x,.142,[[.174,.069],[.241,.09],[h-.119,.114],[h-.076,.068],[h-.033,.041],[h,.063],[h,.044]],white,0,12);
        m.lathe(x,.142,[[h-.03,.048],[h-.018,.054]],blue,0,12);
        for(let j=-1;j<=1;j++)disk(m,x+.053*j,h-.123,.259-.014*Math.abs(j),.029,blue,0,.014,j===0?7:4);
      }
      for(const s of signs)pot(m,s*1.461,.196,blue,.331,white);
    }),
  'cn-beihai':scene(['骑楼珍珠铺','騎樓珍珠鋪','Arcade Pearls','騎楼の真珠店'],'gulls',
    [[-.787,.561,1.703,teal,'photo'],[.147,.492,-2.217,cream,'look'],[1.076,.572,-1.093,rose,'fan']],m=>{
      front(m,0,3.188,'arcade',0xeab773,teal,.817);
      awning(m,.062,.654,-.038,2.263,teal,white);
      counter(m,.043,2.056,teal,.163);
      for(let i=-2;i<=2;i++){
        const x=i*.395+.044;
        m.box(x,.174,.17,.327,.265,.046,i%2?blue:wine);
        for(let j=-5;j<=5;j++)m.orb(x+.027*j,.255+j*j*.006,.214,.022,.022,j===0?honey:white,0,5,3);
        m.orb(x,.224,.224,.039,.038,white,0,7,3);
      }
      palm(m,-1.47,.073,.932);bike(m,1.394,.166,teal,true);
      garland(m,-1.376,1.352,.738,.053,11,[white,honey],true);
    }),
  'cn-zhangye':scene(['丹霞彩砂瓶','丹霞彩砂瓶','Danxia Sand Art','丹霞の砂絵瓶'],'swallows',
    [[-.858,.505,2.12,cream,'look'],[-.077,.64,-1.781,red,'photo'],[.938,.529,.917,blue,'chat']],m=>{
      front(m,0,3.171,'tile',0xd88f54,wood,.777);
      counter(m,-.229,2.092,rust,.165);
      for(let i=0;i<7;i++){
        const x=-1.105+i*.293,h=.334+.102*(i%3);
        const layer=(j:number):V[]=>Array.from({length:12},(_,k)=>{
          const a=k*tau/12,t=j/6,r=.073+.048*Math.sin(Math.PI*t);
          return [x+r*Math.sin(a),.177+t*(h-.178)+Math.sin(Math.PI*t)*.052*Math.cos(a*2+i),.173+r*Math.cos(a)];
        });
        for(let j=0;j<6;j++)m.surface([layer(j),layer(j+1)],[rust,honey,cream,0xd5764b,wine,teal][j]);
        m.lathe(x,.173,[[h,.073],[h+.036,.038],[h+.059,.046],[h+.068,.012]],cream,0,10);
      }
      garland(m,-1.21,1.202,.714,.064,9,[honey,red,cream]);
      table(m,1.239,.136,teal,'tea');pot(m,-1.479,.105,wood,.299,honey);
    }),
  'cn-chengde':scene(['山庄棋局','山莊棋局','Mountain Chess Garden','山荘の碁席'],'leaves',
    [[-.418,.499,2.352,sky,'look'],[.305,.506,-2.13,red,'chat'],[1.206,.551,-.751,cream,'sip']],m=>{
      front(m,0,3.198,'tile',rust,jade,.625);
      gate(m,.015,1.396,red);table(m,.013,.235,wood,'chess');table(m,1.122,.156,teal,'tea');
      for(const x of [-1.297,-.837,1.561]){
        const h=x===-1.297?.605:.441;
        m.lathe(x,.076,[[0,.088],[.141,.133],[.158,.128],[.167,0]],wood,0,8);
        m.beam([x,.168,.082],[x+.023,h,.084],.032,wood,0,.013);
        for(let i=0;i<4;i++){
          const y=h-.193+i*.099;
          m.orb(x+.096*Math.sin(i*3.72),y,.077,.18-.014*i,.098,i%2?jade:0x516529,0,7,3);
        }
      }
    }),
  'cn-datong':scene(['古城刀削面','古城刀削麵','Knife-Cut Noodles','古城の刀削麺屋'],'snow',
    [[-.605,.54,2.02,blue,'look'],[.313,.577,-1.372,red,'sip'],[.977,.54,-.748,cream,'chat']],m=>{
      front(m,-.635,1.954,'tile',0xa67e67,ink,.829);front(m,1.017,1.236,'tile',rust,wood,.642);
      stock(m,-.644,1.583,wood,.211,7,'bowls');
      for(let i=0;i<4;i++){
        const x=-1.121+.302*i,yt=.65-.081*(i%2);
        m.box(x,yt,.201,.274,.046,.069,wood);
        for(let j=0;j<10;j++){
          const p=x+.024*(j-4.5);
          m.beam([p,yt,.212],[p+.016*Math.cos(j),.319+.023*Math.sin(j),.231],.008,white);
        }
      }
      m.box(-.663,.729,.196,1.625,.026,.039,wood);
      for(const x of [-1.121,-.819,-.517,-.215])m.box(x,.599,.206,.017,.139,.021,wood);
      table(m,.656,.203,blue);table(m,1.277,.233,blue);
      garland(m,.323,1.534,.566,.076,6,[red,honey]);
    }),
  'tw-taichung':scene(['珍奶摇摇铺','珍奶搖搖鋪','Bubble Tea Bar','タピオカ茶屋'],'butterflies',
    [[-.902,.513,2.467,cream,'sip'],[.176,.579,-.873,teal,'chat'],[.769,.66,-1.521,rose,'photo']],m=>{
      front(m,0,3.224,'loft',0xda8956,teal,.804);
      awning(m,-.393,.594,-.06,1.822,teal);
      counter(m,-.409,1.67,teal,.213);
      for(let i=0;i<8;i++){
        const x=-1.097+.195*i,c=[0xd99964,rose,cream,0x96bd5c][i%4];
        m.lathe(x,.204,[[.174,.041],[.306,.056],[.316,.061],[.331,.054],[.331,0]],c,0,9);
        m.beam([x,.326,.21],[x+.022,.401,.199],.009,ink);
        for(let j=-1;j<=1;j++)disk(m,x+j*.023,.201+.007*Math.abs(j),.254,.012,ink,0,0,7);
      }
      m.lathe(.953,.189,[[0,.164],[.544,.221],[.553,.248],[.587,.242],[.587,0]],0xe7ad6f,0,18);
      m.lathe(.953,.189,[[.569,.246],[.611,.228],[.611,0]],teal,0,18);
      m.beam([.945,.605,.184],[1.058,.992,.201],.036,ink);
      for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)m.orb(.945+i*.058,.055+j*.067,.356-i*i*.011,.029,.026,ink,0,6,3);
      pot(m,1.474,.095,sky,.321,rose);bike(m,-1.565,.18,teal,true);
    }),
  'tw-tainan':scene(['赤崁花灯巷','赤崁花燈巷','Chihkan Lantern Lane','赤崁の提灯小路'],'fireflies',
    [[-.683,.584,2.247,rose,'look'],[.31,.743,-2.497,teal,'photo'],[1.125,.549,.607,cream,'wave']],m=>{
      front(m,0,3.171,'tile',0xcc5b37,0xa13b2a,.898);
      gate(m,-.19,1.267,rust);
      for(let i=0;i<5;i++){
        const x=[-1.427,-1.119,-.473,.079,.759][i];
        const top=i===2||i===3?.565:.767;
        m.beam([x,.198,.165],[x,top+.065,.165],.005,ink);
        for(let j=0;j<3;j++)lamp(m,x,top-.142*j,.165,.055,[red,honey,rose][(i+j)%3]);
      }
      bike(m,1.197,.237,sky,true);pot(m,-1.345,.352,cream,.265,red);
      table(m,.147,.205,teal,'tea');
    }),
};
