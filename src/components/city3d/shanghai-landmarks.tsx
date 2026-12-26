'use client';
import {windowGlassGLSL} from './window-glass';
import {castMask} from './city-shadows';
import { finishesGLSL } from './landmarks/finishes';
import { waterfrontMask } from './huangpu-reflection';
import { buildShanghaiSkyline } from './landmarks/shanghai-skyline';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from './city-shaders';
import type { Terrain } from './city-data';

/** Exact world coordinates (1 unit = 10 m) of Shanghai's sculpted hero landmarks. */
const SHANGHAI_HERO_SITES = [
  { x: 145.22, z: -153.56, r: 6.2 }, // Oriental Pearl Tower
  { x: 203.25, z: -83.29, r: 5.8 },  // Shanghai Tower
  { x: 218.99, z: -94.57, r: 5.8 },  // SWFC
  { x: 203.68, z: -102.25, r: 5.2 }, // Jin Mao Tower
] as const;

/** Suppress crude flat OSM extrusions right underneath sculpted hero towers so silhouettes stay crisp. */
export function shanghaiBuildingExclude(cx: number, cz: number, heightWorld: number): boolean {
  if (heightWorld < 4) return false; // keep low podium/courtyard context outside immediate core
  for (const s of SHANGHAI_HERO_SITES) {
    if (Math.hypot(cx - s.x, cz - s.z) < s.r) return true;
  }
  return false;
}

const landmarkVertex = /* glsl */`
varying vec3 vN; varying vec3 vW; varying float vDist; varying float vLocalY;
void main() {
  vLocalY = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const landmarkFragment = /* glsl */`
${commonUniformsGLSL}
uniform vec3 uBaseColor;
uniform vec3 uNightGlow;
uniform float uGlowStrength;
uniform float uStripeFreq;
uniform float uMetallic;
varying vec3 vN; varying vec3 vW; varying float vDist; varying float vLocalY;
void main() {
  vec3 n = normalize(vN);
  vec3 view = normalize(cameraPosition - vW);
  float sun = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  float fres = pow(1.0 - max(dot(view, n), 0.0), 3.0);
  // Subtle metallic/glass sky reflection by day & twilight.
  vec3 skyRefl = mix(uHorizon, uZenith, clamp(n.y * .5 + .5, 0.0, 1.0));
  vec3 col = uBaseColor * (amb * 1.05 + uSunColor * sun * uSunI * 1.15);
  col = mix(col, skyRefl * (.65 + .55 * uDay), fres * uMetallic * (.35 + .45 * uDay));
  // Crisp sun specular on curved glass / spheres.
  vec3 halfVec = normalize(uSunDir + view);
  col += uSunColor * pow(max(dot(n, halfVec), 0.0), 42.0) * uSunI * uMetallic * .85;
  // Architectural night facade lighting & subtle horizontal floor-band shimmer.
  float band = uStripeFreq > 0.0 ? (.55 + .45 * smoothstep(.2, .85, sin(vLocalY * uStripeFreq))) : 1.0;
  float rim = pow(1.0 - max(dot(view, n), 0.0), 2.0);
  vec2 wall = vec2(dot(vW.xz,vec2(.712,.824)),vW.y)*vec2(4.14,2.64);
  float lit = step(.57,h1(floor(wall)))*step(.21,fract(wall.y))*step(.18,fract(wall.x));
  col += uNightGlow * uGlowStrength * band * uLit * (.35 + .62 * rim);
  if (uStripeFreq>.1) col += mix(vec3(1.,.61,.32),uNightGlow,.61)*lit*uLit*.66;
  col += uBaseColor * lanternLight(vW, n) * (.25 + 1.1 * uNight);
  col = cityAir(col,vW,vDist);
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

function useLandmarkMaterial(
  u: Light,
  baseHex: string,
  glowHex: string,
  glowStrength: number,
  stripeFreq = 0,
  metallic = 0.45,
) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: landmarkVertex,
    fragmentShader: landmarkFragment,
    uniforms: {
      ...u,
      uBaseColor: { value: new THREE.Color(baseHex) },
      uNightGlow: { value: new THREE.Color(glowHex) },
      uGlowStrength: { value: glowStrength },
      uStripeFreq: { value: stripeFreq },
      uMetallic: { value: metallic },
    },
  }), [u, baseHex, glowHex, glowStrength, stripeFreq, metallic]);
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

export function skylineMaterial(u:Light) {
  return new THREE.ShaderMaterial({
    uniforms:u, side:THREE.DoubleSide,
    vertexShader:`
      attribute vec4 ink;
      varying vec3 p;
      varying vec4 paint;
      void main(){
        p=position;
        paint=vec4(pow(ink.rgb/255.,vec3(2.2)),ink.w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${commonUniformsGLSL}
      ${finishesGLSL}
      ${windowGlassGLSL}
      varying vec3 p;
      varying vec4 paint;
      void main(){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 v=normalize(cameraPosition-p);
        float k=floor(paint.a+.5);
        float dist=length(cameraPosition-p);
        float rim=pow(1.-clamp(dot(v,n),0.,1.),2.);
        float sun=max(0.,dot(n,uSunDir))*uSunI;
        vec3 base=paint.rgb;
        vec3 sky=mix(uHorizon,uZenith,smoothstep(-.18,.45,reflect(-v,n).y));
        float spec=pow(max(0.,dot(n,normalize(uSunDir+v))),40.)*uSunI;
        float late=max(uNight,.89*uDusk);
        vec3 col=base*(vec3(.24,.29,.38)+uSunColor*sun*.94)+sky*rim+spec*.8;
        vec3 warm=vec3(1.,.53,.19);
        vec2 facade=vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
        vec4 grain=grainAt(facade*.47);
        if(k==1. || k==5. || k==6.) {
          bool amber=k==5.;
          bool gallery=k==6.;
          vec3 glow=amber?warm:vec3(.175,.56,1.);
          vec3 reflection=reflect(-v,n);
          float sheen=.5+.5*sin(7.*reflection.x+3.8*reflection.z+.023*p.y);
          vec2 xz=p.xz-vec2(203.25,-83.29);
          bool twist=length(xz)<7.;
          float axis=abs(n.x)>.68?p.z:p.x;
          if(twist) axis=4.3*(atan(xz.y,xz.x)-p.y*.03314);
          vec2 g=vec2(axis*(gallery?3.8:2.18),p.y*(gallery?2.95:2.09));
          vec2 cell=floor(g);
          vec2 fw=max(fwidth(g),vec2(.001));
          float cluster=h1(vec2(floor(cell.x/3.),cell.y));
          float row=h1(vec2(cell.y,8.76));
          float lit=smoothstep(.41,.71,.61*cluster+.31*row+.08*h1(cell+13.));
          float farView=smoothstep(.23,.88,max(fw.x,fw.y));
          float floors=.63+.37*smoothstep(-.7,.62,sin(p.y*1.66));
          vec3 metal=base*(.168+.39*sun)+sky*.095+spec*.19;
          vec3 image=windowSky(reflection,rim,clamp(p.y/55.,0.,1.),.29,late);
          image=image*vec3(.67,.86,1.)+glow*(.021+.104*pow(sheen,4.));
          vec3 bulb=mix(vec3(.56,.804,1.),vec3(1.,.64,.32),smoothstep(.48,.94,row));
          float power=mix(lit,.34,farView)*late*floors*(gallery?1.88:1.26);
          col=glazedBay(g,fw,roomRay(p,g,v,n),vec2(.038,.086),metal,image,bulb,power,cluster,1.,late);
          col*=1.+.20*grain.b;
          col+=glow*pow(sheen,12.)*(.059+.125*rim)+spec*.34;
          col+=glow*late*(amber?.13:.087)*smoothstep(.87,.97,fract(p.y*.165))*(1.-farView);
          col*=.61+.39*smoothstep(0.,12.,p.y);
          if(twist) col+=glow*.32*late*exp(-abs(p.y-58.)*.72);
          if(gallery) col+=vec3(.21,.015,.042)*late;
        }else if(k==2.){
          vec2 q=p.xz-vec2(145.22,-153.56);
          vec2 g=vec2(atan(q.y,q.x)*9.55,p.y*2.85);
          float diagonal=abs(fract(g.x+g.y)-.5);
          float lattice=1.-smoothstep(.025,.13,min(diagonal,abs(fract(g.x-g.y)-.5)));
          float fade=1.-smoothstep(.28,1.25,max(fwidth(g.x),fwidth(g.y)));
          float wave=.5+.5*cos(g.x*.52+p.y*.82-uTime*.62);
          float tile=h1(floor(vec2(g.x+g.y,g.x-g.y)));
          col=base*(.19+.59*sun+.29*grain.a+.19*tile)+sky*rim*.63+spec;
          col+=mix(vec3(.97,.035,.073),vec3(.68,.048,.31),wave)*late*(.23+.4*rim)*(.52+.61*tile);
          col+=vec3(1.,.52,.46)*mix(.16,lattice,fade)*(.083+.27*late);
        }else if(k==3.) {
          col+=base*(.12+late*(1.3+.4*rim));
        }else if(k==4.) {
          col+=base*(.25+2.4*pow(.5+.5*cos(uTime*3.1),5.));
        }
        gl_FragColor=vec4(finishColor(cityAir(col,p,dist)),1.);
      }`,
  });
}

function Skyline({terrain,u,buildings}:{terrain:Terrain;u:Light;buildings?:THREE.BufferGeometry}) {
  const geometry=useMemo(()=>buildShanghaiSkyline(terrain,buildings),[terrain,buildings]);
  useEffect(()=>{u.uShadowReady.value=0;},[u,geometry]);
  const material=useMemo(()=>skylineMaterial(u),[u]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>material.dispose(),[material]);
  return <mesh layers-mask={waterfrontMask|castMask} geometry={geometry} material={material}/>;
}

function strutTransform(a: [number, number, number], b: [number, number, number]) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return { position: [mid.x, mid.y, mid.z] as [number, number, number], quaternion: quat, length: len };
}

/** Cable-stayed Nanpu Bridge & Rainbow Steel Arch Lupu Bridge spanning the Huangpu River. */
function HuangpuBridges({ u, terrain }: { u: Light; terrain: Terrain }) {
  const steelMat = useLandmarkMaterial(u, '#c8cfd9', '#ffd496', 0.88, 0, 0.55);
  const deckMat = useLandmarkMaterial(u, '#6e737c', '#ffbc6b', 0.65, 0, 0.25);
  const cableMat = useLandmarkMaterial(u, '#dce4ee', '#ffe2b0', 1.05, 0, 0.5);
  const archMat = useLandmarkMaterial(u, '#d4dde8', '#8ad2ff', 1.25, 0, 0.65);

  // Nanpu Bridge span across Huangpu River
  const nanpuA: [number, number] = [164, 187];
  const nanpuB: [number, number] = [212, 238];
  const nanpuCenter: [number, number] = [(nanpuA[0] + nanpuB[0]) / 2, (nanpuA[1] + nanpuB[1]) / 2];
  const nanpuLen = Math.hypot(nanpuB[0] - nanpuA[0], nanpuB[1] - nanpuA[1]);
  const nanpuYaw = Math.atan2(nanpuB[0] - nanpuA[0], nanpuB[1] - nanpuA[1]);
  const nanpuY = Math.max(terrain.at(nanpuA[0], nanpuA[1]), terrain.at(nanpuB[0], nanpuB[1]));

  const nanpuCables = useMemo(() => {
    const out: ReturnType<typeof strutTransform>[] = [];
    const pylonZ = nanpuLen * 0.28;
    for (const sign of [-1, 1]) {
      const pz = sign * pylonZ;
      for (const side of [-1.25, 1.25]) {
        for (let i = 1; i <= 5; i++) {
          const t = i / 5;
          const anchorTop = 14.5 - t * 3.8;
          const spanOff = t * nanpuLen * 0.24;
          out.push(strutTransform([side, anchorTop, pz], [side, 4.4, pz - sign * spanOff]));
          out.push(strutTransform([side, anchorTop, pz], [side, 4.4, pz + sign * spanOff * 0.8]));
        }
      }
    }
    return out;
  }, [nanpuLen]);

  // Lupu Bridge rainbow arch span from real OSM coordinates (-46.7, 372.8) -> (-22.7, 442.8)
  const lupuA: [number, number] = [-46.7, 372.8];
  const lupuB: [number, number] = [-22.7, 442.8];
  const lupuCenter: [number, number] = [(lupuA[0] + lupuB[0]) / 2, (lupuA[1] + lupuB[1]) / 2];
  const lupuLen = Math.hypot(lupuB[0] - lupuA[0], lupuB[1] - lupuA[1]);
  const lupuYaw = Math.atan2(lupuB[0] - lupuA[0], lupuB[1] - lupuA[1]);
  const lupuY = Math.max(terrain.at(lupuA[0], lupuA[1]), terrain.at(lupuB[0], lupuB[1]));

  const lupuArchGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const half = lupuLen * 0.38;
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * 2 - 1;
      const z = t * half;
      const y = 4.2 + (1 - t * t) * 10.2;
      pts.push(new THREE.Vector3(0, y, z));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.36, 8, false);
  }, [lupuLen]);
  useEffect(() => () => lupuArchGeo.dispose(), [lupuArchGeo]);

  return (
    <>
      {/* Nanpu Bridge (Cable-stayed twin H-pylons) */}
      <group position={[nanpuCenter[0], nanpuY, nanpuCenter[1]]} rotation={[0, nanpuYaw, 0]}>
        <mesh position={[0, 4.2, 0]} material={deckMat}><boxGeometry args={[2.8, 0.45, nanpuLen * 1.15]} /></mesh>
        {[-1, 1].map(sign => {
          const pz = sign * nanpuLen * 0.28;
          return (
            <group key={sign} position={[0, 0, pz]}>
              <mesh position={[-1.25, 7.8, 0]} material={steelMat}><boxGeometry args={[0.52, 15.6, 0.72]} /></mesh>
              <mesh position={[1.25, 7.8, 0]} material={steelMat}><boxGeometry args={[0.52, 15.6, 0.72]} /></mesh>
              <mesh position={[0, 14.8, 0]} material={steelMat}><boxGeometry args={[2.9, 0.55, 0.62]} /></mesh>
              <mesh position={[0, 9.5, 0]} material={steelMat}><boxGeometry args={[2.8, 0.45, 0.55]} /></mesh>
            </group>
          );
        })}
        {nanpuCables.map((c, idx) => (
          <mesh key={idx} position={c.position} quaternion={c.quaternion} material={cableMat}>
            <cylinderGeometry args={[0.045, 0.045, c.length, 4]} />
          </mesh>
        ))}
      </group>

      {/* Lupu Bridge (Graceful rainbow steel arch) */}
      <group position={[lupuCenter[0], lupuY, lupuCenter[1]]} rotation={[0, lupuYaw, 0]}>
        <mesh position={[0, 4.2, 0]} material={deckMat}><boxGeometry args={[2.8, 0.45, lupuLen * 1.05]} /></mesh>
        <mesh position={[-1.3, 0, 0]} geometry={lupuArchGeo} material={archMat} />
        <mesh position={[1.3, 0, 0]} geometry={lupuArchGeo} material={archMat} />
        {/* Vertical suspender hangers */}
        {[-0.26, -0.17, -0.08, 0, 0.08, 0.17, 0.26].map((frac, i) => {
          const z = frac * lupuLen;
          const t = frac / 0.38;
          const topY = 4.2 + (1 - t * t) * 10.2;
          const h = Math.max(0.5, topY - 4.2);
          return (
            <group key={i} position={[0, 4.2 + h / 2, z]}>
              <mesh position={[-1.3, 0, 0]} material={cableMat}><cylinderGeometry args={[0.04, 0.04, h, 4]} /></mesh>
              <mesh position={[1.3, 0, 0]} material={cableMat}><cylinderGeometry args={[0.04, 0.04, h, 4]} /></mesh>
            </group>
          );
        })}
      </group>
    </>
  );
}

/** Sculpted Shanghai hero showcase: Oriental Pearl, Lujiazui Trio, and Huangpu Bridges (lazy-loaded). */
export default function ShanghaiLandmarks({ terrain, u, buildings }: { terrain: Terrain; u: Light; buildings?:THREE.BufferGeometry }) {
  return (
    <group>
      <Skyline u={u} buildings={buildings} terrain={terrain} />
      <HuangpuBridges u={u} terrain={terrain} />
    </group>
  );
}
