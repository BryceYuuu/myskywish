'use client';
import type {Moment} from './moments/types';
import {keepStreetClear,streetSites,streetView} from './moments/loader';
import Lanes from './neighborhood/lanes';
import {plans} from './neighborhood/plans';
import LivingScene from './living';
import {StreetMoment} from './moments/street-moment';
import {visibleBand} from './street-ranges';
import {groundGeometry} from './ground-geometry';
import { Fragment, lazy, useEffect, useInsertionEffect, useLayoutEffect, type ReactElement, useImperativeHandle, useMemo, useRef, useState, type RefObject } from 'react';
import { bridgeView, onQinhuai, qinhuai, riverRangeFits, riverView, teahouseView } from './nanjing/river';
import { castMask, CityShadows, shadowGLSL, shadowLayer } from './city-shadows';
import { cloudsGLSL } from './city-sky';
import { cityBearing, districts, districtCloseUp, districtOpening, districtView, streetBounds } from './districts';
import { cityFacadesGLSL } from './city-facades';
import { loadGrain } from './landmarks/finishes';
import { CityReflection, cityWaterGLSL, reflectionUniforms } from './huangpu-reflection';
import { DistrictLandmarks } from './landmarks/districts';
import { FoliageProvider, LakeTrees } from './west-lake-trees';
import { cityOverview, hangzhouShots, hangzhouView, westLakeView } from './hangzhou-views';
import { inLeifengGarden, leifeng } from './leifeng';
import { cityOpening } from './opening-composition';
import { arrivalView, landmarkView } from './winter-view';
import { hasCityFrame, winterDisplayName } from './city-startup';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { roofGeometry, roofMaterial } from './city-roofs';
import { roofFocus } from './roof-sites';
import { updateBuildingGroups } from './building-cells';
import { buildingGeometry, cityHash, districtSurface, geometryFromBuffers, groundTextures, trafficRoutes, type CityFile, type Terrain } from './city-data';
import type { PrebuiltCityGeometry } from './city-geometry-client';
import { deviceTier } from '@/lib/device-tier';
import { MobileResolution } from './mobile-resolution';
import { sampleCityFrame } from '../../lib/city-performance';
import CityLanterns, { illustrativeWishes, realWishes } from './city-lanterns';
import { commonUniformsGLSL, makeUniforms, type Light } from './city-shaders';
import { LandmarkCrowns, ParkTrees, WaterBoats } from './city-enhancements';
import { analyzeCityScene, paletteUniforms, resolveCityPalette, type CityAnalysis, type CityPalette } from './city-theme';
import { CitySculptedLandmarks, getSculptExclude } from './landmarks/registry';
import type { LanternColor } from '@/lib/lantern-colors';

export { commonUniformsGLSL, makeUniforms, type Light };
const Qinhuai = lazy(() => import('./nanjing/qinhuai'));
const mixColor = (out: THREE.Color, night: string, dusk: string, day: string, n: number, d: number, k: number) =>
  out.set(night).lerp(new THREE.Color(dusk), d).lerp(new THREE.Color(day), k * (1 - d * .55));
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function applyHour(u: Light, hour: number) {
  const elevation = Math.sin((hour - 6) / 12 * Math.PI);
  const azimuth = (hour / 24) * Math.PI * 2 + 2.2;
  u.uSunDir.value.set(Math.cos(azimuth) * Math.cos(elevation * 1.1), elevation, Math.sin(azimuth) * Math.cos(elevation * 1.1)).normalize();
  const day = smooth(-.06, .28, elevation), dusk = Math.exp(-(((elevation - .02) / .16) ** 2)), night = 1 - smooth(-.22, .04, elevation);
  u.uDay.value = day; u.uDusk.value = dusk; u.uNight.value = night; u.uLit.value = smooth(.05, .9, night + dusk * .35);
  u.uSunI.value = day * 1.35 + dusk * .35;
  mixColor(u.uSunColor.value, '#304070', '#ff8c4c', '#fff4e2', night, dusk, day);
  mixColor(u.uAmbTop.value, '#0b1430', '#8a6c78', '#8fb2dc', night, dusk, day);
  mixColor(u.uAmbBottom.value, '#06080f', '#4a3440', '#9a9484', night, dusk, day);
  mixColor(u.uZenith.value, '#03050f', '#2b3266', '#3f7cc8', night, dusk, day);
  mixColor(u.uHorizon.value, '#121a3a', '#f0a070', '#c4def2', night, dusk, day);
  u.uFogColor.value.copy(u.uHorizon.value).lerp(u.uZenith.value, .25);
}

const buildingVertex = /* glsl */`
attribute vec2 aWall; attribute float aSeed; attribute vec3 aMeta;
varying vec3 vN; varying vec3 vW; varying vec2 vWall; varying float vSeed; varying float vDist; varying vec3 vMeta;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vWall = aWall; vMeta = aMeta;
  #ifdef PACKED_FACADE
    vMeta.yz/=vec2(64.,65535.);
  #endif
  #ifdef PACKED_SEED
    vSeed = aSeed / 32768.;
  #else
    vSeed = aSeed;
  #endif
  vec4 mv = viewMatrix * w; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const buildingFragment = /* glsl */`
${commonUniformsGLSL}
uniform vec3 uWall0; uniform vec3 uWall1; uniform vec3 uWall2; uniform vec3 uWall3;
uniform vec3 uRoof0; uniform vec3 uRoof1; uniform vec3 uRoof2; uniform vec3 uRoof3;
uniform vec3 uLandmarkWarm; uniform vec3 uLandmarkCool;
varying vec3 vN; varying vec3 vW; varying vec2 vWall; varying float vSeed; varying float vDist; varying vec3 vMeta;
${shadowGLSL}
${cityFacadesGLSL}
vec3 pick4(vec3 c0, vec3 c1, vec3 c2, vec3 c3, float t) {
  float idx = clamp(t, 0.0, .999) * 4.0;
  if (idx < 1.0) return mix(c0, c1, fract(idx) * .35);
  if (idx < 2.0) return mix(c1, c2, fract(idx) * .35);
  if (idx < 3.0) return mix(c2, c3, fract(idx) * .35);
  return mix(c3, c0, fract(idx) * .35);
}
vec3 glassPalette(float s) {
  // Calm, harmonious architectural glass tones (cool slate-blue to silver-teal) — never jarring rainbow confetti.
  if (s < .35) return vec3(.34, .48, .64); // serene steel-blue glass
  if (s < .70) return vec3(.40, .54, .62); // muted sea-glass slate
  return vec3(.52, .56, .64);              // architectural silver-grey glass
}
void main(){
  float tower = floor(vSeed); float s = fract(vSeed); bool roof = vWall.y < 0.0;
  float tier = vMeta.x;
  float hMeters = max(3.0, vMeta.y);
  float s2 = vMeta.z;
  float hFrac = roof ? 1.0 : clamp(vWall.y / hMeters, 0.0, 1.0);
  bool isHeritage = tier > 2.5 && tier < 3.5;
  bool isHeroTower = tier > 3.5;
  bool isMid = tier > .5 && tier < 1.5;

  // Calm, sculptural unified maquette base for ordinary urban fabric; curated color accents reserved for key landmarks & skyline towers.
  vec3 wallCol = pick4(uWall0, uWall1, uWall2, uWall3, s);
  vec3 roofCol = pick4(uRoof0, uRoof1, uRoof2, uRoof3, s2);
  vec3 base = roof ? roofCol : wallCol;
  if (isMid && !roof) {
    base = mix(wallCol, vec3(.80, .77, .72), .22);
  }
  if (tower > .5) {
    vec3 glass = glassPalette(s);
    if (isHeroTower) {
      // ONLY signature skyline / landmark towers carry refined sapphire-blue or warm champagne-bronze daytime distinction.
      vec3 heroGlass = s2 < .55 ? vec3(.22, .46, .72) : vec3(.66, .54, .38);
      glass = mix(glass, heroGlass, .55);
    }
    base = roof ? mix(uRoof0, vec3(.44, .49, .56), .50) : glass;
    // Deepen regular tower curtain walls at night so skyscrapers read as sleek glass instead of white blocks.
    base = mix(base, isHeroTower ? vec3(.10, .16, .26) : vec3(.07, .12, .20), uNight * (isHeroTower ? .56 : .74));
  }
  if (isHeritage) {
    // Daytime: keep famous historic & waterfront quarters tastefully warm-limestone with subtle architectural poise (no noisy per-building confetti!).
    base = roof
      ? mix(roofCol, vec3(.72, .64, .52), .28)
      : mix(wallCol, vec3(.85, .79, .68), .32);
  }
  // Shanghai Bund historic waterfront strip (west bank of Huangpu River): warm limestone heritage tone & golden night floodlight.
  float bundMask = uIsShanghai * (1.0 - smoothstep(14.0, 34.0, abs(vW.x - 102.0))) * (1.0 - smoothstep(45.0, 75.0, abs(vW.z + 115.0)));
  if (bundMask > .01 && tower < .5) {
    base = mix(base, vec3(.82, .72, .56), bundMask * .65);
  }

  vec3 n = normalize(vN);
  vec3 view = normalize(cameraPosition - vW);
  float sun = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  float ao = roof ? .94 : mix(.46, 1.0, smoothstep(0.0, 12.0, vWall.y));
  // Balanced daylight exposure: airy, clean sculptural contrast without harsh chalk-white bloom blowout.
  float dayAmbScale = mix(1.0, .68, uDay);
  float daySunScale = mix(1.0, .64, uDay);
  vec3 col = base * (amb * ao * dayAmbScale + uSunColor * sun * uSunI * daySunScale * (isHeroTower ? 1.06 : 1.0));
  float fres = pow(1.0 - max(dot(view, n), 0.0), 3.0);
  vec3 halfVec = normalize(uSunDir + view);

  // Glass curtain-wall sky reflections & crisp sunlit specular sheen (tuned so colored glass never bleaches white).
  if (tower > .5 && !roof) {
    vec3 skyRefl = mix(uHorizon, uZenith, clamp(n.y * .5 + .5, 0.0, 1.0));
    col = mix(col, skyRefl * (.58 + .24 * uDay), fres * ((isHeroTower ? .24 : .16) + .22 * uDay + .24 * uDusk));
    if (isHeroTower) {
      col += uSunColor * pow(max(dot(n, halfVec), 0.0), 48.0) * uSunI * .24;
    }
  }

  // Distinct spatial district accent hue so multiple famous zones, waterfronts, and CBDs glow in rich harmonious color.
  float zoneShift = noise(vW.xz * 0.0085);
  float accentPick = fract(s2 * .75 + zoneShift * .45);
  vec3 heroAccent = accentPick < .34
    ? uLandmarkWarm
    : (accentPick < .66
      ? uLandmarkCool
      : (accentPick < .86
        ? mix(uLandmarkCool, vec3(.28, .92, .78), .52)
        : mix(uLandmarkWarm, vec3(1.0, .42, .70), .58)));
  vec3 districtAccent = mix(uLandmarkWarm, mix(uLandmarkCool, vec3(1.0, .64, .42), .62), smoothstep(.42, .88, zoneShift));

  vec3 facade=cityFacade(n,view,hFrac,hMeters,s,s2,roof,sun);
  if(uIsShanghai>.5 || uDistrict>4.5) {
    col=facade;
  } else if (uDistrict > .5) {
    float face=.5+.5*dot(n,normalize(vec3(.94,.32,-.27)));
    bool modern=uDistrict<2.5;
    vec3 ink=mix(vec3(.077,.126,.198),vec3(.36,.21,.144),s);
    vec3 cream=mix(vec3(.49,.414,.353),vec3(.74,.689,.595),s);
    float evening=max(uNight,uDusk*.83);
    vec3 body=modern ? mix(cream*.7,ink,smoothstep(19.,68.,hMeters)) : cream;
    if(roof) body=modern?body*.76:mix(vec3(.093,.099,.119),vec3(.31,.259,.209),s);
    col=body*(.16+.71*sun*uSunColor+.088*face)*(.43+.57*hFrac);
    vec3 blue=vec3(.009,.021,.052)*(.67+face);
    col=mix(col,blue*(roof?.69:1.)+body*.028,min(1.,evening*1.24));
    if(!roof){
      col=mix(col,facade,.87);
      col+=vec3(.038,.067,.113)*fres*(tower>.5?.63:.21);
    }
  } else if (uHangzhou > .5) {
    // Resolve window rows into a soft facade at city scale to avoid shimmering.
    float nearView = 1.-smoothstep(105.,460.,uFogNear);
    vec3 ice = vec3(.32,.68,1.);
    vec3 amber = vec3(1.,.55,.23);
    vec3 tint = mix(amber, ice, smoothstep(.34,.78,s2));
    float exposure = mix(1.,.36,nearView);
    float face = .56+.44*dot(n,normalize(vec3(-.47,.38,.82)));
    if (roof) {
      col *= .86;
      col += uNight*(vec3(.005,.012,.031)+tint*(isHeroTower?.14:.012)*exposure);
    } else {
      float crown=smoothstep(.87,.99,hFrac);
      vec3 accent=isHeroTower?tint:mix(amber,ice,.13+.25*s);
      col=mix(col,facade,.86);
      if(tower>.5 || isHeroTower)col+=accent*exposure*max(uNight,.62*uDusk)*(.059*face+.085*fres+.26*crown);
    }
    // Warm porcelain roofs, cooler shaded faces and a champagne sunlit edge.
    vec3 clay=mix(vec3(.59,.54,.45),vec3(.99,.88,.64),s);
    vec3 ambient=vec3(.085,.082,.137)*(.68+.32*face);
    vec3 porcelain=clay*(ambient+.76*uSunColor*(.15+.85*sun))*(.38+.62*hFrac);
    if(roof) porcelain=clay*(.22+.52*uSunColor)*(.51+.49*s);
    col=mix(col,porcelain,clamp((1.-uNight)*(roof?.94:.26-.16*nearView),0.,1.));
  } else if (!roof) {
    col=mix(col,facade,isHeritage?.77:.94);
    float floorBand = smoothstep(.16, .84, sin(vWall.y * .85 + s * 37.0) * .5 + .5);
    col += mix(vec3(1.0, .62, .32), districtAccent, .30) * .11 * uNight * (1.0 - smoothstep(0.0, 14.0, vWall.y));
    if (tower > .5) {
      col += heroAccent * .18 * uNight * step(.92, fract(vWall.y / 16.0));
      col += mix(heroAccent, vec3(1.0, .78, .52), uDusk) * fres * (.22 * uNight + .26 * uDusk);
    }
    if (isHeroTower) {
      // Hero Skyline & CBD Towers: vivid multi-color architectural lighting + luminous top crown frieze.
      float crownBand = smoothstep(.80, .98, hFrac);
      float baseWash = 1.0 - smoothstep(0.0, .34, hFrac);
      vec3 heroGlow = heroAccent * uLit * (.32 + .52 * fres + .68 * crownBand + .30 * baseWash) * (.72 + .28 * floorBand);
      col += min(heroGlow, vec3(1.22));
    } else if (isHeritage) {
      // Famous Districts, Waterfronts & Heritage Zones: cohesive warm golden/apricot architectural illumination.
      float cornice = smoothstep(.80, .99, hFrac);
      vec3 heritageGlow = districtAccent * uLit * (.34 + .42 * (1.0 - smoothstep(0.0, .86, hFrac)) + .46 * cornice);
      col += min(heritageGlow, vec3(1.12));
    }
    if (bundMask > .01) {
      col += vec3(1.0, .72, .36) * bundMask * uLit * (.22 + .28 * (1.0 - smoothstep(0.0, 24.0, vWall.y)));
    }
  } else {
    // Roofs retain rich regional color by day; illuminated districts and hero crowns show gentle multi-color rim glow at night.
    col *= mix(.94, isHeritage ? .58 : .38, uNight);
    col += (uAmbTop * .18 + uSunColor * .14 * uDusk) * fres;
    if (isHeroTower) {
      col += min(heroAccent * uLit * (.42 + .52 * fres), vec3(1.15));
    } else if (isHeritage) {
      col += min(districtAccent * uLit * (.28 + .32 * fres), vec3(0.95));
    }
  }
  // Preserve each regional palette and the subdued fabric around the original scenic sites.
  if(uIsShanghai<.5 && uDistrict<4.5){
    if(roof){
      float clarity=1.-.64*smoothstep(165.,1280.,vDist);
      float amount=(uDistrict>.5 || uHangzhou>.5)?.23:(isHeritage?.39:.76);
      col=mix(col,facade,amount*clarity*.64);
    }else col*=.84+.16*smoothstep(0.,8.,vWall.y);
  }
  if(roof || uDay>.25) col*=1.-cityShadow(vW)*mix(vec3(.23,.17,.10),vec3(.54,.41,.26),uDay);
  // Keep wish lanterns from flooding a whole city block in the close street shots.
  float pool = (uDistrict==149. || uDistrict==169. || uDistrict==226. || uDistrict==258.)
    ? mix(.055,1.,smoothstep(50.,180.,uFogNear)) : 1.;
  if(uDistrict==8. || uDistrict==10. || uDistrict==20. || uDistrict==21.)
    pool=mix(.035,1.,smoothstep(122.,285.,uFogNear));
  vec3 bounce=lanternLight(vW,n)*pool;
  if(uDistrict>.5)bounce/=1.+bounce.r*4.2;
  col += base * bounce * (.25 + 1.1 * uNight) * (1.-.78*uHangzhou);
  col = cityAir(col,vW,vDist);
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

const groundVertex = /* glsl */`
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist;
void main(){ vUv = uv; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const groundFragment = /* glsl */`
${commonUniformsGLSL}
#ifdef VALLEY_RIM
${cloudsGLSL}
#endif
#define SOFT_GROUND
${shadowGLSL}
${cityWaterGLSL}
uniform sampler2D uDayTex; uniform sampler2D uNightTex; uniform sampler2D uWaterTex;
uniform vec3 uStreetBounds;
uniform vec3 uWaterWarm; uniform vec3 uWaterCool; uniform vec2 uSkylineCenter; uniform float uCityRadius;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist;
void main(){
  vec3 gn = normalize(vN);
  #ifdef DISTRICT_SURFACE
    vec4 packedMap = texture2D(uWaterTex,vUv);
    vec3 mask = vec3(packedMap.r,0.,0.);
    vec3 albedo = vec3(0.,packedMap.g*(255./4096.),0.);
    vec3 lights = vec3(1.,.56,.207)*packedMap.b;
    vec3 col = vec3(0.);
  #else
  vec3 albedo = texture2D(uDayTex, vUv).rgb;
  float slope = 1.0 - gn.y; // steep ground darkens so the relief reads even under a high sun
  vec3 col = albedo * (mix(uAmbBottom, uAmbTop, gn.y) * .85 * (1.0 - slope * 2.2) + uSunColor * max(dot(gn, uSunDir), 0.0) * uSunI);
  vec3 lights = texture2D(uNightTex, vUv).rgb;
  if (uHangzhou>.5) {
    col += uNight*(lights*vec3(.66,.54,.46)+vec3(.005,.011,.023)*gn.y);
  } else col += lights * uNight * 1.2;
  vec3 moon = normalize(vec3(-uSunDir.x, abs(uSunDir.y) * .8 + .25, -uSunDir.z));
  col += albedo * vec3(.05, .065, .12) * max(dot(gn, moon), 0.0) * uNight; // moonlit hills
  vec3 spill=lanternLight(vW,gn);
  if(uDistrict>.5)spill/=1.+spill.r*3.7;
  col += albedo * spill * (.2 + 1.2 * uNight) * (1.-.68*uHangzhou);
  vec3 mask = texture2D(uWaterTex,vUv).rgb;
  #endif
  float w = smoothstep(.35, .65, mask.r);
  if(uHangzhou>.5){
    float olive = smoothstep(.002,.044,albedo.g-albedo.r);
    vec3 soil = mix(vec3(.17,.143,.098),vec3(.042,.103,.043),max(olive,mask.b));
    float slopeLight = max(.1,dot(gn,uSunDir));
    soil *= (.44+uSunColor*slopeLight*1.05)*(.87+.22*noise(vW.xz*.67));
    soil += lights * vec3(.56,.35,.13)*(.46+.26*uDusk);
    soil *= 1.-.74*mask.g;
    vec2 pg=(vW.xz-vec2(${leifeng.x},${leifeng.z}))/${leifeng.scale};
    vec2 shadowDir=-normalize(uSunDir.xz);
    float shadow=length(pg-shadowDir*clamp(dot(pg,shadowDir),0.,13.));
    if(uShadowReady<.5) soil*=.53+.47*smoothstep(1.4,3.6,shadow);
    col = mix(soil,col,uNight);
  }
  if(uDistrict>.5) {
    float park=smoothstep(.004,.054,albedo.g-albedo.r);
    float late=max(uNight,uDusk*.93);
    vec3 block=mix(vec3(.22,.165,.12),vec3(.03,.11,.057),park);
    col=block*(1.-late*.91)*(.54+.33*noise(vW.xz*.77));
    #ifdef HUANGPU
    col+=vec3(.006,.013,.031)+lights*vec3(.46,.25,.093)*(.08+late*.19);
    #else
    if(uDistrict>4.5){
      float street=smoothstep(.14,.87,lights.r);
      col*=.63+.33*noise(vW.xz*2.5);
      col+=vec3(.008,.017,.032)+vec3(.38,.19,.071)*lights*street*(.14+late*.51);
      col+=vec3(.022,.025,.044)*street;
    }else col+=vec3(.004,.01,.021)+lights*vec3(.69,.373,.152)*(.15+late*.31);
    #endif
  }
  #ifdef DISTRICT_SURFACE
    // The street atlas shares the existing map texture and follows the ground mesh exactly.
    vec2 local=(vW.xz-uStreetBounds.xy)/uStreetBounds.z;
    float area=1.-smoothstep(.77,.998,max(abs(local.x),abs(local.y)));
    float detail=texture2D(uWaterTex,vec2(.5)+vec2(.5,-.5)*local).a;
    float road=smoothstep(.516,.646,detail);
    float kerb=smoothstep(.708,.943,detail);
    float shade=1.-smoothstep(.18,.503,detail);
    float lit=max(uNight,uDusk*.88);
    float lamp=.55+.45*sin(dot(vW.xz,vec2(1.38,1.04)));
    vec3 asphalt=mix(vec3(.095,.11,.136),vec3(.012,.022,.043),lit);
    asphalt+=vec3(.038,.021,.009)*lights.r*lit;
    asphalt+=mix(vec3(.26,.205,.149),vec3(.38,.163,.051)*(.41+lamp*.75),lit)*kerb;
    col=mix(col,mix(col*.78*(1.-.69*shade),asphalt,road),area);
    // Keep road crossings continuous on the atlas where the water mask cuts across a bridge.
    if(uDistrict>4.5) w*=1.-road*area;
    // Huai'an stores the local canal below the darkest shadow tone in the street atlas.
    if(uDistrict==40.) {
      float reach=1.-smoothstep(18.,23.,length(vW.xz-uStreetBounds.xy));
      w=mix(w,1.-smoothstep(.016,.14,detail),reach);
    }
  #endif
  #ifdef QINHUAI
    // The hand-built embankment, stairs and arch sit over the same mirrored
    // surface as the rest of the map, including in the fallback rasterizer.
    vec2 quay=abs(vW.xz-vec2(${qinhuai.x},${qinhuai.z}));
    w=mix(w,1.-smoothstep(3.51,3.61,quay.y),(1.-smoothstep(22.8,23.8,quay.x))*(1.-smoothstep(5.,8.,quay.y)));
  #endif
  float shadowMask=cityShadow(vW);
  col*=1.-shadowMask*vec3(.69,.56,.39);
  float closeUp = uHangzhou * (1.-smoothstep(105.,460.,uFogNear));
  col = mix(col, col*.035+vec3(.007,.018,.031), closeUp*uNight);
  if (w > .001) {
    vec3 view = normalize(cameraPosition - vW);
    #ifdef HUANGPU
    vec3 water=riverSurface(vW,view,vDist);
    #else
    vec3 water;
    if(uDistrict>4.5){
      water=riverSurface(vW,view,vDist);
    }else{
    // Ripple scale follows viewing distance so far water doesn't alias into glitter.
    float k = 1.0 / (1.0 + mix(vDist, mix(1500.,60.,closeUp), uHangzhou) / 400.0);
    float r = noise(vW.xz * .9 * k + vec2(uTime * .35, uTime * .2)) * .6 + noise(vW.xz * 2.3 * k - uTime * .5) * .4;
    vec3 nrm = normalize(vec3((r - .5) * .35 * k, 1.0, (noise(vW.zx * 1.3 * k + uTime * .3) - .5) * .35 * k));
    float fres = pow(1.0 - max(dot(view, nrm), 0.0), 3.0);
    // Rich emerald-jade & cerulean daytime water depth gradient (e.g. West Lake jade turquoise, coastal sapphire).
    float waterHue = noise(vW.xz * .014 + vec2(3.1, 7.4));
    vec3 dayWater = mix(vec3(.07, .34, .44), vec3(.10, .44, .46), waterHue);
    vec3 deep = mix(vec3(.02, .05, .10), dayWater, uDay);
    water = mix(deep, uHorizon * .76, (.18 + fres * .52) * (.35 + .65 * uDay));
    water += uSunColor * pow(max(dot(reflect(-view, nrm), uSunDir), 0.0), 90.0) * uSunI * .85;
    // Universal nighttime skyline reflections across rivers, bays, and lakes for all 234 cities.
    float shimmer = smoothstep(.50, .94, r);
    water += uWaterWarm * .20 * uNight * shimmer;
    float spread = max(120.0, uCityRadius * .30);
    vec2 skyAnchor = uSkylineCenter;
    float coreDist = length(vW.xz - skyAnchor) / spread;
    float coreReflect = exp(-coreDist * coreDist);
    float bandWave = .5 + .5 * sin((vW.z + vW.x * .35) * .20 + r * 5.0 - uTime * .6);
    vec3 skylineTint = mix(uWaterWarm, uWaterCool, smoothstep(-spread * .45, spread * .45, vW.x - skyAnchor.x));
    water += skylineTint * coreReflect * (.22 + .50 * shimmer * bandWave) * uNight;
    // Soft golden dusk water sheen across every city's waterways.
    water += vec3(1.0, .68, .40) * (.16 + .32 * fres) * uDusk;
    if(uDistrict>.5 && uDistrict<2.5) {
      vec2 p=vW.xz;
      vec2 q=vec2(.82*p.x+.57*p.y,.57*p.x-.82*p.y);
      q.y+=1.4*noise(p*.114+uTime*.056);
      float wave=noise(q*vec2(.38,1.47)+vec2(.23,.73)*uTime);
      float crest=noise(q*vec2(.68,3.11)+vec2(-.05,-.86)*uTime);
      float ray=smoothstep(.25,.95,.58*wave+.42*crest);
      vec3 surface=mix(vec3(.007,.036,.081),vec3(.039,.207,.204),uDay);
      surface+=vec3(.044,.106,.15)*(ray*.47+.06)+vec3(.014,.009,.01)*uDusk;
      float hot=max(uNight,uDusk);
      for(int i=0;i<4;i++) {
        vec2 source=(i==0?vec2(175.,-119.):i==1?vec2(144.,-142.):i==2?vec2(222.,-142.):vec2(198.,-128.));
        vec2 axis=normalize(cameraPosition.xz-source+.001);
        vec2 delta=p-source;
        float along=dot(delta,axis);
        float across=dot(delta,vec2(axis.y,-axis.x))+5.*(wave-.5);
        float profile=exp(-abs(across)/(i==1?8.:16.)-abs(along)*.016)*smoothstep(-3.,5.,along);
        float streak=noise(vec2(across*.45,float(i)*6.2));
        vec3 tint=vec3(1.,.411,.067);
        surface+=tint*profile*(.082+.84*hot)*(.026+pow(streak,3.)*(.14+ray*3.8));
      }
      water=surface;
    }
    if(uHangzhou>.5){
      // World-anchored ripples, with light trails projected toward the camera. No reflection camera or framebuffer.
      vec2 p = vW.xz;
      vec2 uv = vec2(.925*p.x+.379*p.y,-.379*p.x+.925*p.y);
      float swell=noise(p*.074+vec2(0.,uTime*.132));
      uv.y+=swell*1.83;
      float wave = noise(uv*vec2(.26,1.07)+vec2(uTime*.26,uTime*.69));
      float crest = smoothstep(.32,.95,wave*.83+r*.17);
      vec3 night = mix(vec3(.002,.019,.047),vec3(.015,.084,.15),.24*waterHue+.45*crest+fres*.3);
      if (uNight>.001 && closeUp<.999) for(int i=0;i<5;i++){
        vec2 source=i==0?vec2(443.,83.):i==1?vec2(679.,246.):i==2?vec2(-235.,565.):
          i==3?vec2(-79.,-68.):vec2(-126.9,229.9);
        vec2 delta=p-source;
        vec2 axis=normalize(cameraPosition.xz-source+vec2(.0001));
        float along=dot(delta,axis);
        float across=dot(delta,vec2(axis.y,-axis.x))+(wave-.5)*15.;
        float width=i<3?120.:52.;
        float strength=exp(-abs(across)/width-abs(along)/(width*1.65))*smoothstep(-12.,32.,along);
        float line=noise(vec2(.091*across,float(i)*12.2));
        vec3 ink=mix(vec3(1.,.48,.165),vec3(.14,.64,1.),i<3?smoothstep(.2,.8,noise(vec2(across*.029,7.))):.12);
        night+=ink*strength*(.035+pow(line,3.)*(.21+1.08*crest));
      }
      // The shore reads as a dark, recessed edge below sunlit shallows.
      vec2 st=vec2(view.x,-view.z);
      float bank = texture2D(uWaterTex,vUv-st*(.004+.0015*wave),2.0).r;
      float edge = texture2D(uWaterTex,vUv,1.8).r;
      float depth = noise(p*.014)*.48+.52*noise(p*.031);
      float ripple=noise(uv*vec2(.54,2.27)+vec2(.55,-.67)*uTime);
      ripple=mix(ripple,noise(uv*vec2(3.5,14.)+vec2(-.4,1.25)*uTime),1.-smoothstep(17.,114.,vDist));
      float fade = smoothstep(180.,650.,vDist);
      vec3 jade = mix(vec3(.004,.052,.061),vec3(.019,.213,.175),depth);
      jade += vec3(.17,.113,.046)*(1.-smoothstep(.52,1.,edge));
      jade *= .47+.53*bank;
      float shine=dot(normalize(uDiscDir.xz), -view.xz/max(length(view.xz),.001));
      float beam=exp(-max(0.,1.-shine)*85.);
      float strip=exp(-max(0.,1.-shine)*920.);
      float glint = smoothstep(.62,.91,ripple*.64+wave*.36);
      vec3 peach = vec3(1.,.323,.088);
      jade += mix(vec3(.16,.33,.29),vec3(.216,.11,.085),uDusk)*(.035+fade*.33)*(.47+.53*bank);
      jade += (crest-.35)*vec3(.02,.038,.029);
      jade += peach*uDusk*(.119*beam+.315*strip+.022*fade+(.36*beam+strip)*glint*2.35)*smoothstep(185.,438.,vDist)*(.27+.73*bank);
      jade += vec3(.026,.029,.021)*glint;
      float reflected=texture2D(uWaterTex,vUv-st*(.009+.006*ripple),1.4).r;
      jade*=.69+.31*reflected;
      jade*=1.-.65*mask.g;
      float lightline=1.-smoothstep(.43,1.,edge);
      night+=vec3(1.,.46,.121)*lightline*(.15+.42*glint)*smoothstep(.3,.75,noise(p*.17));
      water=mix(jade,night,uNight);
    }
    if(closeUp>.01){
      vec2 p = vW.xz;
      float line = noise(p*vec2(1.5,7.)*k+vec2(uTime*.34,uTime*.68));
      float glints = smoothstep(.57,.86,line*.73+r*.27);
      vec3 lake = mix(vec3(.004,.024,.054),vec3(.02,.099,.161),fres+.42*line);
      lake += vec3(.019,.067,.101)*glints;
      // Analytic light trails extend from each stone lantern toward the viewer.
      for(int i=0;i<5;i++){
        vec2 site=i==0?vec2(-142.,136.):i==1?vec2(-133.5,145.5):i==2?vec2(-150.5,146.5):
          i==3?vec2(-104.2,-76.1):vec2(-88.2,-76.1);
        vec2 ray=normalize(cameraPosition.xz-site);
        float along=dot(p-site,ray), across=dot(p-site,vec2(ray.y,-ray.x));
        float smear=abs(across+(line-.5)*1.45)/(.5+.08*max(0.,along));
        lake += vec3(1.,.38,.075)*exp(-smear*smear-abs(along)*.24)*smoothstep(-.5,.3,along)*(.06+glints*1.2);
      }
      float bridge=exp(-abs(p.y+76.2)*.27)*(1.-smoothstep(5.,9.,abs(p.x+96.2)));
      lake+=vec3(.63,.23,.05)*bridge*(.07+.7*glints);
      water=mix(water,lake,closeUp*uNight);
    }
    vec3 river=riverSurface(vW,view,vDist);
    float nearBank=1.-smoothstep(235.,875.,vDist);
    float focus=uDistrict>1.5?.74:uHangzhou>.5?.59:.76;
    float glisten=smoothstep(.5,.83,r)*(.28+.72*uLit);
    water+=mix(uWaterCool,uWaterWarm,waterHue)*glisten*.086;
    water=mix(water,river,nearBank*focus);
    }
    #endif
    col = mix(col, water*(1.-shadowMask*vec3(.38,.31,.2)), w);
  }
  col = cityAir(col,vW,vDist);
  #ifdef VALLEY_RIM
  // Fade the coarse far mesh into the same mountain haze drawn by the sky.
  if(vDist>uFogFar*.75 && vW.y>6.){
    vec3 ray=normalize(vW-cameraPosition);
    float fade=smoothstep(.75,1.25,vDist/uFogFar)*smoothstep(-.088,.024,ray.y)*smoothstep(6.,18.,vW.y);
    col=mix(col,skyRadiance(ray),fade);
  }
  #endif
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

export const rockVertex = /* glsl */`
attribute vec3 color; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vDist;
void main(){ vC = color; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const rockFragment = /* glsl */`
${commonUniformsGLSL}
varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vDist;
void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  vec3 col = vC * (amb * 1.1 + uSunColor * max(dot(n, uSunDir), 0.0) * uSunI);
  col += vec3(1.0, .6, .3) * .05 * uNight * smoothstep(-.6, .2, n.y);
  vec3 view = normalize(cameraPosition - vW); float rim = pow(1.0 - max(dot(view, n), 0.0), 2.5);
  col += (uAmbTop * 1.2 + vec3(.05, .07, .14)) * rim * (.1 + .4 * uNight);
  col = cityAir(col,vW,vDist); gl_FragColor = vec4(finishColor(col), 1.0); }`;

const skyVertex = /* glsl */`
varying vec3 vDir;
void main(){
  vDir=position;
  vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
  gl_Position=p.xyww;
}`;
const skyFragment = /* glsl */`
${commonUniformsGLSL}
${cloudsGLSL}
varying vec3 vDir;
void main(){ gl_FragColor=vec4(finishColor(skyRadiance(normalize(vDir))),1.); }
`;

export function Sky({ u, scale }: { u: Light; scale: number }) {
  const material = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: skyVertex, fragmentShader: skyFragment, uniforms: u }), [u]);
  useEffect(() => () => {
    material.dispose();
    u.uCloudMap.value.dispose();
  }, [material, u]);
  return <mesh scale={scale} renderOrder={10} frustumCulled={false} material={material}><sphereGeometry args={[1, 48, 24]} /></mesh>;
}

function islandGeometry(R: number, terrain: Terrain) {
  // Faceted inverted mountain: jagged displacement is fine because the shader flat-shades it.
  const S = R / 225, rings = 22, depthMax = 190 * S * .8, profile: THREE.Vector2[] = [];
  for (let i = 0; i <= rings; i++) { const t = i / rings; profile.push(new THREE.Vector2(R * (t < .05 ? 1 - t * .4 : .98 * Math.pow(1 - (t - .05) / .95, 1.15)), -(t < .05 ? t * 60 * S : 3 * S + Math.pow((t - .05) / .95, .85) * depthMax))); }
  const g = new THREE.LatheGeometry(profile, 128).toNonIndexed();
  const p = g.attributes.position as THREE.BufferAttribute; const colors: number[] = [];
  const soil = new THREE.Color('#6e5c46'), rock = new THREE.Color('#7a6e60'), deep = new THREE.Color('#3c3842'), moss = new THREE.Color('#5d7048');
  // Shared lathe vertices must move together; exact string keys (a numeric hash collided and tore facets).
  const key = (x: number, y: number, z: number) => `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
  const moved = new Map<string, [number, number, number]>();
  let serial = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = key(x, y, z);
    let out = moved.get(k);
    if (!out) {
      const id = ++serial;
      const a = Math.atan2(z, x), r = Math.hypot(x, z), depth = Math.min(1, -y / depthMax);
      if (y > -.01) out = [x, terrain.at(x, z), z]; // the rim meets the ground exactly
      else {
        const lobes = Math.sin(a * 5 + 1.3) * .55 + Math.sin(a * 11 - y * .04 / S) * .25;
        const jag = depth > .02 ? (cityHash(id * 1.37) - .5) * 14 * S * Math.sin(depth * Math.PI) : 0;
        const ledge = depth > .02 ? Math.sin(y * .22 / S) * 3 * S : 0;
        const bump = depth > .02 ? lobes * 12 * S * Math.sin(depth * Math.PI) + jag + ledge : 0;
        const drop = depth > .02 ? Math.max(0, Math.sin(a * 6 + 2.1)) ** 3 * 30 * S * Math.sin(depth * Math.PI) : 0;
        const s = r > 0 ? Math.max(0, r + bump) / r : 1;
        out = [x * s, y - drop + (depth > .02 && depth < .98 ? (cityHash(id * 2.11 + 7) - .5) * 8 * S : 0), z * s];
      }
      moved.set(k, out);
    }
    p.setXYZ(i, out[0], out[1], out[2]);
  }
  for (let i = 0; i < p.count; i += 3) { // one colour per facet
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, depth = Math.min(1, -y / depthMax), n = cityHash(i * .37 + 3);
    const c = y > -2.5 * S ? soil.clone().lerp(moss, .45) : rock.clone().lerp(deep, Math.pow(Math.max(0, depth), .8)).lerp(moss, depth < .16 ? .35 * n : 0).multiplyScalar(.85 + n * .3);
    for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
  return g;
}

function Roofs({ sites, material, compact }: {
  sites: Float32Array; material: THREE.ShaderMaterial; compact: boolean;
}) {
  const geometry = useMemo(() => roofGeometry(sites, compact), [sites, compact]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  // The template bounds exclude the per-instance world offsets.
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

// Restore the full range for shadows, overview and long flights. The mirror
// has its own index buffer, so a frame never has to re-upload any vertices.
function buildingRange(focus:ReturnType<typeof roofFocus>):THREE.Mesh['onBeforeRender'] {
  return (_gl,_scene,camera,geometry,material,group)=>{
    const ends:Uint32Array|undefined=geometry.userData.rangeEnds;
    if(!ends)return;
    // The same opaque material owns every range. Resolve the camera once,
    // before the renderer submits the first group for the current pass.
    if(geometry.userData.cells && !Object.is(group,geometry.groups[0]))return;
    let band=ends.length-1;
    let view:THREE.Camera|null=null;
    if(camera instanceof THREE.PerspectiveCamera && material instanceof THREE.ShaderMaterial &&
       !camera.layers.isEnabled(shadowLayer)){
      view=camera;
      const far=material.uniforms.uFogFar?.value,projection=camera.projectionMatrix.elements;
      band=ends.length===2 ? (riverRangeFits(camera.position,projection,far)?0:1)
        : visibleBand(focus,camera.position,projection,far);
    }
    geometry.setDrawRange(0,ends[band]);
    if(geometry.userData.cells)updateBuildingGroups(geometry,view,ends[band]);
  };
}

function Island({
  renderEvents, cityId, file, lanes, terrain, u, showFiller, textureSize, smoothMode, lightweight, palette, analysis, exclude, prebuilt, season, reduced,
}: {
  reduced: boolean;
  renderEvents?: RenderEvents; cityId?: string; file: CityFile; lanes?: Uint8Array; terrain: Terrain; u: Light; showFiller: boolean; textureSize: number; smoothMode: boolean; lightweight: boolean;
  palette: CityPalette; analysis: CityAnalysis; exclude?: (cx: number, cz: number, heightWorld: number) => boolean; prebuilt?: PrebuiltCityGeometry; season?: 'christmas' | 'classic' | null;
}) {
  const R = file.radius / 10;
  const streetExclusion = useMemo(() => {
    if(cityId==='cn-nanjing')return onQinhuai;
    if(!cityId || !streetSites[cityId])return;
    const site=districts[cityId]?.site;
    if(site && ['cn-jiayuguan','cn-taiyuan','in-new-delhi','kh-siem-reap','jp-kyoto','jp-naha',
       'kr-seoul','gr-athens','au-sydney','qa-doha','cn-kaifeng','tw-taichung','gb-edinburgh',
       'cn-yangzhou','cn-shaoxing','cn-wuxi'].includes(cityId)){
      const clear=keepStreetClear(streetSites[cityId]);
      return (x:number,z:number)=>Math.hypot(x-site[0],z-site[1])<26||clear(x,z);
    }
    const nearStreet=keepStreetClear(streetSites[cityId]);
    return cityId==='cn-hangzhou' ? (x:number,z:number)=>inLeifengGarden(x,z)||nearStreet(x,z) : nearStreet;
  },[cityId]);
  const focus = useMemo(() => roofFocus(cityId, analysis.skylineCenter), [cityId, analysis.skylineCenter]);
  const chooseRange=useMemo(()=>buildingRange(focus),[focus]);
  // A late surface only changes ground textures. Retain both building batches
  // and their GPU uploads throughout that hand-off.
  const builtReal=prebuilt?.real,builtFiller=prebuilt?.filler;
  const real = useMemo(
    () => (builtReal ? geometryFromBuffers(builtReal) : buildingGeometry(file, false, terrain, exclude, analysis.tiers, focus)),
    [builtReal, file, terrain, exclude, analysis.tiers, focus],
  );
  const filler = useMemo(
    () => (showFiller ? (builtFiller!==undefined ? (builtFiller ? geometryFromBuffers(builtFiller) : null) : buildingGeometry(file, true, terrain, exclude, analysis.tiers, focus)) : null),
    [showFiller, builtFiller, file, terrain, exclude, analysis.tiers, focus],
  );
  const surface = prebuilt?.surface;
  const district=districts[cityId??''];
  const shadowArea = useMemo(() => {
    const radius=cityId==='cn-hangzhou'?249:district?streetBounds(district)[2]:Math.min(R*.59,375);
    return {radius,origin:new THREE.Vector3(focus.x,terrain.at(focus.x,focus.z),focus.z)};
  },[cityId,district,R,terrain,focus]);
  const useGenericBoats = !district || (district.code > 4 && cityId !== 'cn-huaian');
  const lake = cityId==='cn-hangzhou' ? prebuilt?.lake : undefined;
  const textures = useMemo(() => surface ? districtSurface(surface, useGenericBoats)
    : groundTextures(file, textureSize, terrain.sea, cityId === 'cn-hangzhou' ? terrain : undefined,
        textureSize===1024 ? lake?.painted : undefined),
    [file, textureSize, terrain, cityId, surface, useGenericBoats, lake]);
  // Strict Mode may calculate textures twice. Only hand off the canvases
  // after commit, so the loader never pins an unused set after quality changes.
  useInsertionEffect(()=>{if(lake)lake.painted=undefined},[lake]);
  const body = useMemo(() => islandGeometry(R, terrain), [R, terrain]);
  const ground = useMemo(() => groundGeometry(R, terrain, cityId, cityId==='cn-chongqing'?114:72,cityId==='cn-chongqing'?246:160), [R, terrain, cityId]);
  const themeU = useMemo(() => paletteUniforms(palette, analysis.skylineCenter, R), [palette, analysis.skylineCenter, R]);
  // Built imperatively so they share the live uniform objects (JSX props get copied and go stale).
  const mirror=useMemo(()=>reflectionUniforms(),[]);
  const shanghai=cityId==='cn-shanghai';
  const anchor=useMemo(()=>district ? [district.site[0],district.site[1]] : analysis.skylineCenter,[district,analysis.skylineCenter]);
  const groundMaterial = useMemo(() => new THREE.ShaderMaterial({
    defines: { ...(surface ? { DISTRICT_SURFACE: 1 } : {}), ...(shanghai ? { HUANGPU:1 } : {}),
      ...(district?.code===19 ? { VALLEY_RIM: 1 } : {}), ...(cityId==='cn-nanjing' ? { QINHUAI:1 } : {}) },
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
    uniforms: { ...u, ...themeU, ...mirror,
      uStreetBounds: { value: district ? new THREE.Vector3(...streetBounds(district)) : new THREE.Vector3(0, 0, 1) },
      uDayTex: { value: textures.day }, uNightTex: { value: textures.night }, uWaterTex: { value: textures.water } },
  }), [u, themeU, textures, surface, mirror, shanghai, district, cityId]);
  const rockMaterial = useMemo(() => new THREE.ShaderMaterial({ vertexShader: rockVertex, fragmentShader: rockFragment, uniforms: u }), [u]);
  const roofs = useMemo(() => roofMaterial(u, themeU), [u, themeU]);
  // A canvas can present its first frame before passive effects run. Release
  // the buffers only on replacement/removal, never on a Strict Mode replay.
  useInsertionEffect(() => () => roofs.dispose(), [roofs]);
  const buildingMaterial = useMemo(() => new THREE.ShaderMaterial({
    defines: { ...(real.getAttribute('aSeed').array instanceof Uint16Array ? { PACKED_SEED: 1 } : {}),
      ...(real.getAttribute('aMeta').array instanceof Uint16Array ? { PACKED_FACADE: 1 } : {}) },
    vertexShader: buildingVertex,
    fragmentShader: buildingFragment,
    uniforms: { ...u, ...themeU },
  }), [u, themeU, real]);
  useInsertionEffect(() => () => {
    real.dispose(); body.dispose(); ground.dispose();
    rockMaterial.dispose(); buildingMaterial.dispose();
  }, [real, body, ground, rockMaterial, buildingMaterial]);
  useInsertionEffect(() => () => {
    for (const texture of new Set([textures.day, textures.night, textures.water])) texture.dispose();
    groundMaterial.dispose();
  }, [textures, groundMaterial]);
  useInsertionEffect(() => () => { filler?.dispose(); }, [filler]);
  return <group>
    <mesh geometry={body} material={rockMaterial} />
    <mesh geometry={ground} material={groundMaterial} />
    {/* Qinhuai mounts with this scene. Don't keep the tea-room cover up for
        the distant, separately loaded winter tree at Zifeng Tower. */}
    <CityBuildings chooseRange={chooseRange} geometry={real} material={buildingMaterial} events={renderEvents}
      winterCity={season === 'christmas' && cityId !== 'cn-nanjing' ? cityId : undefined} />
    {filler && <mesh layers-mask={castMask} geometry={filler} material={filler.userData.cells?[buildingMaterial]:buildingMaterial}
      onBeforeRender={chooseRange} />}
    {real.userData.roofs?.length > 0 && <Roofs sites={real.userData.roofs} material={roofs} compact={smoothMode} />}
    {filler && filler.userData.roofs?.length > 0 && <Roofs sites={filler.userData.roofs} material={roofs} compact={smoothMode} />}
    {useGenericBoats && <WaterBoats radius={R} terrain={terrain} u={u} waterMask={textures.waterMask} waterGridSize={textures.waterGridSize} maxBoats={smoothMode ? 36 : 56} />}
    {!shanghai && <LandmarkCrowns crowns={analysis.crowns} u={u} palette={palette} />}
    <FoliageProvider>
      {cityId && plans[cityId] && lanes && <Lanes id={cityId} terrain={terrain} lots={lanes} showFiller={showFiller} u={u} winter={season==='christmas'}/>}
      {textures.canopy && <LakeTrees species="forest" locations={textures.canopy} u={u} />}
      <ParkTrees file={file} terrain={terrain} u={u} landscaped={district?.landscaped ? district : undefined}
        excludeTree={streetExclusion} treeColors={palette.trees} maxTrees={smoothMode ? 620 : 950} />
      {cityId && districts[cityId] && <DistrictLandmarks file={file} cityId={cityId} u={u} terrain={terrain} season={season}/>}
      {cityId==='cn-nanjing' && <Qinhuai cityId={cityId} terrain={terrain} u={u} paused={reduced}/>}
      <CitySculptedLandmarks buildings={real} cityId={cityId} terrain={terrain} u={u} season={season} />
    </FoliageProvider>
    {!lightweight && <CityShadows {...shadowArea} u={u} compact={smoothMode} fill={showFiller}/>}
    {(file.water.length>0 || file.rivers.length>0 || terrain.sea) && <CityReflection anchor={shanghai?undefined:anchor} city={real} material={buildingMaterial} uniforms={mirror} u={u} compact={smoothMode}/>}
  </group>;
}

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  for (let i = 0; i < 14; i++) {
    const cx = 128 + (cityHash(i) - .5) * 120, cy = 140 + (cityHash(i + 4) - .5) * 60, r = 40 + cityHash(i + 8) * 50;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const CLOUD_WHITE = new THREE.Color('#ffffff');
const CLOUD_DUSK = new THREE.Color('#ffb08a');

export function Clouds({ u, radius, count }: { u: Light; radius: number; count: number }) {
  const group = useRef<THREE.Group>(null);
  const texture = useMemo(puffTexture, []);
  const material = useMemo(() => new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, fog: true, opacity: .9 }), [texture]);
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const below = i < count * .72; const a = cityHash(i * 3 + 1) * Math.PI * 2;
    const r = below ? radius * (.9 + cityHash(i * 5 + 2) * 2.6) : radius * (1.3 + cityHash(i * 7) * 1.6), S = radius / 225;
    return { position: [Math.cos(a) * r, (below ? -150 - cityHash(i * 11) * 160 : -50 + cityHash(i * 13) * 50) * S, Math.sin(a) * r] as [number, number, number], scale: (below ? 160 + cityHash(i * 17) * 180 : 90 + cityHash(i * 19) * 110) * S };
  }), [count, radius]);
  useEffect(() => () => { texture.dispose(); material.dispose(); }, [texture, material]);
  useFrame(() => {
    if (group.current) group.current.rotation.y = u.uTime.value * .004;
    // The island's sprite banks sit beyond the map edge. At street level
    // their fogged quads used to cut a horizontal line through the sky.
    const overhead = THREE.MathUtils.smoothstep(u.uFogNear.value / radius, .51, 1.85);
    material.opacity = (.34 + u.uDusk.value * .2) * overhead;
    if (group.current) group.current.visible = overhead > .001;
    material.color.copy(u.uAmbTop.value).lerp(CLOUD_WHITE, u.uDay.value * .75).lerp(CLOUD_DUSK, u.uDusk.value * .35).multiplyScalar(.75 + u.uDay.value * .45);
  });
  return <group ref={group}>{items.map((c, i) => <sprite key={i} material={material} position={c.position} scale={[c.scale, c.scale * .55, 1]} />)}</group>;
}

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

function Traffic({ file, terrain, u, count }: { file: CityFile; terrain: Terrain; u: Light; count: number }) {
  const routes = useMemo(() => trafficRoutes(file), [file]);
  const cars = useMemo(() => Array.from({ length: routes.length ? count : 0 }, (_, i) => ({ route: Math.floor(cityHash(i + 3) * routes.length), at: cityHash(i + 9), speed: 1.2 + cityHash(i + 5) * 1.6, lane: cityHash(i + 7) < .5 ? 1 : -1 })), [routes, count]);
  const geometry = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cars.length * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(cars.length * 3), 3)); return g; }, [cars]);
  const texture = useMemo(dotTexture, []);
  const lastNight = useRef(-1);
  useEffect(() => () => { geometry.dispose(); texture.dispose(); }, [geometry, texture]);
  const tmp = useMemo(() => new THREE.Vector2(), []);
  useFrame((_, delta) => {
    const pos = geometry.attributes.position as THREE.BufferAttribute, col = geometry.attributes.color as THREE.BufferAttribute;
    const night = u.uNight.value;
    const updateColor = Math.abs(night - lastNight.current) > .015;
    if (updateColor) lastNight.current = night;
    const bright = .35 + night * 2.6;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i], r = routes[car.route];
      car.at = (car.at + car.speed * delta * car.lane / r.total + 1) % 1;
      const dist = car.at * r.total; let k = 1; while (k < r.lengths.length - 1 && r.lengths[k] < dist) k++;
      const a = r.pts[k - 1], b = r.pts[k]; const t = (dist - r.lengths[k - 1]) / Math.max(1e-6, r.lengths[k] - r.lengths[k - 1]);
      tmp.copy(a).lerp(b, t); const dx = b.x - a.x, dz = b.y - a.y, len = Math.hypot(dx, dz) || 1; const off = r.width * .22 * car.lane;
      const px = tmp.x - dz / len * off, pz = tmp.y + dx / len * off;
      const river = u.uDistrict.value === 8 && onQinhuai(px, pz);
      pos.setXYZ(i, px, river ? -2 : terrain.at(px, pz) + .45, pz);
      if (updateColor) {
        if (car.lane > 0) col.setXYZ(i, 1.0 * bright, .92 * bright, .78 * bright);
        else col.setXYZ(i, 1.0 * bright, .18 * bright, .12 * bright);
      }
    }
    pos.needsUpdate = true;
    if (updateColor) col.needsUpdate = true;
  });
  return <points geometry={geometry}><pointsMaterial map={texture} vertexColors size={2.6} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
}

function AviationLights({ file, terrain }: { file: CityFile; terrain: Terrain }) {
  const tops = useMemo(() => file.buildings.filter(b => b.h > 150).map(b => { let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i]; z += b.p[i + 1]; } x /= n * 100; z /= n * 100; return new THREE.Vector3(x, terrain.at(x, z) + b.h / 10 + .6, z); }), [file, terrain]);
  const material = useRef<THREE.PointsMaterial>(null);
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(tops), [tops]);
  const texture = useMemo(dotTexture, []);
  // The point cloud receives these as props. R3F disposes the child
  // material, but the geometry and sprite remain owned by this component.
  useInsertionEffect(() => () => geometry.dispose(), [geometry]);
  useInsertionEffect(() => () => texture.dispose(), [texture]);
  useFrame(state => { if (material.current) material.current.opacity = .2 + .8 * (Math.sin(state.clock.elapsedTime * 3) > .3 ? 1 : 0); });
  return <points geometry={geometry}><pointsMaterial ref={material} map={texture} color={new THREE.Color(3, .25, .2)} size={4} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
}

type FlyGoal = {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  elapsed: number;
  lens?: { from:number; to:number };
  arc?: { from: THREE.Vector3; aim: THREE.Vector3; duration: number; height: number };
};

/** Keeps the view above the city: panning stays over the island and the camera never dips into the hills. */
export function CameraGuard({ terrain, radius, targetY, close = false, clearance }: { terrain: Terrain; radius: number; targetY: number; close?: boolean; clearance?: number }) {
  const controls = useThree(state => state.controls) as unknown as { target: THREE.Vector3 } | null;
  const camera = useThree(state => state.camera);
  useFrame(() => {
    if (!controls) return;
    const t = controls.target, r = Math.hypot(t.x, t.z), max = radius * (close ? .985 : .75);
    if (r > max) { const k = max / r; camera.position.x -= t.x * (1 - k); camera.position.z -= t.z * (1 - k); t.x *= k; t.z *= k; }
    const maxTargetY = Math.max(targetY + 42, terrain.at(t.x, t.z) + 46);
    if (t.y < targetY) { camera.position.y += targetY - t.y; t.y = targetY; }
    else if (t.y > maxTargetY) { camera.position.y += maxTargetY - t.y; t.y = maxTargetY; }
    const floor = terrain.at(camera.position.x, camera.position.z) + (clearance ?? (close ? 1.6 : 30));
    if (camera.position.y < floor) camera.position.y = floor;
  });
  return null;
}

// Preserve manual dolly and orbit on rotation. Only the optical framing changes.
function StreetLens({site,flyRef}:{site:number[];flyRef:RefObject<FlyGoal|null>}){
  const width=useThree(s=>s.size.width),height=useThree(s=>s.size.height);
  const camera=useThree(s=>s.camera);
  const aspect=width/Math.max(height,1);
  const previous=useRef(aspect);
  useEffect(()=>{
    if(previous.current===aspect||!(camera instanceof THREE.PerspectiveCamera))return;
    previous.current=aspect;
    const shot=streetView(site,aspect);
    if(flyRef.current){
      const target=flyRef.current.target;
      if(Math.abs(target.x-site[0])<.01&&Math.abs(target.z-site[2])<.01)
        flyRef.current.lens={from:camera.zoom,to:shot.zoom};
    }else {
      camera.zoom=shot.zoom;
      camera.updateProjectionMatrix();
    }
  },[width,height,aspect,camera,site,flyRef]);
  return null;
}

/** Smoothly animates camera & OrbitControls target to a clicked landmark, aborting immediately on user interaction. */
function CameraFlyTo({ flyRef, onDone }: { flyRef: RefObject<FlyGoal | null>; onDone: () => void }) {
  const controls = useThree(state => state.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const camera = useThree(state => state.camera);
  useFrame((_, delta) => {
    const goal = flyRef.current;
    if (!goal || !controls) return;
    goal.elapsed += Math.min(delta, .05);
    if (goal.lens && camera instanceof THREE.PerspectiveCamera) {
      const progress=THREE.MathUtils.smoothstep(goal.elapsed,0,goal.arc?.duration || (goal.arc ? .001 : .78));
      camera.zoom=THREE.MathUtils.lerp(goal.lens.from,goal.lens.to,progress);
      camera.updateProjectionMatrix();
    }
    if (goal.arc) {
      const { from, aim, duration, height } = goal.arc;
      const f = duration ? Math.min(1, goal.elapsed / duration) : 1;
      const k = f*f*(3-2*f);
      camera.position.lerpVectors(from,goal.pos,k);
      const arc = 4*k*(1-k)*height;
      camera.position.y += arc;
      camera.position.z += arc*1.18;
      controls.target.lerpVectors(aim,goal.target,k);
      controls.update();
      if (f === 1) { flyRef.current = null; onDone(); }
      return;
    }
    const k = 1 - Math.exp(-Math.min(delta, .05) * 4.8);
    camera.position.lerp(goal.pos, k);
    controls.target.lerp(goal.target, k);
    controls.update();
    if (goal.elapsed > 1.85 || (camera.position.distanceTo(goal.pos) < .8 && controls.target.distanceTo(goal.target) < .6)) {
      flyRef.current = null;
      onDone();
    }
  });
  return null;
}

export type LabelAnchors = { el: (HTMLElement | null)[] };

/** Projects label anchors to screen space each frame; caches element dimensions to avoid forced DOM layout thrashing. */
export function LabelProjector({ file, terrain, anchors, priority }: { file: Pick<CityFile, 'labels'>; terrain: Terrain; anchors: LabelAnchors; priority?: Set<number> }) {
  const { camera, size } = useThree();
  const scene = 'id' in file && typeof file.id === 'string' ? districts[file.id] : undefined;
  const hz = 'city' in file && file.city === '杭州';
  const points = useMemo(() => file.labels.map(l => {
    const tower = hz ? hangzhouShots.find(shot => shot.spire && shot.label === l.name) : undefined;
    if (tower?.spire) {
      const { x, z, spire } = tower;
      const ground=terrain.at(x,z);
      const foot=tower===hangzhouShots[0] ? new THREE.Vector3(x,ground,z) : null;
      return { position: new THREE.Vector3(x,ground+spire,z), aboveSpire: true, foot };
    }
    if (hz && l.name==='西湖') {
      const [x,,z]=westLakeView(1.28).target;
      return { position:new THREE.Vector3(x,6,z), aboveSpire:false };
    }
    // Bridge labels in the source can mark an approach, far from the span.
    const bridge=scene && scene.code>=29 && scene.code<=31;
    const point=scene && (scene.code<=4 || bridge) ? scene.labels[l.name]?.[0] : undefined;
    const position = point ? new THREE.Vector3(point[0],point[1]+(l.h ? l.h/20+5 : 6),point[2])
      : new THREE.Vector3(l.x/10,terrain.at(l.x/10,l.z/10)+(l.district ? 6 : l.h/10+8),l.z/10);
    return { position, aboveSpire: false };
  }),[file,terrain,scene,hz]);
  const order = useMemo(() => {
    const idxs = file.labels.map((_, i) => i);
    if (!priority?.size && !hz) return idxs;
    const rank=(i:number)=>points[i].foot ? 2 : priority?.has(i) ? 1 : 0;
    return idxs.sort((a, b) => rank(b)-rank(a));
  }, [file.labels, priority, points, hz]);
  const dims = useRef<{ w: number; h: number }[]>([]);
  const rail = useRef<DOMRect | undefined>(undefined);
  const last = useRef<{ x: number; y: number; vis: boolean }[]>([]);
  useEffect(() => {
    rail.current=hz ? document.querySelector('.city3d-rail')?.getBoundingClientRect() : undefined;
    dims.current = file.labels.map((_, i) => {
      const el = anchors.el[i];
      return { w: (el?.offsetWidth || 64) / 2 + 4, h: (el?.offsetHeight || 22) / 2 + 2 };
    });
    last.current = file.labels.map(() => ({ x: -9999, y: -9999, vis: false }));
  }, [file.labels, anchors, size.width, size.height, hz]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const placed: [number, number, number, number][] = [];
    for (const i of order) {
      const el = anchors.el[i]; if (!el) continue;
      const d = dims.current[i] || { w: 36, h: 13 };
      const anchor = points[i];
      v.copy(anchor.position).project(camera);
      const center = (v.x * .5 + .5) * size.width;
      const top = (-v.y * .5 + .5) * size.height;
      let x=center, y=top-(anchor.aboveSpire ? d.h + 5 : 0);
      const panel=rail.current;
      if (anchor.foot && panel && y+d.h>panel.top && y-d.h<panel.bottom
        && center+d.w>panel.left && center-d.w<panel.right) {
        y=panel.bottom+d.h+4;
        x=center-d.w-Math.max(20,y-top);
      }
      const inFrame = hz || scene
        ? x > d.w && x < size.width-d.w && y > d.h && y < size.height-d.h
        : Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      const visible = v.z < 1 && inFrame && !placed.some(([a, b, c, h]) => Math.abs(a - x) < c + d.w && Math.abs(b - y) < h + d.h);
      if (visible) placed.push([x, y, d.w, d.h]);
      // Keep labels behind Leifeng off the roof and the illuminated galleries.
      if (anchor.foot && v.z<1) {
        v.copy(anchor.foot).project(camera);
        const bottom=(.5-v.y*.5)*size.height;
        const height=bottom-top;
        if(v.z<1 && height>0) placed.push([center,bottom-height*.42,height*.25,height*.42]);
      }
      const prev = last.current[i];
      if (!prev || prev.vis !== visible) {
        el.style.opacity = visible ? '1' : '0';
        if (el.tagName === 'BUTTON') el.style.pointerEvents = visible ? 'auto' : 'none';
        if (prev) prev.vis = visible;
      }
      if (visible && (!prev || Math.abs(prev.x - x) > .45 || Math.abs(prev.y - y) > .45)) {
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (prev) { prev.x = x; prev.y = y; }
      }
    }
  });
  return null;
}

export function CityLabels({
  file, anchors, landmarks, onSelect,
}: {
  file: Pick<CityFile, 'labels'>; anchors: LabelAnchors; landmarks?: Set<number>; onSelect?: (index: number) => void;
}) {
  return <div className="city3d-labels" aria-hidden={!onSelect}>{file.labels.map((l, i) => {
    const isLandmark = landmarks ? landmarks.has(i) : !l.district;
    const baseCls = isLandmark ? 'city3d-label is-landmark' : l.district ? 'city3d-label is-district' : 'city3d-label';
    if (onSelect) {
      return <button
        key={l.name}
        type="button"
        ref={node => { anchors.el[i] = node; }}
        className={`${baseCls} is-clickable`}
        title={`飞近观赏 ${l.name}`}
        onClick={() => onSelect(i)}
      >{l.name}</button>;
    }
    return <span key={l.name} ref={node => { anchors.el[i] = node; }} className={baseCls}>{l.name}</span>;
  })}</div>;
}

export function lightSky(u:Light,bearing:readonly [number,number]) {
  const dusk = u.uDusk.value, day = u.uDay.value, night = u.uNight.value;
  const scenic = u.uDistrict.value || u.uHangzhou.value;
  const sun = u.uSunDir.value;
  if(scenic) {
    sun.set(bearing[0],u.uHangzhou.value ? .44 : .63,bearing[1]).normalize();
    u.uSunI.value=Math.max(u.uSunI.value,.68*dusk);
    u.uSunColor.value.setRGB(1.16,.984-.48*dusk,.86-.65*dusk);
  }
  const twilight = smooth(.11,.84,dusk);
  u.uTwilight.value=twilight;
  const altitude=(u.uHangzhou.value ? .028 : .041)+.41*day*(1.-dusk)+.046*night*(1.-dusk);
  u.uDiscDir.value.set(sun.x,0,sun.z).normalize();
  // The canal view sits close to the water. Keep sunset above the opposite skyline.
  u.uDiscDir.value.y=altitude+(u.uDistrict.value===40 ? .066*twilight : 0);
  u.uDiscDir.value.normalize();
  if(scenic){
    u.uFogColor.value.setRGB(.018+.352*day+.096*twilight,.035+.47*day+.049*twilight,.094+.57*day+.069*twilight);
    u.uHorizon.value.copy(u.uFogColor.value);
    u.uZenith.value.setRGB(.004+.078*day+.026*twilight,.009+.25*day+.035*twilight,.033+.57*day+.073*twilight);
  }
}

export function Atmosphere({ u, hour, S, cityId, hangzhou = false, reduced = false }: { u: Light; cityId?: string; hour: number; S: number; hangzhou?: boolean; reduced?: boolean }) {
  const { scene } = useThree();
  const bearing = useMemo(() => cityBearing(cityId), [cityId]);
  const site = cityId ? districts[cityId] : undefined;
  // A full-map light radius on a close camera can bleach several city blocks.
  const localReach = site && (site.lanternReach ?? Math.min(10,Math.max(4,site.site[2]*.67)));
  const fog = useMemo(() => { u.uFogNear.value = 1000 * S; u.uFogFar.value = 3600 * S; u.uLanternReach.value = 26 * S; return new THREE.Fog('#000', 1000 * S, 3600 * S); }, [u, S]);
  useEffect(() => { scene.fog = fog; return () => { scene.fog = null; }; }, [scene, fog]);
  const controls = useThree(state => state.controls) as unknown as {target:THREE.Vector3} | null;
  const riverSky = useMemo(() => ({ disc: new THREE.Vector3(), fog: new THREE.Color() }), []);
  useFrame(state => {
    applyHour(u, hour);
    if (!reduced) u.uTime.value = state.clock.elapsedTime;
    if (hangzhou) {
      const d = controls ? controls.target.distanceTo(state.camera.position) : 1800;
      const close = 1-THREE.MathUtils.smoothstep(d,115,870);
      u.uFogNear.value = THREE.MathUtils.lerp(1000*S,d*.92,close);
      u.uFogFar.value = THREE.MathUtils.lerp(3600*S,210+d*2.4,close);
      const lake = THREE.MathUtils.smoothstep(d,80,240) * (1-THREE.MathUtils.smoothstep(d,710,1520));
      u.uSunI.value += .56*u.uDusk.value;
      u.uFogNear.value = THREE.MathUtils.lerp(u.uFogNear.value,d*.97,lake);
      u.uFogFar.value = THREE.MathUtils.lerp(u.uFogFar.value,d+754,lake);
    }
    if (u.uDistrict.value) {
      const distance = controls?.target.distanceTo(state.camera.position) ?? 120;
      const canal = u.uDistrict.value===4, palace = u.uDistrict.value===3;
      const falloff = u.uDistrict.value===40 ? Math.min(332,41+Math.max(0,distance-24)*1.65)
        : canal ? 73 : palace ? 185 : u.uDistrict.value>=5 ? Math.min(332,62+distance*1.65) : 348;
      // At street scale a wish should light its immediate surroundings.
      // Recover the wider map-scale glow only when leaving the square.
      if (localReach) {
        u.uLanternReach.value = THREE.MathUtils.lerp(localReach, 26*S, THREE.MathUtils.smoothstep(distance,84,290));
      }
      const near = THREE.MathUtils.smoothstep(distance,410,1160);
      u.uFogNear.value = THREE.MathUtils.lerp(distance*.86, 1000*S, near);
      u.uFogFar.value = THREE.MathUtils.lerp(distance+falloff, 3600*S, near);
      const day=u.uDay.value, dusk=u.uDusk.value, night=u.uNight.value;
      u.uSunI.value=(1.-night)*(.91+.32*day);
      u.uLit.value=Math.max(night,.78*dusk);
    }
    lightSky(u,bearing);
    if (cityId === 'cn-nanjing') {
      // Hold a cool band of mist between the warm waterfront and the modern skyline.
      const distance = Math.hypot(state.camera.position.x-qinhuai.x,state.camera.position.y,state.camera.position.z-qinhuai.z);
      const riverside = 1 - THREE.MathUtils.smoothstep(distance,30,80);
      u.uFogFar.value = THREE.MathUtils.lerp(u.uFogFar.value,54,riverside);
      u.uFogNear.value = THREE.MathUtils.lerp(u.uFogNear.value,16,riverside);
      if (riverside > 0) {
        const day = u.uDay.value;
        const portrait = THREE.MathUtils.smoothstep(1 - state.size.width/state.size.height, 0, .52);
        // Trade the bright orange horizon for a short blue hour on the river.
        u.uTwilight.value *= 1 - .86 * riverside;
        u.uDusk.value *= 1 - .86 * riverside;
        u.uZenith.value.lerp(riverSky.fog.setRGB(.012+.084*day,.037+.24*day,.159+.53*day), riverside);
        u.uDiscDir.value.lerp(riverSky.disc.set(-.55+.284*portrait,.079+.004*portrait+.27*day,-.85).normalize(), riverside).normalize();
        u.uFogColor.value.lerp(riverSky.fog.setRGB(.073+.26*day+.62*u.uDusk.value,.085+.3*day+.12*u.uDusk.value,.191+.39*day), riverside);
        u.uHorizon.value.lerp(u.uFogColor.value, riverside);
      }
    }
    fog.color.copy(u.uFogColor.value);
  });
  return null;
}

/** Dynamically trims pixel ratio slightly during active orbiting/zooming, restoring crisp resolution on release. */
function InteractiveControls({
  target, minDistance, maxDistance, autoRotate, baseDpr, onResolution, onUserInteract, cameraRef, close, controlsRef, slow,
}: {
  target: [number, number, number]; maxDistance: number; autoRotate: boolean; baseDpr: number;
  onResolution?: (dpr: number) => void;
  slow?: boolean; close?: boolean; minDistance?: number;
  controlsRef?: React.RefObject<{ target: THREE.Vector3 } | null>;
  onUserInteract?: () => void; cameraRef?: RefObject<THREE.Camera | null>;
}) {
  const setDpr = useThree(state => state.setDpr);
  const camera = useThree(state => state.camera);
  const mobile = useMemo(() => onResolution ? new MobileResolution(baseDpr) : null, [onResolution, baseDpr]);
  useFrame((state, delta) => {
    const active=state.frameloop === 'always' && !document.hidden;
    if(active)sampleCityFrame(delta);
    if (!mobile) return;
    const next = mobile.sample(delta, active);
    if (next !== undefined) onResolution?.(next);
  });
  useEffect(() => { onResolution?.(baseDpr); }, [onResolution, baseDpr]);
  useEffect(() => {
    if (cameraRef) cameraRef.current = camera;
  }, [camera, cameraRef]);
  return (
    <OrbitControls
      ref={node => { if (controlsRef) controlsRef.current = node; }}
      makeDefault
      target={target}
      enableDamping
      dampingFactor={.08}
      screenSpacePanning={false}
      minDistance={minDistance ?? (close ? 5 : 60)}
      maxDistance={maxDistance}
      minPolarAngle={0}
      maxPolarAngle={Math.PI * (close ? .49 : .4)}
      autoRotate={autoRotate}
      autoRotateSpeed={slow ? .12 : .35}
      onStart={() => {
        onUserInteract?.();
        if (mobile) mobile.gesture(true);
        else if (baseDpr > 1) setDpr(1);
      }}
      onEnd={() => {
        if (mobile) mobile.gesture(false);
        else setDpr(baseDpr);
      }}
    />
  );
}

/** A public wish in this city, in release priority order. */
export type CityWish = { id: string; title: string; body: string; lanternColor?: LanternColor; supports: number; own?: boolean };
export type City3DQuality = 'smooth' | 'standard';
export type SceneCamera = (view: 'focus' | 'detail' | 'secondary' | 'plaque' | 'water' | 'bridge' | 'tea' | 'moment' | 'full') => void;
type RenderEvents = { onFrame: () => void; onFailure: () => void; onCreated?: () => void };

/** Confirm an actual draw of this city's building mesh. A separate global frame loop
 * can fire for another canvas, and some embedded views suppress pixel readback. */
function CityBuildings({ geometry, material, events, chooseRange, winterCity }: {
  winterCity?: string;
  chooseRange:THREE.Mesh['onBeforeRender'];
  geometry: THREE.BufferGeometry; material: THREE.ShaderMaterial; events?: RenderEvents;
}) {
  const submitted = useRef(false);
  const firstDraw = useRef<number | null>(null);
  const draws = useRef(0);
  const renderer = useThree(state => state.gl);
  useEffect(() => {
    if (!events) return;
    const canvas = renderer.domElement;
    const lost = () => events.onFailure();
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [renderer, events]);
  return <mesh layers-mask={castMask} geometry={geometry} material={geometry.userData.cells?[material]:material}
    onBeforeRender={chooseRange}
    onAfterRender={(_gl,_scene,camera) => {
    if(camera.layers.isEnabled(shadowLayer)) return;
    if (process.env.NODE_ENV === 'development' && ++draws.current === 30) {
      console.info('[city3d] 30 building frames drawn', { triangles: Math.min(geometry.drawRange.count,geometry.index?.count ?? 0) / 3 });
    }
    if (submitted.current || !events || !hasCityFrame(renderer.getContext(), renderer.info.render.calls)) return;
    // The building shell can arrive before the lazy district. Keep the matching
    // cover until both are in this render pass, bounded for slow connections.
    if (winterCity) {
      const now = performance.now();
      firstDraw.current ??= now;
      if (now - firstDraw.current < 1500 && !_scene.getObjectByName(winterDisplayName(winterCity))) return;
    }
    submitted.current = true;
    // Finish the current WebGL pass before React removes the poster.
    queueMicrotask(events.onFrame);
  }}/>;
}

export type CityFrame = {
  canvas: ReactElement<React.ComponentProps<typeof Canvas>>;
  failed: () => void;
  lightweight: boolean;
};
export type CanvasSlot = RefObject<((frame: CityFrame | null) => void) | null>;

// Fiber retains the initial callback list and the first Canvas children.
// Detach a tiny, model-free subscriber before mounting any city's meshes,
// otherwise those callbacks keep the first city's typed arrays for the trip.
function FirstSubscription({ready}: {ready:(value:boolean)=>void}){
  useFrame(()=>{});
  useEffect(()=>{ready(true);},[ready]);
  return null;
}

function TripCanvas(props:React.ComponentProps<typeof Canvas>){
  const [ready,setReady]=useState(false);
  if(ready)return <Canvas {...props}/>;
  return <Canvas gl={props.gl} dpr={props.dpr} camera={props.camera} frameloop="demand">
    <FirstSubscription ready={setReady}/>
  </Canvas>;
}

// R3F reuses its default camera when the renderer survives a change of city.
// Restore the new lens once, leaving all later user movement alone.
function ArrivalLens({view, far, ready, id, river, atStreet}: {
  id?:string; river:boolean; atStreet?:boolean;
  view:{position:number[];target:number[];zoom?:number}; far:number; ready?:()=>void;
}){
  const camera=useThree(state=>state.camera);
  const controls=useThree(state=>state.controls) as unknown as {target:THREE.Vector3; update:()=>void} | null;
  const aspect=useThree(state=>state.size.width / Math.max(1,state.size.height));
  const previous=useRef(aspect);
  useLayoutEffect(()=>{
    camera.position.fromArray(view.position);
    camera.lookAt(new THREE.Vector3().fromArray(view.target));
    camera.far=far;
    camera.zoom=view.zoom ?? 1;
    camera.updateProjectionMatrix();
    ready?.();
  },[camera,view,far,ready]);
  useLayoutEffect(()=>{
    const last=previous.current;
    previous.current=aspect;
    if(!controls || !id || last===aspect || atStreet)return;
    // Reframe only untouched openings. A drag, pinch, close-up or flight wins.
    const old=arrivalView(id,last,!river);
    if(camera.position.distanceToSquared(new THREE.Vector3(...old.position))>.01 ||
      controls.target.distanceToSquared(new THREE.Vector3(...old.target))>.01)return;
    const next=arrivalView(id,aspect,!river);
    camera.zoom=next.zoom;
    camera.position.fromArray(next.position);
    controls.target.fromArray(next.target);
    camera.updateProjectionMatrix();
    controls.update();
  },[aspect,camera,controls,id,river,atStreet]);
  return null;
}

export type City3DProps = {
  canvasSlot?: CanvasSlot;
  moment?: Moment;
  atStreet?: boolean;
  renderEvents?: RenderEvents;
  lightweight?: boolean;
  sceneCamera?: RefObject<SceneCamera | null>;
  cityId?: string;
  season?: 'christmas' | 'classic' | null;
  paused?: boolean;
  quality?: City3DQuality;
  prebuilt?: PrebuiltCityGeometry;
  file: CityFile; lanes?: Uint8Array; terrain: Terrain; hour: number; showFiller: boolean; autoRotate: boolean; showLabels: boolean;
  wishes: CityWish[]; showIllustrative: boolean; selectedId?: string | null; onPick?: (id: string) => void; tip?: RefObject<HTMLDivElement | null>;
};

export default function City3D({ canvasSlot, paused, cityId, moment, atStreet, season, renderEvents, lightweight = false, sceneCamera, quality = 'smooth', prebuilt, file, lanes, terrain, hour, showFiller, autoRotate, showLabels, wishes, showIllustrative, selectedId, onPick, tip }: City3DProps) {
  const effectiveCityId = cityId || (file.city === '上海' ? 'cn-shanghai' : file.city === '杭州' ? 'cn-hangzhou' : undefined);
  const site=streetSites[effectiveCityId ?? ''];
  const hz = effectiveCityId === 'cn-hangzhou';
  const district = districts[effectiveCityId ?? ''];
  const scenic = hz || !!district;
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => {
      const off = mq.matches || document.documentElement.dataset.reducedMotion === 'true';
      setReduced(off);
    };
    change();
    window.addEventListener('planet:motion',change);
    mq.addEventListener('change',change);
    return () => { mq.removeEventListener('change',change); window.removeEventListener('planet:motion',change); };
  },[]);
  const isShanghai = effectiveCityId === 'cn-shanghai';
  const [low] = useState(() => lightweight || deviceTier() === 'low');
  const smoothMode = low || quality === 'smooth';
  const usePost = !smoothMode;
  const u = useMemo(() => {
    const uniforms = makeUniforms();
    uniforms.uDistrict.value = district?.code ?? 0;
    uniforms.uHangzhou.value = hz ? 1 : 0;
    uniforms.uIsShanghai.value = isShanghai ? 1 : 0;
    uniforms.uToneMap.value = usePost ? 0 : 1;
    return uniforms;
  }, [isShanghai, hz, district]);
  useEffect(() => {
    if (scenic && !lightweight) return loadGrain(u);
  }, [scenic, lightweight, u]);
  useEffect(() => { u.uToneMap.value = usePost ? 0 : 1; }, [u, usePost]);
  // Fast ground texture sizing: 1024 px in smooth mode (~5x faster startup), 1536 px in standard mode.
  const textureSize = lightweight ? 768 : smoothMode ? 1024 : 1536;
  const baseDpr = useMemo(() => {
    const device = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (lightweight) return Math.min(device, 1);
    return smoothMode ? Math.min(device, 1.15) : Math.min(device, 1.4);
  }, [smoothMode, lightweight]);
  // Keep the Canvas prop in sync with the adaptive value. Otherwise a UI
  // rerender silently resets the renderer to the original pixel ratio.
  const [touch] = useState(() => typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const adaptive = touch && quality === 'smooth';
  const [mobileDpr, setMobileDpr] = useState(baseDpr);
  const dpr = adaptive ? Math.min(mobileDpr, baseDpr) : baseDpr;
  const palette = useMemo(() => resolveCityPalette(effectiveCityId), [effectiveCityId]);
  const exclude = useMemo(() => getSculptExclude(effectiveCityId), [effectiveCityId]);
  const analysis = useMemo(
    () => prebuilt?.analysis ?? analyzeCityScene(file, terrain, exclude),
    [prebuilt, file, terrain, exclude],
  );
  const anchors = useMemo<LabelAnchors>(() => ({ el: [] }), []);
  const real = useMemo(() => realWishes(wishes, file, terrain), [wishes, file, terrain]);
  const illustrative = useMemo(() => showIllustrative ? illustrativeWishes(file, terrain) : [], [showIllustrative, file, terrain]);
  // Portrait screens need more distance to fit the disc, and a lower target lifts it above the control panel.
  const S = file.radius / 10 / 225; // scene scale relative to the first, 2.25 km prototype
  const R = file.radius / 10;
  const [opening] = useState(() => {
    const aspect = window.innerWidth / window.innerHeight;
    if (effectiveCityId && (hz || district)) return arrivalView(effectiveCityId,aspect,season==='christmas');
    const k = (aspect < 1 ? Math.min(3, 1.3 / aspect) : 1) * S * .74;
    const tx = analysis.skylineCenter[0] * .58;
    const tz = analysis.skylineCenter[1] * .58;
    return {
      position: [tx + 340 * k, 240 * k, tz + 480 * k] as [number, number, number],
      target: [tx, (aspect < 1 ? -60 : 12) * S, tz] as [number, number, number],
    };
  });
  const [view]=useState(()=>atStreet&&site&&moment?streetView(site,window.innerWidth/window.innerHeight):opening);
  const flyRef = useRef<FlyGoal | null>(null);
  const cameraRef = useRef<THREE.Camera | null>(null);
  const [flying, setFlying] = useState(false);

  const controlsRef = useRef<{target:THREE.Vector3} | null>(null);
  const lens=(zoom=1)=>{
    const camera=cameraRef.current;
    return camera instanceof THREE.PerspectiveCamera && camera.zoom!==zoom ? {from:camera.zoom,to:zoom} : undefined;
  };
  const visit = (next: typeof view & {zoom?:number}, street=false) => {
    const pos = new THREE.Vector3(...next.position), target = new THREE.Vector3(...next.target);
    const from = cameraRef.current?.position.clone() ?? new THREE.Vector3(...view.position);
    const aim = controlsRef.current?.target.clone() ?? new THREE.Vector3(...view.target);
    const distance = aim.distanceTo(target);
    flyRef.current = { pos, target, lens:lens(next.zoom), elapsed: 0, arc: { from, aim, duration: reduced ? 0 : distance < 2 ? .85 : street ? 1.65 : effectiveCityId === 'cn-nanjing' && distance < 12 ? 1.35 : 2.8,
      height: Math.min(194,distance*.25) } };
    setFlying(true);
  };
  // The renderer is shared between visits. A season change needs a new
  // framing even though it reuses the same city, canvas and terrain.
  const previousSeason=useRef(season);
  useEffect(()=>{
    if (previousSeason.current===season) return;
    previousSeason.current=season;
    if (!scenic || !effectiveCityId) return;
    const camera=cameraRef.current;
    const aspect=camera instanceof THREE.PerspectiveCamera ? camera.aspect : window.innerWidth/window.innerHeight;
    visit(arrivalView(effectiveCityId,aspect,season==='christmas'));
  },[season,effectiveCityId,scenic]);
  useImperativeHandle(sceneCamera, () => (preset: Parameters<SceneCamera>[0]) => {
    if (!scenic) return;
    const camera = cameraRef.current;
    const aspect = camera instanceof THREE.PerspectiveCamera ? camera.aspect : window.innerWidth / window.innerHeight;
    if(preset==='moment' && site && moment){
      visit(streetView(site,aspect),true);
      return;
    }
    if (effectiveCityId === 'cn-nanjing' && preset === 'tea') {
      visit(teahouseView(aspect));
      return;
    }
    if (effectiveCityId === 'cn-nanjing' && preset === 'bridge') {
      visit(bridgeView(aspect));
      return;
    }
    if (effectiveCityId === 'cn-nanjing' && (preset === 'water' || preset === 'plaque')) {
      visit(preset==='plaque' ? riverView(aspect,true) : cityOpening(effectiveCityId,aspect,true));
      return;
    }
    if (preset === 'secondary' && district?.secondary) {
      visit(districtOpening(district.secondary,aspect));
      return;
    }
    const special = preset === 'plaque' ? district?.plaqueView : preset === 'water' ? district?.waterView : undefined;
    if (special) {
      visit(districtView(special,aspect));
      return;
    }
    if (preset === 'detail') {
      const shot = hz ? hangzhouView(0, terrain, aspect) : districtCloseUp(effectiveCityId ?? '', terrain.at, aspect);
      if (shot) { visit(shot); return; }
    }
    visit(preset === 'full' ? cityOverview(aspect) : landmarkView(effectiveCityId!,aspect,season==='christmas'));
  });

  const flyToLabel = (index: number) => {
    if (effectiveCityId === 'cn-nanjing' && file.labels[index]?.name === '夫子庙') {
      visit(cityOpening(effectiveCityId,window.innerWidth/window.innerHeight,true));
      return;
    }
    const l = file.labels[index];
    if (!l) return;
    const shot = district?.labels[l.name];
    if (district && shot === district.opening) {
      visit(landmarkView(effectiveCityId!,window.innerWidth/window.innerHeight,season==='christmas'));
      return;
    }
    if (shot) { visit(districtView(shot,window.innerWidth/window.innerHeight)); return; }
    if (hz) {
      const label = l.name === '杭州世纪中心' ? '杭州之门' : l.name;
      const i = hangzhouShots.findIndex(shot => shot.label === label);
      if (label === '西湖') { visit(arrivalView('cn-hangzhou',window.innerWidth/window.innerHeight,season==='christmas')); return; }
      if (i >= 0) { visit(hangzhouView(i,terrain,window.innerWidth/window.innerHeight)); return; }
    }
    let tx = l.x / 10, tz = l.z / 10;
    const maxR = R * (scenic ? .98 : .74);
    const distR = Math.hypot(tx, tz);
    if (distR > maxR) {
      const k = maxR / distR;
      tx *= k;
      tz *= k;
    }
    const groundY = terrain.at(tx, tz);
    const heightW = Math.min(48, Math.max(8, (l.h || 20) / 10));
    const ty = Math.max(view.target[1], groundY + (l.district ? 8 : Math.min(24, heightW * .42)));
    const cam = cameraRef.current;
    let dx = .64, dz = .77;
    if (cam) {
      const vx = cam.position.x - tx, vz = cam.position.z - tz;
      const len = Math.hypot(vx, vz);
      if (len > 4) { dx = vx / len; dz = vz / len; }
    }
    const distXZ = l.district
      ? Math.max(150, Math.min(240, 165 * S))
      : Math.max(82, Math.min(138, 86 + heightW * 1.1));
    const dy = l.district ? distXZ * .84 : Math.max(66, distXZ * .80);
    const px = tx + dx * distXZ;
    const pz = tz + dz * distXZ;
    const py = Math.max(ty + dy, terrain.at(px, pz) + 38);
    flyRef.current = {
      lens:lens(), pos: new THREE.Vector3(px, py, pz),
      target: new THREE.Vector3(tx, ty, tz),
      elapsed: 0,
    };
    setFlying(true);
  };

  const Surface=canvasSlot ? TripCanvas : Canvas;
  const canvas = <Surface frameloop={paused ? 'demand' : 'always'} onCreated={canvasSlot ? undefined : renderEvents?.onCreated} dpr={dpr} camera={{ position: view.position, zoom: "zoom" in view ? Number(view.zoom) : 1, fov: 38, near: scenic ? .22 : 2, far: 9000 * S }} gl={{ antialias: !low, powerPreference: lightweight ? 'default' : 'high-performance' }}>
    <Fragment key={effectiveCityId}>
    {(canvasSlot || effectiveCityId === 'cn-nanjing') && <ArrivalLens id={effectiveCityId} river={season!=='christmas'} atStreet={atStreet} view={view} far={9000*S} ready={canvasSlot ? renderEvents?.onCreated : undefined}/>}
    <Atmosphere u={u} cityId={effectiveCityId} hour={hour} S={S} hangzhou={hz} reduced={reduced} />
    <Sky u={u} scale={4200 * S} />
    <Island renderEvents={renderEvents} cityId={effectiveCityId} season={season} file={file} lanes={lanes} terrain={terrain} u={u} showFiller={showFiller} textureSize={textureSize} smoothMode={smoothMode} lightweight={lightweight} palette={palette} analysis={analysis} exclude={exclude} prebuilt={prebuilt} reduced={reduced} />
    {effectiveCityId && <LivingScene cityId={effectiveCityId} terrain={terrain} u={u} reduced={reduced}/>}
    {site && moment && <StreetMoment active={!!atStreet} reduced={reduced} site={site} scene={moment} u={u} opening={opening}/>}
    <Clouds u={u} radius={R} count={smoothMode ? 22 : 38} />
    {effectiveCityId !== 'gb-edinburgh' && <Traffic file={file} terrain={terrain} u={u} count={smoothMode ? 260 : 480} />}
    <AviationLights file={file} terrain={terrain} />
    <CityLanterns real={real} filler={illustrative} u={u} scale={5*S} pool={smoothMode ? 36 : 52} ceiling={110 * S}
      waterfront={effectiveCityId === 'cn-nanjing' && season !== 'christmas'} selectedId={selectedId} onPick={onPick} tip={tip} />
    <CameraGuard terrain={terrain} radius={R} targetY={scenic ? Math.min(0,view.target[1]) : view.target[1]} close={scenic} clearance={atStreet ? .34 : district?.waterView ? .78 : undefined} />
    {site && atStreet && <StreetLens site={site} flyRef={flyRef}/>}
    <CameraFlyTo flyRef={flyRef} onDone={() => setFlying(false)} />
    {showLabels && <LabelProjector file={file} terrain={terrain} anchors={anchors} priority={analysis.landmarkLabelIndices} />}
    <InteractiveControls minDistance={atStreet ? 1.48 : district?.plaqueView ? 2.35 : undefined} slow={!!district} close={scenic} controlsRef={controlsRef} target={view.target} maxDistance={2200 * S} autoRotate={autoRotate && !flying && !reduced} baseDpr={baseDpr} onResolution={adaptive ? setMobileDpr : undefined} cameraRef={cameraRef} onUserInteract={() => { if (flyRef.current) { flyRef.current = null; setFlying(false); } }} />
    {usePost && <EffectComposer multisampling={0}>
      <Bloom intensity={.95} luminanceThreshold={.82} luminanceSmoothing={.25} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={.32} darkness={.55} />
    </EffectComposer>}
    </Fragment>
  </Surface>;
  useLayoutEffect(()=>{
    if(canvasSlot && renderEvents)canvasSlot.current?.({canvas,failed:renderEvents.onFailure,lightweight});
  });
  useLayoutEffect(()=>{
    if(!canvasSlot)return;
    const render=canvasSlot.current;
    return ()=>render?.(null);
  },[canvasSlot]);
  return <>
  {!canvasSlot && canvas}
  {showLabels && <CityLabels file={file} anchors={anchors} landmarks={analysis.landmarkLabelIndices} onSelect={flyToLabel} />}
  </>;
}
