// The same optical model is used for metre-based map walls and model-scale
// landmarks. No second scene, environment texture or per-window draw call.
export const windowGlassGLSL = /* glsl */`
float sashLine(float x,float radius,float pixel) {
  float a=max(.001,pixel*.5);
  return (1.-smoothstep(radius-a,radius+a,abs(x)))*min(1.,radius/a*1.55);
}

// Only a minority of suites change during a long view. The wing
// key survives at city scale when subpixel lamps need averaging.
float suiteLight(float key,float wing,float office,float resolved){
  float phase=uTime*(.079+.047*key)+key*51.+wing*17.;
  float switchOn=smoothstep(-.68,-.44,sin(phase));
  float variable=smoothstep(.76,.93,fract(key*37.2));
  float occupancy=mix(.64,1.23,smoothstep(.17,.82,wing));
  float factor=mix(1.,.23+.77*switchOn,variable*resolved);
  return mix(1.,occupancy,mix(.61,1.,office))*factor;
}

// Recover the signed direction of the authored window axes. Reversing the
// winding of a wall must not reverse the parallax of the space behind it.
vec2 roomRay(vec3 world,vec2 uv,vec3 eye,vec3 normal){
  vec2 x=dFdx(uv), y=dFdy(uv);
  vec3 a=dFdx(world), b=dFdy(world);
  vec3 du=a*y.y-b*x.y, dv=b*x.x-a*y.x;
  float winding=sign(x.x*y.y-y.x*x.y);
  vec2 axes=vec2(dot(du,eye),dot(dv,eye))*inversesqrt(max(vec2(dot(du,du),dot(dv,dv)),vec2(1.e-20)));
  return -winding*axes/max(.25,abs(dot(eye,normal)));
}

// A continuous horizon is reflected across adjacent panes. The silhouette is
// procedural, not a second world render. Small changes in glass tint are local.
vec3 windowSky(vec3 r,float fresnel,float floorHeight,float seed,float evening) {
  float bearing=dot(r.xz,vec2(12.1,8.6))+seed*3.;
  float wing=floor(bearing);
  float roofline=h1(vec2(wing,7.12));
  // Roof setbacks and the glow of upper floors in neighbouring buildings.
  float offset=abs(fract(bearing)-.5);
  float parapet=.043*(1.-smoothstep(.12,.22,offset))*step(.46,roofline);
  float skyline=.28*roofline-.13-.24*floorHeight+parapet;
  float openSky=smoothstep(skyline-.035,skyline+.028,r.y);
  vec3 sky=mix(uHorizon,uZenith,smoothstep(-.08,.8,r.y));
  vec3 street=mix(vec3(.017,.029,.051),vec3(.13,.21,.29),roofline)*(.98-.79*evening);
  float lightwell=smoothstep(.29,.44,offset);
  street*=1.-.44*lightwell;
  street+=vec3(.092,.051,.022)*evening*(.48+.52*roofline)*(1.-lightwell)
         *(1.-smoothstep(.009,.024,abs(skyline-.054-r.y)));
  vec3 image=mix(street,sky*.69,openSky);
  float light=max(0.,dot(r,uDiscDir));
  image+=vec3(1.,.53,.24)*pow(light,28.)*uTwilight*.54;
  image+=uSunColor*pow(max(dot(r,uSunDir),0.),64.)*uSunI*.36;
  return image*(.36+.61*fresnel)+vec3(.005,.013,.024)*(.6+openSky);
}

// Intersect the camera ray with a bounded room. Ceilings, side walls and
// floors meet at their true depth, rather than wrapping UVs at an oblique view.
// One unit of depth is one floor high. A suite may span several panes.
vec3 roomInterior(vec2 uv,vec2 slope,vec2 pixel,float bays,float key,float office,
                  vec3 lamp,float power,float day){
  vec2 start=vec2(mod(uv.x,bays),fract(uv.y));
  vec2 ray=slope*vec2(mix(.91,1.46,office),1.);
  vec2 size=vec2(bays,1.);
  vec2 stop=mix(start,size-start,step(vec2(0.),ray))/max(abs(ray),vec2(.0001));
  float depth=.70+.57*key;
  float hit=min(depth,min(stop.x,stop.y));
  vec2 q=clamp(start+ray*hit,vec2(0.),size);
  float back=step(depth,hit);
  float side=(1.-back)*step(stop.x,stop.y);
  float slab=1.-side-back;
  float ceiling=slab*step(.5,q.y);
  float floorHit=slab-ceiling;
  float aa=clamp(max(pixel.x,pixel.y),.003,.19);
  float shade=(.64+.22*q.y)*back+(.34+.3*key+.12*q.y)*side+.76*ceiling+.25*floorHit;
  float corner=min(min(q.x,bays-q.x),min(q.y,1.-q.y));
  shade*=1.-.32*back*(1.-smoothstep(.0,.13,corner));
  // Wood skirting, side cabinets, bounced light and recessed ceiling fixtures.
  shade*=1.-.53*(1.-slab)*(1.-smoothstep(.06,.12,q.y));
  float cabinet=back*step(.53,key)*smoothstep(.61,.66,q.x/bays)*(1.-smoothstep(.56,.61,q.y));
  shade*=1.-.63*cabinet;
  float lamps=ceiling*sashLine(hit/depth-.48,.065,aa)*(1.-smoothstep(.24,.32,abs(fract(q.x)-.5)));
  lamps+=back*sashLine(q.y-.86,.023,aa)*smoothstep(.0,.17,corner+.04);
  float pool=1.-smoothstep(.04,.61,length(vec2(fract(q.x)-.5,q.y-.64)));
  vec3 radiance=lamp*power*(shade*(.53+.47*pool)+1.32*lamps);
  radiance+=vec3(.052,.069,.083)*day*(shade+.13*floorHit)*(.53+.47*key);
  // Behind the desk, sample an intermediate slice of the room. A light
  // fixture occludes the back wall only where the eye ray can reach it.
  float resolved=1.-smoothstep(.028,.105,aa);
  if(resolved>0.){
    vec2 at=start+ray*(.62*depth);
    float reach=smoothstep(.60,.64,hit/depth)*resolved;
    vec2 relative=vec2(fract(at.x)-(.29+.42*key),at.y-.69);
    float cord=sashLine(relative.x,.007,aa)*smoothstep(.02,.06,relative.y);
    float hood=sashLine(relative.y,.044,aa)*
      (1.-smoothstep(.088-aa,.088+aa,abs(relative.x)+relative.y*.68));
    float bar=sashLine(relative.y-.116,.021,aa)*
      (1.-smoothstep(.21-aa,.21+aa,abs(fract(at.x)-.5)));
    float fixture=mix(hood,bar,office);
    radiance*=1.-.62*cord*(1.-office)*reach;
    radiance=mix(radiance,vec3(.048,.044,.041)*day+lamp*power*1.48,fixture*reach);
    // Cabinet rails and divisions are painted on the rear intersection.
    float shelf=sashLine(fract(q.y*5.)-.5,.052,aa*5.);
    float stile=sashLine(fract(q.x*4.)-.5,.05,aa*4.);
    radiance*=1.-.71*cabinet*max(shelf,stile)*resolved;
  }
  // The furniture plane is clipped by the first side wall or floor.
  vec2 nearPlane=start+ray*.245;
  float middle=step(.245,hit);
  float u=fract(nearPlane.x+key*.31);
  float rail=sashLine(nearPlane.y-.31,.025,aa)*(1.-smoothstep(.34,.43,abs(u-.5)));
  float chair=(1.-smoothstep(.108,.14+aa,abs(u-.42)))*(1.-smoothstep(.38,.44+aa,nearPlane.y));
  float legs=sashLine(abs(u-.5)-.28,.016,aa)*(1.-smoothstep(.29,.32,nearPlane.y));
  float monitor=sashLine(u-.62,.12,aa)*sashLine(nearPlane.y-.418,.075,aa);
  float stand=sashLine(u-.62,.018,aa)*sashLine(nearPlane.y-.345,.045,aa);
  float furniture=max(rail,chair*step(.23,key));
  furniture=max(furniture,resolved*max(legs,office*max(monitor,stand)));
  return radiance*(1.-.79*furniture*middle);
}

// Glass, reveal and interior are sampled at separate depths. 'inset' gives
// the masonry around one bay and 'wall' already includes the local lighting.
vec3 glazedBay(vec2 grid,vec2 fw,vec2 slope,vec2 inset,vec3 wall,vec3 image,
               vec3 lamp,float power,float key,float office,float evening){
  float span=max(fw.x,fw.y);
  float fade=smoothstep(.24,.84,span);
  float fine=1.-smoothstep(.042,.19,span);
  vec2 f=fract(grid);
  vec2 edge=min(f,1.-f)-inset;
  vec2 mask=smoothstep(-.51*fw,.51*fw,edge);
  float hole=mask.x*mask.y;
  vec2 clear=1.-2.*inset;
  vec2 glassUV=f+slope*mix(.071,.026,office);
  vec2 gap=min(glassUV,1.-glassUV)-inset;
  vec2 through=smoothstep(-.48*fw,.48*fw,gap);
  float visible=through.x*through.y;
  float jamb=(1.-visible)*hole;
  float sill=sashLine(f.y-inset.y+.021,.021,fw.y)*(1.-smoothstep(.0,.066,-edge.x));
  float lintel=sashLine(f.y-1.+inset.y-.034,.032,fw.y);
  vec3 outWall=wall*(1.+.58*sill-.36*lintel);
  vec3 metal=mix(wall,vec3(.071,.112,.156)*(1.-.65*evening),office);
  vec3 lip=metal*mix(.31,1.29,step(glassUV.y,inset.y));
  outWall=mix(outWall,lip,jamb);
  // More reflection and less transmission at grazing angles. A narrow,
  // darker gasket gives the contact between the sash and the glass.
  float grazing=smoothstep(.45,3.25,length(slope));
  float seal=sashLine(min(gap.x,gap.y)-.018,.012,span)*fine;
  vec3 pane=image*(.56+.29*office+.14*key+.29*grazing);
  vec3 distant=lamp*power*.37;
  if(span<.4 && hole>.0){
    float bays=mix(1.,3.,step(.56,office));
    // Enter the room at the recessed glass, keeping the same bay even
    // in the antialiased strip between the wall and the opening.
    vec2 hitUV=floor(grid)+clamp(glassUV,vec2(.001),vec2(.999));
    vec3 room=roomInterior(hitUV,slope,fw,bays,key,office,lamp,power,1.-evening);
    // A roller shade, or folded drapes in a residential room, just behind the frame.
    vec2 shadeUV=(glassUV+slope*.038-inset)/clear;
    float height=mix(1.12,.31,smoothstep(.36,1.,key));
    float aa=max(.009,.53*fw.y/clear.y);
    float roller=smoothstep(height-aa,height+aa,shadeUV.y);
    float folds=.7+.27*cos(shadeUV.x*53.);
    float drape=smoothstep(.28+.18*key,.34+.18*key,abs(shadeUV.x-.5));
    float fabric=mix(drape,roller,office);
    float pleat=mix(folds,.83+.11*cos(shadeUV.y*82.),office);
    vec3 shade=(lamp*power*.64+vec3(.115,.123,.127)*(1.-evening))*mix(.85,pleat,fine);
    vec3 inside=mix(room,shade,.79*fabric)*(.98-.18*office);
    float hem=sashLine(shadeUV.y-height,.018,aa);
    inside*=1.-.64*hem*office*fine;
    pane+=mix(inside*(1.-.48*grazing),distant,smoothstep(.16,.4,span));
  }else pane+=distant;
  // Bottom seal, bright bevel on one side, and different sash profiles for
  // residential joinery and aluminium pressure caps.
  float bead=max(sashLine(edge.x-.009,.013,fw.x),sashLine(edge.y-.012,.015,fw.y));
  float bar=sashLine(f.x-.5,.018,fw.x)*step(.04,inset.y);
  // Small authored bays already have a three-dimensional cross rail.
  float transom=sashLine(f.y-mix(.57,.79,office),.016,fw.y)*step(.04,inset.y);
  float frame=max(bead,max(bar*(1.-.82*office),transom*(1.-.51*office)));
  float catchLight=sashLine(f.x-.477,.006,fw.x)+sashLine(edge.y-.027,.006,fw.y);
  vec3 casing=metal*.58+vec3(.11,.131,.138)*catchLight*(1.-.7*evening);
  pane*=(.65+.35*smoothstep(.0,.084,min(gap.x,gap.y)))*(1.-.46*seal);
  pane=mix(pane,casing,frame*(.4+.6*fine));
  vec3 result=mix(outWall,pane,hole*visible);
  vec3 average=mix(wall,image*.81+lamp*power*.39,clear.x*clear.y);
  return mix(result,average,fade);
}
`;
