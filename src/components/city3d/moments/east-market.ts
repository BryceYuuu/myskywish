import {fit,rim} from './street-cycle';
import {type M,type V,lamp,cream,brass,red,wood,ink,jade,paper,sides,tau,disc,counter,deck} from './east-space';

export function kite(m:M,x:number,y:number,z:number,size:number,color:number,swallow=false){
  const p=(u:number,v:number,w=0):V=>[x+size*u,y+size*v,z+size*w];
  m.beam([x-.095,.022,z-.034],p(0,0),.006,wood);
  for(const s of sides){
    const l=p(0,.57),a=p(s*.7,.24),b=p(0,-.09),c=p(s*(swallow?.4:.04),-.56);
    m.surface([[l,a],[b,c]],color,4,false);
    m.surface([[p(s*.06,.41,.018),p(s*.48,.232,.018)],[p(s*.07,.12,.05),p(s*.092,.061,.018)]],s>0?cream:brass,4,false);
    m.beam(a,l,.008,wood,4);
    m.beam(c,p(s*.13,-.89),.009,cream,4);
    m.beam(p(s*.13,-.89),p(s*.28,-1.08),.032,color,4,.004);
  }
  m.beam(p(0,.57,.02),p(0,-.22,.02),.015,brass,4);
  disc(m,x,y+.11*size,z+.017,.024,ink,cream,1,8);
}
export function cart(m:M,x:number,z:number,w:number,c:number){
  counter(m,x,z,w,c,.224);
  for(const s of sides){
    const a=x+s*w*.31;
    disc(m,a,.103,z+.166,.103,ink,wood,0,12);
    for(let j=0;j<4;j++){
      const dx=Math.sin(j*.785)*.088,dy=Math.cos(j*.785)*.088;
      m.beam([a+dx,.103+dy,z+.181],[a-dx,.103-dy,z+.181],.006,cream);
    }
    lamp(m,a,.103,z+.19,.019);
  }
  m.beam([x+w*.5,.126,z],[x+w*.5+.19,.222,z],.014,wood);
}
export function tea(m:M,x:number,z:number,c=jade,base=0,r=.235){
  m.lathe(x,z,[[base,.073],[base+.031,.081],[base+.127,.032],[base+.133,r],[base+.153,r],[base+.153,.001]],wood,0,10);
  m.lathe(x,z,[[base+.153,.029],[base+.166,.052],[base+.204,.056],[base+.222,.033]],c);
  m.lathe(x,z,[[base+.222,.034],[base+.228,.029],[base+.233,.008],[base+.244,.008],[base+.245,0]],cream,0,6);
  m.beam([x+.043,base+.18,z],[x+.093,base+.22,z],.016,c,0,.008);
  m.beam([x-.036,base+.172,z],[x-.078,base+.186,z],.007,c);
  m.beam([x-.078,base+.186,z],[x-.046,base+.213,z],.007,c);
  for(const s of sides){
    const pos=x+s*.147;
    m.lathe(pos,z+.056,[[base+.154,.029],[base+.204,.04],[base+.206,.031],[base+.18,.01]],cream,0,8);
    m.lathe(pos,z+.056,[[base+.198,.031],[base+.198,.001]],0xb75d29,0,8);
    m.lathe(x+s*(r+.097),z,[[base,.072],[base+.065,.05],[base+.11,.092],[base+.117,.001]],c);
  }
}
export function trays(m:M,x:number,z:number,w:number,c:number,food:number,theme:'tea'|'bowls'|'pottery'|'steamer'|'fruit'|'flowers'|'drink'|'bread'|'lanterns'){
  counter(m,x,z,w,c);
  const n=Math.max(2,Math.round(w/.198));
  for(let i=0;i<n;i++){
    const a=x+w*((i+.5)/n-.5);
    const t=i%2?cream:food,h=i%2?.105:.176;
    switch(theme){
      case 'pottery':
        m.lathe(a,z,[[.174,.038],[.19,.038],[.19+h*.46,.075],[.174+h,.03],[.21+h,.025],[.23+h,.045],[.23+h,.025],[.206+h,.019]],t,0,10);
        m.lathe(a,z,[[.19+h*.46,.076],[.212+h*.46,.067]],i%2?food:brass,10,10);
        break;
      case 'bowls':
        m.lathe(a,z,[[.174,.042],[.192,.05],[.248,.083],[.252,.074],[.239,.02]],t,0,10);
        m.lathe(a,z,[[.247,.068],[.253,.01]],0xe6a93e,0,9);
        for(const k of sides)m.beam([a,.241,z],[a+.11+k*.019,.37,z],.004,wood);
        break;
      case 'steamer':
      case 'tea':
        for(let j=0;j<(theme==='tea'?1:(i%2+1));j++)m.lathe(a,z,[[.174+j*.06,.085],[.231+j*.06,.085],[.236+j*.06,.075],[.216+j*.06,0]],0xda9a56,0,10);
        for(let j=0;j<4;j++)m.orb(a+.043*Math.cos(j*1.57),.23+(theme==='tea'?0:i%2*.06),z+.043*Math.sin(j*1.57),.029,.026,food,0,5,2);
        break;
      case 'fruit':
      case 'flowers':
        m.lathe(a,z,[[.174,.049],[.214,.082],[.234,.083],[.233,.003]],wood,0,7);
        for(let j=0;j<5;j++){
          const b=a+.052*Math.cos(j*1.57),d=z+.055*Math.sin(j*1.57);
          const y=.242+(j===4?.065:0)+(theme==='flowers'?.106:0);
          if(theme==='flowers')m.beam([a,.223,z],[b,y,d],.009,jade);
          m.orb(b,y,d,.04,.056,j%2?t:food,0,5,2);
          m.beam([b,y+.039,d],[b+.028,y+.093,d],.023,0x5b984f,0,.003);
        }break;
      case 'drink':
        m.lathe(a,z,[[.174,.048],[.31,.064],[.344,.07],[.344,.004]],i%2?0xe8a56e:t,0,8);
        m.beam([a,.34,z],[a+.029,.421,z],.009,red);
        for(let j=0;j<5;j++)m.orb(a+.05*Math.sin(j*1.26),.193,z+.05*Math.cos(j*1.26),.014,.015,ink,0,4,2);
        break;
      case 'bread':
        for(let j=0;j<3;j++)m.beam([a-.047,.178,z+.05],[a+j*.038,.32+j*.037,z-.076],.029,j%2?cream:food,0,.019);
        m.lathe(a,z,[[.176,.077],[.235,.091]],0xac532c,0,7);
        break;
      case 'lanterns':
        lamp(m,a,.248,z,.053,t); break;
    }
  }
}
export function books(m:M,x:number,z:number,w:number,c:number,rows=3){
  const h=.116*rows;
  m.box(x,0,z,w,h+.032,.115,c);
  for(let j=0;j<rows;j++){
    const y=.019+.116*j;
    m.box(x,y,z+.108,w+.043,.012,.134,brass);
    const n=Math.round(w/.047);
    for(let i=0;i<n;i++)m.box(x+w*((i+.5)/n-.5),y+.012,z+.103,w/n-.005,.063+.012*((i+2*j)%4),.102,[wood,cream,jade,red,brass,ink][(i+5*j)%6]);
  }
}
export function bike(m:M,x:number,z:number,c:number,box=false,scale=.61){
  const start=m.xyz.length;
  for(const sign of sides)rim(m,x+.172*sign,z,.104);
  const a:V=[x-.176,.103,z],b:V=[x-.06,.224,z],d:V=[x,.106,z],e:V=[x+.127,.212,z];
  for(const [u,v] of [[a,b],[a,d],[b,d],[b,e],[d,e],[e,[x+.172,.11,z] as V],[e,[x+.097,.27,z] as V]])m.beam(u,v,.0065,c);
  m.box(x-.06,.224,z,.07,.019,.054,wood);
  m.box(x+.097,.259,z,.018,.02,.14,ink);
  if(box){m.box(x-.185,.224,z,.19,.124,.192,c);m.box(x-.185,.346,z,.197,.018,.201,cream);}
  fit(m,start,x,z,scale);
}
export function tram(m:M,x:number,z:number,w:number,c:number,upper=false){
  m.box(x,.048,z,w,.118,.354,c);
  m.box(x,.068,z,w+.019,.029,.365,ink);
  m.box(x,.147,z,w+.007,.017,.36,cream);
  const n=Math.round(w/.175);
  for(const s of sides){
    for(const side of sides)disc(m,x+s*w*.316,.071,z+side*.169,.071,ink,0x7c7567,0,10);
    m.box(x+s*w*.42,.064,z+.163,.127,.032,.084,ink);
    m.box(x,.009,z+.172*s,w+.521,.016,.018,ink,10);
    lamp(m,x+s*(w*.5-.017),.134,z+.185,.032);
  }
  for(let j=0;j<=(upper?1:0);j++){
    const h=.154+.211*j;
    m.box(x,h,z,w-.025,.147,.342,0xe4bb85,12);
    m.box(x,h+.148,z,w+.038,.036,.37,cream);
    m.box(x,h+.184,z,w+.038,.027,.37,c);
    for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),h,z,.031,.159,.361,c);
    for(const s of sides)m.box(x+s*(w*.5-.027),h+.023,z,.062,.056,.374,ink);
  }
  const t=upper?.576:.365;
  m.box(x,t,z,w+.074,.036,.413,ink,2);
  m.box(x,t+.031,z,w*.61,.036,.24,c);
  m.beam([x-.225,t+.065,z],[x+.04,t+.309,z],.011,ink);
  m.beam([x+.04,t+.309,z],[x+.54,t+.486,z],.011,ink);
}
export function sampan(m:M,x:number,z:number,w:number,c:number,sail=false){
  m.box(x,.008,z,w+.363,.027,.663,0x308d9b,13);
  const sections=[-1,-.76,-.47,.52,.84,1].map((u):V[]=>{
    const t=x+w*.5*u,r=.189*(1-.95*Math.abs(u)**4);
    return [[t,.162+.1*u**4,z-r],[t,.058,z-r*.57],[t,.055,z+r*.57],[t,.162+.1*u**4,z+r]];
  });
  m.surface(sections,wood,0,false);
  m.box(x,.112,z,w*.77,.047,.25,0xdf9857);
  for(const s of sides)for(let i=1;i<sections.length;i++)m.beam(sections[i-1][s>0?3:0],sections[i][s>0?3:0],.015,brass,10);
  if(sail){
    m.box(x,.15,z,.036,.87,.034,wood);
    for(const s of sides){
      const h=s<0?.98:.81,a=x+s*w*.384;
      m.surface([[[x,.289,z],[x,h,z]],[[x+s*w*.113,.294,z+.099],[x+s*w*.117,h-.214,z+.074]],[[a,.318,z],[a,.356,z]]],s>0?c:cream,4,false);
    }
    m.beam([x,1,z],[x+.215,.969,z],.041,red,4,.004);
  }else{
    for(const s of sides){
      m.box(x+s*w*.194,.129,z,.034,.33,.054,wood);
      lamp(m,x+s*w*.148,.347,z+.095,.049);
    }
    m.roof(x,.453,z,w*.54,.411,.096,c,.21);
  }
}
export function camera(m:M,x:number,z:number,c=wood,movie=false){
  const h=.345;
  for(let i=0;i<3;i++)m.beam([x+Math.cos(i*2.094)*.171,0,z+Math.sin(i*2.094)*.171],[x,h,z],.012,brass,0,.018);
  m.box(x,h,z,.223,.196,.235,c);
  for(const s of sides)m.box(x+s*.102,h,z+.12,.02,.197,.023,brass,10);
  disc(m,x,h+.106,z+.148,.083,brass,ink,0);
  disc(m,x,h+.106,z+.173,.051,ink,0x304059,0);
  m.orb(x-.014,h+.125,z+.18,.009,.009,0xbfdeec,11,4,2);
  if(movie)for(const s of sides){
    const a=x+s*.103,y=h+.262;
    disc(m,a,y,z,.098,ink,0xa19f8e);
    for(let i=0;i<5;i++)disc(m,a+.051*Math.cos(i*tau/5),y+.051*Math.sin(i*tau/5),z+.02,.018,wood,ink,0,5);
  }
}
export function music(m:M,x:number,z:number,c:number,struck=false){
  if(struck){
    for(const s of sides)m.beam([x+s*.214,0,z],[x-s*.162,.224,z],.021,wood);
    disc(m,x,.288,z,.216,c,cream,0,24);
    disc(m,x,.288,z+.012,.109,wood,red,11);
    for(let i=0;i<16;i++)m.orb(x+.169*Math.cos(i*tau/16),.288+.169*Math.sin(i*tau/16),z+.008,.012,.012,brass,10,4,2);
    m.box(x,.266,z-.113,.386,.075,.19,c);
    return;
  }
  m.box(x,.015,z,.26,.016,.24,ink);
  m.box(x,.024,z-.07,.025,.311,.026,ink);
  m.orb(x,.151,z,.133,.131,c,0,12,6);
  m.orb(x,.29,z,.108,.104,c,0,12,6);
  m.box(x,.314,z,.042,.341,.041,wood);
  m.box(x,.604,z,.059,.113,.048,c);
  disc(m,x,.238,z+.112,.064,brass,ink,0,10);
  for(const s of sides)m.beam([x+.012*s,.1,z+.134],[x+.012*s,.659,z+.026],.003,cream);
  for(let i=0;i<4;i++)m.box(x,.611+i*.028,z,.091,.009,.016,cream);
}

export function cab(m:M,x:number,z:number,c:number){
  m.box(x,.071,z,.741,.123,.316,c);
  m.box(x,.082,z,.768,.023,.324,ink);
  m.box(x,.168,z,.762,.029,.314,c);
  for(const s of sides){
    for(const k of sides)disc(m,x+s*.232,.086,z+k*.167,.084,ink,brass,10,12);
    m.box(x+s*.377,.136,z,.027,.034,.256,cream,1);
    m.beam([x+s*.229,.195,z],[x+s*.163,.328,z],.013,c);
    for(const k of sides){
      const pane=(y:number,w:number,d:number):V[]=>[[x,y,z+d*k],[x+s*w,y,z+d*k],[x+s*w,y,z]];
      m.surface([pane(.189,.236,.152),pane(.323,.163,.138)],0x5b8f9d,0,false);
      m.beam([x+s*.237,.195,z+k*.152],[x+s*.163,.328,z+k*.138],.012,c);
    }
  }
  m.box(x,.193,z,.018,.148,.304,ink);
  m.box(x,.317,z,.35,.026,.294,c);
  m.box(x,.343,z,.147,.055,.069,cream,1);
}
export function panda(m:M,x:number,z:number){
  m.orb(x,.206,z,.175,.213,paper,0,12,7);
  m.orb(x,.419,z,.227,.164,paper,0,12,7);
  for(const s of sides){
    m.orb(x+s*.159,.568,z,.068,.063,ink,0,8,4);
    m.orb(x+s*.094,.422,z+.167,.063,.081,ink,0,8,5);
    m.orb(x+s*.086,.436,z+.227,.014,.019,cream,0,5,3);
    m.orb(x+s*.112,.073,z+.089,.078,.073,ink,0,8,4);
    m.beam([x+s*.146,.293,z+.027],[x+s*.112,.221,z+.152],.053,ink);
  }
  m.orb(x,.368,z+.204,.037,.022,ink);
  m.beam([x-.159,.138,z+.198],[x+.224,.34,z+.235],.013,0x91b65a);
}
export function cargo(m:M,x:number,z:number,c:number){
  bike(m,x+.162,z,c,false,1);
  m.beam([x-.188,.147,z],[x+.071,.167,z],.011,ink);
  disc(m,x-.26,.103,z+.174,.102,ink,c);
  m.box(x-.289,.14,z,.36,.073,.324,c);
  m.box(x-.459,.168,z,.04,.174,.317,c);
  for(const s of sides)m.beam([x-.457,.248,z+.134*s],[x-.367,.437,z+.175*s],.012,brass);
  m.roof(x-.283,.429,z,.451,.383,.096,c,.2);
  for(let i=0;i<7;i++)m.orb(x-.44+i*.054,.431,z+.176,.035,.034,i%2?cream:0xff8059,11,5,3);
}
export function pages(m:M,x:number,z:number,w:number,c:number){
  // Open concertina book on a stone plinth.
  m.box(x,.018,z,w+.042,.13,.42,ink);
  m.box(x,.148,z,w+.085,.018,.453,brass,10);
  for(const s of sides){
    for(let j=0;j<5;j++){
      const row=(u:number):V[]=>[0,.085,.333,.483].map((q,i)=>[x+s*w*q,.183+q*(.15+.067*j)+Math.sin(6*q)*.056,z+u*(i===3?.201:.19)]);
      const a=row(-1),b=row(1);
      m.surface([a,b],!j?c:cream,0,false);
      for(let k=1;k<4;k++)m.beam(b[k-1],b[k],.007,!j?c:brass);
    }
    for(let j=0;j<6;j++)m.beam([x+s*w*.103,.288,z-.137+.053*j],[x+s*w*.385,.401,z-.137+.053*j],.004,ink);
  }
}
export function pavilion(m:M,x:number,z:number,c:number,r=.45){
  m.lathe(x,z,[[0,r*.86],[.049,r*.86],[.049,.005]],0xbc9a82,0,8);
  for(let i=0;i<6;i++){
    const a=x+Math.cos(Math.PI*i/3)*r*.709,b=z+Math.sin(Math.PI*i/3)*r*.709;
    m.lathe(a,b,[[.04,.037],[.136,.03],[.522,.021],[.578,.04]],wood,0,6);
    if(i%2===0)lamp(m,a,.425,b+.039,.046);
  }
  m.lathe(x,z,[[.553,.003],[.561,r],[.607,r],[.706,r*.69],[.971,.032],[.985,0]],c,2,8);
  m.lathe(x,z,[[.569,r+.003],[.586,r+.003]],brass,10,8);
  for(let i=0;i<8;i++)m.beam([x+r*Math.cos((i+.5)*tau/8),.608,z+r*Math.sin((i+.5)*tau/8)],[x,.99,z],.011,brass);
  lamp(m,x,.989,z,.031);
}
export function wharf(m:M,x:number,z:number,w:number,c:number,n=5){
  deck(m,x,z,w,c,.103,.186);
  for(let i=0;i<=n;i++){
    const a=x+(i/n-.5)*(w-.072);
    m.box(a,.105,z,.052,.214,.059,c);
    if(!(i%2))lamp(m,a,.32,z,.034);
    if(i<n){
      const t=(w-.072)/n;
      m.beam([a,.26,z],[a+t/2,.179,z],.012,cream);
      m.beam([a+t/2,.179,z],[a+t,.26,z],.012,cream);
    }
  }
}
export function ribbon(m:M,x:number,z:number,c:number,shape:'coil'|'heart'|'loop'|'flower'|'wave'){
  m.lathe(x,z,[[0,.309],[.057,.313],[.08,.252],[.08,.001]],ink,0,18);
  m.lathe(x,z,[[.046,.313],[.061,.313]],brass,10,18);
  for(const s of sides){
    const point=(a:number,t:number):V=>{
      if(shape==='heart')return [x+s*.35*Math.sin(a)**3,.526+.029*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)),z+s*.04*t];
      if(shape==='flower')return [x+s*(.243+.104*Math.cos(5*a))*Math.sin(a),.524+(.243+.104*Math.cos(5*a))*Math.cos(a),z+.032*t];
      if(shape==='coil')return [x+s*.269*Math.sin(2*a),.088+.853*a/Math.PI,z+.16*s*Math.cos(2*a)+t*.041];
      if(shape==='wave')return [x+s*.326*Math.sin(2*a),.47+.388*Math.cos(a),z+s*.18*Math.cos(3*a)+.05*t];
      return [x+.363*s*Math.sin(a),.441+.361*Math.cos(a),z+s*.2*Math.cos(a)+.058*t];
    };
    const n=24;
    const rows:V[][]=[];
    for(let j=0;j<=n;j++){
      const a=j*Math.PI/n;
      rows.push([point(a,-1),point(a,1)]);
      if(j)m.beam(rows[j-1][1],rows[j][1],.022,c,11);
      if(j)m.beam(rows[j-1][0],rows[j][0],.013,brass,10);
    }
    m.surface(rows,s>0?c:brass,0,false);
  }
  if(shape==='flower'||shape==='heart')m.box(x,.076,z,.046,.25,.044,brass);
  lamp(m,x,.497,z,.038);
}
export function ticker(m:M,x:number,z:number,w:number,h:number,c:number){
  for(const s of sides){
    m.box(x+s*w*.489,0,z,.024,h+.032,.078,ink);
    lamp(m,x+s*w*.489,h+.042,z,.039);
  }
  m.box(x,h-.11,z,w,.11,.052,c);
  for(let j=0;j<9;j++)m.box(x+(j-4)*w*.091,h-.097,z+.028,w*.056,.016*((j+1)%4+1),.015,j%2?brass:cream,11);
}


/** Alternating masonry bands, a caged lantern room and a copper cap. */
export function beacon(m:M,x:number,z:number,h:number,color:number){
  m.lathe(x,z,[[0,.213],[.053,.212],[.093,.161],[h*.69,.117],[h*.731,.152],[h*.781,.152],[h*.781,0]],paper,0,14);
  for(let i=1;i<=3;i++){
    const u=.18*i;
    m.lathe(x,z,[[u*h,.18-.08*u],[(u+.088)*h,.171-.08*u]],color,0,14);
  }
  m.lathe(x,z,[[h*.935,.161],[h,.051],[h+.031,.001]],color,2,12);
  for(let i=0;i<8;i++)m.box(x+.11*Math.cos(tau*i/8),h*.761,z+.11*Math.sin(tau*i/8),.015,h*.18,.015,ink);
  lamp(m,x,h*.85,z,.074);
}

export function avenueLamp(m:M,x:number,z:number,c:number,h=.873){
  m.lathe(x,z,[[0,.087],[.041,.087],[.061,.058],[.164,.052],[.191,.029],[h-.086,.02],[h-.062,.049]],c,0,8);
  for(const s of sides){
    m.beam([x,h-.12,z],[x+.126*s,h-.06,z],.012,c);
    lamp(m,x+.126*s,h,z,.055);
    m.lathe(x+.126*s,z,[[h+.048,.078],[h+.111,.006]],c,2,8);
  }
}
