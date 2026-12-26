import {DistrictModel,ivory,signs,tau,type V} from './district-kit';
import {brass,ice,steel,trace} from './places';
import {galleryRail} from './metro';

const glass=16,lit=17;
const bronze=0x89663a,night=0x263449;

// Build all four elevations in a common local frame. Keep the glazing
// recessed behind the piers so its apparent depth changes on orbit.
function elevations(draw:(point:(x:number,y:number,z:number)=>V,side:number)=>void){
  for(let i=0;i<4;i++){
    const a=i*tau/4,c=Math.cos(a),s=Math.sin(a);
    draw((x,y,z)=>[c*x+s*z,y,c*z-s*x],i);
  }
}

export function empireState(m:DistrictModel){
  const stone=0xe8c698;
  m.box(0,-.58,0,14.8,.82,12.2,0x898688,8);
  for(const s of signs){
    m.box(0,.24,s*5.34,14.8,.038,1.45,0x394553,8);
    for(let j=-6;j<=6;j++){
      m.box(j,.285,5.34*s,.52,.014,.035,ivory);
      if(j%3===0){
        m.beam([j,.24,4.47*s],[j,1.14,4.47*s],.035,night);
        m.lamp(j,1.19,4.47*s,.097);
      }
    }
    for(let i=-4;i<=4;i++)m.tree(s*6.54,.24,i,.4+(i%2===0 ? .2 : 0));
  }
  // Indiana limestone fins, narrow corner returns and metal spandrels.
  const floors=[
    [.24,2.2,10.52,5.83],[2.2,5.43,9.66,5.17],[5.43,7.22,8.15,4.6],
    [7.22,9.54,6.57,4.29],[9.54,21.83,5.62,3.87],[21.83,25.17,5.08,3.55],
    [25.17,28.62,4.36,3.29],[28.62,31.77,3.45,2.98],[31.77,33.11,2.89,2.63],
  ];
  for(const [y,top,w,d] of floors){
    // Let the limestone piers determine the glass width, even on a setback.
    const storeys=Math.max(1,Math.round((top-y-.116)/.39));
    m.box(0,top-.116,0,w+.19,.128,d+.19,stone);
    m.box(0,top-.17,0,w+.11,.033,d+.11,bronze,lit);
    // Sloped limestone coping around every setback. A narrow bronze drip
    // below the cap traces the receding Art Deco silhouette at street level.
    const rim=(out:number,h:number):V[]=>{
      const x=w/2+out,z=d/2+out;
      return [[-x,top+h,-z],[x,top+h,-z],[x,top+h,z],[-x,top+h,z]];
    };
    m.surface([rim(.095,-.056),rim(.128,-.037),rim(.128,-.01)],bronze);
    m.surface([rim(.128,-.01),rim(.128,.044),rim(.027,.081),rim(-.016,.012)],ivory);
    elevations((at,side)=>{
      const r=(side%2?w:d)*.5,span=side%2?d:w;
      const n=Math.ceil(span/.37);
      m.curtainWall(at(-span*.5,y,r),at(span*.5,y,r),
        at(-span*.5,top-.116,r),at(span*.5,top-.116,r),n,storeys);
      for(let j=0;j<=n;j++){
        const x=(j/n-.5)*span;
        const major=j===0||j===n||Math.abs(j/n-.5)<.07;
        m.beam(at(x,y,r+.019),at(x,top+(major ? .153 : 0),r+.019),major ? .108 : .056,stone);
      }
      for(let i=1;i<storeys;i++){
        const k=y+(top-y-.116)*i/storeys;
        m.beam(at(-span*.5,k,r+.025),at(span*.5,k,r+.025),.027,0x625951);
      }
    });
  }
  for(const s of signs){
    for(let j=-3;j<=3;j++)m.box(j*.37,.26,s*3.02,.123,1.83,.27,brass);
    m.box(0,1.81,s*3.35,2.94,.146,1.02,bronze);
    m.box(0,1.78,s*3.86,2.98,.06,.061,ivory,lit);
  }
  m.lathe(0,0,[[33.1,1.41],[33.58,1.21],[34.48,.94],[35.12,.74],[36.71,.62],[37.46,.52],[38.1,.21]],stone,0,24);
  for(let j=0;j<24;j++){
    const a=j*tau/24,p=(r:number,h:number):V=>[r*Math.cos(a),h,r*Math.sin(a)];
    m.beam(p(1.37,33.1),p(.81,35.06),.058,j%3?brass:ivory,lit);
    m.beam(p(.81,35.06),p(.56,37.43),.046,ivory,lit);
  }
  galleryRail(m,0,33.16,0,1.54,.32,24,steel);
  // The circular upper observatory is recessed between two stainless-steel
  // decks. Give each pane its own reveal around the mooring mast.
  m.lathe(0,0,[[36.92,.72],[37.02,.79],[37.06,.79],[37.06,.64]],steel,0,24);
  m.lathe(0,0,[[37.06,.645],[37.42,.622]],0x294862,glass,24);
  m.lathe(0,0,[[37.4,.635],[37.45,.746],[37.55,.746],[37.59,.49]],steel,0,24);
  for(let i=0;i<24;i++){
    const a=tau*(i+.5)/24,c=Math.cos(a),s=Math.sin(a);
    m.beam([c*.65,37.05,s*.65],[c*.63,37.43,s*.63],.021,steel);
  }
  for(const [h,r] of [[34.86,.98],[35.42,.83],[36.91,.68],[37.42,.62],[38.02,.4]]){
    m.lathe(0,0,[[h,r],[h+.1,r]],ice,lit,24);
  }
  m.lathe(0,0,[[38,.33],[39.6,.25],[41.2,.146],[44.3,.033]],steel,0,12);
  // The lower antenna section has an exposed trussed cage tapering to
  // the single needle. The dark members read against the bright core.
  for(let i=0;i<4;i++){
    const at=(j:number,side:number):V=>{
      const a=(i+side)*tau/4+.25,r=.51-j*.059;
      return [r*Math.cos(a),38.07+j*.63,r*Math.sin(a)];
    };
    const foot=at(0,0);
    m.beam([foot[0]*.72,37.7,foot[2]*.72],foot,.041,steel);
    m.beam(foot,at(5,0),.039,night,0,.023);
    for(let j=0;j<5;j++){
      m.beam(at(j,j%2),at(j+1,1-j%2),.023,steel);
      m.beam(at(j,0),at(j,1),.021,bronze);
    }
    m.beam(at(5,0),[0,41.56,0],.024,steel);
  }
  for(let j=0;j<7;j++)m.orb(0,38.78+j*.83,0,.145,.107,0xff4820,11,8,4);
}

export function tokyoTower(m:DistrictModel){
  const red=0xeb481f;
  m.box(0,-1,0,20.94,1.24,20.94,0x95897b,8);
  for(const s of signs){
    for(let j=-9;j<10;j++){
      m.tree(s*(8.85+.41*Math.sin(j*3)),.24,j,.87+.36*Math.cos(j*2));
      if(j%3===0)m.lamp(s*7.32,.82,j,.091);
    }
    for(let j=-7;j<=7;j++)m.tree(j,.24,s*9.25,j%2 ? .71 : 1.09);
    m.box(0,.24,s*7.47,15,.058,1.65,0x374056,8);
    for(let i=-6;i<=6;i++)m.box(i,.309,s*7.47,.54,.01,.048,ivory);
  }
  // FootTown podium, stepped glazed visitor floors and a projecting canopy.
  m.box(0,.23,0,6.84,2.51,5.29,0x354563,glass);
  for(let i=0;i<5;i++)m.box(0,.31+i*.59,0,7.03,.103,5.52,i===4?red:ivory);
  m.box(0,1.19,3.14,4.44,.16,1.37,ivory);
  for(let j=-4;j<=4;j++)m.box(j*.52,.24,3.63,.084,.96,.084,steel);
  // A continuous flared profile connects the four splayed legs to the mast.
  const levels=[[.24,4.83],[1.55,4.29],[3.16,3.59],[4.8,3.04],[6.1,2.62],[7.36,2.29],
    [8.64,2],[10,1.78],[11.37,1.55],[12.74,1.43],[14.37,1.29],[15.68,1.05],
    [16.64,.98],[17.66,.94],[18.72,.89],[19.81,.84],[20.91,.78],[22.06,.71],[23.11,.65],[24.46,.57]];
  elevations(at=>{
    const arch=Array.from({length:21},(_,i):V=>{
      const t=i/10-1,h=6.27-3.84*t*t;
      return at(t*3.91,h,4.81-.36*h);
    });
    trace(m,arch,.115,red,0,false);
    const upper=arch.map(([x,y,z]):V=>[x,y+.42,z]);
    trace(m,upper,.064,red,lit,false);
    for(let j=1;j<arch.length;j++){
      m.beam(arch[j],upper[j],.026,red);
      m.beam(arch[j-1],upper[j],.028,red);
    }
    for(let j=1;j<levels.length;j++){
      const [h,w]=levels[j-1],[y,r]=levels[j],color=(j>=10&&j<=12)||(j>=16&&j<=17)?ivory:red;
      const p=(f:number)=>at(w*f,h,w),q=(f:number)=>at(r*f,y,r);
      m.beam(p(1),q(1),.055+.026*w,color,lit,.055+.026*r);
      if(j>=5)m.beam(q(-1),q(1),.049,color,lit);
      for(const s of signs){
        const inner=j<5 ? .81 : 0;
        m.beam(p(s),q(s*inner),.044,color,lit);
        m.beam(p(s*inner),q(s),.033,color);
        if(j>=5)m.beam(p(s*.51),q(s*.51),.025,color);
      }
    }
  });
  for(const [y,r,h] of [[14.17,2.54,1.47],[24.29,1.16,1.1]]){
    m.lathe(0,0,[[y,r*.61],[y+.31,r],[y+h-.19,r],[y+h,r*.84],[y+h,0]],0x285078,glass,16);
    for(const f of [.31,.57,.86])m.lathe(0,0,[[y+h*f,r*1.02],[y+h*f+.068,r*1.02]],f<.5?red:ivory,lit,16);
    for(let i=0;i<32;i++){
      const a=tau*i/32,x=r*Math.cos(a),z=r*Math.sin(a);
      m.beam([x,y+.31,z],[x,y+h-.19,z],.028,ivory);
    }
    galleryRail(m,0,y+h,0,r*.82,.23,32,ivory);
  }
  for(let j=0;j<10;j++){
    const h=25.34+j*.79,r=.461-.039*j;
    m.lathe(0,0,[[h,r],[h+.79,r-.039]],j%2?ivory:red,lit,12);
    if(j<5)m.lathe(0,0,[[h+.21,r*1.33],[h+.28,r*1.33]],steel,0,12);
  }
  m.orb(0,33.31,0,.149,.186,red,11);
}

// The clock faces use actual rings, ticks and hands. They stay readable
// from all sides without a font or another texture upload.
export function westminster(m:DistrictModel){
  const stone=0xc4a474,slate=0x384552,prussian=0x103d63;
  m.box(0,-1,0,12.84,1.19,18.74,0x9c917f,8);
  m.box(0,.19,-4.36,12.83,.027,2.21,0x464349,8);
  for(let j=-6;j<7;j++){
    m.box(j,.223,-4.36,.53,.013,.045,ivory);
    if(j%2===0){
      m.beam([j,.19,-3.12],[j,.99,-3.12],.031,night);
      m.lamp(j,1.04,-3.12,.075);
    }
    m.tree(j,.19,-8.39,.72+.37*Math.sin(1.36*j));
  }
  // A recessed Gothic arcade and slate roof along the river elevation.
  m.box(-.86,.19,5.12,5.54,2.57,7.81,stone,5);
  m.surface([1.22,9.01].map(z=>[[-3.71,2.74,z],[-.86,3.7,z],[1.99,2.74,z]]),slate,2,false);
  for(const s of signs){
    const x=-.86+2.81*s;
    for(let j=0;j<14;j++){
      const z=1.59+j*.545;
      m.box(x,.38,z,.075,2.39,.077,ivory);
      m.box(x,.62,z+.236,.064,1.61,.317,0x553624,3);
      m.beam([x,.59,z+.235],[x,2.39,z+.235],.021,stone);
      for(const t of signs)m.beam([x,2.21,z+.234+t*.17],[x,2.49,z+.234],.033,stone);
      m.lathe(x,z,[[2.73,.092],[2.99,.084],[3.21,.008]],stone,0,4);
    }
    for(const y of [.53,1.39,2.57,2.76])m.box(x,y,5.12,.17,.079,7.81,ivory);
    for(const z of [1.43,8.75]){
      m.lathe(x,z,[[.19,.42],[3.3,.42],[3.33,.47],[3.44,.47],[3.52,.31],[4.52,.025]],stone,0,4);
      m.orb(x,4.52,z,.052,.099,brass,10);
    }
    const gable=5.12+3.93*s;
    const ridge:V=[-.86,3.7,gable];
    m.surface([[[-3.71,2.74,gable],[1.99,2.74,gable]],[ridge,ridge]],stone,5,false);
    for(const t of signs)m.beam([-.86+t*2.85,2.74,gable],ridge,.064,ivory);
    for(let i=-4;i<=4;i++){
      const bx=-.86+i*.52,y=2.47+.05*(4-Math.abs(i));
      m.box(bx,.52,gable,.34,y-.84,.064,0x433527,3);
      for(const t of signs){
        const corner:V=[bx+t*.19,y-.32,gable+.059*s];
        m.beam(corner,[bx,y,gable+.059*s],.036,ivory);
        m.beam(corner,[corner[0],.45,corner[2]],.034,ivory);
      }
      m.box(bx,.52,gable+.062*s,.042,y-.52,.055,stone);
    }
    for(const h of [.5,1.39,2.74])m.box(-.86,h,gable,5.76,.074,.19,ivory);
  }
  for(let i=0;i<7;i++)m.tree(-5.51,.19,i*1.49-1,.48+.14*Math.cos(i));
  for(let j=0;j<11;j++){
    const z=-1.7+j*.99;
    m.box(5.91,.19,z,.14,.57,.15,stone);
    if(j<10)for(const y of [.37,.69])m.box(5.91,y,z+.495,.042,.043,.99,bronze);
  }
  m.box(0,.19,0,1.67,6.83,1.67,stone,5);
  for(const h of [.37,.62,1.55,2.69,3.83,4.97,5.63,5.88,7.05,7.32,7.53])
    m.box(0,h,0,1.87,.071,1.87,h>5?brass:ivory,0);
  for(const s of signs)for(const t of signs){
    const x=s*.86,z=t*.86;
    m.box(x,.22,z,.16,7.31,.16,ivory);
    m.lathe(x,z,[[7.44,.174],[7.76,.126],[8.42,.012]],slate,0,4);
    m.orb(x,8.42,z,.041,.076,brass,10);
  }
  elevations(at=>{
    for(let j=-3;j<=3;j++){
      const x=j*.209;
      m.beam(at(x,.68,.85),at(x,5.54,.85),.071,night);
      m.beam(at(x+.09,.68,.93),at(x+.09,5.6,.93),.038,stone);
      for(let k=0;k<5;k++)m.beam(at(x-.07,1.12+k*.94,.93),at(x+.07,1.12+k*.94,.93),.032,ivory);
      m.beam(at(x,7.11,.86),at(x,7.53,.86),.055,bronze);
    }
    const dial=(a:number,r:number,d:number)=>at(Math.sin(a)*r,6.466+Math.cos(a)*r,d);
    const ring=(r:number,d:number)=>Array.from({length:60},(_,j)=>dial(j*tau/60,r,d));
    // Return the clock case into the stone wall. A single hub keeps every
    // face of the milk-glass dial visible without coincident centre rings.
    m.surface([ring(.607,.828),ring(.62,.94)],bronze);
    const center=m.point(at(0,6.466,.94),0xffedc6,21);
    const edge=ring(.62,.94).map(p=>m.point(p,0xffedc6,21));
    for(let i=0;i<edge.length;i++)m.ids.push(edge[i],center,edge[(i+1)%edge.length]);
    for(const r of [.64,.58,.445])trace(m,ring(r,.966),r>.62?.033:.015,r>.62?brass:prussian);
    // Gilded openwork in the four spandrels, outside the dial's outer ring.
    for(const s of signs)for(const t of signs){
      const diamond=([[.48,.49],[.616,.568],[.735,.49],[.616,.36]] as const)
        .map(([x,y])=>at(s*x,6.466+t*y,.956));
      trace(m,diamond,.021,brass);
      m.beam(at(s*.616,6.466+t*.47,.828),at(s*.616,6.466+t*.47,.966),.052,prussian);
      m.beam(diamond[1],diamond[3],.014,brass);
    }
    for(let j=0;j<60;j++){
      const a=j*tau/60;
      if(j%5) m.beam(dial(a,.538,.971),dial(a,.568,.971),.006,prussian);
      else {
        const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j/5];
        for(let k=0;k<roman.length;k++){
          const angle=a+(k-(roman.length-1)/2)*.085;
          const stroke=(u:number,v:number)=>m.beam(dial(angle+u,.466,.971),dial(angle+v,.563,.971),.009,prussian);
          if(roman[k]==='I')stroke(0,0);
          else {
            const spread=roman[k]==='X' ? .036 : 0;
            stroke(-spread,.033);
            stroke(spread,-.033);
          }
        }
      }
    }
    for(const [hour,r,w] of [[10.17,.306,.036],[2,.436,.022]]){
      const a=hour*tau/12;
      m.beam(dial(a,-.08,.991),dial(a,r,.991),w,prussian,0,.014);
    }
    m.orb(...at(0,6.466,1.01),.048,.048,bronze);
  });
  // Separate the steep lower roof, open-looking louvred belfry and
  // upper spire. Four-sided lathes are measured to the corner, not the flat.
  m.lathe(0,0,[[7.55,1.3],[8.26,.71]],slate,2,4);
  m.lathe(0,0,[[8.26,.71],[8.29,.805],[8.35,.805],[8.35,.65]],brass,0,4);
  m.box(0,8.35,0,.924,.42,.924,night);
  elevations(at=>{
    for(let i=-2;i<=2;i++){
      const x=i*.244;
      m.beam(at(x,8.32,.497),at(x,8.79,.497),.022,brass);
      m.beam(at(i*.428,7.58,.897),at(i*.244,8.26,.51),.016,bronze);
    }
    for(let i=0;i<5;i++){
      const y=8.36+.078*i;
      m.surface([signs.map(s=>at(s*.469,y,.516)),signs.map(s=>at(s*.469,y+.054,.461))],0x71818a,0,false);
    }
  });
  m.lathe(0,0,[[8.75,.656],[8.77,.836],[8.846,.836]],brass,0,4);
  m.lathe(0,0,[[8.846,.836],[9.06,.526],[9.62,.07]],slate,2,4);
  for(const [h,r] of [[7.6,1.29],[8.02,.96],[9.045,.592]])m.lathe(0,0,[[h,r],[h+.046,r-.026]],brass,10,4);
  m.beam([0,9.58,0],[0,10.05,0],.049,brass,10,.009);
}
