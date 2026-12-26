import { windowGlassGLSL } from './window-glass';

// Distances along rotated facades and above the wall foot are in metres.
export const cityFacadesGLSL=/* glsl */`
${windowGlassGLSL}
vec3 cityFacade(vec3 n,vec3 view,float h,float height,float seed,float tint,bool roof,float sun){
  float evening=max(uNight,.92*uDusk);
  float office=smoothstep(34.,96.,height);
  float face=.5+.5*dot(n,vec3(-.81,.19,-.51));
  vec3 ray=reflect(-view,n);
  float edge=pow(1.-clamp(dot(view,n),0.,1.),3.);
  vec3 stone=mix(vec3(.36,.29,.22),vec3(.63,.59,.53),seed);
  vec3 cold=vec3(.32,.65,1.);
  vec3 warm=vec3(1.,.53,.215);
  if(uIsShanghai<.5){
    warm=mix(warm,uLandmarkWarm,.34);
    cold=mix(cold,uLandmarkCool,.38);
    stone=mix(stone,mix(uWall0,uWall2,seed),.42);
  }
  vec3 trim=mix(cold,warm,step(.67,tint));
  if(roof){
    vec2 grid=vW.xz*1.18;
    vec2 tile=abs(fract(grid)-.5);
    float joint=smoothstep(.44,.49,max(tile.x,tile.y))*(1.-smoothstep(.1,.6,length(fwidth(grid))));
    vec3 slab=mix(stone,vec3(.14,.20,.26),office);
    // Low inset vents and narrow skylights stay clipped to irregular roof outlines.
    vec2 bays=vW.xz*.225+seed*9.;
    vec2 panel=fract(bays)-.5;
    vec2 px=max(fwidth(bays),vec2(.0001));
    float fade=1.-smoothstep(.045,.23,length(px));
    vec3 deck=slab*(.16+.43*sun*uSunI)*(1.-.19*joint)*(1.-.85*evening)+vec3(.008,.015,.031);
    if(fade>0.){
      float roofKey=h1(floor(bays)+tint);
      vec2 rim=abs(panel)-vec2(.224,.126);
      float bevel=max(rim.x,rim.y);
      vec2 shadowEdge=abs(panel+uSunDir.xz*.052)-vec2(.226,.133);
      float occlusion=1.-smoothstep(-.009,.038+px.y,max(shadowEdge.x,shadowEdge.y));
      float curb=sashLine(bevel,.019,max(px.x,px.y));
      float opening=1.-smoothstep(-.02-px.y*.5,-.02+px.y*.5,bevel);
      float grille=sashLine(fract(panel.x*13.+.5)-.5,.12,px.x*13.);
      vec3 glass=vec3(.016,.034,.063)+uHorizon*(.069+.17*edge);
      vec3 unit=mix(glass,deck*(.39+.46*grille),step(.78,roofKey));
      deck*=1.+fade*.14*(roofKey-.5);
      float visible=fade*step(.58,roofKey);
      deck*=1.-visible*occlusion*(.21+.29*sun);
      deck=mix(deck,unit,visible*opening);
      deck+=visible*curb*slab*(.091+.26*sun*uSunI)*(1.-.83*evening);
    }
    return deck;
  }
  // Fit complete storeys between the shop canopy and the top cornice.
  float lobby=min(4.6,height*.39);
  float floors=max(1.,floor((height-lobby)/mix(3.1,4.05,office)+.5));
  vec2 grid=vec2(vWall.x/mix(3.05+.57*tint,2.29,office),(vWall.y-lobby)*floors/(height-lobby));
  vec2 fw=max(fwidth(grid),vec2(.001));
  vec2 cell=floor(grid),f=fract(grid);
  float farView=smoothstep(.27,.98,max(fw.x,fw.y));
  // Group deep masonry reveals and continuous ribbon windows by building.
  vec2 reveal=mix(vec2(.211,.126),vec2(.134,.191),smoothstep(.37,.67,tint));
  vec2 strip=mix(vec2(.088,.05),vec2(.036,.149),smoothstep(.21,.69,seed));
  vec2 limit=mix(reveal,strip,office);
  float suite=h1(vec2(floor(cell.x*mix(.5,.29,office)),cell.y)+seed*73.);
  float floorOn=h1(vec2(cell.y,tint*31.));
  float room=h1(cell+seed*29.);
  float occ=smoothstep(.48,.62,.52*suite+.17*floorOn+.31*room);
  float row=.5+.5*cos(grid.y*1.04+seed*13.);
  float bay=.5+.5*cos(grid.x*1.12+seed*6.);
  float top=height-vWall.y;
  float header=exp(-abs(top-.57)*1.57);
  float bands=step(.946,fract(grid.y*.135+.42*seed))*(1.-farView);
  float sill=1.-smoothstep(.028,.075+fw.y*.34,abs(f.y-.125));
  float pier=1.-smoothstep(.012,.055+fw.x*.1,abs(fract(grid.x*.25+.5)-.5));
  vec3 base=mix(stone,vec3(.115,.165,.24),office);
  vec3 frame=base*(vec3(.22,.27,.36)+uSunColor*sun*uSunI*.68)*(1.-.87*evening);
  frame*=.68+.32*h;
  frame*=1.+(.44*sill+.58*pier-.46*step(.87,f.y))*(1.-farView);
  // Stone courses, a raised sill and its underside use wall metres, even
  // when the outline is rotated. Fade them before the joints alias.
  vec2 block=vWall/vec2(1.13,.46);
  vec2 px=max(fwidth(block),vec2(.001));
  if(office<1. && max(px.x,px.y)<.87){
    float detail=(1.-office)*(1.-smoothstep(.22,.87,max(px.x,px.y)));
    block.x+=.5*mod(floor(block.y),2.);
    float joint=max(sashLine(fract(block.x+.5)-.5,.013,px.x),
                    sashLine(fract(block.y+.5)-.5,.026,px.y));
    float bevel=sashLine(fract(block.y+.5)-.446,.019,px.y);
    float hue=h1(floor(block)+seed*52.)-.5;
    frame*=1.+detail*(.116*hue-.34*joint+.18*bevel);
  }
  float cornice=sashLine(top-.32,.13,fw.y*height/floors);
  float under=sashLine(top-.69,.18,fw.y*height/floors);
  frame*=1.+(.53*cornice-.39*under)*(1.-office);
  vec2 slope=roomRay(vW,grid,view,n);
  // Neighbouring panes share their reflected skyline, but offices are lit
  // in groups and floor-to-floor occupancy follows the building's own seed.
  vec3 refl=windowSky(ray,edge,h,seed,evening)*mix(.46,1.,office);
  refl*=mix(vec3(1.),vec3(.65,.81,1.),office)*(.73+.16*bay+.11*row);
  float blindColor=smoothstep(.51,.94,mix(floorOn,tint,.59)+.19*office);
  vec3 bulb=mix(warm,vec3(.58,.79,1.),blindColor);
  float wing=h1(vec2(floor(cell.y*.23),seed*113.));
  float glow=mix(occ,.22+.067*row+.041*bay,farView);
  glow*=suiteLight(suite,wing,office,1.-farView);
  glow*=evening*(1.-.36*smoothstep(63.,275.,vDist))*(.72+.28*seed)*(.71+.29*face);
  vec3 body=glazedBay(grid,fw,slope,limit,frame,refl,bulb,glow,.62*suite+.38*room,office,evening);
  // Paired fins catch sun on one edge and shade their neighbouring panes.
  float column=fract(grid.x*.25+.5)-.5;
  float rib=sashLine(column,.025,fw.x*.25);
  float shadow=sashLine(column-.035,.019,fw.x*.25);
  float fins=office*(1.-farView)*smoothstep(.38,.74,tint);
  body*=1.-fins*.48*shadow;
  body=mix(body,frame*(1.35+sun)+vec3(.035,.054,.073)*edge,fins*rib);
  body+=trim*office*evening*(.054*bands+.042*smoothstep(.91,1.,h)+.24*header+.023*pier*(1.-farView));
  body+=warm*(1.-office)*evening*(.017*sill*(1.-farView)+(.054+.11*seed)*header+.026*exp(-top*.45));

  // Recessed storefronts, awnings and pools of light at street level.
  float line=vWall.y-lobby;
  float retail=smoothstep(.24,.48,seed);
  float aa=clamp(fwidth(vWall.y),.03,4.);
  float front=1.-smoothstep(-.5*aa,.5*aa,line);
  vec3 lobbyGlass=frame;
  if(front>.0){
    vec2 shopGrid=vec2(grid.x*.74,vWall.y/lobby);
    float shop=h1(vec2(floor(shopGrid.x/3.),tint*113.));
    float light=evening*(.18+.74*retail)*(.55+.45*shop);
    vec2 footprint=fw*vec2(.74,(height-lobby)/(floors*lobby));
    lobbyGlass=glazedBay(shopGrid,footprint,slope,vec2(.077,.089),frame*.75,refl*.84,
                         mix(warm,vec3(1.,.78,.47),shop),light,shop,1.,evening);
  }
  body=mix(body,lobbyGlass,front);
  body+=warm*evening*(.09+.34*retail)*exp(-abs(line)*1.86);
  body+=warm*(.05+.12*retail)*evening*exp(-vWall.y*.16);
  return body*(.73+.27*smoothstep(0.,.45,h))*(.69+.31*face);
}
`;
