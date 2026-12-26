import { signs, tau } from '../landmarks/district-kit';
import { cream, black, wood, red, orange, honey, mint, jade, blue, sky, violet, pink, leaf, brick } from './west-kit';
import { Display } from './west-objects';
import type { Moment } from './types';

function corner(title: Moment['title'], mood: Moment['mood'], people: Moment['people'], make: (s: Display) => void): Moment {
  return {title,mood,people,build:m=>make(new Display(m))};
}

export const west: Record<string,Moment> = {
  'tw-hualien':corner(['松园水彩铺','松園水彩鋪','Pine Garden Watercolors','松園の水彩画店'],'butterflies',
    [[-.98,.55,2.68,red,'photo'],[.26,.517,-2.34,blue,'look'],[1,.707,-1.74,honey,'chat']],s=>{
      s.front('noren',jade,cream,2.37,-.26);
      s.frame(-.58,.102,sky,blue);s.frame(.035,.23,pink,blue);s.frame(.58,.051,honey,jade);
      s.pot(-1.382,.173,pink);s.pot(1.294,.21,cream);
      s.m.box(1.366,0,-.397,.118,.28,.117,wood);
      for(let j=0;j<3;j++)s.m.lathe(1.366,-.397,[[.07+j*.274,.332-j*.06],[.521+j*.274,0]],leaf,0,9);
    }),
  'ru-moscow':corner(['剧院八音盒','劇院八音盒','Bolshoi Music Box','劇場のオルゴール'],'snow',
    [[-.35,.628,2.618,pink,'photo'],[.35,.533,-2.66,blue,'look'],[1.2,.617,-2.038,honey,'wave']],s=>{
      s.front('stage',brick,honey,3.35);
      const m=s.m;
      m.lathe(0,.142,[[.061,.38],[.108,.406],[.204,.392],[.224,.431],[.26,.414],[.26,0]],red,0,20);
      for(let i=0;i<16;i++)m.orb(.402*Math.sin(tau*i/16),.18,.142+.402*Math.cos(tau*i/16),.016,.016,honey,1,5,2);
      m.beam([0,.26,.14],[.036,.505,.14],.017,cream);
      m.beam([.036,.505,.14],[.297,.62,.14],.014,cream);
      m.lathe(.032,.14,[[.44,.214],[.527,.055],[.646,.035]],cream,11,16);
      s.path([[-.123,.852],[.026,.609],[.192,.719]],.145,.013,cream);
      m.orb(.023,.704,.14,.049,.06,cream,0,10,5);m.orb(.016,.766,.132,.036,.041,honey,10,8,4);
      for(const d of signs)s.medallion(1.25*d,.358,-.09,.165,red,5);
    }),
  'ru-saint-petersburg':corner(['运河彩蛋坊','運河彩蛋坊','Canal Enamel Studio','運河の七宝工房'],'snow',
    [[-.96,.751,2.54,blue,'chat'],[-.74,.58,-1.04,red,'wave'],[.44,.734,-2.5,mint,'photo']],s=>{
      s.front('arch',sky,honey,2.797);
      s.counter(0,1.618,jade);
      for(const i of [-2,-1,0,1,2]){
        const r=i===0?.259:.113,u=i*.335+Math.sign(i)*.074;
        s.m.orb(u,.198+r*1.36,.18,r,r*1.362,[jade,blue,red,sky,violet][i+2],11,12,7);
        s.medallion(u,.19+r*1.39,.184+r,r*.68,blue,6);
        s.m.lathe(u,.18,[[.19+r*2.71,.008],[.235+r*2.71,.031],[.28+r*2.71,0]],honey,10,6);
      }
      for(const d of signs)s.obelisk(1.37*d,.003,cream,blue);
    }),
  'uz-samarkand':corner(['蓝釉砖廊','藍釉磚廊','Turquoise Tile Court','青釉タイルの回廊'],'swallows',
    [[-.86,.606,1.562,red,'chat'],[-.55,.667,-1.82,mint,'look'],[.587,.484,-3.03,orange,'photo']],s=>{
      s.front('arch',blue,jade,3.362);
      for(const i of [-1,0,1]){
        const x=i*.64;
        s.m.box(x,.065,.076,.547,.667,.062,honey);
        s.m.box(x,.094,.113,.491,.61,.019,blue);
        s.medallion(x,.399,.126,.231,i?jade:blue,8);
        for(const d of signs)for(const t of signs)s.disc(x+d*.206,.399+t*.258,.133,.029,mint,11);
        s.m.box(x,0,.082,.58,.078,.212,wood);
      }
      for(const d of signs)s.jar(d*1.288,0,.102,jade,.18);
    }),
  'ma-marrakesh':corner(['红城铜灯巷','紅城銅燈巷','Marrakesh Lantern Souk','赤い町のランプ市'],'fireflies',
    [[-.659,.64,2.82,cream,'look'],[.591,.612,-2.96,sky,'photo'],[1.02,.684,-1.1,orange,'walk']],s=>{
      s.front('bazaar',brick,jade,3.248);
      for(let i=-4;i<=4;i++){
        const b=.418-(i%2===0?.117:0);
        s.m.beam([i*.227,.734,.111],[i*.227,b,.111],.008,honey);
        s.m.lathe(i*.227,.111,[[b-.094,.063],[b,.084],[b+.092,.047],[b+.177,0]],i%2?orange:honey,10,8);
        s.lamp(i*.227,b,.177,i%3?cream:red,.051);
      }
      for(const d of signs)for(let j=0;j<3;j++)s.jar(d*(1.138+.207*j),0,.089,honey,.101+.017*j);
    }),
  'br-rio-de-janeiro':corner(['拉帕黄电车','拉帕黃電車','The Lapa Tram','ラパの黄色い市電'],'gulls',
    [[-.591,.514,2.4,jade,'wave'],[.29,.595,2.77,pink,'photo'],[1.203,.576,-2.28,cream,'walk']],s=>{
      s.front('arch',cream,sky,3.16);
      s.car(0,honey,'bus');
      s.path([[-.275,.567],[-.075,.733],[.158,.577],[-.047,.421]],.044,.015,black);
      for(const d of signs){
        s.m.box(0,.002,.178+d*.155,3.623,.022,.035,black);
        s.palm(1.458*d,-.425);
      }
      s.m.box(0,.734,.041,2.816,.018,.018,black);
    }),
  'cu-havana':corner(['哈瓦那老车','哈瓦那老車','Havana Chrome','ハバナのクラシックカー'],'gulls',
    [[-.874,.684,1.883,blue,'photo'],[.397,.605,-.99,cream,'chat'],[.68,.574,-1.541,red,'sip']],s=>{
      s.front('arch',mint,pink,2.5,.227);
      s.palm(-1.425,-.232);s.car(-.088,pink,'classic');s.canopy(1.064,.117,sky);
      s.counter(1.069,.565,mint,.116,.286);s.jar(.96,.149,.319,cream,.041);s.jar(1.159,.149,.286,red,.039);
    }),
  'ca-montreal':corner(['枫糖雪屋','楓糖雪屋','Maple Sugar Cabin','メープル小屋'],'snow',
    [[-.16,.693,-2.04,blue,'sip'],[.384,.657,-1.67,pink,'chat'],[.93,.502,2.739,jade,'wave']],s=>{
      s.front('alpine',brick,jade,3.202);
      s.counter(-.511,1.229,red);
      for(let i=0;i<6;i++)s.jar(-1.013+.201*i,.194,.186,i%2?orange:honey,.074);
      s.face([[0,.26],[-.294,.51],[-.135,.515],[0,.885],[.135,.515],[.294,.51]],-.032,red,11);
      s.path([[0,.16],[0,.519]],.004,.014,wood);
      s.m.box(1.29,0,.06,.144,.272,.14,wood);
      for(let i=0;i<3;i++)s.m.lathe(1.29,.06,[[.035+i*.228,.295-i*.048],[.527+.252*i,0]],i===2?cream:leaf,0,10);
    }),
  'au-perth':corner(['天鹅河风帆','天鵝河風帆','Swan River Sails','スワン川の帆'],'gulls',
    [[-.73,.492,2.36,pink,'photo'],[.127,.679,2.96,blue,'look'],[1.34,.765,-1.91,cream,'walk']],s=>{
      s.front('island',sky,jade,2.58,.01);s.boat(.047,.149,blue);s.flag(-1.364,.012,cream,honey);
      s.palm(1.403,-.239);
      s.m.orb(-.943,.104,.17,.16,.089,black);
      s.m.orb(-.901,.371,.181,.042,.047,black,0,8,3);
      s.disc(-.906,.38,.224,.011,honey);
      for(let i=0;i<6;i++)s.m.orb(-1.015+i*.021,.121-i*.006,.229,.099,.045,0x464054,0,5,3);
      s.path([[-.879,.121],[-.746,.281],[-.812,.401],[-.92,.359]],.179,.026,black);
      s.path([[-.92,.359],[-.981,.343]],.185,.018,red);
    }),
  'mn-ulaanbaatar':corner(['草原毡房','草原氈房','Felt Makers’ Camp','草原のゲル'],'leaves',
    [[-.69,.724,2.341,blue,'wave'],[.471,.656,-1.67,red,'chat'],[.902,.692,-2.017,cream,'look']],s=>{
      for(const i of [-1,0,1]){
        const x=i*1.214,r=i?.531:.707,z=i?-.325:-.243;
        s.m.lathe(x,z,[[0,r],[.516,r],[.801,r*.36],[.831,.012]],cream,0,24);
        for(const y of [.037,.412,.51])s.m.lathe(x,z,[[y,r+.005],[y+.045,r+.006]],i?red:blue,0,24);
        for(let j=0;j<12;j++){
          const t=j*tau/12,a=Math.sin(t),b=Math.cos(t);
          s.m.beam([x+a*r,.511,z+b*r],[x+a*r*.36,.811,z+b*r*.36],.01,blue);
        }
        s.m.box(x,0,z+r,.294,.427,.072,orange);s.m.box(x,.035,z+r+.045,.225,.35,.038,red);
        s.medallion(x,.234,z+r+.073,.089,blue,4);
        s.lamp(x,.49,z+r+.077);
        for(const d of signs){
          const u=x+d*.147;
          s.m.box(u,.021,z+r,.026,.399,.064,blue);
          for(let j=0;j<7;j++)s.disc(u,.066+j*.046,z+r+.036,.011,cream);
          s.lamp(x+d*r*.67,.303,z+r*.773,honey,.042);
        }
        s.m.lathe(x,z,[[.78,.117],[.923,.092],[.969,.067]],sky,0,10);
      }
    }),
  'kz-almaty':corner(['雪岭苹果摊','雪嶺蘋果攤','Mountain Apple Stand','雪山のリンゴ屋台'],'leaves',
    [[-1.129,.631,1.92,honey,'chat'],[-.811,.563,-.86,jade,'wave'],[.623,.679,2.19,red,'look']],s=>{
      s.front('alpine',jade,red);
      s.produce(-.566,red,orange);s.produce(.544,mint,red);
      s.m.orb(0,.498,.113,.211,.219,red,11,12,6);
      s.path([[0,.673],[-.036,.829]],.108,.022,wood);
      s.face([[0,.747],[.142,.859],[.293,.823],[.131,.74]],.124,leaf);
    }),
  'lk-colombo':corner(['莲花茶车','蓮花茶車','Lotus Tea Cart','蓮の紅茶ワゴン'],'butterflies',
    [[-.517,.632,.83,honey,'sip'],[.156,.664,-.837,pink,'chat'],[1.32,.673,-1.95,cream,'walk']],s=>{
      s.front('island',pink,jade,2.42,.28);s.palm(-1.46,-.321);
      s.car(-.289,jade,'classic');s.lotus(-.382,.411,.16,.329);
      s.counter(.899,.79,cream);for(const i of [-1,0,1])s.jar(.899+i*.22,.192,.204,i?honey:red,.086);
      s.canopy(.903,.01,pink,.418);
    }),
  'mv-male':corner(['港口多尼船','港口多尼船','Harbour Dhoni','港のドーニ船'],'gulls',
    [[-.818,.531,1.22,orange,'wave'],[.66,.663,-2.433,cream,'photo'],[1.26,.721,-1.875,blue,'walk']],s=>{
      s.front('island',cream,sky,2.364,-.141);
      s.boat(-.186,.101,jade);s.palm(1.392,-.352);
      s.path([[.423,.201],[.502,.307],[.551,.464]],.099,.025,wood);
      s.flag(-1.248,-.107,red,jade,.819);
      for(const i of signs){
        const x=.91+i*.147;
        s.m.orb(x,.137,.173,.121,.137,i>0?sky:orange);
        s.m.lathe(x,.173,[[.089,.115],[.169,.121]],cream,0,10);
        s.m.lathe(x,.173,[[.267,.035],[.304,.035],[.304,0]],wood,0,8);
        s.m.beam([x,.304,.173],[1.392,.51,-.352],.005,wood);
      }
      s.m.orb(-.257,1.015,.115,.031,.036,honey,0,6,3);
    }),
  'cn-foshan':corner(['祖庙醒狮','祖廟醒獅','The Lion Dance','祖廟の獅子舞'],'petals',
    [[-.607,.583,2.24,red,'play'],[.721,.697,-2.019,blue,'photo'],[1.104,.598,-2.263,cream,'wave']],s=>{
      s.front('pavilion',brick,jade,3.363);
      const m=s.m;
      m.lathe(0,.147,[[.01,.285],[.195,.323],[.38,.25]],red,0,16);
      m.orb(0,.481,.144,.358,.279,honey,0,14,6);
      m.box(0,.264,.449,.422,.123,.077,red);
      for(let i=-3;i<=3;i++)m.box(i*.054,.299,.502,.043,.041,.017,cream);
      for(const d of signs){
        m.orb(.33*d,.662,.184,.105,.139,red);
        for(const [r,c] of [[.162,red],[.131,cream],[.09,black],[.037,honey]])
          s.disc(d*.174,.544,.546-.25*r,r,c,c===honey?11:0);
        m.lathe(d*.844,.004,[[0,.146],[.283,.169],[.321,.165],[.321,.004]],red,0,10);
        s.disc(d*.844,.152,.171,.08,honey,10);
      }
      m.orb(0,.421,.529,.079,.05,red,11);s.medallion(0,.742,.392,.097,jade,6);
    }),
  'cn-dongguan':corner(['可园兰舍','可園蘭舍','Keyuan Orchid Court','可園の蘭室'],'butterflies',
    [[-.488,.473,2.993,mint,'fan'],[.343,.62,-1.471,red,'sip'],[.682,.55,-.877,honey,'chat']],s=>{
      s.front('pavilion',cream,black,2.528,-.19);s.arch(.014,.053,.397,.418,cream);
      for(const d of signs)for(const j of [0,1,2])s.pot(d*(.629+j*.36),.111-(j%2)*.223,j===1?cream:pink,.331+j*.047);
    }),
  'cn-wenzhou':corner(['瓯绣花窗','甌繡花窗','Ou Embroidery','甌繡の窓辺'],'swallows',
    [[-.994,.639,2.72,red,'look'],[.219,.542,-2.678,jade,'photo'],[1.058,.563,-1.23,pink,'fan']],s=>{
      s.front('noren',red,jade,3.14);
      for(const i of [-1,0,1]){
        const x=i*.71;s.counter(x,.613,wood,.118);
        s.medallion(x,.421,.215,i?.194:.272,i?blue:red,i?6:12);
        for(const d of signs)s.m.box(x+d*.185,.138,.137,.02,.515,.022,honey);
      }
      s.pot(1.451,.136,red);
    }),
  'cn-shantou':corner(['骑楼工夫茶','騎樓工夫茶','Arcade Tea House','騎楼の工夫茶'],'fireflies',
    [[-.87,.531,1.346,cream,'sip'],[-.471,.609,-1.842,red,'chat'],[.565,.675,-.991,sky,'fan']],s=>{
      s.front('arch',cream,jade,3.35);
      for(const x of [-.8,.8]){
        s.counter(x,.684,wood,.124);s.jar(x,.159,.173,brick,.101);
        for(const d of signs)s.jar(x+.217*d,.159,.24,cream,.039);
      }
      s.medallion(0,.764,-.081,.202,brick,6);
      s.pot(-1.386,.261,leaf,.518);
    }),
  'cn-jiujiang':corner(['烟水小舟','煙水小舟','Gantang Skiff','甘棠湖の小舟'],'fireflies',
    [[-.789,.682,2.16,sky,'photo'],[.314,.732,-.921,red,'chat'],[.741,.615,-1.017,mint,'fan']],s=>{
      s.front('pavilion',cream,black,2.78);s.boat(-.18,.09,wood,false);
      for(let i=0;i<5;i++)s.lotus(.364+i*.212,.01,.202+(i%2)*.14,.147,i%2?cream:pink);
      s.pot(-1.15,.213,mint,.476);
    }),
  'cn-yueyang':corner(['洞庭诗亭','洞庭詩亭','Dongting Poetry Court','洞庭湖の詩亭'],'swallows',
    [[-.465,.487,2.59,blue,'look'],[.581,.58,-3.039,orange,'fan'],[1.12,.681,-2.02,cream,'photo']],s=>{
      s.front('pavilion',red,black,3.513);
      for(const i of [-2,-1,0,1,2]){
        const x=i*.381;
        s.m.box(x,.224,.085,.304,.512,.016,i?cream:honey);
        for(const y of [.22,.736])s.m.box(x,y,.082,.367,.022,.033,wood);
        for(let j=0;j<5;j++)for(const d of signs)s.m.box(x+d*.051,.327+j*.062,.099,.032+.011*((i+j+2)%3),.027,.01,wood);
      }
      s.books(1.188,jade);
    }),
  'cn-yichang':corner(['峡江橙船','峽江橙船','Orange Boat Landing','峡江のみかん船'],'gulls',
    [[-1.115,.593,1.431,sky,'wave'],[-.24,.53,2.17,cream,'look'],[.396,.62,-1.823,red,'chat']],s=>{
      s.front('rail',cream,blue);s.boat(-.486,.062,blue,false);
      s.produce(.884,orange,honey);s.flag(1.445,-.002,red,cream);s.clock(0,.859,-.009,.161);
    }),
  'cn-zunyi':corner(['红楼辣椒铺','紅樓辣椒鋪','Chilli Arcade','赤い回廊の唐辛子店'],'leaves',
    [[-.67,.612,1.79,honey,'chat'],[.086,.649,-.94,mint,'wave'],[.974,.632,2.75,cream,'look']],s=>{
      s.front('arch',brick,black);s.produce(0,red,leaf);
      for(const d of signs)for(let j=0;j<3;j++){
        const x=d*(.639+j*.227);
        s.m.box(x,.254,.002,.012,.421,.015,wood);
        for(let i=0;i<7;i++)s.m.beam([x,.601-i*.052,.006],[x+.076*(i%2?1:-1),.472-i*.052,.064],.038,i%2?orange:red,0,.006);
      }
    }),
  'cn-jiayuguan':corner(['雄关驿车','雄關驛車','Frontier Post Cart','関所の荷車'],'leaves',
    [[-.82,.599,1.321,red,'chat'],[-.461,.711,-1.325,sky,'look'],[.524,.583,-2.75,orange,'photo']],s=>{
      s.front('bazaar',0xd4965e,red,2.64,.06);
      s.m.box(.054,.155,.12,1.019,.214,.346,wood);
      for(const d of signs){
        s.wheel(d*.351,.172,.329,.172,honey);
        s.flag(1.397*d,.092,red,honey);
      }
      for(let i=0;i<3;i++)s.m.box(-.314+i*.35,.372,.113,.278,.214,.311,i===1?red:cream);
      s.m.beam([-.394,.16,.18],[-1.142,.101,.179],.02,black);
    }),
  'cn-turpan':corner(['葡萄晾房','葡萄晾房','Grape Drying House','葡萄の干し小屋'],'butterflies',
    [[-.601,.512,2.49,cream,'look'],[.558,.612,-2.877,mint,'sip'],[.89,.817,-1.24,pink,'walk']],s=>{
      s.front('bazaar',0xc08753,leaf,3.177);
      s.m.box(0,.682,.078,2.19,.059,.074,wood);
      for(const d of signs)s.m.box(1.048*d,0,.082,.053,.72,.067,wood);
      for(let i=-3;i<=3;i++){
        for(let j=0;j<3;j++)for(let k=0;k<=2-j;k++)s.m.orb(i*.298+(k-1+j*.5)*.066,.524-j*.066,.13,.042,.047,i%2?violet:0xa3c252,0,5,3);
        s.m.beam([i*.298,.522,.123],[i*.298,.691,.08],.009,leaf);
        s.face([[i*.298,.587],[i*.298-.15,.637],[i*.298-.041,.71]],.127,leaf,4);
      }
      s.jar(-1.34,0,.17,brick,.145);
    }),
  'cn-taian':corner(['岱庙石刻','岱廟石刻','Stone Rubbing Studio','岱廟の石刻'],'leaves',
    [[-.601,.569,2.53,cream,'photo'],[.31,.486,-2.669,red,'look'],[1.27,.551,-1.2,honey,'fan']],s=>{
      s.front('pavilion',brick,blue,3.325);
      for(let i=-2;i<=2;i++){
        const x=i*.446,h=.665-.121*Math.abs(i);
        s.m.box(x,0,.205,.404,.126,.281,black);s.m.box(x,.121,.188,.301,h,.105,0x606173);
        s.medallion(x,h+.077,.253,.091,black,4);
        for(let j=0;j<4;j++)s.m.box(x,.185+j*(h-.186)/4,.251,.092+.027*(j%2),.023,.025,cream);
      }
      s.pot(-1.46,.043,red);
    }),
  'cn-zhenjiang':corner(['西津醋坊','西津醋坊','Xijin Vinegar Cellar','西津の香酢蔵'],'swallows',
    [[-.354,.58,2.48,red,'look'],[.817,.65,-1.229,jade,'chat'],[1.272,.761,-1.83,orange,'sip']],s=>{
      s.front('pavilion',cream,black,3.14);
      for(let i=-3;i<=3;i++){
        s.jar(i*.388,0,.12,black,.181);
        s.face([[i*.388,.066],[i*.388+.097,.178],[i*.388,.288],[i*.388-.097,.178]],.309,red,11);
        s.disc(i*.388,.18,.317,.047,honey,10);
      }
    }),
  'jp-nagoya':corner(['金鯱横丁','金鯱橫丁','Golden Shachi Alley','金鯱横丁'],'petals',
    [[-.86,.609,1.557,orange,'sip'],[-.294,.65,-1.558,blue,'chat'],[.825,.59,2.89,honey,'photo']],s=>{
      s.front('noren',blue,red,3.26);
      s.counter(0,1.69);
      for(const d of signs){
        const x=d*.48;
        s.m.orb(x,.355,.135,.198,.158,honey,10,12,5);
        s.m.beam([x,.373,.141],[x+d*.215,.752,.147],.122,honey,10,.039);
        s.face([[x+d*.215,.695],[x+d*.055,.92],[x+d*.314,.869]],.151,honey,11);
        s.disc(x-d*.082,.398,.317,.029,black);
        s.lamp(x+d*.61,.5,.043,red,.108);
      }
    }),
  'jp-hiroshima':corner(['纸鹤灯廊','紙鶴燈廊','Paper Crane Gallery','折り鶴回廊'],'petals',
    [[-.508,.548,2.761,red,'photo'],[.411,.567,-2.595,sky,'look'],[1.15,.634,-1.21,cream,'wave']],s=>{
      s.front('noren',jade,black,3.34);
      for(let i=-3;i<=3;i++){
        const x=i*.349,y=i%2?.291:.474,c=[red,cream,mint,honey][(i+3)%4];
        s.m.box(x,y,.139,.006,.705-y,.006,black);
        for(const d of signs)s.face([[x,y],[x+d*.076,y-.037],[x+d*.178,y+.139]],.175,c,4);
        s.face([[x,y-.017],[x-.039,y+.142],[x+.046,y+.099]],.173,c,4);
      }
      for(const d of signs)s.pot(d*1.394,.25,pink);
    }),
  'kr-jeju':corner(['石爷爷橘园','石爺爺橘園','Jeju Tangerine Grove','石のおじいさんの蜜柑園'],'butterflies',
    [[-.64,.596,2.32,blue,'photo'],[.171,.541,2.98,orange,'sip'],[.812,.512,-1.881,cream,'wave']],s=>{
      s.front('pavilion',wood,black,2.395);s.produce(0,orange,honey);
      for(const d of signs){
        const x=1.152*d,c=0x5e6372;
        s.m.lathe(x,.061,[[0,.193],[.471,.128],[.688,.149],[.719,.228],[.765,.194],[.889,.107],[.898,0]],c,0,9);
        s.m.orb(x,.53,.209,.034,.069,c);
        for(const i of signs)s.m.orb(x+i*.064,.596,.189,.029,.025,black);
        for(const j of [0,1])s.m.box(x,.163+j*.081,.211,.23,.057,.063,c);
      }
    }),
  'kh-siem-reap':corner(['莲灯浮市','蓮燈浮市','Lotus Lantern Market','蓮灯の市'],'fireflies',
    [[-.56,.594,2.75,red,'look'],[.494,.572,-2.477,mint,'photo'],[1.078,.78,-1.318,cream,'walk']],s=>{
      s.front('island',wood,honey,2.463);
      for(const d of signs)s.obelisk(1.367*d,-.101,wood,honey);
      s.m.lathe(0,.142,[[0,.351],[.169,.474],[.191,.442],[.191,0]],jade,13,20);
      s.lotus(0,.193,.117,.412);for(const d of signs)s.lotus(.817*d,.017,.213,.247,orange);
    }),
  'kh-phnom-penh':corner(['黄穹珠市','黃穹珠市','Central Market Jewels','黄のドームの宝石市'],'doves',
    [[-.706,.6,2.726,blue,'chat'],[-.28,.516,-1.662,red,'look'],[.584,.616,-2.832,sky,'photo']],s=>{
      s.front('deco',honey,jade);s.counter(0,2.196,jade);
      for(let i=-3;i<=3;i++){
        for(let j=-4;j<=4;j++)s.m.orb(i*.302+.024*j,.258+.011*j*j,.198,.018,.024,i%2?red:mint,11,5,3);
        s.m.box(i*.302,.19,.146,.24,.255,.052,black);
        s.disc(i*.302,.239,.236,.035,honey,10);
      }
    }),
  'mm-yangon':corner(['漆伞茶座','漆傘茶座','Lacquered Parasol Café','漆傘の茶屋'],'butterflies',
    [[-.296,.684,-1.896,sky,'sip'],[.177,.586,1.351,cream,'chat'],[1.122,.589,-1.764,red,'fan']],s=>{
      s.front('arch',red,honey,3.209);
      for(const i of [-1,0,1]){
        s.canopy(i*.908,.096,i?red:honey,.436,i?.642:.816);
        s.counter(i*.908,.502,wood,.116,.234);
        for(const d of signs)s.jar(i*.908+d*.124,.15,.252,i?cream:brick,.051);
      }
    }),
  'ae-abu-dhabi':corner(['月下白石庭','月下白石庭','Moonlit Marble Court','月夜の大理石庭園'],'doves',
    [[-.958,.657,2.519,cream,'photo'],[.079,.791,2.683,sky,'look'],[.857,.631,-1.937,honey,'chat']],s=>{
      s.front('arch',cream,honey,3.187);
      for(const d of signs)s.obelisk(d*1.418,.102,cream,honey);
      s.m.lathe(0,.124,[[0,.561],[.103,.559],[.136,.494],[.136,0]],sky,13,24);
      for(const r of [.308,.208,.091])s.m.lathe(0,.124,[[.127,.052],[.422-r,.051],[.452-r,r],[.477-r,r],[.49-r,.001]],cream,0,16);
      s.lotus(0,.417,.124,.234,cream);
      s.medallion(0,.837,-.173,.183,blue,8);
    }),
  'de-hamburg':corner(['易北河风琴','易北河風琴','Elbe Pipe Organ','エルベのパイプオルガン'],'gulls',
    [[-.454,.634,2.631,honey,'photo'],[.051,.477,3.13,red,'play'],[.852,.526,-1.4,blue,'wave']],s=>{
      s.front('brick',brick,black,3.411);
      for(let i=-9;i<=9;i++){
        const h=.693+.241*Math.cos(i*.71);
        s.m.lathe(i*.105,-.039,[[.04,.042],[h,.046],[h+.027,.053],[h+.057,.041],[h+.057,0]],honey,10,8);
        s.m.box(i*.105,h-.058,.011,.034,.047,.008,black);
      }
      s.recital(0,jade,.157);for(const d of signs)s.flag(1.34*d,.041,cream,red,.802);
    }),
  'fr-nice':corner(['蔚蓝花市','蔚藍花市','Riviera Flower Market','海辺の花市場'],'butterflies',
    [[-.808,.721,2.044,blue,'photo'],[.277,.525,-1.78,pink,'sip'],[.796,.643,-2.088,honey,'walk']],s=>{
      s.front('cafe',0xe78358,blue,2.556,-.264);s.palm(1.362,-.23);
      for(let i=-3;i<=3;i++)s.pot(i*.383,.083+(i%2)*.141,[cream,red,honey,violet][(i+3)%4],.28+.062*(i%3));
      s.canopy(-.821,.008,blue,.491,.539);
    }),
  'es-seville':corner(['弗拉明戈庭院','弗拉明戈庭院','Flamenco Courtyard','フラメンコの中庭'],'petals',
    [[-.16,.519,1.104,red,'fan'],[.394,.535,-1.343,black,'play'],[1.099,.648,-1.567,cream,'chat']],s=>{
      s.front('stage',cream,red,3.409);s.guitar(-.807,.102,orange);
      s.medallion(.993,.374,.053,.197,red,12);
      for(let i=0;i<11;i++){
        const a=Math.PI*i/10;
        s.path([[0,.264],[.456*Math.cos(a),.264+.466*Math.sin(a)]],.041,.011,black);
        if(i!==0)s.face([[0,.264],[.451*Math.cos(a),.264+.461*Math.sin(a)],[.451*Math.cos(a-.314),.264+.461*Math.sin(a-.314)]],.037,i%2?red:pink);
      }
      s.pot(1.42,.206,red);
    }),
  'it-naples':corner(['那不勒斯柴窑','那不勒斯柴窯','Naples Stone Oven','ナポリの石窯'],'swallows',
    [[-.393,.757,2.24,mint,'photo'],[.543,.602,-1.977,red,'chat'],[.947,.657,-1.14,sky,'sip']],s=>{
      s.front('cafe',cream,red);
      s.m.lathe(-.464,.079,[[0,.387],[.335,.385],[.525,.296],[.629,.082],[.844,.082]],brick,0,16);
      s.disc(-.464,.306,.474,.247,black);s.disc(-.464,.308,.482,.174,orange,11,.142);s.lamp(-.467,.298,.489);
      s.counter(.632,.979,jade);
      for(let j=0;j<2;j++){
        const x=.417+j*.422;
        s.m.lathe(x,.178,[[.198,.171],[.221,.173],[.223,0]],honey,0,12);
        for(let i=0;i<9;i++)s.m.orb(x+.118*Math.sin(i*2),.223,.179+.119*Math.cos(i*2),.038,.013,i%2?red:cream,0,5,2);
      }
      s.flag(1.371,.044,jade,red);
    }),
  'pl-krakow':corner(['琥珀拱廊','琥珀拱廊','Amber Arcade','琥珀のアーケード'],'snow',
    [[-.553,.634,2.112,sky,'sip'],[.123,.615,-2.674,red,'photo'],[1.226,.62,-1.682,honey,'wave']],s=>{
      s.front('arch',brick,cream,3.341);
      s.counter(.017,2.221,wood);
      for(let i=-3;i<=3;i++){
        const r=.099+.024*Math.cos(i*2);
        s.m.lathe(i*.29,.126,[[.19,.051],[.337,r],[.509,r*.56],[.588,.016]],i%2?orange:honey,11,5);
        s.m.orb(i*.29,.585,.124,.031,.041,cream,1);
      }
      s.clock(0,.916,-.104,.17);
    }),
  'us-dallas':corner(['孤星西部铺','孤星西部鋪','Lone Star Outfitters','一つ星の帽子店'],'leaves',
    [[-.826,.529,2.507,red,'look'],[.286,.633,-1.46,blue,'wave'],[.868,.56,-1.327,orange,'photo']],s=>{
      s.front('brick',brick,jade,3.255);s.counter(0,2.495,wood);
      for(let i=-2;i<=2;i++)s.m.lathe(i*.492,.138,[[.217,.122],[.237,.215],[.254,.207],[.27,.107],[.396,.093],[.391,0]],i%2?wood:cream,0,12);
      s.medallion(0,.756,.046,.275,blue,5);
      s.wheel(-1.4,.222,.224,.222,honey);s.wheel(1.4,.222,.224,.222,honey);
    }),
  'us-austin':corner(['露台吉他夜','露台吉他夜','Austin Guitar Nights','テラスのギターライブ'],'fireflies',
    [[-.43,.534,1.373,honey,'play'],[.174,.55,-1.283,pink,'play'],[.953,.563,-1.983,sky,'wave']],s=>{
      s.front('stage',0x61294f,sky,3.441);s.guitar(-1.227,.114,mint,true);s.guitar(1.22,.085,red,true);
      for(let i=-4;i<=4;i++){
        const y=.886+.017*i*i;
        s.lamp(i*.359,y,.152,i%2?pink:mint);
        if(i<4)s.path([[i*.359,y],[(i+1)*.359,.886+.017*(i+1)**2]],.154,.006,black);
      }
      for(const d of signs){s.m.box(d*.461,.04,.159,.238,.393,.171,black);s.disc(d*.461,.239,.25,.098,sky,11);s.disc(d*.461,.239,.257,.074,black)}
    }),
  'us-san-antonio':corner(['河畔彩船','河畔彩船','Fiesta River Boats','河畔の彩り舟'],'fireflies',
    [[-1.152,.594,1.693,pink,'wave'],[.161,.694,-2.971,cream,'photo'],[1.201,.568,-1.426,mint,'walk']],s=>{
      s.front('arch',0xe2aa76,jade,3.229);s.boat(-.053,.105,red,false);
      for(let i=0;i<13;i++){
        const y=.674+.006*(i-6)**2,x=(i-6)*.215;
        s.face([[x-.095,y],[x+.095,y],[x+.095,y-.13],[x,y-.181],[x-.095,y-.13]],.023,[red,sky,honey,jade,pink][i%5],4);
      }
      s.canopy(1.133,.064,pink);s.pot(-1.249,.024,honey);
    }),
  'us-phoenix':corner(['沙漠仙人掌','沙漠仙人掌','Desert Cactus Garden','砂漠のサボテン園'],'butterflies',
    [[-.85,.577,1.727,jade,'photo'],[.185,.716,-1.91,cream,'chat'],[1.073,.538,-1.57,red,'look']],s=>{
      s.front('deco',0xde774b,mint,2.42,.04);
      for(const i of [-2,-1,0,1,2]){
        const x=i*.687,h=i===0?.924:Math.abs(i)===2?.727:.367;
        s.m.lathe(x,.111,[[0,.131],[.161,.18],[.175,0]],brick,0,8);
        s.m.lathe(x,.111,[[.172,.078],[h,.082],[h+.045,.054],[h+.065,0]],jade,0,8);
        for(const d of signs){
          const top=h*.82+d*.06;
          s.path([[x,h*.525],[x+d*.176,h*.602],[x+d*.176,top]],.114,.046,leaf);
          s.m.orb(x+d*.176,top,.113,.053,.049,pink);
        }
      }
    }),
  'us-portland':corner(['玫瑰书车','玫瑰書車','Rose City Book Cart','バラの移動書店'],'petals',
    [[-.788,.567,2.7,orange,'look'],[.49,.643,.571,blue,'sip'],[.928,.568,-1.245,pink,'chat']],s=>{
      s.front('cafe',jade,brick);s.books(-.39,red);s.books(.498,blue);
      for(const d of signs){s.wheel(.691*d,.102,.372,.102,honey);s.pot(1.28*d,.183,red,.407)}
      s.medallion(.041,.727,-.003,.213,red,6);
    }),
  'us-minneapolis':corner(['湖畔雪橇屋','湖畔雪橇屋','Lake Sled Hut','湖畔のそり小屋'],'snow',
    [[-.912,.496,1.884,orange,'wave'],[-.244,.694,2.442,red,'look'],[.731,.598,-1.891,blue,'photo']],s=>{
      s.front('alpine',0x749ba7,blue);
      for(const i of [-1,0,1]){
        const x=i*.89;
        for(const z of [.047,.342]){
          s.path([[x-.32,.025],[x+.286,.025],[x+.368,.074],[x+.405,.152]],z,.016,black);
          for(const d of signs)s.m.box(x+.214*d,.031,z,.042,.077,.027,red);
        }
        for(let j=0;j<6;j++)s.m.box(x-.286+j*.111,.117,.196,.098,.029,.336,i===0?red:honey);
      }
      s.flag(-1.375,-.138,cream,red);s.flag(1.36,-.128,blue,cream);
      s.clock(0,.811,-.076,.129);
    }),
  'us-detroit':corner(['汽车城车库','汽車城車庫','Motor City Garage','モーターシティの車庫'],'leaves',
    [[-.941,.684,2.392,honey,'photo'],[.337,.577,-1.929,blue,'wave'],[.986,.641,-1.317,red,'chat']],s=>{
      s.front('brick',brick,black,3.423);s.car(-.216,red,'sedan');
      for(let j=0;j<4;j++)s.m.lathe(.843,.146,[[j*.095,.159],[j*.095+.086,.159],[j*.095+.092,.022]],black,0,12);
      s.wheel(1.174,.204,.182,.204,red);s.wheel(-1.315,.203,.291,.203,sky);
      for(const d of signs)s.m.box(.609*d,.71,-.084,.302,.049,.016,orange,11);
      s.medallion(0,.738,-.103,.217,honey,12);
    }),
  'us-nashville':corner(['百老汇琴行','百老匯琴行','Broadway Guitar Shop','ブロードウェイの楽器店'],'fireflies',
    [[-.769,.584,2.943,cream,'photo'],[.079,.502,-.502,honey,'play'],[.736,.702,-1.811,red,'chat']],s=>{
      s.front('stage',brick,red,3.371);
      for(let i=-2;i<=2;i++)s.guitar(i*.547,.087,[sky,red,honey,mint,pink][i+2]);
    }),
  'us-orlando':corner(['伊奥拉天鹅船','伊奧拉天鵝船','Eola Swan Boats','イオラ湖の白鳥ボート'],'gulls',
    [[-.27,.698,2.747,honey,'photo'],[.629,.679,-1.883,blue,'wave'],[1.304,.636,-1.71,pink,'walk']],s=>{
      s.front('island',sky,pink,2.581);s.palm(-1.411,-.311);
      for(const d of signs){
        const x=d*.616;
        s.m.orb(x,.197,.068,.359,.172,cream,0,12,6);
        s.m.orb(x,.331,.074,.16,.067,blue);
        s.path([[x-d*.207,.209],[x-d*.363,.387],[x-d*.299,.649],[x-d*.404,.739]],.061,.047,cream);
        s.m.orb(x-d*.404,.73,.061,.087,.068,cream);
        s.disc(x-d*.404,.744,.154,.016,black);
        s.path([[x-d*.446,.711],[x-d*.574,.681]],.06,.032,orange);
      }
      s.lotus(1.288,.029,.14,.253);
    }),
  'us-salt-lake-city':corner(['雪峰滑雪社','雪峰滑雪社','Wasatch Ski Club','雪山スキークラブ'],'snow',
    [[-.49,.591,2.764,blue,'photo'],[.625,.654,-1.642,cream,'wave'],[.95,.628,-1.731,orange,'sip']],s=>{
      s.front('alpine',wood,blue,3.246);
      for(let i=-2;i<=2;i++)for(const d of signs){
        const x=i*.43;
        s.path([[x+.169*d,.017],[x-.147*d,.686],[x-.149*d,.753]],.134+d*.039,.029,[red,sky,honey,cream,jade][i+2]);
        s.m.box(x,.346,.213,.123,.048,.019,black);
      }
      for(const d of signs){
        s.m.box(1.465*d,0,.007,.133,.201,.149,wood);
        for(let j=0;j<3;j++)s.m.lathe(1.465*d,.007,[[.062+j*.257,.281-j*.043],[.538+j*.267,0]],j===2?cream:leaf,0,8);
        s.lamp(1.465*d,1.081,.007,honey);
      }
      s.clock(0,.967,-.053,.135);
    }),
  'us-pittsburgh':corner(['钢桥工坊','鋼橋工坊','Steel Bridge Workshop','鋼橋の工房'],'leaves',
    [[-.584,.582,2.84,jade,'look'],[.361,.544,-2.67,red,'photo'],[1.179,.688,-1.241,cream,'walk']],s=>{
      s.front('brick',brick,black,3.532);
      s.m.box(0,.151,.171,2.889,.082,.361,honey);
      for(const z of [.008,.333]){
        for(const d of signs)s.m.box(.793*d,0,z,.082,.937,.077,honey);
        const y=(i:number)=>i<=8?.402+.0074*i*i:.881-.101*(i-8);
        for(let j=-14;j<=14;j++){
          s.m.box(.098*j,.206,z,.016,y(Math.abs(j))-.206,.019,honey);
          if(j<14)s.path([[.098*j,y(Math.abs(j))],[.098*(j+1),y(Math.abs(j+1))]],z,.022,orange,11);
        }
      }
      for(const d of signs){s.lamp(.793*d,.941,.321);s.pot(1.553*d,.163,cream)}
    }),
  'us-baltimore':corner(['蓝蟹码头','藍蟹碼頭','Blue Crab Pier','青ガニの波止場'],'gulls',
    [[-.926,.686,2.027,blue,'wave'],[-.127,.697,2.534,red,'photo'],[1.142,.652,-1.89,cream,'chat']],s=>{
      s.front('cafe',sky,blue);s.counter(0,1.28);
      s.m.orb(0,.417,.201,.282,.169,blue,11,10,6);
      for(const d of signs){
        for(let j=0;j<4;j++)s.path([[.215*d,.316+j*.042],[(.389+j*.057)*d,.325+j*.042],[(.423+j*.062)*d,.189+j*.042]],.247,.016,mint);
        s.path([[.179*d,.494],[.366*d,.619],[.466*d,.676]],.203,.021,blue);
        s.disc(.476*d,.68,.276,.106,orange,11);
        s.disc(.096*d,.501,.48,.032,black);
        s.jar(1.197*d,0,.063,orange,.183);
      }
    }),
  'us-st-louis':corner(['河岸明轮船','河岸明輪船','River Paddlewheeler','川岸の外輪船'],'gulls',
    [[-.704,.689,2.219,cream,'photo'],[.373,.581,-1.987,orange,'look'],[.917,.682,-1.144,blue,'chat']],s=>{
      s.front('arch',brick,cream);s.boat(.156,.08,red,false);
      s.wheel(-.45,.227,.287,.227,red);s.wheel(.596,.209,.271,.209,red);
      for(const d of signs){s.m.box(d*.16,.346,.053,.086,.43,.075,black);s.m.box(d*.16,.734,.045,.105,.093,.091,red)}
      s.flag(-1.171,-.004,cream,blue);
    }),
  'us-kansas-city':corner(['蓝调钢琴吧','藍調鋼琴吧','Blues Piano Lounge','ブルースピアノバー'],'fireflies',
    [[-.057,.526,3.091,cream,'play'],[.747,.592,-1.919,red,'sip'],[-1.066,.622,1.88,sky,'chat']],s=>{
      s.front('stage',blue,honey,3.34);
      s.recital(.073,violet,.17);
      for(const d of signs){
        for(let i=0;i<6;i++)s.m.box((.671+.136*i)*d,.015,.027,.083,.833-.103*i,.107,i%2?sky:honey,11);
        s.disc(d*1.134,.412,.121,.184,black);
        s.disc(d*1.134,.412,.139,.086,honey,10);
      }
    }),
  'us-charlotte':corner(['王冠珠宝行','王冠珠寶行','Queen City Jewels','王冠の宝石店'],'doves',
    [[-.76,.63,2.21,pink,'photo'],[.73,.592,-2.41,cream,'look'],[1.31,.704,-1.81,blue,'walk']],s=>{
      s.front('deco',violet,honey,3.06);
      const m=s.m;
      m.lathe(0,.038,[[0,.327],[.121,.3],[.142,.333],[.142,0]],black,0,12);
      m.lathe(0,.038,[[.142,.313],[.192,.368],[.401,.396],[.442,.388]],honey,10,12);
      m.lathe(0,.038,[[.218,.392],[.354,.41]],violet,0,12);
      for(let i=0;i<12;i++){
        const p=(u:number,y:number,r:number):[number,number,number]=>[Math.cos(tau*(i+u)/12)*r,y,.038+Math.sin(tau*(i+u)/12)*r];
        m.surface([[p(-.5,.42,.39),p(.5,.42,.39)],[p(-.03,i%2?.646:.811,.471),p(.03,i%2?.646:.811,.471)]],honey,10,false);
        m.orb(...p(0,i%2?.642:.808,.47),.044,.047,i%2?cream:red,11,7,3);
        m.orb(...p(0,.281,.403),.047,.068,i%2?mint:red,11,7,3);
      }
      for(const d of signs){s.medallion(1.03*d,.428,.018,.206,mint,6);s.pot(d*1.367,.16,pink)}
    }),
  'us-cleveland':corner(['湖岸黑胶铺','湖岸黑膠鋪','Lakefront Vinyl','湖畔のレコード屋'],'gulls',
    [[-.469,.551,2.93,red,'play'],[.628,.58,-2.41,mint,'look'],[1.15,.718,-2.26,honey,'photo']],s=>{
      s.front('brick',brick,blue,3.41);
      s.guitar(-1.192,.09,honey,true);
      for(let i=0;i<3;i++){
        const u=i*.71-.45,r=i===1?.39:.277,h=i===1?.724:.402;
        s.disc(u,h,.043,r,black);
        for(const t of [.86,.735,.604]){s.disc(u,h,.08-.03*t,r*t,0x565673);s.disc(u,h,.081-.03*t,r*(t-.026),black)}
        s.disc(u,h,.095,.434*r,[mint,red,honey][i],11);
        s.disc(u,h,.11,.061*r,cream);
      }
      s.recital(.315,red,.188);
    }),
  'us-san-jose':corner(['硅谷芯片馆','矽谷晶片館','Silicon Chip Lab','シリコンチップ館'],'fireflies',
    [[-.06,.652,-2.96,jade,'look'],[.782,.568,-2.04,honey,'photo'],[-1.201,.694,2.22,blue,'wave']],s=>{
      s.front('deco',jade,sky,3.46);
      s.m.box(0,0,.081,.861,.184,.411,black);
      s.m.box(0,.141,.082,.811,.802,.1,jade);
      s.m.box(0,.262,.14,.564,.564,.05,black);
      for(const d of signs)for(let j=-4;j<=4;j++){
        const v=j*.075,y=.544+v;
        s.m.box(.33*d,y,.148,.123,.014,.028,honey,10);
        s.m.box(v,.542+d*.332,.148,.014,.122,.028,honey,10);
        s.path([[d*.389,y],[d*(.547+.036*Math.abs(j)),y],[d*(.836+.065*Math.abs(j)),y+v*.371],[d*1.34,y+v*.371]],.117,.01,mint,11);
        s.disc(d*1.34,y+v*.371,.131,.028,honey,1);
      }
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)s.m.box(i*.084,.51+.085*j,.176,.079,.079,.012,(i+j)%3?blue:sky,11);
    }),
  'us-sacramento':corner(['树荫果集','樹蔭果集','Shady Orchard Market','木陰の果物市'],'butterflies',
    [[-1.382,.529,2.26,cream,'fan'],[-.327,.482,-2.77,blue,'chat'],[.82,.64,-2.79,pink,'walk']],s=>{
      s.front('arch',cream,jade,2.46,-.367);
      s.produce(-.416,orange,red);
      s.canopy(-.43,.06,orange,.483,.586);
      s.produce(.647,leaf,honey);
      s.m.lathe(1.37,-.293,[[0,.092],[.841,.04]],wood,0,6);
      for(let i=0;i<8;i++){
        const x=1.37+.252*Math.cos(tau*i/8),z=-.293+.225*Math.sin(tau*i/8),y=.827+.102*Math.sin(i*2.32);
        s.m.orb(x,y,z,.225,.268,i%2?leaf:0x87ad45,0,7,4);
        s.m.orb(x,y-.119,z+.2,.062,.06,orange,0,6,3);
      }
    }),
  'us-anchorage':corner(['极光雪橇站','極光雪橇站','Aurora Sled Stop','オーロラのそり駅'],'snow',
    [[-.334,.594,-2.868,violet,'look'],[.637,.669,-2.392,red,'photo'],[1.37,.523,-1.879,honey,'walk']],s=>{
      s.front('alpine',blue,cream,3.19);
      for(const v of [.034,.302]){
        s.path([[-.851,.032],[.691,.032],[.882,.107],[.947,.248],[.89,.291]],v,.021,honey,10);
        s.path([[-.511,.032],[-.511,.225],[-.677,.496]],v,.022,wood);
        s.path([[.492,.023],[.492,.216],[.696,.125],[.798,.142]],v,.022,wood);
      }
      s.m.box(0,.179,.168,1.325,.046,.327,red);
      s.m.box(-.678,.47,.168,.043,.054,.321,red);
      for(let i=0;i<4;i++)s.m.box(-.365+.239*i,.221,.164,.202,.118+.041*(i%2),.298,i%2?honey:jade);
      for(let j=0;j<24;j++){
        const x=(j-11.5)*.121,h=.913+.112*Math.sin(.421*j);
        s.m.box(x,h-.165,-.107,.107,.149+.158*Math.sin(.223*j)**2,.022,j<13?mint:sky,11);
      }
      s.flag(-1.416,.116,red,cream);
      s.medallion(1.076,.483,.049,.188,blue,6);
      s.lamp(-.678,.443,.329,honey,.046);
    }),
  'us-tampa':corner(['海湾灯塔铺','海灣燈塔鋪','Bay Lighthouse','湾の灯台店'],'gulls',
    [[-.611,.613,-2.264,sky,'wave'],[.095,.62,2.537,orange,'sip'],[.695,.566,-2.976,jade,'look']],s=>{
      s.front('island',pink,jade,2.41,.216);
      s.palm(1.492,-.283);s.boat(.486,.173,blue,false);
      const m=s.m;
      for(let i=0;i<6;i++)m.lathe(-1.095,.021,[[i*.139,.232-i*.021],[i*.139+.139,.211-i*.021]],i%2?cream:red,0,12);
      m.lathe(-1.095,.021,[[.834,.166],[.881,.179],[.889,.097],[1.056,.097]],black,0,12);
      m.lathe(-1.095,.021,[[.886,.112],[1.044,.112]],cream,1,10);
      m.lathe(-1.095,.021,[[1.041,.176],[1.146,.048],[1.191,0]],red,2,12);
      s.lamp(-1.095,.97,.124,honey,.036);s.pot(-.536,.167,red);
    }),
  'gb-leeds':corner(['拱廊织布坊','拱廊織布坊','Arcade Weavers','アーケードの織物店'],'leaves',
    [[-.681,.628,2.85,blue,'look'],[.119,.594,-2.4,red,'chat'],[1.222,.671,-2.56,honey,'wave']],s=>{
      s.front('rail',brick,jade,3.294);
      s.clock(0,.916,.02,.169);
      for(const d of signs){
        s.m.box(.566*d,0,.117,.061,.792,.063,wood);
        s.m.beam([.566*d,.113,.303],[.566*d,.618,.136],.019,honey);
        s.m.beam([-.664,.446+d*.308,.136],[.664,.446+d*.308,.136],.048,wood);
        for(let j=0;j<4;j++)s.m.lathe(d*(.786+.173*j),.102,[[0,.089],[.351+j*.058,.089],[.351+j*.058,0]],[red,honey,jade,blue][j],0,9);
      }
      for(let i=0;i<31;i++){
        const x=(i-15)*.032;
        s.m.box(x,.172,.127,.009,.563,.009,cream);
        for(let j=0;j<6;j++)s.m.box(x,.157+.058*j,.168,.032,.059,.014,[red,blue,honey,cream][(j+Math.floor(i/3))%4]);
      }
    }),
  'gb-bristol':corner(['彩球升空日','彩球升空日','Balloon Fiesta','熱気球の日'],'swallows',
    [[-.274,.612,2.89,red,'photo'],[.436,.674,-2.865,sky,'wave'],[1.393,.581,-2.032,violet,'look']],s=>{
      s.front('brick',brick,blue,3.41);
      for(const i of [-1,0,1]){
        const x=.944*i,r=i?.294:.382,z=.032,h=i?.126:.24;
        s.m.box(x,h,z,.141,.099,.154,wood);
        for(const d of signs)s.path([[x+.061*d,h+.09],[x+.093*d,h+.251]],z,.007,black);
        for(let j=0;j<16;j++){
          const row=(a:number,y:number)=>[j,j+1].map((k):[number,number,number]=>[x+a*r*Math.cos(tau*k/16),h+.226+r*y,z+a*r*Math.sin(tau*k/16)]);
          s.m.surface([row(.258,0),row(.681,.476),row(1,1.014),row(.922,1.526),row(.578,1.885),row(.036,2.01)],j%2?cream:[red,jade,orange][i+1],0,false);
        }
        s.lamp(x,h+.176,z,honey);s.m.box(x,0,z,.008,h,.009,black);
      }
      s.pot(-1.524,.162,pink);
    }),
  'gb-newcastle':corner(['泰恩桥邮亭','泰恩橋郵亭','Tyne Bridge Post','タイン橋の郵便局'],'gulls',
    [[-.612,.628,2.852,brick,'photo'],[.625,.583,-2.48,sky,'chat'],[1.279,.611,-2.571,red,'look']],s=>{
      s.front('brick',brick,cream,3.46);
      for(const z of [.011,.232]){
        const at=(i:number):[number,number]=>[i*.123,.216+.621*(1-(i/9)**2)];
        const arc=Array.from({length:19},(_,j)=>at(j-9));
        s.path(arc,z,.037,jade);
        for(let i=-9;i<=9;i++){
          const [x,y]=at(i);
          s.m.box(x,.16,z,.013,y-.144,.021,jade);
          if(i%3===0)s.m.box(x,y,z-.106,.054,.039,.255,jade);
        }
      }
      s.m.box(0,.114,.123,2.436,.064,.279,jade);
      for(const d of signs){
        s.m.box(d*1.149,0,.114,.163,.434,.318,cream);
        s.m.box(d*1.149,.389,.114,.199,.082,.354,wood);
        s.lamp(d*1.152,.5,.12);
      }
      s.m.lathe(1.485,.102,[[0,.1],[.082,.106],[.088,.089],[.406,.089],[.425,.122],[.482,.018],[.488,0]],red,0,14);
      s.m.box(1.485,.34,.191,.098,.027,.011,black);
      s.m.box(1.485,.168,.191,.072,.104,.013,cream);
    }),
  'gb-cardiff':corner(['城堡竖琴厅','城堡豎琴廳','Castle Harp Hall','城のハープホール'],'doves',
    [[-.563,.509,2.293,leaf,'play'],[.722,.541,-2.444,orange,'look'],[1.208,.713,-1.854,red,'wave']],s=>{
      s.front('tudor',cream,leaf,3.14);
      s.path([[-.44,.053],[-.411,.987],[-.22,.881],[.058,.783],[.238,.785],[.417,.938]],.116,.041,honey,10);
      s.m.beam([.412,.943,.116],[-.291,.075,.116],.058,wood,0,.107);
      s.m.box(-.321,.005,.115,.411,.064,.241,black);
      for(let j=0;j<16;j++){
        const x=-.312+j*.042;
        s.m.box(x,.068+j*.051,.133,.007,.86-j*.051-.137*Math.sin(j*Math.PI/15),.007,j%4?honey:red,11);
      }
      for(const d of signs){s.flag(1.389*d,.002,leaf,cream,.911);s.pot(d*.891,.208,red)}
      s.medallion(-.396,.904,.162,.096,red,5);
    }),
  'gb-belfast':corner(['船坞双吊机','船塢雙吊機','Shipyard Cranes','造船所のクレーン'],'gulls',
    [[-.714,.536,2.248,blue,'photo'],[.144,.477,-2.833,honey,'wave'],[.956,.607,-2.716,red,'walk']],s=>{
      s.front('brick',wood,jade,3.25);
      s.boat(-.114,.149,black,false);
      for(const d of signs){
        const x=d*.861,y=d===-1?1.14:.91;
        for(const v of signs){
          const u=x+v*.441;
          s.m.box(u,0,.027,.208,.086,.231,black);
          s.path([[u,.062],[x+v*.282,y]],.027,.046,honey);
          s.path([[u,.086],[x+v*.282,y-.452],[x+v*.352,y-.452]],.027,.018,honey);
          s.m.box(u,.073,.141,.062,.036,.013,red);
        }
        s.m.box(x,y-.127,.011,1.29,.142,.208,honey);
        s.m.box(x,y,.011,1.331,.024,.232,black);
        s.m.box(x-.21*d,y-.174,.123,.131,.073,.091,blue);
        for(let j=-4;j<=4;j++)s.m.box(x+.124*j,y-.073,.121,.054,.024,.023,cream);
        s.path([[x,y-.125],[x,y-.407],[x+.037,y-.438],[x+.062,y-.419]],.127,.009,black);
        s.lamp(x+.553*d,y+.055,.026,red);
      }
    }),
  'gb-york':corner(['肉铺街糖果铺','肉鋪街糖果舖','Shambles Sweets','シャンブルズの菓子屋'],'snow',
    [[-.403,.48,2.87,red,'look'],[.582,.499,-2.756,sky,'wave'],[-1.218,.665,1.53,jade,'chat']],s=>{
      s.front('tudor',pink,brick,3.249);
      s.counter(0,1.978,red);
      for(let j=-4;j<=4;j++){
        const x=j*.201,h=.411+.069*(j%2);
        s.jar(x,.19,.115,j%2?pink:cream,.082);
        s.m.box(x,.214,.279,.013,h-.135,.012,wood);
        s.disc(x,h,.285,.095,[red,violet,mint][Math.abs(j+3)%3]);
        for(let i=0;i<6;i++){
          const a=i*tau/6;
          s.face([[x,h],[x+.089*Math.sin(a),h+.089*Math.cos(a)],[x+.089*Math.sin(a+.42),h+.089*Math.cos(a+.42)]],.291,cream);
        }
      }
      s.canopy(1.299,.094,pink,.334,.556);
    }),
  'gb-bath':corner(['新月温泉庭','新月溫泉庭','Crescent Spa Court','三日月の温泉庭園'],'doves',
    [[-.822,.583,2.384,honey,'photo'],[.223,.716,-2.861,red,'look'],[1.288,.611,-1.936,leaf,'sip']],s=>{
      s.front('arch',0xe2bb7f,wood,3.356);
      s.m.lathe(0,-.05,[[0,.659],[.071,.669],[.099,.604],[.139,.629],[.152,.57],[.11,.543]],cream,0,24);
      s.m.lathe(0,-.05,[[.115,.559],[.115,0]],mint,13,24);
      s.m.lathe(0,-.05,[[.108,.162],[.247,.088],[.274,.194],[.363,.315],[.389,.287],[.389,0]],cream,0,18);
      for(let i=0;i<10;i++){
        const a=tau*i/10;
        for(let j=0;j<6;j++){
          const v=j/6,r=.24+.218*v;
          s.m.orb(Math.sin(a)*r,.397+.027*v-.342*v*v,-.05+Math.cos(a)*r,.013,.018+.025*v,sky,13,5,2);
        }
      }
      s.lotus(0,.393,-.05,.21,honey);
      for(const d of signs)s.pot(d*1.208,.027,pink,.4);
    }),
  'us-indianapolis':corner(['方格旗车房','方格旗車房','Checkered Flag Garage','市松旗のガレージ'],'doves',
    [[-.782,.563,2.392,red,'wave'],[.581,.642,-2.198,sky,'photo'],[1.074,.552,-2.961,honey,'look']],s=>{
      s.front('deco',blue,red,3.282);
      s.car(-.124,red,'racer');
      for(const d of signs){
        const x=d*1.205;
        s.m.box(x,0,.138,.023,.951,.024,black);
        for(let i=0;i<6;i++)for(let j=0;j<4;j++)s.m.box(x-d*(.046+i*.088),.62+j*.081,.138,.088,.081,.021,(i+j)%2?black:cream,4);
        for(let j=0;j<3;j++)s.m.lathe(x,.133,[[.126*j,.175],[.126*j+.072,.176],[.126*j+.126,.163],[.126*j+.126,.095]],black,0,12);
        s.lamp(x,.973,.138,honey);
      }
    }),
  'us-milwaukee':corner(['白翼画廊','白翼畫廊','Wings by the Lake','白い翼の画廊'],'gulls',
    [[-.236,.701,2.637,jade,'photo'],[.463,.513,-2.522,red,'wave'],[-1.304,.559,2.363,blue,'look']],s=>{
      s.front('rail',sky,blue,3.29);
      s.frame(-1.142,.159,orange,blue);
      s.frame(1.192,.153,pink,jade);
      s.m.lathe(0,.194,[[0,.202],[.082,.187],[.184,.052],[.547,.039]],black,0,10);
      for(const d of signs)for(let i=0;i<19;i++){
        const t=i/18;
        s.m.beam([d*t*.142,.236+t*.114,.199],[d*(.198+1.218*t),.742+.35*t-.415*t*t,.081],.024,cream,0,.009);
        if(i%4===0)s.lamp(d*(.198+1.218*t),.742+.35*t-.415*t*t,.081,cream,.021);
      }
      s.medallion(0,.482,.254,.132,blue,12);
    }),
  'us-memphis':corner(['比尔街鼓场','比爾街鼓場','Beale Street Drums','ビール通りのドラム'],'fireflies',
    [[-.112,.51,-3.11,sky,'play'],[.792,.647,-2.217,honey,'chat'],[-1.061,.712,2.131,jade,'wave']],s=>{
      s.front('stage',violet,red,3.218);
      s.guitar(-1.186,.189,sky,true);s.guitar(1.201,.022,red);
      for(const d of signs){
        s.m.lathe(.479*d,.193,[[.059,.093],[.121,.012],[.592,.009],[.576,.164],[.592,.104],[.619,0]],honey,10,16);
        s.m.lathe(.207*d,.143,[[.213,.105],[.359,.119],[.375,0]],red,0,14);
        s.path([[d*.029,.363],[d*.277,.502]],.156,.007,wood);
      }
      s.disc(0,.232,.322,.178,honey,10);s.disc(0,.232,.338,.157,black);
      s.medallion(0,.243,.347,.114,blue,6);
    }),
  'tw-taoyuan':corner(['燕尾桃灯铺','燕尾桃燈舖','Peach Lanterns','桃の灯籠店'],'petals',
    [[-.904,.637,2.402,blue,'wave'],[-.277,.477,-2.99,honey,'photo'],[.712,.558,-2.79,red,'look']],s=>{
      s.front('pavilion',brick,jade,3.219);
      s.counter(.032,1.79,red);
      for(let i=-2;i<=2;i++){
        const x=i*.352+.034,r=i?.115:.197,h=.192+r;
        for(const d of signs){
          s.m.orb(x+d*.343*r,h,.173,r*.892,r,pink,11,9,5);
          s.m.beam([x,.195,.247],[x+d*r*.991,h-.309*r,.294],.042,leaf,0,.008);
        }
        s.m.lathe(x,.174,[[h+r*.496,r*.879],[h+r,0]],pink,11,9);
        s.lamp(x,h,.182+r,cream,.021);
      }
      s.path([[-1.545,.821],[-1.101,.767],[-.567,.712],[0,.681],[.567,.712],[1.101,.767],[1.545,.821]],.044,.009,honey,10);
      for(let i=-6;i<=6;i++)s.m.box(i*.247,.624+.122*(i/6)**2,.044,.114,.072,.017,i%2?honey:red,4);
    }),
  'tw-hsinchu':corner(['风城玻璃坊','風城玻璃坊','Wind City Glass','風の街のガラス工房'],'swallows',
    [[-.474,.51,2.72,red,'look'],[.531,.652,-2.42,jade,'photo'],[1.335,.507,-2.411,cream,'chat']],s=>{
      s.front('brick',brick,jade,3.072);
      s.counter(0,1.771,blue);
      for(let i=-3;i<=3;i++){
        const x=i*.237,r=i?.079:.165,c=[sky,mint,orange,pink][Math.abs(i)];
        s.m.lathe(x,.154,[[.191,r*.716],[.191+r*.242,r],[.191+r*1.332,r*.962],[.191+r*1.961,r*.373],[.191+r*2.61,r*.398],[.191+r*2.92,r*.612]],c,11,12);
        s.m.lathe(x,.154,[[.191+r*2.92,r*.659],[.191+r*2.99,r*.656]],cream,1,12);
        s.m.orb(x-.038,.191+r,.154+.936*r,.018,.04,cream,1,6,3);
      }
      for(const d of signs){
        s.m.box(1.234*d,0,.053,.031,.714,.039,wood);
        s.medallion(1.234*d,.691,.112,.234,d===1?blue:jade,5);
        s.lamp(1.234*d,.691,.144);
      }
    }),
  'tw-keelung':corner(['彩港渔具铺','彩港漁具舖','Harbor Tackle Shop','港の釣具店'],'gulls',
    [[-.475,.512,2.456,honey,'photo'],[.385,.546,-2.475,red,'look'],[1.165,.627,-2.863,sky,'walk']],s=>{
      s.front('cafe',orange,jade,3.427);
      for(let i=-2;i<=2;i++){
        const x=i*.658,c=[pink,jade,orange,blue,red][i+2],h=.347-.037*Math.abs(i);
        s.m.box(x,.819,-.611,.645,h,.562,c);
        s.m.box(x,h+.818,-.556,.665,.056,.645,cream);
        for(const d of signs){
          s.m.box(x+d*.137,.886,-.31,.149,.166,.039,black);
          s.m.box(x+d*.137,.902,-.282,.115,.132,.022,cream,12);
        }
      }
      s.boat(-.186,.169,red,false);
      for(const d of signs){
        const x=1.169*d;
        s.m.box(x,0,.147,.083,.478,.095,wood);
        for(let j=0;j<16;j++){
          const t=j*tau/16;
          s.m.orb(x+.148*Math.sin(t),.293+.148*Math.cos(t),.221,.044,.042,j%4?red:cream,0,6,3);
        }
        s.lamp(x,.477,.147);
      }
    }),
  'tw-yilan':corner(['兰阳葱饼摊','蘭陽蔥餅攤','Scallion Pancakes','ねぎ餅の屋台'],'butterflies',
    [[-.918,.557,2.109,blue,'fan'],[.117,.482,-2.944,jade,'look'],[.804,.634,-2.378,pink,'wave']],s=>{
      s.front('noren',leaf,cream,3.114);
      s.counter(-.272,1.294,wood,.154);
      for(const i of [-1,0,1]){
        const x=-.264+.365*i;
        s.m.lathe(x,.173,[[.181,.124],[.207,.164],[.224,.159],[.202,0]],black,0,14);
        s.m.lathe(x,.173,[[.215,.138],[.25,.144],[.258,0]],i?honey:cream,0,12);
        for(let j=0;j<9;j++)s.m.box(x+.094*Math.sin(4*j),.261,.175+.092*Math.cos(4*j),.026,.008,.027,j%2?leaf:wood);
      }
      s.m.lathe(.764,.138,[[0,.173],[.231,.245],[.248,.256]],wood,0,12);
      for(let i=0;i<17;i++){
        const x=.76+Math.sin(tau*i/17)*.139,z=.139+Math.cos(tau*i/17)*.146;
        s.m.beam([x,.097,z],[x,.331,z],.016,cream);
        s.m.beam([x,.331,z],[1.646*x-.497,.451+.139*(i%3),z],.016,i%2?leaf:0x88b74d,0,.01);
      }
      s.canopy(-1.186,.096,leaf,.422,.664);
    }),
  'tw-chiayi':corner(['文化路鸡饭','文化路雞飯','Wenhua Turkey Rice','文化路の鶏肉飯'],'fireflies',
    [[-.941,.638,2.226,mint,'walk'],[.11,.527,3.054,honey,'fan'],[.714,.62,-2.392,blue,'chat']],s=>{
      s.front('pavilion',red,wood,3.284);
      s.counter(0,1.578,brick,.163);
      for(let i=-2;i<=2;i++){
        const x=i*.264;
        s.m.lathe(x,.179,[[.192,.055],[.201,.063],[.258,.108],[.274,.102],[.274,0]],cream,0,10);
        for(let j=-2;j<=2;j++)s.m.orb(x+j*.029,.287-.006*Math.abs(j),.188,.026,.026,j%2?orange:honey,0,5,3);
        s.m.beam([x,.278,.144],[x+.123,.452,.168],.006,wood);
      }
      for(const d of signs){
        s.m.box(d*1.164,0,.125,.031,.871,.044,wood);
        for(let j=0;j<3;j++)s.lamp(d*1.164,.841-j*.232,.162,red,.093);
        s.m.box(d*1.164,.141,.149,.029,.126,.033,honey);
      }
    }),
  'tw-taitung':corner(['铁花星灯夜','鐵花星燈夜','Tiehua Lantern Night','鉄花の灯り'],'fireflies',
    [[-.394,.537,2.83,orange,'play'],[.466,.652,-2.623,sky,'wave'],[1.228,.564,-2.204,red,'photo']],s=>{
      s.front('stage',jade,honey,3.092);
      s.guitar(-.426,.084,orange);
      s.recital(.392,blue,.168);
      for(const d of signs){
        const x=1.346*d;
        s.m.box(x,0,.103,.03,1.136,.041,wood);
        s.path([[0,.686],[x*.562,.813],[x,1.106]],.1,.008,black);
        for(let i=0;i<6;i++){
          const u=x*(i+1)/6,h=.611+.416*((i+1)/6)**1.76;
          s.m.lathe(u,.137,[[h-.066,.037],[h,.087],[h+.058,.081],[h+.089,.025],[h+.089,0]],[pink,sky,honey,mint,red,violet][i],11,10);
          s.m.box(u,h-.109,.137,.046,.042,.047,wood);
          s.m.lathe(u,.137,[[h-.004,.089],[h+.011,.089]],cream,1,10);
          if(i%2)s.lamp(u,h,.212,honey,.019);
        }
      }
    }),
  'tw-nantou':corner(['山岚茶席','山嵐茶席','Tea in the Hills','山霧の茶席'],'butterflies',
    [[-.493,.579,2.443,pink,'sip'],[.537,.608,-2.48,honey,'chat'],[-1.293,.573,2.188,blue,'look']],s=>{
      s.front('noren',jade,cream,2.959);
      s.counter(.054,1.521,wood,.136);
      s.m.lathe(.039,.112,[[.168,.129],[.214,.199],[.355,.191],[.412,.129],[.421,.139],[.466,0]],brick,0,14);
      s.m.orb(.039,.474,.112,.038,.04,honey,10,7,3);
      s.m.beam([.201,.263,.112],[.418,.403,.112],.062,brick,0,.031);
      s.path([[-.092,.378],[-.196,.393],[-.249,.344],[-.257,.265],[-.131,.219]],.112,.021,brick);
      for(const d of signs){
        s.pot(1.098*d,.041,cream,.326);
        for(let j=0;j<2;j++){
          const x=d*(.485+.167*j);
          s.m.lathe(x,.235,[[.167,.038],[.176,.039],[.216,.067],[.232,.069],[.238,.064]],cream,0,10);
          s.m.lathe(x,.235,[[.231,.064],[.231,0]],wood,0,10);
        }
      }
    }),
  'tw-miaoli':corner(['山线小火车','山線小火車','Mountain Line Steam','山線の蒸気機関車'],'leaves',
    [[-.883,.617,2.218,honey,'photo'],[.24,.598,-2.571,red,'wave'],[1.182,.546,-2.802,jade,'walk']],s=>{
      s.front('rail',brick,jade,3.231);
      s.clock(.075,.89,.029,.162);
      s.m.box(-.098,.128,.127,2.014,.077,.359,red);
      s.m.box(-.598,.194,.118,.757,.424,.327,jade);
      s.m.box(-.598,.601,.104,.842,.036,.412,black);
      for(let j=-1;j<=1;j++)s.m.box(-.602+j*.213,.357,.292,.176,.188,.018,cream,12);
      s.m.beam([-.243,.343,.112],[.806,.343,.112],.17,black);
      for(let j=0;j<6;j++)s.m.box(-.054+j*.147,.225,.103,.016,.232,.341,honey,10);
      s.m.lathe(.574,.113,[[.419,.086],[.578,.061],[.739,.154],[.779,.156],[.779,.119]],black,0,10);
      s.lamp(.836,.361,.129,honey,.058);
      for(let j=0;j<6;j++)s.wheel(-.834+.3*j,.118,.337,.117,red);
      s.m.box(-.044,.116,.356,1.473,.028,.023,cream);
      s.flag(1.318,.164,red,honey,.758);
      s.m.box(-1.326,0,.135,.061,.615,.05,black);
      s.lamp(-1.326,.615,.135,red,.071);
      s.m.box(-1.326,.68,.135,.172,.028,.171,black);
    }),
  'cn-jilin':corner(['松江雾凇亭','松江霧凇亭','Songhua Rime Pavilion','松花江の樹氷亭'],'snow',
    [[-.361,.572,2.708,red,'photo'],[.551,.579,-2.26,honey,'sip'],[-1.128,.689,1.962,blue,'wave']],s=>{
      s.front('pavilion',wood,cream,2.477);
      for(const d of signs){
        const x=1.36*d;
        s.m.beam([x,0,.034],[x,1.152,.034],.048,wood,0,.013);
        for(let i=0;i<7;i++){
          const y=.319+.106*i,a=x+(i%2?d:-d)*(.38-.019*i);
          s.m.beam([x,y,.034],[a,y+.209,.141],.016,wood);
          for(let j=0;j<6;j++){
            const u=x+(a-x)*(.35+j*.134),z=.071+j*.014,h=y+.074+j*.029;
            s.m.orb(u,h,z,.066,.049,cream,0,6,3);
            s.m.beam([u,h,z],[u,h-.13+.051*(j%2),z],.018,sky,0,.006);
          }
        }
      }
      s.m.lathe(0,.097,[[0,.244],[.088,.259],[.11,.218],[.111,0]],sky,13,12);
      s.lotus(0,.11,.097,.318,sky);
    }),
  'cn-luzhou':corner(['江阳酒坊','江陽酒坊','Jiangyang Distillery','江陽の酒蔵'],'swallows',
    [[-.663,.553,2.511,red,'look'],[.286,.627,-2.566,jade,'chat'],[1.334,.669,-1.954,honey,'wave']],s=>{
      s.front('pavilion',cream,black,3.155);
      for(let i=-3;i<=3;i++){
        const r=.227-.034*Math.abs(i),x=.376*i;
        s.jar(x,0,.169,i%2?wood:brick,r);
        s.face([[x-.52*r,r],[x,1.53*r],[x+.52*r,r],[x,.47*r]],.177+r,red);
        s.disc(x,r,.182+r,.189*r,honey,10);
        s.m.lathe(x,.169,[[r*1.699,r*.779],[r*1.969,r*.539],[r*2.174,0]],red,0,10);
      }
      for(const d of signs){
        const x=1.369*d;
        s.m.box(x,0,.069,.031,.859,.033,wood);
        s.m.box(x,.782,.077,.435,.031,.041,wood);
        s.m.box(x,.247,.089,.274,.519,.021,red,4);
        for(let i=0;i<3;i++)s.medallion(x,.346+i*.158,.107,.071,brick,6);
      }
    }),
};

export {westWear as wardrobe} from '../carving/west-wear';
export {westCraft as displays} from '../carving/west-craft';
