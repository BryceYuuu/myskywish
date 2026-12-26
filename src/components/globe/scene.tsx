'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { GlobePoint } from '@/lib/types';
import type { HoverPoint } from './globe';
import { GLOBE_RADIUS, INITIAL_LAT, INITIAL_LNG, latLngPosition, pointBrightness } from './geometry';

export interface FocusTarget { id: string; lat: number; lng: number; distance: number }

interface Props {
  points: GlobePoint[]; small: boolean; reducedMotion: boolean; paused: boolean; reading: boolean; visible: boolean;
  onHover: (point: HoverPoint | null) => void; onSelect: (point: GlobePoint) => void; onReady: () => void; onLowPerformance: () => void; resetKey: number;
  focusTarget: FocusTarget | null; journey: boolean; onFocusEnd: (id: string, distance?: number) => void;
  onSurfaceSelect?: (position: { lat: number; lng: number }) => void;
  onZoomToMap?: (position: { lat: number; lng: number }) => void;
  zoomStep?: number;
}
const initialPosition = new THREE.Vector3(...latLngPosition(INITIAL_LAT, INITIAL_LNG, 6.1));
const emptyRaycast = () => {};
// A composed daylight direction, rather than a real-time weather/astronomy claim.
const sunlight = new THREE.Vector3(...latLngPosition(38, 68, 1));
const earthVertex = `varying vec2 vUv; varying vec3 vWorldNormal; varying vec3 vWorldPosition;
void main(){vUv=uv; vec4 world=modelMatrix*vec4(position,1.0); vWorldPosition=world.xyz; vWorldNormal=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*world;}`;
const earthFragment = `uniform sampler2D surfaceMap; uniform sampler2D cloudMap; uniform sampler2D landMap;
uniform vec3 sunDirection; uniform float cloudOffset;
varying vec2 vUv; varying vec3 vWorldNormal; varying vec3 vWorldPosition;
void main(){
  vec3 n=normalize(vWorldNormal); vec3 viewDirection=normalize(cameraPosition-vWorldPosition);
  float solar=dot(n,sunDirection); float day=smoothstep(-.14,.18,solar);
  float ocean=1.0-texture2D(landMap,vUv).r;
  vec3 base=texture2D(surfaceMap,vUv).rgb;
  base=mix(base,max(base,vec3(.006,.025,.073)),ocean);
  float cloud=texture2D(cloudMap,vec2(fract(vUv.x+cloudOffset+.002),vUv.y)).r;
  float illumination=.045+day*(.27+.88*max(solar,0.0));
  vec3 color=base*illumination*1.26*(1.0-cloud*.18);
  float glint=pow(max(dot(n,normalize(sunDirection+viewDirection)),0.0),72.0);
  color+=vec3(.56,.70,.82)*glint*ocean*.23*day*(1.0-cloud);
  float rim=pow(1.0-max(dot(n,viewDirection),0.0),3.8);
  color+=vec3(.035,.14,.30)*rim*day*.34;
  gl_FragColor=vec4(color,1.0);
  #include <colorspace_fragment>
}`;
const cloudsFragment = `uniform sampler2D cloudMap; uniform vec3 sunDirection; uniform float cloudOffset;
varying vec2 vUv; varying vec3 vWorldNormal; varying vec3 vWorldPosition;
void main(){
  float cloud=texture2D(cloudMap,vec2(fract(vUv.x+cloudOffset),vUv.y)).r;
  float solar=dot(normalize(vWorldNormal),sunDirection); float day=smoothstep(-.14,.18,solar);
  vec3 color=vec3(.88,.93,1.0)*(.08+day*(.36+.62*max(solar,0.0)));
  gl_FragColor=vec4(color,pow(cloud,1.12)*.68);
  #include <colorspace_fragment>
}`;
const atmosphereFragment = `uniform vec3 sunDirection;
varying vec2 vUv; varying vec3 vWorldNormal; varying vec3 vWorldPosition;
void main(){
  vec3 n=normalize(vWorldNormal); vec3 viewDirection=normalize(cameraPosition-vWorldPosition);
  float edge=pow(1.0-max(0.0,dot(n,viewDirection)),4.6);
  float daylight=smoothstep(-.22,.65,dot(n,sunDirection));
  gl_FragColor=vec4(.16,.39,.69,edge*(.09+daylight*.38));
}`;
const glowVertex = `varying vec2 vUv;
void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`;
const glowFragment = `varying vec2 vUv;
void main(){float d=length(vUv-.5)*2.0; if(d>1.0)discard;
float halo=exp(-d*d*7.0)*.32; float core=1.0-smoothstep(.015,.105,d);
vec3 color=mix(vec3(.85,.44,.12),vec3(1.,.88,.64),core);
gl_FragColor=vec4(color,halo+core*.92);}`;

function Lights({ points, onHover, onClick, interactive }: { points: GlobePoint[]; onHover: Props['onHover']; onClick: (point: GlobePoint) => void; interactive: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const { camera, gl, invalidate } = useThree();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastQuaternion = useRef(new THREE.Quaternion());
  const lastCameraPosition = useRef(new THREE.Vector3());
  const needsUpdate = useRef(true);
  const positions = useMemo(() => points.map(point => new THREE.Vector3(...latLngPosition(point.lat, point.lng, GLOBE_RADIUS + .016))), [points]);
  useEffect(() => { needsUpdate.current = true; invalidate(); }, [positions, invalidate]);
  useFrame(() => {
    if (!mesh.current || (!needsUpdate.current && lastQuaternion.current.equals(camera.quaternion) && lastCameraPosition.current.equals(camera.position))) return;
    points.forEach((point, i) => {
      const facing = positions[i].dot(camera.position) > GLOBE_RADIUS * GLOBE_RADIUS * 1.007;
      const size = facing ? (.115 + pointBrightness(point.count) * .14) * Math.min(1, Math.max(.3, (camera.position.length() - GLOBE_RADIUS) / 4.3)) : 0;
      dummy.position.copy(positions[i]); dummy.quaternion.copy(camera.quaternion); dummy.scale.setScalar(size); dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    lastQuaternion.current.copy(camera.quaternion);
    lastCameraPosition.current.copy(camera.position);
    needsUpdate.current = false;
  });
  useEffect(() => () => { gl.domElement.style.cursor = ''; }, [gl]);
  const pick = (event: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => {
    const bounds=gl.domElement.getBoundingClientRect();let selected:GlobePoint|undefined;let best=Infinity;
    positions.forEach((position,index)=>{
      if(position.dot(camera.position)<=GLOBE_RADIUS*GLOBE_RADIUS*1.007)return;
      const screen=position.clone().project(camera);
      const x=bounds.left+(screen.x+1)*bounds.width/2,y=bounds.top+(1-screen.y)*bounds.height/2;
      const distance=Math.hypot(x-event.clientX,y-event.clientY);
      if(distance<best&&distance<30){best=distance;selected=points[index];}
    });
    return selected;
  };
  const hover = (event: ThreeEvent<PointerEvent>) => {
    if (!interactive || event.pointerType === 'touch' || event.instanceId === undefined) return;
    const point=pick(event);if(!point)return;
    event.stopPropagation(); gl.domElement.style.cursor = 'pointer';
    const bounds = gl.domElement.getBoundingClientRect();
    onHover({ point, x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  };
  return <instancedMesh ref={mesh} args={[undefined, undefined, points.length]} frustumCulled={false}
    onPointerMove={hover} onPointerOut={() => { onHover(null); gl.domElement.style.cursor = ''; }}
    onClick={(event) => { if (!interactive || event.instanceId === undefined || event.delta > 7) return; const point=pick(event);if(point){event.stopPropagation();onClick(point);} }}>
    <planeGeometry args={[1, 1]} />
    <shaderMaterial vertexShader={glowVertex} fragmentShader={glowFragment} transparent depthWrite={false} depthTest blending={THREE.AdditiveBlending} toneMapped={false} />
  </instancedMesh>;
}

export default function Scene({ points, small, reducedMotion, paused, reading, visible, onHover, onSelect, onReady, onLowPerformance, resetKey, focusTarget, journey, onFocusEnd, onSurfaceSelect, onZoomToMap, zoomStep = 0 }: Props) {
  const { camera, invalidate, gl, setDpr } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const enteringMap = useRef(false);
  const previousZoom = useRef(zoomStep);
  const cameraPlace = () => ({ lat: Math.asin(camera.position.y / camera.position.length()) * 180 / Math.PI, lng: Math.atan2(-camera.position.z, camera.position.x) * 180 / Math.PI });
  const checkMapZoom = () => {
    if (!journey && !paused && visible && !travel.current && !focusing && camera.position.length() < 4.55 && !enteringMap.current && onZoomToMap) {
      enteringMap.current = true;
      onZoomToMap(cameraPlace());
    }
    invalidate();
  };
  useEffect(() => { enteringMap.current = false; }, [resetKey]);
  useEffect(() => {
    const difference = zoomStep - previousZoom.current; previousZoom.current = zoomStep;
    if (!difference || paused || !visible) return;
    camera.position.setLength(THREE.MathUtils.clamp(camera.position.length() * Math.pow(.79, difference), 4.2, 8.5));
    camera.lookAt(0, 0, 0); controls.current?.update(); checkMapZoom();
  // Zoom buttons are explicit camera commands; callback identity must not replay one.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomStep]);
  const lastInteraction = useRef(-10000);
  const [focusing, setFocusing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [resumeTick, setResumeTick] = useState(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const perf = useRef({ frames: 0, elapsed: 0, degraded: false });
  const scratchDirection = useMemo(() => new THREE.Vector3(), []);
  const scratchQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const previousFocus = useRef('world');
  const focusHistory = useRef(new Map<string, THREE.Vector3>());
  const finished = useRef(onFocusEnd); finished.current = onFocusEnd;
  const travel = useRef<{ start: THREE.Vector3; end: THREE.Vector3; elapsed: number; id: string } | null>(null);
  const [surface, clouds, land] = useTexture([
    `/assets/earth-natural-${small ? '2k' : '4k'}.webp`,
    `/assets/earth-clouds-${small ? '1k' : '2k'}.webp`,
    '/assets/earth-land-mask.png',
  ]);
  const earthUniforms = useMemo(() => ({ surfaceMap: {value: surface}, cloudMap: {value: clouds}, landMap: {value: land}, sunDirection: {value: sunlight}, cloudOffset: {value: 0} }), [surface, clouds, land]);
  const weatherActive = visible && !paused && !reading && !reducedMotion && !dragging;
  const active = visible && !paused && !reducedMotion && !dragging && !journey;
  const focusId = focusTarget?.id ?? 'world';

  useEffect(() => {
    surface.colorSpace = THREE.SRGBColorSpace;
    for (const texture of [surface, clouds, land]) {
      texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
      texture.wrapS = THREE.RepeatWrapping;
      texture.needsUpdate = true;
    }
    onReady(); invalidate();
  }, [surface, clouds, land, gl, onReady, invalidate]);
  useEffect(() => { if (weatherActive) invalidate(); }, [weatherActive, invalidate]);
  useEffect(() => {
    invalidate();
    if (!active) return;
    const remaining = 6501 - (performance.now() - lastInteraction.current);
    if (remaining > 0) { const timer = setTimeout(() => invalidate(), remaining); return () => clearTimeout(timer); }
  }, [active, resumeTick, invalidate]);
  useEffect(() => () => { if (resumeTimer.current) clearTimeout(resumeTimer.current); }, []);

  useEffect(() => {
    if (previousFocus.current === focusId) return;
    focusHistory.current.set(previousFocus.current, camera.position.clone());
    previousFocus.current = focusId;
    const destination = focusHistory.current.get(focusId)?.clone() ?? (focusTarget ? new THREE.Vector3(...latLngPosition(focusTarget.lat, focusTarget.lng, focusTarget.distance)) : initialPosition.clone());
    lastInteraction.current = performance.now();
    if (reducedMotion) { camera.position.copy(destination); camera.lookAt(0,0,0); controls.current?.update(); travel.current = null; setFocusing(false); finished.current(focusId, camera.position.length()); }
    else { travel.current = { start: camera.position.clone(), end: destination, elapsed: 0, id: focusId }; setFocusing(true); }
    invalidate();
  // Geographic membership changes supply a new ID. Count updates alone must not move the camera.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId]);
  useEffect(() => {
    if (!resetKey) return;
    onHover(null); focusHistory.current.clear(); previousFocus.current = 'world';
    if (reducedMotion) { camera.position.copy(initialPosition); camera.lookAt(0,0,0); controls.current?.update(); travel.current=null; setFocusing(false); }
    else { travel.current = { start: camera.position.clone(), end: initialPosition.clone(), elapsed: 0, id: 'world' }; setFocusing(true); }
    invalidate();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);
  useEffect(() => { if (visible && !reading) invalidate(); }, [visible, reading, invalidate]);
  const stop = () => { onHover(null); lastInteraction.current = performance.now(); setDragging(true); if (resumeTimer.current) clearTimeout(resumeTimer.current); };
  const finish = () => { lastInteraction.current = performance.now(); setDragging(false); resumeTimer.current = setTimeout(() => setResumeTick(value => value + 1), 6500); };

  useFrame((_, delta) => {
    if (!visible || reading) return;
    if (weatherActive) {
      earthUniforms.cloudOffset.value = (earthUniforms.cloudOffset.value + Math.min(delta, .05) * .000065) % 1;
      invalidate();
    }
    if (travel.current) {
      travel.current.elapsed += Math.min(delta, .05);
      const t = reducedMotion ? 1 : Math.min(1, travel.current.elapsed / .95);
      const ease = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const startLength = travel.current.start.length();
      const endLength = travel.current.end.length();
      scratchDirection.copy(travel.current.start).normalize();
      scratchQuaternion.setFromUnitVectors(scratchDirection, travel.current.end.clone().normalize());
      scratchQuaternion.slerp(new THREE.Quaternion(), 1 - ease);
      camera.position.copy(scratchDirection).applyQuaternion(scratchQuaternion).multiplyScalar(THREE.MathUtils.lerp(startLength, endLength, ease));
      camera.lookAt(0, 0, 0); controls.current?.update();
      if (t === 1) { const id = travel.current.id; travel.current = null; setFocusing(false); finished.current(id, camera.position.length()); }
      invalidate();
    } else if (active && performance.now() - lastInteraction.current > 6500) {
      if (!perf.current.degraded) {
        perf.current.frames += 1; perf.current.elapsed += Math.min(delta, .15);
        if (perf.current.frames >= 120) { if (perf.current.elapsed > 4.5) { setDpr(1); onLowPerformance(); perf.current.degraded = true; } perf.current.frames = 0; perf.current.elapsed = 0; }
      }
      camera.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.min(delta, .04) * .017);
      camera.lookAt(0, 0, 0); controls.current?.update(); invalidate();
    }
  });

  return <>
    <mesh onPointerMove={event => event.stopPropagation()} onClick={event => {
      event.stopPropagation();
      if (event.delta > 7 || dragging || paused || !onSurfaceSelect) return;
      const point = event.point;
      onSurfaceSelect({lat: Math.asin(point.y / point.length()) * 180 / Math.PI, lng: Math.atan2(-point.z, point.x) * 180 / Math.PI});
    }}>
      <sphereGeometry args={[GLOBE_RADIUS, small ? 96 : 144, small ? 64 : 96]} />
      <shaderMaterial vertexShader={earthVertex} fragmentShader={earthFragment} uniforms={earthUniforms} toneMapped={false} />
    </mesh>
    <mesh raycast={emptyRaycast}>
      <sphereGeometry args={[GLOBE_RADIUS * 1.004, small ? 72 : 112, small ? 48 : 72]} />
      <shaderMaterial vertexShader={earthVertex} fragmentShader={cloudsFragment} uniforms={earthUniforms} transparent depthWrite={false} toneMapped={false} />
    </mesh>
    <mesh raycast={emptyRaycast}>
      <sphereGeometry args={[GLOBE_RADIUS * 1.018, 80, 56]} />
      <shaderMaterial vertexShader={earthVertex} fragmentShader={atmosphereFragment} uniforms={earthUniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
    <Lights points={points} onHover={onHover} onClick={onSelect} interactive={!dragging && !focusing} />
    <OrbitControls ref={controls} makeDefault enabled={!paused && !focusing} enablePan={false} enableDamping={!reducedMotion} dampingFactor={.065} rotateSpeed={.4} zoomSpeed={.55} minDistance={journey ? 2.25 : 4.2} maxDistance={journey ? 6.5 : 8.5} minPolarAngle={.18} maxPolarAngle={Math.PI - .18} onStart={stop} onEnd={finish} onChange={checkMapZoom} />
  </>;
}
