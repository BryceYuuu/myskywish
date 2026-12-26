import {weldJoints} from './city-firs-weld';
import {princesFacade,princesPaving} from './princes-street';
import {DistrictModel,signs,tau,type V} from './district-kit';

const ashlar=0xb8ab91, limestone=0xdfccaa, carved=0x807660, slate=0x313d48;
const lead=0x546563, bronze=0xa57a3e, iron=0x171b24, glass=0xffcd7a;
const towerZ=2.08, dialY=5.03;

// Viewed from outside, positive u always points to the right, including on the rear dial.
function elevation(m:DistrictModel,side:number,z:number){
  const a=[1,0,-1,0][side],b=[0,1,0,-1][side];
  const at=(u:number,y:number,r:number):V=>[a*u+b*r,y,z+a*r-b*u];
  function block(u:number,y:number,r:number,w:number,h:number,d:number,c:number,k=0){
    const [x,,pz]=at(u,y,r);
    m.box(x,y,pz,a?w:d,h,a?d:w,c,k);
  }
  return {at,block};
}

function clock(m:DistrictModel,side:number){
  const face=elevation(m,side,towerZ);
  const at=(u:number,y:number,r:number)=>face.at(u*.373,dialY+(y-dialY)*.373,.557+(r-.718)*.373);
  // Concentric recessed stone, brass and enamel profiles, shared by all four façades.
  // Three facets per hour keep the bronze lip round. The sixty
  // minute strokes and all individually inset Roman numerals remain.
  const sides=36;
  function moulding(profile:number[][],c:number,k=0){
    m.surface(profile.map(([radius,depth])=>Array.from({length:sides},(_,i)=>
      at(radius*Math.sin(i*tau/sides),dialY+radius*Math.cos(i*tau/sides),depth))),c,k);
  }
  moulding([[.686,.718],[.686,.765],[.647,.8],[.624,.8],[.612,.778]],limestone,14);
  moulding([[.615,.778],[.593,.81],[.569,.811],[.563,.779]],bronze);
  moulding([[.57,.786],[.544,.794],[.528,.779]],iron);
  moulding([[.535,.774],[0,.774]],0xfffae3,27);
  moulding([[.358,.78],[.348,.78]],bronze);
  moulding([[.474,.78],[.466,.78]],iron);

  // Flat, tapered strokes keep the face legible without font downloads or a canvas texture.
  function stroke(t:number,u:number,v:number,x:number,y:number,w:number,end=w,depth=.785,c=iron){
    const length=Math.hypot(y-v,x-u),dx=(y-v)/length,dy=(u-x)/length;
    const point=(a:number,b:number):V=>at(a*Math.cos(t)+b*Math.sin(t),dialY+b*Math.cos(t)-a*Math.sin(t),depth);
    const row=(p:number,q:number,r:number)=>signs.map(s=>point(p+dx*s*r,q+dy*s*r));
    m.surface([row(u,v,w),row(x,y,end)],c,0,false);
  }
  for(let i=0;i<60;i++){
    const t=tau*i/60;
    stroke(t,0,i%5?.495:.475,0,.526,i%5?.005:.011);
  }
  for(let i=0;i<6;i++){
    const t=(i+.5)*tau/6;
    stroke(t,0,0,0,.219,.006);
    for(const s of signs)stroke(t,0,.219,s*.175,.303,.006);
  }
  const numerals=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  numerals.forEach((number,i)=>{
    const width=(letter:string)=>letter==='I'?.029:.061;
    let left=-[...number].reduce((n,c)=>n+width(c),0)/2;
    for(const c of number){
      const u=left+width(c)/2,t=i*tau/12;
      if(c==='I')stroke(t,u,.363,u,.457,.008);
      else {
        stroke(t,u-.023,.457,u+(c==='V'?0:.023),.363,.009);
        stroke(t,u+.023,.457,u-(c==='V'?0:.023),.363,.005);
      }
      for(const y of [.364,.457])stroke(t,left,y,left+width(c),y,.004);
      left+=width(c);
    }
  });
  for(const [angle,r] of [[9.913/12,.312],[55/60,.456]]){
    const t=angle*tau;
    stroke(t,0,-.096,0,r*.67,.02,.014,.8);
    stroke(t,0,r*.56,0,r*.75,.014,.037,.8);
    stroke(t,0,r*.75,0,r,.037,.002,.8);
  }
  m.orb(...at(0,dialY,.809),.011,.011,iron,0,10);
}

function tower(m:DistrictModel){
  const course=(y:number,w:number,h:number,c:number,k=14)=>m.box(0,y,towerZ,w,h,w,c,k);
  course(2.73,.963,2.84,ashlar);
  for(const [y,w,h] of [[4.49,1.052,.051],[4.59,1.114,.028],[4.624,1.184,.036],[4.69,1.01,.026],[5.324,1.066,.026]]){
    course(y,w,h,limestone);
  }
  for(let side=0;side<4;side++){
    const {block,at}=elevation(m,side,towerZ);
    // The long eastern arcade has three blind arches flanked by two recesses.
    for(let i=-2;i<=2;i++){
      const u=i*.146;
      const row=(r:number,z:number)=>Array.from({length:11},(_,j)=>at(u+r*Math.cos(Math.PI*j/10),4.37+r*Math.sin(Math.PI*j/10),z));
      m.surface([row(0,.488),row(.062,.488)],carved,14,false);
      m.surface([row(.06,.49),row(.064,.523),row(.078,.523)],limestone,14,false);
      block(u,4.252,.491,.122,.118,.024,carved,14);
      block(u-.072,4.248,.505,.024,.117,.044,limestone,14);
      block(u-.072,4.357,.512,.036,.021,.046,limestone);
    }
    for(const sign of signs){
      const u=sign*.314;
      // Paired brackets and drop carving under the principal cornice.
      for(const x of [.384,.449]){
        block(sign*x,4.291,.536,.041,.188,.052,limestone,14);
        m.beam(at(sign*x,4.292,.546),at(sign*x,4.482,.602),.019,limestone,14,.038);
        m.orb(...at(sign*x,4.336,.565),.028,.042,carved,14,6,3);
      }
      block(sign*.411,4.469,.55,.133,.051,.128,limestone,14);
      block(u,2.94,.486,.108,1.421,.016,carved,14);
      for(const y of [3.38,3.779,4.184]){
        block(u,y,.499,.056,.15,.014,limestone);
        block(u,y+.006,.508,.043,.138,.008,slate);
        block(u,y+.071,.515,.048,.005,.004,ashlar);
      }
      block(sign*.417,2.85,.487,.092,1.575,.082,ashlar,14);
      block(sign*.214,3.05,.488,.063,1.28,.053,ashlar,14);
    }
    for(let i=-7;i<=7;i++){
      block(i*.069,4.543,.525,.036,.054,.063,limestone,14);
      block(i*.069,4.599,.564,.028,.026,.039,carved);
    }
    block(0,4.67,.51,.518,.682,.07,ashlar,14);
    for(const y of [4.76,4.795,5.252,5.32])block(0,y,.548,.54,.023,.044,limestone,14);
    for(let i=-2;i<=2;i++)block(i*.116,5.277,.558,.028,.043,.029,limestone);
    for(const s of signs){
      block(.242*s,4.816,.54,.02,.424,.027,limestone,14);
      for(const y of [4.844,5.217])m.orb(...at(s*.19,y,.556),.019,.019,limestone,14);
      m.surface([[at(.269*s,5.345,.53),at(0,5.345,.53)],[at(.082*s,5.55,.53),at(0,5.55,.53)]],ashlar,14,false);
      m.beam(at(.264*s,5.346,.548),at(.081*s,5.555,.548),.011,limestone,14);
      block(s*.094,5.346,.541,.017,.227,.021,limestone,14);
      const scroll=[[.228,5.491],[.208,5.479],[.167,5.487],[.152,5.518],[.154,5.559],[.128,5.582]];
      for(let j=1;j<scroll.length;j++)m.beam(at(s*scroll[j-1][0],scroll[j-1][1],.53),at(s*scroll[j][0],scroll[j][1],.53),.01,limestone);
    }
    block(0,5.34,.51,.172,.245,.098,ashlar,14);
    block(0,5.57,.516,.303,.036,.101,limestone,14);
    const pediment=(r:number,z:number)=>Array.from({length:17},(_,i)=>at(r*Math.cos(Math.PI*i/16),5.61+r*Math.sin(Math.PI*i/16),z));
    m.surface([pediment(0,.541),pediment(.14,.541)],ashlar,14,false);
    m.surface([pediment(.124,.555),pediment(.139,.576),pediment(.152,.56)],limestone,14,false);
    block(0,5.671,.549,.123,.022,.026,limestone);
    block(0,5.73,.536,.041,.052,.037,limestone,14);
    m.orb(...at(0,5.805,.539),.03,.038,bronze);
    clock(m,side);
  }

  for(const sx of signs)for(const sz of signs){
    const x=sx*.455,z=towerZ+sz*.455;
    const ring=(y:number,r:number,h:number,c:number)=>m.lathe(x,z,[[y,r],[y+h,r],[y+h,.012]],c,14);
    m.lathe(x,z,[[4.35,.066],[4.49,.13],[4.556,.143],[4.62,.186],[4.66,.186],[4.69,.133],[5.098,.133],[5.151,.151]],ashlar,14);
    for(const y of [4.52,4.584,4.647,4.81,5.098,5.147])ring(y,y<4.69?.173:.146,.023,limestone);
    // Ogee turrets with raised gilded ribs.
    const profile:[number,number][]=[[5.168,.12],[5.21,.123],[5.25,.103],[5.296,.055],[5.329,.037]];
    m.lathe(x,z,profile,0x414531,28,12);
    for(const axis of [0,1]){
      const slit=(y:number,depth:number,w:number,h:number,c:number)=>
        m.box(x+sx*axis*depth,y,z+sz*(1-axis)*depth,axis?.011:w,h,axis?w:.011,c);
      slit(4.838,.124,.047,.211,limestone);
      slit(4.854,.131,.026,.182,iron);
    }
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      const p=([y,r]:number[]):V=>[x+r*Math.sin(a),y,z+r*Math.cos(a)];
      for(let j=1;j<profile.length;j++)m.beam(p(profile[j-1]),p(profile[j]),.006,0xe3bc6b,17);
    }
    ring(5.32,.046,.019,bronze);
    m.orb(x,5.369,z,.029,.039,bronze);
    m.box(sx*.346,5.34,towerZ+sz*.346,.162,.308,.162,ashlar,14);
    m.box(sx*.346,5.636,towerZ+sz*.346,.193,.027,.193,limestone,14);
    m.lathe(sx*.346,towerZ+sz*.346,[[5.651,.035],[5.693,.027]],limestone,14);
    m.orb(sx*.346,5.71,towerZ+sz*.346,.029,.056,bronze);
  }
  lantern(m);
}

function lantern(m:DistrictModel){
  const p=(t:number,r:number,y:number):V=>[r*Math.sin(t),y,towerZ+r*Math.cos(t)];
  const leadRoof:[number,number][]=[[5.46,.54],[5.692,.536],[5.922,.315],[6.038,.223],[6.09,.204]];
  m.lathe(0,towerZ,leadRoof,0x808995,28,8);
  for(let i=0;i<8;i++){
    const t=tau*(i+.5)/8;
    for(const step of [0,.33,.66]){
      const seam=leadRoof.map(([y,r]):V=>{
        const a=p(t,r,y),b=p(t+tau/8,r,y);
        return [a[0]+(b[0]-a[0])*step,y,a[2]+(b[2]-a[2])*step];
      });
      for(let j=1;j<seam.length;j++)m.beam(seam[j-1],seam[j],.004,0x344458);
    }
    m.beam(p(t,.533,5.69),p(t,.209,6.202),.0035,iron);
    m.beam(p(t,.225,6.056),p(t,.225,6.263),.022,limestone,14);
    m.beam(p(t,.218,6.092),p(t,.218,6.194),.009,iron);
    m.beam(p(t,.218,6.099),p(t+tau/8,.218,6.181),.006,iron);
    m.beam(p(t,.218,6.181),p(t+tau/8,.218,6.099),.006,iron);
    for(const y of [6.115,6.158])m.beam(p(t,.219,y),p(t+tau/8,.219,y),.004,iron);
    for(const sign of signs){
      m.beam(p(t,.232,6.251),p(t+sign*.187,.211,6.331),.004,bronze);
      m.beam(p(t+sign*.187,.211,6.331),p(t,.178,6.432),.004,iron);
    }
    const ribs=[[.249,6.254],[.202,6.309],[.174,6.426],[.135,6.498],[.044,6.57],[.02,6.646]];
    for(let j=1;j<ribs.length;j++){
      const a=p(t,ribs[j-1][0],ribs[j-1][1]),b=p(t,ribs[j][0],ribs[j][1]);
      m.beam(a,b,.009,0x493725);
      m.orb(...a,.015,.017,0xb68944,0,5,3);
    }
    m.beam(p(t,.013,6.611),p(t,.043,6.707),.007,bronze);
    m.beam(p(t,.044,6.704),p(t,.051,6.741),.009,bronze,17,.002);
  }
  for(const y of [6.021,6.052,6.178,6.263]){
    const r=y<6.1?.275:.239;
    m.lathe(0,towerZ,[[y,r],[y+.021,r],[y+.024,.131]],y<6.1?limestone:iron,14);
  }
  m.lathe(0,towerZ,[[6.053,.151],[6.34,.121],[6.407,.128],[6.5,.042],[6.545,0]],0x657487,28);
  for(let i=0;i<4;i++){
    const {block,at}=elevation(m,i,towerZ);
    block(0,6.202,.129,.079,.067,.013,glass,17);
    block(0,6.202,.138,.009,.073,.012,iron);
    m.orb(...at(0,6.325,.12),.037,.037,iron,0,10);
    m.orb(...at(0,6.325,.135),.026,.026,0xabc4bf,17,10);
  }
  m.lathe(0,towerZ,[[6.642,.016],[6.692,.017],[6.695,.052],[6.713,.057],[6.717,.01]],bronze,17,12);
  for(const s of signs){
    m.beam([0,5.689,towerZ+s*.439],[0,6.15,towerZ+s*.216],.005,0x272533);
    m.beam([0,5.69,towerZ+s*.404],[0,6.16,towerZ+s*.206],.004,0x272533);
  }
  m.beam([0,6.71,towerZ],[0,7.258,towerZ],.007,0xf9f5dc,17,.004);
  // Fabric moves at the fly, while the hoist stays fixed to the pole.
  for(let i=0;i<18;i++)for(let j=0;j<12;j++){
    const point=(a:number,b:number):V=>[0,7.202-b*.01166-a*.001,towerZ+a*.01];
    const white=Math.min(Math.abs((i+.5)/18-(j+.5)/12),Math.abs((i+.5)/18+(j+.5)/12-1))<.108;
    m.surface([[point(i,j),point(i+1,j)],[point(i,j+1),point(i+1,j+1)]],white?0xffffff:0x0274cf,30,false);
  }
}

function hotel(m:DistrictModel){
  // The hotel sits above the railway cutting. Continue the basement down to the slope.
  m.box(0,-1.62,0,6.21,2.46,5.21,carved,5);
  m.box(0,.8,0,6,2.26,5.08,ashlar,14);
  for(const y of [.89,1.53,2.06,2.55,3.01]){
    m.box(0,y,0,6.15,.068,5.21,limestone,14);
  }
  m.box(0,3.07,0,6.23,.081,5.28,carved);
  const roof=(w:number,d:number,y:number):V[]=>[[-w,y,-d],[w,y,-d],[w,y,d],[-w,y,d]];
  m.surface([roof(3.1,2.62,3.14),roof(2.67,2.19,3.72),roof(2.16,1.68,3.83)],slate,2);
  m.box(0,3.79,0,4.35,.055,3.4,slate,28);
  for(let i=-8;i<=8;i++)m.box(i*.251,3.841,0,.019,.021,3.357,0x7390a4,28);
  for(const z of [-.717,.614]){
    m.box(0,3.861,z,3.68,.056,.658,0x788492,28);
    for(let i=-7;i<=7;i++)m.box(i*.235,3.9,z,.199,.037,.55,0x3b4954,28);
  }
  for(let side=0;side<4;side++){
    const {block,at}=elevation(m,side,0),r=side%2?3:2.54;
    const n=side%2?4:5;
    for(let i=-n;i<=n;i++){
      const x=i*.54;
      if((!side && Math.abs(i)<2) || (side%2 && i===(side===3?1:-1)*n))continue;
      block(x,.77,r,.499,2.29,.13,ashlar,14);
      if(side===3){
        for(const s of signs){
          block(x+s*.166,2.952,r+.129,.053,.112,.125,limestone,14);
          block(x+s*.166,2.91,r+.117,.044,.065,.066,carved,14);
        }
      }
      block(x-.244,1.5,r+.076,.063,1.49,.071,limestone,14);
      for(let j=0;j<4;j++){
        const y=[1.01,1.66,2.17,2.66][j],h=j?.312:.44;
        block(x,y,r+.067,.319,h,.04,iron);
        const lit=(i*11+j*7+side*5+66)%9;
        block(x,y+.02,r+.091,.274,h-.04,.018,lit<3?0x4d6477:lit<6?0xffac55:glass,26);
        block(x,y,r+.109,.031,h,.044,limestone);
        block(x,y+h*.65,r+.112,.29,.024,.032,carved);
        block(x,y-.044,r+.087,.39,.049,.094,limestone,14);
        if(j===1)for(const s of signs)m.beam(at(x+s*.195,y+h+.026,r+.12),at(x,y+h+.117,r+.12),.022,limestone);
      }
      if(Math.abs(i)<n){
        block(x,3.12,r-.094,.321,.317,.32,ashlar,14);
        block(x,3.175,r+.073,.178,.201,.024,slate,26);
        block(x,3.172,r+.093,.015,.223,.027,limestone);
        for(const s of signs)m.beam(at(x+s*.222,3.412,r+.086),at(x,3.551,r+.086),.032,limestone);
        block(x,3.409,r,.239,.069,.163,ashlar,14);
      }
    }
  }
  for(const s of signs){
    m.box(s*.624,.75,2.76,.237,2.44,.42,ashlar,14);
    for(const x of [.46,.726])m.lathe(s*x,2.959,[[.82,.097],[.99,.088],[1.04,.066],[2.87,.066],[2.94,.092],[3.05,.092]],limestone,14);
    for(const t of signs){
      const x=s*2.56,z=t*2.16;
      m.lathe(x,z,[[.76,.561],[3.28,.561],[3.34,.612],[3.39,.602]],ashlar,14,12);
      m.lathe(x,z,[[3.39,.582],[3.6,.53],[3.77,.411],[3.88,.216],[3.96,.053]],t>0?0x62684f:slate,2,12);
      m.orb(x,3.99,z,.067,.095,limestone);
      for(const y of [1.56,2.572,3.22])m.lathe(x,z,[[y,.56],[y+.032,.596],[y+.077,.594]],limestone,14,12);
      for(let j=0;j<4;j++){
        const px=s*(1.08+j*.076),pz=t*1.484;
        m.box(px,3.64,pz,.074,.5,.151,carved,14);
        m.box(px,4.13,pz,.089,.077,.172,limestone);
      }
    }
  }
  m.box(0,.78,2.684,1.61,2.45,.478,ashlar,14);
  for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
    const y=.92+j*.547;
    m.box(i*.275,y,2.934,.221,.39,.048,glass,17);
    m.box(i*.275,y,2.966,.033,.4,.029,carved);
  }
  m.box(0,1.48,3.066,1.52,.076,.562,lead,28);
  for(const s of signs)m.lamp(s*.668,1.397,3.252,.043);
}

export function balmoral(m:DistrictModel){
  const start=m.xyz.length;
  hotel(m);
  // Lower the hotel roof below the deep tower arcade and leave the ground line intact.
  for(let i=start+1;i<m.xyz.length;i+=3)if(m.xyz[i]>.8)m.xyz[i]=.8+(m.xyz[i]-.8)*.832;
  eastBay(m);
  tower(m);
  weldJoints(m,start/3);
}

// Fine sandstone courses and dark lead seams are evaluated in object space.
// The key comes across the east elevation from the gardens (south).
export const balmoralFinish={
  foliage:['#372b29','#6a4636','#49332b','#795039'],
  vertex:`
    if(kind==30. && p.z>4.){
      float flutter=clamp((2.79-p.y)/.241,0.,1.);
      p.x+=.036*flutter*sin(26.*p.y-2.6*uTime+19.*p.z);
    }else if(kind==30.){
      float fly=max(0.,p.z-2.08);
      p.x+=.24*fly*sin(44.*fly-2.4*uTime+17.*p.y);
      p.y+=.082*fly*cos(36.*fly-2.4*uTime);
    }
  `,
  fragment:`
    // Preserve separation between the spires in the compressed long-lens view.
    dist-=.55*max(0.,dist-29.)*(1.-smoothstep(108.,175.,dist));
    vec3 eastLight=normalize(vec3(-.55,.29,-.95));
    float warmSun=max(dot(localN,eastLight),0.)*(1.-uNight);
    float occluded=.29+.71*shade;
    vec3 winter=vec3(.117,.152,.202)*(.47+.53*side)*(1.-.68*uNight)
      +vec3(1.85,1.19,.73)*warmSun*occluded;
    if(k==14. || k==0.){
      vec2 course=wall*vec2(5.25,11.4);
      vec2 width=fwidth(course);
      course.x+=.5*mod(floor(course.y),2.);
      // Porous ashlar, soot below the ledges and warm rubbed bevels.
      vec3 ashlar=cutStone(course,width,grain,vec2(.024,.04),warmSun,facing);
      ashlar*=1.+.21*(noise(wall*vec2(8.,2.55)+grain.r*.18)-.5);
      col=base*winter*mix(vec3(1.+.44*grain.r),ashlar,step(10.,k));
      float spill=exp(-4.*abs(p.y-5.04))+.37*exp(-2.*abs(p.y-3.));
      col+=base*vec3(1.,.53,.23)*lit*(.13+.57*spill);
    }
    if(k==2.){
      // Broken-bond Welsh slate with narrow laps and dull blue highlights.
      vec2 slope=abs(localN.x)>abs(localN.z)?p.zx:p.xz;
      float uphill=sign(abs(localN.x)>abs(localN.z)?localN.x:localN.z);
      vec2 courses=vec2(slope.x*5.3,(p.y-slope.y*uphill)*5.42);
      vec2 width=fwidth(courses);
      courses.x+=.5*mod(floor(courses.y),2.);
      float lap=edgeBand(courses.y,.061,width.y);
      float gap=edgeBand(courses.x,.03,width.x);
      float edge=edgeBand(courses.y-.103,.04,width.y);
      float keep=1.-smoothstep(.28,1.03,max(width.x,width.y));
      float tone=1.05+keep*(.35*(h1(floor(courses))-.5)+.38*edge)-.53*lap-.39*gap+.51*grain.a;
      vec3 roofSky=skyBand(reflectedRay)*(.034+.091*rimLight);
      col=(base*mix(vec3(.30),winter,.69)+roofSky*(1.-uNight))*tone;
    }
    if(k==27.)col=base*(vec3(.71,.72,.82)+lit*vec3(1.1,.56,.11));
    if(k==28.){
      float gleam=pow(max(dot(reflect(-v,n),uSunDir),0.),12.);
      float sheen=pow(max(0.,dot(localN,normalize(vec3(-.69,.44,-.51)))),12.);
      col=base*(winter+.12+.105*noise(p.xz*29.))+.26*gleam;
      if(p.y>5.44 && abs(p.x)<.65)col+=vec3(.04,.065,.115)*(.21+.79*uDay);
      col+=vec3(.48,.38,.23)*sheen*(1.-uNight);
    }
    if(k==30.)col=base*(.65+.38*abs(localN.x));
    if(k==14. && abs(p.x)<.8 && p.y>4.62 && p.y<5.76){
      float sideCut=smoothstep(.105,.27,wall.x-(abs(localN.z)>.5?0.:2.08));
      col*=mix(vec3(1.05),vec3(.35,.46,.63),sideCut*.88);
    }
    if(k==17. && base.b<.42 && base.g>.27 && base.r>.92){
      col=mix(vec3(.028,.061,.084)+.029*noise(wall*12.),base*(.49+lit),lit);
    }
    ${princesFacade}
    ${princesPaving}
    if(k==14. && abs(localN.y)<.28){
      float drip=noise(vec2(wall.x*29.,wall.y*1.84));
      col*=.74+.38*drip;
      if(abs(p.x)<.86 && p.y>3.){
        float corner=abs(p.z-2.08);
        float recess=smoothstep(.236,.316,corner)*(1.-smoothstep(.368,.393,corner));
        float north=smoothstep(2.17,2.45,p.z);
        col*=1.-.48*recess;
        col*=mix(vec3(1.19,1.08,.987),vec3(.62,.72,.89),north);
        col*=1.-.3*exp(-abs(p.y-4.47)*10.);
      }
      float underCornice=min(abs(p.y-4.576),abs(p.y-5.289));
      col*=1.-.29*exp(-underCornice*38.);
    }
    if(k==28. && p.y>5.36){
      float streaks=.5+.5*cos(184.*wall.x+1.43*noise(wall*12.));
      col*=.61+.37*streaks+.29*grain.r;
      col+=vec3(.23,.15,.073)*pow(max(0.,dot(localN,eastLight)),3.);
    }
    if(k==27.){
      float r=length(vec2(wall.x-(abs(localN.z)>.5?0.:2.08),p.y-5.03));
      col*=1.-.2*smoothstep(.125,.2,r);
    }
  `,
};

// Foreground bay facing Calton Hill. Its lantern, oculus, scrolls and paired
// corner turrets sit in front of the narrower clock arcade down the street.
function eastBay(m:DistrictModel){
  const {at,block}=elevation(m,3,2.16);
  block(0,.76,3.036,.817,1.953,.189,ashlar,14);
  for(const y of [1.21,1.814,2.385,2.713])block(0,y,3.076,.978,.047,.198,limestone,14);
  for(let i=-1;i<=1;i++){
    const u=i*.255;
    for(let j=0;j<3;j++){
      const y=1.315+j*.566;
      block(u,y,3.14,.174,.337,.024,carved,14);
      block(u,y+.024,3.155,.136,.296,.012,slate,26);
      block(u,y+.15,3.168,.137,.012,.014,limestone);
      for(const s of signs){
        block(u+s*.096,y-.031,3.153,.026,.382,.039,limestone,14);
        m.beam(at(u+s*.112,y+.353,3.178),at(u,y+.435,3.178),.015,limestone,14);
      }
    }
  }
  for(let i=-1;i<=1;i++){
    const u=i*.255;
    for(const y of [1.315,1.881,2.447]){
      block(u,y+.024,3.167,.009,.291,.011,ashlar);
      block(u,y+.225,3.167,.135,.009,.011,ashlar);
      block(u,y-.026,3.159,.205,.03,.073,limestone,14);
    }
  }
  for(const s of signs){
    const x=-3.111,z=2.16+s*.493;
    m.lathe(x,z,[[1.62,.1],[2.194,.099],[2.237,.138],[2.284,.121],[2.674,.12],[2.745,.14]],ashlar,14);
    m.lathe(x,z,[[2.745,.128],[2.8,.129],[2.855,.083],[2.913,.037]],0x464e3a,28);
    for(let i=0;i<6;i++){
      const t=tau*i/6;
      const p=(r:number,y:number):V=>[x+r*Math.sin(t),y,z+r*Math.cos(t)];
      m.beam(p(.131,2.75),p(.133,2.792),.008,limestone);
      m.beam(p(.133,2.792),p(.036,2.91),.008,bronze);
    }
    m.orb(x,2.933,z,.038,.049,bronze);
    for(const y of [2.229,2.655,2.708]){
      m.lathe(x,z,[[y,.112],[y+.017,.145],[y+.04,.145],[y+.054,.112]],limestone,14);
    }
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      const p=(r:number,y:number):V=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
      m.beam(p(.12,2.305),p(.12,2.635),.012,limestone,14);
    }
    block(s*.376,2.408,3.127,.082,.453,.101,limestone,14);
    m.beam(at(s*.368,2.772,3.162),at(s*.051,3.116,3.162),.024,limestone);
    m.beam(at(s*.201,3.084,3.116),at(0,3.271,3.116),.019,limestone);
  }
  block(0,2.75,3.055,.434,.324,.143,ashlar,14);
  block(0,3.064,3.078,.445,.038,.127,limestone);
  for(const [r,c] of [[.113,limestone],[.085,iron]]){
    m.surface([r,.001].map(a=>Array.from({length:24},(_,i)=>at(a*Math.cos(i*tau/24),2.921+a*Math.sin(i*tau/24),3.181-r*.181))),c);
  }
  block(0,2.848,3.18,.008,.149,.021,limestone);
  block(0,2.92,3.18,.151,.011,.021,limestone);
  for(let i=-8;i<=8;i++)block(i*.055,2.341,3.164,.027,.044,.043,limestone);
  for(const s of signs){
    const scroll=[[.327,2.747],[.286,2.723],[.249,2.759],[.253,2.813],[.208,2.86],[.149,2.864]];
    for(let i=1;i<scroll.length;i++){
      const [u,y]=scroll[i-1],[v,h]=scroll[i];
      m.beam(at(u*s,y,3.193),at(v*s,h,3.193),.014,limestone,14);
    }
    m.orb(...at(s*.318,2.754,3.199),.026,.026,bronze);
  }
  for(let i=-2;i<=2;i++){
    const a=i*.327;
    const section=(r:number,y:number):V=>[-2.56-r*Math.cos(a),y,2.16+r*Math.sin(a)];
    const ribs=[[.59,2.957],[.539,3.13],[.419,3.271],[.222,3.363],[.067,3.429]];
    for(let j=1;j<ribs.length;j++){
      m.beam(section(ribs[j-1][0],ribs[j-1][1]),section(ribs[j][0],ribs[j][1]),.006,0x635c3a);
    }
  }
}
