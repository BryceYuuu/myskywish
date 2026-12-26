import {shellPoint,sails} from '../landmarks/harbour-lights';
import type {DistrictModel as M,V} from '../landmarks/district-kit';

const T=Math.PI*2,S=[-1,1],C=0xf3d6a4,G=0xe1a752,W=0x883d2e,J=0x2e716f,A=0xc0d4db,B=0x496475;
const pt=(x:number,y:number,z:number,r:number,a:number):V=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];

// Open spandrels between neighbouring posts. The end points are on the local
// building facade. Set rise negative for a hanging fret below the eave.
function fret(m:M,x:number,y:number,z:number,w:number,rise:number,n:number,c:number,style:'arch'|'diamond'|'peak'|'drop'='arch'){
  const point=(u:number,v:number):V=>[x+(u/n-.5)*w,y+v*rise,z],r=Math.min(.064,Math.abs(rise)*.092);
  m.beam(point(0,0),point(n,0),r*1.55,c);
  for(let i=0;i<n;i++){
    const a=point(i,0),b=point(i+1,0),h=point(i+.5,1);
    if(style==='arch'){
      const l=point(i+.18,.769),d=point(i+.82,.769);
      m.beam(a,l,r,c);m.beam(l,h,r,c);m.beam(h,d,r,c);m.beam(d,b,r,c);
    }else if(style==='diamond'){
      const u=point(i,.5),v=point(i+1,.5),t=point(i+.5,0);
      for(const end of [h,t]){m.beam(u,end,r,c);m.beam(end,v,r,c)}
    }else{
      m.beam(a,h,r,c);m.beam(b,h,r,c);
      if(style==='drop')m.beam(point(i+.5,.25),point(i+.5,1.42),r*1.6,G,0,r*.55);
    }
  }
}
// Ribs between measured horizontal sections. Half a bay rotation distinguishes
// the original octagonal lathes from the angle-zero steel lattice profiles.
function ribs(m:M,x:number,z:number,y:number,r:number,h:number,q:number,n:number,c:number,twist=0,phase=Math.PI/n){
  const width=Math.min(.092,.024*Math.max(r,q));
  for(let i=0;i<n;i++){
    const a=T*i/n+phase,top=pt(x,y+h,z,q,a+twist);
    m.beam(pt(x,y,z,r,a),top,width,c,0,width*.72);
  }
}
function rim(m:M,x:number,z:number,y:number,r:number,h:number,n:number,c:number){
  m.lathe(x,z,[[y,r*.962],[y+.24*h,r*1.031],[y+.76*h,r*1.031],[y+h,r*.962]],c,0,n);
}
function pins(m:M,x:number,z:number,y:number,r:number,h:number,n:number,c:number,phase=Math.PI/n){
  for(let k=0;k<n;k++){
    const [u,,v]=pt(x,0,z,r,k*T/n+phase),w=Math.min(.138,.181*h);
    m.lathe(u,v,[[y,w],[y+h*.29,w*1.09],[y+h*.49,w*.745],[y+h,.003]],c,0,5);
  }
}
function head(m:M,x:number,y:number,z:number,r:number,h:number,c:number){
  m.lathe(x,z,[[y,r*.77],[y+.15*h,r],[y+h*.45,r*.65],[y+h*.52,r*.93],[y+h*.85,r*.26],[y+h,.008]],c,0,8);
}
export const eastStone:Record<string,[string,(m:M)=>void]>={
  'cn-beijing':['太和殿重檐鎏金雀替',m=>{
    for(const s of S)fret(m,0,4.552,7+s*3.681,14.9,-.56,8,G,'drop');
  }],
  'cn-shanghai':['海关钟楼转角石花瓶',m=>{
    for(const a of S)for(const b of S)head(m,-5.298+a*1.571,10.06,-4.445+b*1.571,.197,.784,C);
  }],
  'cn-hangzhou':['雷峰塔铜刹莲瓣座',m=>{
    rim(m,0,0,44.11,1.287,.676,16,G);
    pins(m,0,0,44.44,1.213,1.047,8,G);
  }],
  'cn-guangzhou':['摩天轮座舱顶冠扣',m=>{
    for(let i=0;i<16;i++){
      const a=T*i/16;
      m.lathe(3*Math.cos(a),3*Math.sin(a),[[46.186+.51*Math.sin(a),.294],[46.291+.51*Math.sin(a),.236],[46.355+.51*Math.sin(a),.017]],A,0,6);
    }
  }],
  'cn-shenzhen':['平安塔尖八瓣折脊',m=>{
    ribs(m,0,0,53,2.6,6.77,.376,8,A);
    pins(m,0,0,52.92,2.79,.931,8,B,0);
  }],
  'cn-chengdu':['电视塔观景层扇面托架',m=>{
    for(const sign of S)ribs(m,0,0,18.298,1.21,1.106,3.435,18,sign===1?A:G,sign*.142);
  }],
  'cn-chongqing':['洪崖洞临江廊菱花挂落',m=>{
    for(const x of [-6.705,-2.235,2.235,6.705])fret(m,x,3.379,-11.22,4.195,-.343,3,G,'diamond');
  }],
  'cn-xian':['钟楼宝顶仰莲铜瓣',m=>{
    rim(m,0,0,6.084,.633,.177,12,G);
    pins(m,0,0,6.168,.564,.391,12,G);
  }],
  'cn-wuhan':['黄鹤楼五层飞檐云牙',m=>{
    for(const z of [-2.883,2.883])fret(m,0,8.554,z,5.746,-.321,6,G,'arch');
  }],
  'us-new-york':['帝国大厦天线基座竖鳍',m=>{
    ribs(m,0,0,33.205,1.568,2.42,.873,16,A);
    rim(m,0,0,35.463,.878,.189,18,B);
  }],
  'us-boston':['昆西市场圆顶铜经线',m=>{
    ribs(m,0,0,3.54,1.551,.569,1.354,14,J);
    ribs(m,0,0,4.109,1.354,.412,.986,14,J);
    rim(m,0,0,4.502,.998,.079,14,G);
  }],
  'us-chicago':['威利斯双天线检修筒',m=>{
    for(const x of [0,2.51]){
      rim(m,x,0,44.195,.68,.273,10,B);
      ribs(m,x,0,44.3,.661,1.137,.206,10,A,.21);
    }
  }],
  'us-los-angeles':['银行塔直升机坪护边',m=>{
    rim(m,0,0,30.895,1.805,.142,24,A);
    ribs(m,0,0,30.962,1.805,.204,1.844,24,B);
    m.lathe(0,0,[[31.141,1.844],[31.187,1.844]],A,0,24);
  }],
  'us-san-francisco':['金融塔冠收分银翼',m=>{
    ribs(m,0,0,30.06,2.139,2.542,1.947,24,A,.04);
    rim(m,0,0,32.471,1.944,.149,24,B);
  }],
  'us-seattle':['太空针飞碟外挑肋架',m=>{
    for(const sign of S)ribs(m,0,0,14.405,2.149,.84,2.609,18,A,.112*sign);
    m.lathe(0,0,[[15.195,2.631],[15.276,2.631]],B,0,24);
  }],
  'gb-london':['钟塔尖拱窗棂与角尖',m=>{
    for(const z of [-.958,.958])fret(m,0,7.087,z,1.843,.31,6,G,'peak');
    for(const s of S)for(const t of S)m.lathe(s*.888,t*.888,[[7.04,.085],[7.229,.111],[7.628,.006]],C,0,6);
  }],
  'gb-edinburgh':['巴尔莫勒钟楼石榴花饰',m=>{
    for(const s of S)for(const t of S)head(m,s*.529,5.224,2.08+t*.529,.086,.317,C);
    fret(m,0,5.236,2.667,1.119,.169,4,G,'peak');
  }],
  'gb-manchester':['市政厅塔身十字镂栏',m=>{
    for(const z of [1.024,3.182])fret(m,0,8.197,z,2.115,.316,6,C,'diamond');
  }],
  'gb-birmingham':['图书馆金色百叶圆厅',m=>{
    ribs(m,-.463,-.413,5.421,1.65,.672,1.65,28,G,-.119);
    rim(m,-.463,-.413,6.04,1.635,.067,22,B);
  }],
  'gb-liverpool':['圣乔治大厅檐下齿饰',m=>{
    for(const s of S)for(let i=-8;i<=8;i++)m.box(i*.509,3.073,s*2.727,.204,.149,.179,C);
  }],
  'gb-glasgow':['市议厅主塔铜顶束柱',m=>{
    ribs(m,0,-3.284,5.714,.994,1.254,.864,12,C);
    pins(m,0,-3.284,6.87,.799,.312,8,J);
  }],
  'gb-oxford':['拉德克利夫穹顶压条',m=>{
    ribs(m,0,0,4.446,1.705,.33,1.031,18,A);
    ribs(m,0,0,4.776,1.031,.127,.648,18,A);
    rim(m,0,0,4.872,.661,.119,16,G);
  }],
  'gb-cambridge':['国王学院四角尖塔束腰',m=>{
    for(const s of S)for(const z of [-4.428,-1.906])rim(m,s*4.947,z,4.773,.219,.149,8,C);
    fret(m,0,4.208,-1.816,9.61,.349,11,C,'peak');
  }],
  'tw-taipei':['竹节塔冠八向青铜榫',m=>{
    rim(m,0,0,43.54,1.48,.158,16,J);
    for(const sign of S)ribs(m,0,0,43.616,1.504,1.436,.846,8,sign>0?J:G,sign*.24);
  }],
  'sg-singapore':['金沙空中花园挑檐鳃板',m=>{
    for(const s of S)for(let j=-5;j<=5;j++){
      const x=j*2.6,z=.0058*x*x-.34;
      m.beam([x,19.937,z+s*.776],[x,20.883,z+s*2.257],.074,A,0,.047);
      m.beam([x,20.466,z+s*1.417],[x+.536,20.868,z+s*2.192],.05,B);
    }
  }],
  'my-kuala-lumpur':['双子塔阶台收口托齿',m=>{
    for(const x of [-5.35,5.35]){
      rim(m,x,0,35.333,1.801,.125,16,A);
      ribs(m,x,0,34.602,2.217,.771,1.801,16,A,.103);
    }
  }],
  'my-penang':['光大圆台天际廊格栅',m=>{
    ribs(m,0,0,24,1.946,.91,1.598,26,B,-.084);
    rim(m,0,0,24.895,1.596,.142,26,C);
  }],
  'my-johor-bahru':['海峡礼拜堂四塔拱冠',m=>{
    for(const x of [-3.55,3.55])for(const z of [-2,1.2]){
      ribs(m,x,z,3.798,.573,.357,.249,8,C);
      m.lathe(x,z,[[4.118,.272],[4.157,.272],[4.18,.206]],G,0,8);
    }
  }],
  'my-malacca':['红屋钟楼天沟花檐',m=>{
    for(const z of [-.532,.172])fret(m,1.7,3.206,z,.673,-.129,5,C);
    rim(m,1.7,-.18,3.206,.403,.068,8,C);
  }],
  'cn-huaian':['清江浦楼八角檐坠',m=>{
    for(let i=0;i<8;i++){
      const [x,,z]=pt(0,0,0,1.424,(i+.5)*T/8);
      m.beam([x,4.716,z],[x,4.427,z],.018,G);
      m.lathe(x,z,[[4.495,.017],[4.438,.062],[4.379,.071],[4.346,.101]],G,0,6);
    }
  }],
  'cn-changchun':['金融中心顶层翼型肋',m=>{
    for(const s of S)for(let j=-8;j<=8;j++){
      const x=j*.351;
      m.beam([x,21.747,s*1.131],[x*.899,22.615,.855*s],.039,A);
    }
  }],
  'cn-changsha':['天心阁二重檐如意挂落',m=>{
    for(const s of S)fret(m,0,6.436,s*1.516,4.897,-.244,8,G,'drop');
  }],
  'cn-dalian':['星海书卷青铜页边花线',m=>{
    for(const s of S)for(const z of [-3.517,3.517]){
      const p=(t:number):V=>[s*t*7.42,.867+.34*t+2.86*t**4+.091*t*z,z];
      for(let j=0;j<14;j++)m.beam(p(j/14),p((j+1)/14),.035,J);
    }
  }],
  'cn-fuzhou':['白塔七层飞檐托木',m=>{
    for(const [y,r] of [[6.52,1.647],[7.55,1.476]]){
      ribs(m,0,0,y-.17,r*.711,.192,r,8,C);
      m.lathe(0,0,[[y-.039,r],[y+.013,r]],B,0,8);
    }
  }],
  'cn-guilin':['日月双塔错层檐铃',m=>{
    for(const [x,z,y,r,c] of [[1.4,.15,4.01,.552,G],[-1.76,-1.38,3.17,.552,A]]){
      for(let k=0;k<8;k++){
        const [px,,pz]=pt(x,y,z,r,(k+.5)*T/8);
        m.beam([px,y+.069,pz],[px,y-.123,pz],.009,c);
        m.lathe(px,pz,[[y-.075,.011],[y-.113,.036],[y-.154,.051]],c,0,5);
      }
    }
  }],
  'cn-guiyang':['花果园双塔翠蓝冠边',m=>{
    for(const s of S){
      const x=s*5.22;
      ribs(m,x,0,29.52,3.185,4.89,2.63,16,A,s*.122);
      m.lathe(x,0,[[34.349,2.657],[34.432,2.657]],B,0,16);
    }
  }],
  'cn-haikou':['世纪桥主塔顶帽楔齿',m=>{
    for(const z of [-12.6,12.6])for(const s of S){
      fret(m,0,12.254,z+s*.095,1.937,-.192,4,C,'peak');
      m.box(0,12.313,z+s*.082,2.044,.06,.09,A);
    }
  }],
  'cn-harbin':['索菲亚穹顶铜瓦分瓣',m=>{
    ribs(m,0,0,6.298,1.347,.48,1.224,18,J);
    ribs(m,0,0,6.778,1.224,.499,.848,18,J);
    rim(m,0,0,7.241,.848,.091,18,G);
  }],
  'cn-hefei':['湖畔高楼屋顶双折框',m=>{
    for(const s of S)for(let j=-4;j<=4;j++){
      const x=.558*j;
      m.beam([x,32.016,2.156*s],[x*.924,33.995,2.009*s],.052,A);
      m.beam([x,32.016,2.156*s],[x*1.15,30.017,2.452*s],.045,B);
    }
  }],
  'cn-hohhot':['大召山门鎏金滴水瓦',m=>{
    for(const z of [-2.438,-.342])fret(m,.1,2.097,z,5.012,-.164,9,G,'peak');
  }],
  'cn-jinan':['超然楼回纹檐枋',m=>{
    for(const s of S)fret(m,0,6.306,2.039*s,4.987,-.246,6,J,'diamond');
  }],
  'cn-kunming':['金马碧鸡坊横梁团花',m=>{
    for(const s of S){
      fret(m,s*4.15,2.399,.328,5.464,.255,6,s>0?G:J,'diamond');
      m.box(s*4.15,2.645,.299,5.523,.057,.105,G);
    }
  }],
  'cn-lanzhou':['中山桥桥墩铜铆压板',m=>{
    for(let j=0;j<6;j++)for(const s of S){
      const z=-11.35+j*4.54;
      m.box(1.023*s,.641,z,.202,.063,.624,B);
      for(const end of S)m.lathe(1.073*s,z+.199*end,[[.695,.043],[.728,.046],[.761,.004]],G,0,3);
    }
  }],
  'cn-lhasa':['红宫金顶宝幢束腰',m=>{
    fret(m,0,10.671,5.231,12.96,-.253,12,G,'peak');
    for(const x of [-5.273,5.391])rim(m,x,2.12,13.207,.194,.126,10,G);
  }],
  'cn-nanchang':['滕王阁上层叠涩斗牙',m=>{
    for(const s of S)fret(m,0,7.523,3.098*s,7.626,-.284,8,G,'peak');
  }],
  'cn-nanning':['斜切冠顶双曲侧梁',m=>{
    for(let j=0;j<24;j++){
      const a=T*j/24;
      m.beam([3.31*Math.cos(a),36.688+.827*Math.cos(a),2.738*Math.sin(a)],[3.109*Math.cos(a),38.849+1.21*Math.cos(a),2.581*Math.sin(a)],.043,A);
    }
  }],
  'cn-ningbo':['东部云顶倒角竖梃',m=>{
    for(let i=0;i<8;i++)for(const sign of S){
      const a=i*T/8+.123*sign;
      const p=(t:number):V=>{
        const r=(4.54-.36*t-.94*t**5)*(1-.071*Math.cos(a*4)*Math.cos(t*2.1))+.045;
        return [r*Math.cos(a),2.5+37.96*t,r*Math.sin(a)];
      };
      m.beam(p(.84),p(.926),.039,A);
      m.beam(p(.926),p(1),.039,A);
    }
  }],
  'cn-qingdao':['风雕基座旋叶铜镶嵌',m=>{
    for(let j=0;j<20;j++){
      const a=T*j/20;
      m.beam(pt(0,.788,0,1.067,a),pt(0,.788,0,2.269,a+.347),.043,G,0,.014);
      m.beam(pt(0,.788,0,1.426,a+.125),pt(0,.788,0,2.265,a+.206),.028,W,0,.008);
    }
  }],
  'cn-shenyang':['大政殿八脊铜挑梁',m=>{
    for(const s of S)ribs(m,0,0,4.397,2.037,.698,.926,8,G,.138*s);
    rim(m,0,0,5.383,.179,.152,8,G);
  }],
  'cn-shijiazhuang':['世纪塔观光舱弧形托座',m=>{
    ribs(m,0,0,18.81,.753,.492,1.464,22,A,.188);
    rim(m,0,0,19.343,1.442,.153,22,B);
  }],
  'cn-suzhou':['平江石桥云头望柱',m=>{
    for(const s of S)for(let j=-3;j<=3;j++){
      const x=1.655*j,y=2.26-1.52*(x/6.62)**2;
      m.lathe(x,s*1.075,[[y+.429,.077],[y+.492,.096],[y+.553,.076],[y+.599,.021]],C,0,5);
    }
  }],
  'cn-taiyuan':['永祚双塔八角砖枭线',m=>{
    for(const [x,y,r] of [[-4.4,7.65,1.041],[4.4,7.41,1.027]]){
      rim(m,x,0,y-.037,r,.084,8,C);
      ribs(m,x,0,y-.204,r*.7,.18,r,8,B);
    }
  }],
  'cn-tianjin':['摩天轮轴承辐片',m=>{
    for(const s of S)for(let i=0;i<18;i++){
      const a=i*T/18;
      m.beam([.319*Math.cos(a),7.91+.319*Math.sin(a),1.61*s],[.402*Math.cos(a+.148),7.91+.402*Math.sin(a+.148),1.546*s],.026,G);
    }
  }],
  'cn-urumqi':['巴扎塔楼鼓座铜窗框',m=>{
    for(const s of S)ribs(m,0,0,7.42,1.443,.596,1.443,16,s===1?G:J,.187*s);
    rim(m,0,0,7.974,1.442,.108,20,C);
  }],
  'cn-xiamen':['双帆楼弧线压顶',m=>{
    for(const s of S){
      const p=(a:number):V=>[s*7.45+.75*Math.cos(a),27.258-2.9*s*Math.cos(a),s*5.55+1.55*Math.sin(a)];
      for(let j=0;j<24;j++)m.beam(p(j*T/24),p((j+1)*T/24),.047,A);
    }
  }],
  'cn-xining':['湟水广场三柱银饰圈',m=>{
    for(let j=0;j<3;j++){
      const x=3.51+j*.78,z=1.43-j*.72;
      rim(m,x,z,2.889-j*.391,.139,.085,10,J);
      rim(m,x,z,2.774-j*.391,.142,.052,10,G);
    }
  }],
  'cn-yinchuan':['南薰门朱檐金叶挑枋',m=>{
    for(const s of S)fret(m,0,3.066,-.05+s*1.114,5.593,-.262,8,G,'drop');
  }],
  'cn-zhengzhou':['如意湖塔冠金色螺肋',m=>{
    ribs(m,0,0,26.645,2.117,.983,1.896,22,G,.123);
    ribs(m,0,0,27.628,1.896,1.118,.76,22,G,.146,Math.PI/22+.123);
  }],
  'hk-hong-kong':['国金二期云冠蝶形窗棂',m=>{
    const top=(i:number,u:number):V=>{
      const a=i*T/40,r=2.76*(1-.046*Math.cos(4*a))*(1-.14*u)+.052;
      return [r*Math.cos(a),38.28+u*(1.23+2.12*Math.abs(Math.sin(2*a))**1.55),r*.85*Math.sin(a)];
    };
    for(let i=0;i<40;i++)m.beam(top(i,.24),top(i+1,.81),.035,A);
  }],
  'mo-macau':['观光塔上盖金属伞骨',m=>{
    ribs(m,0,0,23.053,1.922,.402,.732,28,A);
    rim(m,0,0,23.424,.769,.1,22,B);
  }],
  'ae-dubai':['哈利法三翼梯田弧栏',m=>{
    for(let i=0;i<12;i++){
      const a=i*T/3,r=7.32-1.61*Math.floor(i/3),w=1.54-.064*i;
      const edge=(j:number,y:number):V=>[r*Math.cos(a)+w*Math.cos(a+(j/12-.5)*Math.PI),13.7+4.7*i+y,r*Math.sin(a)+w*Math.sin(a+(j/12-.5)*Math.PI)];
      m.surface([[-.046,.106].map(y=>edge(0,y)),...Array.from({length:12},(_,j)=>[edge(j+1,-.046),edge(j+1,.106)])],A,0,false);
    }
  }],
  'ar-buenos-aires':['玫瑰宫圆顶雕花檐',m=>{
    fret(m,0,4.201,2.937,1.593,-.251,7,C);
    for(const s of S)head(m,.702*s,4.193,2.812,.064,.287,G);
  }],
  'au-melbourne':['弗林德斯站穹顶竖缝',m=>{
    ribs(m,-6.484,2.61,4.094,1.288,.64,.473,18,J);
    rim(m,-6.484,2.61,4.694,.489,.113,18,G);
    pins(m,-6.484,2.61,4.754,.349,.163,6,C);
  }],
  'au-sydney':['歌剧院主帆瓷片拼缝',m=>{
    for(const i of [0,4]){
      const v=(u:number,t:number)=>{
        const p=shellPoint(sails[i],u,t);
        p[1]+=.047;
        return p;
      };
      for(const u of [-.41,.41])for(let j=0;j<14;j++)m.beam(v(u,j/14),v(u,(j+1)/14),.025,C);
    }
  }],
  'br-sao-paulo':['艺术馆红桁架钢索夹具',m=>{
    for(const s of S)for(let i=-3;i<=3;i++){
      const x=i*1.014;
      m.box(x,3.06,s*1.669,.112,.444,.437,W);
      m.beam([x,3.128,s*1.664],[x,2.858,s*1.396],.047,A);
    }
  }],
  'ca-toronto':['加拿大塔观光层翼片',m=>{
    ribs(m,0,0,36.144,2.096,.418,1.778,24,A);
    ribs(m,0,0,36.562,1.778,.203,1.496,24,A);
  }],
  'ca-vancouver':['加拿大广场码头斜撑',m=>{
    for(const s of S)for(let i=0;i<18;i++){
      const z=i*1.054-9.18;
      m.beam([2.877*s,1.617,z],[3.238*s,2.465,z+.439],.04,A);
    }
  }],
  'ch-zurich':['双钟楼盔顶石肋',m=>{
    for(const x of [-1.69,1.69]){
      ribs(m,x,2.43,6.692,1.149,.933,.324,12,A);
      rim(m,x,2.43,7.567,.357,.099,12,G);
    }
  }],
  'cl-santiago':['拉莫内达宫前翼檐托',m=>{
    for(const s of S)for(let j=0;j<7;j++){
      const x=s*(1.871+.463*j);
      m.beam([x,2.604,2.876],[x,2.881,3.061],.054,C);
      m.box(x,2.791,2.984,.143,.09,.284,C);
    }
  }],
  'co-bogota':['教堂钟楼拱脚短柱',m=>{
    for(const x of [-1.502,4.248]){
      ribs(m,x,-2.511,4.687,.672,.7,.672,12,C);
      m.lathe(x,-2.511,[[5.339,.685],[5.404,.685]],G,0,16);
    }
  }],
  'de-berlin':['电视塔球舱菱面拼接',m=>{
    for(const s of S)ribs(m,0,0,20.466,1.894,1.015,1.891,20,s>0?B:A,s*.151);
    rim(m,0,0,21.451,1.891,.075,20,A);
  }],
  'eg-cairo':['开罗塔盛放莲萼',m=>{
    for(const s of S)ribs(m,0,0,16.205,1.265,.596,1.248,14,s>0?G:C,.216*s);
    ribs(m,0,0,16.801,1.248,.377,.841,14,C);
  }],
  'es-barcelona':['圣家堂尖塔彩陶果冠',m=>{
    rim(m,0,0,13.173,.606,.136,12,C);
    pins(m,0,0,13.286,.556,.371,8,G);
    pins(m,0,0,13.282,.499,.284,4,J,0);
  }],
  'es-madrid':['王宫前檐石雕双涡卷',m=>{
    for(const s of S)fret(m,s*3.073,3.382,6.079,3.557,-.228,6,C);
  }],
  'fi-helsinki':['大教堂铜绿穹丘分肋',m=>{
    ribs(m,0,-1.6,5.235,1.748,.962,1.415,18,J);
    ribs(m,0,-1.6,6.197,1.415,.694,.531,18,J);
    rim(m,0,-1.6,6.869,.547,.115,16,G);
  }],
  'fr-paris':['铁塔顶层十字风撑',m=>{
    for(const s of S)for(let j=-3;j<=3;j++){
      const x=j*.267;
      for(const t of S)m.beam([x-.131*t,28.754,s*1.012],[x+.131*t,28.944,s*1.012],.019,W);
    }
    for(const t of S)m.box(0,28.937,t*1.01,2.029,.041,.048,G);
  }],
  'gh-accra':['黑星门楣锯齿嵌饰',m=>{
    for(const s of S)fret(m,0,2.551,.815*s,4.769,-.204,12,G,'peak');
  }],
  'id-jakarta':['纪念碑杯形台垫肩肋',m=>{
    for(const s of S)for(let j=-5;j<=5;j++){
      const x=j*.207;
      m.beam([x*.389,11.147,.417*s],[x,11.636,1.091*s],.023,C);
      m.beam([.417*s,11.147,x*.389],[1.091*s,11.636,x],.023,C);
    }
  }],
};
