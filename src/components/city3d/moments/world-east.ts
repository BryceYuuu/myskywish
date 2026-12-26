import {
  scene, front, arch, awning, stock, counter, lamp, garland, disk, palm, pot, bike, table,
  parasol, tide, hull, stack, board, market, signs, tau, cream, rust, ink,
  blue, sky, teal, jade, honey, rose, red, wood, wine, white, type M, type V
} from './world-kit';
import type {Moment} from './types';

function bloom(m:M,x:number,y:number,z:number,r:number,c:number,n=7){
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    m.orb(x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),z,r*.42,r*.45,c,0,5,2);
  }
  m.orb(x,y,z+.017,r*.38,r*.38,honey,0,6,3);
}
function fanShell(m:M,x:number,y:number,z:number,r:number,c:number){
  const row=(t:number):V[]=>Array.from({length:19},(_,i)=>{
    const a=(i-9)*.133;
    return [x+r*t*Math.sin(a),y+r*t*Math.cos(a),z+.072*Math.sin(t*2)+(i%2)*.019];
  });
  m.surface([row(.09),row(.55),row(.95),row(1)],c,0,false);
  for(let j=0;j<19;j+=2)m.beam(row(.1)[j],row(1)[j],.004,honey,10,.009);
}

export const east:Record<string,Moment>={
  'cn-sanya':scene(['椰风水吧','椰風水吧','Coconut Breeze Bar','椰子の実スタンド'],'gulls',
    [[-.88,.546,1.268,red,'wave'],[-.115,.522,2.653,cream,'sip'],[.716,.593,-1.886,teal,'chat']],m=>{
      front(m,-.078,2.211,'thai',cream,0xb67525,.594);
      palm(m,-1.416,.068,.904);palm(m,1.421,.173,1.069);
      parasol(m,-.97,.202,teal,.432,.723,honey);
      table(m,-.941,.262,sky);counter(m,.208,1.348,teal);
      for(let i=0;i<7;i++){
        const x=-.307+.174*i;
        m.lathe(x,.236,[[.174,.039],[.251,.075],[.302,.069],[.329,.048],[.33,0]],i%2?jade:0xb4c743,0,8);
        m.lathe(x,.236,[[.321,.057],[.337,.042],[.337,0]],cream,0,8);
        m.beam([x,.316,.243],[x+.044,.417,.246],.006,market[i%6]);
      }
      board(m,1.029,0,.166,rose);board(m,1.236,0,.133,teal,.561);
      garland(m,-1.367,1.446,.697,.201,10,[cream,honey,rose]);
    }),
  'cn-zhuhai':scene(['日月贝艺廊','日月貝藝廊','Twin Shell Gallery','日月貝のギャラリー'],'gulls',
    [[-.869,.566,2.111,teal,'look'],[.315,.74,-2.371,white,'photo'],[1.28,.566,.842,rose,'wave']],m=>{
      front(m,-.42,2.42,'deco',sky,cream,.603);front(m,1.238,.824,'flat',white,teal,.73);
      for(const [x,r] of [[-.518,.69],[.542,.426]]){
        m.lathe(x,.184,[[0,r*.42],[.094,r*.38],[.137,.072],[.168,.081]],teal,10,14);
        fanShell(m,x,.139,.19,r,white);m.orb(x,.232,.286,.105,.106,cream,1,12,6);
      }
      palm(m,-1.417,.174,.92);stock(m,1.208,.644,blue,.182,4,'bowls');
      bike(m,-1.208,.398,rose,true);
      awning(m,1.237,.59,-.048,.787,sky);pot(m,1.619,.196,white,.32,rose);
    }),
  'cn-wuxi':scene(['惠山泥人坊','惠山泥人坊','Huishan Clay Dolls','恵山の泥人形工房'],'swallows',
    [[-.665,.503,2.457,sky,'look'],[.141,.622,-2.16,rose,'photo'],[1.031,.531,-1.073,white,'fan']],m=>{
      front(m,0,3.232,'tile',white,ink,.802);
      counter(m,-.361,1.936,wood,.188);
      for(let i=0;i<5;i++){
        const x=-1.042+i*.347,c=[red,teal,rose,jade,wine][i];
        m.orb(x,.283,.189,.118,.109,c,0,9,4);
        m.orb(x,.408,.182,.118,.116,ink,0,9,4);
        m.orb(x,.401,.231,.104,.097,cream,0,9,4);
        for(const s of signs){
          m.orb(x+s*.082,.491,.19,.049,.053,ink,0,6,3);
          disk(m,x+s*.032,.41,.333,.012,ink,0,0,6);
          disk(m,x+s*.053,.382,.329,.016,rose,0,0,7);
        }
        disk(m,x,.296,.313,.047,honey,10,0,4);
      }
      garland(m,-1.26,.613,.703,.076,7,[red,honey]);table(m,1.076,.203,blue,'tea');pot(m,1.506,.251,teal);
    }),
  'cn-yangzhou':scene(['东关早茶','東關早茶','Dongguan Morning Tea','東関の朝飲茶'],'leaves',
    [[-.823,.487,2.643,blue,'look'],[-.225,.531,-1.723,cream,'chat'],[.892,.531,.964,teal,'sip']],m=>{
      front(m,-.675,1.984,'tile',0xb09979,wood,.81);front(m,1.034,1.274,'tile',white,ink,.645);
      counter(m,-.683,1.615,wood,.203);
      for(let i=0;i<5;i++){
        const x=-1.263+.292*i,n=[2,4,3,1,2][i];
        for(let j=0;j<n;j++)m.lathe(x,.203,[[.174+j*.064,.109],[.228+j*.064,.125],[.238+j*.064,.116],[.238+j*.064,0]],j%2?0xe5a450:0xd48742,0,10);
        for(let j=-1;j<=1;j++)m.orb(x+j*.062,.18+n*.064,.215-j*j*.043,.043,.041,white,0,6,3);
      }
      table(m,.624,.177,teal,'tea');table(m,1.289,.221,blue);
      for(const x of [-1.142,-.651,-.16])lamp(m,x,.563,.074,.064,red);
    }),
  'cn-shaoxing':scene(['乌篷酒埠','烏篷酒埠','Black Awning Wharf','黒い幌船の酒蔵'],'fireflies',
    [[-.923,.796,2.413,white,'photo'],[.056,.814,-2.485,blue,'look'],[1.228,.656,-1.654,red,'sip']],m=>{
      front(m,0,3.247,'tile',cream,ink,.763);
      tide(m,-.457,2.375,teal);hull(m,-.45,.26,2.011,wood);
      for(const p of [-.861,-.231]){
        const row=(x:number):V[]=>Array.from({length:11},(_,j)=>[x,.174+.293*Math.sin(j*Math.PI/10),.261+.172*Math.cos(j*Math.PI/10)]);
        m.surface([row(p-.241),row(p+.24)],ink,0,false);
        for(let i=-1;i<=1;i++)m.surface([row(p+i*.23-.008).map(([x,y,z]):V=>[x,y+.006,z]),row(p+i*.23+.008).map(([x,y,z]):V=>[x,y+.006,z])],wood,0,false);
      }
      m.beam([-.621,.331,.48],[.534,.044,.404],.015,honey);
      for(const [x,z,h] of [[.962,.053,.344],[1.286,.087,.41],[1.135,.341,.286],[1.497,.31,.259]]){
        m.lathe(x,z,[[0,.092],[h*.66,.151],[h*.89,.074],[h,.076]],wood,0,12);
        m.lathe(x,z,[[h-.047,.095],[h,.074],[h,0]],red,0,9);
        disk(m,x,h*.55,z+.154,.057,red,0,0,4);
      }
      garland(m,-1.29,1.248,.659,.048,7,[red,honey]);
    }),
  'cn-quanzhou':scene(['红砖簪花铺','紅磚簪花鋪','Flower Crowns','赤煉瓦の花飾り店'],'petals',
    [[-.836,.547,1.552,cream,'chat'],[-.128,.48,-.889,rose,'wave'],[.789,.692,-1.84,blue,'photo']],m=>{
      front(m,0,3.114,'tile',0xc85536,rust,.733);
      for(const s of signs){
        m.beam([s*1.015,.928,-.461],[s*1.403,1.031,-.447],.044,rust,0,.024);
        m.beam([s*1.403,1.031,-.447],[s*1.55,1.205,-.449],.028,rust,0,.01);
        pot(m,1.343*s,.218,teal,.39,honey);
      }
      stock(m,0,1.951,teal,.229,6,'boxes');
      for(let i=-1;i<=1;i++){
        const x=i*.615;
        disk(m,x,.481,.105,.183,jade,0,.119);
        for(let j=0;j<8;j++){
          const a=j*tau/8;
          bloom(m,x+.155*Math.cos(a),.481+.155*Math.sin(a),.132,.062,[rose,cream,red,honey][(i+j+1)%4],5);
        }
      }
    }),
  'cn-luoyang':scene(['花朝牡丹台','花朝牡丹臺','Peony Terrace','牡丹の花見台'],'petals',
    [[-.942,.603,2.141,sky,'fan'],[.145,.76,-2.748,cream,'photo'],[.828,.542,-.88,rose,'look']],m=>{
      front(m,0,3.396,'tile',red,0xbb792c,.844);
      for(let i=-3;i<=3;i++){
        const x=.425*i,y=.532-.081*Math.abs(i);
        m.lathe(x,.175,[[0,.113],[.117,.142],[.189,.171],[.22,.165],[.22,0]],i%2?cream:teal,0,10);
        m.beam([x,.218,.178],[x,y,.194],.025,jade);
        for(const s of signs)m.beam([x,.237,.194],[x+s*.152,y-.039,.204],.049,jade,0,.006);
        bloom(m,x,y,.222,.186,[rose,wine,white,red][Math.abs(i)],9);
        bloom(m,x,y,.264,.122,[red,rose,cream,rose][Math.abs(i)],7);
      }
      garland(m,-1.243,1.243,.81,.056,7,[rose,honey]);
    }),
  'cn-dali':scene(['蓝晒扎染院','藍曬紮染院','Indigo Courtyard','藍染めの中庭'],'butterflies',
    [[-.72,.611,2.917,cream,'look'],[.148,.552,-2.03,rose,'photo'],[1.12,.581,-1.447,teal,'walk']],m=>{
      front(m,-.469,2.315,'tile',white,ink,.831);front(m,1.223,.909,'tile',cream,teal,.569);
      for(const x of [-1.428,.727])m.box(x,0,.138,.037,.766,.037,wood);
      m.box(-.342,.734,.138,2.243,.033,.033,wood);
      for(let i=0;i<7;i++){
        const x=-1.243+i*.299,c=i%2?blue:0x29397b;
        m.surface([[[x-.142,.73,.153],[x+.141,.73,.153]],[[x-.137,.433,.206],[x+.135,.414,.193]],[[x-.118,.261,.188],[x+.142,.235,.18]]],c,4,false);
        for(let j=0;j<3;j++)disk(m,x,.343+.139*j,.213,.065,white,0,.039,j%2?7:4);
        m.box(x,.692,.175,.275,.021,.014,white);
      }
      stock(m,-.377,1.542,blue,.241,7,'boxes');pot(m,-1.467,.218,blue,.382,rose);
      bike(m,1.199,.194,jade,true);
    }),
  'cn-lijiang':scene(['水车木廊','水車木廊','Waterwheel Walk','水車の回廊'],'fireflies',
    [[-1.05,.813,1.703,rose,'photo'],[.271,.59,-2.111,sky,'look'],[1.075,.56,.631,white,'sip']],m=>{
      front(m,0,3.302,'tile',0xcf9363,wood,.784);
      tide(m,-.805,1.747,teal);
      for(const [x,r,z] of [[-.992,.516,.109],[-.235,.313,.27]]){
        const y=r+.036;
        for(const d of [z-.108,z+.109])disk(m,x,y,d,r,wood,0,r*.895,24);
        for(let j=0;j<14;j++){
          const a=j*tau/14,u=Math.cos(a)*r,v=Math.sin(a)*r;
          m.beam([x,y,z],[x+u,y+v,z],.016,wood);
          m.box(x+.959*u,y+.959*v,z,.047,.052,.233,0xc1814a);
        }
        m.beam([x,y,z-.173],[x,y,z+.168],.053,honey);
        disk(m,x,y,z+.175,.068,ink);
      }
      table(m,.707,.217,red,'tea');pot(m,1.336,.223,wood,.392);
      garland(m,.13,1.374,.654,.102,6,[red,red,honey]);
    }),
  'cn-yantai':scene(['葡萄酒窖','葡萄酒窖','Vineyard Cellar','葡萄の酒蔵'],'leaves',
    [[-.827,.552,2.491,blue,'look'],[.087,.616,.793,cream,'sip'],[.648,.624,-1.131,rose,'chat']],m=>{
      front(m,0,3.122,'arch',0xe0ad78,wine,.778);
      for(const [x,z,h] of [[-1.318,.089,.453],[-.988,.113,.386],[-1.176,.362,.352],[1.346,.184,.402]])stack(m,x,z,wood,h);
      stock(m,.162,1.694,wine,.166,8);
      awning(m,.174,.686,-.055,1.763,wine);
      for(const x of [-.532,-.167,.513,.87]){
        m.beam([x,.582,.234],[x,.466,.236],.016,jade);
        for(let j=0;j<3;j++)for(let k=0;k<3-j;k++)m.orb(x+(k-1+j*.5)*.047,.494-j*.04,.243,.029,.031,j%2?0x792b67:0x442657,0,6,3);
      }
    }),
  'cn-weihai':scene(['海风邮亭','海風郵亭','Sea Breeze Post','潮風の郵便屋'],'gulls',
    [[-.87,.527,2.186,sky,'photo'],[-.18,.523,-1.091,red,'chat'],[.767,.564,.691,cream,'wave']],m=>{
      front(m,-.763,1.734,'nordic',white,red,.704);front(m,.94,1.564,'loft',0xe3ae71,teal,.565);
      m.lathe(-1.283,.21,[[0,.151],[.049,.15],[.057,.129],[.463,.129],[.484,.16],[.537,.134],[.58,0]],red,0,14);
      m.box(-1.282,.369,.344,.149,.037,.009,ink);
      m.box(-1.282,.213,.343,.119,.124,.009,cream);
      counter(m,-.393,1.165,teal,.168);
      for(let i=-2;i<=2;i++){
        const x=-.402+.202*i;
        m.box(x,.17,.174,.186,.235,.033,white);
        m.box(x,.227,.193,.163,.151,.017,sky);
        disk(m,x-.029,.323,.203,.039,i%2?cream:honey);
        m.box(x,.222,.204,.164,.058,.01,i%2?blue:teal);
      }
      parasol(m,-.373,.039,red,.485,.661);bike(m,.881,.164,teal,true);
      pot(m,1.398,.169,white,.299,honey);garland(m,.221,1.55,.516,.038,6,[blue,white]);
    }),
  'tw-kaohsiung':scene(['驳二彩箱市','駁二彩箱市','Pier-2 Box Market','駁二コンテナ市'],'gulls',
    [[-1.125,.617,1.742,red,'photo'],[-.28,.572,-1.027,cream,'play'],[.771,.531,1.541,blue,'chat'],[1.29,.66,-1.652,rose,'sip']],m=>{
      for(const [x,y,c] of [[-1.114,0,rust],[0,0,blue],[1.114,0,honey],[-.658,.471,sky],[.491,.471,red]]){
        m.box(x,y,-.372,1.099,.469,.687,c);
        for(let i=-7;i<=7;i++)m.box(x+i*.069,y+.018,-.025,.022,.433,.027,c);
        for(const s of signs)m.box(x+s*.529,y,-.017,.037,.463,.046,cream);
        if(y===0){
          m.box(x,.08,.009,.829,.332,.023,ink);m.box(x,.11,.026,.776,.281,.029,cream,12);
          awning(m,x,.415,.051,.868,c,white,.198);
        }else{
          disk(m,x,.719,0,.183,cream);disk(m,x,.716,.004,.144,c,0,.093,6);
        }
      }
      stock(m,-1.106,.853,teal,.19,5,'books');bike(m,.923,.212,red,true);
      garland(m,-1.463,1.107,.685,.222,12,[white,honey,teal],true);
      palm(m,1.542,.093,.919);pot(m,1.347,.203,blue,.298,red);
    }),
};
