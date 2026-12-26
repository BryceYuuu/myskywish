// Keep the original West Lake panorama size at every camera distance.
export const leifeng = { x: -126.9, z: 229.9, scale: 4.85, plinth: .65 } as const;

// West Lake uses world coordinates for both the model and opening camera.
// Between two lamps on Su Causeway, with the rim inside the path.
export const suCausewayFir: [number, number, number, number] = [-229.072, .65, 199.5, 32.8];

export function leifengY(y: number) {
  return leifeng.plinth + (y - leifeng.plinth) * leifeng.scale;
}

export function onLeifengSteps(x: number, z: number) {
  return Math.abs(x - leifeng.x) < 10 && z > leifeng.z && z < leifeng.z + 40;
}

export function inLeifengGarden(x: number, z: number) {
  return Math.hypot(x - leifeng.x, z - leifeng.z) < 24 || onLeifengSteps(x, z);
}

export const causewayPotRadius = 1.92;
