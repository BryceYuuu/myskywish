import {type DistrictModel, type V, signs,tau} from '../landmarks/district-kit';
import {cream,black,wood,red,orange,honey,mint,jade,blue,sky,violet,pink,leaf,brick} from '../moments/west-kit';

type Detail=[string,(m:DistrictModel)=>void];

function ring(m:DistrictModel,x:number,z:number,y:number,r:number,h:number,c:number,n=10){
  m.lathe(x,z,[[y,r],[y+h,r]],c,10,n);
}
function arc(m:DistrictModel,x:number,y:number,z:number,r:number,w:number,c:number,n=16,turn=tau){
  const at=(i:number):V=>[x+r*Math.cos(i*turn/n),y+r*Math.sin(i*turn/n),z];
  for(let i=0;i<n;i++)m.beam(at(i),at(i+1),w,c);
}
function pennants(m:DistrictModel,x:number,y:number,z:number,w:number,sag:number,n:number,c:number,a:number){
  const p=(t:number,h:number):V=>[x+w*(t-.5),y-sag*Math.sin(t*Math.PI)-h,z];
  for(let i=0;i<n;i++){
    m.beam(p(i/n,0),p((i+1)/n,0),.005,wood);
    const v=(u:number,d:number)=>m.point(p((i+u)/n,d),i%2?c:a,4);
    m.ids.push(v(.06,0),v(.94,0),v(.5,Math.min(.117,w*.79/n)));
  }
}
function drawer(m:DistrictModel,x:number,z:number,y:number,w:number,h:number,c:number){
  m.box(x,y,z,w,h,.033,c);
  m.box(x,y+h*.411,z+.025,w*.216,.018,.034,honey,10);
}
function studs(m:DistrictModel,x:number,y:number,z:number,w:number,n:number,c:number){
  for(let i=0;i<n;i++)m.orb(x+(i/(n-1)-.5)*w,y,z,.014,.015,c,10,5,2);
}
function wheel(m:DistrictModel,x:number,y:number,z:number,r:number,c:number){
  arc(m,x,y,z,r,.011,c,12);
  for(let i=0;i<10;i++){
    const t=i*tau/10;
    m.beam([x,y,z],[x+r*Math.cos(t),y+r*Math.sin(t),z],.006,cream);
  }
  m.orb(x,y,z,.026,.026,c,10,7,3);
}

export const westCraft: Record<string,Detail>={
  'tw-hualien':['画框里的松枝',m=>{
    for(const [x,z] of [[-.58,.177],[.035,.306],[.58,.125]])for(const d of signs){
      m.beam([x+.12*d,.193,z],[x+.076*d,.349,z],.007,wood);
      for(let i=0;i<2;i++)m.orb(x+d*(.076+.019*i),.344-.039*i,z,.044,.019,leaf,0,5,2);
    }
  }],
  'ru-moscow':['八音盒鎏金发条',m=>{
    m.beam([.341,.137,.158],[.567,.137,.158],.023,honey,10);
    for(const d of signs)arc(m,.617,.137+.048*d,.158,.064,.012,honey,10);
    ring(m,0,.142,.092,.407,.016,honey,20);
  }],
  'ru-saint-petersburg':['彩蛋法贝热镶边',m=>{
    for(const i of [-2,-1,0,1,2]){
      const r=i?.113:.259,x=i*.335+Math.sign(i)*.074;
      for(const d of signs)ring(m,x,.18,.191+r*(1.36+.23*d),r*1.021,.016,honey,12);
    }
  }],
  'uz-samarkand':['釉砖画角嵌金',m=>{
    for(const x of [-.64,0,.64])for(const i of signs)for(const j of signs){
      const y=.398+j*.268;
      m.beam([x+i*.119,y,.133],[x+i*.222,y-j*.096,.133],.012,honey,10);
      m.box(x+i*.214,y-j*.024,.133,.037,.037,.021,cream);
    }
  }],
  'ma-marrakesh':['铜灯环形提梁',m=>{
    for(let i=-4;i<=4;i++)arc(m,i*.227,.514-(i%2===0?.117:0),.114,.047,.006,honey,5,Math.PI);
  }],
  'br-rio-de-janeiro':['电车顶通风窗',m=>{
    m.box(-.082,.564,.173,1.288,.078,.216,wood);
    for(let j=-5;j<=5;j++)m.box(-.082+.113*j,.581,.283,.067,.047,.022,cream);
    m.box(-.082,.639,.173,1.343,.024,.265,honey);
  }],
  'cu-havana':['老车镀铬腰线',m=>{
    for(const i of [0,1])m.box(-.076,.122+.084*i,.358,1.251,.012,.025,cream,10);
    for(const d of signs)arc(m,-.088+d*.43,.105,.397,.112,.012,honey,10,Math.PI);
    m.box(.301,.324,.352,.1,.048,.042,sky);
  }],
  'ca-montreal':['枫糖瓶麻绳封签',m=>{
    for(let i=0;i<6;i++){
      const x=-1.013+.201*i;
      m.box(x,.239,.26,.066,.051,.017,cream);
      m.box(x,.261,.269,.041,.013,.008,red);
      ring(m,x,.186,.332,.054,.018,red,8);
    }
  }],
  'au-perth':['风帆缆绳与翼标',m=>{
    for(const d of signs)m.beam([-.025,1.002,.15],[.047+d*.638,.236,.15],.007,wood);
    arc(m,.186,.441,.19,.085,.013,blue,12);m.beam([.128,.444,.201],[.207,.471,.201],.008,blue);
  }],
  'mn-ulaanbaatar':['毡房套索与彩结',m=>{
    for(const d of signs)for(let j=0;j<7;j++){
      const t=(j+1)*.319;
      m.beam([.711*Math.sin(t)*d,.076,-.243+.711*Math.cos(t)],[.711*Math.sin(t+.109)*d,.486,-.243+.711*Math.cos(t+.109)],.008,wood);
    }
    for(const d of signs)arc(m,d*.078,.793,-.015,.062,.009,red,9);
  }],
  'kz-almaty':['苹果木箱格板',m=>{
    for(const x of [-.566,.544])for(let j=-3;j<=3;j++)m.box(x+.117*j,.026,.33,.093,.123,.016,j%2?wood:honey);
  }],
  'lk-colombo':['莲花茶车黄铜壶嘴',m=>{
    for(const j of [-1,0,1]){
      const x=.899+.22*j;
      m.beam([x+.056,.258,.216],[x+.118,.312,.239],.017,honey,10,.011);
      arc(m,x-.068,.282,.237,.053,.009,honey,10);
    }
  }],
  'mv-male':['渔船绑扎麻绳',m=>{
    for(let j=0;j<5;j++)arc(m,-.387+j*.096,.171,.26,.039,.007,cream,8);
    m.beam([-.832,.221,.135],[-.251,.911,.131],.007,wood);
  }],
  'cn-foshan':['醒狮下颌金穗',m=>{
    for(let i=-6;i<=6;i++){
      m.beam([.029*i,.276,.484],[.033*i,.119+.014*Math.abs(i),.482],.009,i%2?cream:honey);
      m.box(.029*i,.271,.491,.018,.027,.012,honey,10);
    }
  }],
  'cn-dongguan':['兰舍月门铜饰',m=>{
    arc(m,.014,.418,.103,.403,.009,honey,21,Math.PI);
    for(const d of signs)for(let i=0;i<4;i++)m.box(.014+d*.397,.142+.071*i,.123,.068,.024,.026,jade);
  }],
  'cn-wenzhou':['绣绷调节螺扣',m=>{
    for(let i=-1;i<=1;i++){
      const h=i?.614:.693;
      for(const d of signs)m.box(i*.71+d*.032,h-.02,.231,.034,.068,.042,wood);
      m.box(i*.71,h+.013,.237,.142,.018,.03,honey,10);
      m.box(i*.71+.079,h-.008,.237,.027,.052,.053,honey,10);
    }
  }],
  'cn-shantou':['茶壶双耳壶把',m=>{
    for(const x of [-.8,.8]){
      arc(m,x-.096,.253,.178,.064,.014,wood,10);
      m.beam([x+.061,.217,.178],[x+.174,.291,.178],.029,brick,0,.012);
      drawer(m,x,.33,.035,.392,.063,brick);
    }
  }],
  'cn-jiujiang':['游船浮圈与竹篙',m=>{
    arc(m,-.526,.249,.256,.079,.013,red,12);
    m.beam([-.752,.14,.174],[.264,.422,.314],.012,wood);
    m.beam([-.779,.133,.174],[-.626,.175,.197],.028,honey);
  }],
  'cn-yueyang':['湖亭卷轴穗头',m=>{
    for(let i=-2;i<=2;i++)for(const d of signs){
      m.beam([i*.381+.157*d,.223,.089],[i*.381+.158*d,.144,.098],.007,honey);
      m.lathe(i*.381+.158*d,.098,[[.085,.022],[.147,.009]],red,0,6);
    }
  }],
  'cn-yichang':['橙船木货舱',m=>{
    for(let i=0;i<3;i++){
      const x=-.433+i*.151;
      m.box(x,.135,.073,.14,.123,.21,wood);
      for(const d of signs)m.orb(x+.029*d,.294,.135,.041,.038,orange,0,6,3);
    }
  }],
  'cn-zunyi':['辣椒铺竹筛',m=>{
    ring(m,0,.196,.268,.149,.044,honey,20);
    for(let j=-4;j<=4;j++)m.box(.029*j,.277,.196,.013,.012,.276-.028*Math.abs(j),cream);
    for(const d of signs)m.beam([-.118,.295,.194+d*.059],[.128,.295,.194+d*.059],.008,wood);
  }],
  'cn-jiayuguan':['驿车铁箍木板',m=>{
    for(let i=-5;i<=5;i++)m.box(.089*i,.162,.295,.073,.19,.013,i%2?wood:brick);
    for(const d of signs)m.box(.192*d,.153,.311,.044,.227,.022,black);
    studs(m,.054,.315,.311,.924,9,honey);
  }],
  'cn-turpan':['晾房葡萄爬藤',m=>{
    for(let i=-6;i<=6;i++){
      const x=i*.156;
      m.beam([x,.714,.073],[x+.088,.769+.064*(i%2),.076],.023,i%2?jade:leaf,0,.006);
      m.beam([x,.706,.08],[x-.065,.811,.106],.017,leaf,0,.002);
    }
  }],
  'cn-taian':['碑座莲纹压脚',m=>{
    for(let i=-2;i<=2;i++){
      const x=i*.446;
      m.box(x,.075,.348,.362,.018,.024,cream);
      for(const d of signs)m.beam([x,.048,.355],[x+.131*d,.105,.352],.011,honey);
    }
  }],
  'cn-zhenjiang':['醋坛朱绳扎口',m=>{
    for(let i=-3;i<=3;i++){
      const x=i*.388;
      ring(m,x,.12,.313,.126,.021,red);
      for(const d of signs)m.beam([x,.322,.239],[x+d*.062,.248,.293],.012,red);
    }
  }],
  'jp-nagoya':['金鯱层鳞',m=>{
    for(const d of signs)for(let j=0;j<3;j++){
      const x=d*(.478+j*.056);
      arc(m,x,.271+j*.043,.332,.063,.009,honey,6,Math.PI);
    }
  }],
  'jp-hiroshima':['纸鹤串珠吊穗',m=>{
    for(let i=-3;i<=3;i++)for(let j=0;j<2;j++)m.orb(i*.349,.587+.053*j,.139,.015,.021,j?honey:mint,10,5,2);
  }],
  'kr-jeju':['石像斗帽麻绳',m=>{
    for(const d of signs)for(const [h,r] of [[.697,.193],[.738,.223],[.763,.201]])ring(m,d*1.152,.061,h,r,.012,wood,12);
    drawer(m,0,.316,.058,.365,.081,orange);
  }],
  'kh-siem-reap':['莲灯水盘金边',m=>{
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      m.orb(.452*Math.cos(a),.152,.142+.452*Math.sin(a),.025,.037,honey,10,5,2);
    }
    ring(m,0,.142,.121,.449,.018,honey,20);
  }],
  'kh-phnom-penh':['宝石吊坠',m=>{
    for(let j=-3;j<=3;j++)m.lathe(j*.302,.213,[[.193,0],[.232,.034],[.268,.015]],j%2?sky:honey,11,6);
    studs(m,0,.146,.335,1.927,7,honey);
  }],
  'mm-yangon':['漆伞金边垂饰',m=>{
    for(let i=-1;i<=1;i++)for(let j=1;j<=5;j++){
      const x=i*.908+.436*Math.cos(tau*j/12),z=.096+.436*Math.sin(tau*j/12),y=i?.607:.781;
      m.beam([x,y,z],[x,y-.064,z],.006,honey);m.box(x,y-.081,z,.021,.032,.02,i?orange:red);
    }
  }],
  'ae-abu-dhabi':['白石池星纹镶边',m=>{
    ring(m,0,.124,.083,.57,.024,honey,24);
    for(let i=0;i<14;i++){
      const a=tau*i/14;
      m.box(.536*Math.cos(a),.112,.124+.536*Math.sin(a),.048,.038,.046,cream);
    }
  }],
  'de-hamburg':['风琴音管铜箍',m=>{
    for(let j=-9;j<=9;j++)ring(m,j*.105,-.039,.653+.241*Math.cos(j*.71),.049,.019,cream,8);
  }],
  'fr-nice':['花市木桶蓝釉纹',m=>{
    for(let i=-3;i<=3;i++)for(const h of [.051,.113])ring(m,i*.383,.083+(i%2)*.141,h,.089,.019,i%2?cream:blue,8);
  }],
  'es-seville':['舞扇收边流苏',m=>{
    arc(m,0,.264,.05,.462,.011,honey,18,Math.PI);
    for(let j=-3;j<=3;j++)m.beam([0,.264,.044],[j*.025,.081+.01*Math.abs(j),.056],.006,j%2?red:honey);
  }],
  'it-naples':['柴窑耐火砖拱',m=>{
    arc(m,-.464,.306,.489,.258,.019,cream,13,Math.PI);
    for(let j=0;j<=12;j++){
      const t=j*Math.PI/12;
      m.beam([-.464+.237*Math.cos(t),.306+.237*Math.sin(t),.491],[-.464+.281*Math.cos(t),.306+.281*Math.sin(t),.491],.009,brick);
    }
    ring(m,-.464,.079,.81,.092,.041,black);
  }],
  'pl-krakow':['琥珀底托抽屉',m=>{
    for(let j=-3;j<=3;j++){drawer(m,j*.29,.32,.055,.264,.087,j%2?jade:wood);ring(m,j*.29,.126,.201,.069,.025,honey,8)}
  }],
  'us-dallas':['牛仔帽皮带扣',m=>{
    for(let j=-2;j<=2;j++){
      ring(m,j*.492,.138,.279,.11,.034,j%2?red:wood,12);
      m.box(j*.492,.283,.251,.052,.029,.012,honey,10);
    }
  }],
  'us-austin':['舞台音箱金网',m=>{
    for(const d of signs){
      arc(m,d*.461,.239,.261,.107,.009,honey,12);
      for(let i=-2;i<=2;i++)m.box(d*.461+i*.033,.168,.267,.005,.139,.006,cream);
    }
  }],
  'us-san-antonio':['船头节庆彩旗',m=>{
    pennants(m,-.081,.568,.227,1.095,.148,8,mint,pink);
    for(const d of signs)m.box(-.081+d*.547,.173,.22,.016,.411,.019,honey);
  }],
  'us-phoenix':['仙人掌盆彩釉带',m=>{
    for(let j=-2;j<=2;j++){
      ring(m,j*.687,.111,.097,.167,.032,j%2?sky:honey,8);
      ring(m,j*.687,.111,.044,.151,.014,cream,8);
    }
  }],
  'us-portland':['书车梯形拉柄',m=>{
    for(const d of signs)m.beam([d*.786,.133,.334],[d*.806,.377,.289],.012,honey,10);
    m.box(.01,.364,.284,1.604,.024,.026,wood);
    for(const x of [-.39,.498])drawer(m,x,.328,.033,.614,.062,brick);
  }],
  'us-minneapolis':['雪橇牵引绳',m=>{
    for(const i of [-1,0,1]){
      for(const d of signs)m.beam([i*.89+.399,.144,.195+d*.147],[i*.89+.497,.081,.194],.009,red);
      arc(m,i*.89+.511,.062,.193,.041,.007,wood,9);
    }
  }],
  'us-detroit':['车身镀铬导流口',m=>{
    for(let i=0;i<5;i++)m.box(-.783+.036*i,.148,.357,.016,.062,.013,cream);
    for(const d of signs)arc(m,-.216+d*.43,.103,.395,.123,.009,cream,10,Math.PI);
    m.box(-.198,.192,.364,.734,.013,.017,honey,10);
  }],
  'us-nashville':['五把吉他琴枕',m=>{
    for(let i=-2;i<=2;i++)for(let j=0;j<4;j++)m.box(i*.547,.281+.053*j,.092,.124,.012,.023,j%2?cream:black);
  }],
  'us-orlando':['天鹅船羽片',m=>{
    for(const d of signs)for(let i=-3;i<=3;i++){
      m.beam([d*(.547+.041*i),.194,.409],[d*(.673+.064*i),.322-.014*Math.abs(i),.407],.033,cream,0,.005);
      m.beam([d*(.547+.041*i),.191,.426],[d*(.666+.064*i),.279-.014*Math.abs(i),.428],.008,sky,0,.003);
    }
  }],
  'us-salt-lake-city':['雪板鞋扣',m=>{
    for(let i=-2;i<=2;i++)for(const d of signs){
      m.box(i*.43+.061*d,.212,.134+d*.039,.092,.047,.076,black);
      m.box(i*.43+.061*d,.219,.172+d*.039,.064,.029,.028,cream);
    }
  }],
  'us-pittsburgh':['钢桥铆接边板',m=>{
    m.box(0,.184,.354,2.875,.028,.022,wood);studs(m,0,.198,.371,2.74,15,cream);
  }],
  'us-baltimore':['蓝蟹橱窗竹签',m=>{
    for(let j=-5;j<=5;j++)m.box(.109*j,.058,.336,.071,.081,.021,j%2?blue:cream);
    arc(m,0,.394,.379,.201,.012,honey,10,Math.PI);
  }],
  'us-st-louis':['明轮水车木桨',m=>{
    for(const [x,r,z] of [[-.45,.227,.287],[.596,.209,.271]])for(let i=0;i<12;i++){
      const t=i*tau/12;
      m.box(x+r*Math.cos(t),Math.max(0,r-.016+r*Math.sin(t)),z,.045,.043,.11,i%2?wood:red);
    }
  }],
  'us-kansas-city':['钢琴调音钮',m=>{
    studs(m,.073,.111,.236,.666,10,honey);
    for(const j of [-1,0,1])m.box(.073+j*.061,.069,.296,.038,.022,.068,honey,10);
  }],
  'us-charlotte':['王冠双层金边',m=>{
    for(const h of [.181,.37])ring(m,0,.038,h,h>.3?.411:.383,.019,cream,12);
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      m.orb(.329*Math.cos(a),.105,.038+.329*Math.sin(a),.026,.022,red,11,5,2);
    }
  }],
  'us-cleveland':['黑胶唱臂',m=>{
    for(let i=0;i<3;i++){
      const x=i*.71-.45,h=i===1?.724:.402;
      m.beam([x+.188,h+.154,.103],[x+.097,h-.107,.117],.014,honey,10);
      m.box(x+.104,h-.123,.122,.059,.034,.022,cream);
      m.orb(x+.188,h+.154,.111,.037,.037,black,0,6,4);
    }
  }],
  'us-san-jose':['芯片机座插槽',m=>{
    for(let i=-6;i<=6;i++){
      m.box(i*.052,.064,.295,.042,.048,.019,sky);
      m.box(i*.052,.088,.309,.027,.014,.012,black);
    }
  }],
  'us-sacramento':['果箱斜撑封条',m=>{
    for(const x of [-.416,.647]){
      for(const d of signs)m.beam([x-.39,d*.058+.107,.33],[x+.39,-d*.058+.107,.33],.013,wood);
      m.box(x,.051,.343,.158,.109,.017,cream);
      m.orb(x,.103,.359,.041,.041,orange,0,6,3);
    }
  }],
  'us-anchorage':['雪橇行李绑带',m=>{
    for(let i=0;i<4;i++){
      const x=-.365+.239*i;
      m.box(x,.22,.164,.042,.124+.041*(i%2),.308,wood);
      m.box(x,.273,.321,.051,.035,.013,honey,10);
    }
    for(const d of signs)m.beam([.932,.239,.168+.134*d],[1.134,.039,.183],.008,wood);
  }],
  'us-tampa':['灯塔检修护栏',m=>{
    for(let i=0;i<12;i++){
      const p=(j:number,y:number):V=>[-1.095+.17*Math.sin(j*tau/12),y,.021+.17*Math.cos(j*tau/12)];
      m.beam(p(i,.868),p(i,.939),.006,black);m.beam(p(i,.939),p(i+1,.939),.008,black);
    }
  }],
  'gb-leeds':['织机梭头与经轴',m=>{
    m.beam([-.312,.395,.197],[.054,.395,.197],.023,wood,0,.044);
    m.beam([.054,.395,.197],[.324,.395,.197],.044,wood,0,.007);
    for(const d of signs)arc(m,d*.562,.738,.179,.066,.012,honey,9);
  }],
  'gb-bristol':['彩球吊篮柳编',m=>{
    for(const i of [-1,0,1])for(let j=0;j<5;j++)
      m.box(i*.944+.025*(j-2),i?.127:.241,.113,.011,.093,.011,cream);
  }],
  'gb-newcastle':['邮筒铸铁底座',m=>{
    for(const [h,r] of [[.025,.109],[.101,.096],[.422,.127]])ring(m,1.485,.102,h,r,.014,black,12);
    arc(m,1.485,.222,.208,.029,.006,honey,9);
  }],
  'gb-cardiff':['竖琴调弦钉',m=>{
    for(let i=0;i<14;i++)m.orb(-.312+i*.042,.916-.137*Math.sin(i*Math.PI/15),.155,.013,.016,honey,10,5,2);
  }],
  'gb-belfast':['吊机轨道斜桁',m=>{
    for(const d of signs)for(let j=0;j<9;j++){
      const x=d*.861+(j-4.5)*.133,h=d===-1?1.14:.91;
      m.beam([x,h-(j%2?.12:.01),.127],[x+.133,h-(j%2?.01:.12),.127],.009,black);
    }
  }],
  'gb-york':['糖果罐木牌',m=>{
    for(let i=-4;i<=4;i++){
      m.box(.201*i,.063,.322,.123,.076,.016,i%2?cream:pink);
      m.box(.201*i,.083,.338,.065,.021,.014,violet);
    }
  }],
  'gb-bath':['泉池陶砖嵌石',m=>{
    for(let j=0;j<24;j++){
      const a=tau*j/24;
      m.box(.613*Math.cos(a),.135,-.05+.613*Math.sin(a),.054,.019,.052,j%2?blue:jade);
    }
  }],
  'us-indianapolis':['赛车尾翼支架',m=>{
    for(const d of signs)m.beam([-.532,.164,.171+.106*d],[-.688,.304,.165+.156*d],.013,honey,10);
    for(const i of [-1,0,1])m.box(-.45+i*.068,.114,.369,.044,.053,.024,black);
    arc(m,.304,.092,.398,.115,.008,honey,11,Math.PI);
  }],
  'us-milwaukee':['展架铜铆角',m=>{
    for(const [x,z] of [[-1.142,.204],[1.192,.198]])for(const d of signs)for(const y of [.163,.508]){
      m.box(x+.172*d,y,z,.034,.033,.021,honey,10);
      m.box(x+.151*d,y,z,.057,.012,.022,honey,10);
    }
  }],
  'us-memphis':['低音鼓压圈',m=>{
    arc(m,.001,.232,.345,.177,.008,cream);
    for(let j=0;j<8;j++)m.box(.177*Math.cos(j*tau/8),.223+.177*Math.sin(j*tau/8),.317,.021,.023,.076,honey,10);
  }],
  'tw-taoyuan':['桃灯织锦柜门',m=>{
    for(let j=-2;j<=2;j++){
      drawer(m,.032+.343*j,.329,.041,.301,.088,brick);
      m.box(.032+.343*j,.066,.373,.04,.036,.01,pink);
    }
  }],
  'tw-hsinchu':['玻璃铺双风轮支架',m=>{
    for(const d of signs){
      for(const s of signs)m.beam([1.234*d+.126*s,.016,.071],[1.234*d,.442,.054],.014,honey,10);
      arc(m,1.234*d,.685,.136,.206,.007,mint,14);
    }
  }],
  'tw-keelung':['彩港船头绞盘',m=>wheel(m,.143,.244,.323,.133,wood)],
  'tw-yilan':['煎盘木柄',m=>{
    for(const d of [-1,0,1]){
      const x=-.264+d*.365;
      m.beam([x,.216,.309],[x+.069,.237,.443],.023,wood);
      m.beam([x+.053,.235,.416],[x+.07,.238,.448],.026,black);
    }
    ring(m,.764,.138,.18,.241,.013,honey);
  }],
  'tw-chiayi':['饭桌竹篾隔板',m=>{
    for(let i=-5;i<=5;i++){
      const x=i*.133;
      m.box(x,.029,.324,.121,.118,.027,i%2?wood:brick);
      m.beam([x-.051,.046,.343],[x+.051,.126,.343],.009,honey);
    }
  }],
  'tw-taitung':['铁花琴台星串',m=>pennants(m,.06,.807,.115,1.756,.143,11,pink,sky)],
  'tw-nantou':['茶席竹帘排水槽',m=>{
    for(let j=-12;j<=12;j++)m.box(.054+.055*j,.162,.29,.034,.013,.093,wood);
  }],
  'tw-miaoli':['蒸汽机车连杆',m=>{
    for(let i=0;i<5;i++){
      const x=-.834+i*.3;
      m.beam([x,.121,.366],[x+.31,.067,.368],.014,black);
      m.orb(x,.116,.371,.024,.021,honey,10,5,2);
    }
  }],
  'cn-jilin':['冰莲座透明叠环',m=>{
    for(const h of [.011,.049,.085])ring(m,0,.097,h,.258,.015,cream,16);
    for(const d of signs)m.orb(d*1.373,.104,.037,.137,.104,cream,0,8,4);
  }],
  'cn-luzhou':['酒坛红纸封边',m=>{
    for(let i=-3;i<=3;i++){
      const r=.227-.034*Math.abs(i);
      ring(m,.376*i,.169,1.719*r,.774*r,.019,honey);
      for(const d of signs)m.beam([.376*i,r*1.718,.169+.787*r],[.376*i+d*.612*r,r*1.318,.169+.855*r],.012,red);
    }
  }],
};
