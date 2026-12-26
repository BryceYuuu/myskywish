'use client';
import { useEffect, useMemo, useState, type RefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { deviceTier } from '@/lib/device-tier';
import { LANTERN_COLOR_IDS, type LanternColor } from '@/lib/lantern-colors';
import { cityHash, type CityFile, type Terrain } from './city-data';
import CityLanterns, { type SkyWish } from './city-lanterns';
import { Atmosphere, CameraGuard, CityLabels, Clouds, LabelProjector, Sky, commonUniformsGLSL, makeUniforms, rockFragment, rockVertex, type LabelAnchors, type Light } from './city-3d';

/** A country island file from scripts/build-country-3d.mjs. Coordinates are world units x10. */
export type CountryFile = {
  id: string; name: string; kind: 'country'; center: [number, number]; unitKm: number; half: number;
  land: number[][][]; lights: number[]; labels: CityFile['labels']; dem: { src: string; grid: number; maxH: number };
};

const PEAK = 75; // world height of the country's highest point; real heights are scaled linearly to it

/**
 * Terrain and land mask on the DEM grid: heights only on land, and each land cell's distance to the
 * coast, which shapes the hanging rock underneath (deep under broad land, thin under narrow islands).
 */
function countryTerrain(file: CountryFile, buffer: ArrayBuffer) {
  const G = file.dem.grid, H = file.half, raw = new Uint16Array(buffer);
  const c = document.createElement('canvas'); c.width = c.height = G;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  const px = (v: number) => (v / 10 / H * .5 + .5) * (G - 1) + .5;
  x.fillStyle = '#fff'; x.beginPath();
  for (const polygon of file.land) for (const ring of polygon) { for (let i = 0; i < ring.length; i += 2) { if (i) x.lineTo(px(ring[i]), px(ring[i + 1])); else x.moveTo(px(ring[i]), px(ring[i + 1])); } x.closePath(); }
  x.fill('evenodd');
  const pixels = x.getImageData(0, 0, G, G).data;
  const land = new Uint8Array(G * G); for (let i = 0; i < land.length; i++) land[i] = pixels[i * 4 + 3] > 127 ? 1 : 0;
  // Chamfer distance (in cells) from the coast, for land cells.
  const dist = new Float32Array(G * G).fill(1e9);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = j * G + i; if (!land[k]) dist[k] = 0; else if (i === 0 || j === 0 || i === G - 1 || j === G - 1) dist[k] = 1; }
  const pass = (forward: boolean) => {
    for (let jj = 0; jj < G; jj++) for (let ii = 0; ii < G; ii++) {
      const i = forward ? ii : G - 1 - ii, j = forward ? jj : G - 1 - jj, k = j * G + i; if (!land[k]) continue;
      const s = forward ? -1 : 1;
      const n = [[i + s, j, 1], [i, j + s, 1], [i + s, j + s, 1.414], [i - s, j + s, 1.414]] as const;
      for (const [a, b, w] of n) if (a >= 0 && b >= 0 && a < G && b < G) dist[k] = Math.min(dist[k], dist[b * G + a] + w);
    }
  };
  pass(true); pass(false);
  let maxDist = 1; for (let i = 0; i < dist.length; i++) if (land[i]) maxDist = Math.max(maxDist, dist[i]);
  const height = new Float32Array(G * G);
  for (let i = 0; i < height.length; i++) height[i] = land[i] ? Math.pow(raw[i] / 10 / Math.max(1, file.dem.maxH), .9) * PEAK : 0;
  const scale = (G - 1) / (2 * H);
  const terrain: Terrain = { at(wx, wz) {
    const gx = Math.min(G - 1.001, Math.max(0, (wx + H) * scale)), gz = Math.min(G - 1.001, Math.max(0, (wz + H) * scale));
    const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * G + i;
    return (height[k] * (1 - fx) + height[k + 1] * fx) * (1 - fz) + (height[k + G] * (1 - fx) + height[k + G + 1] * fx) * fz;
  } };
  return { G, H, land, dist, maxDist, height, raw, terrain };
}
type CountryGrid = ReturnType<typeof countryTerrain>;

/** Land surface and the rock under it share the land vertices; they meet at the coastline (height 0). */
function countryGeometries(grid: CountryGrid) {
  const { G, H, land, dist, maxDist, height, raw } = grid;
  const index = new Int32Array(G * G).fill(-1), top: number[] = [], bottom: number[] = [], uv: number[] = [], elev: number[] = [], colors: number[] = [];
  const coast = (i: number, j: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !land[(j + b) * G + i + a]);
  const rock = new THREE.Color('#7a6e60'), deep = new THREE.Color('#3c3842'), moss = new THREE.Color('#5d7048');
  const depthMax = 340;
  for (let j = 1; j < G - 1; j++) for (let i = 1; i < G - 1; i++) {
    const k = j * G + i; if (!land[k]) continue;
    index[k] = top.length / 3;
    const x = -H + i / (G - 1) * 2 * H, z = -H + j / (G - 1) * 2 * H, edge = coast(i, j);
    top.push(x, edge ? 0 : height[k], z); uv.push(i / (G - 1), 1 - j / (G - 1)); elev.push(edge ? 0 : raw[k] / 10);
    // Depth grows smoothly away from the coast (in cells, so narrow islands stay thin) with gentle, smooth lumps.
    const t = Math.min(1, dist[k] / maxDist), n = cityHash(k * .37);
    const lumps = .8 + .2 * Math.sin(i * .09 + 1.3) * Math.cos(j * .07) + .1 * Math.sin(i * .23 - j * .19);
    const d = edge ? 0 : depthMax * Math.pow(1 - Math.exp(-dist[k] / 18), 1.5) * lumps;
    bottom.push(x, -d, z);
    const c = rock.clone().lerp(deep, Math.pow(t, .7)).lerp(moss, t < .08 ? .4 : 0).multiplyScalar(.85 + .3 * n);
    colors.push(c.r, c.g, c.b);
  }
  const tris: number[] = [];
  for (let j = 1; j < G - 2; j++) for (let i = 1; i < G - 2; i++) {
    const a = index[j * G + i], b = index[j * G + i + 1], c = index[(j + 1) * G + i], d = index[(j + 1) * G + i + 1];
    if (a >= 0 && b >= 0 && c >= 0) tris.push(a, c, b);
    if (b >= 0 && c >= 0 && d >= 0) tris.push(b, c, d);
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); surface.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  surface.setAttribute('aElev', new THREE.Float32BufferAttribute(elev, 1)); surface.setIndex(tris); surface.computeVertexNormals();
  const under = new THREE.BufferGeometry();
  under.setAttribute('position', new THREE.Float32BufferAttribute(bottom, 3)); under.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const flipped: number[] = []; for (let t = 0; t < tris.length; t += 3) flipped.push(tris[t], tris[t + 2], tris[t + 1]);
  under.setIndex(flipped); under.computeVertexNormals();
  return { surface, under };
}

/** Night lights: a glow per Natural Earth city sized by population, speckled sprawl, and scattered towns on lowland. */
function lightsTexture(file: CountryFile, grid: CountryGrid, size: number) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true })!;
  const H = file.half, px = (v: number) => (v / 10 / H * .5 + .5) * size, perKm = size / (2 * H * file.unitKm);
  x.globalCompositeOperation = 'lighter';
  const glow = (cx: number, cy: number, r: number, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(255,214,150,${a})`); g.addColorStop(.4, `rgba(255,170,90,${a * .45})`); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  for (let i = 0; i < file.lights.length; i += 3) {
    const cx = px(file.lights[i]), cy = px(file.lights[i + 1]), pop = file.lights[i + 2], r = Math.max(2, Math.sqrt(pop) * .4 * perKm);
    glow(cx, cy, r * .6, .45);
    const dots = Math.min(700, 6 + Math.sqrt(pop) * 3);
    for (let d = 0; d < dots; d++) { const a = cityHash(i * 7.1 + d) * Math.PI * 2, rr = r * 1.7 * Math.sqrt(-Math.log(1 - cityHash(i * 3.3 + d * 1.7) * .98)) * .6; glow(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.2 + cityHash(d + i) * 2, .4); }
  }
  // Small towns: random land cells weighted towards low ground.
  const { G, land, raw } = grid;
  for (let n = 0, tries = 0; n < 2600 && tries < 60000; tries++) {
    const k = Math.floor(cityHash(tries * 1.91 + .3) * G * G); if (!land[k] || raw[k] / 10 > 400 || cityHash(tries * 2.7) < raw[k] / 10 / 400) continue;
    const i = k % G, j = Math.floor(k / G); glow((i + .5) / G * size, (j + .5) / G * size, 1.2 + cityHash(tries) * 2, .35); n++;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const surfaceVertex = /* glsl */`
attribute float aElev; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist; varying float vElev;
void main(){ vUv = uv; vN = normal; vElev = aElev; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const surfaceFragment = /* glsl */`
${commonUniformsGLSL}
uniform sampler2D uLights; uniform float uSnow;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist; varying float vElev;
void main(){
  vec3 gn = normalize(vN); float slope = 1.0 - gn.y;
  float n1 = noise(vW.xz * .08), n2 = noise(vW.xz * .5);
  // Land cover by elevation: farmland and towns, forest, alpine rock, snow.
  vec3 low = mix(vec3(.40, .50, .29), vec3(.52, .55, .34), n1);
  vec3 forest = mix(vec3(.20, .32, .19), vec3(.28, .38, .23), n2);
  vec3 alpine = mix(vec3(.46, .43, .38), vec3(.58, .55, .50), n2);
  float f = smoothstep(60.0, 450.0, vElev + n1 * 120.0), a = smoothstep(1500.0, 2300.0, vElev + n2 * 200.0), s = smoothstep(uSnow - 250.0, uSnow + 150.0, vElev + n2 * 220.0);
  vec3 albedo = mix(mix(mix(low, forest, f), alpine, a), vec3(.94, .95, .97), s * (1.0 - slope * 1.2));
  vec4 lights = texture2D(uLights, vUv);
  albedo = mix(albedo, vec3(.62, .60, .58), clamp(lights.r * .55, 0.0, .5)); // towns read grey by day
  albedo = mix(albedo, vec3(.74, .70, .54), (1.0 - smoothstep(0.0, 12.0, vElev)) * .25);  // coastal lowland
  vec3 col = albedo * (mix(uAmbBottom, uAmbTop, gn.y) * .85 * (1.0 - slope * 1.6) + uSunColor * max(dot(gn, uSunDir), 0.0) * uSunI);
  vec3 moon = normalize(vec3(-uSunDir.x, abs(uSunDir.y) * .8 + .25, -uSunDir.z));
  col += albedo * vec3(.05, .065, .12) * max(dot(gn, moon), 0.0) * uNight;
  col += lights.rgb * uNight * 1.15;
  col += albedo * lanternLight(vW, gn) * (.2 + 1.2 * uNight);
  col = mix(col, uFogColor, fogAmount(vDist));
  gl_FragColor = vec4(col, 1.0);
}`;

function CountryIsland({ grid, file, u, textureSize }: { grid: CountryGrid; file: CountryFile; u: Light; textureSize: number }) {
  const { surface, under } = useMemo(() => countryGeometries(grid), [grid]);
  const lights = useMemo(() => lightsTexture(file, grid, textureSize), [file, grid, textureSize]);
  const surfaceMaterial = useMemo(() => new THREE.ShaderMaterial({ vertexShader: surfaceVertex, fragmentShader: surfaceFragment,
    uniforms: { ...u, uLights: { value: lights }, uSnow: { value: Math.min(2900, file.dem.maxH * .72) } } }), [u, lights, file]);
  const rockMaterial = useMemo(() => new THREE.ShaderMaterial({ vertexShader: rockVertex, fragmentShader: rockFragment, uniforms: u }), [u]);
  useEffect(() => () => { surface.dispose(); under.dispose(); lights.dispose(); surfaceMaterial.dispose(); rockMaterial.dispose(); }, [surface, under, lights, surfaceMaterial, rockMaterial]);
  return <group><mesh geometry={surface} material={surfaceMaterial} /><mesh geometry={under} material={rockMaterial} /></group>;
}

/** A wish in this country; located by its city when the site knows one, otherwise by a city picked from its id. */
export type CountryWish = { id: string; title: string; body: string; lanternColor?: LanternColor; supports: number; own?: boolean; lat?: number; lng?: number };
const textHash = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

export type Country3DProps = {
  file: CountryFile; dem: ArrayBuffer; hour: number; autoRotate: boolean; showLabels: boolean;
  wishes: CountryWish[]; showIllustrative: boolean; selectedId?: string | null; onPick?: (id: string) => void; tip?: RefObject<HTMLDivElement | null>;
};

export default function Country3D({ file, dem, hour, autoRotate, showLabels, wishes, showIllustrative, selectedId, onPick, tip }: Country3DProps) {
  const u = useMemo(makeUniforms, []);
  const [low] = useState(() => deviceTier() === 'low');
  const anchors = useMemo<LabelAnchors>(() => ({ el: [] }), []);
  const grid = useMemo(() => countryTerrain(file, dem), [file, dem]);
  const S = file.half / 225, terrain = grid.terrain;
  const [lat0, lng0] = file.center, cos0 = Math.cos(lat0 * Math.PI / 180);
  const toWorld = (lat: number, lng: number) => [(lng - lng0) * cos0 * 111.32 / file.unitKm, -(lat - lat0) * 110.54 / file.unitKm] as const;
  // Weighted by population, so most lanterns rise where most people live.
  const towns = useMemo(() => { const out: { x: number; z: number; w: number }[] = []; let total = 0;
    for (let i = 0; i < file.lights.length; i += 3) { total += Math.sqrt(file.lights[i + 2]); out.push({ x: file.lights[i] / 10, z: file.lights[i + 1] / 10, w: total }); }
    return { out, total }; }, [file]);
  const pickTown = (r: number) => towns.out.find(t => t.w >= r * towns.total) ?? towns.out[0];
  const spot = (x: number, z: number, jitter: number, seed: number) => { const a = seed * Math.PI * 2, r = Math.sqrt(cityHash(seed * 9.7)) * jitter; const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; return { x: px, z: pz, base: terrain.at(px, pz) + 2 }; };
  const real = useMemo<SkyWish[]>(() => { const top = Math.max(1, ...wishes.map(w => w.supports)); return wishes.map(w => {
    const h = textHash(w.id), at = w.lat !== undefined && w.lng !== undefined ? toWorld(w.lat, w.lng) : null, town = at ? { x: at[0], z: at[1] } : pickTown(h);
    return { ...spot(town.x, town.z, 6, h), color: w.lanternColor ?? 'amber', heat: .35 + .65 * Math.sqrt(w.supports / top), id: w.id, title: (w.title || w.body).slice(0, 40), own: w.own };
  }); }, [wishes, terrain, towns]); // eslint-disable-line react-hooks/exhaustive-deps
  const illustrative = useMemo<SkyWish[]>(() => showIllustrative ? Array.from({ length: 3000 }, (_, i) => { const town = pickTown(cityHash(i * 1.37 + .2));
    return { ...spot(town.x, town.z, 14, cityHash(i * 2.9)), color: LANTERN_COLOR_IDS[Math.floor(cityHash(i * 6.1) * LANTERN_COLOR_IDS.length)], heat: cityHash(i * 7.7) }; }) : [], [showIllustrative, terrain, towns]); // eslint-disable-line react-hooks/exhaustive-deps
  const [view] = useState(() => { const aspect = window.innerWidth / window.innerHeight, k = (aspect < 1 ? Math.min(3, 1.3 / aspect) : 1) * S * .82;
    return { position: [390 * k, 300 * k, 550 * k] as [number, number, number], target: [0, (aspect < 1 ? -70 : 8) * S, 0] as [number, number, number] }; });
  const labelFile = useMemo(() => ({ labels: file.labels }), [file]);

  return <>
    <Canvas dpr={low ? 1 : [1, 1.75]} camera={{ position: view.position, fov: 38, near: 2, far: 9000 * S }} gl={{ antialias: !low, powerPreference: 'high-performance' }}>
      <Atmosphere u={u} hour={hour} S={S} />
      <Sky u={u} scale={4200 * S} />
      <CountryIsland grid={grid} file={file} u={u} textureSize={low ? 2048 : 4096} />
      <Clouds u={u} radius={file.half * .8} count={low ? 28 : 56} />
      <CityLanterns real={real} filler={illustrative} u={u} scale={4 * S} pool={low ? 24 : 64} ceiling={110 * S} selectedId={selectedId} onPick={onPick} tip={tip} />
      <CameraGuard terrain={terrain} radius={file.half} targetY={view.target[1]} />
      {showLabels && <LabelProjector file={labelFile} terrain={terrain} anchors={anchors} />}
      <OrbitControls makeDefault target={view.target} enableDamping dampingFactor={.06} screenSpacePanning={false} minDistance={60} maxDistance={2200 * S} minPolarAngle={0} maxPolarAngle={Math.PI * .4} autoRotate={autoRotate} autoRotateSpeed={.3} />
      <EffectComposer multisampling={low ? 0 : 4}>
        <Bloom intensity={low ? 0 : 1.05} luminanceThreshold={.82} luminanceSmoothing={.25} mipmapBlur />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={.32} darkness={.55} />
      </EffectComposer>
    </Canvas>
    {showLabels && <CityLabels file={labelFile} anchors={anchors} />}
  </>;
}
