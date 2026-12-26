import tidal from '../neighborhood/tide.json';
import { onPromenade } from '../huangpu';
import { leifeng, onLeifengSteps } from '../leifeng';
import { onQinhuai } from '../nanjing/river';
import { districts, quarters, withinDistrict } from '../districts';
export type ExcludeSite = readonly [x: number, z: number, radius: number, minHeight?: number];

/**
 * Pure footprint-exclusion registry (no React or Three.js imported here) so both the main thread
 * and the 3D geometry Web Worker can suppress crude OSM boxes underneath sculpted hero landmarks.
 */
export const SCULPT_EXCLUDES: Record<string, readonly ExcludeSite[]> = {
  'my-penang': [],
  'my-johor-bahru': [[-133.55,94.33,.27,0],[-130.63,94.7,.27,0]],
  'my-malacca': [[-184.55,232.7,.3,0],[-183.7,232.25,.3,0]],
  'cn-guilin': [],
  'cn-hohhot': [],
  'cn-xining': [[-19.33,-22.49,.27,0]],
  'cn-yinchuan': [],
  'eg-cairo': [],
  'gh-accra': [],
  'ke-nairobi': [],
  'nz-auckland': [],
  'pe-lima': [],
  'jp-fukuoka': [],
  'th-phuket': [[520.27,-95.6,.27,0],[526.6,-91.75,.27,0],[523.4,-94.92,.27,0]],
  'vn-da-nang': [[-7.39,-139.82,.27,0]],
  'id-bali': [],
  'qa-doha': [[200.675,68.95,.75,0]],
  'us-washington': [],
  'us-miami': [],
  'us-las-vegas': [],
  'us-atlanta': [[-8.9,-21.88,.27,0],[-12.86,-22.16,.27,0]],
  'us-san-diego': [],
  'cn-sanya': [],
  'cn-yangzhou': [],
  'cn-shaoxing': [[-52.05,17.4,.27,0]],
  'cn-luoyang': [[-86.94,-762.74,.27,0],[-78.9,-745.47,.27,0],[-82.33,-751.75,.27,0],[-81,-748.73,.27,0],[-89.67,-753.82,.27,0],[-87.3,-752.05,.27,0]],
  'cn-dali': [],
  'cn-yantai': [],
  'cn-weihai': [],
  'cn-dunhuang': [[-80.58,-256.1,.27,0]],
  'cn-kashgar': [],
  'cn-qinhuangdao': [],
  'cn-kaifeng': [],
  'cn-jingdezhen': [[19.35,-88.65,.27,0]],
  'cn-beihai': [],
  'cn-zhangye': [],
  'cn-chengde': [[106.55,-435.3,.3,0]],
  'cn-datong': [[-98.53,-117.45,.27,0]],
  'uz-samarkand': [],
  'au-perth': [],
  'mn-ulaanbaatar': [],
  'kz-almaty': [],
  'lk-colombo': [],
  'mv-male': [[-55.7,49.6,.27,0],[-56.63,54.73,.28,0]],
  'cn-shantou': [[-103.15,30.35,.27,0]],
  'cn-jiujiang': [],
  'cn-yichang': [],
  'cn-zunyi': [[-124.05,79.33,.27,0]],
  'cn-jiayuguan': [[-222.94,-27.39,.65,0]],
  'cn-turpan': [],
  'cn-taian': [],
  'cn-zhenjiang': [],
  'kh-siem-reap': [[11.9,-248.35,2.68,0],[9.5,-248.25,.45,0],[5.1,-248.385,.4,0]],
  'mm-yangon': [],
  'us-dallas': [],
  'us-austin': [],
  'us-san-antonio': [],
  'us-phoenix': [],
  'us-portland': [],
  'us-minneapolis': [],
  'us-detroit': [],
  'us-nashville': [[38.25,-8.07,.27,0]],
  'us-orlando': [],
  'us-salt-lake-city': [[-25.96,-59.9,.27,0]],
  'us-pittsburgh': [],
  'us-kansas-city': [],
  'us-charlotte': [],
  'us-cleveland': [[-37.33,-91.45,.27,0]],
  'us-san-jose': [],
  'us-sacramento': [],
  'us-anchorage': [[-58.9,-102.15,.27,0],[-58.33,-97.6,.27,0]],
  'us-tampa': [],
  'gb-newcastle': [[-23.8,-105.58,.3,0]],
  'us-indianapolis': [[98.9,24.87,.3,0]],
  'us-milwaukee': [],
  'us-memphis': [[-185.99,-421.94,.3,0]],
  'tw-taoyuan': [],
  'tw-hsinchu': [[-1.97,10.47,.27,0]],
  'tw-keelung': [],
  'tw-yilan': [[-7.5,15.71,.27,0]],
  'tw-chiayi': [],
  'tw-taitung': [[-26.7,23.4,.27,0],[-29.5,23.6,.27,0],[-28.5,25.23,.27,0]],
  'tw-nantou': [],
  'tw-miaoli': [[27.1,-33.63,.27,0]],
  'cn-jilin': [],
  'cn-luzhou': [],
  'gr-athens': [[89.39,-76.96,.3,0],[88.57,-74.31,.3,0],[112.27,-60.01,.3,0]],
  'jp-nagoya': [[41.25,-67.35,2.19,0]], 'us-new-orleans': [], 'gb-leeds': [[10.6,-1.9,1.46,0],[-5.7,-2.5,2.28,0],[-3.85,.27,1.04,0]],
  'jp-kyoto': [],
  'vn-hanoi': [],
  'it-florence': [],
  'es-seville': [],
  'mx-mexico-city': [],
  'es-madrid': [],
  'cu-havana': [],
  'at-vienna': [],
  'cz-prague': [],
  'hu-budapest': [],
  'de-munich': [],
  'dk-copenhagen': [[130.37,-18.37,.62,0]], // Mapped hull next to the Nyhavn moorings.
  'se-stockholm': [],
  'gb-edinburgh': [[51.27,-19.22,.5,0]],
  'it-milan': [],
  'ca-montreal': [],
  'ca-vancouver': [],
  'ru-saint-petersburg': [],
  'us-philadelphia': [],
  'de-hamburg': [],
  'ie-dublin': [],
  'be-brussels': [],
  'pl-krakow': [],
  'pt-lisbon': [],
  'no-oslo': [],
  'nz-wellington': [],
  'th-chiang-mai': [],
  'cn-lijiang': [],
  'tw-tainan': [],
  'kh-phnom-penh': [],
  'us-st-louis': [],
  'us-denver': [],
  'cl-santiago': [],
  'it-naples': [],
  'ch-zurich': [],
  'gb-oxford': [],
  'gb-bath': [],
  'is-reykjavik': [],
  'jp-naha': [[332.583,-24.6,.77,0],[335.775,-25.175,.57,0],[336.65,-43.05,.3,0]],
  'jp-hiroshima': [],
  'cn-yueyang': [],
  'fr-nice': [],
  'gb-belfast': [],
  'fi-helsinki': [],
  'gb-bristol': [],
  'gb-liverpool': [],
  'gb-cambridge': [],
  'us-honolulu': [],
  'za-cape-town': [],
  'jp-sapporo': [],
  'kr-jeju': [],
  'tw-hualien': [],
  'gb-manchester': [],
  'gb-birmingham': [],
  'gb-glasgow': [],
  'gb-york': [],
  'ae-abu-dhabi': [],
  'ma-marrakesh': [],
  'np-kathmandu': [],
  'co-bogota': [],
  'us-baltimore': [[11.11,56.31,.25,0],[10.44,47.51,.25,0]], // Moored hulls beside the aquarium pier.
  'us-houston': [],
  'ng-lagos': [],
  'gb-cardiff': [],
  'id-jakarta': [],
  'in-mumbai': [],
  'in-new-delhi': [
    [262.88,251.3,.3,0],[232.79,240.91,.3,0],[269.13,239.8,.3,0],
    [251.89,259.11,.3,0],[265.52,222.53,.3,0],
  ],
  'ph-manila': [],
  'vn-ho-chi-minh-city': [],
  'br-sao-paulo': [],
  'ar-buenos-aires': [],
  'br-rio-de-janeiro': [],
  'au-melbourne': [],
  'it-venice': [],
  'us-boston': [],
  'kr-busan': [],
  'cn-huaian': [], // The entire modelled canal reach uses the district boundary.
  'cn-shanghai': [
    [132, -146, 10, 0],
    [145.22, -153.56, 6.2, 4],
    [203.25, -83.29, 5.8, 4],
    [218.99, -94.57, 5.8, 4],
    [203.68, -102.25, 5.2, 4],
  ],
  'cn-hangzhou': [
    [678.55, 245.8, 8.7, 0],
    [461, 69, 24, 0],
    [leifeng.x, leifeng.z, 23, 0],
    [-306.8, 591.4, 16, 0],
  ],
  'cn-beijing': [
    [428.8, 259.8, 5.8, 4],
    [361.6, 265.6, 4.8, 4],
    [380.5, 259.6, 4.6, 4],
    [-29.0, 583.7, 7.5, 2],
    [-115.2, -640.0, 10.5, 2],
  ],
  'cn-guangzhou': [
    [196.1, 231.9, 6.5, 4],
    [212.0, 105.6, 5.4, 4],
    [183.1, 107.3, 5.2, 4],
  ],
  'cn-shenzhen': [
    [-99.3, 125.6, 6.4, 4],
    [427.4, 25.9, 5.2, 4],
    [-21.6, 53.1, 10.5, 2],
  ],
  'hk-hong-kong': [
    [-100.7, -92.6, 5.6, 4],
    [-110.6, 107.3, 5.2, 4],
    [-87.3, 175.6, 4.8, 4],
    [37.5, 166.2, 5.0, 4],
  ],
  'tw-taipei': [
    [300.6, 125.2, 6.2, 4],
    [-132.1, 105.0, 6.4, 2],
  ],
  'cn-chongqing': [
    [219.7, -137.0, 4.0, 4],
    [226.6, -135.2, 4.0, 4],
    [232.7, -132.8, 4.0, 4],
    [239.0, -129.3, 4.0, 4],
    [228.4, -141.6, 4.2, 4],
    [235.9, -138.6, 4.2, 4],
    [-453.1, 28.4, 5.4, 4],
    [137.5, -65.3, 4.8, 4],
  ],
  'cn-chengdu': [
    [211.1, -51.4, 5.4, 4],
    [88.6, 18.3, 4.6, 4],
    [76.9, 36.7, 4.6, 4],
  ],
  'cn-wuhan': [
    [-70.0, 170.2, 5.4, 2],
    [70.7, -285.4, 5.6, 4],
    [-674.0, -405.0, 5.4, 4],
  ],
  'cn-nanjing': [
    [-1.1, 102.4, 5.6, 4],
    [18.4, 276.3, 5.0, 4],
    [-309.5, 47.0, 5.2, 4],
  ],
  // Batch 4A — European World Metros (8 cities)
  'fr-paris': [
    [-223.3, 19.1, 7.2, 4],
    [-219.7, -152.5, 5.2, 2],
    [92.3, -6.6, 8.2, 2],
    [182.4, 77.4, 6.2, 2],
    [132.6, -295.1, 6.2, 2],
    [-22.4, 197.6, 4.8, 4],
  ],
  'gb-london': [
    [-101.2, 69.6, 4.0, 2],
    [-66.5, 40.9, 6.5, 2],
    [162.8, 27.6, 6.2, 4],
    [80.4, -75.2, 7.2, 2],
    [240.3, 15.8, 6.5, 2],
  ],
  'it-rome': [
    [101.1, 75.2, 9.2, 2],
    [-216.3, -57.5, 9.8, 2],
    [-25.7, -17.7, 5.5, 2],
  ],
  'es-barcelona': [
    [78.5, -128.2, 7.5, 2],
  ],
  'de-berlin': [
    [131.4, -64.1, 5.8, 4],
    [-83.3, -14.4, 5.2, 2],
  ],
  'tr-istanbul': [
    [-82.3, 126.0, 8.5, 2],
    [-218.4, 42.0, 7.8, 2],
    [-133.5, -61.9, 3.6, 2],
  ],
  'ru-moscow': [
    [5.0, -21.0, 6.2, 2],
    [-90.8, 81.8, 7.2, 2],
    [-515.4, 23.2, 5.6, 4],
  ],
  'nl-amsterdam': [
    [-66.6, 110.5, 6.5, 2],
    [117.6, -45.3, 5.8, 2],
  ],
  // Batch 4B — North American World Metros (6 cities)
  'us-new-york': [
    [-195.6, 276.3, 6.4, 4],
    [36.6, -115.2, 6.2, 4],
    [-44.9, 365.8, 5.5, 2],
  ],
  'us-san-francisco': [
    [-341.5, -514.5, 8.0, 2],
    [378.8, -163.4, 5.8, 4],
  ],
  'us-chicago': [
    [-8.6, 67.4, 6.4, 4],
    [97.0, 25.4, 3.8, 1],
  ],
  'us-seattle': [
    [-107.4, -60.9, 5.4, 4],
  ],
  'us-los-angeles': [
    [235.8, 264.5, 5.6, 4],
    [278.5, 217.8, 5.6, 2],
    [-188.1, -479.7, 6.2, 2],
  ],
  'ca-toronto': [
    [-16.9, 137.2, 6.4, 4],
    [-33.25, 149.0, 9.6, 0], // Rogers Centre and its southern wing
  ],
  // Batch 4C — Asia-Pacific & Middle East World Metros (8 cities)
  'jp-tokyo': [
    [-86.8, 269.7, 6.2, 4],
    [503.6, -299.6, 7.0, 4],
    [377.1, -351.5, 4.2, 2],
  ],
  'jp-osaka': [
    [194.1, -80.7, 6.2, 2],
    [11.9, 304.0, 4.2, 2],
    [76.7, 375.8, 5.6, 4],
  ],
  'kr-seoul': [
    [28.2, 42.0, 4.8, 2],
    [-70.6, -271.9, 7.2, 2],
  ],
  'sg-singapore': [
    [174.7, 95.1, 11.5, 4],
    [207.0, 115.0, 7.2, 1],
  ],
  'my-kuala-lumpur': [
    [128.9, -87.3, 8.8, 4],
    [8.5, 91.3, 6.5, 4],
    [42.2, -31.0, 5.2, 4],
  ],
  'ae-dubai': [
    [-109.2, 307.3, 7.8, 4],
    [154.1, -115.0, 6.5, 2],
  ],
  'au-sydney': [
    [-53.03,-115.65,2.7,0],[-26.85,-165.5,2.7,0],
    [2.8, -90.6, 7.8, 2],
    [-54.2, 55.5, 5.0, 4],
  ],
  'th-bangkok': [
    [-256.3, -55.3, 7.5, 2],
    [-283.3, 14.4, 5.5, 2],
    [-48.4, 193.4, 5.2, 4],
  ],
  // Batch 2 — China New-Tier-1 & Strong Tier-2 Cities + Macau (17 cities)
  'cn-xian': [
    [128.8, 390.2, 5.2, 2],
    [-70.8, -66.3, 5.4, 2],
    [-108.6, -77.4, 5.4, 2],
    [-64.4, 44.2, 6.2, 2],
  ],
  'cn-suzhou': [
    [235.3, -98.3, 8.8, 4],
    [595.2, -156.8, 6.2, 4],
    [-711.6, -244.5, 4.2, 2],
  ],
  'cn-tianjin': [
    [-168.2, -256.9, 6.2, 2],
    [-213.0, 421.0, 5.8, 4],
    [-31.5, 14.5, 5.4, 4],
  ],
  'cn-changsha': [[119.72,84.06,.27,0],
    [83.6, -3.9, 6.2, 4],
    [95.1, -12.2, 5.2, 4],
    [111.4, 70.9, 4.5, 2],
  ],
  'cn-qingdao': [
    [166.4, 63.9, 4.2, 1],
    [41.4, 149.6, 5.8, 4],
    [-416.9, 91.4, 4.0, 2],
  ],
  'cn-zhengzhou': [
    [284.6, -165.0, 5.8, 4],
    [300.3, 357.3, 5.8, 4],
    [-273.7, 107.5, 4.5, 2],
  ],
  'cn-xiamen': [
    [-68.2, 289.5, 5.6, 4],
    [-57.8, 300.6, 5.4, 4],
    [-197.1, -28.2, 5.4, 4],
    [-277.9, 221.2, 3.8, 2],
  ],
  'cn-ningbo': [
    [569.0, 123.9, 5.8, 4],
    [105.0, 53.6, 4.8, 4],
    [-52.1, -6.7, 5.0, 2],
  ],
  'cn-dalian': [
    [-326, 371, 6.0, 1],
    [495.9, -161.3, 5.2, 4],
  ],
  'cn-shenyang': [
    [83.4, 100.6, 5.5, 2],
    [-92.3, 313.5, 5.8, 4],
  ],
  'cn-hefei': [
    [-414.0, 584.6, 5.4, 4],
    [-58.3, 27.6, 4.8, 4],
    [162.5, -44.8, 4.4, 2],
  ],
  'cn-fuzhou': [
    [31.9, -68.2, 4.2, 2],
    [-89.7, -35.5, 4.2, 2],
  ],
  'cn-jinan': [
    [695.1, -50.6, 5.8, 4],
    [33.2, -100.2, 5.4, 2],
    [-13.3, 37.8, 3.6, 1],
  ],
  'cn-foshan': [
    [15.1, 182.4, 5.2, 4],
    [-118.2, -20.4, 6.2, 2],
    [53.6, 681.5, 5.0, 4],
  ],
  'cn-dongguan': [
    [83.3, 174.8, 6.0, 4],
    [-122.6, 353.3, 6.0, 4],
  ],
  'cn-wuxi': [
    [80.2, -254.8, 5.6, 4],
    [219.45, -30.9, 3.8, 1],
  ],
  'mo-macau': [
    [-187.7, -108.4, 5.4, 4],
    [-146.1, -306.3, 4.5, 2],
    [-264.3, 40.1, 5.4, 4],
  ],
  // Batch 3 — China Tier-2 & Provincial Capital Cities + Kaohsiung/Taichung (17 cities)
  'cn-harbin': [
    [-104.1, -35.4, 6.2, 2],
    [304.7, 208.8, 6.0, 4],
    [-183.9, -151.3, 3.6, 1],
  ],
  'cn-changchun': [
    [-78.9, 80.7, 5.4, 4],
    [-75.1, 106.2, 4.8, 4],
    [97.9, -197.4, 6.2, 2],
  ],
  'cn-kunming': [
    [111.0, 3.2, 5.6, 4],
    [5.2, 329.8, 5.2, 4],
    [4.8, 315.5, 5.2, 4],
    [-389.7, 153.0, 4.6, 2],
    [5.3, 89.0, 4.2, 2],
  ],
  'cn-nanning': [
    [627.4, 1.2, 5.8, 4],
    [655.9, 7.8, 5.4, 4],
    [354.0, 217.3, 4.4, 2],
  ],
  'cn-guiyang': [
    [-344.6, 156.1, 5.6, 4],
    [-353.6, 150.8, 5.6, 4],
    [5.7, -24.3, 4.2, 2],
  ],
  'cn-nanchang': [
    [-144.0, -89.6, 6.4, 2],
    [-392.0, -161.6, 5.4, 4],
    [-395.7, -151.5, 5.4, 4],
    [48.4, 119.7, 4.2, 2],
  ],
  'cn-taiyuan': [
    [357.4,200.83,.3,0],
    [360.9, 211.8, 8.2, 2],
    [-306.2, 94.3, 5.2, 4],
  ],
  'cn-shijiazhuang': [
    [178.4, 276.7, 5.8, 4],
    [78.1, 61.9, 5.2, 4],
  ],
  'cn-haikou': [
    [-153.6, -193.8, 6.0, 2],
    [-519.7, 161.7, 5.2, 4],
  ],
  'cn-lanzhou': [
    [41.4, -53.6, 5.0, 1],
    [6.4, -112.3, 4.2, 2],
    [293.9, 65.8, 5.4, 4],
  ],
  'cn-wenzhou': [
    [208.2, -117.7, 5.8, 4],
    [7.9, 7.9, 5.4, 4],
    [-172.7, -236.9, 7.5, 2],
  ],
  'cn-quanzhou': [
    [-90.4, -131.1, 7.8, 2],
    [266.6, 201.8, 5.6, 4],
  ],
  'cn-zhuhai': [
    [303.9, -22.1, 9.2, 2],
  ],
  'tw-kaohsiung': [
    [104.4, 147.9, 6.4, 4],
    [67.4, -637.8, 6.8, 2],
  ],
  'tw-taichung': [
    [195.69,52.01,.3,0],[195.11,70.12,.3,0],
    [191.8, 59.9, 4.6, 1],
    [-292.9, -124.6, 5.0, 4],
  ],
  'cn-lhasa': [
    [-35.3, -63.5, 11.5, 2],
    [99.3, -9.7, 6.8, 2],
  ],
  'cn-urumqi': [
    [-65.5, -130.1, 4.4, 2],
    [40.4, 178.2, 7.6, 2],
  ],
};

// Width and depth of the full paired quays in district coordinates.
export const canals:Partial<Record<string,readonly[number,number]>>={
  'cn-yangzhou':[15.4,12.6],'cn-wuxi':[11,15.5],'cn-shaoxing':[10.8,13.7],
};

/** Returns an OSM building exclusion predicate for cities that have custom sculpted hero landmarks. */
export function getSculptExclude(cityId?: string): ((cx: number, cz: number, heightWorld: number, filler?:boolean) => boolean) | undefined {
  if (!cityId) return undefined;
  const keys=(tidal as Record<string,number[]>)[cityId];
  const flooded=keys?new Set(keys):undefined;
  const sites = SCULPT_EXCLUDES[cityId];
  if (!sites) return undefined;
  const district = quarters[cityId] ? undefined : districts[cityId];
  const banks=canals[cityId];
  const angle=district?.site[4]??0, cos=Math.cos(angle),sin=Math.sin(angle);
  return (cx: number, cz: number, heightWorld: number, filler=false) => {
    if(filler&&flooded?.has(Math.round(cx*10)*65536+Math.round(cz*10)))return true;
    // Two synthetic office towers intersect the dolly out of Beale Street.
    if (filler && cityId === 'us-memphis' &&
        (Math.hypot(cx+172.75,cz+403.48)<.15 || Math.hypot(cx+169.63,cz+403.73)<.15)) return true;
    if (banks && district) {
      const dx=cx-district.site[0],dz=cz-district.site[1];
      if(Math.abs(dx*cos-dz*sin)<banks[0] && Math.abs(dx*sin+dz*cos)<banks[1])return true;
    }
    // The Datong city-wall outline is a kilometre-wide courtyard containing
    // the entire old town. Extruding it as a 48 m office buries the streets.
    if(cityId==='cn-datong' && Math.abs(cx+42.147)<.05 && Math.abs(cz+127.94)<.05)return true;
    if (cityId === 'cn-shanghai' && onPromenade(cx,cz)) return true;
    if (cityId === 'cn-hangzhou' && onLeifengSteps(cx,cz)) return true;
    // Footprints can overlap the outer wall even with a centroid on the next street.
    if (cityId === 'cn-nanjing' && onQinhuai(cx,cz,2.1)) return true;
    if (district && cityId==='us-new-orleans') {
      // The map includes infill on the lawns. Keep the buildings on the
      // far side of Chartres, clearing only the rotated park to the river.
      const [x,z,,,yaw]=district.site, dx=cx-x,dz=cz-z;
      const cross=dx*Math.cos(yaw)-dz*Math.sin(yaw);
      const along=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      if(Math.abs(cross)<5.32 && along>3.4 && along<12.94)return true;
    }
    if (district && cityId==='gb-edinburgh'){
      const [x,z,,,yaw]=district.site,dx=cx-x,dz=cz-z;
      const along=dx*Math.cos(yaw)-dz*Math.sin(yaw),across=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      // Mapped centroids for the station, Scott Monument and the corner block
      // projecting over the north pavement. Leave the rest of the block intact.
      if(Math.hypot(along-11.38,across-.92)<.55 ||
         Math.hypot(along-23.84,across-1.31)<.48 ||
         Math.hypot(along-37.23,across-9.66)<.58)return true;
      if(along > -16 && along < 62 && across > 2.92 && across < 8.4)return true;
      if(along > -17 && along < -3 && across > -.9 && across < 3.2)return true;
    }
    if (district && (withinDistrict(district,cx,cz) || (district.secondary && withinDistrict(district.secondary,cx,cz)))) return true;
    for (const [x, z, r, minH = 4] of sites) {
      if (heightWorld >= minH && Math.hypot(cx - x, cz - z) < r) return true;
    }
    return false;
  };
}

/** List of all city IDs currently equipped with custom sculpted 3D landmark packs. */
export const SCULPTED_CITY_IDS = Object.keys(SCULPT_EXCLUDES);
