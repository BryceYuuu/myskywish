import {DistrictModel,signs,tau,type V} from './district-kit';

const basalt=0x4e4945,slate=0x35404a,cream=0xdac6a1,iron=0x212930,road=1.28;
const stone=[0xc2ab89,0x975d46,0xcaba9d,0x9b9181,0xab9a7e,0x8d7963,0xd4c2a4];

const shopPaint=[0x23443f,0x493235,0x283646,0x274449,0x502d2b];
// Centre, pitch and grade are also used for the procedural sash windows.
const pitch=2.682,first=-11.4;
const breaks=[-9.5,19,26,34,43,53,56,58];
const heights=[0,0,.128,.433,.464,.226,0,0];
function rise(x:number){
  for(let i=1;i<breaks.length;i++){
    if(x<=breaks[i]){
      const t=(x-breaks[i-1])/(breaks[i]-breaks[i-1]);
      return heights[i-1]+(heights[i]-heights[i-1])*t;
    }
  }
  return 0;
}

// Four façades share a common shop datum. Ashlar bands line up with the floors
// and the masonry plinth extends down to the terrain on the station side.
function tenement(m:DistrictModel,x:number,z:number,w:number,h:number,i:number,main=false){
  const c=stone[i%stone.length],r=road+h;
  const close=main && i<15;
  const corner=main && (i===5 || i===11);
  const sandstone=i%3===1?0xba896b:cream;
  m.box(x,-.46,z+1.6,w,r+.46,3.2,c,29);
  for(const y of [road+.51,r-.128,r])m.box(x,y,z+1.58,w+.022,.054,3.36,sandstone,14);
  if(close){
    m.box(x,r-.066,z+1.58,w+.087,.066,3.426,basalt,14);
    m.box(x,r+.042,z+1.58,w+.108,.046,3.462,sandstone,14);
  }
  if(main){
    m.box(x,road+.064,z-.035,w*.968,.432,.068,shopPaint[i%5],31);
    m.box(x,road+.463,z-.106,w*.98,.107,.161,shopPaint[i%5]);
    if(close)shopfront(m,x,z,h,i);
  }
  const rim=(u:number,y:number,d:number):V[]=>[[x-u,y,z+1.6-d],[x+u,y,z+1.6-d],[x+u,y,z+1.6+d],[x-u,y,z+1.6+d]];
  const steep=corner || i%3===1;
  const top=r+(steep?.71:.52);
  m.surface([rim(w*.5,r+.059,1.62),rim(w*.452,r+.391,steep?1.378:1.16),
    rim(w*(steep?.416:.295),top,.039)],slate,2);
  m.box(x,top-.008,z+1.6,w*(steep?.848:.602),.045,.097,basalt,14);

  // Step the parapet up the pitched gable on the exposed ends of a terrace.
  if(corner || i===0 || i===8 || (i===14 && main)){
    const gable=x-w*.489;
    for(let j=0;j<6;j++){
      const depth=3.21-.525*j;
      m.box(gable,r+.12*j,z+1.6,.13,.131,depth,c,14);
      m.box(gable,r+.12*j+.106,z+1.6,.165,.041,depth+.057,sandstone,14);
    }
    m.box(gable,top-.012,z+1.6,.199,.16,.299,c,14);
  }
  if((!main && x>0) || i>=17){
    m.box(x-w*.387,r,z+1.49,.184,top-r+.17,.589,c,14);
    m.box(x-w*.387,top+.132,z+1.49,.217,.073,.642,basalt);
    return;
  }
  for(const s of signs){
    const stack=x+s*w*.437;
    const stackZ=z+(s<0?.98:1.926);
    const cap=top+.061+.062*((i+s+3)%3);
    m.box(stack,r,stackZ,.157,cap-r,.51,c,14);
    m.box(stack,cap-.066,stackZ,.195,.069,.561,basalt,14);
    if(close)m.box(stack,cap-.137,stackZ,.182,.04,.533,sandstone,14);
    for(let j=-1;j<=1;j++){
      const pot=stackZ+j*.158;
      if(close && i>=2 && i<11){
        m.lathe(stack,pot,[[cap,.06],[cap+.118,.046],[cap+.126,.056],[cap+.147,.056],[cap+.147,.034],[cap+.086,.033]],0x875441,14,6);
      }else m.box(stack,cap,pot,.085,.134,.085,0x6f4d3a);
    }
    const bay=x+s*w*.262;
    m.box(bay,r+.064,z+.125,.315,.28,.33,sandstone,14);
    m.box(bay,r+.088,z-.052,.205,.221,.032,iron);
    m.box(bay,r+.322,z+.122,.386,.04,.399,basalt,14);
    if(close || !main){
      m.box(bay,r+.087,z-.076,.016,.223,.019,sandstone);
      m.box(bay,r+.201,z-.076,.218,.016,.019,sandstone);
      if(i%2){
        const arch=(radius:number):V[]=>Array.from({length:11},(_,j)=>
          [bay+radius*Math.cos(j*Math.PI/10),r+.36+radius*.731*Math.sin(j*Math.PI/10),z-.091]);
        m.surface([arch(0),arch(.152)],c,14,false);
        m.surface([arch(.15),arch(.188)],sandstone,14,false);
      }else{
        for(const t of signs)m.beam([bay+t*.204,r+.352,z-.077],[bay,r+.494,z-.077],.024,sandstone,14);
        m.box(bay,r+.346,z+.062,.206,.071,.233,c,14);
      }
    }
  }

  if(!main)return;
  if(i===2 || i===3 || i===7 || i===9)parapet(m,x,z-.084,r);
  if(i===6 || i===12)streetFlags(m,x-.968,z-.055);
  if(i===11)jenners(m,x-.818,z+.048,r);
  else if(corner)cornerRotunda(m,x-w*.318,z-.119,r+.084,c,i===5);
  else if(close && (i%3===1 || i===8)){
    for(const s of signs)oriel(m,x+s*.719,z,r,c);
  }
}

// The chamfered sides of the oriel catch the low sun on the street-facing wall.
function oriel(m:DistrictModel,x:number,z:number,top:number,c:number){
  const profile=(y:number,d:number):V[]=>[[-.345,0],[-.206,-.19],[.206,-.19],[.345,0]]
    .map(([u,v])=>[x+u*d,y,z+v*d]);
  m.surface([profile(road+.581,.71),profile(road+.702,1)],cream,14,false);
  m.surface([profile(road+.701,1),profile(top-.099,1)],c,29,false);
  for(let y=road+.673;y<top-.13;y+=.464)
    m.surface([profile(y,1.053),profile(y+.055,1.05),profile(y+.077,1)],cream,14,false);
  for(const s of signs)m.box(x+s*.203,road+.67,z-.185,.039,top-road-.753,.053,cream,14);
}

// A corner drum above the shop arcade, with oxidised copper panels, raised
// seams and a finial. A lower stone turret marks the next intersection.
function cornerRotunda(m:DistrictModel,x:number,z:number,y:number,c:number,lantern:boolean){
  const shaft=.384;
  m.lathe(x,z,[[road+.066,.443],[road+.56,.444],[road+.641,shaft],[y+.174,shaft]],c,29,12);
  for(const h of [road+.535,road+1.084,y-.114,y+.165]){
    m.lathe(x,z,[[h,.375],[h+.039,.434],[h+.081,.434],[h+.102,.381]],cream,14,12);
  }
  const cap:[number,number][]=lantern
    ? [[y+.263,.411],[y+.316,.452],[y+.384,.377],[y+.575,.322],[y+.714,.204],[y+.792,.085]]
    : [[y+.263,.429],[y+.339,.335],[y+.833,.053]];
  m.lathe(x,z,cap,lantern?0x54847c:slate,lantern?25:2,12);
  for(let j=0;j<12;j++){
    const t=tau*(j+.5)/12;
    const point=(r:number,h:number):V=>[x+r*Math.cos(t),h,z+r*Math.sin(t)];
    m.beam(point(.384,road+.621),point(.384,y+.174),.019,cream,14);
    if(lantern)for(let b=1;b<cap.length;b++){
      m.beam(point(cap[b-1][1],cap[b-1][0]),point(cap[b][1],cap[b][0]),.008,0x41564b,28);
    }
  }
  if(lantern){
    m.lathe(x,z,[[y+.785,.093],[y+.823,.125],[y+.857,.102],[y+.971,.083],[y+1.086,.012]],0x435d53,25);
    m.beam([x,y+1.033,z],[x,y+1.247,z],.012,0xb18b46);
    m.orb(x,y+1.152,z,.039,.049,0xdfb977,17);
  }else m.orb(x,y+.856,z,.052,.081,cream);
}

// Paired sandstone shafts and projecting capitals frame the corner of Jenners.
// Work from the same shop datum as the neighbouring lots so the steps in the
// cornice follow the street without a seam in the stone.
function jenners(m:DistrictModel,x:number,z:number,r:number){
  const ochre=0xa88660,trim=0xd4bc95;
  m.box(x,road+.03,z,.952,r-road+.47,.858,ochre,29);
  for(const dy of [.59,1.068,1.516,1.944]){
    m.box(x,road+dy,z,1.044,.059,.971,trim,14);
  }
  for(const s of signs)for(const t of signs){
    const a=x+.428*s,b=z+.396*t;
    for(const j of signs){
      const u=a+j*.049;
      m.lathe(u,b,[[road+.602,.059],[road+.669,.048],[r-.262,.046],[r-.197,.064],[r-.102,.073]],trim,14,6);
      m.box(u,r-.118,b,.135,.082,.127,ochre,14);
    }
    m.box(a,r+.083,b,.136,.451,.126,trim,14);
    m.lathe(a,b,[[r+.49,.094],[r+.562,.077],[r+.584,.107],[r+.795,.018]],ochre,14,6);
    m.orb(a,r+.82,b,.039,.053,trim,14,5,3);
  }
  for(const y of [r-.048,r+.399,r+.496]){
    m.box(x,y,z,1.106,.068,1.019,trim,14);
    m.box(x,y+.068,z,1.01,.039,.908,ochre,14);
  }
  for(let j=-2;j<=2;j++){
    const u=x+j*.155;
    m.box(u,r+.078,z-.44,.085,.264,.021,slate,26);
    m.box(u,r+.55,z-.434,.077,.144,.074,trim,14);
  }
  m.lathe(x,z,[[r+.53,.614],[r+.667,.528],[r+.985,.284],[r+1.032,.276]],slate,2,4);
  m.box(x,r+1.025,z,.446,.072,.431,trim,14);
  m.box(x,r+1.094,z,.35,.067,.362,ochre,14);
  m.beam([x,r+1.16,z],[x,r+1.527,z],.009,iron);
}

function streetFlags(m:DistrictModel,x:number,z:number){
  const y=road+1.27;
  m.beam([x,y,z],[x,y+.514,z-.549],.012,0x85755b,28);
  m.orb(x,y+.524,z-.556,.022,.024,cream,14,5,3);
  // The Saltire is woven in local coordinates in the fragment shader.
  const flag=(t:number):V[]=>[[x,y+.482-.245*t,z-.516+.26*t],[x,y+.236-.245*t,z-.516+.26*t]];
  m.surface(Array.from({length:9},(_,j)=>flag(j/8)),0x0065bd,30,false);
}

function parapet(m:DistrictModel,x:number,z:number,y:number){
  const trim=0xc8b38c;
  // An open balustrade returns along the exposed side elevation.
  for(const s of signs){
    m.box(x+s*1.21,y+.061,z,.114,.257,.128,trim,14);
    m.lathe(x+s*1.21,z,[[y+.304,.086],[y+.354,.05],[y+.424,.066],[y+.49,.011]],cream,14,6);
  }
  for(let i=-7;i<=7;i++){
    const u=x+i*.149;
    m.lathe(u,z,[[y+.084,.057],[y+.132,.035],[y+.196,.05],[y+.227,.039]],trim,14,4);
  }
  m.box(x,y+.216,z,2.484,.056,.11,cream,14);
  for(let i=0;i<10;i++){
    const v=z+.16+i*.149;
    m.box(x-1.21,y+.086,v,.066,.149,.059,trim,14);
  }
  m.box(x-1.21,y+.216,z+.811,.098,.056,1.624,cream,14);
}

function shopfront(m:DistrictModel,x:number,z:number,h:number,i:number){
  const c=stone[i%stone.length],paint=shopPaint[i%shopPaint.length];
  for(const s of signs){
    const end=x+s*1.266;
    m.box(end,road+.04,z-.081,.108,h-.05,.149,c,14);
    for(const y of [.108,.612,h-.174])m.box(end,road+y,z-.094,.152,.075,.175,cream,14);
    m.box(end-s*.081,road+.026,z-.147,.023,h,.024,iron);
    m.box(x+s*.659,road+.191,z-.078,1.167,.019,.049,cream);
    m.box(x+s*.218,road+.064,z-.083,.049,.422,.109,paint);
  }
  // Iron rail with a stone balcony slab and projecting corbels.
  if(i%3!==1){
    const y=road+1.081;
    m.box(x,y,z-.119,2.394,.058,.334,cream,14);
    m.box(x,y+.239,z-.275,2.381,.019,.023,iron);
    const row=(v:number):V[]=>[[x-1.173,v,z-.272],[x+1.173,v,z-.272]];
    m.surface([row(y+.045),row(y+.237)],iron,24,false);
    for(let j=-2;j<=2;j++)m.beam([x+j*.474,y-.104,z],[x+j*.474,y+.002,z-.216],.035,c,14);
  }
  for(let j=-3;j<=3;j++)m.box(x+j*.365,road+h-.243,z-.096,.054,.106,.112,c,14);
  if(i%2===0){
    const u=x-.86;
    m.box(u,road+.577,z-.246,.034,.025,.451,iron);
    m.box(u,road+.32,z-.342,.051,.244,.23,iron);
    m.box(u-.028,road+.345,z-.342,.012,.194,.179,0xb29568,17);
  }else{
    const edge=(v:number,d:number):V[]=>[[x-1.185,road+v,z-d],[x+1.185,road+v,z-d]];
    m.surface([edge(.478,.106),edge(.38,.361),edge(.317,.362)],paint,0,false);
    m.box(x,road+.303,z-.365,2.384,.018,.013,cream);
  }
}

// The long view west from Calton Hill. The two shorter towers read as a pair
// behind the crossing spire. Keep their nave, roof and belfries connected.
function westEnd(m:DistrictModel){
  const ash=0x706459,edge=0xb69a74;
  function steeple(x:number,z:number,w:number,deck:number,tip:number){
    const h=tip-deck;
    m.box(x,-.46,z,2*w,deck+.46,2*w,ash,14);
    for(const y of [deck-1.14,deck-.162,deck-.052])m.box(x,y,z,w*2.19,.057,w*2.19,edge,14);
    for(const s of signs){
      for(const t of signs){
        const u=x+w*s,v=z+w*t;
        m.box(u,deck-1.56,v,w*.21,1.643,w*.21,edge,14);
        m.beam([u,deck+.06,v],[u,deck+.51,v],w*.108,ash,14,.008);
      }
      for(const col of [-1,0,1]){
        const u=x+w*s,q=z+w*.584*col;
        m.box(u,deck-1.083,q,.034,.674,w*.373,iron);
        m.beam([u,deck-.409,q],[u,deck-.195,q],w*.178,iron,0,.001);
        m.box(u+s*.024,deck-1.081,q,.014,.834,.012,edge,14);
        for(const t of signs)m.beam([u+s*.021,deck-.418,q+t*w*.209],[u+s*.021,deck-.194,q],.012,edge);
      }
    }
    m.lathe(x,z,[[deck-.004,w*1.23],[deck+.084,w*1.27],[deck+.291,w*1.12],
      [deck+h*.74,w*.277],[tip,.006]],0x3c3837,2);
    for(let i=0;i<8;i++){
      const a=tau*(i+.5)/8;
      const at=(y:number,r:number):V=>[x+w*r*Math.cos(a),deck+y,z+w*r*Math.sin(a)];
      m.beam(at(.235,1.15),at(h,.014),.016,0xa68a66,14,.002);
      m.beam(at(.091,1.185),at(.488,1.006),w*.108,ash,14,.006);
    }
    m.beam([x,tip,z],[x,tip+.162,z],.011,edge);
    m.beam([x,tip+.106,z-.052],[x,tip+.106,z+.052],.009,edge);
  }
  const gable=(x:number):V[]=>[[x,2.34,3],[x,2.94,3],[x,3.55,4.64],[x,2.94,6.28],[x,2.34,6.28]];
  m.box(67.41,-.46,4.64,7.96,3.32,3.28,ash,14);
  m.surface([gable(63.43),gable(71.39)],slate,2);
  m.box(63.45,2.42,4.64,.084,.841,2.61,ash,14);
  for(let j=-4;j<=4;j++){
    m.box(63.38,1.24,4.64+j*.305,.08,1.583,.137,iron);
    m.beam([63.38,2.823,4.64+j*.305],[63.38,3.08,4.64+j*.305],.078,iron,0,.004);
  }
  steeple(70.68,3.42,.354,3.334,4.738);
  steeple(70.68,4.906,.354,3.334,4.738);
  steeple(64.58,5.53,.522,3.836,6.444);

  // The green campanile stands clear of the darker cathedral silhouette.
  const x=41.28,z=2.65;
  m.box(x,-.43,z,.604,4.091,.604,0x968064,14);
  for(const y of [2.18,3.063,3.31,3.59,3.709,4.169])m.box(x,y,z,.662,.053,.662,edge,14);
  for(const s of signs){
    for(const t of signs){
      m.box(x+s*.262,3.65,z+t*.262,.105,.571,.105,edge,14);
      m.box(x+s*.304,2.289,z+t*.165,.025,.658,.118,iron);
    }
    m.box(x+s*.302,3.39,z,.061,.206,.422,iron);
  }
  m.box(x,3.648,z,.352,.574,.352,iron);
  for(const s of signs){
    for(const t of signs){
      m.box(x+s*.284,3.663,z+t*.153,.045,.414,.027,edge,14);
      m.beam([x+s*.288,4.052,z+t*.145],[x+s*.288,4.149,z],.017,edge,14);
    }
    m.box(x+s*.301,3.641,z,.051,.143,.464,edge,14);
  }
  m.lathe(x,z,[[4.219,.488],[4.289,.423],[4.915,.012]],0x428779,25,4);
  m.beam([x,4.88,z],[x,5.033,z],.012,edge);
  // The north/south junction interrupts the tram paving at the West End.
  m.box(58.7,-.4,4.39,2.33,1.677,9.32,0x434a55);
  m.box(59.984,-.4,4.39,.329,1.735,9.32,0x908476,14);
  // Stepped copper lanterns above the northern roofline.
  for(let i=0;i<5;i++){
    const u=26.12+i*5.364,q=8.37+.17*(i%2),y=3.586+.216*Math.cos(i*11.);
    m.box(u,-.46,q,1.112,y+.46,1.14,stone[i],29);
    m.box(u,y,q,1.236,.099,1.262,cream,14);
    for(const side of signs){
      const a=u+side*.436;
      m.lathe(a,q-.339,[[y+.087,.179],[y+.359,.167],[y+.385,.213],[y+.456,.206]],0xae9879,14);
      m.lathe(a,q-.339,[[y+.45,.212],[y+.597,.18],[y+.682,.071],[y+.811,.01]],0x517868,25);
      m.beam([a,y+.76,q-.339],[a,y+.942,q-.339],.009,cream);
    }
  }
  // Lower tenements close the view at the bend, below the lancet windows.
  for(let j=-2;j<=3;j++){
    const u=61.45+Math.cos(j*11)*.85,v=4.31+j*1.36,y=2.366+.19*Math.sin(j*2.3);
    m.box(u,-.46,v,2.22,y+.46,1.36,stone[j+2],29);
    m.box(u,y,v,2.35,.06,1.421,cream,14);
    m.lathe(u,v,[[y+.06,1.019],[y+.47,.35]],slate,2,4);
    m.box(u,y+.262,v-.468,.231,.374,.216,basalt,14);
  }
}

// Track offsets are in the deck frame. Use the same control points for the
// rail heads, the contact wires and the recessed paving on the two approaches.
const alignment=[
  [-9.5,-.103],[-3.7,-.103],[.45,-.19],[3.4,-.19],[6.32,.013],
  [13,.013],[17.7,.174],[32,.174],[40,.286],[58,.286],
];
function trackOffset(x:number){
  for(let i=1;i<alignment.length;i++){
    const [end,b]=alignment[i],[start,a]=alignment[i-1];
    if(x<=end){
      const t=Math.max(0,(x-start)/(end-start));
      return a+(b-a)*t*t*(3-2*t);
    }
  }
  return alignment[alignment.length-1][1];
}
const samples=[...new Set([...breaks,...alignment.flatMap(([x],i)=>{
  if(!i || alignment[i][1]===alignment[i-1][1])return [x];
  const a=alignment[i-1][0];
  return Array.from({length:6},(_,j)=>a+(x-a)*(j+1)/6);
})])].sort((a,b)=>a-b);
const curveGLSL=alignment.map(([x,v],i)=>{
  if(!i)return v.toFixed(4);
  const [a,b]=alignment[i-1];
  return v===b?'':'+('+ (v-b).toFixed(4)+')*smoothstep('+a.toFixed(2)+','+x.toFixed(2)+',p.x)';
}).join('');
// Used for clearance checks and to keep the island centres on the curved track.
export function tramSection(x:number){
  return {deck:road+rise(x),centre:4.3415+trackOffset(x)};
}
const crossingStart=first+4*pitch,crossingStep=6*pitch;
const crossings=Array.from({length:4},(_,i)=>crossingStart+crossingStep*i);
const stops=[-3.61,7.52,23.71];
function tramway(m:DistrictModel){
  for(const offset of [-.3,.3]){
    const z=4.3415+offset;
    for(const side of signs){
      const rail=samples.map((x):V[]=>{
        const centre=z+trackOffset(x)+side*.0705;
        return [[x,road+.002,centre-.011],[x,road+.008,centre-.007],
          [x,road+.008,centre+.007],[x,road+.002,centre+.011]];
      });
      m.surface(rail,0x9a9b9d,28,false);
    }
    m.surface(samples.map((x):V[]=>{
      const centre=z+trackOffset(x);
      return [[x,road+.906,centre-.002],[x,road+.911,centre],[x,road+.906,centre+.002]];
    }),iron);
    for(let i=0;i<12;i++){
      const x=first+(2+2*i)*pitch;
      m.box(x,road+.897,z+trackOffset(x),.013,.065,.013,basalt);
    }
  }

  for(let i=0;i<13;i++){
    const x=i*2*pitch+first;
    m.box(x,road,5.418,.023,.973,.023,iron);
    m.box(x,road+.944,4.394,.008,.008,2.09,iron);
    m.beam([x,road+.762,5.42],[x,road+.94,5.129],.009,iron);
    m.box(x,road+.054,5.418,.049,.166,.048,iron);
    m.box(x,road+.956,5.418,.054,.091,.054,cream,17);
    m.lathe(x,5.418,[[road+1.045,.054],[road+1.096,.005]],iron,0,4);
    if(i%3===2)continue;
    m.box(x,road+.269,5.39,.069,.198,.082,iron);
    for(const s of signs)m.box(x-.036,road+.335+s*.049,5.39,.008,.038,.039,s===1?0x4c2621:0x2cf4a1,21);
  }
  // Islands keep both running rails clear. Short bollards and long cantilevers
  // are separate so the open sight line survives at street level.
  for(const x of crossings){
    const z=tramSection(x).centre;
    m.box(x,road,z,1.39,.039,.143,0x958471,14);
    for(const s of signs){
      const u=x+s*.601;
      m.box(u,road+.039,z,.064,.119,.066,iron);
      m.box(u,road+.121,z,.071,.039,.071,0xe0af62,17);
      m.box(u,road+.154,z,.067,.014,.073,iron);
    }
    m.box(x,road+.034,z,.026,.895,.026,0x756853,28);
    m.box(x,road+.252,z,.063,.161,.076,iron);
    m.box(x-.034,road+.366,z,.008,.036,.039,0xf95042,21);
    m.box(x,road+.852,z,.029,.023,.491,0x6c665c,28);
    m.box(x,road+.832,z+.217,.043,.021,.104,cream,17);
  }
}

// Glazed shelters and a dark cast-iron parapet running above the gardens.
function pavement(m:DistrictModel){
  for(const x of stops){
    for(const s of signs){
      for(const q of signs)m.box(x+.573*s,road+.053,5.616+q*.147,.019,.389,.019,iron);
      m.box(x+.574*s,road+.089,5.616,.011,.34,.258,0x536874,26);
    }
    m.box(x,road+.425,5.616,1.289,.031,.393,iron);
    m.box(x,road+.458,5.616,1.213,.014,.331,0x678785,15);
    m.box(x,road+.36,5.459,1.134,.066,.027,0x254452);
    m.box(x,road+.157,5.725,.931,.031,.079,0x623c31);
    m.box(x,road+.094,5.764,1.129,.298,.019,0x424953,26);
  }
  for(const [a,b] of [[3.43,14],[17,19],[19,26],[26,30],[33,34],[34,43],[43,46]]){
    const x=(a+b)*.5;
    m.box(x,road-.144,2.867,b-a,.283,.117,0x827866,14);
    m.box(x,road+.129,2.867,b-a,.043,.141,cream,14);
    m.box(x,road+.262,2.867,b-a,.018,.024,iron);
    m.surface([.16,.265].map((v):V[]=>[[a,road+v,2.867],[b,road+v,2.867]]),iron,24,false);
    for(let u=a;u<b;u+=1.24)m.box(u,road+.048,2.867,.063,.247,.076,iron);
  }
  // Small groups break up the regular rhythm of the street trees.
  for(let i=0;i<16;i++){
    const x=16.27+i*1.93;
    if(Math.abs(x-23.84)>1.15 && Math.abs(x-41.28)>1.36){
      m.tree(x,road-.468,1.86+.51*Math.cos(i*5),.51+.23*Math.sin(i*7.91));
      m.tree(x+.746,road-.716,.387+.67*Math.cos(i*7),.497+.24*Math.cos(i*8.32));
    }
  }
}

export function princesStreet(m:DistrictModel){
  const start=m.xyz.length,treeStart=m.trees.length;
  // The north pavement rises towards the gardens.
  // Subdivide long strips so both gauge and kerb height survive the change in grade.
  const strip=(y:number,z:number,h:number,d:number,c:number,kind=0)=>{
    const profile=(x:number):V[]=>[[x,y,z-d/2],[x,y+h,z-d/2],[x,y+h,z+d/2],[x,y,z+d/2]];
    m.surface(breaks.map(profile),c,kind);
    for(const x of [breaks[0],breaks[breaks.length-1]]){
      const [a,b,c1,d1]=profile(x);
      m.surface([[a,b],[d1,c1]],c,kind,false);
    }
  };
  strip(0,4.38,road,3.28,0x495465,9);
  strip(road,5.806,.058,.83,0x958d84);
  strip(road,3.058,.053,.599,0x928875);
  tramway(m);
  pavement(m);
  for(const z of [3.37,5.38]){
    strip(road+.002,z,.025,.051,0x918f86,14);
    strip(road+.003,z+(z>4?-.038:.038),.006,.024,iron);
  }
  for(let i=0;i<26;i++){
    const x=i*pitch+first;
    if(i%6!==4){
      const front=5.98+.057*(i%3),h=.70+[3,4,4,5,4,4,3][i%7]*.44-(i>=17?.77:i>=11?.52:i===5?.23:0);
      tenement(m,x,front,2.671,h,i,true);
    }
    if(i<3)tenement(m,x,-2.35,2.67,1.17+i*.079,i+2);
    if(i>9 && i<21)tenement(m,x,-4.04,2.671,2.17+(i%4)*.23,i+1);
    if(i>5 && i%6!==4)m.tree(x,road+.049,3.059,.46+.173*Math.sin(i*18));
    if(i>5 && i%3===0)m.tree(x+.74,road+.061,3.014,.321+.061*(i%4));
  }
  for(let i=0;i<123;i++){
    const x=-7+(i*2.93)%37,z=5.61+.144*Math.sin(8*i);
    if(stops.some(u=>Math.abs(x-u)<.64))continue;
    const lean=.011*Math.sin(15*i),stride=.014*Math.sin(6.7*i);
    const coat=[iron,0x972e1f,0x2a3b55,0x886549,0x3c363e,0x48504a,0x543745][i%7];
    m.lathe(x,z,[[road+.104,.038],[road+.173,.043],[road+.193,.019]],coat,0,4);
    for(const side of signs){
      m.beam([x+side*stride,road+.058,z+side*.013],[x,road+.126,z+side*.011],.009,iron);
      m.beam([x-side*stride,road+.116,z+side*.037],[x,road+.173,z+side*.029],.009,coat);
    }
    m.box(x+lean,road+.188,z,.03,.028,.032,0xb48064);
    m.box(x+lean,road+.206,z,.034,.019,.035,i%5?0x352b24:coat);
  }

  for(let i=0;i<6;i++){
    const x=-6+i*2.01;
    m.tree(x,road+.056,3.06,.393+.061*(i%3));
    m.box(x,road+.036,3.23,.032,.68,.032,iron);
    m.box(x,road+.641,3.23,.063,.103,.063,cream,17);
  }
  for(let i=start;i<m.xyz.length;i+=3)m.xyz[i+1]+=rise(m.xyz[i]);
  for(let i=treeStart;i<m.trees.length;i+=4)m.trees[i+1]+=rise(m.trees[i]);
  // Retaining walls along the platforms and the north terrace.
  m.box(9.556,-.81,-.281,12.57,3.483,5.37,0x978368,29);
  m.box(9.556,2.625,-.281,12.633,.064,5.418,0x61737d,28);
  for(const y of [1.46,2.01,2.56]){
    m.box(9.556,y,2.419,12.631,.041,.144,cream,14);
  }
  for(let i=0;i<26;i++)m.box(3.37+i*.492,1.23,2.434,.062,1.39,.098,cream,14);
  tenement(m,37.23,9.18,4.74,1.71,5);
  scottMonument(m);
  // The glass trainshed groups the Waverley tracks into vaulted roof lights.
  for(let j=0;j<8;j++){
    const u=3.55+1.701*j;
    m.box(u,2.671,-.281,.036,.177,5.412,iron);
    m.box(u,2.849,-.281,.071,.019,5.436,0x756e62,28);
  }
  for(let i=0;i<7;i++){
    const z=-2.957+i*.763;
    const row=(x:number):V[]=>Array.from({length:9},(_,j)=>[x,2.67+.178*Math.sin(j*Math.PI/8),z+j*.096]);
    m.surface([row(3.271),row(15.841)],0x61737d,15,false);
    m.box(9.556,2.841,z+.387,12.58,.029,.037,0x625950,28);
    for(const x of [3.271,15.841]){
      const edge=row(x);
      m.surface([edge.map(([a,,b]):V=>[a,2.67,b]),edge],0x697886,15,false);
      for(let j=1;j<edge.length;j++)m.beam(edge[j-1],edge[j],.012,iron);
    }
  }
  westEnd(m);
}

// Open stone arches on four piers, with staggered pinnacles around the main spire.
function scottMonument(m:DistrictModel){
  const x=23.84,z=1.31,dark=0x564c41,edge=0x997f61;
  m.box(x,-.35,z,1.632,1.37,1.632,dark,14);
  for(let i=0;i<4;i++)m.box(x,1.02+i*.05,z,1.57-i*.08,.053,1.57-i*.08,edge,14);
  for(const sx of signs)for(const sz of signs){
    const px=x+sx*.474,pz=z+sz*.474;
    m.lathe(px,pz,[[1.22,.212],[1.464,.212],[1.512,.159],[2.72,.14],[3.071,.113],[4.066,.001]],dark,14);
    for(const y of [1.45,2.68,3.13])m.box(px,y,pz,.318,.046,.318,edge);
    for(const axis of [0,1]){
      const point=(f:number,y:number):V=>[x+sx*.474*(axis?f:1),y,z+sz*.474*(axis?1:f)];
      m.beam(point(1,2.19),point(.67,2.683),.092,dark,14);
      m.beam(point(.67,2.683),point(0,3.043),.091,edge,14);
      m.beam(point(1,3.16),point(.49,4.38),.053,dark,14,.023);
      m.beam(point(1.26,1.34),point(1.26,2.916),.043,edge,14,.003);
    }
  }
  m.lathe(x,z,[[2.987,.631],[3.215,.677],[3.278,.521],[4.12,.371],[4.747,.309],[6.109,.006]],dark,14);
  for(let i=0;i<8;i++){
    const t=i*tau/8;
    const point=(r:number,y:number):V=>[x+r*Math.cos(t),y,z+r*Math.sin(t)];
    m.beam(point(.571,3.235),point(.521,4.674),.059,edge,14,.002);
    m.beam(point(.389,4.181),point(.021,6.079),.025,edge,14,.006);
    m.beam(point(.391,4.078),point(.377,4.867),.038,dark,14,.002);
  }
}

// Match the tram deck's local grade to avoid slicing through upper-storey windows.
// Variation is fixed to the building, so an orbit never changes which rooms are lit.
const gradeGLSL=heights.slice(1).flatMap((h,i)=>{
  const delta=h-heights[i];
  return delta ? [`(${delta.toFixed(4)})*clamp((p.x-${breaks[i].toFixed(2)})/${(breaks[i+1]-breaks[i]).toFixed(2)},0.,1.)`]:[];
}).join('+');

export const princesFacade=`
  if(k==30. && p.z>4.){
    float lot=floor((p.x+${-first}+.968)/${pitch}+.5);
    float hoist=5.98+.057*mod(lot,3.)-.055;
    vec2 uv=vec2((p.z-hoist+.516)/.26,(3.032-p.y)/.246);
    uv.y-=uv.x*.245/.246;
    float crossBand=min(abs(uv.x-uv.y),abs(1.-uv.x-uv.y));
    float saltire=1.-smoothstep(.089,.117+fwidth(crossBand),crossBand);
    col=mix(base,vec3(.96),saltire)*(.41+.62*abs(localN.x))*(1.-.7*uNight);
  }
  if(k==29. || k==31. || k==24.){
    float tier=p.y-${road}-(p.z>2.6 ? ${gradeGLSL} : 0.);
    float lot=floor((p.x+${-first})/${pitch}+.5);
    float frontage=p.x+${-first}-lot*${pitch};
    float style=mod(lot+30.,3.);
    float across=abs(localN.z)>.55 ? frontage : p.z-6.;
    float horizontal=abs(localN.y);
    if(k==24.){
      // Vertical pickets, roundels and horizontal rails on the balcony.
      vec2 ironGrid=p.z<3. ? vec2(p.x*19.,(tier-.21)*8.) : vec2(frontage*11.,(tier-1.226)*5.7);
      vec2 aa=fwidth(ironGrid);
      float bar=edgeBand(ironGrid.x,.075,aa.x);
      float hoop=length(vec2(fract(ironGrid.x)-.5,ironGrid.y*1.9));
      float curl=1.-smoothstep(.038,.077+.28*aa.x,abs(hoop-.357));
      if(max(bar,curl)<.32)discard;
      col=vec3(.009,.015,.019)+.071*warmSun*vec3(.91,.85,.68);
    }
    if(k==31.){
      // Deep painted timber shopfronts with a fanlight, brass rails and reflections.
      vec2 g=vec2(across*2.25,(tier-.065)*2.32);
      vec2 aa=fwidth(g);
      float door=1.-smoothstep(.182,.221,abs(frontage));
      float frame=max(edgeBand(g.x,.044,aa.x),edgeBand(g.y-.738,.029,aa.y));
      frame=max(frame,edgeBand(g.y,.071,aa.y));
      float kick=1.-smoothstep(.167,.198,g.y);
      float shelves=edgeBand(g.y*3.68,.056,aa.y*3.68);
      float room=h1(floor(p.xz*5.));
      vec3 interior=vec3(.012,.018,.029)+vec3(.18,.083,.024)*room;
      interior+=vec3(.59,.318,.116)*lit*(.65+.35*room);
      interior*=1.-.45*shelves-.29*door;
      vec3 mirror=skyBand(reflectedRay)*(.078+.185*rimLight);
      col=mix(interior+mirror,base*(winter+.074),max(frame,kick));
      col+=vec3(.29,.166,.061)*edgeBand(g.y-.21,.018,aa.y);
    }
    if(k==29.){
      float sideWall=step(.55,abs(localN.x));
      float bayCount=mix(6.,7.,step(1.5,style));
      float paneWidth=mix(.279,.315,step(.5,style));
      vec2 g=vec2(across*mix(bayCount/2.682,2.26,sideWall)+.5,(tier-.588)/.44);
      vec2 f=fract(g),aa=clamp(fwidth(g),vec2(.002),vec2(.43));
      float room=h1(floor(g)+vec2(lot,floor(p.z*.38)));
      float arch=(1.-smoothstep(.5,1.45,g.y))*step(.5,style);
      float dx=abs(f.x-.5);
      float head=.828-arch*.196*(1.-sqrt(max(0.,1.-pow(min(1.,dx/paneWidth),2.))));
      float sides=1.-smoothstep(paneWidth-aa.x*.49,paneWidth+aa.x*.49,dx);
      float limit=smoothstep(.142-aa.y*.45,.142+aa.y*.45,f.y)
        *(1.-smoothstep(head-aa.y*.45,head+aa.y*.45,f.y));
      float glass=sides*limit*(1.-step(.6,horizontal))*smoothstep(.04,.076,tier);
      vec2 course=wall*vec2(5.16,10.4);
      course.x+=.5*mod(floor(course.y),2.);
      vec2 fw=fwidth(course);
      float joint=max(edgeBand(course.x,.018,fw.x),edgeBand(course.y,.033,fw.y));
      float grit=.76+.278*h1(floor(course))+.59*grain.r-.44*joint;
      float grime=noise(vec2(p.y*.96,wall.x*8.5));
      float edgeStone=1.-smoothstep(.053,.105,abs(dx-paneWidth));
      float lintel=1.-smoothstep(.036,.09,abs(f.y-head-.038));
      float sill=(1.-smoothstep(.018,.056,abs(f.y-.092)))*step(dx,.388);
      float surround=max(lintel*step(dx,.376),edgeStone*limit);
      float recess=smoothstep(.1,.194,f.y)*(1.-smoothstep(.716,.84,f.y));
      float cornice=edgeBand(g.y-.986,.049,aa.y);
      vec3 stone=base*winter*(grit+.156*grime);
      stone*=1.-.21*cornice-.36*edgeBand(g.y-.038,.022,aa.y);
      stone+=vec3(.22,.165,.103)*(sill+.54*surround)*(.27+.73*warmSun);
      stone*=.71+.29*smoothstep(1.3,2.81,p.y);
      float verticalStain=noise(vec2(wall.x*14.,p.y*.84));
      stone*=.707+.43*verticalStain;
      float soot=1.-smoothstep(.01,.199,abs(f.y-.927));
      stone*=1.-.31*soot*(.36+.64*grime);
      float ledge=smoothstep(.01,.18,f.y);
      stone*=.72+.28*ledge;
      // Sash bars and stone reveals at two scales. Fade fine muntins in the distance.
      float sash=max(edgeBand(g.x-.5,.021,aa.x),edgeBand(g.y-.47,.026,aa.y));
      float fine=max(edgeBand(g.x*4.,.029,aa.x*4.),edgeBand(g.y*5.-.4,.029,aa.y*5.));
      sash=max(sash,.48*fine*(1.-smoothstep(.042,.17,aa.x)));
      float recessShade=.41+.59*recess*smoothstep(.016,.102,f.x-.5+paneWidth);
      vec2 sight=roomRay(w,g,v,n);
      float drapes=1.-smoothstep(.025,.065,abs(abs(f.x+sight.x*.089-.5)-.203));
      vec3 pane=vec3(.008,.013,.023)+vec3(.031,.034,.041)*room;
      pane+=mix(vec3(.036,.049,.067),skyBand(reflectedRay)*.32,smoothstep(.31,.83,f.y))*(.48+rimLight);
      float power=lit*smoothstep(.52,.94,room);
      vec3 suite=roomInterior(g,sight,aa,1.,room,0.,vec3(1.,.515,.173),power,1.-lit);
      pane+=mix(suite*1.47,vec3(.64,.329,.158)*power,smoothstep(.12,.36,max(aa.x,aa.y)));
      pane+=drapes*vec3(.051,.026,.014)*room;
      pane=mix(pane,vec3(.29,.259,.197)*(.36+warmSun),sash)*recessShade;
      col=mix(stone,pane,glass);
      col*=1.-.23*smoothstep(1.16,1.326,abs(frontage))*step(2.74,p.z);
      if(p.z>5.19 && p.z<6.19){
        float occlusion=mix(.69,1.,smoothstep(.01,.28,abs(tier-1.054)));
        col*=mix(occlusion,1.,smoothstep(1.046,1.1,tier));
      }
    }
  }
  if(k==26.){
    // The east hotel's deep, glazed sash windows sit behind stone mullions.
    float room=h1(floor(vec2(wall.x*1.852,p.y*2.14)));
    float elevation=clamp(reflectedRay.y*1.53+.48,0.,1.);
    vec3 reflected=skyBand(reflectedRay)*(.056+.144*elevation);
    vec3 pane=vec3(.009,.021,.03)+reflected*(.53+.47*room);
    float bars=edgeBand(wall.x*11.11,.049,fwidth(wall.x*11.11));
    float glow=smoothstep(.18,.68,base.r)*(.34+.73*room);
    col=mix(pane+base*lit*glow,vec3(.16,.127,.088)*(.51+warmSun),bars*.63);
  }
  if(k==25.){
    // Oxidised copper sheets with dark vertical standing seams and a warm reflection.
    float mottled=noise(p.xz*19.+p.y*.84);
    float verdigris=smoothstep(.19,.86,mottled+.47*grain.b);
    vec3 patina=mix(vec3(.041,.095,.085),vec3(.149,.349,.281),verdigris);
    float streak=edgeBand(p.y*8.,.038,fwidth(p.y*8.));
    col=patina*(winter+.086)*(1.-streak*.34);
    col+=vec3(.27,.207,.123)*pow(max(0.,dot(localN,eastLight)),9.)*(1.-uNight);
  }
  if(k==15.){
    // Glass vaults over Waverley. The slender ribs are resolved in screen space.
    vec2 panes=p.xz*vec2(2.76,5.24);
    vec2 width=fwidth(panes);
    float glazingBar=max(edgeBand(panes.x,.042,width.x),edgeBand(panes.y,.067,width.y));
    vec3 reflected=skyBand(reflectedRay);
    float streak=pow(max(0.,dot(reflectedRay,normalize(vec3(-.78,.6,.36)))),10.);
    vec3 glass=vec3(.012,.032,.048)+reflected*(.116+.46*rimLight)*(.47+.6*h1(floor(panes)));
    glass+=vec3(.71,.531,.32)*streak*(1.-uNight);
    glass+=gold*lit*.156;
    col=mix(glass,vec3(.014,.024,.029),glazingBar);
  }
`;
// Road paint is laid out relative to the rails. Screen derivatives keep the
// narrow grooves and worn markings stable in the long-lens opening shot.
export const princesPaving=`
  if(k==9. && localN.y>.9){
    float axis=4.3415+(${curveGLSL});
    float dx=p.x, lane=p.z-axis;
    float gap=abs(lane), gauge=abs(gap-.3);
    vec2 footprint=fwidth(p.xz);
    float scale=max(.002,fwidth(lane));
    vec2 jointGrid=vec2(dx*7.2,lane*12.);
    jointGrid.x+=.5*mod(floor(jointGrid.y),2.);
    vec2 fw=fwidth(jointGrid);
    float mortar=max(edgeBand(jointGrid.x,.026,fw.x),edgeBand(jointGrid.y,.037,fw.y));
    float setts=(h1(floor(jointGrid))-.5)*(1.-smoothstep(.42,1.3,max(fw.x,fw.y)));
    float bed=1.-smoothstep(.114,.128,gauge);
    float groove=1.-smoothstep(.013,.021+scale,abs(gauge-.0705));
    float wear=noise(p.xz*vec2(.49,4.)+grain.gb*.29);
    float wet=smoothstep(.33,.77,wear+.26*grain.g);
    float canopy=noise(vec2(dx*1.04+p.z*.59,p.z*1.68));
    float shadow=.51+.49*smoothstep(3.52,5.4,p.z+.37*(canopy-.5));
    col=vec3(.042,.059,.09)*shadow*(1.+.52*grain.g+.32*wear);
    col=mix(col,col*vec3(.68,.71,.76)*(.92+.56*setts-.44*mortar),bed);
    col*=1.-.74*groove;
    float junction=abs(mod(dx-(${crossingStart.toFixed(3)})+${(crossingStep/2).toFixed(3)},${crossingStep.toFixed(3)})-${(crossingStep/2).toFixed(3)});
    float clear=step(1.21,junction);
    float lanes=edgeBand(dx*.88,.164,footprint.x*.88)*(1.-smoothstep(.006,.012+scale,abs(gap-.526)));
    float lines=1.-smoothstep(.004,.009+scale,abs(gap-.128));
    float stop=1.-smoothstep(.019,.032+footprint.x,abs(junction-1.222));
    float studs=edgeBand(p.z*11.,.136,footprint.y*11.)*(1.-smoothstep(.016,.024+footprint.x,abs(junction-.944)));
    float marking=max(max(lanes,lines*.63)*clear,max(studs,stop*step(.11,gap)));
    float kerb=abs(p.z-4.375);
    float yellow=1.-smoothstep(.004,.009+scale,abs(abs(kerb-.932)-.018));
    vec3 paintLine=vec3(.35,.377,.39)*marking+vec3(.39,.262,.058)*yellow;
    col+=paintLine*(.53+.6*grain.r)*shadow;
    col+=uHorizon*vec3(.109,.142,.204)*wet*(.33+.48*bed+.52*groove);
    col*=1.-.29*smoothstep(.46,.85,canopy)*(1.-smoothstep(3.48,4.7,p.z));
    col*=1.-uNight*.71;
    float lightPool=exp(-3.6*gap-1.6*junction)+exp(-3.1*abs(p.z-5.418)-abs(mod(dx+.672+2.682,5.364)-2.682));
    col+=gold*lit*(.047+.88*lightPool)*(.17+wet);
  }
`;
