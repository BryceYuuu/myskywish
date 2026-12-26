import type { CityFile, Terrain } from './city-data';
import { inLeifengGarden, leifeng } from './leifeng';
import { streetSites, streetView } from './moments/loader';

// Centres of the six openings in the Su Causeway, read from the lake polygon.
// Scene coordinates are in tens of metres.
export const suBridges = [
  [-295.4, -8], [-289, 15], [-275.8, 62], [-262, 116.5], [-246.6, 166.7], [-223.3, 210.3],
] as const;

export function causewayX(z: number) {
  const i = Math.max(1, suBridges.findIndex(p => z <= p[1]));
  const k = z > 210.3 ? suBridges.length - 1 : i;
  const a = suBridges[k - 1], b = suBridges[k];
  return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
}

/** R stays the water mask. Pack soft contact shadows in G and planted areas in B.
 * No shadow framebuffer or extra texture. Each crown uses one vec4 instance. */
export function westLakeCanopy(file: CityFile, terrain: Terrain, day: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, mask: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) {
  const n = mask.canvas.width, k = n / (file.radius / 5);
  const land = day.getImageData(0, 0, day.canvas.width, day.canvas.height).data;
  const water = mask.getImageData(0, 0, n, n).data;
  const pixel = (x: number, z: number, size = n) => {
    const q = size / (file.radius / 5);
    return 4 * (Math.floor(z * q + size / 2) * size + Math.floor(x * q + size / 2));
  };
  const wet = (x: number, z: number) => water[pixel(x,z)] > 110;
  const trees: number[] = [];
  const tea=streetSites['cn-hangzhou'];
  const [eyeX,,eyeZ]=streetView(tea,1).position;
  let seed = 619;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  mask.save();
  mask.translate(n/2,n/2);
  mask.scale(k,k);
  mask.globalCompositeOperation = 'lighter';
  // Low sun shines from the back left of the opening view.
  mask.fillStyle = '#008000';
  mask.beginPath();
  let paths=0;
  for (const { p, h } of file.buildings) {
    const push = Math.min(16, h * .105);
    for (let j = 0; j < p.length; j += 2) {
      const x = p[j]/100 + -push*.31, z = p[j+1]/100 + push;
      if (!j) mask.moveTo(x,z); else mask.lineTo(x,z);
    }
    mask.closePath();
    if (++paths%192===0) { mask.fill();mask.beginPath(); }
  }
  mask.fill();
  function plant(x: number, z: number, r: number, y = terrain.at(x,z)) {
    trees.push(x, y + r*.45, z, r);
    mask.fillStyle = '#0079ac';
    mask.beginPath(); mask.arc(x,z,r*1.16,0,Math.PI*2); mask.fill();
    mask.fillStyle = '#005900';
    mask.beginPath(); mask.ellipse(x-r*.39,z+r*1.2,r*.98,r*1.72,.31,0,Math.PI*2); mask.fill();
  }
  for (let j=0; j<55000; j++) {
    const x = -509 + 577*rand(), z = -205 + 613*rand();
    if (wet(x,z)) continue;
    if (z>-18 && z<235 && Math.abs(x-causewayX(z))<4) continue;
    const y = terrain.at(x,z);
    const i = pixel(x,z,day.canvas.width);
    const forest = land[i+1] > land[i]+7 || y>2;
    const bank = wet(x-4,z)||wet(x+4,z)||wet(x,z-4)||wet(x,z+4);
    const park = (x < -100 && z > -85 && z < 216 && x > -294);
    const foot = Math.hypot(x-leifeng.x,z-leifeng.z);
    if (!forest && !bank && !park && foot>47 && rand()>.022) continue;
    const r = bank ? 1.25+rand()*1.83 : forest ? 2.1+rand()*3.5 : 1.25+rand()*1.9;
    if (inLeifengGarden(x,z) || Math.hypot(x+96.2,z+77.4)<13) continue;
    // A fixed tree line around the pagoda. The far hills use broader
    // clumps, but the radius and the shadow never depend on the camera.
    const edge = Math.max(0, Math.min(1, (foot-27)/32));
    const radius=r*(.26+.74*edge*edge*(3-2*edge));
    // A crown outside the tea stall footprint can still cover the street camera.
    if (foot<60 && (Math.hypot(x-tea[0],z-tea[2])<3.3+radius || Math.hypot(x-eyeX,z-eyeZ)<2+radius)) continue;
    plant(x,z,radius,y);
  }
  // Keep a central strip open for the path and the six stone arches.
  for (let z=-16;z<231;z+=1.85) {
    if (suBridges.some(p=>Math.abs(z-p[1])<6)) continue;
    for (const side of [-1,1]) plant(causewayX(z)+side*2.11,z+rand(),.88+rand()*.87,.62);
  }
  mask.restore();
  return new Float32Array(trees);
}
