import {DistrictModel,signs,tau,type V} from '../landmarks/district-kit';
import type {Float} from './itineraries';

const dark=0x29263b,gold=0xffb441,ivory=0xfff4d9;
export function swarm(float:Float){
  if(float==='petal'||float==='maple')return 13;
  if(float==='firefly')return 16;
  if(float==='bat')return 6;
  if(float==='bee'||float==='butterfly'||float==='skyLantern')return 3;
  if(float==='origami'||float==='dragonfly'||float==='plane')return 2;
  return 1;
}

function drifting(m:DistrictModel,float:Float,paint:number,trim:number){
  if(float==='maple'){
    // Fold each lobe around the centre vein. The undersides catch the
    // opposite side of the light as a leaf tumbles.
    for(const s of signs){
      const points:V[]=[[0,.53,0],[s*.114,.305,.024],[s*.225,.37,.025],[s*.163,.062,-.064],
      [s*.351,.192,.016],[s*.358,.071,.07],[s*.49,.076,.011],[s*.23,-.143,-.04],
      [s*.293,-.281,-.013],[0,-.229,0]];
      for(let i=1;i<points.length;i++){
        const ink=i%3===0?trim:paint;
        m.ids.push(m.point([0,-.127,.068],ink,0),m.point(points[i-1],ink,0),m.point(points[i],ink,0));
      }
    }
    m.beam([0,-.135,.068],[0,-.53,0],.021,0x78411d,0,.009);
  }else{
    const arc=(y:number,x:number,z:number):V[]=>[[-x,y,z],[0,y,z+.076],[x,y,z]];
    m.surface([arc(-.42,.044,.058),arc(.088,.31,0),arc(.302,.226,.148)],paint,0,false);
    m.surface([arc(.302,.226,.148),arc(.388,.121,.24)],trim,0,false);
  }
}

function winged(m:DistrictModel,f:Float,p:number,t:number){
  if(f==='firefly'){
    m.orb(0,.085,0,.107,.182,dark,0,5,3);
    m.orb(0,-.126,0,.149,.203,p,10,6,4);
    for(const s of signs)m.orb(.186*s,.03,0,.103,.177,t,9,5,3);
    return;
  }
  if(f==='bee'||f==='dragonfly'){
    m.orb(0,0,.042,.085,.131,dark,0,6,4);
    m.orb(0,.13,.05,.067,.057,f==='bee'?dark:p,0,6,3);
    if(f==='bee'){
      m.lathe(0,.046,[[-.28,0],[-.204,.078],[-.12,.104],[-.078,.073]],p,0,6);
      m.lathe(0,.046,[[-.194,.092],[-.154,.107]],dark,0,6);
    }else m.beam([0,-.04,.058],[0,-.446,-.071],.036,p,0,.011);
  }
  if(f==='butterfly'||f==='bat'){
    m.orb(0,.02,.017,.051,.187,dark,0,6,3);
    if(f==='bat')m.orb(0,.153,.026,.071,.076,p,0,5,3);
  }
  for(const s of signs){
    const wing=(a:number,b:number,h:number,w:number,y:number):V[]=>[[s*a,b,h],[s*w,y,.022]];
    if(f==='origami'){
      m.surface([[[0,-.18,.04],[0,-.076,.17]],[[s*.121,-.045,0],[s*.11,.082,.071]],
        [[s*.521,.253,.036],[s*.49,.25,.046]]],s<0?t:p,9,false);
      m.surface([[[0,-.147,.053],[s*.12,-.025,0]],[[0,.078,-.48],[s*.02,.071,-.415]]],ivory,0,false);
      m.surface([[[0,.084,.089],[s*.1,-.07,.041]],[[0,.321,.26],[s*.033,.282,.25]]],ivory,0,false);
      m.surface([[[0,.321,.26],[s*.033,.282,.25]],[[0,.221,.411],[s*.013,.225,.383]]],p,0,false);
    }else if(f==='bat'){
      const fold:V[][]=[];
      for(const [x,y,a,b,z] of [[.015,.09,.017,-.124,0],[.167,.198,.161,-.207,.018],[.26,.206,.251,-.067,-.026],
        [.329,.176,.339,-.113,.015],[.424,.137,.411,.02,-.016],[.57,.043,.57,.039,.01]])fold.push([[s*x,y,0],[s*a,b,z]]);
      m.surface(fold,p,9,false);
      for(let j=0;j<fold.length;j++)m.beam(fold[j][0],fold[j][1],.007,t,9);
      m.beam([s*.039,.182,.04],[s*.075,.263,.041],.019,dark,0,.004);
    }else if(f==='butterfly'){
      const a=wing(.051,.079,0,.031,-.03),b=wing(.189,.235,.071,.127,.002),
        c=wing(.383,.303,.084,.339,.031),d=wing(.474,.248,.088,.419,.119);
      m.surface([a,b,c,d],p,9,false);
      m.surface([c,d,wing(.5,.195,.067,.44,.129)],dark,9,false);
      m.surface([wing(.042,.023,0,.058,-.121),wing(.29,.006,.03,.184,-.253),
        wing(.376,-.06,.045,.313,-.162)],t,9,false);
      m.orb(.32*s,.17,.087,.038,.046,ivory,9,5,3);
      m.beam([s*.015,.167,.03],[s*.116,.271,-.034],.009,dark,0,.004);
    }else{
      for(const q of signs){
        const a=f==='bee'?.39:.564;
        m.surface([wing(.045,.048,0,.045,.02),wing(a*.51,.165*q,.079,a*.43,.028*q+.033),
          wing(a,.21*q,.016,a,.183*q)],q>0?ivory:t,9,false);
      }
      m.orb(.042*s,.171,.08,.027,.031,t,0,5,3);
    }
  }
}

function pinwheel(m:DistrictModel,float:Float,p:number,t:number){
  const star=float==='star';
  const count=star?5:8;
  const at=(a:number,r:number,z:number):V=>[Math.sin(a)*r,Math.cos(a)*r,z];
  for(let i=0;i<count;i++){
    const a=tau*i/count,b=tau*(i+1)/count,c=(a+b)*.5;
    const k=i%2?t:p;
    if(star){
      const base=m.point(at(a,.196,0),p,0),tip=m.point(at(c,.504,0),t,4);
      const fold=m.point(at(c,.196,.079),t,0),next=m.point(at(b,.196,0),p,0);
      const mid=m.point([0,0,.093],p,4);
      m.ids.push(base,tip,fold,next,tip,fold,base,mid,fold,next,mid,fold);
    }else{
      m.surface([[at(a,.061,.062),at(b,.062,.062)],[at(a,.39,.04),at(b,.288,-.103)],
        [at(c,.488,.041),at(b,.379,-.07)]],k,0,false);
      m.surface([[at(b,.38,-.075),at(c,.476,.038)],[at(b,.061,.075),at(b,.117,.104)]],ivory,0,false);
    }
  }
  m.orb(0,0,.094,.061,.068,gold,4,7,3);
}

function windRibbon(m:DistrictModel,p:number,t:number){
  for(const [i,color] of [p,t,ivory,0x3883bd,0xd5433f].entries()){
    const seed=i-2,x=seed*.046;
    const stream:V[][]=[];
    for(let k=0;k<15;k++){
      const a=k/14,u=-.785*a+.097,v=x+.049*a*seed+.081*Math.sin(5*a+i*.41);
      stream.push([[u,v+.024,-x],[u,v-.024,-x+.01]]);
    }
    m.surface(stream,color,3,false);
  }
  m.beam([.087,-.039,.097],[.087,.203,-.094],.011,gold);
}

function moon(m:DistrictModel,p:number,t:number){
  const curve=(u:number):V[]=>[[.5*u,.214-.263*u*u,-.08*u*u],[.427*u,-.122+.19*u*u,.072-.094*u*u]];
  const arc=(u:number):V[]=>[[u*.394,-.163+.196*u*u,-.083],[u*.34,-.332+.365*u*u,-.015]];
  for(let i=-6;i<6;i++){
    m.surface([curve(i/6),curve((i+1)/6)],Math.abs(i)%2?t:p,0,false);
    m.surface([arc(i/6),arc((i+1)/6)],i%3?t:p,0,false);
  }
  m.beam([0,-.262,.035],[0,.208,0],.012,gold);
  m.orb(0,.025,.084,.089,.089,gold,4);
}

function airship(m:DistrictModel,p:number,t:number){
  const section=(x:number,r:number):V[]=>Array.from({length:12},(_,i):V=>[x,r*Math.cos(i*tau/12),r*Math.sin(i*tau/12)]);
  const rows=[[-.637,.014],[-.471,.102],[-.19,.173],[.161,.188],[.398,.164],[.521,.107],[.57,.043],[.578,0]];
  for(let i=1;i<rows.length;i++){
    const [x,r]=rows[i-1],[a,b]=rows[i];
    if(!b){
      // Close the nose at a shared tip rather than a ring of coincident points.
      const nose=m.point([a,0,0],p,17),ring=section(x,r).map(v=>m.point(v,p,17));
      for(let j=0;j<ring.length;j++)m.ids.push(ring[j],nose,ring[(j+1)%ring.length]);
    }else m.surface([section(x,r),section(a,b)],i===2||i===5?t:p,17);
    if(i===2||i===5)m.surface([section(a-.009,b+.003),section(a+.008,b+.003)],ivory,17);
  }
  // Short bridles suspend the passenger gondola from the bottom of
  // the gas envelope. A small glazed bridge looks out over the nose.
  for(const s of signs){
    for(const x of [-.038,.124])m.beam([x,-.19,.056*s],[x+.019,-.148,.086*s],.005,ivory);
    m.beam([-.068,-.261,.066*s],[.159,-.261,.066*s],.006,t);
  }
  m.box(.169,-.227,0,.024,.038,.093,ivory,4);
  m.box(.047,-.186,0,.283,.015,.148,t);
  m.box(-.012,-.284,0,.139,.018,.094,t);
  m.lathe(-.655,0,[[-.016,.021],[.016,.021]],ivory,0,6);
  for(const s of signs){
    m.surface([[[-.632,.007,0],[-.632,.173*s,.002]],[[-.368,.092*s,0],[-.518,.177*s,.002]]],p,0,false);
    m.surface([[[-.652,.02,0],[-.652,.023,.212*s]],[[-.325,0,0],[-.52,.014,.209*s]]],t,0,false);
    m.orb(-.61,.017,s*.182,.021,.019,gold,4,5,3);
  }
  m.box(.042,-.232,0,.241,.086,.125,dark);
  for(let i=0;i<3;i++)m.box(-.043+.079*i,-.214,0,.052,.034,.129,ivory,4);
  m.beam([-.657,-.061,0],[-.657,.061,0],.01,dark,6);
}

function lantern(m:DistrictModel,p:number,t:number){
  m.lathe(0,0,[[-.34,.129],[-.125,.249],[.18,.239],[.317,.194],[.361,.062],[.35,0]],p,4,8);
  for(const y of [-.324,.279])m.lathe(0,0,[[y,y<0?.143:.211],[y+.029,y<0?.162:.207]],t,0,8);
  m.orb(0,-.308,0,.08,.129,ivory,4,6,3);
}

export function skyShape(m:DistrictModel,float:Float,p:number,t:number){
  switch(float){
    case 'maple':case 'petal':drifting(m,float,p,t);break;
    case 'butterfly':case 'bee':case 'dragonfly':case 'firefly':case 'origami':case 'bat':
      winged(m,float,p,t);break;
    case 'plane':
      for(const s of signs){
        m.surface([[[.557,.062,0],[-.417,.043,s*.415]],[[.49,.049,0],[-.391,.029,.041*s]]],s>0?p:t,0,false);
        m.surface([[[.49,.049,0],[-.391,.029,.041*s]],[[.49,.05,0],[-.38,-.176,0]]],ivory,0,false);
      }
      break;
    case 'star':case 'rosette':pinwheel(m,float,p,t);break;
    case 'ribbon':windRibbon(m,p,t);break;
    case 'moon':moon(m,p,t);break;
    case 'airship':airship(m,p,t);break;
    case 'skyLantern':lantern(m,p,t);break;
    default:return false;
  }
  return true;
}
