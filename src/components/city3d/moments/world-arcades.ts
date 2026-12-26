import {
  scene, front, arch, awning, stock, counter, lamp, garland, disk, palm, pot, bike, table,
  parasol, tram, tide, hull, stack, wheel, board, market, signs, tau, cream,
  rust, ink, blue, sky, teal, jade, honey, rose, red, wood, wine, white, type M
} from './world-kit';
import type {Moment} from './types';

function poles(m:M,w:number,h:number,flags=false,colours=[honey,cream]) {
  for(const s of signs)m.lathe(s*w,.223,[[0,.062],[.083,.036],[h,.017],[h+.046,0]],wood,0,7);
  garland(m,-w,w,h,.223,flags?17:11,colours,flags);
}
function posters(m:M,x:number,n:number,c:number){
  for(let i=0;i<n;i++){
    const p=x+(i-(n-1)*.5)*.311;
    m.box(p,.093,.042,.268,.372,.071,ink);
    m.box(p,.111,.083,.231,.336,.021,i%2?c:cream);
    disk(m,p,.311,.095,.083,i%2?cream:c);
    for(let j=0;j<3;j++)m.box(p,.161+.023*j,.097,.129+j*.012,.011,.011,wood);
    m.box(p,0,.048,.064,.103,.032,ink);
  }
}
function marquee(m:M,x:number,c:number){
  m.box(x,.468,.047,1.183,.235,.342,ink);
  m.box(x,.493,.051,1.207,.182,.357,c,11);
  for(let i=-5;i<=5;i++){
    for(const y of [.495,.664])disk(m,x+i*.105,y,.237,.014,cream,1,0,6);
    if(i%2===0)disk(m,x+i*.091,.581,.24,.061,white,11,.041,4);
  }
}

export const arcades:Record<string,Moment>={
  'gr-athens':scene(['蓝窗陶坊','藍窗陶坊','Blue Shutter Pottery','青窓の陶房'],'doves',
    [[-.631,.472,-2.88,wood,'look'],[.156,.612,-1.803,blue,'photo'],[.843,.583,.302,honey,'sip']],m=>{
      front(m,-.645,1.94,'civic',cream,blue,.782);front(m,1.033,1.316,'flat',white,teal,.599);
      stock(m,-.512,1.286,blue,.189,7);table(m,1.086,.211,blue,'tea');
      awning(m,1.056,.541,-.071,1.258,blue);
      for(const s of signs)pot(m,s*1.517,.171,blue,.339,rose);
    }),
  'jp-osaka':scene(['章鱼烧屋','章魚燒屋','Takoyaki Lanterns','たこ焼き横丁'],'swallows',
    [[-.412,.579,1.901,rose,'chat'],[.214,.556,-2.371,teal,'look'],[.954,.661,-1.17,white,'photo']],m=>{
      front(m,-.89,1.515,'loft',teal,red,.81);front(m,.83,1.804,'machiya',0xedcb8e,ink,.625);
      m.orb(.018,.799,.045,.207,.214,red,0,14,7);
      for(let i=-3;i<=3;i++)m.beam([i*.053,.669,.102],[i*.118,.539+Math.abs(i)*.026,.15],.039,red,0,.026);
      for(const s of signs){disk(m,s*.079,.842,.249,.044,cream);disk(m,s*.079,.843,.251,.017,ink);}
      disk(m,0,.749,.252,.05,rose,0,.027);
      stock(m,-.018,1.41,ink,.183,7,'bread');poles(m,1.376,.614,false,[red,red,cream]);
      bike(m,-1.125,.151,blue);
    }),
  'jp-sapporo':scene(['雪夜钟铺','雪夜鐘鋪','Clock Tower Workshop','雪夜の時計店'],'snow',
    [[-.286,.535,2.703,red,'look'],[.411,.658,-2.327,cream,'photo'],[1.15,.578,-.578,blue,'wave']],m=>{
      front(m,0,1.347,'nordic',white,red,.771);
      for(const s of signs){front(m,s*1.227,.994,'loft',rust,ink,.58);pot(m,s*1.237,.123,cream,.311,white);}
      counter(m,0,1.247,wood);
      for(let i=-2;i<=2;i++){
        const u=.218*i,h=.384-Math.abs(i)*.036;
        m.box(u,.174,.19,.206,h-.087,.126,wood);disk(m,u,h,.268,.084,cream,1);
        m.beam([u,h,.275],[u-.041,h+.045,.275],.006,ink);
        m.beam([u,h,.276],[u+.055,h+.016*i,.276],.005,ink);
      }
      garland(m,-1.44,1.44,.661,.038,11,[cream,honey]);
    }),
  'jp-fukuoka':scene(['夜风屋台','夜風屋台','Lantern Yatai','夜風の屋台'],'fireflies',
    [[-.82,.627,.721,cream,'chat'],[-.197,.53,2.113,red,'sip'],[.315,.56,-1.66,sky,'chat']],m=>{
      front(m,-1.153,.96,'machiya',cream,wood,.589);front(m,1.167,1.01,'loft',rust,teal,.776);
      stock(m,0,1.063,wood,.196,6,'bowls');
      for(const s of signs){wheel(m,.416*s,.084,.325,.084,true);m.box(s*.486,0,.115,.031,.559,.037,wood);}
      awning(m,0,.661,-.145,1.25,wine,wine,.455);
      garland(m,-.544,.544,.53,.316,6,[red,honey]);bike(m,1.181,.157,blue);
    }),
  'jp-naha':scene(['琉球红瓦巷','琉球紅瓦巷','Ryukyu Tile Kiln','琉球赤瓦の小路'],'butterflies',
    [[-.655,.552,2.114,cream,'photo'],[.27,.691,-1.84,blue,'fan'],[1.092,.534,-.351,red,'wave']],m=>{
      front(m,0,2.87,'tile',white,rust,.678);stock(m,0,1.383,teal,.188,6);
      for(const s of signs){
        const x=s*1.054;stack(m,x,.161,wood,.23);
        m.orb(x,.365,.161,.098,.132,0xe47d3a);
        m.orb(x,.471,.188,.135,.109,rust,0,10,5);
        for(const k of signs){m.orb(x+k*.089,.558,.169,.032,.051,rust);disk(m,x+k*.056,.491,.299,.026,white);disk(m,x+k*.056,.491,.302,.013,ink);}
        m.box(x,.421,.31,.111,.028,.048,cream);
      }
      palm(m,1.549,.14);
    }),
  'kr-busan':scene(['港口鱼市','港口魚市','Harbour Fish Market','港の魚市場'],'gulls',
    [[-.612,.741,-2.681,white,'wave'],[.633,.746,1.852,red,'look'],[1.435,.47,-1.6,teal,'chat']],m=>{
      tide(m,-.88,1.773);hull(m,-.893,.037,1.386,teal,'cabin');
      front(m,.893,1.675,'nordic',white,red,.697);awning(m,.91,.524,-.074,1.303,blue);
      counter(m,.767,1.21,blue,.183);
      for(let i=0;i<6;i++){
        const x=.318+.18*i;
        m.orb(x,.208,.178,.058,.046,sky);disk(m,x-.02,.22,.234,.011,ink);
        m.beam([x+.041,.209,.178],[x+.099,.229,.178],.006,teal,0,.034);
      }
      stack(m,1.56,.086,wood);lamp(m,.118,.37,.106);
      m.beam([-1.249,.188,.026],[-1.249,.904,.026],.016,wood);
      m.beam([-1.57,.166,.037],[-1.249,.89,.026],.007,cream);
      garland(m,-1.242,.164,.834,.031,7,[red,white,honey]);
      for(let i=0;i<4;i++)disk(m,-1.246+i*.219,.166,.254,.078,i%2?white:red,0,.055);
    }),
  'th-chiang-mai':scene(['花伞小院','花傘小院','Painted Parasol Yard','花傘の庭'],'butterflies',
    [[-.839,.661,2.021,honey,'photo'],[.226,.577,-.857,red,'fan'],[1.27,.527,-1.03,teal,'walk']],m=>{
      front(m,0,2.792,'thai',wood,rust,.746);
      for(let i=-2;i<=2;i++)parasol(m,.657*i,.104,market[i+2],.303,.607-.062*(i%2),[rose,cream,honey,red,teal][i+2]);
      pot(m,-1.394,.386,cream);pot(m,1.386,.354,teal,.258,honey);
    }),
  'th-phuket':scene(['彩廊咖啡','彩廊咖啡','Pastel Coffee Arcade','パステルの珈琲回廊'],'gulls',
    [[-.561,.542,-1.026,sky,'sip'],[.053,.642,1.942,rose,'chat'],[.971,.674,-1.665,cream,'photo']],m=>{
      for(let i=-1;i<=1;i++){front(m,i*1.102,1.051,'arch',[0xf99e9d,sky,honey][i+1],white,.702-.056*i);table(m,i*1.102,.153,[wine,teal,blue][i+1],'tea');}
      awning(m,0,.576,-.041,.991,teal);palm(m,-1.548,.135,.88);
    }),
  'vn-ho-chi-minh-city':scene(['西贡咖啡车','西貢咖啡車','Saigon Coffee Cart','サイゴンの珈琲屋台'],'swallows',
    [[-.826,.505,.702,teal,'sip'],[-.175,.547,2.45,white,'look'],[.466,.581,-.95,red,'chat']],m=>{
      front(m,-.809,1.718,'arch',honey,teal,.676);front(m,.952,1.61,'deco',sky,cream,.718);
      bike(m,.968,.161,ink,true);bike(m,1.423,.254,wine);
      stock(m,-.241,.863,teal,.206,5,'bowls');wheel(m,-.536,.098,.34,.098,true);
      parasol(m,-.509,.079,teal,.374,.622,honey);palm(m,-1.41,.058,.939);
    }),
  'vn-da-nang':scene(['韩江竹篮船','韓江竹籃船','Han River Basket Boats','ハン川の竹かご舟'],'gulls',
    [[-.672,.82,2.817,cream,'wave'],[.312,.767,-2.475,honey,'look'],[1.226,.68,-1.941,blue,'photo']],m=>{
      front(m,1.246,1.075,'tile',honey,teal,.54);stock(m,1.219,.736,wood,.169,4,'fruit');
      tide(m,-.526,2.26,sky);palm(m,-1.471,-.445,.992);
      for(let i=-1;i<=1;i++){
        const x=-.51+i*.611;
        m.lathe(x,.052,[[.023,.156],[.093,.257],[.227,.295],[.241,.262],[.121,.209],[.115,0]],i===0?honey:rust,0,20);
        m.lathe(x,.052,[[.173,.286],[.201,.296]],teal,0,20);
        m.beam([x-.313,.305,.085],[x+.31,.042,.297],.011,wood);
        lamp(m,x,.185,.165);
      }
    }),
  'id-bali':scene(['石莲供花','石蓮供花','Lotus Garden','石蓮の花庭'],'fireflies',
    [[-.422,.505,-2.32,white,'look'],[.361,.771,-2.24,wine,'photo'],[1.291,.522,-2.569,sky,'fan']],m=>{
      for(const s of signs){
        front(m,.876*s,1.221,'thai',rust,ink,.534);palm(m,1.528*s,.133,.957);
        for(let i=0;i<7;i++)m.box(s*(.249+i*.017),i*.141,.084,.39-.037*i,.142,.267,i%2?wood:ink);
        pot(m,s*.74,.263,honey,.243,white);
      }
      m.lathe(0,.262,[[0,.117],[.138,.051],[.229,.213],[.24,0]],wood,0,14);
      for(let i=0;i<9;i++)m.orb(.119*Math.sin(i*tau/9),.257,.262+.119*Math.cos(i*tau/9),.045,.059,rose);
      lamp(m,0,.302,.262,.046);
    }),
  'qa-doha':scene(['珍珠帆港','珍珠帆港','Pearl Dhow Quay','真珠と帆船の港'],'gulls',
    [[-.943,.765,.618,blue,'wave'],[.139,.812,-1.611,white,'photo'],[1.15,.545,-.481,red,'look']],m=>{
      tide(m,-.845,1.961,teal);hull(m,-.838,.033,1.601,wood,'double');
      front(m,.952,1.55,'arcade',cream,wood,.713);palm(m,1.482,.103,1.019);
      m.lathe(.797,.17,[[0,.298],[.084,.245],[.193,.142],[.216,.295],[.238,0]],cream,0,20);
      m.orb(.797,.396,.166,.155,.158,white,11,16,8);
      garland(m,.337,1.542,.627,.061,7,[wine,white]);
      for(let i=0;i<15;i++){
        const a=tau*i/15;
        m.orb(.797+.259*Math.cos(a),.228,.17+.259*Math.sin(a),.04,.039,white,0,6,3);
      }
      m.beam([-.832,.969,.04],[-1.576,.124,.039],.006,cream);
    }),
  'np-kathmandu':scene(['经幡转轮','經幡轉輪','Prayer Wheel Passage','祈りの回廊'],'doves',
    [[-.737,.573,2.582,red,'walk'],[.038,.556,-2.495,cream,'look'],[1.129,.696,-2.111,teal,'photo']],m=>{
      front(m,0,2.931,'tile',rust,wood,.741);
      poles(m,1.521,.939,true,[blue,white,red,jade,honey]);
      for(let i=-3;i<=3;i++){
        const x=i*.302;
        m.box(x,0,.152,.035,.492,.037,wood);
        m.lathe(x,.152,[[.124,.108],[.144,.106],[.182,.086],[.344,.086],[.377,.11],[.388,.107],[.389,.007]],honey,10,12);
        for(const y of [.188,.308])m.lathe(x,.152,[[y,.089],[y+.018,.089]],wine,0,12);
      }
      m.box(0,.472,.146,2.27,.064,.159,wood);
      garland(m,-1.053,1.053,.625,.165,17,[honey,jade,red,white,blue],true);
    }),
  'us-washington':scene(['樱花书车','櫻花書車','Cherry Blossom Books','桜の古書市'],'petals',
    [[-.465,.515,-2.86,blue,'look'],[.15,.568,-1.8,cream,'chat'],[.722,.648,-2.125,wine,'photo']],m=>{
      front(m,0,2.243,'civic',white,ink,.705);stock(m,0,1.272,wine,.179,7,'books');
      for(const s of signs){
        m.beam([1.376*s,0,.042],[1.377*s,.776,.021],.051,wood,0,.018);
        for(let i=0;i<9;i++)m.orb(1.357*s+Math.cos(i*1.8)*.223,.728+.137*Math.sin(i*1.8),.03+.13*Math.sin(i),.167,.14,i%2?0xffbac7:0xffd2c9,0,8,4);
        wheel(m,s*.454,.081,.321,.081,true);
      }
    }),
  'us-miami':scene(['霓虹老爷车','霓虹老爺車','Ocean Drive Cruiser','ネオンとクラシックカー'],'gulls',
    [[-.52,.689,1.969,cream,'photo'],[.498,.623,-1.129,blue,'wave'],[1.119,.717,-.953,honey,'chat']],m=>{
      front(m,-.891,1.65,'deco',sky,rose,.831);front(m,.819,1.626,'deco',0xf79294,sky,.616);
      tram(m,-.132,.192,rose,1.293,'oldtimer');
      for(const s of signs)palm(m,s*1.472,.146,1.006);
      marquee(m,-.854,teal);board(m,.943,0,.136,teal);
      board(m,1.155,0,.143,honey,.477);
      for(const s of signs){
        pot(m,s*1.269,.348,teal,.246,rose);
        for(const t of signs)disk(m,-.132+s*.389+t*.015,.102,.431,.056,sky,10,.031);
      }
      garland(m,-1.419,1.516,.787,.049,12,[rose,sky,white],true);
    }),
  'us-las-vegas':scene(['星芒霓虹','星芒霓虹','Starburst Neon','星のネオンサイン'],'fireflies',
    [[-.753,.586,.627,red,'wave'],[.105,.71,-2.211,white,'photo'],[.681,.609,-1.74,sky,'look']],m=>{
      front(m,-1.196,1.097,'deco',wine,sky,.67);front(m,1.232,1.012,'flat',teal,red,.742);
      for(const s of signs)m.box(s*.475,0,.018,.073,.637,.081,teal);
      marquee(m,0,red);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        m.beam([0,.832,.129],[.361*Math.sin(a),.832+.302*Math.cos(a),.127],.025,i%2?sky:honey,11,.008);
      }
      disk(m,0,.832,.154,.133,rose,11);disk(m,0,.832,.159,.067,cream,1);
      posters(m,1.232,3,rose);palm(m,-1.471,.16,.849);
      tram(m,-.401,.213,sky,1.546,'oldtimer');
      for(const s of signs){
        for(let i=0;i<6;i++)lamp(m,s*.476,.098+i*.067,.081,.026,i%2?rose:sky);
        disk(m,1.24+s*.221,.588,.057,.122,rose,11,.091,4);
      }
      pot(m,-1.261,.284,wine,.239,honey);
    }),
  'us-philadelphia':scene(['自由钟小院','自由鐘小院','Liberty Bell Yard','自由の鐘の庭'],'leaves',
    [[-.63,.524,2.042,cream,'photo'],[.132,.722,-2.764,teal,'look'],[1.172,.538,-.519,wine,'chat']],m=>{
      front(m,0,3.077,'loft',rust,cream,.791);
      m.lathe(0,.191,[[.127,.214],[.172,.204],[.269,.132],[.443,.111],[.47,.048],[.524,.047]],0xc89a5f,10,21);
      m.beam([-.035,.13,.404],[.021,.287,.332],.008,ink);
      m.box(0,.503,.187,.738,.079,.164,wood);
      for(const s of signs){
        m.box(.291*s,0,.178,.059,.514,.099,wood);pot(m,1.276*s,.103,cream,.347,red);
      }
      poles(m,1.436,.735,true,[red,white,blue]);bike(m,-.826,.141,teal);
      posters(m,.831,1,teal);for(const s of signs)lamp(m,s*.47,.412,-.015,.053);
    }),

  'us-houston':scene(['棒球纪念铺','棒球紀念鋪','Ballpark Souvenirs','球場の土産店'],'doves',
    [[-.41,.55,2.505,teal,'look'],[.21,.57,-.98,white,'wave'],[1.13,.63,-1.3,rust,'photo']],m=>{
      front(m,0,3.21,'arcade',rust,blue,.775);awning(m,-.8,.477,-.041,1.24,blue);
      stock(m,-.795,1.236,blue,.156,6,'boxes');
      for(const s of signs){
        m.beam([.417+s*.272,.144,.115],[.417-s*.4,.91,.115],.018,wood,0,.056);
        disk(m,.417,.598,.176,.207,white);
        for(let i=-3;i<=3;i++){
          const u=.417+s*(.081+i*i*.0081);
          m.beam([u-.016,.593+i*.039,.184],[u+.015,.612+i*.039,.184],.007,red);
        }
      }
      poles(m,1.47,.746,true,[blue,white,rust]);bike(m,1.219,.169,rust);
      for(let i=0;i<6;i++)m.orb(-1.27+i*.182,.332,.151,.04,.04,white,0,6,4);
    }),
  'us-atlanta':scene(['桃城放映厅','桃城放映廳','Peachtree Picture House','桃色の映画館'],'fireflies',
    [[-.91,.63,-.233,blue,'sip'],[-.317,.481,2.07,white,'look'],[.744,.57,-1.5,rose,'chat']],m=>{
      front(m,0,3.192,'dome',0xe49366,teal,.84);marquee(m,.11,red);
      posters(m,-.99,3,wine);posters(m,1.16,2,blue);
      for(const s of signs){
        const x=s*.275+.092;
        m.lathe(x,.31,[[0,.059],[.036,.021],[.206,.014],[.228,.023]],honey,10,8);
        m.orb(x,.246,.31,.038,.038,honey,10,6,3);
        m.beam([x,.205,.31],[.092+s*.376,.103,.27],.017,wine);
        m.beam([.092+s*.376,.103,.27],[.092+s*.459,.194,.156],.017,wine);
        disk(m,x,.293,.242,.088,honey,10,.058,6);
      }
      for(const s of signs){
        const x=.11+s*.464;
        m.lathe(x,.151,[[0,.094],[.049,.062],[.462,.052],[.475,.074]],honey,10,8);
        lamp(m,x,.288,.24,.061);
      }
    }),
  'us-san-diego':scene(['煤气灯晚餐','煤氣燈晚餐','Gaslamp Supper','ガス灯の夕食'],'gulls',
    [[-.521,.56,-1.4,rose,'sip'],[.145,.51,2.067,cream,'chat'],[.629,.541,-1.621,sky,'sip']],m=>{
      front(m,-.743,1.822,'loft',rust,ink,.846);front(m,.946,1.463,'timber',white,teal,.656);
      awning(m,-.744,.63,-.062,1.648,red);
      table(m,-.752,.233,red);table(m,.777,.261,sky);
      for(const x of [-1.448,.141,1.483]){
        m.lathe(x,.188,[[0,.07],[.096,.041],[.12,.018],[.514,.014],[.554,.069]],ink,0,8);
        m.lathe(x,.188,[[.553,.058],[.682,.082]],honey,1,6);
        m.lathe(x,.188,[[.682,.093],[.748,.013],[.787,0]],ink,0,6);
        for(const s of signs)m.beam([x+s*.05,.549,.201],[x+s*.076,.682,.202],.009,ink);
        m.bulbs.push(x,.615,.234);
      }
      palm(m,1.436,-.013,1.056);pot(m,-1.243,.118,teal,.256,white);
    }),
  'us-honolulu':scene(['花环冲浪屋','花環衝浪屋','Lei and Surf Shack','レイと波乗り小屋'],'gulls',
    [[-.621,.532,-1.6,cream,'look'],[.181,.674,-1.67,red,'photo'],[.897,.607,-.986,blue,'wave']],m=>{
      front(m,0,2.519,'palace',cream,jade,.657);
      for(const s of signs)palm(m,s*1.514,.143,.864+s*.122);
      for(let i=0;i<5;i++)board(m,-1.155+i*.194,0,.158,market[(i+2)%6],.581+.106*Math.sin(i));
      awning(m,.579,.57,-.04,1.256,teal);
      counter(m,.565,1.196,wood);
      for(let i=0;i<4;i++)for(let j=0;j<12;j++){
        const a=j*tau/12;m.orb(.16+.264*i+.089*Math.cos(a),.197+.089*Math.sin(a),.381,.026,.029,[cream,rose,honey][(i+j)%3],0,5,2);
      }
      pot(m,1.276,.27,rust,.246,honey);
    }),
  'us-new-orleans':scene(['铁艺阳台爵士','鐵藝陽臺爵士','Balcony Jazz','バルコニーのジャズ'],'fireflies',
    [[-.526,.53,.367,cream,'play'],[.462,.493,-.711,honey,'play'],[1.021,.663,-1.822,sky,'look'],[-1.337,.621,1.733,red,'photo']],m=>{
      front(m,0,3.204,'arch',0xf3ac62,teal,.895);
      m.box(0,.502,-.014,3.194,.054,.345,ink);
      for(const h of [.598,.721])m.box(0,h,.156,3.197,.019,.021,ink);
      for(let i=-12;i<=12;i++){
        m.box(i*.13,0.545,.156,.012,.186,.014,ink);
        disk(m,i*.13,.66,.156,.046,ink,0,.035,8);
      }
      for(const s of signs){
        m.box(1.49*s,0,.149,.048,.535,.061,ink);pot(m,s*1.214,.129,teal,.24,rose);
      }
      garland(m,-1.452,1.452,.528,.167,9,[honey,rose,sky]);
      disk(m,0,.167,.268,.166,wood);disk(m,0,.167,.271,.141,cream);disk(m,0,.166,.274,.066,ink);
      for(const s of signs)m.lathe(s*.253,.164,[[0,.063],[.017,.012],[.326,.014],[.347,.128],[.361,.068],[.374,.002]],honey,10,10);
    }),
  'us-denver':scene(['落基山雪具店','落基山雪具店','Rockies Ski Lodge','ロッキーのスキー小屋'],'snow',
    [[-.771,.501,2.791,teal,'look'],[-.241,.635,-2.08,rose,'photo'],[.671,.583,.92,blue,'sip']],m=>{
      front(m,-.634,1.838,'alpine',wood,cream,.733);front(m,.976,1.229,'loft',rust,ink,.587);
      m.box(-.641,.219,.139,1.354,.053,.103,ink);
      for(let i=0;i<10;i++){
        const x=-1.24+i*.133;
        m.beam([x-.065,0,.21],[x+.079,.631,.21],.027,[red,blue,teal,honey,white][i>>1]);
        m.beam([x+.079,.631,.21],[x+.081,.681,.244],.027,white,0,.016);
        m.box(x,.241,.238,.064,.069,.052,ink);
      }
      garland(m,-1.434,.18,.805,.067,8,[honey,cream]);table(m,.777,.189,red,'tea');bike(m,1.389,.213,honey);
    }),
};
