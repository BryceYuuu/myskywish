import {parasol} from '../landmarks/civic-squares';
import {aquariumEdge} from '../landmarks/city-quays';
import {archStation,crescentPoint} from '../landmarks/city-lanes';
import {type DistrictModel, type V, signs,tau,ivory,slate,wood} from '../landmarks/district-kit';

type Details=Record<string,[string,(m:DistrictModel)=>void]>;
const jade=0x27877f, lapis=0x265983, brass=0xc8994d, copper=0x51817b, rust=0xb05b42;
type XY=[number,number];

// These profiles follow the architects' local x/y coordinates, before district yaw.
function seam(m:DistrictModel,z:number,r:number,c:number,...path:XY[]){
  for(let j=1;j<path.length;j++)m.beam([...path[j-1],z],[...path[j],z],r,c,19);
}
function petals(m:DistrictModel,x:number,y:number,z:number,r:number,n:number,c:number){
  for(let i=0;i<n;i++){
    const a=tau*i/n;
    const p=(u:number,w:number,d:number):V=>[x+r*(u*Math.cos(a)-w*Math.sin(a)),y+r*(u*Math.sin(a)+w*Math.cos(a)),z+d*r];
    const row=[p(.02,0,0),p(.57,1.08/n,0),p(1,0,0),p(.57,-1.08/n,0)];
    const ink=i%2?c:brass;
    const tip=m.point(p(.53,0,.18),ink,19), corners=row.map(v=>m.point(v,ink,19));
    for(let j=0;j<4;j++)m.ids.push(corners[j],corners[(j+1)%4],tip);
  }
  m.orb(x,y,z+.07*r,.16*r,.16*r,brass,19,5,2);
}
function dentils(m:DistrictModel,x:number,y:number,z:number,w:number,n:number,h:number,c=ivory){
  m.box(x,y+h,z,w+.035,h*.37,h*.92,c,14);
  for(let i=0;i<n;i++)m.box(x+w*((i+.5)/n-.5),y,z,.54*w/n,h,1.14*h,c,14);
}
function gallery(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,n:number,c:number){
  for(const t of [.05,.93])m.box(x,y+t*h,z,w,.095*h,.26*h,c,19);
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    m.box(u,y,z,h*.093,h,h*.11,c,19);
    if(i<n)m.beam([u,y+(i%2?.91:.11)*h,z],[u+w/n,y+(i%2?.11:.91)*h,z],.041*h,c,19);
  }
}
function crown(m:DistrictModel,x:number,z:number,y:number,r:number,h:number,n:number,c:number){
  m.lathe(x,z,[[y,r],[y+h*.11,r]],c,19,n);
  for(let j=0;j<n;j++){
    const a=(j+.5)*tau/n;
    const p=(a:number,h:number):V=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
    m.beam(p(a,0),p(a+Math.PI/n,h),.049*h,c,19);
    m.beam(p(a+Math.PI/n,h),p(a+tau/n,0),.049*h,c,19);
  }
}
function ridge(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,c:number){
  m.box(x,y,z,w,h*.19,h*.25,c,19);
  for(const d of signs){
    const u=x+d*w/2;
    seam(m,z,.085*h,c,[u-d*h,y+.095*h],[u,y+h*.23],[u+d*h*.44,y+h*.77],[u+d*h*.12,y+h]);
    seam(m,z,.051*h,brass,[u-d*h*.86,y+.13*h],[u-d*h*.36,y+.68*h],[u+d*h*.15,y+.59*h]);
    m.orb(u-d*h*.35,y+h*.72,z,h*.127,h*.137,brass,19,5,2);
  }
}
function arch(m:DistrictModel,x:number,y:number,z:number,w:number,h:number,r:number,c:number){
  const path:XY[]=Array.from({length:13},(_,i)=>[x-w*Math.cos(Math.PI*i/12),y+h*Math.sin(Math.PI*i/12)]);
  seam(m,z,r,c,...path);
  for(const d of signs)m.box(x+d*w,y-r,z,3*r,1.48*r,3*r,c);
  m.box(x,y+h-r*1.8,z,2.16*r,r*3.17,3*r,c);
}

export const westStone:Details={
  'tw-hualien':['松园二楼交叉栏',m=>{
    gallery(m,0,1.456,.527,7.756,.296,18,wood);
  }],
  'ru-moscow':['剧院古典檐齿与桂叶',m=>{
    dentils(m,0,3.245,5.182,5.93,21,.084);
    for(const d of signs)for(let j=0;j<6;j++){
      const x=d*(.38+j*.214),y=3.75-j*.037;
      m.beam([x,y,5.237],[x+d*.19,y+.124,5.292],.051,copper,19,.008);
    }
  }],
  'ru-saint-petersburg':['滴血教堂鼓座珐琅菱',m=>{
    crown(m,0,3.27,3.356,1.024,.239,16,brass);
  }],
  'uz-samarkand':['中门双星釉砖',m=>{
    for(const d of signs){
      petals(m,d*1.276,4.36,.174,.37,8,lapis);
      m.box(d*1.681,.25,.176,.066,4.54,.062,brass,19);
    }
    dentils(m,0,4.717,.195,3.41,12,.064,jade);
  }],
  'ma-marrakesh':['宣礼塔菱形砖带',m=>{
    for(let i=-3;i<=3;i++){
      const u=2.473+.232*i;
      seam(m,3.301,.023,jade,[u,5.225],[u+.118,5.422],[u,5.619],[u-.118,5.422],[u,5.225]);
    }
    for(const h of [5.197,5.635])m.box(2.473,h,3.295,1.824,.048,.073,ivory);
  }],
  'br-rio-de-janeiro':['拉帕电车分节百叶',m=>{
    for(const d of signs){
      for(let i=0;i<9;i++)m.box(1.38+(i-4)*.241,3.031,d*.404,.178,.124,.019,wood);
      m.box(1.38,3.191,d*.406,2.488,.028,.026,ivory);
      m.beam([1.38,4.183,0],[1.38+d*.326,4.222,-.211],.019,slate);
    }
    m.box(1.38,4.208,-.21,.692,.032,.052,slate);
  }],
  'cu-havana':['国会大厦燕尾山花',m=>{
    petals(m,0,4.426,3.911,.322,12,ivory);
    for(const d of signs)for(let i=0;i<8;i++){
      const u=d*(.47+i*.218);
      m.beam([u,4.163,3.908],[u+d*.21,4.488-.042*i,3.919],.082,ivory,14,.016);
    }
    dentils(m,0,3.913,3.862,5.93,14,.07);
  }],
  'ca-montreal':['双塔尖拱石筋',m=>{
    for(const d of signs){
      const x=2.37*d;
      seam(m,3.738,.04,ivory,[x-.629,2.671],[x-.629,3.506],[x-.411,3.916],[x,4.115],[x+.411,3.916],[x+.629,3.506],[x+.629,2.671]);
      petals(m,x,4.336,3.694,.167,5,copper);
      dentils(m,x,6.281,3.79,1.68,7,.06);
    }
  }],
  'au-perth':['天鹅钟塔悬钟组',m=>{
    for(let i=-2;i<=2;i++){
      const x=i*.303,h=2.968-Math.abs(i)*.358,z=1.319+Math.abs(i)*.113;
      m.lathe(x,z,[[h,.146],[h+.039,.132],[h+.124,.085],[h+.238,.078],[h+.273,0]],brass,19,8);
      m.beam([x,h+.224,z],[x,h+.483,z-.368],.013,slate);
    }
  }],
  'mn-ulaanbaatar':['蓝穹下的日轮浮雕',m=>{
    petals(m,0,3.694,.805,.284,12,brass);
    for(const d of signs)for(let j=0;j<3;j++)
      seam(m,.821,.019,lapis,[d*(.37+j*.403),3.589],[d*(.543+j*.403),3.82-.049*j],[d*(.695+j*.403),3.589]);
    dentils(m,0,3.195,.718,5.96,15,.085);
  }],
  'kz-almaty':['钟楼彩木山墙',m=>{
    for(const d of signs){
      const u=d*1.74;
      seam(m,.617,.028,rust,[u-.367,2.329],[u,2.669],[u+.367,2.329]);
      petals(m,u,2.407,.61,.14,6,jade);
    }
    gallery(m,0,2.159,1.75,1.028,.255,8,wood);
  }],
  'lk-colombo':['莲花塔瓣脊金线',m=>{
    for(let j=0;j<15;j++){
      const a=tau*j/15;
      const p=(u:number):V=>{const r=1.088+2.18*Math.sin(u*2.46);return [r*Math.cos(a),20.8+6.2*u,r*Math.sin(a)]};
      for(let k=0;k<3;k++)m.beam(p(k/3),p((k+1)/3),.041,brass,19);
    }
  }],
  'mv-male':['金顶拱廊月纹',m=>{
    for(let i=-2;i<=2;i++){
      const x=-.63+i*.956;
      seam(m,1.156,.027,brass,[x-.404,1.251],[x-.213,1.476],[x,1.559],[x+.213,1.476],[x+.404,1.251]);
    }
    dentils(m,-.63,1.625,1.187,4.848,15,.062,jade);
  }],
  'cn-foshan':['祖庙陶脊云勾',m=>{
    for(const d of signs)for(let j=1;j<6;j++){
      const x=d*j*.681;
      seam(m,.143,.048,jade,[x-d*.27,4.811],[x,5.064],[x+d*.185,4.961],[x+d*.057,4.861]);
    }
    petals(m,0,4.936,.156,.271,8,rust);
  }],
  'cn-dongguan':['可园拱桥花格',m=>{
    const p=(t:number,h:number):V=>[.42+(t-.5)*3.93,.26+2.08*t*(1-t)+h,1.256];
    for(let i=0;i<12;i++){
      m.beam(p(i/12,0),p(i/12,.218),.017,wood);
      m.beam(p(i/12,.218),p((i+1)/12,.218),.023,wood);
      m.beam(p(i/12,.211),p((i+1)/12,.024),.012,jade);
    }
  }],
  'cn-wenzhou':['瓯江塔冠折线钢桁',m=>{
    crown(m,0,0,29.575,1.717,.716,16,ivory);
    m.lathe(0,0,[[30.413,1.438],[30.482,1.421]],brass,19,24);
  }],
  'cn-shantou':['小公园亭八角垂花',m=>{
    for(let j=0;j<8;j++){
      const p=(t:number,r:number,y:number):V=>[r*Math.cos(t*tau/8),y,1+r*Math.sin(t*tau/8)];
      const u=p(j,1,1.735);
      for(const d of signs)m.beam(u,p(j+d*.344,1,1.944),.034,wood);
      m.lathe(u[0],u[2],[[1.615,.083],[1.694,.115],[1.739,.093]],brass,19,8);
    }
  }],
  'cn-jiujiang':['烟水亭回廊美人靠',m=>{
    for(const d of signs){
      gallery(m,-1+d*1.126,.677,.446,1.127,.348,6,wood);
      m.box(-1+d*1.126,.769,.356,1.145,.046,.19,wood);
    }
    ridge(m,-1,2.386,-.59,2.054,.292,slate);
  }],
  'cn-yueyang':['岳阳楼三层双挑雀替',m=>{
    for(const [y,w,z,h] of [[.847,4.874,2.065,1.32],[2.509,4.065,1.818,1.071],[3.893,3.431,1.607,1.126]])
      for(const j of [-1,0,1]){
        const x=j*(w+.688)*.25;
        for(const d of signs){
          m.beam([x,y+h-.429,z],[x+.426*d,y+h-.031,z],.055,wood,0,.085);
          m.box(x+d*.172,y+h-.107,z,.427,.081,.186,brass,19);
        }
      }
  }],
  'cn-yichang':['峡口主楼斜框幕墙',m=>{
    for(let i=0;i<7;i++){
      const y=3.657+i*2.293;
      for(const d of signs){
        m.beam([-.4+d*1.954,y,2.298],[-.4,y+1.102,2.298],.052,ivory,19);
        m.beam([-.4,y+1.102,2.298],[-.4+d*1.954,y+2.29,2.298],.052,ivory,19);
      }
    }
  }],
  'cn-zunyi':['红楼二层木栏',m=>{
    gallery(m,.07,1.197,.958,5.402,.235,18,wood);
  }],
  'cn-jiayuguan':['关楼石拱券脸',m=>{
    arch(m,0,.808,1.008,.906,.753,.064,rust);
    for(let j=1;j<12;j++){
      const a=j*Math.PI/12;
      m.beam([.868*Math.cos(a),.808+.726*Math.sin(a),1.065],[.998*Math.cos(a),.808+.876*Math.sin(a),1.065],.035,ivory);
    }
    ridge(m,0,4.095,0,2.98,.43,slate);
  }],
  'cn-turpan':['苏公塔双层错砖',m=>{
    for(const [y,r] of [[1.246,.853],[2.786,.617]])
      crown(m,-1.74,0,y,r,.177,11,rust);
  }],
  'cn-taian':['岱庙大殿檐下彩枋',m=>{
    dentils(m,.12,1.989,.655,6.347,17,.096,jade);
    for(const i of [-3,-2,2,3]){
      const x=.12+i*.789;
      seam(m,.646,.032,brass,[x-.278,1.957],[x,1.688],[x+.278,1.957]);
      m.box(x,1.847,.577,.174,.11,.218,rust);
    }
  }],
  'cn-zhenjiang':['昭关石塔莲座',m=>{
    crown(m,0,-.59,1.772,.469,.266,12,ivory);
    m.lathe(0,-.59,[[2.116,.49],[2.149,.51],[2.188,.483]],slate,19,12);
    m.lathe(0,-.59,[[2.571,.228],[2.621,.344],[2.65,.343]],brass,19,12);
  }],
  'jp-nagoya':['电视塔瞭望台腰桁',m=>{
    for(const d of signs)gallery(m,0,9.104,1.029*d,2.049,.362,8,ivory);
  }],
  'jp-hiroshima':['天守阁木板压条',m=>{
    for(let j=0;j<5;j++){
      const z=1.84-.225*j,w=4.42-.557*j,y=1.562+j*.828;
      for(let i=-3;i<=3;i++)m.box(w*i/7,y,z,.035,.423,.042,rust);
    }
  }],
  'kr-jeju':['济州牧官衙丹青',m=>{
    dentils(m,0,2.071,-2.453,5.636,13,.093,jade);
    for(let i=-2;i<=2;i++)petals(m,i*.89,2.153,-2.391,.079,4,rust);
  }],
  'kh-siem-reap':['主塔莲苞石瓣',m=>{
    for(let j=0;j<12;j++){
      const u=j*tau/12,p=(a:number,y:number,r:number):V=>[r*Math.cos(a),y,r*Math.sin(a)];
      const b=p(u,5.552,.859);
      for(const d of signs)m.beam(p(u+d*.228,4.414,1.066),b,.094,ivory,14,.057);
      m.beam(b,p(u,6.224,.319),.059,ivory,14,.046);
    }
  }],
  'kh-phnom-penh':['市场穹顶风口铜圈',m=>{
    for(const [y,r] of [[1.494,2.609],[2.076,2.466]])m.lathe(0,0,[[y,r],[y+.05,r],[y+.079,r-.089]],brass,19,32);
    crown(m,0,0,3.579,.809,.185,10,copper);
  }],
  'mm-yangon':['金塔宝伞璎珞',m=>{
    crown(m,0,0,6.123,.923,.353,14,brass);
    for(let j=0;j<14;j++){
      const a=(j+.5)*tau/14;
      m.lathe(.917*Math.cos(a),.917*Math.sin(a),[[5.849,.057],[5.954,.024],[6.132,.011]],brass,19,4);
    }
  }],
  'ae-abu-dhabi':['白廊大理石花钿',m=>{
    for(let i=-4;i<=4;i++)petals(m,1.015*i,2.406,-2.793,.079,6,copper);
    m.box(0,2.533,-2.81,13.26,.052,.094,brass,19);
  }],
  'de-hamburg':['易北厅波峰观景栏',m=>{
    const p=(t:number,h:number):V=>[5.74-11.61*t,3.513+h,3.867-4.87*t];
    for(let i=0;i<16;i++){
      const u=i/16,v=u+1/16;
      m.beam(p(u,0),p(u,.24),.019,ivory,19);
      m.beam(p(u,.24),p(v,.24),.023,copper,19);
      m.beam(p(u,.019),p(v,.239),.011,ivory,19);
    }
  }],
  'fr-nice':['太阳喷泉贝壳浮雕',m=>{
    for(let j=0;j<10;j++){
      const t=tau*j/10,x=1.921*Math.cos(t),z=1.06+1.921*Math.sin(t);
      m.lathe(x,z,[[.543,.092],[.612,.13],[.648,.019]],ivory,14,7);
    }
    m.lathe(0,1.06,[[.426,2.007],[.466,2.007]],brass,19,40);
  }],
  'es-seville':['木伞顶曲线扶手',m=>{
    const p=(v:number,h:number):V=>{const q=parasol(0,v);q[1]+=h;return q};
    for(let i=-12;i<12;i++){
      m.beam(p(i/14,0),p(i/14,.221),.019,brass,19);
      m.beam(p(i/14,.221),p((i+1)/14,.221),.028,wood,19);
    }
  }],
  'it-naples':['广场神殿三角楣花',m=>{
    petals(m,0,4.367,-.492,.348,12,ivory);
    dentils(m,0,3.724,-.513,6.964,18,.092);
    for(const d of signs)seam(m,-.46,.023,brass,[d*.486,4.579],[d*2.573,4.061],[d*.45,4.061]);
  }],
  'pl-krakow':['布市场檐下盾牌',m=>{
    for(let i=-8;i<=8;i++){
      const x=i*13.87/17;
      m.surface([[[x-.124,1.69,2.351],[x+.124,1.69,2.351]],[[x-.093,1.546,2.373],[x+.093,1.546,2.373]],[[x-.004,1.472,2.374],[x+.004,1.472,2.374]]],i%2?rust:lapis,19,false);
      m.box(x,1.511,2.371,.022,.189,.024,brass,19);
    }
  }],
  'us-dallas':['红砂岩钟楼犬牙饰',m=>{
    dentils(m,-1,3.453,1.085,1.521,9,.043,brass);
    for(const x of [-4.16,2.16])crown(m,x,.61,3.118,.571,.183,8,ivory);
  }],
  'us-austin':['议会门楣孤星',m=>{
    for(let i=0;i<5;i++){
      const p=(t:number,r:number):V=>[Math.sin(t*tau/5)*r,3.522+Math.cos(t*tau/5)*r,2.406];
      for(const d of signs)m.beam(p(i,.234),p(i+d*.5,.105),.031,brass,19);
    }
    dentils(m,0,3.069,2.309,4.843,16,.093);
    for(const d of signs)seam(m,2.409,.025,ivory,[d*.32,3.492],[d*.601,3.413],[d*1.163,3.413]);
  }],
  'us-san-antonio':['石门花窗边饰',m=>{
    petals(m,0,1.673,.523,.227,8,ivory);
    for(const d of signs){
      const x=d*.865;
      arch(m,x,1.231,.647,.225,.223,.028,brass);
      m.box(x,1.196,.58,.383,.049,.258,ivory);
    }
  }],
  'us-phoenix':['双穹前场放射钢架',m=>{
    for(const d of signs)for(let i=1;i<11;i++){
      const a=i*Math.PI/11,x=d*5.36;
      m.beam([x,3.953,6.282],[x+4.781*Math.cos(a),3.916+2.355*Math.sin(a),6.282],.032,ivory,19);
      m.box(x+.3*i-1.8,3.902,6.282,.136,.205,.188,copper,19);
    }
  }],
  'us-portland':['先驱广场茶色栏杆',m=>{
    gallery(m,4.33,2.067,1.692,3.714,.277,12,copper);
    petals(m,.21,3.139,-1.146,.233,10,rust);
  }],
  'us-minneapolis':['球馆斜幕墙竖梃',m=>{
    for(let i=0;i<18;i++){
      const x=-8.636+i*1.023;
      const y=x< -3.7?9.22+(x+3.7)*.761:9.22-(x+3.7)*.378;
      m.box(x,.305,5.036,.071,y-.305,.112,ivory,19);
      m.beam([x,1.709,5.068],[x+.679,2.681,5.068],.047,slate,19);
    }
  }],
  'us-detroit':['文艺复兴中心环带',m=>{
    for(const y of [21.392,21.991])m.lathe(0,0,[[y,2.924],[y+.072,2.99],[y+.132,2.959]],ivory,19,32);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      m.box(2.928*Math.cos(a),21.431,2.928*Math.sin(a),.064,.624,.061,copper,19);
    }
  }],
  'us-nashville':['百老汇琴颈品丝',m=>{
    for(let j=0;j<11;j++){
      const x=-1.198+.049*j,y=2.112+.087*j;
      m.beam([x-.069,y+.039,.392],[x+.069,y-.039,.392],.013,ivory,19);
    }
    for(let j=-2;j<=2;j++)m.beam([-1.186+j*.023,2.099,.382],[-.613+j*.023,3.154,.382],.006,brass,19);
    for(const d of signs)for(let j=0;j<3;j++){
      const x=-.749+j*.057,y=2.885+j*.11;
      m.beam([x,y,.31],[x+d*.154,y-d*.079,.31],.018,brass,19,.041);
    }
  }],
  'us-orlando':['伊奥拉喷泉扇形铜片',m=>{
    const p=(j:number,h:number,r:number):V=>[-.3+r*Math.cos(j*tau/18),h,.31+r*Math.sin(j*tau/18)];
    for(let i=0;i<18;i++){
      m.beam(p(i,.742,1.552),p(i,1.293,.944),.037,brass,19);
      m.beam(p(i,.742,1.552),p(i+.5,1.097,1.167),.021,ivory,19);
    }
    m.lathe(-.3,.31,[[.411,1.57],[.494,1.578]],ivory,19,28);
  }],
  'us-salt-lake-city':['教堂三座尖顶石棱',m=>{
    for(let j=-1;j<=1;j++){
      const x=1.76*j,h=6.91-.94*Math.abs(j);
      for(const d of signs)for(const f of signs){
        const mid:V=[x+d*.297,h*.84,2.4+f*.297];
        m.beam([x+d*.548,h*.65+.24,2.4+f*.548],mid,.034,ivory);
        m.beam(mid,[x,h,2.4],.032,ivory,0,.012);
      }
      dentils(m,x,h*.65+.156,3.093,1.265,5,.065);
    }
  }],
  'us-pittsburgh':['学习教堂退台尖拱',m=>{
    for(const [w,h] of [[4.39,8.21],[3.11,12.7],[2.21,15.2]]){
      for(const d of signs){
        const x=d*w*.231;
        seam(m,w*.47+.087,.044,ivory,[x-.25,h-.856],[x-.25,h-.23],[x,h+.097],[x+.25,h-.23],[x+.25,h-.856]);
      }
      dentils(m,0,h+.251,w*.47+.134,w,5,.056);
    }
  }],
  'us-baltimore':['水族馆玻璃斜索',m=>{
    for(const d of signs)for(let j=0;j<10;j++){
      const t=j/10;
      m.beam(aquariumEdge(d,1,t),aquariumEdge(-d,1,t+.09),.018,ivory,19);
    }
    dentils(m,0,2.691,4.131,4.371,14,.071,copper);
  }],
  'us-st-louis':['拱门不锈钢拼缝',m=>{
    for(const d of signs)for(let i=1;i<=11;i++){
      const t=d*(.101+i*.077);
      m.beam(archStation(t,-.724,.01),archStation(t,.866,.861),.019,ivory,19);
      m.beam(archStation(t,-.724,-.01),archStation(t,.866,-.861),.019,ivory,19);
    }
  }],
  'us-kansas-city':['音乐厅竖琴横档',m=>{
    for(const d of signs)for(let i=0;i<7;i++)for(const t of [.29,.62]){
      const p=(j:number):V=>[3.64*d+(j-3.5)*.83,1.21+t*(3.08-Math.abs(j-3.5)*.49),4.14-1.88*t];
      m.beam(p(i),p(i+1),.028,brass,19);
    }
  }],
  'us-charlotte':['王冠形塔顶菱网',m=>{
    const p=(j:number,r:number,y:number):V=>[r*Math.cos(tau*(j+.5)/8),y,.92*r*Math.sin(tau*(j+.5)/8)];
    for(let j=0;j<8;j++)for(const d of signs){
      m.beam(p(j,2.63,21.906),p(j+d*.5,1.837,23.089),.059,ivory,19);
      m.beam(p(j+d*.5,1.837,23.089),p(j,1.27,24.412),.057,ivory,19);
    }
  }],
  'us-cleveland':['摇滚馆锥顶格栅',m=>{
    const face=(j:number,t:number,d:number):V=>[.41+3.136*j*(1-t),.24+4.11*t,1.41+d*(3.487*(1-t)+.02)];
    for(const d of signs)for(let j=-5;j<=5;j++){
      m.beam(face(j/6,0,d),face(j/6,.998,d),.023,ivory,19);
      if(j>0)m.beam(face(-1,j/6,d),face(1,j/6,d),.039,copper,19);
    }
  }],
  'us-san-jose':['科技馆圆厅电路镶线',m=>{
    const p=(t:number,y:number):V=>[-2.37+1.912*Math.cos(t*tau/32),y,.38+1.912*Math.sin(t*tau/32)];
    for(let i=1;i<=14;i++){
      const h=1.024+i%4*.293;
      m.beam(p(i,2.713),p(i,h),.018,lapis,19);
      m.beam(p(i,h),p(i+.426,h-.194),.022,lapis,19);
      m.box(...p(i+.426,h-.239),.103,.104,.116,jade,19);
    }
  }],
  'us-sacramento':['议会三门檐楣浮雕',m=>{
    petals(m,0,3.148,2.417,.192,12,ivory);
    for(const d of signs)petals(m,d*5.68,2.792,2.031,.121,6,copper);
    dentils(m,0,2.749,2.333,4.502,10,.067);
  }],
  'us-anchorage':['会堂极光折线',m=>{
    for(let i=0;i<6;i++){
      const x=i-1.139,h=2.963+.527*Math.cos(i*1.247);
      seam(m,3.403,.052,jade,[x-.354,h],[x+.191,h-.66],[x+.586,2.963+.527*Math.cos((i+1)*1.247)]);
      seam(m,3.403,.021,copper,[x-.354,h-.151],[x+.191,h-.811],[x+.586,2.812+.527*Math.cos((i+1)*1.247)]);
    }
  }],
  'us-tampa':['银塔五座镂空腰冠',m=>{
    for(const x of [-5.81,-2.68,0,2.68,5.81])crown(m,x,-.48,x?3.392:4.142,.474,.235,4,brass);
  }],
  'gb-leeds':['市政厅石狮鬃毛',m=>{
    for(const d of signs)for(const j of [0,1]){
      const x=d*(1.94+j*.59);
      for(let k=-4;k<=4;k++){
        const t=k*.446;
        m.beam([x,.818,3.139],[x+Math.sin(t)*.159,.816+.193*Math.cos(t),3.123],.041,ivory,14,.027);
      }
      for(const f of signs)m.box(x+f*.069,.862,3.232,.026,.018,.023,slate);
    }
  }],
  'gb-bristol':['车站钟面罗盘环',m=>{
    for(let j=0;j<24;j++){
      const p=(r:number):V=>[Math.sin(j*tau/24)*r,2.682+Math.cos(j*tau/24)*r,4.181];
      m.beam(p(j%2?.614:.567),p(.671),j%2?.013:.024,brass,19);
    }
    for(const d of signs)dentils(m,d*4.583,1.423,4.557,6.826,8,.068,copper);
  }],
  'gb-newcastle':['城堡十字箭窗',m=>{
    for(const d of signs)for(const y of [.789,1.869,2.812]){
      m.box(d*1.68,y,1.56,.067,.338,.042,slate);
      m.box(d*1.68,y+.174,1.565,.193,.05,.047,slate);
      m.box(d*1.68,y-.046,1.567,.248,.059,.126,ivory);
      m.box(d*1.68,y+.321,1.567,.226,.063,.124,ivory);
    }
  }],
  'gb-cardiff':['城堡吊闸与纹章',m=>{
    for(let j=-4;j<=4;j++){
      const x=j*.097;
      m.box(x,1.742,2.047,.046,.726,.081,wood);
      m.beam([x,1.755,2.047],[x,1.637,2.047],.031,brass,19,.003);
    }
    for(const y of [1.814,2.137])m.box(0,y,2.072,.92,.055,.089,wood);
    petals(m,0,2.776,2.257,.236,6,rust);
  }],
  'gb-belfast':['议事厅铜楣双叶',m=>{
    petals(m,0,3.872,4.707,.214,7,copper);
    for(const d of signs)for(let j=0;j<7;j++){
      const x=d*(.321+.123*j),y=3.768-.009*j;
      m.beam([x,y,4.711],[x+.148*d,y+.216-.018*j,4.749],.047,copper,19,.011);
    }
    dentils(m,0,3.442,4.695,4.17,12,.074);
  }],
  'gb-york':['西塔柳叶窗雕花',m=>{
    for(const d of signs){
      const x=d*1.927;
      for(const j of [-1,0,1]){
        const u=x+.231*j;
        seam(m,7.989,.022,ivory,[u-.11,1.866],[u-.11,2.298],[u,2.628],[u+.11,2.298],[u+.11,1.866]);
      }
      petals(m,x,2.802,7.997,.185,7,brass);
    }
  }],
  'gb-bath':['新月楼弧墙栏板',m=>{
    for(let j=-10;j<10;j++){
      const p=(t:number,y:number)=>crescentPoint((j+t)/15,y,-.202);
      m.beam(p(0,1.268),p(1,1.268),.022,slate);
      m.beam(p(0,1.139),p(0,1.279),.022,slate);
      m.beam(p(.5,1.139),p(.5,1.279),.011,slate);
    }
  }],
  'us-indianapolis':['纪念碑四面铜板',m=>{
    for(const d of signs){
      m.box(0,2.673,d*.551,.651,1.528,.112,copper,19);
      m.box(.551*d,2.673,0,.112,1.528,.651,copper,19);
      for(const x of [-.269,0,.269])m.beam([x,4.354,d*.549],[x,7.062,d*.415],.026,brass,19);
      petals(m,0,3.419,d*.619,.261,8,ivory);
    }
  }],
  'us-milwaukee':['白翼飞羽连杆',m=>{
    for(const d of signs)for(let j=0;j<20;j++){
      const p=(t:number):V=>{
        const s=Math.sin(t*Math.PI);
        return [d*(3.17+7.81*s)*.71,2.42+.71*(.35+2.74*s),-3.12+t*6.17+.71*(-2.55+4.63*t)];
      };
      m.beam(p(j/20),p((j+1)/20),.041,copper,19);
    }
  }],
  'us-memphis':['蓝调门廊钢琴键',m=>{
    for(let i=0;i<17;i++){
      const x=-1.969+(i-8)*.079;
      m.box(x,1.821,1.513,.071,.097,.198,ivory);
      if(i%7!==2&&i%7!==6)m.box(x+.04,1.914,1.471,.036,.044,.116,slate);
    }
  }],
  'tw-taoyuan':['燕尾脊剪瓷双龙',m=>{
    ridge(m,0,2.509,-.54,2.372,.656,jade);
    petals(m,0,2.819,-.465,.267,9,rust);
    for(const d of signs)seam(m,-.47,.041,jade,[0,2.669],[d*.478,2.759],[d*.732,2.548]);
  }],
  'tw-hsinchu':['迎曦门条石包边',m=>{
    arch(m,0,.871,.832,.746,.547,.045,ivory);
    for(const d of signs){
      m.box(d*.751,.238,.819,.082,.639,.127,ivory);
      dentils(m,d*1.576,1.357,.807,1.435,6,.071,rust);
    }
  }],
  'tw-keelung':['正滨港缆绳木桩',m=>{
    for(let j=0;j<7;j++){
      const x=j*1.76-5.29;
      m.lathe(x,.06,[[.533,.071],[.651,.071],[.675,.058],[.675,0]],brass,19,6);
      if(j<6)seam(m,.062,.018,wood,[x,.58],[x+.88,.383],[x+1.76,.58]);
    }
  }],
  'tw-yilan':['旧厅三角山墙木花',m=>{
    petals(m,-.81,1.724,1.528,.094,6,wood);
    dentils(m,-.81,1.446,1.435,1.919,11,.053,rust);
    for(const d of signs)seam(m,1.524,.014,copper,[-.81+d*.164,1.721],[-.81+d*.295,1.66],[-.81+d*.44,1.687]);
  }],
  'tw-chiayi':['夜市摊棚斜撑',m=>{
    for(const d of signs)for(let j=0;j<3;j++){
      const x=d*(1.39+j*1.43);
      for(const f of signs){
        m.beam([x+.526*f,.881,1.06],[x+.526*f,1.109,1.508],.022,brass,19);
        m.beam([x+.526*f,.86,1.06],[x+.219*f,1.18,1.06],.022,wood);
      }
      m.box(x,1.081,1.54,1.213,.058,.044,wood);
    }
  }],
  'tw-taitung':['铁花乐棚扇形木桁',m=>{
    arch(m,-1.88,.24,.078,2.063,1.91,.046,wood);
    for(let j=1;j<12;j++){
      const a=j*Math.PI/12;
      m.beam([-1.88,.481,.068],[-1.88+2.063*Math.cos(a),.24+1.907*Math.sin(a),.068],.026,brass,19);
    }
    petals(m,-1.88,.683,.094,.316,9,copper);
  }],
  'tw-nantou':['绿廊门楣竹节纹',m=>{
    for(let i=0;i<15;i++){
      const x=.21+(i-7)*.201;
      m.box(x,1.488,.412,.067,.216,.058,jade,19);
      m.box(x,1.541+.067*(i%2),.412,.095,.026,.075,brass,19);
    }
  }],
  'tw-miaoli':['车库铆钉钢梁',m=>{
    gallery(m,-2.45,.983,.877,3.89,.318,16,slate);
    for(const d of signs)m.beam([-2.45,2.324,.881],[-2.45+d*1.356,1.267,.881],.036,rust);
  }],
  'cn-jilin':['金球基座八瓣涟漪',m=>{
    for(let i=0;i<8;i++){
      const p=(t:number,r:number):V=>[r*Math.cos((i+t)*tau/8),.429,r*Math.sin((i+t)*tau/8)];
      for(const d of signs){
        m.beam(p(0,1.052),p(d*.339,1.284),.033,brass,19);
        m.beam(p(d*.339,1.284),p(0,1.457),.033,brass,19);
      }
    }
    m.lathe(0,0,[[.417,1.479],[.432,1.483],[.432,1.444]],ivory,19,24);
  }],
  'cn-luzhou':['报恩塔逐层小斗拱',m=>{
    for(let j=0;j<7;j++)for(let k=0;k<8;k++){
      const a=tau*(k+.5)/8,w=1.09*(1-.47*j/7),y=.24+3.132*(j+.41)/7;
      m.beam([.43+.668*w*Math.cos(a),y,-.53+.668*w*Math.sin(a)],[.43+.875*w*Math.cos(a),y+.127,-.53+.875*w*Math.sin(a)],.026,wood,0,.042);
    }
  }],
};
