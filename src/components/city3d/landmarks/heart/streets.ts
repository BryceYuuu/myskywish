import {DistrictModel,signs,ivory,wood,slate,tau,type V} from '../district-kit';
import {walkers} from '../street-life';
import {bed,bronze,dark,granite,hangingLight,pale,saffron,sign,stair} from './details';

function shop(m:DistrictModel,x:number,z:number,w:number,h:number,awning:number){
  m.box(x,.239,z,w,.127,.431,wood);
  m.box(x,.364,z,w+.085,.034,.481,dark);
  for(const a of signs)for(const b of signs)m.box(x+a*(w/2-.058),.24,z+b*.211,.056,h-.241,.052,wood);
  m.box(x,h-.068,z+.203,w+.048,.073,.079,dark);
  m.surface([[-.438,h],[0,h+.246],[.438,h-.047]].map(([v,y]):V[]=>signs.map(t=>[x+t*(w/2+.15),y,z+v])),awning,2,false);
  m.box(x,h+.244,z,w+.418,.039,.048,dark);
  m.box(x,h-.122,z+.437,w+.315,.075,.026,awning);
  for(const s of signs)hangingLight(m,x+s*(w*.5-.073),h-.24,z+.351,.066);
}

export function zhenjiang(m:DistrictModel){
  sign(m,['西','津','渡'],0,1.657,.038,.169);
  sign(m,['醋','坊'],-3.44,1.107,.108,.161);
  sign(m,['面','馆'],3.44,1.302,.108,.161);
  m.box(0,1.778,-.61,2.34,.081,1.58,granite,14);
  for(const s of signs){
    const x=s*3.584,z=1.184;
    shop(m,x,z,2.141,.967,s<0?0x336169:0x993e2d);
    for(let j=-2;j<=2;j++){
      const u=x+j*.338;
      if(s<0){
        m.lathe(u,z,[[.396,.071],[.463,.11],[.587,.103],[.622,.068]],0x6f4231,0,9);
        m.lathe(u,z,[[.619,.069],[.632,.076],[.669,.021]],0xa52a23,0,9);
        m.box(u,.481,z+.109,.117,.063,.016,pale);
      }else{
        for(let n=0;n<3+(j%2);n++){
          const y=.397+.035*n;
          m.lathe(u,z,[[y,.042],[y+.05,.084],[y+.05,.066],[y+.014,.037]],ivory,19,8);
          m.lathe(u,z,[[y+.036,.074],[y+.047,.086]],0x344c79,0,8);
        }
      }
    }
    m.box(s*.928,.257,.091,.067,1.131,.054,wood);
    m.box(s*.923,1.384,.218,.139,.061,.559,wood);
    hangingLight(m,s*.921,1.114,.417,.102);
    // A second run of shopfronts is visible through the arched gate.
    for(let j=0;j<3;j++){
      const a=s*(1.896+j*1.834),h=1.212+.281*Math.sin(j+s);
      m.box(a,.239,-4.241,1.676,h,2.105,ivory,5);
      m.box(a,.328,-3.161,1.407,h-.21,.073,wood,23);
      m.surface([[-1.22,0],[0,.512],[1.22,0]].map(([v,b]):V[]=>
        signs.map(k=>[a+k*.919,h+.24+b,-4.241+v])),slate,2,false);
      m.box(a,h+.735,-4.241,1.944,.053,.124,slate);
      m.lamp(a+s*.52,h-.018,-3.043,.071);
    }
    m.tree(s*5.938,.241,1.162,.913);
    m.willow(s*6.204,.244,-2.582,.823);
    walkers(m,.245,[[s*3.07,1.892,0xae582f],[s*3.213,1.992,bronze],[s*4.032,1.812,ivory],[s*.347,-.128,0x405575]]);
  }
}

export function zunyi(m:DistrictModel){
  sign(m,['遵','义','会','议','会','址'],.07,1.092,.998,.176);
  m.box(.07,.236,1.019,1.863,.102,.416,granite,14);
  stair(m,.07,.24,1.238,1.877,.095,3,.094);
  m.box(.07,.283,.373,.558,.642,.059,0x57291d);
  for(const side of signs){
    m.box(.07+side*.124,.354,.411,.206,.476,.024,0x713426,23);
    bed(m,side*1.446,.243,1.833,.97,.622);
    // Low white garden walls with pierced window panels behind the arcades.
    m.box(side*3.438,.239,-3.571,6.852,1.237,.233,ivory,14);
    m.box(side*3.438,1.441,-3.571,6.964,.165,.414,slate,2);
    for(let i=0;i<4;i++){
      const x=side*(.781+i*1.543);
      m.box(x,.635,-3.429,.924,.437,.067,slate);
      for(let j=-3;j<=3;j++)m.box(x+j*.117,.638,-3.392,.039,.433,.03,ivory);
    }
    m.tree(side*5.841,.243,1.446,.954);
    m.blossom(side*5.912,.244,-2.39,1.012);
    m.tree(side*3.691,.245,-2.447,.809);
    for(const j of [1,3]){
      const x=.07+side*j*5.45/9;
      m.box(x,.825,.603,.092,.089,.093,dark);
      m.lamp(x,.78,.598,.055);
    }
    walkers(m,.244,[[side*.704,1.866,0x354456],[side*.786,2.034,ivory],[side*3.47,.839,0x874032]]);
  }
  // Right wing, following the hip-and-gable annex across the court.
  m.box(4.736,.239,-.956,2.733,1.075,2.032,0x934431,5);
  m.roof(4.736,1.314,-.956,3.207,2.566,.721,slate);
  for(let j=-1;j<=1;j++){
    m.box(4.736+j*.842,.391,.073,.662,.779,.066,ivory,14);
    m.box(4.736+j*.842,.439,.114,.559,.687,.069,wood,23);
  }
  bed(m,4.845,.244,.751,2.141,.636);
  walkers(m,1.139,[[1.608,.688,ivory],[1.744,.647,0x495461]]);
}

function vase(m:DistrictModel,x:number,y:number,z:number,h:number,s:number){
  const r=h*(.328+.086*Math.cos(s));
  const shape:[number,number][]=[[0,.622],[.091,.658],[.277,.941],[.491,1],[.827,.36],[.957,.394],[1,.552],[1,.372],[.952,.298]];
  m.lathe(x,z,shape.map(([a,b])=>[y+a*h,r*b]),0xe2ecdd,19,10);
  m.lathe(x,z,[[y+.284*h,.968*r],[y+.437*h,1.012*r]],0x315799,0,10);
  m.lathe(x,z,[[y+.918*h,.413*r],[y+.967*h,.45*r]],0x35559a,0,10);
  m.lathe(x,z,[[y+.103*h,.708*r],[y+.132*h,.757*r]],0x35559a,0,10);
  m.lathe(x,z,[[y+.618*h,.776*r],[y+.676*h,.672*r]],0x35559a,0,10);
  for(let j=-1;j<=1;j++){
    const a=j*.698;
    m.orb(x+.943*r*Math.sin(a),y+.366*h,z+.943*r*Math.cos(a),.139*r,.177*r,ivory,0,5,2);
  }
}

export function jingdezhen(m:DistrictModel){
  sign(m,['御','窑','厂'],-1.41,1.911,4.003,.215);
  // Cobalt-and-white finished ware along the west wall. Keep the central kiln
  // entrance open and leave the original three jars behind the potter's table.
  shop(m,-4.338,3.649,1.894,1.213,0x435877);
  for(let i=-2;i<=2;i++)vase(m,-4.338+.305*i,.397,3.659,.259+.072*Math.sin(i*3+1),i);
  for(let i=0;i<3;i++)vase(m,-4.819+.442*i,.245,4.182,.357+.102*Math.cos(i*2),i);
  m.box(1.139,.24,2.839,2.076,.182,.873,0x8d5140,5);
  m.box(1.139,.42,2.839,2.142,.057,.922,granite);
  for(let j=0;j<3;j++){
    const x=.483+.663*j;
    m.lathe(x,2.858,[[.476,.227],[.516,.266],[.516,0]],wood,0,12);
    vase(m,x,.522,2.858,.55+.22*Math.cos(j),j);
  }
  for(const [x,z] of [[-4,1.94],[-1.41,3.98],[1.1,1.79],[3.73,3.46]]){
    for(const s of signs){
      m.box(x+s*.522,.285,z+.024,.068,.741,.114,0x633c2d);
      m.lamp(x+s*.744,.755,z+.104,.062);
    }
    m.box(x,1.039,z+.024,1.151,.07,.116,dark);
  }
  for(let i=0;i<3;i++){
    const z=-3.576+1.891*i;
    m.box(6.298,.242,z,2.106,1.559,1.756,0xb17053,5);
    m.box(5.224,.398,z,.093,1.156,1.392,wood,23);
    m.roof(6.298,1.788,z,2.668,2.039,.578,slate);
    m.tree(-7,.242,z,.721);
  }
  m.blossom(-3.065,.24,-4.902,.81);
  walkers(m,.243,[[-3.316,3.892,ivory],[-3.12,3.763,0x365996],[.024,3.371,wood],[.108,3.501,bronze]]);
  walkers(m,.282,[[-.535,4.426,0x345a88],[-.374,4.467,ivory]]);
}

function trellis(m:DistrictModel,x:number,z:number,length:number){
  const n=Math.ceil(length/.464);
  for(const side of signs){
    m.box(x,1.188,z+side*.484,length+.203,.091,.076,wood);
    for(let j=-1;j<=1;j++)m.box(x+j*length*.464,.242,z+side*.484,.075,.946,.084,wood);
  }
  for(let j=0;j<=n;j++){
    const v=x+(j/n-.5)*length;
    m.box(v,1.266,z,.068,.058,1.327,dark);
    m.orb(v,1.32,z+.32*Math.sin(j*1.65),.362,.116,j%2?0x668046:0x445f36,0,7,3);
    if(j===0||j===n)continue;
    const y=.94+.071*Math.cos(j*2.13),q=z+.487;
    m.beam([v,1.233,q],[v,y+.11,q],.011,bronze);
    m.lathe(v,q,[[y-.112,.017],[y+.03,.065],[y+.084,.076],[y+.114,.043]],j%3?0x593650:0x7c8542,0,7);
    for(let i=0;i<8;i++){
      const a=i*2.4,r=.026+.0055*i;
      m.orb(v+r*Math.cos(a),y-.091+i*.025,q+r*Math.sin(a),.043,.045,j%3?0x764b74:0x8c9946,0,5,3);
    }
  }
}

export function turpan(m:DistrictModel){
  const x=1.71,blue=0x347080;
  // Turquoise brick returns and star tiles set inside the recessed portal.
  for(const s of signs){
    m.box(x+s*1.053,.246,.36,.19,2.119,.047,blue,14);
    for(let j=0;j<9;j++){
      const a=x+s*1.051,b=.39+j*.225;
      m.beam([a-.079,b,.398],[a,b+.087,.398],.014,pale);
      m.beam([a+.079,b,.398],[a,b+.087,.398],.014,pale);
    }
    m.box(x+s*.293,.276,-.058,.56,1.134,.118,0x754328,23);
    m.box(x+s*.293,.291,.012,.071,1.111,.068,wood);
    m.lamp(x+s*.849,1.443,.314,.069);
  }
  m.box(x,2.239,.375,2.385,.124,.047,blue,14);
  m.box(x,2.365,.338,2.498,.064,.177,pale,14);
  m.box(x,1.319,-.161,1.796,.906,.187,0xb27a4a,5);
  const ring=(r:number)=>Array.from({length:17},(_,i):V=>{
    const a=tau*i/16,k=i%2?r*.724:r;
    return [x+k*Math.cos(a),1.548+k*Math.sin(a),-.054];
  });
  m.surface([ring(.214),ring(.339)],blue,14,false);
  m.surface([ring(.339),ring(.375)],saffron,17,false);
  stair(m,x,.24,.357,1.767,.14,4,.114);
  trellis(m,-5.318,1.274,3.776);
  trellis(m,5.762,.938,3.088);
  for(const a of [-6.375,-4.798,5.931]){
    m.box(a,.24,1.239,.981,.193,.503,0x984d37,5);
    m.box(a,.433,1.239,1.024,.037,.547,0x386876);
  }
  for(let j=-3;j<=3;j++){
    const x=1.752*j;
    m.box(x,.241,-4.498,1.556,1.189,1.911,0xad7251,5);
    for(let i=-2;i<=2;i++)m.box(x+i*.245,.539,-3.526,.111,.563,.048,0x593426);
    m.box(x,1.399,-4.499,1.666,.094,2.068,0xddba7e,14);
  }
  m.tree(-6.993,.24,-2.216,1.116);
  m.tree(6.959,.241,-2.578,.922);
  walkers(m,.245,[[-5.412,2.084,blue],[-5.252,2.066,ivory],[-.267,1.467,0x8d4b32],[.884,1.165,blue],[1.056,1.193,dark],[4.591,1.883,ivory]]);
}
