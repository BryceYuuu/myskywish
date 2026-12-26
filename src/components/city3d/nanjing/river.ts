// Coordinates in the city map's 10 m units. Keep the mapped 夫子庙 marker on
// the north bank. The quays and the wall are a condensed, scenic reconstruction.
export const qinhuai = {
  x: 100.9, z: 563.4, halfWidth: 24, north: -15, south: 13, bank: 3.5, dusk: 18.69,
};

export function onQinhuai(x: number, z: number, margin = 0) {
  return Math.abs(x - qinhuai.x) < qinhuai.halfWidth + margin &&
    z > qinhuai.z + qinhuai.north - margin && z < qinhuai.z + qinhuai.south + margin;
}

// Only the near part of the ordinary city blocks needs drawing at the river.
// Keep high buildings and hilltop silhouettes even outside that square.
const nearExtent = 132;
export function nearRiver(ring: readonly { x: number; y: number }[], top: number) {
  if (top > 5) return true;
  let left = true, right = true, north = true, south = true;
  for (const p of ring) {
    left &&= p.x < qinhuai.x - nearExtent;
    right &&= p.x > qinhuai.x + nearExtent;
    north &&= p.y < qinhuai.z - nearExtent;
    south &&= p.y > qinhuai.z + nearExtent;
    if (!(left || right || north || south)) return true;
  }
  return false;
}

export function riverRangeFits(camera: {x:number; z:number}, projection: ArrayLike<number>, fogFar: number) {
  // cityAir reaches complete haze at 1.46 * fogFar in view depth. Include
  // the diagonal ray at the edge of the frustum, even when zoomed out.
  const offset = Math.max(Math.abs(camera.x - qinhuai.x), Math.abs(camera.z - qinhuai.z));
  if (offset >= nearExtent || !(fogFar > 0)) return false;
  return offset + 1.46 * fogFar * Math.hypot(1, 1/projection[0], 1/projection[5]) < nearExtent;
}

// Level the shared DEM before the worker receives it. Both the coarse polar
// ground grid and the buildings, traffic and park trees must use this datum.
export function levelQuays(elevation?: import('../city-data').TerrainElevation) {
  if (!elevation) return;
  const { grid, radiusWorld, heights } = elevation;
  const step = 2 * radiusWorld / (grid - 1);
  for (let row = 0; row < grid; row++) {
    const dz = row * step - radiusWorld - qinhuai.z;
    if (Math.abs(dz) > 70) continue;
    for (let col = 0; col < grid; col++) {
      const dx = col * step - radiusWorld - qinhuai.x;
      const distance = Math.hypot(dx, dz);
      if (distance >= 70) continue;
      const t = Math.max(0, (distance - 55) / 15);
      heights[row * grid + col] *= t * t * (3 - 2 * t);
    }
  }
}

// Slots over the river launch first, so new wishes can be read from either bank.
// The rest rise behind the roofline. Leave the central plaque and bridge clear.
export const riverLights = [
  [.6, -.6], [-3.6, -2.5], [4.3, -1.4], [-3.84, .2], [5.9, -2.6], [-4.7, -1.8],
  [-12.2, -13], [2.9, -10], [-2.5, -9], [6.6, -13], [-9.1, -14], [.9, -11],
  [10.7, -10], [-7.4, -12], [2.1, -13], [4, -9], [-13.2, -11], [-3.4, -9],
].map(([x, z]) => ({ x: x + qinhuai.x, z: z + qinhuai.z, base: z < -5 ? 4.28 : .83 }));

type XYZ = [number, number, number];
/** Look through the eaves from across the footpath. Keep both guests in frame. */
export function teahouseView(aspect: number) {
  const tall = Math.min(1, Math.max(0, (1.26 - aspect) / .79));
  const target: XYZ = [qinhuai.x + 3.153, .99 + .095*tall, qinhuai.z - 5.83];
  const position: XYZ = [target[0] + .81 - .52*tall, 1.82, target[2] + 5.36 + .99*tall];
  return { target, position, zoom: 1.64 - .63*tall };
}

export function bridgeView(aspect: number) {
  const tall = Math.min(1, Math.max(0, (1.3 - aspect) / .83));
  const target: XYZ = [qinhuai.x - 6.3, 1.31, qinhuai.z - .22];
  const position: XYZ = [qinhuai.x + 4.42 + 6.2 * tall, 2.31 + tall * .44, qinhuai.z + 2.2];
  return { target, position };
}

export function riverView(aspect: number, close = false) {
  const tall = Math.min(1, Math.max(0, (1.32 - aspect) / .83));
  const target: XYZ = close
    ? [qinhuai.x, 2.59, qinhuai.z - 5.98]
    : [qinhuai.x - 1.32 + tall * .96, 2.28 + .69 * tall, qinhuai.z - 3.8];
  const eye: XYZ = close
    ? [-2.68, .84, 8.06 + 5 * tall]
    : [7.25 - tall * 2, 2.73 + .39 * tall, 15.88 + 4.65 * tall];
  const position = target.map((n,i) => n + eye[i]) as XYZ;
  return {target, position};
}
