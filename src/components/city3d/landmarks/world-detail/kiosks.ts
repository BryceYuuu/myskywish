import {signs,tau,type V,type DistrictModel} from '../district-kit';
import {walkers} from '../street-life';
const wood=0x703b25,dark=0x27323d,cream=0xf9e5be,gold=0xd8993d,green=0x487448;

// Street furniture is measured in the same ten-metre units as the precinct.
// Each scene fits in a 10 by 6 metre rectangle, with open space on the long side.
export function kiosk(m:DistrictModel,key:string,a:number,b:number){
  const table=(top:number)=>{
    m.box(0,top-.017,0,.73,.017,.245,wood);
    for(const x of signs)for(const z of signs)m.box(x*.316,0,z*.086,.021,top,.021,dark);
  };
  const ribbon=(x:number,y:number,z:number,w:number,h:number,c:number,k=0)=>{
    m.box(x,y,z,w,h,.024,c,k);
  };
  const glow=(x:number,y:number,z:number)=>m.lamp(x,y,z,.026);
  const ring=(r:number,y:number,z:number,c:number,k=0)=>{
    const points:V[][]=[];
    for(let i=0;i<=16;i++){
      const t=i*tau/16;
      points.push([r,r-.023].map(d=>[d*Math.cos(t),y+d*Math.sin(t),z]));
    }
    m.surface(points,c,k,false);
  };
  // A low kerb follows the paving, covering minor changes between the tile and
  // surrounding inlay. Its underside stays below the lowest accepted slab.
  m.box(0,-.066,0,.956,.112,.523,0x796956,5);
  m.box(0,.042,0,.965,.016,.533,0xcbb69a,5);
  const start=m.xyz.length,lamps=m.bulbs.length;
  switch(key){
    case 'tea':case 'cafe': {
      const Asian=key==='tea';
      const canopy=Asian?.16:.218;
      for(const x of Asian?[-.227,.227]:[0]){
        m.lathe(x,0,[[0,.033],[.031,.018],[.358,.009]],wood,0,8);
        for(let i=0;i<12;i++){
          const sector=(y:number,r:number):V[]=>[i,i+1].map(j=>[x+r*Math.sin(j*tau/12),y,r*Math.cos(j*tau/12)]);
          m.surface([sector(.366,.012),sector(.331,canopy*.84),sector(.306,canopy),sector(.28,canopy)],i%2?a:b,0,false);
        }
        glow(x,.28,.022);
        m.lathe(x,0,[[.094,.084],[.11,.084],[.11,0]],cream);
        for(const s of signs){
          m.lathe(x+s*.119,.046,[[0,.021],[.059,.017],[.066,.034],[.074,.034],[.074,0]],a,0,6);
          m.lathe(x+s*.036,0,[[.11,.012],[.13,.016],[.13,0]],b,0,6);
        }
      }
      walkers(m,0,[[.04,.17,a],[-.049,.166,dark]]);
      break;
    }
    case 'market':case 'pastry':case 'books':case 'fruit':case 'cloth':case 'flower': {
      for(const s of signs){
        m.box(s*.36,0,-.102,.028,.374,.028,wood);
        m.beam([s*.36,.221,-.1],[s*.36,.319,.098],.012,wood);
        glow(s*.305,.28,.082);
      }
      for(let i=0;i<9;i++){
        const x=(i-4)*.091,c=i%2?b:a;
        m.surface([[-.157,.361],[-.105,.389],[.162,.306],[.162,.27+i%2*.006]].map(([z,y])=>[
          [x-.046,y,z],[x+.046,y,z]
        ]),c,0,false);
      }
      table(.119);
      for(let i=-2;i<=2;i++){
        const x=i*.134,c=[a,b,cream,0xd25e35,green][i+2];
        if(key==='books'){
          for(let j=0;j<4;j++)m.box(x-.048+j*.032,.119,.019,.031,.077+.024*Math.cos(i*7+j*4)**2,.097,[c,a,b,dark][j]);
        }else if(key==='cloth'){
          m.box(x,.119,0,.127,.024,.247,c);
          ribbon(x,.049,.124,.13,.091,c);
          ribbon(x,.065,.13,.124,.012,i%2?a:b,10);
          m.lathe(x,-.081,[[.14,.034],[.24,.035],[.24,.015]],c,0,7);
        }else if(key==='flower'){
          m.lathe(x,0,[[.119,.032],[.177,.049],[.178,0]],green,0,6);
          for(let j=0;j<4;j++)m.orb(x+.036*Math.sin(j*1.7),.186+.02*(j%2),Math.cos(j*1.7)*.036,.033,.029,i%2?a:b,0,5,2);
        }else{
          m.box(x,.119,0,.131,.021,.153,0xb38146);
          for(const s of signs)for(const t of signs)m.orb(x+.029*s,.15,.034*t,.027,key==='pastry'?.014:.027,
            key==='fruit'?[green,0xf08227,0xb83021,0xf2bb43,0x782753][i+2]:key==='market'?c:gold,0,5,2);
        }
      }
      walkers(m,0,[[-.25,.204,a],[.16,.191,b],[.24,.209,dark]]);
      break;
    }
    case 'tram':{
      // A streetcar-shaped kiosk with separate clerestory and end platforms.
      for(const s of signs){
        for(const z of signs)m.orb(.234*s,.05,.087*z,.057,.05,dark,0,8,3);
        m.box(s*.354,.067,0,.103,.043,.191,a);
        ribbon(s*.36,.113,.095,.065,.047,cream);
        glow(s*.399,.137,0);
      }
      m.box(0,.078,0,.642,.137,.226,a);
      m.box(0,.202,0,.659,.015,.235,b);
      m.box(0,.218,0,.625,.134,.197,dark);
      for(let j=-3;j<=3;j++)for(const s of signs){
        ribbon(j*.086,.229,s*.098,.067,.089,cream,10);
        ribbon(j*.086+.038,.217,s*.107,.012,.146,b);
      }
      m.box(0,.348,0,.755,.033,.281,a);
      m.box(0,.378,0,.455,.021,.139,b);
      m.beam([0,.395,0],[.238,.494,0],.009,dark);
      walkers(m,0,[[-.13,.2,b],[.047,.186,dark]]);
      break;
    }
    case 'arch':case 'scroll':case 'gallery':case 'screen':case 'gong': {
      const asian=key==='arch'||key==='gong';
      for(const s of signs){
        m.box(s*.349,0,0,.046,.404,.051,asian?wood:dark);
        m.box(s*.349,0,0,.091,.057,.128,cream,5);
        glow(s*.291,.341,0);
      }
      m.box(0,.392,0,.868,.031,.071,a);
      if(asian){
        for(const s of signs)m.beam([s*.314,.399,0],[s*.452,.461,0],.021,b,0,.011);
        m.box(0,.371,0,.708,.016,.067,gold,10);
      }
      if(key==='arch'){
        for(let j=-2;j<=2;j++){
          const x=j*.106,y=.239+.014*Math.abs(j);
          m.beam([x,.37,0],[x,y,0],.006,wood);
          m.orb(x,y,0,.045,.061,j%2?a:b,j%2?0:10,8,4);
          m.box(x,y-.083,0,.013,.034,.009,a);
        }
      }else if(key==='gong'){
        for(const s of signs)m.beam([s*.08,.381,0],[s*.05,.327,0],.008,gold);
        m.orb(0,.209,0,.139,.139,b,0,12,6);
        ring(.119,.209,.081,gold,10);ring(.09,.209,.112,a);
        m.orb(0,.209,.132,.042,.042,wood);
      }else{
        const n=key==='screen'?1:3;
        for(let i=0;i<n;i++){
          const x=(i-(n-1)*.5)*.201,w=n===1?.589:.183;
          ribbon(x,.079,0,w,.251,key==='scroll'?b:wood);
          ribbon(x,.091,.01,w-.021,.228,key==='screen'?dark:cream);
          for(let j=-2;j<=2;j++)ribbon(x+w*.156*j,.096,.014,w*.137,.094+.062*Math.cos(i+j*2),i%2?b:a,key==='screen'?17:0);
          m.orb(x+.021,.265,.025,.024,.024,b,10,6,3);
        }
      }
      walkers(m,0,[[-.247,.176,dark],[.223,.158,b]]);
      break;
    }
    case 'vase':case 'urn': {
      const count=key==='urn'?1:3;
      for(let i=0;i<count;i++){
        const x=(i-1)*.27*(count>1?1:0),r=(count===1?.201:i===1?.141:.092);
        m.lathe(x,0,[[0,r],[.035,r],[.035,.66*r],[r*.62,r*.95],[r*1.08,r],[r*1.44,.57*r],[r*1.88,.43*r],[r*1.91,.64*r],[r*2,.64*r],[r*2,.5*r],[r*1.78,.44*r]],i%2?a:b,0,12);
        for(const h of [.73,.94])m.lathe(x,0,[[h*r,r],[(h+.07)*r,r*1.01]],i%2?b:a,10,12);
        if(count===1)for(const s of signs){
          m.beam([s*.167,.213,0],[s*.261,.318,0],.022,gold);
          m.beam([s*.261,.318,0],[s*.098,.318,0],.021,gold);
        }
      }
      break;
    }
    case 'pine':case 'palm':case 'plum':case 'orchard':{
      m.box(0,.005,0,.78,.078,.211,0x7c6049,5);
      m.box(0,.074,0,.798,.026,.235,b);
      for(let i=-1;i<=1;i++){
        const x=i*.261,h=i===0?.48:.353;
        m.beam([x,.08,0],[x,h,0],.022,wood,0,.011);
        if(key==='pine'){
          for(let j=0;j<3;j++)m.lathe(x,0,[[h-.241+j*.091,.129-.016*j],[h-.075+j*.091,0]],i?green:a,0,8);
        }else if(key==='palm'){
          for(let j=0;j<7;j++){
            const p=(u:number,t:number,y:number):V=>[x+Math.sin(j*.9)*u+t*Math.cos(j*.9),y,Math.cos(j*.9)*u-t*Math.sin(j*.9)];
            m.surface([[p(0,0,h),p(0,0,h-.024)],[p(.083,.04,h+.056),p(.083,-.04,h+.034)],[p(.183,0,h-.046),p(.173,0,h-.05)]],green,0,false);
          }
        }else{
          for(let j=0;j<3;j++){
            const u=x+.072*Math.cos(j*2.09),v=.062*Math.sin(j*2.09),y=h-.043*j;
            m.beam([x,h-.13,0],[u,y,v],.012,wood);
            m.orb(u,y,v,.086,.072,key==='plum'?0xefb2b3:green,0,7,3);
            m.orb(u,y-.016,v+.073,.021,.019,key==='plum'?a:b,10,6,2);
          }
        }
      }
      break;
    }
    case 'bollard':case 'sail':case 'tide': {
      if(key==='bollard'){
        for(let i=-2;i<=2;i++){
          const x=i*.203;
          m.lathe(x,0,[[0,.044],[.145,.032],[.156,.043],[.175,.04],[.175,0]],a,0,7);
          if(i===2)break;
          for(let j=0;j<5;j++){
            const at=(k:number):V=>[x+.203*k/5,.136-.058*Math.sin(k*Math.PI/5),0];
            m.beam(at(j),at(j+1),.006,b);
          }
        }
        for(const s of signs)glow(s*.406,.193,0);
        walkers(m,0,[[-.11,.111,a],[.08,.143,b]]);
      }else if(key==='sail'){
        m.lathe(0,0,[[0,.18],[.055,.157],[.055,0]],dark,0,10);
        for(let i=-1;i<=1;i++){
          const h=i===0?.54:i===1?.4:.318,x=i*.178;
          m.beam([x,.035,0],[x,h,0],.011,gold);
          m.box(x,.021,0,.061,.058,.065,gold);
          const rows:V[][]=[];
          for(let j=0;j<=6;j++){
            const t=j/6,y=.093+t*(h-.093);
            rows.push([[x,y,0],[x+.21*(1-t),y,.088*Math.sin(t*3.14)]]);
          }
          m.surface(rows,i?a:b,0,false);
          glow(x,h+.012,0);
        }
      }else{
        for(let i=0;i<3;i++){
          const line:V[][]=[];
          for(let j=0;j<=12;j++){
            const x=(j-6)*.07,y=.115+.075*Math.sin(j*.61+i*.84)+.064*i;
            line.push([[x,0,.09*i],[x,y,.09*i]]);
          }
          m.surface(line,i===0?a:i===1?b:cream,0,false);
          for(let j=1;j<line.length;j++)m.beam(line[j-1][1],line[j][1],.009,gold,i===2?10:0);
        }
      }
      break;
    }
    case 'lotus':case 'ice':case 'lyre':{
      if(key==='lotus'){
        m.lathe(0,0,[[0,.193],[.061,.244],[.083,.24],[.083,0]],b,0,16);
        for(let j=0;j<12;j++){
          const t=j*tau/12;
          const petal=(u:number,y:number,d:number):V=>[Math.sin(t)*u+Math.cos(t)*d,y,Math.cos(t)*u-Math.sin(t)*d];
          m.surface([[petal(.03,.072,0),petal(.03,.081,0)],[petal(.119,.168,.063),petal(.119,.17,-.063)],[petal(.167,j%2?.306:.236,0),petal(.176,j%2?.307:.236,0)]],j%2?a:cream,0,false);
        }
        m.orb(0,.195,0,.081,.101,gold,10,9,4);
      }else{
        for(let i=-5;i<=5;i++){
          const h=key==='ice'?.47-.052*Math.abs(i)+.038*Math.sin(i*2):.165+.255*Math.cos(i*.41+.4)**2;
          const x=i*.071;
          m.lathe(x,0,[[0,.049],[h*.83,.039],[h,key==='ice'?0:.039]],i%2?a:b,0,6);
          m.orb(x,h,.001,.016,.018,gold,10,6,2);
          if(key==='lyre')m.box(x,.054,.088,.064,i%2?.106:.058,.109,i%2?dark:cream);
        }
      }
      break;
    }
    case 'dial':case 'record':case 'star':case 'lens': {
      for(const s of signs)m.beam([s*.119,0,0],[s*.073,.221,0],.017,dark);
      ring(.23,.27,.001,a);ring(.206,.27,.003,b,10);
      if(key==='lens'){
        for(const s of signs){
          const pivot=m.xyz.length;
          ring(.205,.27,.002,s===1?a:b);
          for(let j=pivot;j<m.xyz.length;j+=3){m.xyz[j+2]=m.xyz[j]*.782*s;m.xyz[j]*=.622}
        }
      }else if(key==='star'){
        for(let i=0;i<5;i++){
          const at=(k:number):V=>[.196*Math.sin(k*tau/5),.27+.196*Math.cos(k*tau/5),.005];
          m.beam(at(i),at(i+2),.011,b);
        }
      }else{
        const isClock=key==='dial';
        for(let j=0;j<24;j++){
          const pt=(k:number,r:number):V=>[Math.sin(k*tau/24)*r,.27+Math.cos(k*tau/24)*r,.002];
          m.surface([[pt(j,0),pt(j,.19)],[pt(j+1,0),pt(j+1,.19)]],isClock?cream:dark,0,false);
          if(isClock&&j%2===0)m.beam(pt(j,.164),pt(j,.179),.006,dark);
        }
        if(isClock){
          m.beam([0,.27,.014],[.102,.383,.014],.008,dark);
          m.beam([0,.27,.014],[-.085,.332,.014],.012,dark);
        }else{ring(.086,.27,.006,b);ring(.063,.27,.007,a)}
      }
      glow(0,.27,.027);
      break;
    }
    default:throw Error('Unrecognised street object '+key);
  }
  for(let j=start+1;j<m.xyz.length;j+=3)m.xyz[j]+=.058;
  for(let j=lamps+1;j<m.bulbs.length;j+=3)m.bulbs[j]+=.058;
}
