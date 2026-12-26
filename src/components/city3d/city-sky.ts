// All sky directions are fixed in world space. The same horizon is seen in the
// cloud gaps, on the far side of the mist and in specular water reflections.
export const airGLSL = /* glsl */`
uniform vec3 uDiscDir;
uniform float uTwilight;
vec3 skyBand(vec3 ray){
  float cosA=clamp(dot(ray,uDiscDir),0.,1.);
  float flare=cosA*cosA; flare*=flare; flare*=flare;
  float h=max(0.,ray.y);
  // Scattering builds up quickly in the first few degrees over the horizon.
  float clear=1.-exp(-h*10.8);
  vec3 deep=uZenith*mix(vec3(.54,.65,.76),vec3(.34,.79,1.29),uDay);
  vec3 day=mix(uHorizon,deep,clear);
  day+=uDay*vec3(.12,.109,.083)*flare*(.13+.87*clear);
  day+=uNight*vec3(.013,.007,.003)*exp(-h*14.);
  // Keep the Calton Hill view and its distant terrain on the same colour
  // gradient. A separate sky-only tint would outline the fogged hills.
  if(uDistrict==77. && ray.y<.225){
    float west=smoothstep(.77,.971,dot(ray.xz,vec2(-.96243,.27155)));
    float local=west*(1.-smoothstep(60.,240.,uFogNear));
    float haze=1.-smoothstep(.0,.182,h);
    vec3 pearl=mix(vec3(.218,.436,.789),vec3(.82,.665,.595),haze*haze);
    day=mix(day,pearl,.48*local*uDay*(1.-smoothstep(.066,.184,h)));
  }
  vec3 low=mix(vec3(.285,.142,.183),vec3(1.08,.378,.103),flare);
  vec3 blush=mix(vec3(.099,.109,.221),vec3(.394,.176,.166),flare);
  vec3 afterglow=mix(low,blush,smoothstep(-.023,.126,h));
  afterglow=mix(afterglow,vec3(.024,.066,.17),smoothstep(.058,.304,h));
  // Golden hour starts before the disc reaches the skyline.
  float gold=smoothstep(.009,.215,uDusk)*(1.-uTwilight);
  vec3 color=mix(day,afterglow,uTwilight);
  color=mix(color,vec3(.91,.443,.204),gold*exp(-h*8.)*(.32+.45*flare));
  vec3 hot=vec3(1.,.397,.126)*uTwilight+uSunColor*.11*uDay;
  float distanceToLight=length(uDiscDir-ray);
  vec3 glow=vec3(.53,.66,1.)*.095*uNight*(1.-uTwilight);
  return color+hot*exp(-8.1*distanceToLight)*.89+glow*exp(-12.*distanceToLight);
}

// Analytic line integral of an exponential height profile, symmetric at grazing angles.
// Use one moving, world-anchored sample in the denser part of the column.
float columnDensity(float a,float b){
  float span=abs(a-b);
  float integral=(1.-exp(-max(.001,span)))/max(.001,span);
  return exp(-min(a,b))*integral;
}
vec3 cityAir(vec3 col,vec3 point,float depth){
  vec3 eye=vec3(cameraPosition.x,abs(cameraPosition.y),cameraPosition.z);
  vec3 delta=point-eye;
  vec3 ray=delta*inversesqrt(max(.00001,dot(delta,delta)));
  float farFog=fogAmount(depth);
  // Keep the floating island readable when zoomed out past the local haze.
  float localView=1.-smoothstep(450.,1150.,uFogNear);
  if(depth<.23*uFogNear) return col;
  float scale=clamp(uFogFar*.040,4.8,46.);
  vec2 altitude=max(vec2(eye.y,point.y),vec2(0.))/scale;
  float density=columnDensity(altitude.x,altitude.y);
  float onset=mix(.93,.24,localView)*uFogNear;
  float distanceFog=clamp((depth-onset)/max(1.,uFogFar-onset),0.,1.);
  vec2 mid=mix(eye.xz,point.xz,.71);
  float pockets=noise(mid*(.24/scale)+uTime*vec2(.006,-.002));
  float mist=1.-exp(-distanceFog*density*(.51+1.36*pockets));
  float lift=exp(-max(0.,point.y)/scale);
  float extinction=farFog*(.68+.32*lift);
  float opacity=mix(extinction,1.,mist);
  float facing=max(dot(ray,uDiscDir),0.);
  float shaft=pow(facing,22.)*uTwilight*localView;
  vec3 horizon=skyBand(ray);
  // A low veil joins the distant buildings and the mountain silhouettes.
  if(uHangzhou>.5) horizon=mix(horizon,uFogColor,.48*localView);
  vec3 haze=mix(uFogColor,horizon,.22+.56*farFog);
  haze+=vec3(.54,.18,.045)*shaft*(.15+.74*pockets)*density;
  vec3 scattered=mix(col,haze,opacity);
  // Preserve distant silhouettes above the low layer and hide the hard map rim.
  if(uDistrict==77. && depth>uFogFar && ray.y<.012){
    float west=smoothstep(.77,.971,dot(ray.xz,vec2(-.96243,.27155)));
    float hills=1.-smoothstep(-.014,-.004,ray.y+.004*noise(ray.xz*51.));
    float layer=west*hills*(1.-smoothstep(60.,240.,uFogNear));
    horizon*=1.-layer*vec3(.37,.31,.272);
  }
  return mix(scattered,horizon,smoothstep(uFogFar*.93,uFogFar*1.46,depth));
}
`;

export const cloudsGLSL = /* glsl */`
// A small tiled density field, mip-filtered at grazing angles. Two curved
// layers give different vanishing distances without a longitude seam.
uniform sampler2D uCloudMap;
float vapour(vec2 p){ return texture2D(uCloudMap,p).r; }

vec3 starlight(vec3 ray,float moonDistance){
  // Stereographic projection is continuous across north and around the pole.
  vec2 p=ray.xz*(124./(1.+max(0.,ray.y)));
  vec2 cell=floor(p);
  vec2 offset=vec2(h1(cell),h1(cell+7.81))-.5;
  float size=h1(cell+23.);
  float aa=clamp(length(fwidth(p))*.44,.05,.16);
  float d=length(fract(p)-.5-.57*offset);
  float spark=1.-smoothstep(.004,aa+.023,d);
  spark*=step(.821,size)*(.13+.58*smoothstep(.95,1.,size));
  spark*=smoothstep(.018,.146,ray.y)*smoothstep(.04,.23,moonDistance);
  return mix(vec3(.67,.80,1.),vec3(1.,.84,.64),offset.y+.45)*spark*(.94+.06*sin(uTime*.87+cell.x));
}

// Ray on a unit lunar sphere. Keep the maria fixed as the camera pans;
// extinction and forward scattering take place in front of the disc.
vec3 moonlight(vec3 ray,float radius,float aa){
  vec3 right=normalize(vec3(-uDiscDir.z,0.,uDiscDir.x));
  vec2 uv=vec2(dot(ray,right),dot(ray,cross(right,uDiscDir)))/.014;
  float z=sqrt(max(0.,1.-dot(uv,uv)));
  float light=max(0.,dot(vec3(uv,z),vec3(-.48,.31,.82)));
  float maria=smoothstep(.34,.67,vapour(uv*.16+.39)+.34*(vapour(uv*.61)-.5));
  float disc=1.-smoothstep(.014-aa,.014+aa,radius);
  vec3 surface=vec3(1.,.961,.865)*(.07+1.46*sqrt(light))*(1.-.41*maria);
  vec3 glow=vec3(.53,.66,1.)*.23*exp(-radius*60.);
  return surface*disc+glow;
}

vec3 weather(vec3 ray,vec3 sky,float radius,float moon){
  float h=max(ray.y,0.);
  float local=uDistrict+uHangzhou*249.;
  vec2 shift=fract(local*vec2(.618034,.414214));
  vec2 wind=uTime*vec2(-.0024,.00074);
  float forward=exp(-radius*3.2);
  vec3 twilight=mix(vec3(.37,.19,.218),vec3(1.28,.52,.138),forward);
  vec3 frost=mix(vec3(.027,.041,.079),vec3(.94,1.01,1.12),uDay);
  vec3 lit=mix(frost,twilight,uTwilight);

  // High, wind-sheared ice crystals. Use very different scales on the
  // crosswind and downwind axes and let the filaments follow the flow.
  vec2 high=ray.xz/(sqrt(h*h+.134)+h);
  vec2 q=mat2(.69,.724,-.724,.69)*high+shift+wind*.46;
  float curl=vapour(q*.47);
  float cirrus=vapour(q*vec2(.17,1.19)+.087*curl);
  float streaks=smoothstep(.48,.81,cirrus+.55*(curl-.52));
  sky=mix(sky,lit,streaks*.32*smoothstep(.003,.134,h));

  // Flatten towards the horizon and dissolve into the same haze as the city.
  // Domain warping and two sunward samples give the low cloud a lit crest
  // and a shaded belly. Wind shear breaks up the outlines as the bank moves.
  vec2 p=.34*ray.xz/(sqrt(h*h+.063)+h)+shift+wind;
  float rolls=vapour(p*2.31+wind*.43);
  float fray=vapour(p*6.6+wind*.94);
  p+=(vec2(rolls,fray)-.5)*vec2(.067,.023);
  float mass=vapour(p);
  float density=mass+.26*(rolls-.53)+.137*(fray-.5);
  float cover=smoothstep(.515,.68,density);
  // Backlit wisps catch the sun sooner than the main cloud deck.
  float gold=smoothstep(.018,.21,uDusk)*(1.-uTwilight);
  lit=mix(lit,vec3(1.2,.69,.38),gold*.85);
  vec2 towards=uDiscDir.xz*.028-pow(max(0.,ray.y),.5)*ray.xz*.047;
  float light=clamp(.51+2.5*(mass-vapour(p+towards))+1.24*(mass-vapour(p+towards*.32)),0.,1.);
  float thin=1.-smoothstep(.528,.726,density);
  vec3 base=mix(vec3(.004,.008,.024),vec3(.145,.212,.348),uDay);
  base=mix(base,vec3(.068,.054,.112)+forward*vec3(.214,.048,.008),uTwilight);
  vec3 color=mix(base,lit,.12+.65*light+.20*thin);
  color+=vec3(1.,.91,.82)*(.23*thin*light)*uDay;
  color+=vec3(1.,.58,.27)*uTwilight*(.25+.91*forward)*thin*(.19+.81*light);
  color+=vec3(.57,.71,1.)*moon*exp(-radius*10.)*(.024+.12*thin);
  float haze=smoothstep(.0,.058,h);
  float transmit=1.-.79*exp(-radius*17.);
  return mix(sky,color,cover*haze*transmit*(.75+.2*uDay));
}

vec3 skyRadiance(vec3 ray){
  vec3 sky=skyBand(ray);
  float h=ray.y;
  float radius=length(ray-uDiscDir);
  float aa=clamp(fwidth(radius)*.62,.00024,.0024);
  float sun=clamp(uTwilight+uDay,0.,1.);
  float moon=uNight*(1.-uTwilight);
  if(h>0.){
    float above=smoothstep(0.,.029,h);
    float disc=1.-smoothstep(.012-aa,.012+aa,radius);
    sky+=vec3(1.,.747,.412)*sun*(disc*5.3+.89*above*exp(-radius*37.));
    if(moon>.001) sky+=above*moon*(moonlight(ray,radius,aa)+starlight(ray,radius));
    // At the waterline the low bank of clouds dissolves in the same
    // purple haze as the distant towers, instead of outlining each roof.
    float clearRiver = uDistrict==8. ? (1.-smoothstep(55.,97.,uFogFar))*(1.-smoothstep(.122,.214,h)) : 0.;
    sky=mix(weather(ray,sky,radius,moon),sky,clearRiver);
  }
  if(uHangzhou>.5 && h<.084){
    // Feather each ridge into the layer below, then into the city haze.
    float ridge=noise(ray.xz*11.)*.043+noise(ray.xz*30.)*.016+noise(ray.xz*92.)*.007;
    float peaks=1.-smoothstep(ridge-.061,ridge-.055,h);
    float bank=.056*noise(ray.zx*13.+2.)+.012*noise(ray.xz*41.)+.005*noise(ray.xz*108.);
    float hills=1.-smoothstep(bank-.093,bank-.087,h);
    float blend=smoothstep(-.102,-.041,h);
    sky=mix(sky,uFogColor,peaks*(.25+.19*blend));
    sky=mix(sky,uFogColor,.27*hills*blend);
    sky=mix(sky,mix(skyBand(ray),uFogColor,.54),1.-blend);
  }
  if(uDistrict==19. && h<.19){
    // In the Lhasa valley the horizon is well above the basin. Keep the
    // distant ridge continuous across gaps in the edge of the DEM.
    vec2 az=ray.xz*inversesqrt(max(.001,dot(ray.xz,ray.xz)));
    float ridge=.006+.095*noise(az*6.)+.032*noise(az*22.)+.014*noise(az*63.)+.007*noise(az*172.);
    vec2 slope=az*57.+h*vec2(16.,-12.);
    float flank=.55*noise(slope)+.29*noise(slope*3.2-h*48.)+.16*noise(slope*8.+h*75.);
    float snow=smoothstep(.083,.128,h+.141*(flank-.5));
    vec3 peak=mix(uFogColor*.61,uFogColor*1.43+uSunColor*.15*uSunI,snow);
    peak*=.79+.43*flank;
    sky=mix(sky,peak,(1.-smoothstep(ridge-.004,ridge,h))*(.38+.38*smoothstep(-.04,.14,h)));
  }
  // From the country and island cameras the viewer looks down through haze.
  if(h<-.034){
    vec2 below=.35*ray.xz/(.21-h)+vec2(-.0014,.0006)*uTime;
    float sea=vapour(below)+.32*(vapour(below*3.7)-.5);
    vec3 depth=mix(uZenith*.55,uHorizon,smoothstep(.33,.88,sea)*.48);
    sky=mix(sky,depth,1.-smoothstep(-.68,-.034,h));
  }
  return sky;
}
`;
