import type { GlobePoint, Idea, Place } from './types';

export interface GeographicGroup extends GlobePoint {
  level: 'country' | 'region' | 'city';
  country: string;
  children: GeographicGroup[];
  coarse?: boolean;
}

/** Curated membership for our finite location catalogue; unknown membership stays at country level.
 * Representative coordinates still come from Natural Earth (docs/assets.md). We intentionally
 * do not infer provinces from proximity or reuse obsolete/ambiguous Natural Earth admin labels.
 */
const REGIONS: Record<string, string> = {
  'cn-beijing':'北京','cn-shanghai':'上海','cn-tianjin':'天津','cn-chongqing':'重庆',
  'cn-harbin':'黑龙江','cn-changchun':'吉林','cn-shenyang':'辽宁','cn-dalian':'辽宁',
  'cn-shijiazhuang':'河北','cn-taiyuan':'山西','cn-hohhot':'内蒙古','cn-jinan':'山东','cn-qingdao':'山东',
  'cn-nanjing':'江苏','cn-suzhou':'江苏','cn-hangzhou':'浙江','cn-ningbo':'浙江','cn-hefei':'安徽',
  'cn-fuzhou':'福建','cn-xiamen':'福建','cn-nanchang':'江西','cn-zhengzhou':'河南','cn-wuhan':'湖北',
  'cn-changsha':'湖南','cn-guangzhou':'广东','cn-shenzhen':'广东','cn-nanning':'广西','cn-guilin':'广西',
  'cn-haikou':'海南','cn-chengdu':'四川','cn-guiyang':'贵州','cn-kunming':'云南','cn-lhasa':'西藏',
  'cn-xian':'陕西','cn-lanzhou':'甘肃','cn-xining':'青海','cn-yinchuan':'宁夏','cn-urumqi':'新疆',
  'us-boston':'马萨诸塞州','us-chicago':'伊利诺伊州','us-los-angeles':'加利福尼亚州','us-san-francisco':'加利福尼亚州','us-new-york':'纽约州','us-seattle':'华盛顿州',
  'ca-toronto':'安大略省','ca-vancouver':'不列颠哥伦比亚省','au-melbourne':'维多利亚州','au-sydney':'新南威尔士州',
  'jp-tokyo':'东京都','jp-kyoto':'京都府','fr-paris':'法兰西岛','de-berlin':'柏林',
  'jp-osaka':'大阪府','jp-sapporo':'北海道','jp-fukuoka':'福冈县','jp-naha':'冲绳县','us-washington':'哥伦比亚特区','us-miami':'佛罗里达州','us-las-vegas':'内华达州','us-philadelphia':'宾夕法尼亚州','us-houston':'得克萨斯州','us-atlanta':'佐治亚州','us-san-diego':'加利福尼亚州','us-honolulu':'夏威夷州','us-new-orleans':'路易斯安那州','us-denver':'科罗拉多州',
  'cn-sanya':'海南','cn-zhuhai':'广东','cn-wuxi':'江苏','cn-yangzhou':'江苏','cn-shaoxing':'浙江','cn-quanzhou':'福建','cn-luoyang':'河南','cn-dali':'云南','cn-lijiang':'云南','cn-yantai':'山东','cn-weihai':'山东','it-venice':'威尼托','it-florence':'托斯卡纳','it-milan':'伦巴第','de-munich':'巴伐利亚',
  'cn-dunhuang':'甘肃','cn-kashgar':'新疆','cn-qinhuangdao':'河北','cn-kaifeng':'河南','cn-jingdezhen':'江西','cn-beihai':'广西','cn-zhangye':'甘肃','cn-chengde':'河北','cn-datong':'山西','br-rio-de-janeiro':'里约热内卢州','ca-montreal':'魁北克省','au-perth':'西澳大利亚州',
  'cn-foshan':'广东','cn-dongguan':'广东','cn-wenzhou':'浙江','cn-shantou':'广东','cn-jiujiang':'江西','cn-yueyang':'湖南','cn-yichang':'湖北','cn-zunyi':'贵州','cn-jiayuguan':'甘肃','cn-turpan':'新疆','cn-taian':'山东','cn-zhenjiang':'江苏','jp-nagoya':'爱知县','jp-hiroshima':'广岛县','fr-nice':'普罗旺斯-阿尔卑斯-蓝色海岸','es-seville':'安达卢西亚','it-naples':'坎帕尼亚',
  'us-dallas':'得克萨斯州','us-austin':'得克萨斯州','us-san-antonio':'得克萨斯州','us-phoenix':'亚利桑那州','us-portland':'俄勒冈州','us-minneapolis':'明尼苏达州','us-detroit':'密歇根州','us-nashville':'田纳西州','us-orlando':'佛罗里达州','us-salt-lake-city':'犹他州','us-pittsburgh':'宾夕法尼亚州','us-baltimore':'马里兰州','us-st-louis':'密苏里州','us-kansas-city':'密苏里州','us-charlotte':'北卡罗来纳州','us-cleveland':'俄亥俄州','us-san-jose':'加利福尼亚州','us-sacramento':'加利福尼亚州','us-anchorage':'阿拉斯加州','us-tampa':'佛罗里达州',
  'us-indianapolis':'印第安纳州','us-milwaukee':'威斯康星州','us-memphis':'田纳西州','cn-jilin':'吉林','cn-luzhou':'四川',
  'it-rome':'拉齐奥','es-barcelona':'加泰罗尼亚','es-madrid':'马德里自治区','br-sao-paulo':'圣保罗州',
};

export function regionForLocation(place: Place): string | undefined {
  if (place.level === 'country') return undefined;
  return REGIONS[place.id.replace('cn-region-', 'cn-')];
}

function makeGroup(id: string, name: string, level: GeographicGroup['level'], country: string, ideas: Idea[], coarse = false): GeographicGroup {
  // Spherical averaging avoids placing a group crossing 180° on the opposite side of Earth.
  let x = 0, y = 0, z = 0;
  for (const idea of ideas) {
    const p = idea.location!; const lat = p.lat * Math.PI / 180; const lng = p.lng * Math.PI / 180;
    x += Math.cos(lat) * Math.cos(lng); y += Math.sin(lat); z += Math.cos(lat) * Math.sin(lng);
  }
  return { id, name, level, country, ideas, count: ideas.length, lat: Math.atan2(y, Math.hypot(x,z))*180/Math.PI, lng: Math.atan2(z,x)*180/Math.PI, children: [], coarse };
}

function buckets(ideas: Idea[], key: (idea: Idea) => string) {
  const result = new Map<string, Idea[]>();
  ideas.forEach(idea => { const k = key(idea); const bucket = result.get(k); if (bucket) bucket.push(idea); else result.set(k, [idea]); });
  return result;
}

export function geographicGroups(points: GlobePoint[]): GeographicGroup[] {
  const unique = new Map<string, Idea>();
  points.forEach(point => point.ideas.forEach(idea => { if (idea.location) unique.set(idea.id, idea); }));
  const countries = buckets([...unique.values()], idea => idea.location!.country);
  return [...countries].map(([country, ideas]) => {
    const displayName = ({ CN: '中国', KR: '韩国', US: '美国', GB: '英国' } as Record<string,string>)[country] ?? ideas[0].location!.countryName;
    const node = makeGroup(`country:${country}`, displayName, 'country', country, ideas);
    const provinces = buckets(ideas, idea => regionForLocation(idea.location!) ?? '');
    for (const [region, residents] of provinces) {
      if (!region) {
        // If no reliable finer membership exists, keep content together at the country level.
        if (provinces.size > 1) node.children.push(makeGroup(`${node.id}:coarse`, `${node.name} · 其他已标注地点`, 'country', country, residents, true));
        continue;
      }
      const child = makeGroup(`${node.id}:region:${region}`, region, 'region', country, residents);
      for (const [city, wishes] of buckets(residents, idea => idea.location!.level === 'city' ? idea.location!.id : '')) {
        if (!city) {
          child.children.push(makeGroup(`${child.id}:coarse`, `${region} · 仅标注区域`, 'region', country, wishes, true));
        } else child.children.push(makeGroup(`${child.id}:city:${city}`, wishes[0].location!.name, 'city', country, wishes));
      }
      node.children.push(child);
    }
    return node;
  }).sort((a,b) => b.count-a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function resolveGeographicPath(groups: GeographicGroup[], ids: string[]): GeographicGroup[] {
  const path: GeographicGroup[] = [];
  let children = groups;
  for (const id of ids) {
    const node = children.find(group => group.id === id);
    if (!node) break;
    path.push(node); children = node.children;
  }
  return path;
}

export const isWishDestination = (group: GeographicGroup) => group.count <= 3 || group.children.length === 0 || Boolean(group.coarse);
