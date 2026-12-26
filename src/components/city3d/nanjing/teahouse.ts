import { gild } from './lettering';
import { signs, type DistrictModel, type V } from '../landmarks/district-kit';

// The front of the east gallery, after the theatre has been placed on the quay.
// Each figure sits between the paper backing and a row of real timber mullions.
export const teaRoom = { x: 3.284, y: .54, z: -5.8945, bay: 2.716 / 5 };
const timber = 0x57231c, edge = 0xe49a47, dark = 0x2b1820, silk = 0x602828;
const paper = 100, figure = 101, cup = 102, fan = 103, server = 104, bow = 105;

// A few fine leaves break up the edges of the warm paper screens.
function bamboo(m: DistrictModel, cx: number, cz: number, side: number) {
  const jade=0x235658;
  m.lathe(cx,cz,[[.416,.064],[.44,.08],[.504,.089],[.523,.066],[.54,.076]],jade,0,10);
  m.lathe(cx,cz,[[.514,.078],[.523,.068]],edge,17,10);
  m.lathe(cx,cz,[[.538,.076],[.543,.003]],dark,0,10);
  for (let i=-1;i<=1;i++) {
    const tip: V = [cx+.093*i, .875-.089*Math.abs(i)+.033*side, cz+.026*i];
    m.beam([cx,.54,cz],tip,.007,0x9ca05c,0,.003);
    for (let j=0;j<7;j++) {
      const dx=(j%2 ? -1:1)*(.084+.037*Math.sin(i+2*j)), dz=.064*Math.sin(i+4*j);
      const u=tip[0]-.011*i*j, v=tip[1]-.028*j, w=tip[2]-.003*i*j;
      m.surface([[[u,v,w],[u,v-.003,w]],
        [[u+.46*dx,v+.043,w+dz*.5],[u+.46*dx,v+.018,w+dz*.5+.01]],
        [[u+dx,v+.003,w+dz],[u+dx,v,w+dz]]],j%3 ? 0x50744b:0xabb565,0,false);
    }
  }
}

export function buildTeahouse(m: DistrictModel) {
  const { x, y, z, bay } = teaRoom;
  const seat = x - bay;
  // Cross sections follow the lean of each spine. The last two radii leave
  // room for the nearer sleeve between the shoulder and the timber screen.
  type Section = [height:number, forward:number, depth:number, width:number];
  const form = (cx:number, cy:number, dir:number, rows:Section[], pigment:number, kind:number) => {
    m.surface(rows.map(([h,dx,rx,rz])=>Array.from({length:8},(_,i):V=>{
      const a=i*Math.PI/4;
      return [cx+dir*(dx+rx*Math.cos(a)),cy+h,z+.07+rz*Math.sin(a)];
    })),pigment,kind);
  };
  const head = (cx: number, cy: number, dir: number, bun: boolean, kind: number) => {
    const skin=0xc87f58;
    // Slightly forward chin, cheekbone, brow and hairline in profile.
    form(cx,cy,dir,[[-.033,.013,.006,.009],[-.024,.005,.019,.017],
      [-.006,.002,.024,.023],[.011,0,.024,.022],[.023,-.003,.019,.017]],skin,kind);
    form(cx,cy,dir,[[-.019,-.015,.011,.018],[.009,-.005,.031,.026],
      [.026,-.005,.024,.021],[.034,-.006,.007,.005]],dark,kind);
    m.beam([cx+dir*.022,cy+.005,z+.071],[cx+dir*.031,cy-.006,z+.071],.005,skin,kind,.003);
    m.beam([cx+dir*.01,cy+.002,z+.09],[cx+dir*.02,cy+.003,z+.084],.002,dark,kind);
    m.beam([cx-dir*.013,cy+.008,z+.092],[cx-dir*.012,cy-.014,z+.086],.005,dark,kind,.002);
    if (bun) {
      m.orb(cx-dir*.024,cy+.026,z+.069,.017,.019,dark,kind,6,3);
      m.beam([cx-dir*.046,cy+.036,z+.08],[cx+.004*dir,cy+.018,z+.08],.0025,edge,kind,.001);
      m.beam([cx-dir*.046,cy+.036,z+.08],[cx-dir*.043,cy+.014,z+.082],.0014,edge,kind);
      m.orb(cx-dir*.043,cy+.011,z+.082,.004,.006,0x87b2a6,kind,4,2);
    }
  };
  const robe = (cx:number,dir:number,lean:number,kind:number) => {
    const standing=kind===server, shoulder=standing?.284:.261;
    form(cx,y,dir,[[standing?.013:.096,standing?-.009:.008,standing?.053:.057,.044],
      [standing?.109:.151,0,.042,.043],[shoulder-.071,lean*.53,.033,.037],
      [shoulder-.012,lean,.041,.045],[shoulder+.013,lean,.025,.029],
      [shoulder+.053,lean+.001,.013,.014]],silk,kind);
    // Two contrasting facings cross just below the throat.
    const a=cx+dir*lean;
    m.beam([a-.019*dir,y+shoulder+.016,z+.092],[a+.028*dir,y+shoulder-.028,z+.099],.004,edge,kind);
    m.beam([a+.022*dir,y+shoulder+.013,z+.087],[a-.015*dir,y+shoulder-.044,z+.109],.005,0xe8bc80,kind);
    form(cx,y,dir,[[shoulder-.082,lean*.52,.036,.041],[shoulder-.068,lean*.56,.036,.04]],dark,kind);
  };
  const table = (cx: number) => {
    m.box(cx,y+.212,z+.072,.226,.017,.104,dark,figure);
    m.box(cx,y+.21,z+.124,.217,.006,.004,edge,17);
    for (const side of signs) m.box(cx+side*.077,y,z+.094,.019,.212,.02,dark,figure);
    m.box(cx,y+.16,z+.095,.16,.012,.013,timber,figure);
  };
  // A chair back, wide sleeves and turned profiles keep the gestures legible
  // at a small screen size. Arms move about the elbow, not the whole figure.
  const guest = (cx: number, dir: number, gesture: number) => {
    m.box(cx,y+.08,z+.073,.143,.018,.096,timber,figure);
    for (const s of signs) m.box(cx+s*.056,y,z+.088,.014,.08,.028,dark,figure);
    // Fold the knees under the table and plant both heels behind the sill.
    for(const t of signs){
      const knee:V=[cx+dir*(.073+.009*t),y+.111,z+.069+.02*t];
      m.beam([cx,y+.123,knee[2]],knee,.023,silk,figure,.019);
      m.beam(knee,[cx+.063*dir,y+.022,knee[2]],.019,dark,figure,.013);
    }
    m.box(cx-.064*dir,y+.083,z+.074,.013,.177,.086,timber,figure);
    const lean=gesture===fan?-.011:gesture===cup?.005:.017;
    robe(cx,dir,lean,figure);
    head(cx+dir*(lean+.003),y+.334,dir,dir>0,gesture===bow ? bow : figure);
    const elbow:V=[cx+dir*.046,y+.205,z+.112];
    const wrist:V=[cx+dir*.103,y+.24,z+.112];
    m.beam([cx+dir*lean,y+.259,z+.096],elbow,.023,dark,figure,.018);
    m.beam(elbow,wrist,.022,dark,gesture,.012);
    m.beam([cx+dir*.097,y+.237,z+.112],wrist,.014,edge,gesture);
    m.orb(cx+dir*.111,y+.243,z+.112,.012,.009,0xc87f58,gesture,5,3);
    // Rest the supporting hand on the far edge of the table.
    m.beam([cx+dir*lean,y+.252,z+.043],[cx+dir*.064,y+.238,z+.044],.016,silk,figure,.011);
    m.beam([cx+dir*.063,y+.238,z+.044],[cx+dir*.092,y+.235,z+.049],.008,0xc87f58,figure,.005);
    if (gesture===cup) {
      const rim = cx+dir*.116;
      // Double wall, a celadon foot and the inner lip.
      m.lathe(rim,z+.112,[[y+.242,.011],[y+.246,.011],[y+.25,.017],[y+.264,.023],
        [y+.267,.024],[y+.267,.021],[y+.258,.018]],0xf4e1b9,cup,10);
      m.lathe(rim,z+.112,[[y+.252,.0183],[y+.255,.0196]],0x467a78,cup,10);
    } else if (gesture===fan) {
      const px=cx+dir*.126;
      m.beam([cx+dir*.113,y+.238,z+.11],[px,y+.332,z+.11],.004,dark,fan);
      // Round silk fan, its rim built edge-on rather than a camera-facing sprite.
      const centre=m.point([px,y+.332,z+.11],0xd98641,fan);
      for (let i=0; i<16; i++) {
        const angle=i*Math.PI/8;
        const rim=m.point([px+.05*Math.cos(angle),y+.332+.052*Math.sin(angle),z+.113],0xdb944d,fan);
        m.ids.push(centre,rim,i===15 ? centre+1 : rim+1);
      }
      // Bound silk edge, two turned faces of the ring and a knotted tassel.
      const hoop=(scale:number,dz:number)=>Array.from({length:16},(_,j):V=>[
        px+.05*scale*Math.cos(j*Math.PI/8),y+.332+.052*scale*Math.sin(j*Math.PI/8),z+dz]);
      m.surface([hoop(1.025,.111),hoop(1.025,.114),hoop(.952,.114)],0x764026,fan);
      const knot:V=[cx+dir*.107,y+.218,z+.11];
      m.beam([cx+dir*.113,y+.24,z+.11],knot,.002,edge,fan);
      m.beam(knot,[knot[0]+.004,y+.193,z+.109],.002,0xa63426,fan,.006);
      m.beam([px,y+.286,z+.115],[px-.021,y+.348,z+.115],.0025,dark,fan,.001);
      m.beam([px-.014,y+.319,z+.115],[px+.018,y+.346,z+.115],.002,dark,fan,.001);
      for (const t of [-1,1]) m.orb(px+t*.018,y+.349,z+.116,.009,.008,0xffcf9b,fan,5,3);
    }
  };

  for (let i=-2;i<=2;i++) {
    const cx=x+bay*i;
    m.box(cx,y+.112,z+.005,bay-.037,.364,.009,0xffca77,paper);
    // Mortised sill and outer handrail, concealing the feet behind the screen.
    m.box(cx,y,z+.144,bay,.097,.024,0x6f2c21);
    m.box(cx,y+.096,z+.145,bay,.014,.036,timber);
    m.box(cx,y+.105,z+.162,bay,.006,.008,edge,17);
    for (const n of [-1,0,1]) {
      m.box(cx+n*.145,y+.014,z+.157,.112,.067,.004,0x381c1c);
      m.box(cx+n*.145,y+.022,z+.16,.097,.05,.004,0x933724);
    }
    for (const height of [.118,.398,.459])
      m.box(cx,y+height,z+.126,bay-.042,.012,.013,timber);
    for (let j=-3;j<=3;j++)
      m.box(cx+.064*j,y+.405,z+.126,.008,.055,.011,timber);
    // Join neighbouring diamonds at a mullion between the upper rails.
    for(const j of [-2,0,2]){
      for(const side of signs){
        const joint:V=[cx+j*.064+side*.061,y+.434,z+.128];
        for(const h of [.408,.459])
          m.beam(joint,[cx+j*.064,y+h,z+.128],.0047,timber);
      }
      m.box(cx+j*.064,y+.428,z+.132,.011,.012,.004,edge,17);
    }
    // Small side screens leave the centre of each opening clear.
    for(const s of signs) for(const j of [0,1])
      m.box(cx+s*(.193+j*.029),y+.12,z+.127,.007,.285,.009,timber);
    if (Math.abs(i)===2) for (let j=-2;j<=2;j++)
      m.box(cx+.063*j,y+.12,z+.127,.009,.28,.01,timber);
  }
  table(seat);
  // A covered porcelain gaiwan and a lotus pastry behind the guests' wrists.
  const porcelain=0xffefd0, cobalt=0x24568a, top=y+.229;
  m.lathe(seat+.024,z+.06,[[top,.013],[top+.004,.027],[top+.006,.012],
    [top+.012,.013],[top+.029,.024],[top+.031,.023],[top+.037,.006],
    [top+.041,.008],[top+.042,0]],porcelain,0,10);
  m.lathe(seat+.024,z+.06,[[top+.025,.022],[top+.028,.024]],cobalt,0,10);
  m.lathe(seat-.027,z+.062,[[top,.014],[top+.005,.023],[top+.0055,0]],porcelain,0,10);
  for(let i=0;i<5;i++){
    const t=i*Math.PI*.4;
    m.orb(seat-.027+.009*Math.cos(t),top+.01,z+.062+.009*Math.sin(t),.008,.006,0xecaa5a,0,5,3);
  }
  m.orb(seat-.027,top+.014,z+.062,.006,.005,0xae3525,0,5,3);
  guest(seat-.141,1,cup);
  guest(seat+.139,-1,bow);
  guest(x+bay+.088,-1,fan);
  table(x+bay-.073);
  m.lathe(x+bay-.11,z+.084,[[y+.228,.017],[y+.251,.023],[y+.255,.024]],0xd09057,figure,7);
  // An attendant carries a tray between the tables. The teapot, handle,
  // spout and sleeves share one motion channel so they cannot drift apart.
  const a=x+.058;
  robe(a,-1,.017,server);
  head(a-.023,y+.347,-1,true,server);
  // The far palm supports the tray while the near hand steadies its edge.
  m.beam([a-.01,y+.282,z+.045],[a-.031,y+.205,z+.039],.02,silk,server,.016);
  m.beam([a-.031,y+.205,z+.039],[a-.136,y+.241,z+.056],.018,dark,server,.01);
  m.beam([a-.012,y+.284,z+.099],[a-.052,y+.207,z+.104],.024,dark,server,.019);
  m.beam([a-.052,y+.207,z+.104],[a-.101,y+.236,z+.107],.022,dark,server,.013);
  m.beam([a-.098,y+.235,z+.107],[a-.105,y+.24,z+.107],.013,edge,server);
  m.beam([a-.104,y+.24,z+.107],[a-.129,y+.245,z+.106],.008,0xc87f58,server,.006);
  m.box(a-.117,y+.25,z+.086,.158,.01,.07,timber,server);
  m.lathe(a-.128,z+.084,[[y+.26,.022],[y+.28,.03],[y+.301,.018],[y+.308,.005]],dark,server,8);
  m.beam([a-.151,y+.275,z+.079],[a-.175,y+.298,z+.08],.009,dark,server,.004);
  // A negative-space handle and inset lid stay legible against the screen.
  m.lathe(a-.128,z+.084,[[y+.301,.02],[y+.304,.02],[y+.307,.006]],edge,server,8);
  m.orb(a-.128,y+.31,z+.084,.005,.005,0x623329,server,6,3);
  const handle:V[]=[[-.108,.292],[-.092,.296],[-.088,.287],[-.093,.275],[-.106,.269]]
    .map(([u,v])=>[a+u,y+v,z+.085]);
  for(let i=1;i<handle.length;i++)m.beam(handle[i-1],handle[i],.0035,dark,server);
  m.lathe(a-.068,z+.085,[[y+.26,.009],[y+.264,.011],[y+.279,.017],
    [y+.28,.016],[y+.28,.014],[y+.269,.009]],0xa0c2b5,server,8);
  m.box(a-.117,y+.257,z+.119,.158,.006,.004,edge,server);

  // Floorboards and shadows beneath the sill. Keep the steps inset between the columns.
  for (let j=0; j<4; j++) m.box(x,y-.008,z+.178+.042*j,2.684,.018,.041,j%2 ? 0x935138 : 0x834431);
  for (let i=0; i<3; i++) m.box(x,y-.122,z+.368+.063*i,.77,.13-.043*i,.066,0xba966e,5);
  for (const side of signs) {
    const sx=x+side*.472;
    m.box(sx,.415,z+.494,.131,.039,.128,0x4d413c);
    m.box(sx,.454,z+.494,.086,.112,.084,0xfabba3,10);
    m.box(sx,.566,z+.494,.125,.014,.128,timber);
    for (const sign of signs) m.box(sx+.042*sign,.454,z+.536,.01,.114,.011,timber);
    m.bulbs.push(sx,.51,z+.546);
    m.bulbs.push(x+side*2*bay,y+.328,z+.332);
    bamboo(m,x+side*1.21,z+.43,side);
  }

  // The small hanging 茶 sign uses strokes cut into the original district mesh.
  const sx=x-bay*1.5, sz=z+.244;
  m.beam([sx,y+.53,z+.12],[sx,y+.53,sz],.011,timber);
  m.box(sx,y+.365,sz,.014,.165,.015,timber);
  m.box(sx,y+.285,sz,.173,.186,.029,edge,17);
  m.box(sx,y+.294,sz+.016,.159,.168,.008,0x5c1f16);
  gild(m,['茶'],.114,.12,(u,v)=>[sx+u,y+.38+v,sz+.026],17);
}

// Only the tagged vertices move. uTime already stops in reduced-motion mode.
export const teaVertex = /* glsl */ `
  if (kind >= 102. && kind <= 105.) {
    if(kind==104.) {
      float stepTime=sin(uTime*.66-.6);
      p.x+=.047*stepTime;
      p.y+=.0025*stepTime*stepTime+.0018*sin(3.96*uTime)*abs(cos(uTime*.66-.6));
    } else {
      float angle=0.;
      vec2 pivot;
      if(kind==102.) {
        pivot=vec2(${teaRoom.x-teaRoom.bay-.141+.046},.745);
        float sip=smoothstep(-.05,.88,sin(.89*uTime-.65));
        angle=.92*sip;
        // Keep the elbow planted as the wrist draws the cup closer to the lips.
        p.z-=.017*sip*smoothstep(.005,.061,p.x-pivot.x);
      } else if(kind==103.) {
        pivot=vec2(${teaRoom.x+teaRoom.bay+.088-.046},.745);
        angle=.185*sin(2.25*uTime+.4+.16*sin(.91*uTime));
      } else {
        pivot=vec2(${teaRoom.x-teaRoom.bay+.122},.842);
        angle=.162*smoothstep(.04,.88,sin(1.18*uTime-2.4));
      }
      float c=cos(angle),s=sin(angle);
      p.xy=pivot+mat2(c,s,-s,c)*(p.xy-pivot);
    }
  }
`;

export const teaFragment = /* glsl */ `
  if(k==100.) {
    float room=floor((p.x-${teaRoom.x})/${teaRoom.bay}+.5);
    float opening=smoothstep(-.64,.55,sin(.67*uTime+room*1.84+.65));
    float glow=1.-smoothstep(.04,.31,abs(p.y-.84));
    vec3 amber=mix(vec3(.68,.177,.042),vec3(1.43,.646,.151),opening);
    float jamb=abs(fract((p.x-${teaRoom.x})/${teaRoom.bay}+.5)-.5);
    float shadeEdge=1.-.28*smoothstep(.22,.48,jamb);
    // Cast shadows of the wooden transom and mullions on the stationary paper.
    float post=smoothstep(.312,.385,jamb)*(1.-smoothstep(.397,.472,jamb));
    float headRail=1.-smoothstep(.003,.027,abs(p.y-.929));
    float wash=1.-.18*headRail-.14*post-.29*smoothstep(.91,1.02,p.y);
    col=wash*shadeEdge*(.53+.47*glow)*mix(vec3(.69,.404,.18),amber,lit)*(.93+.31*grain.a);
    // Project two faint curls onto the backlit paper through the plane of
    // the cups. The tray source shares its owner's exact stride and bob.
    float stride=sin(.66*uTime-.6);
    float bob=.0025*stride*stride+.0018*sin(3.96*uTime)*abs(cos(.66*uTime-.6));
    vec2 cupPlane=p.xy-roomRay(w,p.xy,v,n)*(${teaRoom.z+.084}-p.z);
    vec2 source=room<-.5?vec2(${teaRoom.x-teaRoom.bay+.024},.812)
                   :room>.5?vec2(${teaRoom.x+teaRoom.bay-.11},.795)
                   :vec2(${teaRoom.x-.07}+.047*stride,.856+bob);
    vec2 steam=cupPlane-source;
    float height=clamp(steam.y/.118,0.,1.);
    float path=height*7.-uTime*1.96+room;
    float drift=height*(.012*sin(path)+.008*sin(path*.61+room));
    float envelope=smoothstep(-.004,.009,steam.y)*(1.-smoothstep(.43,1.,height));
    float blur=.004+height*.009+fwidth(steam.x);
    float curl=1.-smoothstep(0.,blur,abs(steam.x-drift));
    float tail=1.-smoothstep(0.,blur*.77,abs(steam.x+drift*.64+.006));
    col+=vec3(.37,.32,.23)*envelope*(curl+.42*tail)*(.47+.27*sin(path))*(1.-smoothstep(3.,9.,dist));
  } else if(k>=101. && k<=105.) {
    float glaze=smoothstep(.21,.52,base.g);
    vec3 silkLight=vec3(.35,.146,.058)*(.11+.27*lit)*rimLight;
    col=base*(.22+.39*side+.35*uDay)*(1.+.18*grain.b)+silkLight;
    col+=vec3(1.,.77,.44)*glaze*(.07*lit+.22*glint+.15*rimLight);
  }
  // Soft pools of reflected light follow the corresponding windows as they dim.
  if (k==5. && p.z < -3.5 && p.z > -5.8 && abs(p.x-${teaRoom.x})<1.75 && p.y < .55) {
    float u=(p.x-${teaRoom.x})/${teaRoom.bay};
    float strength=.55+.45*smoothstep(-.64,.55,sin(.67*uTime+floor(u+.5)*1.84+.65));
    float spill=(1.-smoothstep(.0,1.76,p.z+5.68))*(1.-smoothstep(2.,3.,abs(u)));
    col+=vec3(.29,.109,.028)*lit*spill*strength*(.72+.28*cos(u*6.283))*(.52+grain.a);
  }
`;
