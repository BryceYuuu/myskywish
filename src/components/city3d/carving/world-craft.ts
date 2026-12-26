import {disk, arch, signs, tau, red, white, cream, rose, ink, wood, jade, teal, blue, sky, wine, honey, rust, type M, type V} from '../moments/world-kit';

// All contact points are in the built shop's frame, before the camera approach.
// A ring uses a double-sided strip so hollow handles read against luminous glass.
function bead(m:M,x:number,y:number,z:number,r:number,c:number){
  m.orb(x,y,z,r,r,c,0,6,3);
}
function flower(m:M,x:number,y:number,z:number,r:number,c:number){
  for(let i=0;i<6;i++)disk(m,x+r*Math.sin(i*tau/6),y+r*Math.cos(i*tau/6),z,r*.61,c,0,0,6);
  disk(m,x,y,z+.003,r*.713,honey,10,0,8);
}
function fringe(m:M,x:number,y:number,z:number,w:number,n:number,c:number){
  for(let i=0;i<n;i++){
    const u=x+w*(i/(n-1)-.5);
    m.beam([u,y,z],[u,y-.059,z+.011],.004,c,0,.013);
    disk(m,u,y-.057,z+.026,.017,i%2?cream:honey,0,0,4);
  }
}
function jar(m:M,x:number,y:number,z:number,r:number,c:number,lid:number){
  m.lathe(x,z,[[y,.86*r],[y+1.66*r,r],[y+1.81*r,.71*r]],c,0,9);
  m.lathe(x,z,[[y+1.8*r,.86*r],[y+2.07*r,.891*r],[y+2.07*r,0]],lid,0,9);
  disk(m,x,y+r,z+r,.528*r,lid,0,0,4);
}
function book(m:M,x:number,y:number,z:number,c:number){
  for(const s of signs){
    const leaf=(h:number):V[]=>[[x,h,z-.065],[x+s*.09,h+.034,z-.065],[x+s*.09,h+.089,z+.065],[x,h+.049,z+.065]];
    m.surface([leaf(y),leaf(y+.017)],c);
    const [a,b,p,q]=leaf(y+.017);
    m.surface([[a,b],[q,p]],cream,0,false);
    for(let i=0;i<3;i++){
      m.beam([x+.015*s,y+.044+i*.012,z-.019+i*.026],[x+.079*s,y+.068+i*.012,z-.019+i*.026],.003,wood);
    }
  }
}
function mug(m:M,x:number,y:number,z:number,c:number){
  m.lathe(x,z,[[y,.031],[y+.067,.038],[y+.073,.037],[y+.073,.029]],c,0,10);
  m.lathe(x,z,[[y+.066,.03],[y+.066,0]],wood,0,8);
  disk(m,x+.034,y+.037,z,.025,c,0,.017,9);
}
function pennant(m:M,x:number,y:number,z:number,c:number){
  m.beam([x,y,z],[x,y+.258,z],.008,wood);
  m.surface([[[x,y+.25,z],[x,y+.155,z]],[[x+.134,y+.228,z+.029],[x+.131,y+.147,z+.029]],[[x+.211,y+.194,z],[x+.209,y+.18,z]]],c,4,false);
}
function rosette(m:M,x:number,y:number,z:number,r:number,n:number,c:number){
  disk(m,x,y,z,r,c,0,r*.849,n*2);
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    m.beam([x,y,z+.008],[x+.842*r*Math.cos(a),y+.842*r*Math.sin(a),z],.004,c);
  }
  disk(m,x,y,z+.013,r*.231,honey,10);
}
export const worldCraft:Record<string,[string,(m:M)=>void]>={
  'in-mumbai':['出租车顶行李架',m=>{
    for(const s of signs)m.box(-.39,.4,.237+s*.135,.564,.016,.013,ink);
    for(let i=-3;i<=3;i++)m.box(-.39+.081*i,.398,.237,.014,.013,.294,ink);
    m.box(-.505,.413,.237,.165,.082,.241,rust);
    for(const s of signs)m.box(-.505+s*.047,.411,.237,.013,.089,.249,cream);
  }],
  'in-new-delhi':['花市铜盘供花',m=>{
    m.lathe(0,.244,[[0,.121],[.065,.051],[.099,.105],[.12,.167],[.128,0]],honey,10,10);
    for(let i=-3;i<=3;i++)bead(m,i*.037,.147,.251-.007*(i%2),.031,i%2?honey:rose);
  }],
  'it-rome':['冰淇淋樱桃脆棒',m=>{
    for(let i=-2;i<=2;i++){
      const x=i*.173-.376;
      m.beam([x-.006,.346,.225],[x+.051,.444,.217],.011,cream);
      bead(m,x-.012,.376,.238,.018,red);
      m.beam([x-.012,.386,.238],[x-.029,.411,.241],.002,jade);
    }
  }],
  'jp-kyoto':['和伞散落梅花纹',m=>{
    for(const [x,y,c] of [[-1.011,.278,cream],[-.504,.309,red],[.003,.278,white]]){
      flower(m,x-.124,y+.087,.26,.028,c);flower(m,x+.072,y+.116,.259,.018,c);
    }
  }],
  'jp-tokyo':['赤灯拉面筷架',m=>{
    for(let i=0;i<6;i++){
      const x=.11+(i-2.5)*1.174*.89/6;
      for(const s of signs)m.beam([x-.053,.212,.225],[x+.061,.338,.255+s*.017],.004,cream);
      disk(m,x,.113,.349,.046,i%2?rust:red,0,0,6);
      disk(m,x,.113,.352,.031,cream,0,.019,5);
    }
  }],
  'ke-nairobi':['珠链挂架',m=>{
    for(let i=-2;i<=2;i++){
      const x=-.106+i*.25;
      for(let j=-3;j<=3;j++)disk(m,x+j*.029,.068+.007*j*j,.33,.017,[cream,red,honey,sky][Math.abs(j)],0,0,6);
    }
  }],
  'kr-seoul':['锁墙同心大锁',m=>{
    arch(m,0,.494,.264,.101,honey,.023,10);
    for(const s of signs){m.box(s*.113,.43,.264,.021,.069,.03,honey,10);disk(m,s*.071,.391,.282,.096,rose);}
    disk(m,0,.337,.286,.136,rose,0,0,4);disk(m,0,.36,.292,.029,ink);m.box(0,.305,.293,.027,.046,.008,ink);
  }],
  'mx-mexico-city':['剪纸流苏花旗',m=>{
    for(let j=0;j<17;j++){
      const x=-1.591+3.13*(j+2.5)/22,y=.745-.105*Math.sin(Math.PI*(j+2.5)/22)-.052;
      disk(m,x,y,.187,.032,cream,4,.021,6);
    }
  }],
  'ng-lagos':['鼓面彩圈与鼓槌',m=>{
    for(let i=-3;i<=3;i++){
      const x=i*1.373*.89/7;
      m.lathe(x,.266,[[.303,.057],[.305,.043]],i%2?red:teal,0,9);
      for(const s of signs)m.beam([x-.048,.311,.266+s*.035],[x+.084,.355,.266-s*.026],.005,wood,0,.01);
    }
  }],
  'nl-amsterdam':['车篮郁金香',m=>{
    for(const s of signs)for(let j=-1;j<=1;j++){
      const x=s*1.116+.185,y=.379+.04*Math.abs(j);
      m.beam([x,.286,.226],[x+.039*j,y,.231],.004,jade);
      m.lathe(x+.039*j,.23,[[y-.015,.008],[y,.025],[y+.041,.022],[y+.036,0]],j===0?honey:red,0,6);
    }
  }],
  'nz-auckland':['码头绞盘系缆',m=>{
    m.lathe(.459,.413,[[.02,.094],[.051,.097],[.067,.058],[.194,.062],[.202,.089],[.226,.087],[.226,0]],blue,0,9);
    for(let j=0;j<3;j++)m.lathe(.459,.413,[[.09+.024*j,.064],[.101+.024*j,.074],[.112+.024*j,.064]],cream,0,9);
    m.beam([.459,.152,.474],[.142,.216,.085],.008,cream);
  }],
  'nz-wellington':['缆车侧门踏板',m=>{
    for(const s of signs){
      const x=-.305+s*.406;
      m.box(x,.109,.462,.254,.029,.102,ink);
      for(const t of signs)m.box(x+t*.101,.141,.461,.016,.359,.028,honey);
      m.box(x,.476,.463,.198,.015,.027,cream);
    }
  }],
  'pe-lima':['织毯菱纹和垂穗',m=>{
    fringe(m,0,.334,.057,.594,13,wine);
    for(let i=-2;i<=2;i++)disk(m,.128*i,.465,.06,.062,white,4,.037,4);
  }],
  'ph-manila':['彩车引擎格栅',m=>{
    for(let j=0;j<7;j++)m.box(.706+j*.026,.197,.45,.011,.09,.024,cream);
    m.box(.787,.135,.454,.224,.022,.036,ink);
    for(const s of signs)bead(m,.791+s*.076,.291,.46,.024,honey);
  }],
  'pt-lisbon':['电车蓝白站牌',m=>{
    m.box(-1.385,.379,.274,.386,.264,.055,blue);
    m.box(-1.385,.406,.304,.338,.207,.016,white);
    rosette(m,-1.385,.51,.318,.089,8,blue);
  }],
  'se-stockholm':['热饮奶泡桌盘',m=>{
    for(const s of signs){
      const x=.911*s;
      m.lathe(x,.24,[[.157,.065],[.165,.07],[.172,.064],[.172,0]],cream,0,10);
      for(const t of signs)bead(m,x+t*.027,.183,.242,.022,rust);
    }
  }],
  'th-bangkok':['船首缠花祈福结',m=>{
    m.beam([-1.44,.166,.016],[-1.594,.418,.016],.023,wood);
    for(let j=0;j<3;j++){
      const y=.298+.043*j,x=-1.517-j*.027;
      m.beam([x-.018,y,.038],[x+.071,y-.117,.106],.011,[rose,cream,honey][j],4);
      flower(m,x,y,.056,.024,[red,honey,rose][j]);
    }
  }],
  'tr-istanbul':['金纹咖啡杯托',m=>{
    for(const s of signs){
      const x=1.197*s;
      m.lathe(x,.172,[[.155,.157],[.166,.16],[.171,.146]],honey,10,12);
      for(const t of signs)disk(m,x+t*.112,.184,.173,.016,honey,10,.009,9);
      disk(m,x,.216,.228,.023,honey,10,0,6);
    }
  }],
  'vn-hanoi':['单车花篮雏菊',m=>{
    for(const [x,z] of [[-.226,.248],[1.167,.183]])for(let j=-1;j<=1;j++){
      const h=.363+.052*(j===0?1:0);
      m.beam([x,.285,z],[x+j*.043,h,z],.004,jade);
      flower(m,x+j*.043,h,z+.017,.019,j===0?white:rose);
    }
  }],
  'za-cape-town':['彩门铜环与信槽',m=>{
    for(const x of [-1.129,0,1.129]){
      m.box(x,.191,.007,.126,.029,.023,ink);
      m.box(x,.214,.009,.149,.014,.027,honey,10);
      disk(m,x,.31,.008,.034,honey,10,.024,12);bead(m,x,.337,.022,.016,honey);
    }
  }],
  'gr-athens':['陶台回纹罐耳',m=>{
    for(let j=0;j<7;j++){
      const x=-.512+(j-3)*1.286*.89/7;
      for(const s of signs)disk(m,x+s*.052,.245,.19,.031,j%2?cream:blue,0,.022,10);
    }
  }],
  'jp-osaka':['章鱼灯牌吸盘',m=>{
    for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
      const t=.2+j*.325;
      disk(m,i*(.053+.065*t),.669+(-.13+Math.abs(i)*.026)*t,.156+.041*t,.017,cream,11,.009,7);
    }
  }],
  'jp-sapporo':['铜钟摆橱窗',m=>{
    for(let i=-2;i<=2;i++){
      const x=i*.218;
      m.beam([x,.321,.262],[x+.023*i,.238,.262],.006,honey,10);
      disk(m,x+.023*i,.238,.271,.033,honey,10);
      disk(m,x+.023*i,.238,.274,.019,wood,0,.012,8);
    }
  }],
  'jp-fukuoka':['屋台酱汁罐',m=>{
    for(let i=-1;i<=1;i++)jar(m,.134*i,.174,.292,.035,[rust,ink,red][i+1],cream);
    fringe(m,0,.518,.337,1.193,8,wine);
  }],
  'jp-naha':['风狮爷鬃毛和牙',m=>{
    for(const s of signs){
      const x=s*1.054;
      for(let j=-3;j<=3;j++)disk(m,x+.123*Math.sin(j*.473),.461+.106*Math.cos(j*.473),.264,.035,honey,0,.018,8);
      for(const t of signs)m.beam([x+t*.044,.429,.338],[x+t*.035,.395,.341],.014,white,0,.002);
      bead(m,x,.459,.314,.025,ink);
    }
  }],
  'kr-busan':['渔船侧舷救生圈',m=>{
    for(const s of signs){
      const x=-.893+s*.284;
      disk(m,x,.161,.262,.076,red,0,.045,16);
      for(let j=0;j<4;j++){
        const a=j*tau/4;
        m.beam([x+.046*Math.cos(a),.161+.046*Math.sin(a),.264],[x+.078*Math.cos(a),.161+.078*Math.sin(a),.264],.014,white);
      }
    }
    pennant(m,-.802,.448,.034,blue);
  }],
  'th-chiang-mai':['花伞檐下垂铃',m=>{
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
      const x=.657*i+.132*j,h=.458-.062*(i%2),z=.388-.031*Math.abs(j);
      m.beam([x,h+.012,z],[x,h-.044,z],.004,wine);
      disk(m,x,h-.052,z,.021,honey,10,0,8);
    }
  }],
  'th-phuket':['南洋咖啡小饼盘',m=>{
    for(const x of [-1.102,0,1.102]){
      m.lathe(x,.245,[[.156,.057],[.169,.064],[.169,0]],cream,0,8);
      for(const s of signs)bead(m,x+s*.024,.181,.25,.019,honey);
    }
  }],
  'vn-ho-chi-minh-city':['滴滤咖啡钢壶',m=>{
    for(let i=-2;i<=2;i++){
      const x=-.241+i*.154;
      m.lathe(x,.205,[[.228,.065],[.239,.068],[.241,.038],[.299,.045],[.304,.051],[.309,0]],i%2?cream:sky,0,7);
    }
  }],
  'vn-da-nang':['竹篮船交叉篾条',m=>{
    for(let j=-1;j<=1;j++)for(let i=-3;i<=3;i++){
      const x=-.51+j*.611+.059*i;
      for(const s of signs)m.beam([x,.209,.351-i*i*.007],[x+.024*s,.107,.322-i*i*.007],.006,cream);
    }
  }],
  'id-bali':['石莲供盘香座',m=>{
    for(const s of signs){
      const x=.384*s;
      jar(m,x,0,.239,.067,wood,honey);
      for(let i=-1;i<=1;i++){
        m.beam([x,.113,.239],[x+.061*i,.416,.239],.004,red);
        disk(m,x+.061*i,.417,.246,.011,honey,1,0,7);
      }
    }
  }],
  'qa-doha':['木帆吊索与桅旗',m=>{
    for(const s of signs){
      m.beam([-.838,.941,.037],[-.838+.704*s,.198,.119],.006,cream);
      for(let i=0;i<7;i++)disk(m,-.838+s*(.109+.073*i),.136,.248-.007*i*i,.018,honey,10,0,7);
    }
    pennant(m,-.392,.15,.013,wine);
  }],
  'np-kathmandu':['转经轮铜莲纹',m=>{
    for(let j=-3;j<=3;j++)flower(m,j*.302,.26,.244,.029,j%2?teal:wine);
  }],
  'us-washington':['樱花书车摊开的书',m=>{
    book(m,-.236,.301,.173,wine);book(m,.279,.301,.178,blue);
    for(const s of signs)flower(m,s*.241,.082,.312,.039,rose);
  }],
  'us-miami':['老爷车飞翼尾鳍',m=>{
    for(const s of signs){
      const x=-.132-.539;
      m.surface([[[x-.091,.218,.192+s*.206],[x+.214,.218,.192+s*.206]],[[x-.15,.31,.192+s*.214],[x-.138,.306,.192+s*.214]]],rose,0,false);
      m.beam([x-.143,.309,.192+s*.222],[x+.184,.223,.192+s*.222],.011,cream);
      bead(m,x-.107,.237,.192+s*.211,.027,red);
    }
    m.box(-.132,.188,.428,1.219,.012,.013,white);
    for(const x of [-.337,.041])m.box(x,.227,.439,.072,.016,.018,ink);
  }],
  'us-las-vegas':['星形霓虹灯列',m=>{
    for(let j=0;j<12;j++){
      const a=j*tau/12,x=.352*Math.sin(a),y=.832+.295*Math.cos(a);
      disk(m,x,y,.158,.035,j%2?sky:rose,11,.016,9);disk(m,x,y,.159,.012,white,1,0,6);
    }
  }],
  'us-philadelphia':['自由钟悬挂铁箍',m=>{
    for(const s of signs){
      m.box(s*.091,.482,.19,.034,.125,.204,ink);
      disk(m,s*.091,.543,.297,.016,honey,10,0,9);
      m.beam([s*.082,.513,.193],[s*.144,.382,.19],.013,ink);
    }
    m.beam([0,.265,.191],[0,.094,.191],.022,ink);
    bead(m,0,.085,.191,.054,wood);
    m.lathe(0,.191,[[.172,.211],[.192,.203]],honey,10,24);
  }],
  'us-houston':['棒球纪念旗',m=>{
    for(let j=0;j<5;j++){
      const x=-1.219+.211*j;
      m.surface([[[x-.09,.295,.241],[x+.09,.295,.241]],[[x-.01,.416,.235],[x+.012,.416,.235]]],j%2?red:blue,4,false);
      disk(m,x,.328,.247,.024,white,4,0,5);
    }
    fringe(m,-.789,.33,.27,1.204,12,rust);
  }],
  'us-atlanta':['电影双片盘',m=>{
    for(const s of signs)rosette(m,.11+.168*s,.826,.048,.135,7,cream);
    m.box(.11,.699,.036,.619,.035,.071,ink);
    for(const s of signs)m.box(.11+s*.178,.659,.018,.037,.148,.071,wood);
  }],
  'us-san-diego':['煤气灯下烛杯',m=>{
    for(const [x,z] of [[-.752,.233],[.777,.261]]){
      m.lathe(x,z,[[.157,.043],[.179,.021],[.261,.012],[.272,.029],[.272,0]],honey,10,9);
      m.box(x,.27,z,.031,.071,.031,cream);m.orb(x,.357,z,.012,.026,honey,1,6,3);
    }
  }],
  'us-honolulu':['冲浪板棕榈花印',m=>{
    for(let i=0;i<5;i++){
      const x=-1.155+.194*i;
      flower(m,x,.342+.045*Math.sin(i),.174,.031,i%2?sky:red);
      disk(m,x,.267,.173,.029,cream,0,.019,8);
    }
  }],
  'us-new-orleans':['爵士鼓脚架',m=>{
    for(const s of signs){
      for(const t of signs)m.beam([.253*s,.183,.164],[.253*s+.067*t,.006,.215],.009,honey,10);
      m.beam([s*.104,.286,.278],[s*.162,.058,.31],.009,ink);
      m.beam([s*.092,.014,.31],[s*.137,.081,.304],.018,wood);
      m.beam([s*.053,.31,.231],[-s*.067,.385,.254],.009,cream);
    }
    disk(m,0,.166,.279,.112,honey,10,.101,16);
  }],
  'us-denver':['雪具店成排雪杖',m=>{
    for(let j=0;j<9;j++){
      const x=-1.168+.133*j;
      m.beam([x,.023,.261],[x+.059,.458,.251],.005,ink);
      m.beam([x+.059,.438,.251],[x+.076,.507,.249],.011,red);
      disk(m,x,.063,.27,.025,honey,0,.016,8);
    }
  }],
  'cn-sanya':['青椰纸伞签',m=>{
    for(let i=0;i<7;i++){
      const x=-.263+.174*i;
      m.lathe(x,.246,[[.399,.056],[.427,.006]],i%2?rose:honey,0,9);
      m.beam([x-.006,.406,.246],[x,.443,.246],.004,red);
    }
  }],
  'cn-zhuhai':['双贝珍珠脚链',m=>{
    for(const [x,r] of [[-.518,.69],[.542,.426]])for(let j=-6;j<=6;j++){
      disk(m,x+.62*r*Math.sin(j*.196),.134+.62*r*Math.cos(j*.196),.297,.022,cream,10,0,8);
    }
  }],
  'cn-wuxi':['泥人发髻小花',m=>{
    for(let i=0;i<5;i++){
      const x=-1.042+i*.347;
      flower(m,x-.085,.491,.248,.026,i%2?red:rose);
      for(const s of signs)disk(m,x+s*.05,.267,.303,.014,cream,0,0,4);
    }
  }],
  'cn-yangzhou':['竹蒸笼木扣',m=>{
    for(let i=0;i<5;i++)for(let j=0;j<[2,4,3,1,2][i];j++){
      const x=-1.263+.292*i;
      m.box(x,.179+j*.064,.329,.083,.034,.011,wood);
      for(const s of signs)disk(m,x+s*.028,.195+j*.064,.336,.009,honey,10,0,6);
    }
  }],
  'cn-shaoxing':['乌篷双窗木格',m=>{
    for(const x of [-.861,-.231]){
      m.box(x,.209,.436,.261,.145,.012,wood);
      m.box(x,.218,.446,.243,.123,.012,honey,12);
      for(let j=-2;j<=2;j++)m.box(x+j*.047,.21,.455,.012,.139,.01,ink);
      m.box(x,.271,.457,.25,.012,.011,ink);
    }
  }],
  'cn-quanzhou':['簪花铜发钗',m=>{
    for(let i=-1;i<=1;i++)for(const s of signs){
      const x=.615*i;
      m.beam([x-s*.143,.308,.161],[x+s*.169,.614,.161],.006,honey,10);
      bead(m,x+s*.169,.614,.161,.022,i===0?teal:cream);
    }
  }],
  'cn-luoyang':['牡丹盆描金纹',m=>{
    for(let j=-3;j<=3;j++){
      const x=.425*j;
      disk(m,x,.128,.326,.043,honey,10,.031,8);
      m.lathe(x,.175,[[.178,.171],[.194,.175]],honey,10,12);
    }
  }],
  'cn-dali':['扎染白花木夹',m=>{
    for(let j=0;j<7;j++){
      const x=-1.243+j*.299;
      for(const s of signs)m.box(x+s*.081,.69,.17,.026,.077,.036,wood);
      disk(m,x,.477,.217,.028,white,4,0,6);
    }
  }],
  'cn-lijiang':['水车轴承铆钉',m=>{
    for(const [x,y,z,r] of [[-.992,.552,.222,.516],[-.235,.349,.384,.313]]){
      for(let j=0;j<14;j++)disk(m,x+r*.95*Math.cos(j*tau/14),y+r*.95*Math.sin(j*tau/14),z+.008,.013,honey,10,0,6);
      disk(m,x,y,z+.069,.052,honey,10,.029,12);
    }
  }],
  'cn-yantai':['橡木桶塞酒标',m=>{
    for(const [x,z,y] of [[-1.318,.089,.453],[-.988,.113,.386],[-1.176,.362,.352],[1.346,.184,.402]]){
      m.lathe(x,z,[[y,.034],[y+.034,.028],[y+.038,0]],cream,0,7);
      disk(m,x,y*.496,z+.145,.063,cream,0,0,8);disk(m,x,y*.496,z+.147,.044,wine,0,0,4);
    }
  }],
  'cn-weihai':['信箱飞鸟邮戳',m=>{
    rosette(m,-1.282,.275,.35,.046,7,teal);
    for(let i=-2;i<=2;i++){
      const x=-.402+.202*i;
      for(const s of signs)m.beam([x+.027,.319,.214],[x+.027+s*.023,.338,.214],.003,ink);
      m.box(x,.192,.199,.11,.009,.006,blue);
    }
  }],
  'tw-kaohsiung':['货柜螺栓角件',m=>{
    for(const x of [-.658,.491])for(const s of signs)for(const y of [.511,.902]){
      m.box(x+s*.495,y-.026,.014,.088,.059,.044,ink);
      disk(m,x+s*.495,y,.039,.019,honey,10,.011,6);
    }
    book(m,-1.111,.299,.197,teal);
  }],
  'it-venice':['贡多拉丝绒靠背',m=>{
    m.box(-.346,.237,.131,.281,.144,.041,wine);
    for(const s of signs){
      m.box(-.346+.144*s,.193,.164,.033,.211,.057,honey,10);
      bead(m,-.346+.144*s,.414,.164,.026,honey);
    }
    arch(m,-.346,.335,.158,.115,honey,.019,10);
    for(let j=-2;j<=2;j++)disk(m,-.346+j*.048,.312,.159,.013,cream,0,0,7);
  }],
  'it-florence':['画架调色盘与笔',m=>{
    for(let i=-1;i<=1;i++){
      const x=.676*i+.189;
      disk(m,x,.217,.276,.074,wood);
      for(let j=0;j<5;j++)disk(m,x+.048*Math.cos(j*tau/5),.217+.048*Math.sin(j*tau/5),.281,.018,[cream,teal,red,honey,blue][j],0,0,6);
      m.beam([x-.065,.165,.294],[x+.096,.295,.294],.007,ink);
      m.beam([x+.096,.295,.294],[x+.121,.313,.294],.012,wine,0,.002);
    }
  }],
  'it-milan':['礼帽双色羽饰',m=>{
    for(let i=-3;i<=3;i++)for(const s of signs){
      const x=i*.286+.014,y=.425-.024*Math.abs(i);
      m.beam([x,y,.264],[x+.063,y+.081+s*.027,.239],.011,s<0?white:rose,0,.003);
    }
    fringe(m,0,.499,.257,2.266,15,ink);
  }],
  'at-vienna':['钢琴黄铜踏板',m=>{
    m.box(-.399,.031,.156,.271,.184,.092,ink);
    for(let j=-1;j<=1;j++){
      const x=-.399+j*.076;
      m.beam([x,.068,.178],[x,.023,.284],.012,honey,10,.021);
      m.box(x,.018,.291,.049,.014,.058,honey,10);
    }
    rosette(m,-.399,.116,.208,.053,8,honey);
  }],
  'cz-prague':['天文盘十二星芒',m=>{
    for(let j=0;j<12;j++){
      const a=j*tau/12;
      disk(m,.192*Math.sin(a),.632+.192*Math.cos(a),.151,.018,j%3?honey:white,10,0,4);
    }
    for(const s of signs)rosette(m,.367*s,.356,.196,.062,6,honey);
  }],
  'hu-budapest':['电车车票验票机',m=>{
    m.box(.889,0,.24,.04,.426,.042,ink);
    m.box(.889,.395,.239,.173,.229,.108,honey);
    m.box(.889,.536,.298,.127,.053,.024,teal);
    for(let j=-1;j<=1;j++)disk(m,.889+j*.044,.473,.301,.014,white,0,0,8);
    m.box(.889,.413,.299,.079,.017,.024,ink);
  }],
  'de-munich':['碱水面包粗盐粒',m=>{
    for(let i=0;i<5;i++)for(let j=0;j<9;j++){
      const x=-1.114+i*.321;
      disk(m,x+.102*Math.cos(j*tau/9),.377+.054*Math.sin(j*tau/9),.268,.008,white,0,0,5);
    }
  }],
  'dk-copenhagen':['新港小艇风向旗',m=>{
    pennant(m,-1.317,.149,.191,red);
    for(const s of signs)m.beam([-.612,.967,.202],[-.612+s*.767,.193,.216],.006,cream);
    for(let j=-3;j<=3;j++)disk(m,-.612+j*.136,.132,.421-.009*j*j,.034,white,0,.022,8);
  }],
  'no-oslo':['游船驾驶舱雨刷',m=>{
    for(const s of signs){
      m.beam([-.839+.156*s,.221,.49],[-.749+.156*s,.319,.49],.008,ink);
      m.box(-.749+.156*s,.29,.49,.01,.041,.014,ink);
      disk(m,-.839+.46*s,.156,.497,.039,red,0,.024,10);
    }
    pennant(m,-.583,.426,.341,blue);
  }],
  'ie-dublin':['木桶吧桌麦芽杯',m=>{
    for(const [x,h] of [[-1.333,.298],[-.977,.298],[1.345,.298]])mug(m,x,h,.151,jade);
  }],
  'be-brussels':['华夫巧克力淋面',m=>{
    for(let j=-3;j<=3;j++)for(let i=-1;i<=1;i++){
      const x=.214*j+i*.049;
      m.beam([x-.022,.315,.267],[x+.019,.246,.266],.007,wood);
      m.beam([x+.019,.246,.266],[x+.032,.284,.264],.006,wood);
    }
  }],
  'is-reykjavik':['彩色毛衣铜挂钩',m=>{
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.211;
      arch(m,x,.516,.142,.027,wood,.006);
      for(const s of signs)m.beam([x,.505,.139],[x+s*.081,.475,.131],.005,honey,10);
    }
  }],
  'cn-dunhuang':['飞绸金线穗与晾杆',m=>{
    m.box(0,.857,.054,2.807,.036,.084,wood);
    for(const s of signs)m.box(1.362*s,0,.051,.053,.874,.07,wood);
    for(let i=0;i<9;i++){
      const x=(i-4)*.292+.129*Math.sin(5.51+i);
      fringe(m,x,.26,.079,.134,3,honey);
    }
  }],
  'cn-kashgar':['手鼓红铜铃环',m=>{
    for(const x of [-1.118,-.101,.807])for(let j=0;j<8;j++){
      const a=j*tau/8;
      disk(m,x+.143*Math.cos(a),.491+.143*Math.sin(a),.126,.019,honey,10,.011,7);
    }
  }],
  'cn-qinhuangdao':['灯塔铁艺护栏',m=>{
    for(let i=0;i<14;i++){
      const a=tau*i/14;
      m.box(-.332+.193*Math.sin(a),.761,.198+.193*Math.cos(a),.012,.124,.012,ink);
    }
    m.lathe(-.332,.198,[[.872,.195],[.89,.195]],ink,0,14);
  }],
  'cn-kaifeng':['花灯彩架悬铃',m=>{
    for(let i=-4;i<=4;i++){
      const x=i*.284,h=.435+.089*Math.abs(i%2),r=.105-.016*Math.abs(i%2);
      m.lathe(x,.15,[[h-r-.107,.026],[h-r-.097,.027],[h-r-.056,.006]],honey,10,7);
    }
  }],
  'cn-jingdezhen':['青花瓶回纹口沿',m=>{
    for(let j=-4;j<=4;j++){
      const x=.248*j,h=.546-.054*Math.abs(j);
      m.lathe(x,.142,[[h-.016,.055],[h,.066],[h+.004,.046]],blue,0,9);
    }
  }],
  'cn-beihai':['珍珠柜金边镜面',m=>{
    for(let i=-2;i<=2;i++){
      const x=i*.395+.044;
      for(const s of signs)m.box(x+s*.165,.175,.174,.012,.268,.058,honey,10);
      m.box(x,.435,.174,.353,.019,.063,honey,10);
      disk(m,x,.391,.206,.021,honey,10,.013,7);
    }
  }],
  'cn-zhangye':['彩砂瓶软木塞',m=>{
    for(let i=0;i<7;i++){
      const x=-1.105+.293*i,h=.334+.102*(i%3);
      m.lathe(x,.173,[[h+.061,.034],[h+.099,.037],[h+.099,.002]],wood,0,7);
      disk(m,x,h+.054,.224,.024,honey,10,0,4);
    }
  }],
  'cn-chengde':['棋局茶盏与方凳',m=>{
    for(const s of signs){
      const x=.013+s*.248;
      m.box(x,.067,.235,.131,.023,.141,wood);
      for(const j of signs)for(const k of signs)m.box(x+j*.047,0,.235+k*.048,.02,.069,.023,red);
    }
    mug(m,.128,.156,.218,teal);
  }],
  'cn-datong':['刀削面碗红边筷',m=>{
    for(let j=-3;j<=3;j++){
      const x=-.644+j*1.583*.89/7;
      m.lathe(x,.211,[[.218,.07],[.227,.071]],red,0,10);
      for(const s of signs)m.beam([x-.064,.236,.173+s*.009],[x+.066,.236,.249+s*.009],.004,wood);
    }
  }],
  'tw-taichung':['珍奶封膜与杯套',m=>{
    for(let i=0;i<8;i++){
      const x=-1.097+.195*i;
      m.lathe(x,.204,[[.26,.052],[.287,.057]],teal,0,9);
      m.lathe(x,.204,[[.318,.064],[.337,.059]],white,0,9);
      disk(m,x,.274,.264,.014,honey,10,0,5);
    }
  }],
  'tw-tainan':['花灯门檐流苏结',m=>{
    for(const s of signs){
      const x=-.19+.536*s;
      flower(m,x,.744,.239,.038,red);
      fringe(m,x,.661,.245,.193,7,rust);
    }
  }],
};
