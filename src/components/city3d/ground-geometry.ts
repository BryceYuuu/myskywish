import * as THREE from 'three';
import type {Terrain} from './city-data';
import {districts} from './districts';

function vertexElevation(R:number,terrain:Terrain,cityId:string|undefined,rings:number,segments:number) {
  // Level the paved square so the coarse coastal DEM cannot cover the inlaid paths.
  const square=cityId && [
    'cn-qingdao','cl-santiago','it-naples','gb-bath','ch-zurich','jp-naha','za-cape-town','tw-hualien',
    'jp-sapporo','co-bogota','np-kathmandu','tw-nantou','cn-chengde','cn-jiayuguan','cn-taiyuan',
    'tw-taichung','cn-luzhou','cn-datong','uz-samarkand','cn-dali','cn-nanning','cn-zunyi',
  ].includes(cityId)
    ? districts[cityId]!.site : null;
  // Coarse polar triangles grow wider away from the map centre. Include
  // the nearest grid ring outside the plaza, then blend into the slope.
  const levelRadius=square && cityId!=='cn-qingdao'
    ? Math.hypot(square[2],square[3])+Math.max(R/rings,Math.PI*Math.hypot(square[0],square[1])/segments)
    : 11;
  const squareY=square?terrain.at(square[0],square[1]):0;
  return (x: number, z: number, y: number) => {
    if(square){
      const distance=Math.hypot(x-square[0],z-square[1]);
      y=THREE.MathUtils.lerp(squareY,y,THREE.MathUtils.smoothstep(distance,levelRadius,levelRadius+13));
    }
    // The stepped quay replaces the rough elevation grid along the waterfront.
    if(cityId==='cn-chongqing') {
      const a=(x-178)*.94-(z+109)*.343, b=(x-178)*.343+(z+109)*.94;
      const mask=(1-THREE.MathUtils.smoothstep(Math.abs(a),31,45))*(1-THREE.MathUtils.smoothstep(Math.abs(b),15,27));
      y*=1-mask;
    }
    return y;
  };
}

// The visible ground is a polar triangle mesh, not the raw DEM. A bilinear
// sample on a steep hill can leave a path several metres above the surface.
// Interpolate the exact facet touching this point and cache only its corners.
export function groundSampler(R:number,terrain:Terrain,cityId?:string,rings=72,segments=160) {
  const step=R/rings,angle=Math.PI*2/segments,sine=Math.sin(angle);
  const height=vertexElevation(R,terrain,cityId,rings,segments);
  const tau=Math.PI*2;
  const cache=new Map<number,number>();
  const vertex=(i:number,j:number)=>{
    const key=i*(segments+1)+j;
    const cached=cache.get(key);
    if(cached!==undefined)return cached;
    const x=i*step*Math.cos(angle*j),z=i*step*Math.sin(angle*j);
    const y=height(x,z,terrain.at(x,z));
    cache.set(key,y);
    return y;
  };
  return (x:number,z:number)=>{
    const theta=(Math.atan2(z,x)+tau)%tau,j=Math.floor(theta/angle);
    const r=Math.hypot(x,z)/(step*sine),ratio=theta-j*angle;
    const b=r*Math.sin(ratio),radius=r*Math.sin(angle-ratio)+b;
    const i=Math.floor(radius),t=radius-i;
    const p=vertex(i,j+1),q=vertex(i+1,j);
    if(i===0)return (1-t)*p+(t-b)*q+b*vertex(1,j+1);
    if(b<=i*(1-t))return (1-t-b/i)*vertex(i,j)+(b/i)*p+t*q;
    const u=(b-i*(1-t))/(i+1);
    return (1-t)*p+(t-u)*q+u*vertex(i+1,j+1);
  };
}

/** Polar grid draped over the terrain (matches the rim), plus a short skirt that hides seams with the rock. */
export function groundGeometry(R: number, terrain: Terrain, cityId?:string, rings = 72, segments = 160) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const height=vertexElevation(R,terrain,cityId,rings,segments);
  const push = (x: number, y: number, z: number) => {
    pos.push(x, height(x,z,y), z); uv.push(x / (2 * R) + .5, -z / (2 * R) + .5);
  };
  push(0, terrain.at(0, 0), 0);
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segments; j++) {
    const r = R * i / rings, a = j / segments * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; push(x, terrain.at(x, z), z);
  }
  for (let j = 0; j < segments; j++) { const a = j / segments * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; push(x, terrain.at(x, z) - 2 * R / 225, z); }
  const at = (i: number, j: number) => i === 0 ? 0 : 1 + (i - 1) * segments + (j % segments);
  for (let j = 0; j < segments; j++) index.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i <= rings; i++) for (let j = 0; j < segments; j++) {
    const a = at(i, j), b = at(i, j + 1), c = i < rings ? at(i + 1, j) : 1 + rings * segments + j, d = i < rings ? at(i + 1, j + 1) : 1 + rings * segments + ((j + 1) % segments);
    index.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

