import type { Idea } from './types';
import type { MapPlace } from './map-geography';
import { placeEnvironment, type EnvironmentKind } from './place-environment';
import { findLocation } from './locations';
import type { FloatingCityProfile } from './floating-city-types';
import { FLOATING_CITY_PROFILES } from './floating-city-profiles';

export interface CityScene {
  id: string;
  city: string;
  focus: number;
  waterline: number;
  image: string;
  dayImage: string;
  environmentKind?: EnvironmentKind;
  specific: boolean;
  theme?: 'original' | 'warm' | 'cool';
  motionIntensity?: number;
  customArtwork?: boolean;
  configurationRevision?: number;
  presentation?: 'floating-city';
  panoramaImage?: string;
  panoramaDayImage?: string;
  floatingProfile?: FloatingCityProfile;
}
const scene = (id: string, city: string, focus = .5, waterline = .77): CityScene => ({ id, city, focus, waterline, image: `/assets/cities/${id}.webp`, dayImage: `/assets/cities/${id}-day.webp`, specific: true });
const floatingScene = (id: string, city: string, panoramaId = id): CityScene => ({
  ...scene(id, city, .5, 1), presentation: 'floating-city', floatingProfile: FLOATING_CITY_PROFILES[id],
  panoramaImage: `/assets/scenery/${panoramaId}-panorama-night.webp`, panoramaDayImage: `/assets/scenery/${panoramaId}-panorama-day.webp`,
});
export const CITY_SCENES: Record<string, CityScene> = {
  'cn-xiamen': floatingScene('xiamen', '厦门', 'urban-modern'),
  'cn-lhasa': floatingScene('lhasa', '拉萨', 'urban-historic'),
  'ch-zurich': floatingScene('zurich', '苏黎世', 'urban-historic'),
  'es-madrid': floatingScene('madrid', '马德里', 'urban-historic'),
  'co-bogota': floatingScene('bogota', '波哥大', 'urban-historic'),
  'gh-accra': floatingScene('accra', '阿克拉', 'urban-modern'),
  'pe-lima': floatingScene('lima', '利马', 'urban-historic'),
  'it-milan': floatingScene('milan', '米兰', 'urban-historic'),
  'ie-dublin': floatingScene('dublin', '都柏林', 'urban-historic'),
  'us-new-orleans': floatingScene('new-orleans', '新奥尔良', 'urban-historic'),
  'cn-guiyang': floatingScene('guiyang', '贵阳', 'urban-historic'),
  'cl-santiago': floatingScene('santiago', '圣地亚哥', 'urban-modern'),
  'uz-samarkand': floatingScene('samarkand', '撒马尔罕', 'urban-historic'),
  'cu-havana': floatingScene('havana', '哈瓦那', 'urban-historic'),
  'is-reykjavik': floatingScene('reykjavik', '雷克雅未克', 'urban-modern'),
  'ca-montreal': floatingScene('montreal', '蒙特利尔', 'urban-historic'),
  'au-perth': floatingScene('perth', '珀斯', 'urban-modern'),
  'cn-dongguan': floatingScene('dongguan', '东莞', 'urban-modern'),
  'cn-yichang': floatingScene('yichang', '宜昌', 'urban-modern'),
  'cn-zunyi': floatingScene('zunyi', '遵义', 'urban-historic'),
  'cn-taian': floatingScene('taian', '泰安', 'urban-historic'),
  'tw-miaoli': floatingScene('miaoli', '苗栗', 'urban-historic'),
  'cn-luzhou': floatingScene('luzhou', '泸州', 'urban-historic'),
  'us-orlando': floatingScene('orlando', '奥兰多', 'urban-modern'),
  'us-kansas-city': floatingScene('kansas-city', '堪萨斯城', 'urban-modern'),
  'us-charlotte': floatingScene('charlotte', '夏洛特', 'urban-modern'),
  'us-indianapolis': floatingScene('indianapolis', '印第安纳波利斯', 'urban-modern'),
  'cn-shijiazhuang': floatingScene('shijiazhuang', '石家庄', 'urban-historic'),
  'cn-weihai': floatingScene('weihai', '威海', 'urban-modern'),
  'cn-qinhuangdao': floatingScene('qinhuangdao', '秦皇岛', 'urban-historic'),
  'cn-beihai': floatingScene('beihai', '北海', 'urban-modern'),
  'cn-zhangye': floatingScene('zhangye', '张掖', 'urban-historic'),
  'cn-jiujiang': floatingScene('jiujiang', '九江', 'urban-historic'),
  'cn-turpan': floatingScene('turpan', '吐鲁番', 'urban-historic'),
  'cn-jilin': floatingScene('jilin', '吉林市', 'urban-modern'),
  'tw-taoyuan': floatingScene('taoyuan', '桃园', 'urban-historic'),
  'tw-yilan': floatingScene('yilan', '宜兰', 'urban-modern'),
  'tw-nantou': floatingScene('nantou', '南投', 'urban-historic'),
  'id-bali': floatingScene('bali', '巴厘岛', 'urban-historic'),
  'us-phoenix': floatingScene('phoenix', '凤凰城', 'urban-modern'),
  'us-salt-lake-city': floatingScene('salt-lake-city', '盐湖城', 'urban-historic'),
  'us-cleveland': floatingScene('cleveland', '克利夫兰', 'urban-modern'),
  'us-san-jose': floatingScene('san-jose', '圣何塞', 'urban-modern'),
  'us-sacramento': floatingScene('sacramento', '萨克拉门托', 'urban-modern'),
  'us-anchorage': floatingScene('anchorage', '安克雷奇', 'urban-modern'),
  'us-tampa': floatingScene('tampa', '坦帕', 'urban-modern'),
  'us-milwaukee': floatingScene('milwaukee', '密尔沃基', 'urban-modern'),
  'cn-nanning': floatingScene('nanning', '南宁', 'urban-modern'),
  'cn-taiyuan': floatingScene('taiyuan', '太原', 'urban-historic'),
  'cn-xining': floatingScene('xining', '西宁', 'urban-historic'),
  'cn-zhengzhou': floatingScene('zhengzhou', '郑州', 'urban-modern'),
  'cn-sanya': floatingScene('sanya', '三亚', 'urban-modern'),
  'cn-yantai': floatingScene('yantai', '烟台', 'urban-historic'),
  'cn-wenzhou': floatingScene('wenzhou', '温州', 'urban-historic'),
  'cn-shantou': floatingScene('shantou', '汕头', 'urban-historic'),
  'cn-jiayuguan': floatingScene('jiayuguan', '嘉峪关', 'urban-historic'),
  'cn-zhenjiang': floatingScene('zhenjiang', '镇江', 'urban-historic'),
  'tw-hualien': floatingScene('hualien', '花莲', 'urban-modern'),
  'tw-taitung': floatingScene('taitung', '台东', 'urban-modern'),
  'gb-leeds': floatingScene('leeds', '利兹', 'urban-historic'),
  'us-houston': floatingScene('houston', '休斯敦', 'urban-modern'),
  'us-atlanta': floatingScene('atlanta', '亚特兰大', 'urban-modern'),
  'us-dallas': floatingScene('dallas', '达拉斯', 'urban-modern'),
  'us-portland': floatingScene('portland', '波特兰', 'urban-modern'),
  'us-minneapolis': floatingScene('minneapolis', '明尼阿波利斯', 'urban-modern'),
  'us-baltimore': floatingScene('baltimore', '巴尔的摩', 'urban-modern'),
  'us-memphis': floatingScene('memphis', '孟菲斯', 'urban-modern'),
  'cn-hefei': floatingScene('hefei', '合肥', 'urban-historic'),
  'cn-hohhot': floatingScene('hohhot', '呼和浩特', 'urban-historic'),
  'cn-urumqi': floatingScene('urumqi', '乌鲁木齐', 'urban-historic'),
  'cn-yinchuan': floatingScene('yinchuan', '银川', 'urban-historic'),
  'cn-dunhuang': floatingScene('dunhuang', '敦煌', 'urban-historic'),
  'cn-zhuhai': floatingScene('zhuhai', '珠海', 'urban-modern'),
  'cn-foshan': floatingScene('foshan', '佛山', 'urban-historic'),
  'cn-yueyang': floatingScene('yueyang', '岳阳', 'urban-historic'),
  'tw-hsinchu': floatingScene('hsinchu', '新竹', 'urban-historic'),
  'tw-chiayi': floatingScene('chiayi', '嘉义', 'urban-historic'),
  'kh-siem-reap': floatingScene('siem-reap', '暹粒', 'urban-historic'),
  'mv-male': floatingScene('male', '马累', 'urban-modern'),
  'ru-moscow': floatingScene('moscow', '莫斯科', 'urban-historic'),
  'ru-saint-petersburg': floatingScene('saint-petersburg', '圣彼得堡', 'urban-historic'),
  'gb-bristol': floatingScene('bristol', '布里斯托', 'urban-historic'),
  'gb-newcastle': floatingScene('newcastle', '纽卡斯尔', 'urban-historic'),
  'gb-cardiff': floatingScene('cardiff', '卡迪夫', 'urban-modern'),
  'gb-york': floatingScene('york', '约克', 'urban-historic'),
  'us-honolulu': floatingScene('honolulu', '檀香山', 'urban-modern'),
  'us-san-diego': floatingScene('san-diego', '圣迭戈', 'urban-modern'),
  'us-denver': floatingScene('denver', '丹佛', 'urban-modern'),
  'us-austin': floatingScene('austin', '奥斯汀', 'urban-modern'),
  'us-nashville': floatingScene('nashville', '纳什维尔', 'urban-modern'),
  'us-detroit': floatingScene('detroit', '底特律', 'urban-modern'),
  'cn-luoyang': floatingScene('luoyang', '洛阳', 'urban-historic'),
  'cn-jingdezhen': floatingScene('jingdezhen', '景德镇', 'urban-historic'),
  'cn-kashgar': floatingScene('kashgar', '喀什', 'urban-historic'),
  'cn-chengde': floatingScene('chengde', '承德', 'urban-historic'),
  'tw-keelung': floatingScene('keelung', '基隆', 'urban-modern'),
  'kh-phnom-penh': floatingScene('phnom-penh', '金边', 'urban-historic'),
  'mm-yangon': floatingScene('yangon', '仰光', 'urban-historic'),
  'mn-ulaanbaatar': floatingScene('ulaanbaatar', '乌兰巴托', 'urban-modern'),
  'kz-almaty': floatingScene('almaty', '阿拉木图', 'urban-modern'),
  'ae-abu-dhabi': floatingScene('abu-dhabi', '阿布扎比', 'urban-modern'),
  'de-munich': floatingScene('munich', '慕尼黑', 'urban-historic'),
  'de-hamburg': floatingScene('hamburg', '汉堡', 'urban-modern'),
  'fr-nice': floatingScene('nice', '尼斯', 'urban-historic'),
  'it-naples': floatingScene('naples', '那不勒斯', 'urban-historic'),
  'pl-krakow': floatingScene('krakow', '克拉科夫', 'urban-historic'),
  'gb-bath': floatingScene('bath', '巴斯', 'urban-historic'),
  'gb-belfast': floatingScene('belfast', '贝尔法斯特', 'urban-modern'),
  'us-san-antonio': floatingScene('san-antonio', '圣安东尼奥', 'urban-historic'),
  'us-st-louis': floatingScene('st-louis', '圣路易斯', 'urban-modern'),
  'us-pittsburgh': floatingScene('pittsburgh', '匹兹堡', 'urban-modern'),
  'be-brussels': floatingScene('brussels', '布鲁塞尔', 'urban-historic'),
  'lk-colombo': floatingScene('colombo', '科伦坡', 'urban-modern'),
  'ng-lagos': floatingScene('lagos', '拉各斯', 'urban-modern'),
  'es-seville': floatingScene('seville', '塞维利亚', 'urban-historic'),
  'us-philadelphia': floatingScene('philadelphia', '费城', 'urban-historic'),
  'it-florence': floatingScene('florence', '佛罗伦萨', 'urban-historic'),
  'ca-vancouver': floatingScene('vancouver', '温哥华', 'urban-modern'),
  'ke-nairobi': floatingScene('nairobi', '内罗毕', 'urban-modern'),
  'qa-doha': floatingScene('doha', '多哈', 'urban-modern'),
  'nz-wellington': floatingScene('wellington', '惠灵顿', 'urban-modern'),
  'it-venice': floatingScene('venice', '威尼斯', 'urban-historic'),
  'br-rio-de-janeiro': floatingScene('rio-de-janeiro', '里约热内卢', 'urban-modern'),
  'ma-marrakesh': floatingScene('marrakesh', '马拉喀什', 'urban-historic'),
  'np-kathmandu': floatingScene('kathmandu', '加德满都', 'urban-historic'),
  'au-melbourne': floatingScene('melbourne', '墨尔本', 'urban-modern'),
  'cn-dali': floatingScene('dali', '大理', 'urban-historic'),
  'cn-lijiang': floatingScene('lijiang', '丽江', 'urban-historic'),
  'cn-wuxi': floatingScene('wuxi', '无锡', 'urban-historic'),
  'cn-nanchang': floatingScene('nanchang', '南昌', 'urban-historic'),
  'cn-lanzhou': floatingScene('lanzhou', '兰州', 'urban-historic'),
  'cn-haikou': floatingScene('haikou', '海口', 'urban-historic'),
  'cn-kaifeng': floatingScene('kaifeng', '开封', 'urban-historic'),
  'cn-datong': floatingScene('datong', '大同', 'urban-historic'),
  'kr-jeju': floatingScene('jeju', '济州', 'urban-historic'),
  'in-new-delhi': floatingScene('new-delhi', '新德里', 'urban-historic'),
  'cn-shaoxing': floatingScene('shaoxing', '绍兴', 'urban-historic'),
  'cn-quanzhou': floatingScene('quanzhou', '泉州', 'urban-historic'),
  'tw-taichung': floatingScene('taichung', '台中', 'urban-historic'),
  'jp-nagoya': floatingScene('nagoya', '名古屋', 'urban-historic'),
  'jp-hiroshima': floatingScene('hiroshima', '广岛', 'urban-historic'),
  'jp-naha': floatingScene('naha', '那霸', 'urban-historic'),
  'th-phuket': floatingScene('phuket', '普吉', 'urban-historic'),
  'tw-tainan': floatingScene('tainan', '台南', 'urban-historic'),
  'cn-yangzhou': floatingScene('yangzhou', '扬州', 'urban-historic'),
  'cn-kunming': floatingScene('kunming', '昆明', 'urban-historic'),
  'cn-jinan': floatingScene('jinan', '济南', 'urban-historic'),
  'cn-ningbo': floatingScene('ningbo', '宁波', 'urban-historic'),
  'cn-qingdao': floatingScene('qingdao', '青岛', 'urban-historic'),
  'cn-guilin': floatingScene('guilin', '桂林', 'urban-historic'),
  'jp-fukuoka': floatingScene('fukuoka', '福冈', 'urban-modern'),
  'vn-ho-chi-minh-city': floatingScene('ho-chi-minh-city', '胡志明市', 'urban-modern'),
  'mo-macau': floatingScene('macau', '澳门', 'urban-historic'),
  'tw-kaohsiung': floatingScene('kaohsiung', '高雄', 'urban-modern'),
  'hk-hong-kong': floatingScene('hong-kong', '香港', 'urban-modern'),
  'vn-da-nang': floatingScene('da-nang', '岘港', 'urban-modern'),
  'jp-sapporo': floatingScene('sapporo', '札幌', 'urban-historic'),
  'th-chiang-mai': floatingScene('chiang-mai', '清迈', 'urban-historic'),
  'jp-osaka': floatingScene('osaka', '大阪', 'urban-historic'),
  'kr-busan': floatingScene('busan', '釜山', 'urban-modern'),
  'cn-dalian': floatingScene('dalian', '大连', 'urban-historic'),
  'cn-fuzhou': floatingScene('fuzhou', '福州', 'urban-historic'),
  'cn-changchun': floatingScene('changchun', '长春', 'urban-historic'),
  'cn-changsha': floatingScene('changsha', '长沙', 'urban-historic'),
  'gb-birmingham': floatingScene('birmingham', '伯明翰', 'urban-historic'),
  'my-johor-bahru': floatingScene('johor-bahru', '新山', 'urban-historic'),
  'gb-cambridge': floatingScene('cambridge', '剑桥', 'urban-historic'),
  'gb-glasgow': floatingScene('glasgow', '格拉斯哥', 'urban-historic'),
  'my-penang': floatingScene('penang', '槟城', 'urban-historic'),
  'my-malacca': floatingScene('malacca', '马六甲', 'urban-historic'),
  'gb-liverpool': floatingScene('liverpool', '利物浦', 'urban-historic'),
  'gb-oxford': floatingScene('oxford', '牛津', 'urban-historic'),
  'cn-wuhan': floatingScene('wuhan', '武汉', 'urban-modern'),
  'cn-tianjin': floatingScene('tianjin', '天津', 'urban-historic'),
  'se-stockholm': floatingScene('stockholm', '斯德哥尔摩', 'urban-historic'),
  'no-oslo': floatingScene('oslo', '奥斯陆', 'urban-modern'),
  'hu-budapest': floatingScene('budapest', '布达佩斯', 'urban-historic'),
  'dk-copenhagen': floatingScene('copenhagen', '哥本哈根', 'urban-historic'),
  'cz-prague': floatingScene('prague', '布拉格', 'urban-historic'),
  'at-vienna': floatingScene('vienna', '维也纳', 'urban-historic'),
  'us-washington': floatingScene('washington', '华盛顿', 'urban-historic'),
  'us-miami': floatingScene('miami', '迈阿密', 'urban-modern'),
  'us-las-vegas': floatingScene('las-vegas', '拉斯维加斯', 'urban-modern'),
  'cn-chongqing': floatingScene('chongqing', '重庆', 'urban-modern'),
  'cn-xian': floatingScene('xian', '西安', 'urban-historic'),
  'us-seattle': floatingScene('seattle', '西雅图', 'urban-modern'),
  'cn-shanghai': floatingScene('shanghai', '上海'),
  'cn-hangzhou': floatingScene('hangzhou', '杭州'),
  'cn-beijing': floatingScene('beijing', '北京'),
  'cn-chengdu': floatingScene('chengdu', '成都'),
  'cn-guangzhou': floatingScene('guangzhou', '广州'),
  'cn-shenzhen': floatingScene('shenzhen', '深圳'),
  'jp-tokyo': floatingScene('tokyo', '东京'),
  'jp-kyoto': floatingScene('kyoto', '京都'),
  'fr-paris': floatingScene('paris', '巴黎'),
  'us-new-york': floatingScene('new-york', '纽约'),
  'gb-london': floatingScene('london', '伦敦'),
  'sg-singapore': floatingScene('singapore', '新加坡'),
  'au-sydney': floatingScene('sydney', '悉尼'),
  'us-san-francisco': floatingScene('san-francisco', '旧金山'),
  'ca-toronto': floatingScene('toronto', '多伦多', 'urban-modern'),
  'ar-buenos-aires': floatingScene('buenos-aires', '布宜诺斯艾利斯', 'urban-historic'),
  'br-sao-paulo': floatingScene('sao-paulo', '圣保罗', 'urban-modern'),
  'mx-mexico-city': floatingScene('mexico-city', '墨西哥城', 'urban-historic'),
  'eg-cairo': floatingScene('cairo', '开罗', 'urban-historic'),
  'za-cape-town': floatingScene('cape-town', '开普敦', 'urban-modern'),
  'ae-dubai': floatingScene('dubai', '迪拜', 'urban-modern'),
  'in-mumbai': floatingScene('mumbai', '孟买', 'urban-modern'),
  'it-rome': floatingScene('rome', '罗马', 'urban-historic'),
  'es-barcelona': floatingScene('barcelona', '巴塞罗那', 'urban-historic'),
  'de-berlin': floatingScene('berlin', '柏林', 'urban-historic'),
  'nl-amsterdam': floatingScene('amsterdam', '阿姆斯特丹', 'urban-historic'),
  'tr-istanbul': floatingScene('istanbul', '伊斯坦布尔', 'urban-historic'),
  'fi-helsinki': floatingScene('helsinki', '赫尔辛基', 'urban-historic'),
  'kr-seoul': floatingScene('seoul', '首尔', 'urban-modern'),
  'th-bangkok': floatingScene('bangkok', '曼谷', 'urban-modern'),
  'tw-taipei': floatingScene('taipei', '台北', 'urban-modern'),
  'my-kuala-lumpur': floatingScene('kuala-lumpur', '吉隆坡', 'urban-modern'),
  'vn-hanoi': floatingScene('hanoi', '河内', 'urban-modern'),
  'id-jakarta': floatingScene('jakarta', '雅加达', 'urban-modern'),
  'ph-manila': floatingScene('manila', '马尼拉', 'urban-modern'),
  'cn-nanjing': floatingScene('nanjing', '南京', 'urban-historic'),
  'cn-suzhou': floatingScene('suzhou', '苏州', 'urban-historic'),
  'cn-huaian': floatingScene('huaian', '淮安', 'urban-historic'),
  'cn-shenyang': floatingScene('shenyang', '沈阳', 'urban-historic'),
  'cn-harbin': floatingScene('harbin', '哈尔滨', 'urban-historic'),
  'gb-edinburgh': floatingScene('edinburgh', '爱丁堡', 'urban-historic'),
  'gb-manchester': floatingScene('manchester', '曼彻斯特', 'urban-historic'),
  'us-los-angeles': floatingScene('los-angeles', '洛杉矶', 'urban-modern'),
  'us-chicago': floatingScene('chicago', '芝加哥', 'urban-modern'),
  'us-boston': floatingScene('boston', '波士顿', 'urban-historic'),
  'pt-lisbon': floatingScene('lisbon', '里斯本', 'urban-historic'),
  'gr-athens': floatingScene('athens', '雅典', 'urban-historic'),
  'nz-auckland': floatingScene('auckland', '奥克兰', 'urban-modern'),
};
export const DREAM_CITY: CityScene = { ...floatingScene('dream-city', '梦中的城市'), specific: false };

/** Neutral city artwork contains no borrowed, identifiable local landmark. */
export const URBAN_SCENES: Record<'modern' | 'historic', CityScene> = {
  modern: { ...floatingScene('urban-modern', '城市意境'), specific: false },
  historic: { ...floatingScene('urban-historic', '城市意境'), specific: false },
};

// A stable art-direction choice, not a claim about any city's architecture.
// Names, locale and nearby coordinates must never make one city borrow another's landmark.
const historicCityCountries = new Set([
  'AD', 'AL', 'AT', 'AX', 'BA', 'BE', 'BG', 'BY', 'CH', 'CY', 'CZ', 'DE', 'DK',
  'EE', 'ES', 'FI', 'FO', 'FR', 'GB', 'GG', 'GI', 'GR', 'HR', 'HU', 'IE', 'IM',
  'IS', 'IT', 'JE', 'LI', 'LT', 'LU', 'LV', 'MC', 'MD', 'ME', 'MK', 'MT', 'NL',
  'NO', 'PL', 'PT', 'RO', 'RS', 'RU', 'SE', 'SI', 'SJ', 'SK', 'SM', 'UA', 'VA', 'XK',
]);

export const REGION_SCENES: Record<EnvironmentKind, CityScene> = Object.fromEntries(
  (['temperate', 'coast', 'arid', 'alpine', 'tropical', 'polar'] as const).map(kind => [kind, {
    ...scene(`region-${kind}`, kind, .5, kind === 'arid' ? 1 : .81),
    specific: false, environmentKind: kind,
  }]),
) as Record<EnvironmentKind, CityScene>;

/** Cities stay urban; only countries and regions use coordinate-inspired natural scenery. */
export function resolveCityScene(place?: MapPlace | string): CityScene {
  if (!place) return DREAM_CITY;
  if (typeof place === 'string') {
    if (CITY_SCENES[place]) return CITY_SCENES[place];
    const known = findLocation(place);
    return known?.level === 'city' ? resolveCityScene({ ...known, nameEn: known.name }) : DREAM_CITY;
  }
  if (place.level === 'city') {
    return CITY_SCENES[place.locationId ?? place.id] ?? CITY_SCENES[place.id]
      ?? URBAN_SCENES[historicCityCountries.has(place.country.trim().toUpperCase()) ? 'historic' : 'modern'];
  }
  return REGION_SCENES[placeEnvironment(place).kind];
}

/** A backdrop is a city-inspired artwork, never a live view or geographic data layer. */
export function citySceneFor(ideas: Idea[]): CityScene {
  const locations = [...new Set(ideas.map(idea => idea.location?.id).filter(Boolean))] as string[];
  if (locations.length === 1) return resolveCityScene(locations[0]);
  // For a regional sky choose a represented city, and name that artwork in its attribution.
  for (const id of ['cn-shanghai', 'cn-hangzhou', 'jp-tokyo', 'us-new-york', ...locations]) {
    if (locations.includes(id) && CITY_SCENES[id]) return CITY_SCENES[id];
  }
  return DREAM_CITY;
}
