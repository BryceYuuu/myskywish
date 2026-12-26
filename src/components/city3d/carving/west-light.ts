import {type DistrictModel,type V,tau,signs} from '../landmarks/district-kit';
import {parasol} from '../landmarks/civic-squares';
import {archStation,crescentPoint} from '../landmarks/city-lanes';

const amber=0xffb854,opal=0xc8efff,teal=0x46cdb3,poppy=0xff553a,ivory=0xffeac3;
type Detail=[string,(m:DistrictModel)=>void];

// Eight faces for the glass of an individual lamp. No point sprites or new pass.
// Kind 1 flickers like an oil wick, 10 is gilded trim and 17 is tinted glass.
function gem(m:DistrictModel,[x,y,z]:V,r:number,c=amber,h=r,k=1){
  const a=m.point([x,y+h,z],c,k),b=m.point([x,y-h,z],c,k);
  const edge=[m.point([x-r,y,z],c,k),m.point([x,y,z+r],c,k),m.point([x+r,y,z],c,k),m.point([x,y,z-r],c,k)];
  for(let j=0;j<4;j++){
    const i=edge[j],v=edge[(j+1)%4];
    m.ids.push(a,i,v,b,v,i);
  }
}
function pearls(m:DistrictModel,n:number,x:number,y:number,z:number,w:number,r:number,c:number,h=r){
  for(let j=0;j<n;j++)gem(m,[x+w*(j/(n-1)-.5),y,z],r,c,h);
}
function circlet(m:DistrictModel,n:number,x:number,y:number,z:number,d:number,r:number,c:number,h=r){
  for(let j=0;j<n;j++){
    const a=tau*(j+.5)/n;
    gem(m,[x+d*Math.cos(a),y,z+d*Math.sin(a)],r,c,h,17);
  }
}
function ribbon(m:DistrictModel,x:number,z:number,y:number,r:number,h:number,c:number,n=20){
  m.lathe(x,z,[[y,r],[y+h,r]],c,17,n);
}
function fan(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,n:number,r:number,c:number){
  for(let j=0;j<n;j++){
    const a=(j+.5)*Math.PI/n;
    gem(m,[x+w*Math.cos(a),y+h*Math.sin(a),z],r,c,1.36*r);
  }
}

export const westLight: Record<string,Detail>={
  'tw-hualien':['松园二楼廊灯',m=>pearls(m,9,0,2.231,.589,6.897,.052,ivory,.098)],
  'ru-moscow':['八柱门厅金灯',m=>{
    for(const d of signs)m.box(0,3.1+d*.027,5.172,5.93,.02,.036,amber,10);
    pearls(m,7,0,2.952,4.664,4.404,.089,amber,.153);
  }],
  'ru-saint-petersburg':['鼓座琉璃嵌灯',m=>circlet(m,12,0,3.49,3.27,1.056,.053,opal,.099)],
  'uz-samarkand':['蓝拱墙洗灯',m=>{
    for(const d of signs){
      m.box(d*1.697,.341,.218,.035,4.36,.044,teal,17);
      gem(m,[d*1.276,4.36,.247],.09,amber);
    }
    pearls(m,6,0,4.813,.227,2.54,.057,ivory);
  }],
  'ma-marrakesh':['宣礼塔翡翠釉灯',m=>pearls(m,7,2.473,5.423,3.323,1.392,.064,teal,.104)],
  'br-rio-de-janeiro':['电车琥珀车顶灯',m=>{
    for(const d of signs){
      m.box(1.38,3.681,d*.449,2.57,.025,.034,amber,10);
      for(const f of signs)gem(m,[1.38+1.239*d,3.133,.311*f],.057,d===1?ivory:poppy);
    }
  }],
  'cu-havana':['国会柱廊上照灯',m=>pearls(m,12,0,1.114,3.525,4.895,.067,amber,.091)],
  'ca-montreal':['双塔钟廊烛窗',m=>{
    for(const d of signs)for(const j of signs){
      const x=d*2.37+j*.356;
      m.box(x,4.909,3.709,.045,.773,.041,opal,17);
      gem(m,[x,5.849,3.717],.083,amber);
    }
  }],
  'au-perth':['钟口水蓝银灯',m=>{
    for(let i=-2;i<=2;i++){
      const y=2.935-.358*Math.abs(i),z=1.319+Math.abs(i)*.113;
      gem(m,[.303*i,y,z],.067,ivory,.106);
      ribbon(m,.303*i,z,y+.063,.146,.032,opal,6);
    }
  }],
  'mn-ulaanbaatar':['日轮星灯与蓝檐',m=>{
    gem(m,[0,3.696,.863],.106,amber);
    m.box(0,3.293,.743,5.968,.039,.051,teal,17);
    pearls(m,8,0,3.041,.421,5.355,.056,ivory,.081);
  }],
  'kz-almaty':['木钟楼金钉灯',m=>{
    for(const d of signs)fan(m,d*1.74,2.355,.645,.271,.183,5,.037,amber);
    gem(m,[0,3.988,1.21],.073,ivory);
  }],
  'lk-colombo':['莲花塔花心辉带',m=>{
    ribbon(m,0,0,26.92,1.041,.114,poppy,24);
    ribbon(m,0,0,21.16,1.361,.121,teal,24);
  }],
  'mv-male':['月下白廊吊灯',m=>pearls(m,5,-.63,1.448,1.04,3.824,.067,amber,.143)],
  'cn-foshan':['戏脊陶塑底彩',m=>{
    for(const d of signs)m.box(0,4.674,d*.192,8.782,.037,.083,poppy,17);
    pearls(m,9,0,4.854,.191,5.568,.046,ivory);
  }],
  'cn-dongguan':['可园桥畔萤灯',m=>{
    for(const d of signs)for(let j=1;j<=5;j++){
      const t=j/6;
      gem(m,[.42+(t-.5)*3.93,.498+2.08*t*(1-t),1+.252*d],.037,amber);
    }
  }],
  'cn-wenzhou':['瓯江塔冠冰蓝光',m=>{
    ribbon(m,0,0,30.429,1.454,.048,opal,20);
    ribbon(m,0,0,29.582,1.734,.079,teal,16);
  }],
  'cn-shantou':['小公园亭八角纱灯',m=>circlet(m,8,0,2.046,1,1.487,.079,poppy,.182)],
  'cn-jiujiang':['烟水回廊靠栏小灯',m=>{
    for(const d of signs)pearls(m,4,-1+d*1.126,1.006,.471,1.131,.032,ivory,.044);
  }],
  'cn-yueyang':['楼层挑枋暗金灯带',m=>{
    for(const [y,w,z] of [[2.058,4.983,2.123],[3.48,4.171,1.873],[4.902,3.556,1.657]]){
      m.box(0,y,z,w,.028,.042,amber,10);
      for(const d of signs)gem(m,[d*.462*w,y-.093,z],.051,poppy,.099);
    }
  }],
  'cn-yichang':['三峡主楼斜框冷光',m=>{
    for(const d of signs)m.beam([-.4+2*d,3,2.443],[-.4+1.56*d,23.9,1.993],.036,opal,17);
    for(let j=0;j<7;j++)gem(m,[-.4,4.759+j*2.293,2.339],.096,opal,.132,17);
  }],
  'cn-zunyi':['红楼拱内暖窗',m=>{
    for(let j=-4;j<=4;j++)m.box(.07+j*5.45/9,1.354,.342,.116,.322,.025,amber,17);
  }],
  'cn-jiayuguan':['城关拱门火盏',m=>{
    fan(m,0,.806,1.094,.916,.775,7,.049,amber);
    for(const d of signs)gem(m,[d*1.113,1.071,1.017],.089,poppy,.162);
  }],
  'cn-turpan':['砖塔纺锤灯带',m=>{
    for(const [y,r] of [[1.241,.863],[2.782,.629]])ribbon(m,-1.74,0,y,r,.029,amber,22);
  }],
  'cn-taian':['岱庙堂前宫灯',m=>pearls(m,7,.12,1.762,.667,4.737,.065,poppy,.124)],
  'cn-zhenjiang':['石塔莲盏心灯',m=>circlet(m,12,0,1.897,-.59,.484,.037,amber,.067)],
  'jp-nagoya':['观景台横向廓灯',m=>{
    for(const d of signs)for(const y of [9.127,9.436]){
      m.box(0,y,d*1.05,2.103,.023,.034,opal,17);
      m.box(d*1.05,y,0,.034,.023,2.103,opal,17);
    }
  }],
  'jp-hiroshima':['天守阁层层纸窗',m=>{
    for(let i=0;i<5;i++)for(const d of signs)m.box(d*(4.42-.557*i)*.25,2.025+.828*i,1.854-.227*i,.091,.184,.031,amber,17);
  }],
  'kr-jeju':['官衙檐下五彩灯',m=>{
    for(let i=-2;i<=2;i++)gem(m,[.89*i,1.939,-2.456],.083,i%2?poppy:teal,.147,17);
    m.box(0,2.188,-2.435,5.626,.022,.049,amber,10);
  }],
  'kh-siem-reap':['石塔莲瓣暖灯',m=>circlet(m,12,0,5.546,0,.794,.079,amber,.156)],
  'kh-phnom-penh':['市场金顶采光环',m=>{
    ribbon(m,0,0,3.59,.829,.034,ivory,24);
    ribbon(m,0,0,2.112,2.487,.032,amber,28);
  }],
  'mm-yangon':['伞沿祈愿灯',m=>circlet(m,14,0,5.857,0,.926,.043,amber,.084)],
  'ae-abu-dhabi':['白石拱券月光灯',m=>pearls(m,13,0,2.286,-2.923,12.18,.065,ivory,.121)],
  'de-hamburg':['音乐厅观景层带灯',m=>{
    for(const y of [3.538,3.739])m.beam([5.74,y,3.889],[-5.87,y,-.96],.026,opal,17);
    for(let i=1;i<8;i++)gem(m,[5.74-i*11.61/8,3.754,3.897-i*4.87/8],.058,ivory);
  }],
  'fr-nice':['太阳泉蓝釉池灯',m=>circlet(m,10,0,.512,1.06,1.836,.074,teal)],
  'es-seville':['木伞曲径引路灯',m=>{
    for(let j=-6;j<=6;j++){
      const [x,y,z]=parasol(0,j/7);
      gem(m,[x,y+.221,z],.051,amber);
    }
  }],
  'it-naples':['教堂门楣琥珀灯槽',m=>{
    m.box(0,3.865,-.491,6.914,.032,.062,amber,10);
    pearls(m,8,0,.861,-.677,5.943,.079,ivory,.137);
  }],
  'pl-krakow':['布商拱廊悬灯',m=>pearls(m,13,0,1.26,2.097,9.79,.089,amber,.141)],
  'us-dallas':['红楼钟面四角灯',m=>{
    for(const d of signs)for(const h of [2.849,3.326])gem(m,[-1+.431*d,h,1.079],.073,ivory);
    for(const x of [-4.16,2.16])ribbon(m,x,.61,3.131,.588,.054,amber,14);
  }],
  'us-austin':['孤星与石柱泛光',m=>{
    gem(m,[0,3.513,2.429],.118,ivory);
    pearls(m,6,0,.617,2.106,4.084,.083,amber,.106);
    for(const d of signs)m.beam([0,4.119,2.356],[d*2.513,3.24,2.356],.021,amber,10);
  }],
  'us-san-antonio':['古石门窗烛',m=>{
    fan(m,0,.761,.798,.527,.463,7,.033,amber);
    for(const d of signs)gem(m,[.861*d,1.318,.667],.059,ivory);
  }],
  'us-phoenix':['双穹顶扇形轮廓灯',m=>{
    for(const d of signs)fan(m,d*5.36,3.912,6.299,4.778,2.359,7,.095,opal);
  }],
  'us-portland':['先驱广场玫瑰灯',m=>{
    pearls(m,7,4.33,2.338,1.728,3.712,.053,poppy,.071);
    gem(m,[.21,3.142,-1.096],.071,amber);
  }],
  'us-minneapolis':['球馆高低折线灯',m=>{
    const end:V[]=[[-10.3,2,5.17],[-9.11,5.1,5.17],[-3.7,9.22,5.17],[10.34,3.91,5.17],[9.39,1.7,5.17]];
    for(let i=0;i<4;i++)m.beam(end[i],end[i+1],.048,opal,17);
    pearls(m,7,.01,1.886,5.109,16.63,.061,opal,.21);
  }],
  'us-detroit':['主塔顶层冷光双环',m=>{
    for(const y of [21.36,22.121])ribbon(m,0,0,y,2.981,.065,teal,32);
  }],
  'us-nashville':['吉他招牌拨弦灯',m=>{
    for(const d of signs)m.beam([-1.199+.046*d,2.113,.386],[-.612+.046*d,3.166,.386],.009,amber,10);
    fan(m,-1.41,1.718,.691,.245,.259,8,.029,poppy);
  }],
  'us-orlando':['喷泉池蓝绿水灯',m=>{
    ribbon(m,-.3,.31,.668,1.559,.051,teal,28);
    circlet(m,8,-.3,1.286,.31,.941,.044,opal);
  }],
  'us-salt-lake-city':['三尖顶嵌金',m=>{
    for(let i=-1;i<=1;i++){
      const h=6.91-.94*Math.abs(i);
      gem(m,[1.76*i,h,2.4],.06,amber,.126);
      for(const d of signs)m.beam([1.76*i+d*.306,h*.84,2.702],[1.76*i,h,2.4],.018,ivory,17);
    }
  }],
  'us-pittsburgh':['教堂退台描金',m=>{
    for(const [y,w]of [[8.21,4.39],[12.7,3.11],[15.2,2.21]]){
      m.box(0,y+.206,w*.47+.11,w,.048,.061,amber,10);
      for(const d of signs)gem(m,[d*w*.231,y+.109,w*.47+.129],.053,ivory);
    }
  }],
  'us-baltimore':['水族馆棱镜蓝光',m=>{
    for(const d of signs)for(const f of signs)m.beam([d*2.119,2.791,1.78+2.288*f],[.316,5.423,1.366],.028,teal,17);
    pearls(m,8,0,2.721,4.176,4.066,.04,opal);
  }],
  'us-st-louis':['拱门观景窗微光',m=>{
    for(let i=-6;i<=6;i++)gem(m,archStation(i*.027,.009,.641),.038,ivory,.052);
  }],
  'us-kansas-city':['音乐厅双厅落地灯',m=>{
    for(const d of signs)pearls(m,7,d*3.225,1.256,4.162,4.98,.061,ivory,.093);
  }],
  'us-charlotte':['银冠灯尖',m=>{
    for(let j=0;j<8;j++){
      const a=tau*(j+.5)/8;
      m.beam([1.246*Math.cos(a),24.405,1.149*Math.sin(a)],[.144*Math.cos(a),26.504,.132*Math.sin(a)],.032,opal,17);
    }
    gem(m,[0,26.535,0],.127,amber);
  }],
  'us-cleveland':['玻璃金字塔彩棱',m=>{
    for(const d of signs)for(const f of signs)m.beam([.41+3.146*d,.249,1.41+3.481*f],[.41,4.366,1.41],.033,d===f?poppy:teal,17);
    ribbon(m,5.56,-.24,2.358,1.645,.054,opal,24);
  }],
  'us-san-jose':['圆厅信号指示灯',m=>{
    for(let i=1;i<=14;i++){
      const a=(i+.426)*tau/32;
      gem(m,[-2.37+1.968*Math.cos(a),.828+i%4*.293,.38+1.968*Math.sin(a)],.049,teal,.052,17);
    }
  }],
  'us-sacramento':['议事厅三门琉璃灯',m=>{
    pearls(m,8,0,2.558,2.064,3.92,.055,ivory,.111);
    for(const d of signs)gem(m,[d*5.68,2.791,2.064],.077,amber);
  }],
  'us-anchorage':['极光折板双色灯',m=>{
    for(let i=0;i<6;i++){
      const x=i-1.139,h=2.963+.527*Math.cos(i*1.247);
      m.beam([x-.354,h,3.462],[x+.191,h-.66,3.462],.021,teal,17);
      m.beam([x+.191,h-.66,3.462],[x+.586,2.963+.527*Math.cos((i+1)*1.247),3.462],.021,opal,17);
    }
  }],
  'us-tampa':['银尖月白环灯',m=>{
    for(const x of [-5.81,-2.68,0,2.68,5.81])ribbon(m,x,-.48,x?3.401:4.151,.389,.044,opal,8);
  }],
  'gb-leeds':['石狮台阶地灯',m=>{
    for(const d of signs)for(const x of [1.94,2.53]){
      m.box(d*x,.526,3.389,.411,.022,.035,amber,10);
      gem(m,[d*x,.332,3.368],.036,amber,.063);
    }
  }],
  'gb-bristol':['站钟整点灯钉',m=>{
    for(let j=0;j<12;j++)gem(m,[.592*Math.sin(j*tau/12),2.682+.592*Math.cos(j*tau/12),4.217],.026,ivory);
  }],
  'gb-newcastle':['箭窗内火光',m=>{
    for(const d of signs)for(const y of [.789,1.869,2.812])m.box(d*1.68,y+.032,1.582,.031,.248,.014,amber,17);
  }],
  'gb-cardiff':['石闸门洞吊灯',m=>{
    fan(m,0,1.941,2.279,.473,.46,7,.036,ivory);
    gem(m,[0,2.781,2.31],.061,amber);
  }],
  'gb-belfast':['铜穹风灯',m=>{
    ribbon(m,0,2.186,6.965,.31,.084,teal,12);
    pearls(m,6,0,.833,4.53,3.37,.072,amber);
  }],
  'gb-york':['西塔烛光窗格',m=>{
    for(const d of signs)for(const j of [-1,0,1])m.box(d*1.927+j*.231,1.909,7.98,.052,.439,.023,amber,17);
    for(const d of signs)gem(m,[1.927*d,2.797,8.032],.054,opal);
  }],
  'gb-bath':['弧墙栏杆煤气灯',m=>{
    for(let j=-6;j<=6;j++)gem(m,crescentPoint(j/9,1.319,-.201),.042,amber,.069);
  }],
  'us-indianapolis':['纪念碑铜章灯带',m=>{
    for(const d of signs){
      m.box(0,2.706,d*.615,.582,.026,.018,amber,10);
      gem(m,[0,3.419,.674*d],.102,ivory);
      for(const f of signs)gem(m,[.55*d,7.219,.55*f],.074,amber);
    }
  }],
  'us-milwaukee':['白翼尖梢蓝灯',m=>{
    for(const d of signs)for(let j=0;j<7;j++){
      const t=j/6,h=Math.sin(t*Math.PI);
      gem(m,[d*(3.17+7.81*h),2.77+2.74*h,-5.67+10.8*t],.08,opal);
    }
  }],
  'us-memphis':['门廊琴键高光',m=>pearls(m,9,-1.969,1.866,1.624,1.264,.026,opal,.043)],
  'tw-taoyuan':['双燕脊剪瓷灯',m=>{
    for(const d of signs)for(let j=0;j<6;j++){
      const t=j/5;
      gem(m,[d*(1.141+1.33*t),2.516+.83*t*t,-.471],.042,poppy);
    }
  }],
  'tw-hsinchu':['迎曦门拱内金灯',m=>fan(m,0,.872,.877,.739,.545,11,.038,amber)],
  'tw-keelung':['正滨港航标灯',m=>{
    for(let j=0;j<7;j++)gem(m,[j*1.76-5.29,.692,.06],.048,j%2?poppy:teal,.078,17);
  }],
  'tw-yilan':['旧厅廊下暖灯',m=>{
    pearls(m,3,-.81,1.261,1.097,.931,.056,amber,.108);
    m.box(-.81,1.522,1.439,1.93,.021,.043,ivory,17);
  }],
  'tw-chiayi':['夜市灯串',m=>{
    for(const d of signs)for(let j=0;j<3;j++)for(const f of signs)
      gem(m,[d*(1.39+j*1.43)+f*.506,1.047,1.549],.047,j===1?ivory:poppy,.071);
  }],
  'tw-taitung':['铁花虹彩弧灯',m=>fan(m,-1.88,.24,.133,2.063,1.907,13,.052,poppy)],
  'tw-nantou':['绿廊檐底条灯',m=>{
    m.box(.21,1.731,.441,3.162,.032,.034,ivory,17);
    pearls(m,5,.21,1.414,.096,2.074,.046,amber,.079);
  }],
  'tw-miaoli':['机车库横梁壁灯',m=>{
    pearls(m,9,-2.45,1.282,.937,3.889,.045,amber,.066);
    for(const d of signs)gem(m,[-2.45+d*1.361,1.267,.928],.043,poppy);
  }],
  'cn-jilin':['江面八瓣光圈',m=>{
    circlet(m,8,0,.456,0,1.283,.043,opal);
    ribbon(m,0,0,.391,1.51,.031,teal,24);
  }],
  'cn-luzhou':['塔身七层窗灯',m=>{
    for(let i=0;i<7;i++){
      const r=1.09*(1-.47*i/7);
      gem(m,[.43,.24+(i+.316)*3.132/7,-.53+.762*r],.041,amber,.071);
    }
  }],
};
