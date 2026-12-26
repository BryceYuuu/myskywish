import {MovingModel} from './body';
import {DistrictModel,signs,tau,type V} from '../landmarks/district-kit';
import {skyShape} from './aerial';
import {localVessel,wake} from './vessels';
import type {Passage} from './itineraries';

type Scheme=Pick<Passage,'float'|'paint'|'trim'>;
const cream=0xfff1d1,gold=0xffb73d,umber=0x623622,navy=0x203653;
function balloon(m:DistrictModel,p:number,t:number){
  // Curved gores roll in at the seams, interrupted by two woven bands.
  const rings=[[.12,.125],[.27,.215],[.43,.322],[.49,.348],[.57,.368],[.69,.355],[.79,.297],[.87,.18],[.9,0]];
  for(let j=0;j<12;j++){
    const points=(k:number)=>Array.from({length:3},(_,i):V=>{
      const a=(j+i/2)*tau/12;
      const [h,r]=rings[k],radius=r*(i===1?1:.95);
      return [Math.cos(a)*radius,h,(Math.sin(a)*radius)];
    });
    for(let k=1;k<rings.length;k++)m.surface([points(k-1),points(k)],k===3||k===7?cream:(k===4?j+1:j)%2?p:t,16,false);
  }
  m.box(0,-.11,0,.142,.107,.142,umber);
  m.box(0,-.031,0,.151,.022,.151,gold);
  m.orb(0,.088,0,.045,.077,0xffac45,13);
  // The basket hangs below a narrow burner cage. Keep the harness tied
  // to the gore seams so drifting never detaches it from the envelope.
  m.lathe(0,0,[[.018,.047],[.041,.052]],navy,0,8);
  m.lathe(0,0,[[.118,.122],[.131,.13]],umber,0,12);
  for(const s of signs)m.box(0,-.076,s*.071,.14,.012,.006,0xbc7f52);
  for(const s of signs)for(const z of signs)m.beam([s*.059,-.021,z*.059],[s*.089,.129,z*.089],.0044,umber);
}

function glider(m:DistrictModel,p:number,t:number){
  const pilot:V=[0,-.193,0];
  const cell=(a:number,h:number):V[]=>{
    const x=.59*Math.sin(a), y=.28-.6*(1-Math.cos(a));
    return [[x,y,.16],[x,y+h,.088],[x,y+h*.3,-.11],[x,y,-.144]];
  };
  for(let j=0;j<14;j++){
    const a=(j-7)*.161,b=a+.161;
    m.surface([cell(a,.047),cell((a+b)/2,.063),cell(b,.047)],j===2||j===11?cream:j<4||j>=10?t:p,18);
    if(!(j%2))m.beam(pilot,cell(a,.04)[1],.0024,navy);
  }
  m.beam(pilot,cell(1.127,.04)[1],.0024,navy);
  m.orb(0,-.264,0,.047,.079,navy);
  m.orb(0,-.169,0,.04,.041,p);
  for(const s of signs){
    m.beam([s*.013,-.279,.01],[s*.024,-.31,.098],.018,navy);
    m.beam([s*.024,-.31,.098],[s*.029,-.389,.11],.013,navy);
    m.beam([s*.03,-.217,.008],[s*.092,-.162,.015],.012,t);
    m.beam([s*.092,-.162,.015],cell(.805*s,.047)[1],.0024,navy);
  }
}

function biplane(m:DistrictModel,p:number,t:number){
  const section=(x:number,w:number,y:number):V[]=>[[x,y+w,0],[x,y+.51*w,w],[x,y-.79*w,w*.81],[x,y-w,0],[x,y-.79*w,-w*.81],[x,y+.51*w,-w]];
  m.surface([section(-.55,.016,.045),section(-.104,.082,0),section(.147,.093,0),section(.31,.062,0)],p);
  m.surface([section(-.145,.089,.041),section(.052,.1,.044),section(.115,.075,.031)],navy);
  m.box(.082,.078,0,.194,.03,1.19,t);
  m.box(-.447,.022,0,.121,.022,.41,cream);
  m.box(-.51,.041,0,.089,.131,.029,p);
  m.beam([.314,.14,0],[.314,-.14,0],.012,navy,6);
  m.orb(.324,0,0,.036,.032,cream,0,6,3);
  for(const s of signs){
    m.box(.082,.079,.547*s,.197,.033,.068,p);
    m.beam([0,-.061,0],[.11,.093,.416*s],.009,navy);
    m.beam([-.134,-.16,.13*s],[.208,-.16,.13*s],.029,cream);
    for(const x of [-.088,.14])m.beam([x,-.052,0],[x,-.137,.13*s],.009,navy);
  }
}

function streamer(m:DistrictModel,base:V,p:number,t:number,side:number,kind:number){
  const [x,y,z]=base;
  const line=(j:number):V[]=>{
    const a=j/10;
    const u=x+side*(a*.092+.041*Math.sin(a*7)),v=y-.495*a,w=z-.12*a;
    return [[u-.019,v,w],[u+.019,v,w]];
  };
  for(let k=0;k<10;k++)m.surface([line(k),line(k+1)],k%4===3?t:p,kind,false);
}

function kite(m:DistrictModel,{float,paint:p,trim:t}:Scheme){
  const radial=float==='disc', swallow=float==='swallow';
  const edge:V[]=radial?Array.from({length:16},(_,j):V=>[.372*Math.cos(tau*j/16),.366*Math.sin(tau*j/16),-.02]):
    swallow?[[0,.297,.022],[.127,.199,.007],[.493,.234,-.09],[.424,.012,-.121],[.146,-.068,-.058],[.239,-.382,-.081],
      [0,-.181,-.01],[-.239,-.382,-.081],[-.146,-.068,-.058],[-.424,.012,-.121],[-.493,.234,-.09],[-.127,.199,.007]]:
      [[0,.442,0],[.333,.063,-.053],[0,-.434,-.06],[-.333,.063,-.053]];
  const n=edge.length;
  for(let j=0;j<n;j++){
    const a=edge[j],b=edge[(j+1)%n], c=(v:V):V=>[.78*v[0],.78*v[1],.026+v[2]*.78];
    const center:V=[0,0,.119];
    const fill=(swallow?Math.min(j,n-1-j):j)%2===0?p:t;
    // Bend the paper over the spar, with an inset pinstripe echoing
    // the outer profile. The lower corners stay attached to the tails.
    const seam=(p:V,d:number):V=>[d*p[0],d*p[1],.119*(1-d)+p[2]*d+.024];
    const left=seam(a,.52),right=seam(b,.52);
    m.ids.push(m.point(center,fill,18),m.point(left,fill,18),m.point(right,fill,18));
    m.surface([[left,right],[seam(a,.572),seam(b,.572)]],radial?t:gold,18,false);
    m.surface([[seam(a,.572),seam(b,.572)],[c(a),c(b)]],fill,18,false);
    m.surface([[c(a),c(b)],[a,b]],radial?p:swallow?navy:cream,18,false);
    m.beam(a,b,.0055,umber);
  }
  m.orb(0,0,.126,.043,.043,gold,4,7,3);
  if(swallow){
    for(const s of signs){
      m.orb(s*.267,.088,.021,.062,.072,cream);
      m.orb(s*.267,.088,.068,.037,.041,p);
    }
  }
  if(radial)for(let j=0;j<8;j++){
    const a=j*tau/8;
    m.orb(.201*Math.sin(a),.201*Math.cos(a),.046,.028,.028,cream,0,5,3);
  }
  for(const s of signs){
    const low:V=swallow?[s*.218,-.343,-.061]:radial?[s*.139,-.329,-.027]:[0,-.418,-.06];
    streamer(m,low,s>0?p:t,cream,s,swallow?14:radial?15:2);
  }
}

function carp(m:DistrictModel,p:number,t:number){
  const cross=(x:number,r:number):V[]=>Array.from({length:10},(_,i):V=>[x,Math.cos(i*tau/10)*r,Math.sin(i*tau/10)*r]);
  let a=cross(.425,.101);
  for(const [x,r,k] of [[.401,.109,cream],[.24,.136,p],[.178,.132,t],[.112,.124,p],[.058,.124,cream],[-.036,.119,p],[-.119,.101,t],[-.194,.085,p],[-.284,.047,p]]){
    const b=cross(x,r);
    m.surface([a,b],k,3);a=b;
  }
  for(const s of signs){
    m.orb(.303,.043,.108*s,.045,.045,cream,3,7,3);
    m.orb(.303,.043,.141*s,.023,.023,navy,3,5,3);
    const row=(x:number,w:number,d:number):V[]=>[[x,w*s,0],[x,.027*s,d],[x,0,0]];
    m.surface([row(-.284,.048,.04),row(-.428,.128,.054)],t,3,false);
    m.surface([[[-.428,.128*s,0],[-.428,0,0]],[[-.584,.172*s,.026],[-.452,0,0]]],p,3,false);
    for(let i=0;i<4;i++){
      const x=.142-i*.08;
      m.beam([x,.04,(.126-i*.009)*s],[x-.052,-.023,(.126-i*.009)*s],.009,cream,3);
    }
  }
}

function launch(m:DistrictModel,{float,paint:p,trim:t}:Scheme){
  const cabin=float==='launch',longboat=float==='dhow';
  const hull=(x:number,r:number,h:number):V[]=>[[x,-.152,-r*.54],[x,h,-r],[x,h,r],[x,-.152,r*.54]];
  const ribs=[[-1.18,.074,.219],[-.87,.28,.174],[-.021,.331,.147],[.76,.258,.18],[1.23,.021,.312]];
  m.surface(ribs.map(([x,w,h])=>hull(x,w,h)),p);
  for(const sign of signs){
    for(let j=1;j<ribs.length;j++){
      const [x,w,h]=ribs[j], [a,b,c]=ribs[j-1];
      m.beam([a,c,sign*b],[x,h,sign*w],.021,cream);
    }
  }
  wake(m,-.82,.28);
  if(cabin){
    m.box(-.147,.166,0,1.456,.367,.47,t,4);
    m.box(-.147,.462,0,1.53,.064,.516,umber);
    const roof=(x:number):V[]=>[[x,.539,-.385],[x,.673,0],[x,.539,.385]];
    m.surface([roof(-.963),roof(.682)],navy,0,false);
    for(let j=-3;j<=3;j++)for(const s of signs)m.box(j*.228-.143,.16,s*.242,.044,.314,.036,umber);
    for(const s of signs)m.orb(.627,.413,.29*s,.065,.092,0xfe6d25,4);
  }else{
    const top=longboat?1.85:2.21;
    m.beam([0,.14,0],[0,top,0],.025,umber,0,.015);
    const sail=(a:V,b:V,c:V,k:number)=>{
      // Keep all three edges taut. The camber in the middle of the cloth
      // catches the wind, using the same coordinates as the flutter rig.
      const mast=m.point(a,k,7);
      let prev:number[]=[];
      for(let i=1;i<=4;i++){
        const u=i/4,line:number[]=[];
        for(let j=0;j<=4;j++){
          const v=j/4;
          line.push(m.point([a[0]*(1-u)+u*(b[0]*(1-v)+c[0]*v),
            a[1]*(1-u)+u*(b[1]*(1-v)+c[1]*v),.37*u*(1-u)*4*v*(1-v)],k,7));
        }
        if(prev.length)m.join(prev,line,false);
        else for(let j=0;j<4;j++)m.ids.push(mast,line[j],line[j+1]);
        prev=line;
      }
    };
    if(longboat){
      sail([.61,1.28,0],[-.92,2.01,0],[-.769,.411,0],t);
      m.beam([-.98,2.04,0],[.73,1.23,0],.03,umber);
      m.box(-.57,.18,0,.641,.153,.442,umber);
    }else{
      sail([0,top-.052,0],[-.018,.372,0],[-.94,.448,0],t);
      sail([.073,top-.412,0],[.092,.333,0],[.89,.303,0],0xffb24f);
    }
    m.orb(0,top,0,.044,.045,cream,4);
  }
}

export function ornamentShape(plan:Scheme){
  const m=new MovingModel(),{float,paint,trim}=plan;
  if(float==='launch'||float==='sail'||float==='dhow')launch(m,plan);
  else if(float==='glider')glider(m,paint,trim);
  else if(float==='balloon')balloon(m,paint,trim);
  else if(float==='biplane')biplane(m,paint,trim);
  else if(float==='carp')carp(m,paint,trim);
  else if(!localVessel(m,float,paint,trim)&&!skyShape(m,float,paint,trim))kite(m,plan);
  // A bowed line down to the courtyard anchors each paper kite. Its
  // end stays planted as the spars pivot; vertex 8 carries line parameters.
  if(float==='swallow'||float==='disc'||float==='diamond'||float==='carp'){
    const nose=float==='carp'?.417:0;
    m.surface(Array.from({length:13},(_,j):V[]=>[[-1,j/12,nose],[1,j/12,nose]]),0xbca37f,8,false);
  }
  return m.finish();
}
