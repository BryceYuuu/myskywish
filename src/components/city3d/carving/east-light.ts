import type {DistrictModel as M,V} from '../landmarks/district-kit';
import {shellPoint,sails} from '../landmarks/harbour-lights';

const T=2*Math.PI,S=[-1,1],G=0xffbc5c,W=0xffe1b2,R=0xff5741,C=0x94efff,J=0x4adbc2,P=0xf1a0da;
const polar=(x:number,z:number,r:number,h:number,a:number):V=>[x+r*Math.cos(a),h,z+r*Math.sin(a)];
// Eight triangular faces per luminous lens. They use the existing emissive
// channels only, so even a long facade needs neither sprites nor extra lights.
function lens(m:M,[x,y,z]:V,r:number,c:number,kind=1,h=r*1.21){
  const ring=S.flatMap(s=>[[x+r*s,y,z+r*s],[x-r*s,y,z+r*s]] as V[]).map(p=>m.point(p,c,kind));
  for(const sign of S){
    const tip=m.point([x,y+sign*h,z],c,kind);
    for(let i=0;i<4;i++)m.ids.push(tip,ring[i],ring[(i+1)%4]);
  }
}
function string(m:M,x:number,y:number,z:number,w:number,n:number,r:number,c:number,kind=1){
  for(let j=0;j<n;j++)lens(m,[x+w*((j+.5)/n-.5),y,z],r,c,kind);
}
function studs(m:M,x:number,z:number,y:number,r:number,n:number,q:number,c:number,kind=1,phase=Math.PI/n){
  for(let i=0;i<n;i++)lens(m,polar(x,z,r,y,phase+i*T/n),q,c,kind);
}
function strip(m:M,x:number,z:number,y:number,r:number,h:number,c:number,kind=17,n=24){
  m.lathe(x,z,[[y,r],[y+h,r]],c,kind,n);
}
export const eastLight:Record<string,[string,(m:M)=>void]>={
  'cn-beijing':['重檐雀替暖金坠珠',m=>{
    for(const s of S)string(m,0,3.761,7+3.687*s,14.9,8,.069,G);
  }],
  'cn-shanghai':['海关钟楼转角洗墙灯',m=>{
    for(const s of S)for(const t of S){
      strip(m,-5.298+s*1.571,-4.445+t*1.571,10.404,.194,.059,G,10,8);
      lens(m,[-5.298+s*1.571,10.811,-4.445+t*1.571],.084,W);
    }
  }],
  'cn-hangzhou':['塔刹八瓣金光',m=>{
    studs(m,0,0,44.862,1.233,8,.139,G);
    strip(m,0,0,44.462,1.349,.092,W,3,16);
  }],
  'cn-guangzhou':['空中轮舱倾斜星点',m=>{
    for(let i=0;i<16;i++){
      const a=T*i/16;
      lens(m,polar(0,0,3.013,46.352+.51*Math.sin(a),a),.075,i%2?P:C,17);
    }
  }],
  'cn-shenzhen':['八瓣塔冠冰蓝竖灯',m=>{
    for(let j=0;j<8;j++){
      const a=T*j/8;
      m.beam(polar(0,0,2.957,53.016,a),polar(0,0,.436,59.807,a),.031,C,17);
      lens(m,polar(0,0,2.797,53.837,a),.071,W);
    }
  }],
  'cn-chengdu':['熊猫塔观景舱金边灯圈',m=>{
    studs(m,0,0,19.434,3.447,18,.071,G,1,Math.PI/18+.142);
    strip(m,0,0,19.378,3.441,.083,P,17,32);
  }],
  'cn-chongqing':['临江木廊菱心灯',m=>{
    for(const x of [-6.705,-2.235,2.235,6.705])string(m,x,3.232,-11.24,4.195,3,.062,R);
  }],
  'cn-xian':['宝顶铜莲檐火',m=>{
    studs(m,0,0,6.308,.57,12,.034,G);
    strip(m,0,0,6.123,.669,.036,W,10,12);
  }],
  'cn-wuhan':['鹤楼琥珀檐灯',m=>{
    for(const s of S)string(m,0,8.224,s*2.89,5.746,6,.052,G);
    for(const s of S)m.box(0,8.552,s*2.893,5.781,.034,.052,G,10);
  }],
  'us-new-york':['帝国冠座分层象牙灯带',m=>{
    strip(m,0,0,35.511,.916,.104,W,17,18);
    studs(m,0,0,33.247,1.596,16,.062,G);
  }],
  'us-boston':['挑高穹顶经线脚灯',m=>{
    studs(m,0,0,3.596,1.569,14,.051,G);
    strip(m,0,0,4.527,1.042,.032,J,17,14);
  }],
  'us-chicago':['双天线琥珀警戒光',m=>{
    for(const x of [0,2.51]){
      studs(m,x,0,44.442,.683,10,.055,R,17);
      strip(m,x,0,44.311,.714,.051,W,10,10);
    }
  }],
  'us-los-angeles':['直升机坪引导灯',m=>{
    studs(m,0,0,31.196,1.845,12,.043,J,17,Math.PI/24);
    strip(m,0,0,30.958,1.885,.027,W,17);
  }],
  'us-san-francisco':['金融塔冠日落灯边',m=>{
    strip(m,0,0,32.514,2.021,.074,G,10);
    studs(m,0,0,30.091,2.169,12,.044,C,17,Math.PI/24);
  }],
  'us-seattle':['太空针碟缘冰白点灯',m=>{
    studs(m,0,0,15.227,2.667,24,.049,C,17);
    strip(m,0,0,14.417,2.192,.072,G,10);
  }],
  'gb-london':['塔楼拱顶与金尖灯',m=>{
    for(const s of S){
      string(m,0,7.396,s*.958,1.843,6,.031,G);
      for(const t of S)lens(m,[s*.888,7.589,t*.888],.04,W);
    }
  }],
  'gb-edinburgh':['钟楼石榴花芯暖灯',m=>{
    for(const s of S)for(const t of S)lens(m,[s*.529,5.413,2.08+t*.529],.054,G);
    string(m,0,5.397,2.673,1.119,4,.029,W);
  }],
  'gb-manchester':['市政厅菱窗蜂蜜光',m=>{
    for(const z of [1.017,3.191]){
      string(m,0,8.354,z,2.115,6,.057,G);
      m.box(0,8.186,z,2.148,.031,.047,W,10);
    }
  }],
  'gb-birmingham':['金厅百叶脚灯',m=>{
    studs(m,-.463,-.413,5.478,1.683,14,.043,G,1,Math.PI/28);
    strip(m,-.463,-.413,6.057,1.708,.027,G,10,22);
  }],
  'gb-liverpool':['石柱楣间琥珀嵌灯',m=>{
    for(const s of S)string(m,0,3.148,2.814*s,8.142,8,.044,W);
  }],
  'gb-glasgow':['铜顶基座暖窗与翡翠边',m=>{
    strip(m,0,-3.284,5.828,1.021,.084,J,17,12);
    studs(m,0,-3.284,6.915,.844,8,.054,W);
  }],
  'gb-oxford':['图书馆穹顶暮金环灯',m=>{
    strip(m,0,0,4.909,.69,.043,G,10,16);
    studs(m,0,0,4.453,1.742,18,.041,W);
  }],
  'gb-cambridge':['学院拱顶星灯与塔腰光',m=>{
    string(m,0,4.532,-1.798,9.61,11,.039,W);
    for(const s of S)for(const z of [-4.428,-1.906])strip(m,4.947*s,z,4.819,.233,.046,G,10,8);
  }],
  'tw-taipei':['竹节玉色流光与铜结',m=>{
    strip(m,0,0,43.58,1.541,.073,J,17,16);
    studs(m,0,0,43.65,1.534,8,.06,G);
    studs(m,0,0,45.073,.87,8,.051,C,17,Math.PI/8+.24);
  }],
  'sg-singapore':['空中泳池下缘蓝灯',m=>{
    for(const s of S)for(let i=-5;i<=5;i++){
      const x=i*2.6;
      lens(m,[x,20.855,.0058*x*x-.34+s*2.258],.083,C,17);
    }
  }],
  'my-kuala-lumpur':['双塔银白阶台光',m=>{
    for(const x of [-5.35,5.35])strip(m,x,0,35.361,1.875,.09,C,17,16);
  }],
  'my-penang':['光大天台环形落日灯',m=>{
    strip(m,0,0,24.93,1.666,.048,G,10,26);
    studs(m,0,0,24.031,1.989,13,.05,P,17,Math.PI/26);
  }],
  'my-johor-bahru':['四塔海蓝冠饰灯',m=>{
    for(const x of [-3.55,3.55])for(const z of [-2,1.2]){
      strip(m,x,z,4.123,.286,.031,C,17,8);
      lens(m,[x,4.399,z],.037,W);
    }
  }],
  'my-malacca':['红屋钟楼蜜色檐钉',m=>{
    for(const z of [-.539,.181])string(m,1.7,3.069,z,.673,5,.023,W);
    strip(m,1.7,-.18,3.248,.424,.024,G,10,8);
  }],
  'cn-huaian':['清江浦楼檐铃亮蕊',m=>{
    studs(m,0,0,4.337,1.424,8,.039,G);
    studs(m,0,0,4.693,1.424,8,.033,R,17);
  }],
  'cn-changchun':['金融塔冰蓝端头灯',m=>{
    for(const s of S){
      string(m,0,22.633,s*.862,5.68,9,.051,C,17);
      m.box(0,21.797,s*1.158,6.235,.045,.031,W,10);
    }
  }],
  'cn-changsha':['天心阁绛色缨坠',m=>{
    for(const s of S)string(m,0,6.089,1.532*s,4.897,8,.044,R);
  }],
  'cn-dalian':['卷页两端微光书签',m=>{
    for(const s of S)for(const z of [-3.517,3.517])for(const t of [.5,.785,.995]){
      lens(m,[s*t*7.42,.883+.34*t+2.86*t**4+.091*t*z,z],.048,W);
    }
  }],
  'cn-fuzhou':['白塔双层斗拱灯',m=>{
    for(const [y,r] of [[6.52,1.647],[7.55,1.476]]){
      studs(m,0,0,y-.031,r,8,.048,W);
      strip(m,0,0,y+.013,r,.025,G,10,8);
    }
  }],
  'cn-guilin':['双塔金银铃心',m=>{
    studs(m,1.4,.15,3.854,.552,8,.022,G);
    studs(m,-1.76,-1.38,3.014,.552,8,.022,C,17);
  }],
  'cn-guiyang':['双塔青蓝冠沿灯',m=>{
    for(const s of S){
      strip(m,5.22*s,0,34.369,2.681,.07,J,17,16);
      studs(m,5.22*s,0,34.408,2.645,8,.076,C,17,Math.PI/16+s*.122);
    }
  }],
  'cn-haikou':['桥塔四面红色航标',m=>{
    for(const z of [-12.6,12.6])for(const s of S){
      lens(m,[.951*s,12.375,z],.063,R,17);
      string(m,0,12.064,z+s*.112,1.937,4,.04,W);
    }
  }],
  'cn-harbin':['穹顶铜缝雪色灯珠',m=>{
    studs(m,0,0,6.78,1.244,18,.035,C,17);
    strip(m,0,0,7.267,.894,.04,G,10,18);
  }],
  'cn-hefei':['天鹅湖双侧屋脊灯',m=>{
    for(const s of S){
      string(m,0,33.997,s*2.018,4.649,9,.049,C,17);
      m.box(0,32.067,2.178*s,4.493,.047,.062,G,10);
    }
  }],
  'cn-hohhot':['山门瓦当镶金灯',m=>{
    for(const z of [-2.455,-.319]){
      string(m,.1,1.934,z,5.012,9,.034,G);
      m.box(.1,2.079,z,5.02,.023,.031,R,17);
    }
  }],
  'cn-jinan':['超然楼菱格水色灯',m=>{
    for(const s of S)string(m,0,6.176,2.044*s,4.987,6,.052,C,17);
  }],
  'cn-kunming':['金碧双坊珠光檐带',m=>{
    for(const s of S){
      string(m,s*4.15,2.526,.35,5.464,6,.062,s>0?G:J,s>0?1:17);
      m.box(s*4.15,2.664,.369,5.423,.022,.027,W,10);
    }
  }],
  'cn-lanzhou':['铁桥墩承台琥珀灯',m=>{
    for(let j=0;j<6;j++)for(const s of S)lens(m,[1.125*s,.672,-11.35+4.54*j],.046,G);
  }],
  'cn-lhasa':['红宫挑檐金盏灯',m=>{
    string(m,0,10.419,5.261,12.96,12,.069,G);
    for(const x of [-5.273,5.391])strip(m,x,2.12,13.23,.209,.041,W,10,10);
  }],
  'cn-nanchang':['朱金垂檐秋灯',m=>{
    for(const s of S){
      string(m,0,7.244,s*3.109,7.626,8,.05,R);
      m.box(0,7.518,s*3.127,7.629,.036,.055,G,10);
    }
  }],
  'cn-nanning':['绿城斜冠翠色灯阵',m=>{
    for(let i=0;i<24;i++){
      const a=i*T/24;
      lens(m,[3.146*Math.cos(a),38.833+1.21*Math.cos(a),2.614*Math.sin(a)],.055,i%2?J:G,17);
    }
  }],
  'cn-ningbo':['塔顶八向冰蓝明线',m=>{
    for(let j=0;j<8;j++)for(const s of S){
      const a=j*T/8+s*.123;
      const p=(t:number)=>polar(0,0,(4.54-.36*t-.94*t**5)*(1-.071*Math.cos(a*4)*Math.cos(t*2.1))+.093,2.5+37.96*t,a);
      m.beam(p(.926),p(1),.029,C,17);
    }
  }],
  'cn-qingdao':['风雕基座海浪星点',m=>{
    studs(m,0,0,.795,2.265,20,.045,W,1,.347);
    strip(m,0,0,.732,2.386,.031,R,17,36);
  }],
  'cn-shenyang':['大政殿八脊琉璃灯',m=>{
    studs(m,0,0,4.386,2.053,8,.063,G);
    studs(m,0,0,5.101,.936,8,.041,R,17,Math.PI/8+.138);
    strip(m,0,0,5.441,.19,.043,W,10,8);
  }],
  'cn-shijiazhuang':['世纪塔银盘环灯',m=>{
    strip(m,0,0,19.374,1.518,.078,C,17,22);
    studs(m,0,0,19.302,1.478,11,.05,W,1,Math.PI/22+.188);
  }],
  'cn-suzhou':['石桥栏柱月白灯芯',m=>{
    for(const s of S)for(let j=-3;j<=3;j++){
      const x=1.655*j;
      lens(m,[x,2.795-1.52*(x/6.62)**2,s*1.146],.036,W);
    }
  }],
  'cn-taiyuan':['双塔砖檐内侧地灯',m=>{
    for(const [x,y,r] of [[-4.4,7.65,1.041],[4.4,7.41,1.027]]){
      studs(m,x,0,y-.058,r,8,.047,G);
      strip(m,x,0,y-.014,r*1.051,.034,W,10,8);
    }
  }],
  'cn-tianjin':['摩天轮轴心冰蓝辐光',m=>{
    for(const s of S)for(let i=0;i<12;i++){
      const a=T*i/12;
      lens(m,[.364*Math.cos(a),7.91+.364*Math.sin(a),1.604*s],.026,C,17);
    }
  }],
  'cn-urumqi':['鼓座蓝金马赛克灯',m=>{
    for(let i=0;i<16;i++)lens(m,polar(0,0,1.482,7.705,(i+.5)*T/16),.044,i%2?G:J,i%2?1:17);
    strip(m,0,0,8.019,1.503,.033,W,10,20);
  }],
  'cn-xiamen':['双帆迎浪尖灯',m=>{
    for(const s of S)for(let j=0;j<10;j++){
      const a=j*T/10;
      lens(m,[s*7.45+.75*Math.cos(a),27.281-2.9*s*Math.cos(a),s*5.55+1.55*Math.sin(a)],.065,C,17);
    }
  }],
  'cn-xining':['广场银柱阶梯灯',m=>{
    for(let j=0;j<3;j++){
      const x=3.51+j*.78,z=1.43-j*.72;
      strip(m,x,z,2.916-j*.391,.15,.032,C,17,10);
      studs(m,x,z,2.799-j*.391,.153,4,.024,G);
    }
  }],
  'cn-yinchuan':['门楼漆金落穗灯',m=>{
    for(const s of S)string(m,0,2.688,-.05+s*1.127,5.593,8,.038,G);
  }],
  'cn-zhengzhou':['塔冠旋梯金光',m=>{
    for(let i=0;i<22;i++){
      const a=(i+.5)*T/22+.123;
      lens(m,polar(0,0,1.926,27.634,a),.041,G);
    }
    strip(m,0,0,28.711,.87,.036,W,10,22);
  }],
  'hk-hong-kong':['国金冠顶交错冷白灯',m=>{
    for(let i=0;i<20;i++){
      const a=T*(i*2+1)/40,u=.81,r=2.76*(1-.046*Math.cos(4*a))*(1-.14*u)+.073;
      lens(m,[r*Math.cos(a),38.28+u*(1.23+2.12*Math.abs(Math.sin(2*a))**1.55),r*.85*Math.sin(a)],.06,C,17);
    }
  }],
  'mo-macau':['塔舱伞骨灯钉',m=>{
    studs(m,0,0,23.068,1.961,14,.049,W,1,Math.PI/28);
    strip(m,0,0,23.45,.803,.039,P,17,22);
  }],
  'ae-dubai':['十二级退台金色信标',m=>{
    for(let i=0;i<12;i++){
      const a=i*T/3,r=7.32-1.61*Math.floor(i/3),w=1.54-.064*i;
      for(const s of S)lens(m,[r*Math.cos(a)+w*Math.cos(a+s*.732),13.824+4.7*i,r*Math.sin(a)+w*Math.sin(a+s*.732)],.059,G);
    }
  }],
  'ar-buenos-aires':['玫瑰宫粉色拱廊灯',m=>{
    string(m,0,3.953,2.952,1.593,7,.036,P,17);
    for(const s of S)lens(m,[s*.702,4.454,2.812],.037,W);
  }],
  'au-melbourne':['穹顶铜脊落日明珠',m=>{
    studs(m,-6.484,2.61,4.834,.348,6,.036,G);
    strip(m,-6.484,2.61,4.739,.516,.034,W,10,18);
  }],
  'au-sydney':['歌剧院双帆浅金腰线',m=>{
    for(const i of [0,4])for(const u of [-.41,.41])for(const t of [.286,.5,.714,.929]){
      const p=shellPoint(sails[i],u,t);
      p[1]+=.069;
      lens(m,p,.043,W,10);
    }
  }],
  'br-sao-paulo':['悬空展箱红架灯条',m=>{
    for(const s of S){
      string(m,0,3.213,s*1.895,7.098,7,.051,W);
      m.box(0,3.113,s*1.872,8.68,.039,.036,R,17);
    }
  }],
  'ca-toronto':['云端观景层红白灯',m=>{
    for(let i=0;i<18;i++)lens(m,polar(0,0,1.811,36.56,i*T/18),.057,i%2?W:R,17);
    strip(m,0,0,36.715,1.607,.034,W,17);
  }],
  'ca-vancouver':['码头雨廊蓝色导光',m=>{
    for(const s of S)for(let i=0;i<16;i++){
      const z=i*1.184-8.741;
      lens(m,[s*3.316,2.512,z],.046,C,17);
    }
  }],
  'ch-zurich':['双塔石盔沿线暖灯',m=>{
    for(const x of [-1.69,1.69]){
      studs(m,x,2.43,6.692,1.182,8,.035,W);
      strip(m,x,2.43,7.603,.377,.031,G,10,12);
    }
  }],
  'cl-santiago':['宫殿两翼分段檐灯',m=>{
    for(const s of S){
      string(m,3.26*s,2.863,3.143,3.24,7,.042,G);
      m.box(3.26*s,2.881,3.122,2.963,.033,.041,W,10);
    }
  }],
  'co-bogota':['广场双钟楼琥珀明窗',m=>{
    for(const x of [-1.502,4.248]){
      studs(m,x,-2.511,5.069,.693,12,.039,W,1,Math.PI/12);
      strip(m,x,-2.511,5.368,.705,.036,G,10,16);
    }
  }],
  'de-berlin':['电视塔赤道玫瑰光圈',m=>{
    strip(m,0,0,21.473,1.968,.041,P,17,20);
    studs(m,0,0,20.462,1.937,10,.043,W,1,Math.PI/20);
  }],
  'eg-cairo':['莲萼金点与碧色光环',m=>{
    studs(m,0,0,16.816,1.266,14,.034,G);
    strip(m,0,0,17.157,.898,.04,J,17,14);
  }],
  'es-barcelona':['尖塔彩瓷灯蕊',m=>{
    for(let i=0;i<8;i++)lens(m,polar(0,0,.56,13.465,(i+.5)*T/8),.048,[R,G,J,C][i%4],17);
    strip(m,0,0,13.204,.642,.053,G,10,12);
  }],
  'es-madrid':['王宫石托蜡光',m=>{
    for(const s of S)string(m,s*3.073,3.134,6.091,3.557,6,.043,W);
  }],
  'fi-helsinki':['铜绿穹顶冰金双环',m=>{
    studs(m,0,-1.6,6.212,1.442,18,.043,C,17);
    strip(m,0,-1.6,6.901,.579,.042,G,10,16);
  }],
  'fr-paris':['铁塔顶层交叉灯结',m=>{
    for(const s of S){
      string(m,0,28.845,s*1.049,1.869,7,.028,G);
      m.box(0,28.962,s*1.019,2.015,.026,.047,W,10);
    }
  }],
  'gh-accra':['黑星门古金檐下灯',m=>{
    for(const s of S)string(m,0,2.33,.831*s,4.769,11,.043,G);
  }],
  'id-jakarta':['金焰杯托四面光边',m=>{
    for(const s of S){
      string(m,0,11.639,1.12*s,2.25,11,.027,G);
      m.box(s*1.1,11.617,0,.045,.027,2.18,W,10);
    }
  }],
};
