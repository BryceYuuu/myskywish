'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { commonUniformsGLSL, type Light } from './city-shaders';
import { cityHash, UNIT, type CityFile, type Terrain } from './city-data';
import type { CityPalette, LandmarkCrown } from './city-theme';

import { LakeTrees } from './west-lake-trees';
import { withinDistrict } from './districts';

function pointInRing(x: number, z: number, flat: number[]) {
  let inside = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i] / UNIT, zi = flat[i + 1] / UNIT;
    const xj = flat[j] / UNIT, zj = flat[j + 1] / UNIT;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi) inside = !inside;
  }
  return inside;
}

/** Instanced trees across any city's parks & greenbelts. */
export function ParkTrees({
  file,
  terrain,
  u,
  treeColors,
  maxTrees,
  landscaped,
  excludeTree,
}: {
  file: CityFile;
  terrain: Terrain;
  u: Light;
  treeColors: [string, string, string, string];
  maxTrees: number;
  landscaped?: Parameters<typeof withinDistrict>[0];
  excludeTree?: (x: number, z: number) => boolean;
}) {
  const locations = useMemo(() => {
    const R = file.radius / 10;
    const trees:number[]=[];
    let seed = 1;

    for (const green of file.green) {
      if (trees.length / 4 >= maxTrees) break;
      const outer = green.r[0];
      if (!outer || outer.length < 6) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < outer.length; i += 2) {
        const px = outer[i] / UNIT, pz = outer[i + 1] / UNIT;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
      }
      const boxArea = (maxX - minX) * (maxZ - minZ);
      if (boxArea < 10) continue;
      const target = Math.min(26, Math.max(2, Math.floor(boxArea / 28)));
      for (let k = 0; k < target && trees.length / 4 < maxTrees; k++) {
        seed++;
        const x = minX + cityHash(seed * 1.73) * (maxX - minX);
        const z = minZ + cityHash(seed * 2.91) * (maxZ - minZ);
        if (Math.hypot(x, z) > R * 0.96) continue;
        if (!pointInRing(x, z, outer)) continue;
        const scale = 0.72 + cityHash(seed * 3.17) * 0.85;
        trees.push(x,terrain.at(x,z)+scale,z,scale);
      }
    }
    // Keep the same sampling budget and sequence in the surrounding park.
    // Filter after sampling so a new plaza cannot relocate distant trees.
    if (landscaped || excludeTree) {
      let write = 0;
      for (let i = 0; i < trees.length; i += 4) {
        const x = trees[i], z = trees[i + 2];
        if ((landscaped && withinDistrict(landscaped, x, z)) || excludeTree?.(x, z)) continue;
        for (let j = 0; j < 4; j++) trees[write++] = trees[i + j];
      }
      trees.length = write;
    }
    return new Float32Array(trees);
  }, [file, terrain, maxTrees, landscaped, excludeTree]);
  return locations.length ? <LakeTrees locations={locations} u={u} species="park" colors={treeColors}/> : null;
}

const crownVertex = /* glsl */`
attribute vec3 aCrownColor;
attribute float aPhase;
varying vec3 vColor;
varying float vPhase;
varying float vDist;
void main() {
  vColor = aCrownColor;
  vPhase = aPhase;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const crownFragment = /* glsl */`
${commonUniformsGLSL}
varying vec3 vColor;
varying float vPhase;
varying float vDist;
void main() {
  float vis = uLit * (1.0 - fogAmount(vDist));
  if (vis < 0.02) discard;
  float pulse = 0.82 + 0.18 * sin(uTime * 1.6 + vPhase);
  vec3 col = vColor * (1.25 * pulse);
  gl_FragColor = vec4(col, vis * 0.88);
}`;

/**
 * Single-draw-call subtle glowing architectural crown rings atop each city's signature landmark towers
 * at dusk and night, making local skyline icons instantly legible across all 234 cities.
 */
export function LandmarkCrowns({
  crowns,
  u,
  palette,
}: {
  crowns: LandmarkCrown[];
  u: Light;
  palette: CityPalette;
}) {
  const { geometry, matrices, count } = useMemo(() => {
    const g = new THREE.TorusGeometry(1, 0.14, 8, 24);
    g.rotateX(Math.PI / 2);
    const mats: THREE.Matrix4[] = [];
    const cols: number[] = [];
    const phases: number[] = [];
    const dummy = new THREE.Object3D();
    const warm = new THREE.Color(palette.landmarkWarm);
    const cool = new THREE.Color(palette.landmarkCool);
    const rose = new THREE.Color('#ff7ca8');

    crowns.forEach((crown, i) => {
      dummy.position.set(crown.x, crown.y, crown.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(crown.radius, 1, crown.radius);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
      const c = crown.tone === 2 ? rose : crown.tone === 1 ? cool : warm;
      cols.push(c.r, c.g, c.b);
      phases.push(i * 1.37);
    });

    g.setAttribute('aCrownColor', new THREE.InstancedBufferAttribute(new Float32Array(cols), 3));
    g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(phases), 1));
    return { geometry: g, matrices: mats, count: mats.length };
  }, [crowns, palette]);

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: crownVertex,
    fragmentShader: crownFragment,
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }), [u]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  if (!count) return null;
  return (
    <instancedMesh
      args={[geometry, material, count]}
      ref={mesh => {
        if (!mesh) return;
        for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrices[i]);
        mesh.instanceMatrix.needsUpdate = true;
      }}
    />
  );
}

const boatVertex = /* glsl */`
attribute vec3 aBoatColor;
varying vec3 vN; varying vec3 vW; varying float vDist; varying vec3 vColor; varying vec3 vBoat;
void main() {
  vBoat = position; vColor = aBoatColor;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vec4 mv = viewMatrix * w;
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const boatHullFragment = /* glsl */`
${commonUniformsGLSL}
varying vec3 vN; varying vec3 vW; varying float vDist; varying vec3 vColor; varying vec3 vBoat;
void main() {
  vec3 n = normalize(vN);
  float sun = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  vec3 col = vColor * (amb * .72 + uSunColor * sun * uSunI * .70);
  col += vec3(1.0, .74, .42) * .20 * uLit;
  if (uHangzhou>.5) {
    float stripe=smoothstep(.32,.37,vBoat.y);
    col=mix(col*.3, vec3(.74,.26,.038)*(.57+.43*uLit),stripe);
  }
  col = mix(col, uFogColor, fogAmount(vDist));
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

const boatCanopyFragment = /* glsl */`
${commonUniformsGLSL}
varying vec3 vN; varying vec3 vW; varying float vDist; varying vec3 vColor; varying vec3 vBoat;
void main() {
  vec3 n = normalize(vN);
  float sun = max(dot(n, uSunDir), 0.0);
  vec3 amb = mix(uAmbBottom, uAmbTop, n.y * .5 + .5);
  vec3 col = vColor * (amb * .68 + uSunColor * sun * uSunI * .65);
  // Warm miniature pleasure-boat lantern glow at dusk & night!
  col += vec3(1.0, .74, .36) * (0.92 * uLit);
  if (uHangzhou>.5) {
    float rib=step(.86,fract(vBoat.z*3.));
    vec3 roof=vec3(.014,.04,.065)*(.55+max(0.,n.y)) + rib*vec3(.084,.038,.016);
    float shutter=step(.17,fract(vBoat.z*4.));
    vec3 cabin=mix(vec3(.09,.025,.012),vec3(.8,.29,.04)*(.22+uLit),shutter);
    col=vBoat.y>.79 ? roof : cabin;
  }
  col = mix(col, uFogColor, fogAmount(vDist));
  gl_FragColor = vec4(finishColor(col), 1.0);
}`;

// A tapered hull and a barrel roof share the same two instance batches as the basic ferry.
function westLakeBoat(cabin: boolean) {
  const shape = new THREE.Shape();
  if (cabin) {
    shape.moveTo(-.39,.33); shape.lineTo(-.39,.8); shape.lineTo(-.54,.8);
    shape.quadraticCurveTo(0,1.58,.54,.8); shape.lineTo(.39,.8); shape.lineTo(.39,.33);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape,{depth:1.76,bevelEnabled:false,curveSegments:8}).translate(0,0,-1.06);
  }
  shape.moveTo(0,1.95);
  shape.quadraticCurveTo(.99,.43,.42,-1.53);
  shape.lineTo(-.42,-1.53); shape.quadraticCurveTo(-.99,.43,0,1.95);
  const g = new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:false,curveSegments:8});
  g.rotateX(Math.PI/2).translate(0,.32,0);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++) {
    p.setX(i,p.getX(i)*(p.getY(i)<0?.65:1));
    p.setY(i,p.getY(i)+Math.pow(Math.abs(p.getZ(i))/2,3)*.32);
  }
  g.computeVertexNormals();
  return g;
}

type BoatOrbit = {
  cx: number; cz: number; rx: number; rz: number;
  speed: number; phase: number; scale: number;
};

/**
 * Animated miniature pleasure boats / ferries / sailboats gliding across open lakes, rivers, and bays
 * across all 234 cities (e.g. Jiangnan painted boats on West Lake, ferries on Huangpu/Seine/Thames).
 * Uses only 2 InstancedMesh Draw Calls and pixel-accurate water-mask sampling so boats never touch land.
 */
export function WaterBoats({
  radius,
  terrain,
  u,
  waterMask,
  waterGridSize,
  maxBoats,
}: {
  radius: number;
  terrain: Terrain;
  u: Light;
  waterMask: Uint8Array;
  waterGridSize: number;
  maxBoats: number;
}) {
  const hullRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const wakeRef = useRef<THREE.InstancedMesh>(null);

  const westLake = u.uHangzhou.value > .5;
  const { hullGeo, canopyGeo, boats } = useMemo(() => {
    const isWaterAt = (x: number, z: number) => {
      const u0 = x / radius * 0.5 + 0.5;
      const v0 = z / radius * 0.5 + 0.5;
      if (u0 < 0.03 || u0 > 0.97 || v0 < 0.03 || v0 > 0.97) return false;
      const gx = Math.floor(u0 * waterGridSize);
      const gz = Math.floor(v0 * waterGridSize);
      return waterMask[gz * waterGridSize + gx] > 180;
    };
    const isOpenWater = (x: number, z: number, pad = 4.5) =>
      isWaterAt(x, z) &&
      isWaterAt(x + pad, z) && isWaterAt(x - pad, z) &&
      isWaterAt(x, z + pad) && isWaterAt(x, z - pad);

    const list: BoatOrbit[] = [];
    // Deterministic candidate sweep across the city disc so major lakes & wide rivers always get lively boats.
    for (let i = 0; i < 1600 && list.length < maxBoats; i++) {
      const a = cityHash(i * 3.17 + 1.1) * Math.PI * 2;
      const rr = Math.sqrt(cityHash(i * 5.41 + 2.3)) * radius * 0.90;
      const cx = Math.cos(a) * rr;
      const cz = Math.sin(a) * rr;
      if (!isOpenWater(cx, cz, 5.5)) continue;
      if (westLake && (Math.hypot(cx+142,cz-141)<29 || Math.hypot(cx+96.2,cz+77.4)<27)) continue;
      // Avoid crowding two boats right on top of each other.
      if (list.some(b => Math.hypot(b.cx - cx, b.cz - cz) < (westLake ? 36 : 16))) continue;

      // Pick a verified open-water elliptical cruising loop around (cx, cz).
      let rx = 7 + cityHash(i * 7.3) * 9;
      let rz = 4.5 + cityHash(i * 9.1) * 7;
      let valid = false;
      for (let shrink = 0; shrink < 3; shrink++) {
        let ok = true;
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          if (!isOpenWater(cx + Math.cos(ang) * rx, cz + Math.sin(ang) * rz, 3.0)) { ok = false; break; }
        }
        if (ok) { valid = true; break; }
        rx *= 0.62; rz *= 0.62;
      }
      if (!valid) { rx = 2.2; rz = 1.6; }

      list.push({
        cx, cz, rx, rz,
        speed: (cityHash(i * 11.7) < 0.5 ? 1 : -1) * (0.14 + cityHash(i * 13.3) * 0.16),
        phase: cityHash(i * 17.9) * Math.PI * 2,
        scale: 0.9 + cityHash(i * 19.1) * 0.55,
      });
    }

    // Stylized sleek boat hull (elongated along +Z) and warm awning/sail canopy above it.
    const hGeo = westLake ? westLakeBoat(false) : new THREE.ConeGeometry(0.95, 3.4, 5);
    if (!westLake) {
      hGeo.rotateX(Math.PI / 2);
      hGeo.scale(0.85, 0.42, 1.0);
      hGeo.translate(0, 0.25, 0);
    }
    const cGeo = westLake ? westLakeBoat(true) : new THREE.BoxGeometry(0.95, 0.55, 1.45);
    if (!westLake) cGeo.translate(0, 0.72, -0.15);

    const hullPalette = [
      new THREE.Color('#8c462c'), // Jiangnan warm teak wood
      new THREE.Color('#6e3424'), // mahogany hull
      new THREE.Color('#2c5274'), // harbor navy ferry
      new THREE.Color('#a85a36'), // cedar pleasure boat
    ];
    const canopyPalette = [
      new THREE.Color('#f0dfb8'), // warm cream awning
      new THREE.Color('#d85c42'), // traditional painted vermilion-gold cabin
      new THREE.Color('#e6c278'), // golden silk canopy
      new THREE.Color('#dde8f2'), // crisp white sail/cabin
    ];

    const hCols: number[] = [];
    const cCols: number[] = [];
    for (let i = 0; i < list.length; i++) {
      const hc = hullPalette[i % hullPalette.length];
      const cc = canopyPalette[(i * 3 + 1) % canopyPalette.length];
      hCols.push(hc.r, hc.g, hc.b);
      cCols.push(cc.r, cc.g, cc.b);
    }
    hGeo.setAttribute('aBoatColor', new THREE.InstancedBufferAttribute(new Float32Array(hCols), 3));
    cGeo.setAttribute('aBoatColor', new THREE.InstancedBufferAttribute(new Float32Array(cCols), 3));

    return { hullGeo: hGeo, canopyGeo: cGeo, boats: list };
  }, [radius, waterMask, waterGridSize, maxBoats, westLake]);

  const wake = useMemo(() => {
    if (!westLake) return null;
    const geometry = new THREE.PlaneGeometry(9,12).rotateX(-Math.PI/2).translate(0,0,-3.7);
    const material = new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:u,
      vertexShader:`
        varying vec2 p;
        void main(){
          p=position.xz;
          gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        ${commonUniformsGLSL}
        varying vec2 p;
        void main(){
          float distanceBack=1.78-p.y;
          float v=abs(p.x)-distanceBack*.36;
          float fade=(1.-smoothstep(1.,11.,distanceBack))*smoothstep(0.,1.,distanceBack);
          float ripple=noise(p*vec2(3.,1.)+vec2(0.,uTime*1.34));
          float foam=exp(-abs(v)*4.)+.46*exp(-abs(v+.51)*5.);
          float shadow=exp(-dot(p*vec2(1.,.53),p*vec2(1.,.53)));
          vec3 col=mix(vec3(.83,.91,.78),vec3(.001,.009,.01),smoothstep(.12,.46,shadow));
          gl_FragColor=vec4(finishColor(col*(1.-.83*uNight)),min(.84,shadow+fade*foam*(.361+.66*ripple)));
        }`,
    });
    return {geometry,material};
  },[westLake,u]);
  useEffect(()=>()=>{wake?.geometry.dispose();wake?.material.dispose();},[wake]);
  const hullMat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: boatVertex, fragmentShader: boatHullFragment, uniforms: u }), [u]);
  const canopyMat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: boatVertex, fragmentShader: boatCanopyFragment, uniforms: u }), [u]);
  useEffect(() => () => { hullGeo.dispose(); canopyGeo.dispose(); hullMat.dispose(); canopyMat.dispose(); }, [hullGeo, canopyGeo, hullMat, canopyMat]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(state => {
    const hm = hullRef.current, cm = canopyRef.current;
    if (!hm || !cm || !boats.length) return;
    const t = westLake ? u.uTime.value * .47 : state.clock.elapsedTime;
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      const ang = b.phase + t * b.speed;
      const x = b.cx + Math.cos(ang) * b.rx;
      const z = b.cz + Math.sin(ang) * b.rz;
      const dx = -Math.sin(ang) * b.rx * b.speed;
      const dz = Math.cos(ang) * b.rz * b.speed;
      const yaw = Math.atan2(dx, dz);
      const bob = Math.sin(t * 2.2 + b.phase) * 0.08;
      dummy.position.set(x, terrain.at(x, z) + 0.12 + bob, z);
      dummy.rotation.set(0, yaw, Math.sin(t * 1.7 + b.phase) * 0.05);
      dummy.scale.setScalar(b.scale * (westLake ? .74 : 1));
      dummy.updateMatrix();
      hm.setMatrixAt(i, dummy.matrix);
      cm.setMatrixAt(i, dummy.matrix);
      if(wakeRef.current){
        dummy.rotation.set(0,yaw,0);
        dummy.position.y=terrain.at(x,z)+.078;
        dummy.updateMatrix();
        wakeRef.current.setMatrixAt(i,dummy.matrix);
      }
    }
    hm.instanceMatrix.needsUpdate = true;
    cm.instanceMatrix.needsUpdate = true;
    if (wakeRef.current) wakeRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!boats.length) return null;
  return (
    <group>
      <instancedMesh ref={hullRef} args={[hullGeo, hullMat, boats.length]} />
      {wake && <instancedMesh ref={wakeRef} args={[wake.geometry,wake.material,boats.length]}/>}
      <instancedMesh ref={canopyRef} args={[canopyGeo, canopyMat, boats.length]} />
    </group>
  );
}
