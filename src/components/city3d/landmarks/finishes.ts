import * as THREE from 'three';
import type {Light} from '../city-shaders';
import { cityTexture } from '@/lib/city3d-assets';
import { cityAuxUrl } from '@/lib/city-map-url';
import { generateLandmarkGrain, grainSize } from '@/lib/landmark-grain';

// Keep only the final 256 KiB CPU buffer across stops. Each scene still owns
// its GPU texture, and aborting an unfinished bake never poisons the next one.
let grain: Uint8Array | undefined;
async function localGrain(signal: AbortSignal) {
  return grain ??= await generateLandmarkGrain(signal);
}

// One mip chain for stone, timber, brushed metal and ceramic, shared across the entire visit.
export function loadGrain(u:Light, generate = localGrain) {
  const request=new AbortController();
  let texture:THREE.DataTexture | undefined;
  generate(request.signal)
    .catch(()=>request.signal.aborted ? undefined : cityTexture(cityAuxUrl('landmark-grain.bin'),request.signal))
    .then(data=>{
      if(!data || data.byteLength!==grainSize*grainSize*4 || request.signal.aborted)return;
      texture=new THREE.DataTexture(data,grainSize,grainSize);
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.magFilter=THREE.LinearFilter;
      texture.minFilter=THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps=true;
      texture.needsUpdate=true;
      u.uGrain.value=texture;
      u.uGrainReady.value=1;
    }).catch(()=>{ /* Geometry, lighting and trim also work without the optional map. */ });
  return ()=>{
    request.abort();
    u.uGrainReady.value=0;
    u.uGrain.value=null;
    texture?.dispose();
  };
}

export const finishesGLSL = /* glsl */`
uniform sampler2D uGrain;
uniform float uGrainReady;
vec4 grainAt(vec2 uv){
  return (texture2D(uGrain,uv)-.5)*uGrainReady;
}
// Fade unresolved features toward their area average at both oblique and distant views.
float edgeBand(float u,float halfWidth,float footprint){
  float aa=max(.005,.5*footprint);
  float band=1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(fract(u+.5)-.5));
  return mix(band,2.*halfWidth,smoothstep(.28,.96,footprint));
}
vec3 glazedCourses(vec3 color,vec2 tile,vec3 base,float grain,float sun){
  vec2 width=fwidth(tile);
  float cap=edgeBand(tile.x,.145,width.x);
  float seam=edgeBand(tile.y,.058,width.y);
  // The overlap throws a short shadow down the slope. Suppress subpixel lobes.
  float resolved=1.-smoothstep(.21,.95,max(width.x,width.y));
  float lip=edgeBand(tile.y-.098,.037,width.y);
  float flank=edgeBand(tile.x+.137,.064,width.x);
  float specular=edgeBand(tile.x-.061,.05,width.x);
  color*=.93+.46*cap-.53*seam+.58*grain+resolved*(.26*lip-.32*flank);
  color+=base*(specular*(.22+.44*sun)+.08*cap);
  return color;
}
// Bevel on opposing sides of dressed blocks. Measure derivatives before
// staggering rows, so there are no horizontal jumps across the vertical joints.
vec3 cutStone(vec2 grid,vec2 width,vec4 grain,vec2 halfJoint,float sun,float soot){
  vec2 edges=fract(grid+.5)-.5;
  float keep=1.-smoothstep(.24,1.05,max(width.x,width.y));
  vec2 cut=edges+vec2(grain.r,grain.a)*halfJoint*1.24;
  float mortar=max(edgeBand(cut.x,halfJoint.x,width.x),edgeBand(cut.y,halfJoint.y,width.y));
  vec2 rise=halfJoint*1.66;
  float top=edgeBand(cut.y+rise.y,halfJoint.y*.66,width.y);
  float side=edgeBand(cut.x-rise.x,halfJoint.x*.73,width.x);
  float under=edgeBand(cut.y-rise.y,halfJoint.y,width.y);
  float relief=(.18+.25*sun)*top+.15*side-.19*under;
  float block=h1(floor(grid))-.5;
  float mineral=.49*grain.r+.34*grain.a+keep*(.27*block+relief);
  vec3 tint=vec3(1.)+vec3(.068,.015,-.078)*(block*keep+grain.a);
  float runoff=smoothstep(.023,.27,grain.g+.47*grain.a)*soot;
  return tint*max(.22,1.+mineral-.43*mortar-.16*runoff);
}
float lattice(vec2 uv){
  vec2 f=fwidth(uv);
  float wood=max(edgeBand(uv.x,.053,f.x),edgeBand(uv.y,.058,f.y));
  float bevel=max(edgeBand(uv.x-.21,.023,f.x),edgeBand(uv.x+.21,.023,f.x));
  return max(wood,bevel*(1.-smoothstep(.14,.34,f.x)));
}
`;
