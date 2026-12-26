/** The city artwork and every wish use this same, aspect-correct world. */
export const SKY_WORLD = { width: 4200, height: 4200 * 941 / 1672 } as const;
export type SkyViewport = { width: number; height: number };
export type SkyCamera = { x: number; y: number; scale: number };
export type SkyBounds = { left: number; top: number; right: number; bottom: number };
export type SkyPoint = { id: string; x: number; y: number; variant: number };
export type SkyNode = { key: string; x: number; y: number; count: number; variant: number; bounds: SkyBounds; point?: SkyPoint; children?: SkyNode[] };
export type SkyIndex = { root: SkyNode | null; points: Map<string, SkyPoint>; count: number };
export const SKY_MAX_SCALE = 7;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
function hash(id: string) {
  let result = 2166136261;
  for (let i = 0; i < id.length; i++) result = Math.imul(result ^ id.charCodeAt(i), 16777619);
  return result >>> 0;
}
export function minimumSkyScale(view: SkyViewport) { return Math.max(view.width / SKY_WORLD.width, view.height / SKY_WORLD.height); }
export function clampSkyCamera(camera: SkyCamera, view: SkyViewport): SkyCamera {
  const scale = clamp(camera.scale, minimumSkyScale(view), SKY_MAX_SCALE);
  const halfWidth = view.width / scale / 2, halfHeight = view.height / scale / 2;
  return { scale, x: clamp(camera.x, halfWidth, SKY_WORLD.width - halfWidth), y: clamp(camera.y, halfHeight, SKY_WORLD.height - halfHeight) };
}
export function initialSkyCamera(view: SkyViewport, focus = .5): SkyCamera {
  return clampSkyCamera({ x: SKY_WORLD.width * focus, y: SKY_WORLD.height * .47, scale: minimumSkyScale(view) * 1.22 }, view);
}
export function skyToScreen(point: {x: number;y: number}, camera: SkyCamera, view: SkyViewport) {
  return { x: (point.x - camera.x) * camera.scale + view.width / 2, y: (point.y - camera.y) * camera.scale + view.height / 2 };
}
export function screenToSky(point: {x: number;y: number}, camera: SkyCamera, view: SkyViewport) {
  return { x: camera.x + (point.x - view.width / 2) / camera.scale, y: camera.y + (point.y - view.height / 2) / camera.scale };
}
export function zoomSkyCamera(camera: SkyCamera, view: SkyViewport, scale: number, anchor = {x: view.width / 2, y: view.height / 2}): SkyCamera {
  const target = clamp(scale, minimumSkyScale(view), SKY_MAX_SCALE), world = screenToSky(anchor, camera, view);
  return clampSkyCamera({ scale: target, x: world.x - (anchor.x - view.width / 2) / target, y: world.y - (anchor.y - view.height / 2) / target }, view);
}
export function skyViewportBounds(camera: SkyCamera, view: SkyViewport, padding = 0): SkyBounds {
  return { left: camera.x - (view.width / 2 + padding) / camera.scale, right: camera.x + (view.width / 2 + padding) / camera.scale, top: camera.y - (view.height / 2 + padding) / camera.scale, bottom: camera.y + (view.height / 2 + padding) / camera.scale };
}
/** Stable for identical IDs regardless of API ordering. Jittered cells avoid coincident wishes. */
export function createSkyIndex(ids: readonly string[], focus = .5): SkyIndex {
  const unique = [...new Set(ids)].sort(), total = unique.length;
  if (!total) return { root: null, points: new Map(), count: 0 };
  const sparse = total <= 24;
  const columns = Math.max(1, Math.ceil(Math.sqrt(total * (sparse ? .72 : 2.8))));
  const rows = Math.ceil(total / columns);
  const width = sparse ? Math.min(1100, 420 + columns * 130) : SKY_WORLD.width * .88;
  const height = sparse ? Math.min(1080, 420 + rows * 130) : SKY_WORLD.height * .56;
  const originX = clamp(SKY_WORLD.width * focus - width / 2, 180, SKY_WORLD.width - width - 180);
  const originY = SKY_WORLD.height * (sparse ? .22 : .13);
  const points = unique.map((id, index): SkyPoint => {
    const value = hash(id), col = index % columns, row = Math.floor(index / columns);
    const actualColumns = row === rows - 1 ? Math.min(columns, total - row * columns) : columns;
    const rowOffset = (columns - actualColumns) / 2;
    return { id, x: originX + (col + rowOffset + .5 + ((value & 255) / 255 - .5) * .42) * width / columns,
      y: originY + (row + .5 + (((value >>> 8) & 255) / 255 - .5) * .38) * height / rows, variant: value % 17 };
  });
  function branch(items: SkyPoint[], key: string): SkyNode {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity, x = 0, y = 0;
    for (const point of items) { left = Math.min(left, point.x); right = Math.max(right, point.x); top = Math.min(top, point.y); bottom = Math.max(bottom, point.y); x += point.x; y += point.y; }
    const variant=hash(key);
    const node: SkyNode = { key, x: x / items.length, y: y / items.length, count: items.length, variant, bounds: {left,top,right,bottom} };
    if(items.length>1){
      node.x=clamp(node.x+(skyNoise(variant,13)-.5)*(right-left)*.34,left+(right-left)*.28,right-(right-left)*.28);
      node.y=clamp(node.y+(skyNoise(variant,71)-.5)*(bottom-top)*.34,top+(bottom-top)*.28,bottom-(bottom-top)*.28);
    }
    if (items.length === 1) { node.point = items[0]; return node; }
    // Split the longest axis: unlike fixed quadrants, this keeps projected clusters square enough to touch.
    const horizontal = right - left >= bottom - top, split=.38+skyNoise(variant,109)*.24;
    const mid = horizontal ? left+(right-left)*split : top+(bottom-top)*split;
    const buckets: SkyPoint[][] = [[],[]];
    for (const item of items) buckets[(horizontal ? item.x : item.y) >= mid ? 1 : 0].push(item);
    node.children = buckets.flatMap((bucket, index) => bucket.length ? [branch(bucket, `${key}${index}`)] : []);
    return node;
  }
  return { root: branch(points, 'r'), points: new Map(points.map(point => [point.id, point])), count: total };
}
/** Traversal cost follows visible nodes, not all wishes. Each returned count is exact. */
export function querySky(index: SkyIndex, bounds: SkyBounds, scale: number, clusterPixels = 100): SkyNode[] {
  const result: SkyNode[] = [];
  function visit(node: SkyNode) {
    const b = node.bounds;
    if (b.right < bounds.left || b.left > bounds.right || b.bottom < bounds.top || b.top > bounds.bottom) return;
    const centerVisible = node.x >= bounds.left && node.x <= bounds.right && node.y >= bounds.top && node.y <= bounds.bottom;
    if (node.point || (scale < SKY_MAX_SCALE && Math.max(b.right - b.left, b.bottom - b.top) * scale <= clusterPixels)) { if (centerVisible) result.push(node); return; }
    node.children?.forEach(visit);
  }
  if (index.root) visit(index.root);
  return result;
}
export function approachSkyCluster(node: SkyNode, camera: SkyCamera, view: SkyViewport): SkyCamera {
  const fit = Math.min((view.width - 120) / Math.max(1, node.bounds.right - node.bounds.left), (view.height - 220) / Math.max(1, node.bounds.bottom - node.bounds.top));
  return clampSkyCamera({ x: node.x, y: node.y, scale: Math.max(camera.scale * 1.8, fit) }, view);
}

/** Stable optical depth and bounded cluster anchors avoid a screen-space grid. */
export function skyNoise(seed: number, salt: number) {
  let value=Math.imul(seed ^ salt,0x45d9f3b);value=Math.imul(value ^ (value>>>16),0x45d9f3b);
  return ((value ^ (value>>>16))>>>0)/4294967295;
}
export function skyClusterPixels(small: boolean, count = Infinity) {return count<=128?(small?86:112):(small?185:250);}
export function skyClusterAppearance(node: SkyNode, scale: number) {
  const depth=skyNoise(node.variant,239), requested=48+depth*54;
  // Keep the complete hit area inside the cluster's disjoint world bounds whenever they are large enough.
  const availableX=Math.min(node.x-node.bounds.left,node.bounds.right-node.x)*2*scale-8;
  const availableY=Math.min(node.y-node.bounds.top,node.bounds.bottom-node.y)*2*scale-8;
  const width=Math.max(44,Math.min(requested,availableX,availableY/1.32));
  return {width,height:width*1.32,depth,tilt:(skyNoise(node.variant,479)-.5)*14,opacity:.55+depth*.45};
}
