import {signs, tau, type DistrictModel as M, type V} from '../landmarks/district-kit';
import {arenaBays, arenaHeight, arenaPoint} from '../landmarks/harbour-lights';
import {canalHouses} from '../landmarks/winter-spires';
import {organHeight} from '../landmarks/city-lanes';
import {capeHouse} from '../landmarks/city-courts';
import {parkRoof,theatreRim} from '../landmarks/city-quays';

const chalk=0xf9e6c6, limestone=0xc99d73, brick=0xaa4736, bronze=0xc08a42, jade=0x407779, iron=0x394054, cedar=0x83371d, steel=0xb7cbd1;
const row=(n:number,p:(i:number)=>V)=>Array.from({length:n},(_,i)=>p(i));
// Relief cut to a wall facing +Z. The hub stands proud of the thin outer band.
function rose(m:M,x:number,y:number,z:number,r:number,n:number,c:number){
  const circle=(s:number,d:number)=>row(n*2,i=>[x+r*s*Math.cos(i*tau/(2*n)),y+r*s*Math.sin(i*tau/(2*n)),z+d]);
  const outer=circle(1,0),inner=circle(.81,.09*r);
  m.surface([outer,inner],c);
  for(let i=0;i<n;i++)m.beam([x,y,z+.13*r],inner[i*2],r*.048,c);
  m.surface([circle(.24,.13*r),circle(.025,.23*r)],c);
}
function cornice(m:M,x:number,y:number,z:number,w:number,n:number,c:number,h=.15){
  m.box(x,y,z,w,h*.32,h*.97,c);
  for(let j=0;j<n;j++){
    const u=x+(j/(n-1)-.5)*w*.943;
    m.beam([u,y-.67*h,z-h*.12],[u,y,z],h*.163,c,0,h*.302);
  }
}
function rail(m:M,x:number,y:number,z:number,w:number,h:number,n:number,c:number){
  m.box(x,y+h*.86,z,w,h*.145,h*.206,c);
  m.box(x,y,z,w,h*.117,h*.21,c);
  for(let i=0;i<=n;i++){
    const u=x+(i/n-.5)*w;
    m.box(u,y,z,h*(i%4?.095:.164),h*(i%4?.866:1.131),h*.163,c);
  }
}
function ribs(m:M,x:number,z:number,base:number,r:number,top:number,t:number,n:number,c:number,d=.032,offset=0){
  for(let i=0;i<n;i++){
    const a=tau*i/n+offset,u=Math.cos(a),v=Math.sin(a);
    m.beam([x+r*u,base,z+r*v],[x+t*u,top,z+t*v],d,c);
  }
}
function peak(m:M,x:number,y:number,z:number,w:number,h:number,c:number){
  for(const s of signs){
    m.beam([x+s*w/2,y,z],[x,y+h,z],h*.072,c);
    m.beam([x+s*w*.36,y,z],[x,y+h*.728,z],h*.043,c);
  }
  m.box(x,y-.1*h,z,w,.11*h,.27*h,c);
}
function crest(m:M,x:number,y:number,z:number,w:number,h:number,c:number){
  m.box(x,y,z,w,h*.12,h*.155,c);
  for(const s of signs){
    m.beam([x+s*w*.325,y,z],[x+s*w*.46,y+h*.42,z],h*.065,c,0,h*.123);
    m.beam([x+s*w*.46,y+h*.42,z],[x+s*w*.496,y+h,z],h*.122,c,0,h*.021);
    m.beam([x+s*w*.46,y+h*.42,z],[x+s*w*.375,y+h*.58,z],h*.072,c,0,h*.024);
  }
}
export const worldStone:Record<string,[string,(m:M)=>void]>={
  'in-mumbai':['玄武岩门楣太阳纹',m=>{
    cornice(m,0,3.075,1.29,3.16,16,limestone,.119);
    for(let i=-1;i<=1;i++)rose(m,.59*i,2.885,1.31,.126,6,chalk);
  }],
  'in-new-delhi':['陵台红砂石菱格',m=>{
    for(const s of signs)for(let i=-6;i<=6;i++){
      const x=i*.681;
      m.beam([x,.826,s*4.764],[x+.183,.954,s*4.764],.021,chalk);
      m.beam([x,.826,s*4.764],[x-.183,.954,s*4.764],.021,chalk);
    }
  }],
  'it-rome':['斗兽场天幕桅座',m=>{
    for(let i=0;i<arenaBays;i+=3)if(arenaHeight(i)===3){
      const a=(i+.5)*tau/arenaBays;
      m.beam(arenaPoint(a,4.47,.027),arenaPoint(a,4.732,.216),.071,limestone,0,.103);
      m.beam(arenaPoint(a,4.717,.21),arenaPoint(a,5.128,.23),.041,chalk);
    }
  }],
  'jp-kyoto':['金阁临水层栏杆',m=>{
    for(const s of signs){
      rail(m,0,.348,s*1.048,2.608,.216,12,cedar);
      m.box(0,.436,s*1.052,2.61,.016,.024,bronze);
    }
  }],
  'jp-tokyo':['大展望台斜托桁架',m=>{
    ribs(m,0,0,13.477,1.524,14.486,2.548,16,0xe94b2b,.069);
    for(let i=0;i<16;i++){
      const a=tau*i/16,b=a+tau/16;
      m.beam([1.52*Math.cos(a),13.48,1.52*Math.sin(a)],[2.541*Math.cos(b),14.49,2.541*Math.sin(b)],.038,chalk);
    }
  }],
  'ke-nairobi':['会议圆厅伞形铜肋',m=>{
    ribs(m,-4.44,1.28,1.304,2.202,2.322,.693,24,bronze,.032);
    m.lathe(-4.44,1.28,[[2.31,.69],[2.386,.654],[2.401,.574]],limestone,0,24);
  }],
  'kr-seoul':['南山塔顶裙撑',m=>{
    ribs(m,0,0,14.294,2.105,14.706,1.331,20,steel,.05);
    ribs(m,0,0,14.729,1.366,15.225,.746,20,steel,.035);
  }],
  'mx-mexico-city':['美宫双琥珀穹肋',m=>{
    for(const s of signs){
      ribs(m,s*2.53,2.51,3.068,.927,3.47,.782,11,bronze,.037);
      ribs(m,s*2.53,2.51,3.47,.782,3.765,.421,11,chalk,.026);
    }
  }],
  'ng-lagos':['剧场马鞍檐金属夹片',m=>{
    for(let i=0;i<36;i++){
      const a=(i+.5)*tau/36,[x,y,z]=theatreRim(a);
      m.beam([x,y-.345,z],[x*1.003,y+.021,z*1.003],.059,i%3?bronze:chalk,0,.081);
    }
  }],
  'nl-amsterdam':['博物馆赤砖花窗',m=>{
    for(const s of signs){
      rose(m,0,4.085,2.805*s,.267,9,chalk);
      cornice(m,0,3.829,2.802*s,1.931,8,limestone,.108);
    }
  }],
  'nz-auckland':['天空塔腰部放射骨架',m=>{
    ribs(m,0,0,16,1.025,17.51,2.572,24,steel,.052);
    m.lathe(0,0,[[17.436,2.551],[17.557,2.581],[17.622,2.539]],iron,0,32);
  }],
  'nz-wellington':['蜂巢铜顶双圈压边',m=>{
    m.lathe(0,0,[[5.598,2.171],[5.759,2.116],[5.821,2.059]],jade,0,36);
    m.lathe(0,0,[[6.515,.979],[6.571,.933],[6.606,.862]],bronze,0,32);
    ribs(m,0,0,6.559,.804,6.761,.804,12,steel,.018);
    m.lathe(0,0,[[6.74,.811],[6.775,.81]],steel,0,24);
  }],
  'pe-lima':['武器广场三角楣章',m=>{
    peak(m,0,2.906,1.612,2.806,.435,limestone);
    rose(m,0,3.016,1.65,.158,8,bronze);
    cornice(m,0,2.832,1.54,3.594,14,chalk);
  }],
  'ph-manila':['马尼拉教堂钟楼腰檐',m=>{
    for(let j=0;j<4;j++){
      const y=1.36+j*1.19,w=1.74-j*.122;
      cornice(m,-3.29,y,.78+.5*w,w+.11,8,limestone,.108);
      for(const s of signs)m.box(-3.29+s*w*.458,y-.96,.739+w*.5,.09,.93,.084,chalk);
    }
  }],
  'pt-lisbon':['商业广场黄廊石栏',m=>{
    for(const s of signs)rail(m,s*5.39,1.598,-4.687,7.408,.286,15,chalk);
  }],
  'se-stockholm':['市政厅红塔阶齿',m=>{
    for(const s of signs)cornice(m,5.57,7.423,2.46+1.127*s,2.39,11,limestone,.209);
    for(const s of signs)m.box(5.57+s*.986,5.743,3.578,.12,1.671,.128,brick);
  }],
  'th-bangkok':['黎明寺八瓣瓷叶',m=>{
    for(let i=0;i<8;i++){
      const a=tau*i/8,p=(r:number,y:number,t:number):V=>[r*Math.cos(a+t),y,r*Math.sin(a+t)];
      for(const s of signs){
        m.beam(p(1.43,3.871,0),p(1.208,4.281,s*.128),.046,jade,0,.069);
        m.beam(p(1.208,4.281,s*.128),p(1.137,4.745,0),.068,chalk,0,.032);
      }
    }
  }],
  'tr-istanbul':['宣礼塔挑台斜撑',m=>{
    for(const x of signs)for(const z of signs)ribs(m,4.73*x,5.19*z,5.163,.224,5.493,.434,10,limestone,.028);
  }],
  'vn-hanoi':['歌剧院牙檐与拱肋',m=>{
    cornice(m,0,3.164,3.811,4.225,22,chalk,.151);
    ribs(m,0,1.59,3.499,1.64,3.883,1.322,14,bronze,.032);
  }],
  'za-cape-town':['彩屋门上雨篷',m=>{
    for(let i=-3;i<=3;i++)for(const s of signs){
      const {x,z,base}=capeHouse(i,s),d=z-s*1.543;
      m.box(x-.412,base+1.058,d-s*.075,.657,.049,.267,chalk);
      for(const t of signs)m.beam([x-.412+t*.257,base+.913,d],[x-.412+t*.257,base+1.055,d-s*.174],.019,iron);
    }
  }],
  'gr-athens':['帕特农檐下石滴',m=>{
    for(const s of signs)for(let i=-6;i<=6;i+=2){
      const x=i*.2025,z=3.426*s;
      m.box(x,1.549,z,.106,.029,.039,chalk);
      for(const t of signs)m.beam([x+.031*t,1.551,z],[x+.031*t,1.517,z],.008,limestone,0,.014);
    }
  }],
  'jp-osaka':['空中庭园环形步道格',m=>{
    for(let i=0;i<32;i++){
      const a=i*tau/32,c=Math.cos(a),s=Math.sin(a);
      m.beam([1.884*c,17.125,1.884*s],[2.466*c,17.125,2.466*s],.035,i%4?steel:iron);
    }
  }],
  'jp-sapporo':['钟台绿檐花格',m=>{
    peak(m,0,1.441,3.291,1.694,.498,jade);
    rose(m,0,1.591,3.322,.119,8,chalk);
    cornice(m,0,3.643,2.935,1.667,11,chalk,.13);
  }],
  'jp-fukuoka':['三棱塔镜面束边',m=>{
    for(const y of [11.241,12.097,12.597,15.792]){
      const r=y===12.097?2.31:y<12?2.048:2.159;
      const ring=(t:number):V[]=>row(3,i=>[r*Math.cos(tau*(i+.5)/3),t,.98*r*Math.sin(tau*(i+.5)/3)]);
      m.surface([ring(y-.046),ring(y+.046)],steel);
    }
    ribs(m,0,0,15.836,2.119,16.173,1.678,3,steel,.064,tau/6);
  }],
  'jp-naha':['首里城朱檐金斗拱',m=>{
    for(let i=-6;i<=6;i++){
      const x=i*.519;
      m.box(x,2.177,-.177,.181,.193,.752,bronze);
      m.box(x,2.298,.176,.345,.075,.175,cedar);
    }
    cornice(m,0,3.726,-.519,6.031,15,bronze,.162);
  }],
  'kr-busan':['龙头山塔八角托檐',m=>{
    for(let i=0;i<8;i++){
      const a=(i+.5)*tau/8;
      for(const s of signs)m.beam([1.435*Math.cos(a+s*.202),10.914,1.435*Math.sin(a+s*.202)],[1.758*Math.cos(a),11.26,1.758*Math.sin(a)],.043,bronze);
    }
    m.lathe(0,0,[[11.046,1.497],[11.101,1.557]],steel,0,32);
  }],
  'th-chiang-mai':['清迈佛塔莲座叠瓣',m=>{
    const ring=(y:number,r:number,h:number)=>row(32,i=>[-3.36+r*Math.cos(tau*i/32),y+h*(i%2),-3.38+r*Math.sin(tau*i/32)]);
    m.surface([ring(2.385,1.626,0),ring(2.517,1.401,.227),ring(2.554,1.363,.242)],bronze,0);
    ribs(m,-3.36,-3.38,2.553,1.363,3.638,1.105,16,chalk,.028);
  }],
  'th-phuket':['五脚基山墙折线',m=>{
    for(let i=-3;i<=3;i++){
      const x=-1.49+i*(8.91/7),h=1.96*(1+.083*Math.sin((i+3)*4-1.49));
      peak(m,x,h,.068,1.121,.243,i%2?jade:chalk);
      m.box(x,h-.055,.026,1.193,.084,.096,limestone);
    }
  }],
  'vn-ho-chi-minh-city':['莲花塔停机坪护圈',m=>{
    ribs(m,3.46,0,17.804,1.345,18.085,1.507,24,steel,.04);
    m.lathe(3.46,0,[[18.075,1.508],[18.162,1.51],[18.175,1.479]],steel,0,36);
  }],
  'vn-da-nang':['韩市场山墙辐射窗',m=>{
    for(let i=1;i<15;i++){
      const t=i*Math.PI/15;
      m.beam([0,1.891,.852],[3.373*Math.cos(t),1.88+.772*Math.sin(t),.852],.019,bronze);
    }
    rose(m,0,1.913,.889,.241,10,chalk);
  }],
  'id-bali':['火山石塔覆莲尖',m=>{
    ribs(m,0,0,2.553,1.172,3.422,.724,16,0x90756c,.036,tau/32);
    ribs(m,0,0,3.564,.773,3.926,.451,16,bronze,.028,tau/32);
  }],
  'qa-doha':['光井双目切角窗',m=>{
    for(const s of signs){
      const x=s*.61;
      for(const t of signs)m.beam([x+t*.509,6.134,1.338],[x+t*.429,5.997,1.48],.046,limestone);
      m.box(x,6.032,1.407,1.061,.097,.179,chalk);
      m.box(x,5.656,1.409,.975,.058,.165,limestone);
    }
    m.box(0,5.368,1.354,.105,.624,.076,chalk);
  }],
  'np-kathmandu':['佛眼塔座金框',m=>{
    for(const s of signs){
      cornice(m,0,4.067,s*.792,1.551,11,bronze,.121);
      m.box(0,3.171,s*.758,1.513,.063,.108,brick);
    }
    for(const s of signs)m.box(.731*s,3.129,0,.095,.063,1.472,brick);
  }],
  'us-washington':['国会穹顶鼓座扶壁',m=>{
    ribs(m,0,-.19,3.028,1.868,4.538,1.856,24,chalk,.08,tau/48);
    m.lathe(0,-.19,[[4.466,1.868],[4.568,2.117],[4.628,2.153]],steel,0,32);
  }],
  'us-miami':['布里克尔海蓝折角顶',m=>{
    for(const [x,z,h,r] of [[-6,-2,16,2.57],[.36,-.9,24,3.08],[6.91,-3.5,19,2.91],[-3.66,3,9,1.71]]){
      const rim=(d:number,t:number)=>row(8,i=>[x+r*d*Math.cos(tau*(i+.5)/8),t,z+.71*r*d*Math.sin(tau*(i+.5)/8)]);
      m.surface([rim(.846,h-.379),rim(.864,h),rim(.828,h+.19),rim(.773,h+.093)],steel);
    }
  }],
  'us-las-vegas':['云霄塔飞碟外挑托座',m=>{
    ribs(m,0,0,21.02,1.268,22.372,3.503,24,chalk,.081);
    m.lathe(0,0,[[22.302,3.47],[22.425,3.51],[22.475,3.412]],bronze,0,36);
  }],
  'us-philadelphia':['市政厅翼楼石檐',m=>{
    for(const s of signs)for(const t of signs)cornice(m,t*2.947,3.852,s*6.417,3.237,11,chalk,.207);
  }],
  'us-houston':['球场活动顶下弦撑',m=>{
    for(let i=0;i<16;i++){
      const p=parkRoof(i/8-1,-3.143),q=parkRoof((i+1)/8-1,-3.143);
      m.beam(p,[q[0],q[1]-.726,q[2]],.044,steel);
      m.box(p[0],p[1]-.805,p[2],.156,.148,.164,iron);
    }
  }],
  'us-atlanta':['剧院广告塔铜边',m=>{
    for(const s of signs){
      m.box(-2.51+s*.164,1.837,2.803,.041,2.085,.076,bronze);
      cornice(m,-2.51,1.91,1.803+s*1.091,1.739,10,bronze,.107);
    }
    peak(m,-2.51,3.88,2.788,.386,.197,chalk);
  }],
  'us-san-diego':['煤气灯街拱门卷铁',m=>{
    for(const s of signs){
      rose(m,1.891*s,2.234,2.261,.304,7,iron);
      m.beam([2.208*s,1.638,2.262],[1.116*s,2.577,2.262],.041,iron);
      peak(m,1.891*s,2.586,2.26,.69,.182,bronze);
    }
  }],
  'us-honolulu':['王宫廊檐滚边',m=>{
    for(const s of signs){
      cornice(m,0,2.989,-.236+2.127*s,5.273,8,chalk,.137);
      rail(m,0,1.947,-.236+2.088*s,5.141,.269,8,limestone);
    }
  }],
  'us-new-orleans':['圣路易百叶钟窗楣',m=>{
    for(const s of signs)for(const y of [1.21,2.29]){
      peak(m,s*1.039,y+.515,2.098,.486,.172,limestone);
      m.box(s*1.039,y-.068,2.072,.467,.06,.112,chalk);
    }
  }],
  'us-denver':['州议会镀金小灯亭',m=>{
    ribs(m,0,0,7.421,.334,7.889,.329,12,bronze,.037);
    m.lathe(0,0,[[7.839,.33],[7.908,.418],[7.962,.383]],chalk,0,16);
    ribs(m,0,0,7.949,.389,8.27,.061,12,bronze,.022);
  }],
  'cn-sanya':['凤凰岛五帆扭转封边',m=>{
    for(let i=-2;i<=2;i++){
      const h=10.48-.79*Math.abs(i);
      for(const t of [.71,.92]){
        const r=t===.71?2.23:1.747;
        const rim=(y:number)=>row(16,j=>{
          const a=(j+.5)*tau/16+.049*y;
          return [i*5.26+r*Math.cos(a),y,-1.85+.53*i*i+r*.59*Math.sin(a)];
        });
        m.surface([rim(h*t-.038),rim(h*t+.039)],steel);
      }
    }
  }],
  'cn-zhuhai':['日月贝双层螺沿',m=>{
    for(const [x,z,r,a] of [[-4.9,-.6,5.5,-.13],[5.83,1.2,3.67,.19]]){
      const arc=(k:number,b:number)=>row(41,i=>{
        const u=(i/40*1.46-.23)*Math.PI,t=k*Math.sin(u),v=r*k*Math.cos(u)*(.94+.19*t);
        return [x+v*Math.cos(a)+b*Math.sin(a),1.16+r*(.74+t),z-v*Math.sin(a)+b*Math.cos(a)];
      });
      m.surface([arc(1.003,.036*r),arc(1.003,.074*r),arc(.988,.078*r)],chalk,0,false);
    }
  }],
  'cn-wuxi':['清名桥临河挑梁',m=>{
    for(const s of signs)for(const j of [-2,-1,1,3])for(const t of signs){
      const z=j*2.54+t*.942;
      m.beam([s*2.701,.68,z],[s*1.996,1.326,z],.053,cedar);
      m.beam([s*2.762,1.281,z],[s*1.933,1.281,z],.041,bronze);
    }
  }],
  'cn-yangzhou':['东关城台箭垛',m=>{
    for(const s of signs)for(let i=0;i<5;i++){
      const x=s*(1.484+.451*i);
      m.box(x,1.646,.803,.274,.297,.259,0x8c8582);
      m.box(x,1.925,.803,.298,.059,.304,iron);
    }
  }],
  'cn-shaoxing':['仓桥白石抱鼓',m=>{
    for(const s of signs)for(let j=-5;j<=5;j++){
      const h=1.58-.0424*j*j;
      m.lathe(j*.56,.31+s*.595,[[h-.013,.064],[h+.047,.062],[h+.079,.024]],chalk,0,5);
    }
  }],
  'cn-quanzhou':['开元寺双塔石角梁',m=>{
    for(const s of signs)for(let j=0;j<3;j++){
      const dy=((s<0?7.3:7.69)-1.45)/5,r=(s<0?1.49:1.53)*(1-.43*(j/5)**1.4),h=.59+dy*(j+1);
      ribs(m,s*5.5,0,h-.421*dy,r*.983,h-.132*dy,1.344*r,8,limestone,.05,tau/16);
    }
  }],
  'cn-luoyang':['应天门阙楼雁尾',m=>{
    for(const s of signs){
      crest(m,s*6.21,3.693,0,2.64,.536,bronze);
      crest(m,s*9.65,4.414,1.1,2.183,.452,brick);
    }
    cornice(m,0,3.819,1.423,7.354,18,cedar,.129);
  }],
  'cn-dali':['千寻塔白石转角',m=>{
    for(let i=0;i<12;i++){
      const r=1.34*(1-.47*i/16),y=.24+i*.3915;
      ribs(m,0,-1.4,y,r*.73,y+.245,r*.721,4,chalk,.026,tau/8);
    }
  }],
  'cn-lijiang':['木府三进月台须弥座',m=>{
    for(const [z,y,w] of [[-4.605,1.41,8.14],[1.175,.84,7.13],[7.43,.39,6.33]]){
      m.box(0,y+.15,z,w,.07,.099,limestone);
      for(const s of signs)rail(m,s*(w/4+.58),y+.239,z,w*.5-1.24,.226,3,chalk);
    }
  }],
  'cn-yantai':['世贸塔八棱冠线',m=>{
    for(let i=0;i<8;i++){
      const a=tau*(i+.5)/8;
      const edge=(h:number,r:number):V=>[r*Math.cos(a)-.3,h,1.04*r*Math.sin(a)];
      m.beam(edge(27,2.73),edge(29.56,2.217),.064,steel);
      m.beam(edge(29.56,2.217),edge(31.36,1.26),.056,steel);
      m.beam(edge(31.36,1.26),edge(32.36,.437),.041,steel);
    }
  }],
  'cn-weihai':['幸福门海浪格梁',m=>{
    for(let j=-8;j<8;j++){
      const y=(t:number)=>3.958+.304*Math.sin(t*.798);
      m.beam([j*.388,y(j),.967],[j*.388+.388,y(j+1),.967],.037,steel);
      m.box(j*.388,3.577,.951,.027,.756,.032,jade);
    }
  }],
  'tw-kaohsiung':['高雄双翼分叉钢肋',m=>{
    for(const s of signs)for(const t of signs)for(let j=0;j<6;j++){
      m.beam([2.021*s,14.033+.337*j,3.417*t],[.136*s,16.594+.293*j,3.417*t],.037,steel);
    }
  }],
  'it-venice':['圣马可钟楼层间石章',m=>{
    rose(m,-1.64,7.817,.964,.218,10,bronze);
    for(const s of signs)cornice(m,-1.64,8.121,.11+.921*s,1.921,11,chalk,.123);
  }],
  'it-florence':['花圣母三瓣后殿瓦脊',m=>{
    for(const [x,z] of [[5.12,-2.59],[5.12,2.59],[7.89,0]]){
      ribs(m,x,z,3.49,2.022,4.235,1.411,8,chalk,.042,tau/16);
      ribs(m,x,z,4.235,1.411,4.629,.021,8,chalk,.042,tau/16);
    }
  }],
  'it-milan':['米兰大教堂列尖窗',m=>{
    for(let j=-3;j<=3;j++){
      const x=j*.678,h=3.264+.811*Math.min(2,3-Math.abs(j));
      peak(m,x,h,6.57,.591,.437,chalk);
      m.box(x,h-.427,6.561,.023,.558,.047,limestone);
    }
  }],
  'at-vienna':['市政厅拱带角花',m=>{
    for(const s of signs){
      cornice(m,s*3.884,3.586,2.6,5.432,16,chalk,.197);
      rose(m,s*3.04,1.636,2.585,.136,6,bronze);
    }
  }],
  'cz-prague':['天文钟侧墙十二芒框',m=>{
    for(const [y,d] of [[1.99,.629],[.88,.425]]){
      const p=(a:number,r:number):V=>[-3.793,y+d*r*Math.cos(a),3.27+d*r*Math.sin(a)];
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        for(const s of signs)m.beam(p(a,.946),p(a+s*tau/24,.681),.014,bronze);
      }
    }
  }],
  'hu-budapest':['国会穹顶拱间石环',m=>{
    m.lathe(0,0,[[5.524,2.277],[5.616,2.459],[5.687,2.462],[5.741,2.263]],chalk,0,32);
    ribs(m,0,0,5.471,2.31,5.652,2.45,16,limestone,.066,tau/32);
  }],
  'de-munich':['木偶钟楼双层铜花栏',m=>{
    for(const h of [2.38,3.35]){
      const ring=(r:number,y:number)=>row(19,i=>[-1.12+r*Math.cos(i*Math.PI/18),h+y,1.96+r*Math.sin(i*Math.PI/18)]);
      m.surface([ring(.717,.122),ring(.722,.178),ring(.688,.205)],bronze,0,false);
      for(const p of ring(.701,.201))m.beam(p,[p[0],p[1]+.13,p[2]],.014,jade);
    }
  }],
  'dk-copenhagen':['新港山墙吊货梁',m=>{
    canalHouses.forEach((h,i)=>{
      const x=(i-5.5)*1.64;
      m.box(x,h+.294,.963,.099,.09,.386,cedar);
      m.beam([x,h+.084,.864],[x,h+.315,1.084],.028,iron);
      m.beam([x,h+.306,1.126],[x,h+.029,1.126],.008,bronze);
    });
  }],
  'no-oslo':['歌剧院冰晶顶格',m=>{
    for(let j=-7;j<8;j++){
      const x=1.41+j*.309;
      m.beam([x,3.132,.241],[x+.285,4.397,.241],.019,steel);
      m.beam([x-.012,4.412,.241],[x+.233,3.143,.241],.013,chalk);
    }
    m.box(1.41,3.107,.237,4.846,.053,.078,iron);
  }],
  'ie-dublin':['圣殿街红砖檐托',m=>{
    [4.02,4.74,4.36,4.97,3.94].forEach((h,i)=>cornice(m,(i-2)*2.64,h+.135,1.244,2.521,8,i===2?bronze:chalk,.193));
  }],
  'be-brussels':['大广场列拱滴花',m=>{
    for(const s of signs)for(let i=0;i<9;i++){
      const x=s*(1.39+i*.784);
      m.box(x,1.301,-2.184,.229,.101,.173,bronze);
      m.beam([x,1.378,-2.137],[x,1.546,-2.137],.09,chalk,0,.023);
    }
  }],
  'is-reykjavik':['风琴柱浅石压边',m=>{
    for(const s of signs)for(let i=0;i<=16;i++){
      const x=s*(.872+.21*i),z=1.831-.036*i,h=organHeight(i);
      m.beam([x,.397,z+.203],[x,h-.079,z+.203],.026,steel,0,.049);
    }
  }],
  'cn-dunhuang':['沙州门市绛色挑檐',m=>{
    cornice(m,0,1.637,-.605,4.383,17,cedar);
    for(const s of signs)peak(m,s*1.384,1.646,-.563,1.432,.251,bronze);
    rose(m,0,1.712,-.496,.18,8,bronze);
  }],
  'cn-kashgar':['艾提尕尔绿釉花砖',m=>{
    for(let i=-5;i<=5;i++){
      const x=i*.226;
      m.surface([row(4,j=>[x+.094*Math.cos(j*tau/4),2.962+.098*Math.sin(j*tau/4),.738]),row(4,j=>[x+.046*Math.cos(j*tau/4),2.962+.047*Math.sin(j*tau/4),.764])],chalk);
    }
    cornice(m,0,3.094,.733,2.72,16,bronze,.088);
  }],
  'cn-qinhuangdao':['鹰角亭山台扇栏',m=>{
    const arc=(h:number)=>row(17,i=>[-.76+1.576*Math.cos(i*Math.PI/16),h,-.34+1.576*Math.sin(i*Math.PI/16)]);
    m.surface([arc(1.912),arc(1.966)],cedar,0,false);
    for(const p of arc(1.604))m.beam(p,[p[0],2.029,p[2]],.031,brick);
  }],
  'cn-kaifeng':['龙亭御道双层踏跺栏',m=>{
    for(const s of signs){
      for(const y of [.44,.658])m.beam([1.193*s,y,4.445],[1.193*s,y+1.524,1.045],.043,chalk);
      for(let j=0;j<=9;j++)m.box(1.193*s,.313+.169*j,4.445-.377*j,.092,.433,.092,limestone);
    }
  }],
  'cn-jingdezhen':['御窑拱窗内收砖环',m=>{
    for(const [x,z,h,d] of [[-4,-.97,1.28,5.7],[-1.41,.69,2,6.41],[1.1,-.83,1.71,5.1],[3.73,.14,1.13,6.48]]){
      const arc=(f:number,k:number)=>row(21,i=>[x+(1.18-f)*Math.cos(Math.PI*i/20),.26+(1.23*h-f)*Math.sin(Math.PI*i/20),z+d*.5+k]);
      m.surface([arc(.119,.071),arc(.177,.091),arc(.185,.027)],limestone,0,false);
    }
  }],
  'cn-beihai':['北海骑楼成对山花',m=>{
    for(let j=0;j<6;j++){
      const x=-2.52+7.04*((j+.5)/6-.5),h=2.26*(1+.083*Math.sin(j*4-2.52));
      peak(m,x,h,-.481,1.041,.306,j%2?chalk:jade);
      m.box(x,h-.055,-.508,1.098,.098,.119,limestone);
    }
  }],
  'cn-zhangye':['木塔隔层檐下斜拱',m=>{
    for(let i=0;i<9;i+=2){
      const y=.24+i*.395,r=.97*(1-.47*i/9);
      ribs(m,-.53,0,y+.089,r*.695,y+.287,r*.954,8,cedar,.027,tau/16);
    }
  }],
  'cn-chengde':['普宁重阁额枋铜纹',m=>{
    for(const [y,z,w] of [[1.241,1.789,4.616],[2.961,1.36,3.125],[4.04,.956,2.155]]){
      for(const s of signs){
        m.box(s*w*.368,y,z,.236*w,.049,.043,bronze);
        rose(m,s*w*.341,y,z+.029,.086,4,jade);
      }
    }
  }],
  'cn-datong':['华严大殿正脊鸱吻',m=>{
    crest(m,0,3.135,-1.18,4.281,.689,iron);
    cornice(m,0,2.036,.62,6.594,22,cedar,.154);
  }],
  'tw-taichung':['湖心亭八方亭檐撑',m=>{
    for(const x of [-1.41,1.41]){
      ribs(m,x,0,1.091,.748,1.373,1.132,8,cedar,.031);
      m.lathe(x,0,[[1.318,1.199],[1.371,1.221],[1.396,1.191]],chalk,0,8);
    }
  }],
  'tw-tainan':['赤崁楼红砖月台花栏',m=>{
    for(const s of signs){
      const z=-.76+s*.87+2.199;
      for(let i=-6;i<=6;i++){
        const x=s*2.51+i*.31;
        m.beam([x-.118,1.376,z],[x+.118,1.618,z],.021,brick);
        m.beam([x+.118,1.376,z],[x-.118,1.618,z],.021,brick);
      }
    }
  }],
};
