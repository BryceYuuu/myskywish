import {signs, tau, type DistrictModel as M, type V} from '../landmarks/district-kit';
import {arenaBays, arenaHeight, arenaPoint} from '../landmarks/harbour-lights';
import {parkRoof,theatreRim} from '../landmarks/city-quays';
import {capeHouse} from '../landmarks/city-courts';
import {canalHouses} from '../landmarks/winter-spires';
import {organHeight} from '../landmarks/city-lanes';

// Recessed strips, cut-glass panels and faceted lenses share the district's
// dusk shader. They add no point lights or geometry to the sprite pass.
const gold=0xffac39, ivory=0xffde9a, aqua=0x6cdded, red=0xff5739, jade=0x48d6b8, cobalt=0x5d8df7;
function lens(m:M,x:number,y:number,z:number,r:number,c=gold){
  m.orb(x,y,z,r,r*1.19,c,c===gold?1:17,5,2);
}
function strip(m:M,a:V,b:V,r:number,c=ivory){
  m.beam(a,b,r,c,c===gold?10:17);
}
function rim(m:M,x:number,z:number,y:number,r:number,h:number,n:number,c:number){
  m.lathe(x,z,[[y,r],[y+h,r]],c,17,n);
}
function glass(m:M,x:number,y:number,z:number,w:number,h:number,c=ivory){
  const a=x-w/2,b=x+w/2,top=y+h;
  m.surface([[[a,y,z],[b,y,z]],[[a,top,z],[b,top,z]]],c,21,false);
}
// Diamond-cut inserts, positioned relative to a stone rail or lintel.
function jewel(m:M,x:number,y:number,z:number,w:number,c:number,h=w){
  m.surface([[[x-w,y,z],[x,y+h,z]],[[x,y-h,z],[x+w,y,z]]],c,17,false);
}
export const worldLight:Record<string,[string,(m:M)=>void]>={
  'in-mumbai':['印度门三盏太阳心灯',m=>{
    for(const x of [-.59,0,.59])lens(m,x,2.885,1.341,.039);
    strip(m,[-1.223,3.052,1.348],[1.223,3.052,1.348],.014,ivory);
  }],
  'in-new-delhi':['陵台菱格琥珀芯',m=>{
    for(const s of signs)for(let j=-6;j<=6;j++)jewel(m,j*.681,.911,s*4.791,.055,j%2?gold:ivory,.041);
  }],
  'it-rome':['天幕座内嵌烛光',m=>{
    for(let i=0;i<arenaBays;i+=3)if(arenaHeight(i)===3){
      const a=(i+.5)*tau/arenaBays;
      strip(m,arenaPoint(a,4.628,.301),arenaPoint(a,4.735,.326),.036,gold);
    }
  }],
  'jp-kyoto':['金阁水廊脚灯',m=>{
    for(let j=-6;j<=6;j++)glass(m,j*.217,.337,1.108,.132,.043,j%3?ivory:gold);
    for(const s of signs)lens(m,s*1.299,.589,1.048,.029);
  }],
  'jp-tokyo':['展望台下缘朱红灯圈',m=>{
    rim(m,0,0,14.527,2.579,.091,32,red);
    rim(m,0,0,24.652,1.189,.074,24,ivory);
  }],
  'ke-nairobi':['圆厅铜顶分瓣光',m=>{
    for(let i=0;i<12;i++){
      const t=i*tau/12,c=Math.cos(t),s=Math.sin(t);
      strip(m,[-4.44+.722*c,2.332,1.28+.722*s],[-4.44+1.185*c,2.012,1.28+1.185*s],.019,gold);
    }
  }],
  'kr-seoul':['南山塔碧蓝冠灯',m=>{
    rim(m,0,0,14.663,1.413,.107,28,aqua);rim(m,0,0,15.358,.662,.086,20,ivory);
  }],
  'mx-mexico-city':['穹顶蜂蜜色裙光',m=>{
    for(const x of [-2.53,2.53])rim(m,x,2.51,3.066,.96,.074,22,gold);
  }],
  'ng-lagos':['马鞍边檐双色灯片',m=>{
    for(let i=0;i<18;i++){
      const a=(2*i+.5)*tau/36,[x,y,z]=theatreRim(a);
      strip(m,[x*1.017,y-.283,z*1.018],[x*1.02,y-.087,z*1.02],.034,i%2?aqua:gold);
    }
  }],
  'nl-amsterdam':['博物馆花窗拼色芯',m=>{
    for(const s of signs)for(let i=0;i<9;i++){
      const a=(i+.5)*tau/9;
      jewel(m,.142*Math.cos(a),4.085+.142*Math.sin(a),s*2.848,.04,i%2?aqua:ivory);
    }
  }],
  'nz-auckland':['天空塔双层冰蓝环',m=>{
    rim(m,0,0,17.523,2.602,.076,32,aqua);rim(m,0,0,21.975,1.535,.094,24,cobalt);
  }],
  'nz-wellington':['蜂巢风向台小灯',m=>{
    for(let j=0;j<6;j++)lens(m,.804*Math.cos(j*tau/6),6.799,.804*Math.sin(j*tau/6),.042,j%2?ivory:gold);
  }],
  'pe-lima':['双钟金冠横带',m=>{
    for(const x of [-2.88,2.88]){
      rim(m,x,.64,5.135,.683,.05,16,ivory);
      lens(m,x,6.006,.64,.051);
    }
    lens(m,0,3.017,1.69,.043);
  }],
  'ph-manila':['钟楼砂石转角灯',m=>{
    for(let j=0;j<4;j++)for(const s of signs){
      const w=1.74-.122*j;
      glass(m,-3.29+s*w*.458,1.021+j*1.19,.789+w*.5,.065,.169,gold);
    }
  }],
  'pt-lisbon':['黄拱廊暗藏灯带',m=>{
    for(const s of signs)strip(m,[s*2.222,1.859,-4.631],[s*6.811,1.859,-4.631],.024,gold);
  }],
  'se-stockholm':['红塔铜冠镶灯',m=>{
    for(const s of signs){
      strip(m,[4.438,7.417,2.46+s*1.21],[6.702,7.417,2.46+s*1.21],.018,ivory);
      for(let i=0;i<5;i++)jewel(m,4.722+i*.425,7.312,2.46+s*1.169,.044,gold);
    }
  }],
  'th-bangkok':['八叶塔尖瓷光',m=>{
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      lens(m,1.347*Math.cos(a),4.818,1.347*Math.sin(a),.057,j%2?jade:gold);
    }
  }],
  'tr-istanbul':['四塔宣礼台环窗',m=>{
    for(const x of signs)for(const z of signs)rim(m,4.73*x,5.19*z,5.529,.444,.059,12,ivory);
  }],
  'vn-hanoi':['剧院酒金腰檐灯',m=>{
    for(let j=-8;j<=8;j++)if(j)glass(m,j*.235,3.001,3.828,.162,.081,j%2?ivory:gold);
  }],
  'za-cape-town':['彩屋门楣铜灯芯',m=>{
    for(let j=-3;j<=3;j++)for(const s of signs){
      const {x,z,base}=capeHouse(j,s);
      strip(m,[x-.689,base+1.073,z-s*1.754],[x-.14,base+1.073,z-s*1.754],.019,ivory);
    }
  }],
  'gr-athens':['石梁底面琥珀线',m=>{
    for(const s of signs)for(let i=-6;i<=6;i+=2)glass(m,.2025*i,1.566,s*3.449,.086,.019,gold);
  }],
  'jp-osaka':['空中花园环廊踏灯',m=>{
    for(let i=0;i<32;i+=2){
      const a=tau*i/32,x=Math.cos(a),z=Math.sin(a);
      strip(m,[1.898*x,17.18,1.898*z],[2.41*x,17.18,2.41*z],.021,i%4?aqua:ivory);
    }
  }],
  'jp-sapporo':['钟台小山墙彩灯',m=>{
    for(const s of signs)strip(m,[.779*s,1.497,3.34],[0,1.953,3.34],.012,jade);
    lens(m,0,1.594,3.356,.041);
  }],
  'jp-fukuoka':['镜塔三角冠蓝边',m=>{
    const p=(j:number,y:number):V=>[2.174*Math.cos(tau*(j+.5)/3),y,2.131*Math.sin(tau*(j+.5)/3)];
    for(let i=0;i<3;i++)for(const h of [12.544,15.804])strip(m,p(i,h),p(i+1,h),.042,h>15?ivory:aqua);
  }],
  'jp-naha':['朱檐托座金钉',m=>{
    for(let i=-6;i<=6;i++)jewel(m,i*.519,2.256,.207,.037,gold,.052);
  }],
  'kr-busan':['龙头塔蓝瓦下檐',m=>{
    rim(m,0,0,11.047,1.568,.045,32,aqua);
    for(let i=0;i<8;i++)jewel(m,.91*Math.sin(i*tau/8),10.524+.11*Math.cos(i*tau/8),1.463,.031,ivory);
  }],
  'th-chiang-mai':['莲瓣座金光环',m=>rim(m,-3.36,-3.38,2.326,1.642,.038,32,gold)],
  'th-phuket':['五脚基粉彩门灯',m=>{
    for(let i=-3;i<=3;i++){
      const x=-1.49+i*(8.91/7),h=1.96*(1+.083*Math.sin((i+3)*4-1.49));
      jewel(m,x,h+.066,.091,.083,i%2?jade:gold,.057);
    }
  }],
  'vn-ho-chi-minh-city':['停机坪绿色定位灯',m=>{
    for(let j=0;j<16;j++)strip(m,[3.46+1.513*Math.cos(j*tau/16),18.117,1.513*Math.sin(j*tau/16)],[3.46+1.518*Math.cos(j*tau/16),18.205,1.518*Math.sin(j*tau/16)],.022,j%4?jade:red);
  }],
  'vn-da-nang':['韩市场半轮朝阳',m=>{
    for(let i=0;i<12;i++){
      const p=(j:number):V=>[2.912*Math.cos(j*Math.PI/12),1.915+.589*Math.sin(j*Math.PI/12),.894];
      strip(m,p(i),p(i+1),.015,gold);
    }
    lens(m,0,1.915,.926,.058);
  }],
  'id-bali':['莲座琥珀点光',m=>{
    for(let i=0;i<8;i++)lens(m,.739*Math.cos((i+.25)*tau/8),3.468,.739*Math.sin((i+.25)*tau/8),.035);
  }],
  'qa-doha':['光井弧眉下藏灯',m=>{
    for(const s of signs){
      glass(m,s*.61,5.932,1.442,.836,.048);
      strip(m,[s*.237,6.014,1.474],[s*1.023,6.014,1.474],.016,gold);
    }
  }],
  'np-kathmandu':['方塔朱金窗带',m=>{
    for(const s of signs)for(let j=-4;j<=4;j++)jewel(m,.146*j,3.223,s*.814,.046,j%2?red:gold,.029);
  }],
  'us-washington':['国会山柱间高窗',m=>{
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      strip(m,[1.813*Math.cos(a),3.38,-.19+1.813*Math.sin(a)],[1.821*Math.cos(a),4.347,-.19+1.821*Math.sin(a)],.031,ivory);
    }
  }],
  'us-miami':['布里克尔彩色八面檐',m=>{
    for(const [x,z,h,r,c] of [[-6,-2,16,2.57,aqua],[.36,-.9,24,3.08,red],[6.91,-3.5,19,2.91,jade],[-3.66,3,9,1.71,ivory]]){
      const face=(y:number)=>Array.from({length:8},(_,i):V=>[x+r*.873*Math.cos(tau*(i+.5)/8),y,z+r*.62*Math.sin(tau*(i+.5)/8)]);
      m.surface([face(h-.092),face(h+.041)],c,17);
    }
  }],
  'us-las-vegas':['云霄飞碟红蓝双环',m=>{
    rim(m,0,0,22.354,3.534,.094,28,red);rim(m,0,0,24.308,3.319,.093,28,cobalt);
  }],
  'us-philadelphia':['市政四翼檐灯',m=>{
    for(const s of signs)for(const t of signs)for(let i=-4;i<=4;i++)glass(m,t*2.947+i*.343,3.769,s*6.475,.22,.043,ivory);
  }],
  'us-houston':['球场弦杆照明板',m=>{
    for(let i=-7;i<=7;i++){
      const [x,y,z]=parkRoof(i/8,-3.143);
      glass(m,x,y-.786,z+.099,.136,.089,i%4?ivory:aqua);
    }
  }],
  'us-atlanta':['放映厅霓虹箭头',m=>{
    for(let j=0;j<7;j++)for(const s of signs)strip(m,[-2.51,2.069+j*.223,2.829],[-2.51+s*.119,2.158+j*.223,2.829],.013,j%2?red:ivory);
  }],
  'us-san-diego':['卷铁拱心煤气灯',m=>{
    for(const s of signs){
      lens(m,1.891*s,2.234,2.29,.071);
      strip(m,[1.891*s,2.279,2.291],[1.891*s,2.566,2.291],.01,ivory);
    }
  }],
  'us-honolulu':['宫廊珍珠壁灯',m=>{
    for(const s of signs)for(const x of [-2.51,0,2.51])lens(m,x,2.786,-.236+s*2.143,.049);
  }],
  'us-new-orleans':['双塔百叶窗暖光',m=>{
    for(const s of signs)for(const y of [1.21,2.29]){
      for(let j=1;j<=5;j++)glass(m,s*1.039,y+j*.056+.02,2.052,.216,.022,ivory);
      jewel(m,s*1.039,y+.567,2.12,.033,gold,.045);
    }
  }],
  'us-denver':['州府金穹灯亭窗带',m=>{
    rim(m,0,0,7.452,.319,.356,16,ivory);rim(m,0,0,7.905,.427,.034,16,gold);
  }],
  'cn-sanya':['五帆弧顶水蓝弦',m=>{
    for(let i=-2;i<=2;i++){
      const h=10.48-.79*Math.abs(i);
      const row=(y:number)=>Array.from({length:16},(_,j):V=>{
        const a=(j+.5)*tau/16+y*.049;
        return [i*5.26+1.762*Math.cos(a),y,-1.85+.53*i*i+1.041*Math.sin(a)];
      });
      m.surface([row(h*.92-.067),row(h*.92+.015)],i%2?ivory:aqua,17);
    }
  }],
  'cn-zhuhai':['日月贝珠白外弧',m=>{
    for(const [x,z,r,a] of [[-4.9,-.6,5.5,-.13],[5.83,1.2,3.67,.19]]){
      const arc=(k:number)=>Array.from({length:37},(_,i):V=>{
        const u=(i/36*1.286-.143)*Math.PI,t=k*Math.sin(u),v=r*k*Math.cos(u)*(.94+.19*t);
        return [x+v*Math.cos(a)+r*.083*Math.sin(a),1.16+r*(.74+t),z-v*Math.sin(a)+r*.083*Math.cos(a)];
      });
      m.surface([arc(.994),arc(1.007)],x>0?aqua:ivory,17,false);
    }
  }],
  'cn-wuxi':['水榭临河檐带',m=>{
    for(const s of signs)for(const j of [-2,-1,1,3])strip(m,[s*2.074,1.347,j*2.54-1.017],[s*2.074,1.347,j*2.54+1.017],.018,gold);
  }],
  'cn-yangzhou':['城垛青砖暗灯',m=>{
    for(const s of signs)for(let i=0;i<5;i++)glass(m,s*(1.484+.451*i),1.807,.939,.107,.065,gold);
  }],
  'cn-shaoxing':['拱桥栏柱下嵌灯',m=>{
    for(const s of signs)for(let i=-4;i<=4;i+=2)glass(m,.56*i,1.168-.0424*i*i,.31+s*.611,.117,.047,gold);
  }],
  'cn-quanzhou':['双石塔金边踏台',m=>{
    for(const s of signs)rim(m,s*5.5,0,.403,(s<0?1.49:1.53)*1.559,.049,8,ivory);
  }],
  'cn-luoyang':['应天门朱阙灯眉',m=>{
    for(const s of signs)for(const [x,y,z,w] of [[6.21,3.143,1.323,3.793],[9.65,3.657,3.012,2.385]]){
      strip(m,[s*x-w*.5,y,z],[s*x+w*.5,y,z],.036,gold);
    }
    for(let j=-7;j<=7;j++)jewel(m,.412*j,3.784,1.518,.057,j%2?red:gold,.034);
  }],
  'cn-dali':['千寻塔隔层琥珀线',m=>{
    for(let i=1;i<16;i+=2){
      const r=1.34*(1-.47*i/16);
      rim(m,0,-1.4,.24+i*.3915+.211,r*1.021,.026,4,gold);
    }
  }],
  'cn-lijiang':['木府月台檐下暖窗',m=>{
    for(const [z,y,w] of [[-4.605,1.41,8.14],[1.175,.84,7.13],[7.43,.39,6.33]]){
      for(const s of signs)for(let j=0;j<4;j++)glass(m,s*(1.314+j*(w*.5-1.648)/3),y+.077,z+.055,.216,.061);
    }
  }],
  'cn-yantai':['世贸塔冠冰蓝骨线',m=>{
    for(let j=0;j<8;j++){
      const a=tau*(j+.5)/8,x=Math.cos(a),z=1.04*Math.sin(a);
      strip(m,[2.81*x-.3,27,z*2.81],[2.286*x-.3,29.56,z*2.286],.029,aqua);
      strip(m,[2.286*x-.3,29.56,z*2.286],[1.326*x-.3,31.36,z*1.326],.029,ivory);
    }
  }],
  'cn-weihai':['幸福门浪花水纹灯',m=>{
    for(let i=-8;i<=8;i++)jewel(m,i*.388,3.958+.304*Math.sin(i*.798),1.013,.066,i%2?ivory:aqua,.087);
  }],
  'tw-kaohsiung':['双翼港湾蓝边灯',m=>{
    for(const s of signs)for(const t of signs)for(const j of [2,5])strip(m,[2.021*s,14.033+.337*j,3.464*t],[.136*s,16.594+.293*j,3.464*t],.026,j===2?jade:aqua);
  }],
  'it-venice':['钟楼石章藏金灯',m=>{
    lens(m,-1.64,7.817,1.016,.055);
    for(const s of signs)strip(m,[-2.564,8.143,.11+s*.991],[-.716,8.143,.11+s*.991],.021,gold);
  }],
  'it-florence':['三瓣穹根翡翠环',m=>{
    for(const [x,z] of [[5.12,-2.59],[5.12,2.59],[7.89,0]])rim(m,x,z,3.466,2.008,.044,8,jade);
  }],
  'it-milan':['尖拱浅金花窗',m=>{
    for(let j=-3;j<=3;j++){
      const x=j*.678,h=3.264+.811*Math.min(2,3-Math.abs(j));
      jewel(m,x,h+.159,6.608,.063,j%2?aqua:ivory,.112);
      for(const s of signs)glass(m,x+.076*s,h-.397,6.583,.071,.324,ivory);
    }
  }],
  'at-vienna':['市政双翼檐下藏金',m=>{
    for(const s of signs)strip(m,[s*1.181,3.578,2.709],[s*6.564,3.578,2.709],.018,gold);
  }],
  'cz-prague':['星盘金线时间刻度',m=>{
    for(const [y,r] of [[1.99,.629],[.88,.425]])for(let j=0;j<8;j++){
      const a=j*tau/8,p=(d:number):V=>[-3.767,y+d*r*Math.cos(a),3.27+d*r*Math.sin(a)];
      strip(m,p(.965),p(.866),.012,j%2?aqua:gold);
    }
  }],
  'hu-budapest':['国会鼓座嵌钻灯',m=>{
    rim(m,0,0,5.64,2.484,.037,32,ivory);rim(m,0,0,5.704,2.417,.023,32,gold);
  }],
  'de-munich':['木偶钟台双圈灯',m=>{
    for(const h of [2.38,3.35])rim(m,-1.12,1.96,h+.153,.736,.031,18,gold);
  }],
  'dk-copenhagen':['新港阁楼吊钩提灯',m=>{
    canalHouses.forEach((h,i)=>glass(m,(i-5.5)*1.64,h-.049,1.135,.069,.097,i%3?ivory:gold));
  }],
  'no-oslo':['歌剧院斜窗冰蓝腰线',m=>{
    for(let i=-7;i<=7;i++){
      const x=1.41+.309*i;
      strip(m,[x,3.136,.279],[x+.136,3.74,.279],.013,i%3?aqua:ivory);
    }
  }],
  'ie-dublin':['酒吧街檐下暖光',m=>{
    [4.02,4.74,4.36,4.97,3.94].forEach((h,i)=>{
      const x=(i-2)*2.64;
      strip(m,[x-1.211,h+.116,1.349],[x+1.211,h+.116,1.349],.015,i===2?red:ivory);
    });
  }],
  'be-brussels':['大广场垂花金光',m=>{
    for(const s of signs)for(let i=0;i<9;i++)jewel(m,s*(1.39+i*.784),1.356,-2.091,.038,gold,.047);
  }],
  'is-reykjavik':['风琴阶梯蓝白光',m=>{
    for(const s of signs)for(let i=0;i<=16;i+=2){
      const h=organHeight(i),z=2.092-.036*i,x=s*(.872+.21*i);
      strip(m,[x,.488,z],[x,.427+(h-.42)*.712,z],.012,i%4?ivory:aqua);
    }
  }],
  'cn-dunhuang':['门市沙金花灯',m=>{
    for(const s of signs)lens(m,s*1.384,1.769,-.524,.049,red);
    lens(m,0,1.71,-.449,.063);
  }],
  'cn-kashgar':['绿釉窗格琥珀心',m=>{
    for(let j=-5;j<=5;j++)jewel(m,.226*j,2.962,.774,.046,j%2?gold:jade);
  }],
  'cn-qinhuangdao':['鹰角亭护栏灯笼',m=>{
    for(let j=0;j<=8;j++){
      const a=tau*j/16;
      lens(m,-.76+1.576*Math.cos(a),2.046,-.34+1.576*Math.sin(a),.046,j%2?gold:red);
    }
  }],
  'cn-kaifeng':['龙亭御道扶栏灯',m=>{
    for(const s of signs)strip(m,[1.193*s,.726,4.445],[1.193*s,2.25,1.045],.018,gold);
  }],
  'cn-jingdezhen':['御窑拱内釉蓝线',m=>{
    for(const [x,z,h,d] of [[-4,-.97,1.28,5.7],[-1.41,.69,2,6.41],[1.1,-.83,1.71,5.1],[3.73,.14,1.13,6.48]]){
      const arc=(r:number)=>Array.from({length:17},(_,i):V=>[x+(1.18-r)*Math.cos(Math.PI*i/16),.26+(1.23*h-r)*Math.sin(Math.PI*i/16),z+d*.5+.096]);
      m.surface([arc(.162),arc(.184)],x<0?ivory:aqua,17,false);
    }
  }],
  'cn-beihai':['骑楼山花贝壳灯',m=>{
    for(let j=0;j<6;j++){
      const x=-2.52+7.04*((j+.5)/6-.5),h=2.26*(1+.083*Math.sin(j*4-2.52));
      jewel(m,x,h+.094,-.457,.074,j%2?gold:jade,.068);
    }
  }],
  'cn-zhangye':['木塔铜檐五层灯',m=>{
    for(let j=0;j<9;j+=2)rim(m,-.53,0,.24+j*.395+.217,1.006*(1-.47*j/9),.023,8,ivory);
  }],
  'cn-chengde':['重阁翠纹金珠灯',m=>{
    for(const [y,z,w] of [[1.241,1.789,4.616],[2.961,1.36,3.125],[4.04,.956,2.155]])for(const s of signs)jewel(m,s*w*.341,y,z+.059,.027,gold);
  }],
  'cn-datong':['正脊鸱吻金芒',m=>{
    for(const s of signs){
      strip(m,[s*1.392,3.197,-1.129],[s*1.971,3.444,-1.114],.022,gold);
      strip(m,[s*1.971,3.444,-1.114],[s*2.125,3.827,-1.114],.022,gold);
    }
    strip(m,[-3.21,2.063,.706],[3.21,2.063,.706],.021,ivory);
  }],
  'tw-taichung':['双亭八面金环',m=>{
    for(const x of [-1.41,1.41]){
      rim(m,x,0,1.339,1.236,.039,8,gold);
      for(const s of signs)lens(m,x+s*.547,1.291,.547,.045,red);
    }
  }],
  'tw-tainan':['赤崁楼月台灯格',m=>{
    for(const s of signs)for(let j=-6;j<=6;j++)jewel(m,s*2.51+j*.31,1.49,-.76+.87*s+2.239,.033,j%2?red:ivory);
  }],
};
