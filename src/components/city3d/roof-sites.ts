import type { Vector2 } from 'three';
import { districts } from './districts';

export const ROOF_LIMIT = { real: 3072, filler: 1024 };
export const ROOF_STRIDE = 8;
export const COMPACT_ROOF_LIMIT = 640;

// Anchors from the original parcel survey. The new observation deck or
// landmark can be several kilometres from the pedestrian / office centre.
const businessDistricts:Partial<Record<string,readonly [number,number]>>={
  'jp-osaka':[-124.34,-247.02],
  'jp-kyoto':[-42.82,235.43],
  'vn-hanoi':[220.7,-173.1],
  'it-florence':[15.4,-12.39],
  'es-seville':[-22.58,-13],
  'mx-mexico-city':[-130.46,46.08],
  'es-madrid':[-103.84,61.49],
  'cu-havana':[-12.27,-49.3],
  'at-vienna':[22.12,-39.06],
  'cz-prague':[20.15,-8.26],
  'hu-budapest':[29.85,-8.81],
  'de-munich':[28.1,15.76],
  'dk-copenhagen':[61.99,21.36],
  'se-stockholm':[8.44,65.51],
  'gb-edinburgh':[16.03,22.29],
  'it-milan':[8.42,9.12],
  'ca-montreal':[96.29,8.01],
  'ca-vancouver':[56.47,3.51],
  'us-philadelphia':[0.36,41.36],
  'de-hamburg':[-37.94,95.58],
  'ie-dublin':[-19.84,3.14],
  'be-brussels':[137.97,131.69],
  'pl-krakow':[-4.65,-18.34],
  'pt-lisbon':[-119.54,152.89],
  'no-oslo':[14.54,14.18],
  'nz-wellington':[-27.96,-118.44],
  'th-chiang-mai':[147.77,69.69],
  'cn-lijiang':[-20.65,-29.57],
  'tw-tainan':[68.76,-81.38],
  'kh-phnom-penh':[-18.6,-66.5],
  'us-st-louis':[218.1,2.8],
  'us-denver':[-31.25,-38.65],
  'cl-santiago':[-141.94,35.08],
  'it-naples':[-33.24,23.87],
  'ch-zurich':[19.33,1.7],
  'gb-oxford':[-36.76,-38.72],
  'gb-bath':[8.61,-4.43],
  'is-reykjavik':[27.91,-22.48],
  'jp-naha':[5.3,-0.6],
  'jp-hiroshima':[88.78,-50.11],
  'cn-yueyang':[-103.68,-130.14],
  'fr-nice':[-56.24,52.49],
  'cn-changchun':[-111.84,94.72],
  'cn-wenzhou':[-406.06,480.2],
  'gb-belfast':[5.98,24.43],
  'fi-helsinki':[42.26,33.66],
  'gb-bristol':[-38.3,50.78],
  'gb-liverpool':[12.06,82.68],
  'gb-cambridge':[60.02,4.08],
  'us-honolulu':[52.89,156.49],
  'za-cape-town':[28.7,-118.6],
  'jp-sapporo':[21.3,54.96],
  'kr-jeju':[-13.77,-188.88],
  'tw-hualien':[40.2,60.98],
  'gb-manchester':[77.75,-1.73],
  'gb-birmingham':[-46.15,-8.82],
  'gb-glasgow':[37.68,8.36],
  'gb-york':[-21.1,-2.08],
  'ae-abu-dhabi':[266.26,168.76],
  'ma-marrakesh':[75.17,93.52],
  'np-kathmandu':[-67.33,-59.08],
  'co-bogota':[28.9,248.2],
  'us-baltimore':[-4.97,7.3],
  'us-houston':[138.24,-151.99],
  'ng-lagos':[-133.52,29.35],
  'gb-cardiff':[-4.79,-34.85],
  'ru-moscow':[-504.97,16.65],
  'tr-istanbul':[-36.23,-199.72],
  'ru-saint-petersburg':[49.01,-56.02],
  'id-jakarta':[13.88,265.75],
  'in-mumbai':[9,27.45],
  'in-new-delhi':[-78.73,-171.14],
  'ph-manila':[-265.27,-278.02],
  'vn-ho-chi-minh-city':[46.61,90.29],
  'br-sao-paulo':[111.61,-77.09],
  'ar-buenos-aires':[205,64.8],
  'br-rio-de-janeiro':[121.04,-336.08],
  'au-melbourne':[-8.93,-20.51],
  'au-sydney':[-52.82,40.71],
  'th-bangkok':[252.33,-10.82],
  'it-rome':[-12.86,-11.43],
  'it-venice':[37.38,5.1],
  'es-barcelona':[-25.49,10.47],
  'nl-amsterdam':[2.48,-27.62],
  'us-boston':[-1.04,63.26],
  'us-los-angeles':[211.99,284.87], 'us-san-francisco':[269.09,-141.21],
  'us-seattle':[-1.92,64.42], 'my-kuala-lumpur':[207.83,90.37],
  'de-berlin':[-100.86,58.87], 'kr-seoul':[-27.68,-111.44], 'kr-busan':[-277.42,-232.05],
};

export function roofFocus(cityId?: string, center?: readonly [number, number]) {
  const target = districts[cityId ?? '']?.opening[0];
  const [x, z] = cityId === 'cn-hangzhou' ? [-174, 109] : target ? [target[0], target[2]] : center ?? [0, 0];
  // A landmark can be several kilometres away from the main business district.
  const skyline = center && (center[0] !== x || center[1] !== z) ? center : undefined;
  // Warm-climate blocks favour flat terraces. Existing high-rise crowns stay intact.
  const terraces = /^(ae|qa|eg|ma|in|id|sg|my|ph|th|mv|ng|br|mx|kh|vn)-/.test(cityId??'');
  return { x, z, skyline, business:businessDistricts[cityId??''], terraces, cityId, shanghai: cityId === 'cn-shanghai' };
}

function detailRadiusSquared(offices: number) {
  return offices < 12 ? 0 : Math.min(150, 40 + (offices - 12) * .55) ** 2;
}

type Site = {
  priority: number;
  x: number; y: number; z: number; tint: number;
  dx: number; dz: number; depth: number; profile: number;
};

/** Runs during extrusion, reusing the triangulated ring and the exact DEM-adjusted roof height. */
export class RoofSites {
  private sites: Site[] = [];
  private readonly limit: number;
  private nearbyOffices = 0;
  private skylineOffices = 0;
  private businessOffices = 0;
  private sharedOffices = 0;

  private businessDistance(x:number,z:number){
    const center = this.focus.business;
    return center ? (x-center[0])**2+(z-center[1])**2 : Infinity;
  }

  private skylineDistance(x: number, z: number) {
    const center = this.focus.skyline;
    return center ? (x - center[0]) ** 2 + (z - center[1]) ** 2 : Infinity;
  }

  constructor(private readonly filler: boolean, private readonly focus = roofFocus()) {
    this.limit = filler ? ROOF_LIMIT.filler : ROOF_LIMIT.real;
  }

  add(ring: Vector2[], y: number, height: number, tier: number, tint: number) {
    // Keep the original deck on complex footprints and all existing landmark crowns.
    if (ring.length !== 4 || tier === 4 || height < 4) return;
    const [a, b, c, d] = ring;
    const x = (a.x + b.x + c.x + d.x) / 4, z = (a.y + b.y + c.y + d.y) / 4;
    const distSq = (x - this.focus.x) ** 2 + (z - this.focus.z) ** 2;
    const office = !this.filler && height >= 40;
    const skylineSq = office ? this.skylineDistance(x, z) : Infinity;
    const businessSq = office ? this.businessDistance(x,z) : Infinity;
    if (distSq > 350 ** 2 && Math.min(skylineSq,businessSq) > 150 ** 2) return;
    if (businessSq <= 150 ** 2) {
      this.businessOffices++;
      if (distSq <= 150 ** 2) this.sharedOffices++;
    }
    // Use the local skyline, so a big low-rise historic centre keeps its tiled roofs.
    if (office && distSq <= 150 ** 2) this.nearbyOffices++;
    if (skylineSq <= 150 ** 2) this.skylineOffices++;
    // Shanghai's skyline model already builds custom rooflines on these towers.
    if (this.focus.shanghai && height >= 105 && a.x >= 5 && a.x <= 260 && a.y >= -250 && a.y <= -16) return;

    let origin = a, longest = 0, ux = 0, uz = 0, winding = 0;
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4], r = ring[(i + 2) % 4];
      const dx = q.x - p.x, dz = q.y - p.y;
      const turn = dx * (r.y - q.y) - dz * (r.x - q.x);
      if (Math.abs(turn) < .01 || turn * winding < 0) return;
      winding = turn;
      const lengthSq = dx * dx + dz * dz;
      if (lengthSq > longest) { origin = p; longest = lengthSq; ux = dx; uz = dz; }
    }
    const length = Math.sqrt(longest);
    ux /= length;
    uz /= length;
    const width = length * .5;
    const depth = Math.abs((x - origin.x) * uz - (z - origin.y) * ux);
    if (depth < .34 || width > 10 || depth > 6) return;

    // Scale the oriented rectangle against each edge's half-plane, including skewed lots.
    let fit = 1;
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4];
      const dx = q.x - p.x, dz = q.y - p.y;
      const reach = width * Math.abs(ux * dz - uz * dx) + depth * Math.abs(uz * dz + ux * dx);
      fit = Math.min(fit, Math.abs((p.x - x) * dz - (p.y - z) * dx) / reach);
    }
    if (fit < .82) return;
    fit *= .991;

    // Integer part selects a setback, hip, office crown or offset service room.
    // Fractional part is the rise in world units, always below one.
    const hip = height <= 22 && depth < 1.85 && tint < .53;
    const profile = hip ? 1 + Math.min(.49, depth * .38)
      : height >= 64 ? 2 + Math.min(.94, .26 + height * .0027 + tint * .21)
      : tint < .76 ? .18 + .21 * tint : 3 + .27 * tint;
    // Share one ranked pool, even when the two catchments overlap.
    const distance = height >= 64 ? Math.min(distSq, skylineSq, businessSq) : distSq;
    const priority = distance / (1 + Math.min(4, height / 38) + Math.min(2, width * depth * .23));
    this.sites.push({ priority, x, y, z, tint, dx: ux * width * fit, dz: uz * width * fit, depth: depth * fit, profile });
    if (this.sites.length === this.limit * 2) this.rank();
  }

  private rank() {
    this.sites.sort((a, b) => a.priority - b.priority);
    if (this.sites.length > this.limit) this.sites.length = this.limit;
  }

  pack() {
    this.rank();
    // More tall neighbours widen the detailed core from 400 m up to 1.5 km.
    // Select at pack time so the result is independent of tile traversal order.
    const primarySq = detailRadiusSquared(this.nearbyOffices);
    const secondarySq = detailRadiusSquared(this.skylineOffices);
    const businessRadiusSq = detailRadiusSquared(this.businessOffices);
    const officeCount = this.nearbyOffices + this.businessOffices - this.sharedOffices;
    let remaining = this.filler || !this.focus.cityId ? 0 : Math.min(320, 96 + officeCount);
    const count = this.sites.length, data = new Float32Array(count * ROOF_STRIDE);
    for (let i = 0; i < count; i++) {
      const s = this.sites[i];
      data.set([s.x, s.y, s.z, s.tint], i * 4);
      const distSq = (s.x - this.focus.x) ** 2 + (s.z - this.focus.z) ** 2;
      const detailed = Math.floor(s.profile) === 2 &&
        (distSq < primarySq || (secondarySq > 0 && this.skylineDistance(s.x, s.z) < secondarySq)
          || (businessRadiusSq > 0 && this.businessDistance(s.x,s.z) < businessRadiusSq));
      let profile = detailed ? s.profile + 2 : s.profile;
      if(!detailed && remaining>0 && i<COMPACT_ROOF_LIMIT){
        // Both variants fit inside the same inscribed rectangle. No extra instances.
        const pitched = Math.floor(s.profile)===1 || (!this.focus.terraces && s.profile<1 && s.tint<.56);
        const rise = Math.min(.89,Math.max(.19,s.depth*(pitched ? .43 : .24)));
        profile = (pitched?5:6) + rise;
        remaining--;
      }
      data.set([s.dx, s.dz, s.depth, profile], (count + i) * 4);
    }
    return data;
  }
}
