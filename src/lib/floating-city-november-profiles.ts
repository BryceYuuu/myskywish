import type { FloatingCityProfile, FloatingLandmark } from './floating-city-types';

// Calibrated against the matching 1672 × 941 day/night cutouts. These are
// artwork coordinates; the shared renderer keeps the entire island rigid.
const landmark = (id: string, label: string, u: number, v: number, box: [number, number, number, number]): FloatingLandmark => ({
  id, label, u, v, zoom: 1.8,
  bounds: { left: box[0], top: box[1], right: box[2], bottom: box[3] },
});
export const FLOATING_CITY_NOVEMBER_PROFILES: Record<string, FloatingCityProfile> = {
  xiamen: {
    id: 'xiamen', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bagua', '鼓浪屿八卦楼', .23, .38, [.10,.18,.36,.56]),
      landmark('qilou', '闽南骑楼老街', .51, .56, [.28,.44,.74,.68]),
      landmark('twins', '世茂海峡双子塔', .78, .32, [.68,.08,.88,.57]),
      landmark('harbor', '鹭江水岸', .58, .73, [.32,.62,.88,.84]),
    ],
  },
  lhasa: {
    id: 'lhasa', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('potala', '布达拉宫', .32, .26, [.12,.12,.56,.43]),
      landmark('barkhor', '八廓街', .62, .55, [.27,.44,.78,.66]),
      landmark('jokhang', '大昭寺金顶', .84, .37, [.74,.23,.96,.52]),
      landmark('river', '拉萨河桥', .53, .73, [.35,.63,.71,.84]),
    ],
  },
  kaohsiung: {
    id: 'kaohsiung', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('warehouses', '驳二仓库', .18, .53, [.02,.30,.38,.66]),
      landmark('river', '爱河水岸', .56, .69, [.31,.58,.80,.80]),
      landmark('tower', '高雄八五大楼', .815, .30, [.74,.00,.90,.51]),
    ],
  },
  'zurich': {
    id: 'zurich', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('grossmunster', '苏黎世大教堂', 0.205, 0.636, [0.107, 0.437, 0.304, 0.835]),
      landmark('bridge', '利马特河桥', 0.530, 0.813, [0.400, 0.747, 0.661, 0.880]),
      landmark('fraumunster', '圣母教堂', 0.800, 0.620, [0.721, 0.430, 0.879, 0.810]),
    ],
  },
  'madrid': {
    id: 'madrid', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('palace', '马德里王宫', 0.236, 0.706, [0.071, 0.551, 0.400, 0.861]),
      landmark('square', '马约尔广场', 0.548, 0.756, [0.400, 0.633, 0.696, 0.880]),
      landmark('gate', '阿尔卡拉门', 0.841, 0.715, [0.743, 0.595, 0.939, 0.835]),
    ],
  },
  'bogota': {
    id: 'bogota', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '波哥大主教座堂', 0.243, 0.696, [0.136, 0.506, 0.350, 0.886]),
      landmark('square', '玻利瓦尔广场', 0.480, 0.858, [0.368, 0.797, 0.593, 0.918]),
      landmark('sanctuary', '蒙塞拉特山圣堂', 0.804, 0.563, [0.754, 0.481, 0.854, 0.646]),
    ],
  },
  'accra': {
    id: 'accra', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('arch', '独立拱门', 0.180, 0.696, [0.100, 0.557, 0.261, 0.835]),
      landmark('square', '黑星广场', 0.466, 0.737, [0.289, 0.627, 0.643, 0.848]),
      landmark('theatre', '加纳国家剧院', 0.804, 0.680, [0.654, 0.563, 0.954, 0.797]),
    ],
  },
  'lima': {
    id: 'lima', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '利马大教堂', 0.209, 0.658, [0.079, 0.462, 0.339, 0.854]),
      landmark('fountain', '武器广场喷泉', 0.507, 0.744, [0.475, 0.614, 0.539, 0.873]),
      landmark('palace', '利马市政宫', 0.816, 0.718, [0.671, 0.595, 0.961, 0.842]),
    ],
  },
  'milan': {
    id: 'milan', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('duomo', '米兰大教堂', 0.214, 0.665, [0.089, 0.449, 0.339, 0.880]),
      landmark('arcade', '埃马努埃莱二世拱廊', 0.507, 0.718, [0.382, 0.557, 0.632, 0.880]),
      landmark('castle', '斯福尔扎城堡', 0.805, 0.668, [0.668, 0.475, 0.943, 0.861]),
    ],
  },
  'dublin': {
    id: 'dublin', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('custom-house', '都柏林海关大楼', 0.255, 0.680, [0.114, 0.525, 0.396, 0.835]),
      landmark('bridge', '半便士桥', 0.530, 0.791, [0.379, 0.722, 0.682, 0.861]),
      landmark('quay', '利菲河岸', 0.834, 0.699, [0.711, 0.551, 0.957, 0.848]),
    ],
  },
  'new-orleans': {
    id: 'new-orleans', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '圣路易主教座堂', 0.200, 0.668, [0.129, 0.481, 0.271, 0.854]),
      landmark('square', '杰克逊广场', 0.466, 0.794, [0.314, 0.684, 0.618, 0.905]),
      landmark('balconies', '蓬塔尔巴楼群', 0.802, 0.715, [0.654, 0.551, 0.950, 0.880]),
    ],
  },
  'guiyang': {
    id: 'guiyang', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('jiaxiu', '甲秀楼', 0.218, 0.585, [0.125, 0.399, 0.311, 0.772]),
      landmark('fuyu', '浮玉桥', 0.461, 0.747, [0.325, 0.652, 0.596, 0.842]),
      landmark('garden', '翠微园', 0.800, 0.706, [0.661, 0.589, 0.939, 0.823]),
    ],
  },
  'santiago': {
    id: 'santiago', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('moneda', '拉莫内达宫', 0.218, 0.797, [0.050, 0.715, 0.386, 0.880]),
      landmark('hill', '圣卢西亚山', 0.552, 0.734, [0.389, 0.576, 0.714, 0.892]),
      landmark('tower', '圣地亚哥大塔', 0.807, 0.642, [0.757, 0.449, 0.857, 0.835]),
    ],
  },
  'samarkand': {
    id: 'samarkand', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('gur-emir', '古尔埃米尔陵', 0.166, 0.706, [0.079, 0.563, 0.254, 0.848]),
      landmark('registan', '雷吉斯坦广场', 0.495, 0.718, [0.304, 0.570, 0.686, 0.867]),
      landmark('bibi-khanym', '比比哈努姆清真寺', 0.843, 0.687, [0.739, 0.544, 0.946, 0.829]),
    ],
  },
  'havana': {
    id: 'havana', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '哈瓦那大教堂', 0.236, 0.715, [0.125, 0.563, 0.346, 0.867]),
      landmark('capitolio', '哈瓦那国会大厦', 0.573, 0.690, [0.496, 0.551, 0.650, 0.829]),
      landmark('malecon', '马雷贡海滨大道', 0.825, 0.848, [0.711, 0.785, 0.939, 0.911]),
    ],
  },
  'reykjavik': {
    id: 'reykjavik', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('church', '哈尔格林姆教堂', 0.220, 0.592, [0.118, 0.405, 0.321, 0.778]),
      landmark('harpa', '哈帕音乐厅', 0.720, 0.696, [0.607, 0.582, 0.832, 0.810]),
      landmark('voyager', '太阳航海者雕塑', 0.902, 0.747, [0.839, 0.658, 0.964, 0.835]),
    ],
  },
  'montreal': {
    id: 'montreal', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('basilica', '蒙特利尔圣母圣殿', 0.236, 0.636, [0.154, 0.411, 0.318, 0.861]),
      landmark('market', '邦斯库尔市场', 0.570, 0.677, [0.425, 0.513, 0.714, 0.842]),
      landmark('clock', '老港钟楼', 0.880, 0.690, [0.832, 0.513, 0.929, 0.867]),
    ],
  },
  'perth': {
    id: 'perth', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('park', '国王公园观景台', 0.164, 0.604, [0.029, 0.405, 0.300, 0.804]),
      landmark('bridge', '伊丽莎白码头步行桥', 0.673, 0.725, [0.557, 0.620, 0.789, 0.829]),
      landmark('bells', '天鹅钟塔', 0.886, 0.598, [0.839, 0.411, 0.932, 0.785]),
    ],
  },
  'yinchuan': {
    id: 'yinchuan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '承天寺塔', 0.200, 0.693, [0.164,0.544,0.236,0.842]),
      landmark('drum', '银川鼓楼', 0.505, 0.744, [0.425,0.595,0.586,0.892]),
      landmark('mosque', '南关清真大寺', 0.807, 0.734, [0.704,0.608,0.911,0.861]),
    ],
  },
  'dunhuang': {
    id: 'dunhuang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mogao', '莫高窟九层楼', 0.189, 0.722, [0.082,0.570,0.296,0.873]),
      landmark('market', '沙洲夜市', 0.493, 0.775, [0.339,0.665,0.646,0.886]),
      landmark('crescent', '月牙泉阁', 0.805, 0.750, [0.739,0.677,0.871,0.823]),
    ],
  },
  'zhuhai': {
    id: 'zhuhai', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('statue', '珠海渔女', 0.123, 0.690, [0.082,0.544,0.164,0.835]),
      landmark('coast', '情侣路海滨', 0.479, 0.747, [0.257,0.684,0.700,0.810]),
      landmark('theatre', '珠海大剧院', 0.834, 0.636, [0.729,0.519,0.939,0.753]),
    ],
  },
  'foshan': {
    id: 'foshan', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '佛山祖庙', 0.211, 0.737, [0.079,0.608,0.343,0.867]),
      landmark('quarter', '岭南天地', 0.518, 0.744, [0.386,0.608,0.650,0.880]),
      landmark('kiln', '南风古灶', 0.820, 0.709, [0.700,0.551,0.939,0.867]),
    ],
  },
  'yueyang': {
    id: 'yueyang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '岳阳楼', 0.188, 0.674, [0.086,0.538,0.289,0.810]),
      landmark('street', '汴河街', 0.545, 0.763, [0.336,0.639,0.754,0.886]),
      landmark('pagoda', '慈氏塔', 0.861, 0.684, [0.821,0.544,0.900,0.823]),
    ],
  },
  'hsinchu': {
    id: 'hsinchu', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '新竹城隍庙', 0.189, 0.747, [0.054,0.627,0.325,0.867]),
      landmark('gate', '迎曦门', 0.507, 0.741, [0.425,0.608,0.589,0.873]),
      landmark('station', '新竹火车站', 0.818, 0.744, [0.689,0.614,0.946,0.873]),
    ],
  },
  'chiayi': {
    id: 'chiayi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '嘉义火车站', 0.188, 0.753, [0.039,0.633,0.336,0.873]),
      landmark('village', '桧意森活村', 0.602, 0.794, [0.439,0.696,0.764,0.892]),
      landmark('tower', '射日塔', 0.877, 0.687, [0.825,0.532,0.929,0.842]),
    ],
  },
  'siem-reap': {
    id: 'siem-reap', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('angkor', '吴哥窟', 0.220, 0.361, [0.071,0.165,0.368,0.557]),
      landmark('market', '暹粒老市场', 0.552, 0.560, [0.414,0.437,0.689,0.684]),
      landmark('temple', '波寺', 0.861, 0.481, [0.771,0.323,0.950,0.639]),
    ],
  },
  'male': {
    id: 'male', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mosque', '马累古清真寺', 0.182, 0.747, [0.096,0.639,0.268,0.854]),
      landmark('harbour', '马累渔港', 0.514, 0.842, [0.350,0.772,0.679,0.911]),
      landmark('dome', '马累伊斯兰中心', 0.834, 0.715, [0.725,0.576,0.943,0.854]),
    ],
  },
  'moscow': {
    id: 'moscow', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('basil', '圣瓦西里大教堂', 0.186, 0.617, [0.089,0.411,0.282,0.823]),
      landmark('gum', '古姆百货', 0.491, 0.693, [0.286,0.563,0.696,0.823]),
      landmark('spasskaya', '斯帕斯克塔', 0.854, 0.595, [0.782,0.392,0.925,0.797]),
    ],
  },
  'bristol': {
    id: 'bristol', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('clifton', '克利夫顿吊桥', 0.180, 0.690, [0.046,0.582,0.314,0.797]),
      landmark('ship', '大不列颠号', 0.520, 0.763, [0.404,0.652,0.636,0.873]),
      landmark('harbour', '布里斯托尔港区', 0.818, 0.772, [0.693,0.684,0.943,0.861]),
    ],
  },
  'cardiff': {
    id: 'cardiff', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '卡迪夫城堡', 0.188, 0.525, [0.093,0.335,0.282,0.715]),
      landmark('stadium', '威尔士亲王球场', 0.514, 0.408, [0.336,0.266,0.693,0.551]),
      landmark('centre', '威尔士千禧中心', 0.843, 0.544, [0.743,0.418,0.943,0.671]),
    ],
  },
  'honolulu': {
    id: 'honolulu', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('palace', '伊奥拉尼宫', 0.218, 0.750, [0.107,0.658,0.329,0.842]),
      landmark('aloha', '阿罗哈塔', 0.505, 0.744, [0.475,0.627,0.536,0.861]),
      landmark('waikiki', '威基基海滩', 0.836, 0.788, [0.729,0.709,0.943,0.867]),
    ],
  },
  'san-diego': {
    id: 'san-diego', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '加州塔', 0.164, 0.668, [0.111,0.557,0.218,0.778]),
      landmark('carrier', '中途岛号博物馆', 0.500, 0.794, [0.364,0.728,0.636,0.861]),
      landmark('hotel', '科罗纳多酒店', 0.861, 0.747, [0.761,0.652,0.961,0.842]),
    ],
  },
  'nashville': {
    id: 'nashville', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('ryman', '莱曼礼堂', 0.212, 0.699, [0.086,0.570,0.339,0.829]),
      landmark('broadway', '纳什维尔百老汇街', 0.537, 0.744, [0.386,0.633,0.689,0.854]),
      landmark('tower', '纳什维尔双尖塔', 0.789, 0.579, [0.739,0.386,0.839,0.772]),
    ],
  },
  'york': {
    id: 'york', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('minster', '约克大教堂', 0.245, 0.551, [0.114,0.405,0.375,0.696]),
      landmark('shambles', '约克肉铺街', 0.534, 0.709, [0.414,0.551,0.654,0.867]),
      landmark('clifford', '克利福德塔', 0.834, 0.560, [0.757,0.462,0.911,0.658]),
    ],
  },
  'austin': {
    id: 'austin', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('capitol', '得克萨斯州议会大厦', 0.189, 0.693, [0.082,0.576,0.296,0.810]),
      landmark('bridge', '国会大道桥', 0.518, 0.823, [0.364,0.772,0.671,0.873]),
      landmark('tower', '得克萨斯大学钟楼', 0.843, 0.684, [0.793,0.595,0.893,0.772]),
    ],
  },
  'detroit': {
    id: 'detroit', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('guardian', '卫报大厦', 0.212, 0.598, [0.121,0.380,0.304,0.816]),
      landmark('sculpture', '底特律精神雕像', 0.507, 0.731, [0.421,0.614,0.593,0.848]),
      landmark('renaissance', '文艺复兴中心', 0.804, 0.592, [0.700,0.399,0.907,0.785]),
    ],
  },
  'hefei': {
    id: 'hefei', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('shrine', '包公祠', 0.204, 0.655, [0.089,0.525,0.318,0.785]),
      landmark('pavilion', '清风阁', 0.502, 0.585, [0.432,0.456,0.571,0.715]),
      landmark('residence', '李鸿章故居', 0.805, 0.668, [0.686,0.544,0.925,0.791]),
    ],
  },
  'hohhot': {
    id: 'hohhot', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('dazhao', '大召寺', 0.205, 0.728, [0.068,0.614,0.343,0.842]),
      landmark('pagodas', '五塔寺', 0.504, 0.712, [0.382,0.576,0.625,0.848]),
      landmark('museum', '内蒙古博物院', 0.830, 0.725, [0.704,0.627,0.957,0.823]),
    ],
  },
  'urumqi': {
    id: 'urumqi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('minaret', '大巴扎观光塔', 0.196, 0.712, [0.154,0.551,0.239,0.873]),
      landmark('market', '二道桥市场', 0.514, 0.829, [0.357,0.759,0.671,0.899]),
      landmark('pagoda', '红山塔', 0.850, 0.674, [0.811,0.595,0.889,0.753]),
    ],
  },
  'saint-petersburg': {
    id: 'saint-petersburg', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('palace', '冬宫', 0.189, 0.753, [0.043,0.671,0.336,0.835]),
      landmark('bridge', '宫廷桥', 0.543, 0.788, [0.436,0.709,0.650,0.867]),
      landmark('cathedral', '彼得保罗大教堂', 0.864, 0.684, [0.818,0.563,0.911,0.804]),
    ],
  },
  'newcastle': {
    id: 'newcastle', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('keep', '纽卡斯尔城堡主堡', 0.130, 0.674, [0.068,0.576,0.193,0.772]),
      landmark('tyne', '泰恩桥', 0.512, 0.722, [0.382,0.601,0.643,0.842]),
      landmark('millennium', '盖茨黑德千禧桥', 0.825, 0.750, [0.700,0.639,0.950,0.861]),
    ],
  },
  'denver': {
    id: 'denver', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('capitol', '科罗拉多州议会大厦', 0.184, 0.617, [0.086,0.462,0.282,0.772]),
      landmark('station', '丹佛联合车站', 0.518, 0.718, [0.393,0.614,0.643,0.823]),
      landmark('museum', '丹佛艺术博物馆', 0.832, 0.725, [0.714,0.614,0.950,0.835]),
    ],
  },
  'taiyuan': {
    id: 'taiyuan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('jinci', '晋祠圣母殿', 0.237, 0.396, [0.068,0.184,0.407,0.608]),
      landmark('bell', '太原钟楼', 0.541, 0.370, [0.432,0.082,0.650,0.658]),
      landmark('pagodas', '双塔寺', 0.839, 0.345, [0.746,0.070,0.932,0.620]),
    ],
  },
  'zhengzhou': {
    id: 'zhengzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('erqi', '二七纪念塔', 0.218, 0.418, [0.139,0.158,0.296,0.677]),
      landmark('museum', '河南博物院', 0.498, 0.437, [0.350,0.253,0.646,0.620]),
      landmark('corn', '千玺广场', 0.789, 0.316, [0.739,0.070,0.839,0.563]),
    ],
  },
  'sanya': {
    id: 'sanya', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('guanyin', '南山海上观音', 0.175, 0.272, [0.100,0.038,0.250,0.506]),
      landmark('palms', '椰梦长廊', 0.495, 0.595, [0.314,0.462,0.675,0.728]),
      landmark('phoenix', '凤凰岛楼群', 0.805, 0.358, [0.682,0.196,0.929,0.519]),
    ],
  },
  'yantai': {
    id: 'yantai', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('light', '烟台山灯塔', 0.188, 0.275, [0.139,0.101,0.236,0.449]),
      landmark('street', '烟台朝阳街', 0.421, 0.547, [0.282,0.335,0.561,0.759]),
      landmark('winery', '张裕酒文化博物馆', 0.768, 0.449, [0.589,0.196,0.946,0.703]),
    ],
  },
  'wenzhou': {
    id: 'wenzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('islet', '江心屿双塔', 0.205, 0.234, [0.111,0.063,0.300,0.405]),
      landmark('wuma', '五马街', 0.511, 0.573, [0.364,0.380,0.657,0.766]),
      landmark('drum', '温州谯楼', 0.814, 0.380, [0.696,0.082,0.932,0.677]),
    ],
  },
  'shantou': {
    id: 'shantou', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pavilion', '小公园中山纪念亭', 0.189, 0.465, [0.086,0.241,0.293,0.690]),
      landmark('arcades', '汕头骑楼街', 0.504, 0.456, [0.321,0.177,0.686,0.734]),
      landmark('bridge', '礐石大桥', 0.852, 0.478, [0.732,0.291,0.971,0.665]),
    ],
  },
  'jiayuguan': {
    id: 'jiayuguan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pass', '嘉峪关关楼', 0.250, 0.396, [0.086,0.101,0.414,0.690]),
      landmark('wall', '悬壁长城', 0.586, 0.259, [0.418,0.025,0.754,0.494]),
      landmark('beacon', '长城第一墩', 0.889, 0.348, [0.818,0.177,0.961,0.519]),
    ],
  },
  'zhenjiang': {
    id: 'zhenjiang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '慈寿塔', 0.188, 0.244, [0.118,0.063,0.257,0.424]),
      landmark('crossing', '西津渡古街', 0.498, 0.554, [0.336,0.380,0.661,0.728]),
      landmark('temple', '北固山甘露寺', 0.802, 0.329, [0.707,0.203,0.896,0.456]),
    ],
  },
  'hualien': {
    id: 'hualien', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('garden', '松园别馆', 0.254, 0.459, [0.114,0.266,0.393,0.652]),
      landmark('market', '东大门夜市', 0.545, 0.494, [0.418,0.329,0.671,0.658]),
      landmark('harbour', '花莲港', 0.830, 0.491, [0.700,0.278,0.961,0.703]),
    ],
  },
  'leeds': {
    id: 'leeds', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('townhall', '利兹市政厅', 0.225, 0.405, [0.082,0.038,0.368,0.772]),
      landmark('exchange', '利兹谷物交易所', 0.543, 0.576, [0.379,0.354,0.707,0.797]),
      landmark('market', '柯克盖特市场', 0.841, 0.589, [0.704,0.399,0.979,0.778]),
    ],
  },
  'houston': {
    id: 'houston', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('park', '萨姆休斯敦公园', 0.191, 0.595, [0.082,0.418,0.300,0.772]),
      landmark('tower', '休斯敦摩根大通大厦', 0.537, 0.310, [0.464,0.044,0.611,0.576]),
      landmark('hall', '休斯敦市政厅', 0.820, 0.522, [0.729,0.297,0.911,0.747]),
    ],
  },
  'taitung': {
    id: 'taitung', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '台东旧站', 0.195, 0.544, [0.036,0.348,0.354,0.741]),
      landmark('village', '铁花村', 0.546, 0.554, [0.404,0.386,0.689,0.722]),
      landmark('shore', '台东海滨公园藤编亭', 0.836, 0.503, [0.707,0.316,0.964,0.690]),
    ],
  },
  'atlanta': {
    id: 'atlanta', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('fox', '亚特兰大福克斯剧院', 0.179, 0.478, [0.043,0.203,0.314,0.753]),
      landmark('park', '百年奥林匹克公园', 0.502, 0.715, [0.354,0.608,0.650,0.823]),
      landmark('capitol', '佐治亚州议会大厦', 0.829, 0.405, [0.693,0.101,0.964,0.709]),
    ],
  },
  'portland': {
    id: 'portland', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('court', '波特兰先驱法院', 0.221, 0.475, [0.079,0.215,0.364,0.734]),
      landmark('station', '波特兰联合车站', 0.545, 0.430, [0.393,0.165,0.696,0.696]),
      landmark('hawthorne', '霍桑桥', 0.838, 0.541, [0.704,0.316,0.971,0.766]),
    ],
  },
  'minneapolis': {
    id: 'minneapolis', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '石拱桥', 0.204, 0.627, [0.032,0.500,0.375,0.753]),
      landmark('guthrie', '格思里剧院', 0.491, 0.329, [0.307,0.114,0.675,0.544]),
      landmark('mill', '磨坊城博物馆', 0.812, 0.332, [0.679,0.063,0.946,0.601]),
    ],
  },
  'nanning': {
    id: 'nanning', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '龙象塔', 0.186, 0.209, [0.136,0.038,0.236,0.380]),
      landmark('lanes', '三街两巷', 0.395, 0.592, [0.204,0.418,0.586,0.766]),
      landmark('centre', '南宁国际会展中心', 0.804, 0.380, [0.643,0.215,0.964,0.544]),
    ],
  },
  'xining': {
    id: 'xining', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mosque', '东关清真大寺', 0.207, 0.316, [0.079,0.095,0.336,0.538]),
      landmark('gate', '丹噶尔古城', 0.495, 0.389, [0.389,0.209,0.600,0.570]),
      landmark('monastery', '塔尔寺', 0.820, 0.307, [0.686,0.139,0.954,0.475]),
    ],
  },
  'dallas': {
    id: 'dallas', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('court', '达拉斯红色老法院', 0.230, 0.481, [0.100,0.241,0.361,0.722]),
      landmark('reunion', '重聚塔', 0.482, 0.351, [0.418,0.051,0.546,0.652]),
      landmark('bridge', '玛格丽特亨特希尔大桥', 0.795, 0.468, [0.632,0.234,0.957,0.703]),
    ],
  },
  'baltimore': {
    id: 'baltimore', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('fort', '麦克亨利堡', 0.216, 0.522, [0.050,0.373,0.382,0.671]),
      landmark('ship', '星座号帆船', 0.550, 0.386, [0.396,0.177,0.704,0.595]),
      landmark('aquarium', '巴尔的摩国家水族馆', 0.845, 0.421, [0.729,0.247,0.961,0.595]),
    ],
  },
  'memphis': {
    id: 'memphis', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('studio', '太阳录音室', 0.204, 0.478, [0.054,0.215,0.354,0.741]),
      landmark('beale', '比尔街', 0.523, 0.522, [0.357,0.348,0.689,0.696]),
      landmark('pyramid', '孟菲斯金字塔', 0.825, 0.367, [0.696,0.209,0.954,0.525]),
    ],
  },
  'weihai': {
    id: 'weihai', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('fleet', '北洋海军提督署', 0.195, 0.649, [0.086,0.557,0.304,0.741]),
      landmark('park', '威海海滨公园', 0.521, 0.680, [0.393,0.595,0.650,0.766]),
      landmark('gate', '威海幸福门', 0.820, 0.627, [0.757,0.519,0.882,0.734]),
    ],
  },
  'qinhuangdao': {
    id: 'qinhuangdao', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('gate', '山海关城楼', 0.179, 0.601, [0.086,0.475,0.271,0.728]),
      landmark('fort', '老龙头', 0.536, 0.703, [0.404,0.563,0.668,0.842]),
      landmark('pavilion', '鸽子窝鹰角亭', 0.871, 0.585, [0.829,0.506,0.914,0.665]),
    ],
  },
  'zhangye': {
    id: 'zhangye', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('buddha', '张掖大佛寺', 0.216, 0.614, [0.089,0.481,0.343,0.747]),
      landmark('drum', '张掖鼓楼', 0.502, 0.630, [0.429,0.500,0.575,0.759]),
      landmark('pagoda', '万寿木塔', 0.834, 0.573, [0.779,0.411,0.889,0.734]),
    ],
  },
  'jilin': {
    id: 'jilin', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('church', '吉林天主教堂', 0.182, 0.392, [0.096,0.190,0.268,0.595]),
      landmark('river', '松江中路江岸', 0.505, 0.620, [0.339,0.544,0.671,0.696]),
      landmark('square', '吉林世纪广场', 0.829, 0.478, [0.746,0.342,0.911,0.614]),
    ],
  },
  'taoyuan': {
    id: 'taoyuan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('quarter', '大溪老街', 0.198, 0.389, [0.054,0.146,0.343,0.633]),
      landmark('bridge', '大溪桥', 0.520, 0.411, [0.379,0.190,0.661,0.633]),
      landmark('shrine', '桃园忠烈祠', 0.832, 0.408, [0.707,0.222,0.957,0.595]),
    ],
  },
  'jiujiang': {
    id: 'jiujiang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '浔阳楼', 0.175, 0.541, [0.114,0.424,0.236,0.658]),
      landmark('pavilion', '烟水亭', 0.498, 0.655, [0.429,0.582,0.568,0.728]),
      landmark('bridge', '九江长江大桥', 0.821, 0.642, [0.679,0.551,0.964,0.734]),
    ],
  },
  'turpan': {
    id: 'turpan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('minaret', '苏公塔', 0.188, 0.589, [0.096,0.437,0.279,0.741]),
      landmark('ruins', '交河故城', 0.498, 0.579, [0.343,0.494,0.654,0.665]),
      landmark('vines', '吐鲁番葡萄沟', 0.823, 0.699, [0.700,0.589,0.946,0.810]),
    ],
  },
  'bali': {
    id: 'bali', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tanah', '海神庙', 0.191, 0.617, [0.086,0.500,0.296,0.734]),
      landmark('palace', '乌布王宫', 0.505, 0.639, [0.425,0.481,0.586,0.797]),
      landmark('beratan', '布拉坦湖水神庙', 0.814, 0.576, [0.739,0.443,0.889,0.709]),
    ],
  },
  'salt-lake-city': {
    id: 'salt-lake-city', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '盐湖圣殿', 0.173, 0.484, [0.068,0.310,0.279,0.658]),
      landmark('county', '盐湖城市县大楼', 0.498, 0.519, [0.389,0.367,0.607,0.671]),
      landmark('capitol', '犹他州议会大厦', 0.836, 0.468, [0.721,0.304,0.950,0.633]),
    ],
  },
  'yilan': {
    id: 'yilan', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '宜兰车站', 0.211, 0.516, [0.093,0.418,0.329,0.614]),
      landmark('arts', '宜兰传艺园区', 0.529, 0.437, [0.357,0.285,0.700,0.589]),
      landmark('museum', '兰阳博物馆', 0.841, 0.443, [0.736,0.316,0.946,0.570]),
    ],
  },
  'nantou': {
    id: 'nantou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '集集车站', 0.180, 0.696, [0.061,0.595,0.300,0.797]),
      landmark('temple', '日月潭文武庙', 0.518, 0.585, [0.386,0.462,0.650,0.709]),
      landmark('pagoda', '慈恩塔', 0.896, 0.547, [0.854,0.411,0.939,0.684]),
    ],
  },
  'phoenix': {
    id: 'phoenix', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('heard', '赫德博物馆', 0.216, 0.579, [0.054,0.449,0.379,0.709]),
      landmark('cityhall', '菲尼克斯旧市政厅', 0.537, 0.506, [0.425,0.323,0.650,0.690]),
      landmark('luhrs', '卢尔斯塔', 0.857, 0.408, [0.789,0.114,0.925,0.703]),
    ],
  },
  'cleveland': {
    id: 'cleveland', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('market', '西区市场钟楼', 0.202, 0.478, [0.071,0.278,0.332,0.677]),
      landmark('terminal', '克利夫兰终端塔', 0.489, 0.342, [0.439,0.108,0.539,0.576]),
      landmark('music', '摇滚名人堂', 0.779, 0.566, [0.650,0.443,0.907,0.690]),
    ],
  },
  'san-jose': {
    id: 'san-jose', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('winchester', '温彻斯特神秘屋', 0.214, 0.453, [0.061,0.259,0.368,0.646]),
      landmark('basilica', '圣何塞圣若瑟大教堂', 0.518, 0.377, [0.411,0.101,0.625,0.652]),
      landmark('hall', '圣何塞市政厅', 0.825, 0.424, [0.707,0.209,0.943,0.639]),
    ],
  },
  'sacramento': {
    id: 'sacramento', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('capitol', '加利福尼亚州议会大厦', 0.198, 0.351, [0.082,0.133,0.314,0.570]),
      landmark('quarter', '萨克拉门托老城河岸', 0.527, 0.525, [0.336,0.411,0.718,0.639]),
      landmark('bridge', '萨克拉门托塔桥', 0.861, 0.411, [0.754,0.259,0.968,0.563]),
    ],
  },
  'anchorage': {
    id: 'anchorage', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('depot', '安克雷奇铁路车站', 0.189, 0.513, [0.046,0.380,0.332,0.646]),
      landmark('theatre', '第四大道剧院', 0.512, 0.443, [0.407,0.209,0.618,0.677]),
      landmark('museum', '安克雷奇博物馆', 0.812, 0.516, [0.675,0.348,0.950,0.684]),
    ],
  },
  'milwaukee': {
    id: 'milwaukee', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('hall', '密尔沃基市政厅', 0.173, 0.604, [0.082,0.405,0.264,0.804]),
      landmark('ward', '历史第三区', 0.500, 0.699, [0.311,0.601,0.689,0.797]),
      landmark('museum', '密尔沃基艺术博物馆', 0.850, 0.658, [0.739,0.532,0.961,0.785]),
    ],
  },
  'shijiazhuang': {
    id: 'shijiazhuang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('museum', '河北博物院', 0.216, 0.522, [0.075,0.411,0.357,0.633]),
      landmark('temple', '正定隆兴寺', 0.554, 0.459, [0.454,0.259,0.654,0.658]),
      landmark('bridge', '赵州桥', 0.845, 0.595, [0.736,0.513,0.954,0.677]),
    ],
  },
  'beihai': {
    id: 'beihai', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('arcades', '北海老街骑楼', 0.184, 0.684, [0.050,0.519,0.318,0.848]),
      landmark('pearl', '南珠魂雕塑', 0.489, 0.649, [0.418,0.544,0.561,0.753]),
      landmark('beach', '北海银滩', 0.839, 0.706, [0.732,0.614,0.946,0.797]),
    ],
  },
  'tampa': {
    id: 'tampa', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('plant', '亨利普兰特博物馆', 0.184, 0.427, [0.054,0.203,0.314,0.652]),
      landmark('river', '坦帕滨河步道', 0.521, 0.646, [0.350,0.551,0.693,0.741]),
      landmark('aquarium', '佛罗里达水族馆', 0.825, 0.481, [0.700,0.342,0.950,0.620]),
    ],
  },
  'yichang': {
    id: 'yichang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pavilion', '镇江阁', 0.154, 0.323, [0.071,0.203,0.236,0.443]),
      landmark('bridge', '夷陵长江大桥', 0.486, 0.386, [0.304,0.253,0.668,0.519]),
      landmark('dam', '三峡大坝', 0.836, 0.335, [0.718,0.241,0.954,0.430]),
    ],
  },
  'taian': {
    id: 'taian', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('hall', '岱庙天贶殿', 0.207, 0.389, [0.089,0.228,0.325,0.551]),
      landmark('redgate', '泰山红门', 0.516, 0.402, [0.418,0.253,0.614,0.551]),
      landmark('nantianmen', '泰山南天门', 0.843, 0.282, [0.764,0.127,0.921,0.437]),
    ],
  },
  'miaoli': {
    id: 'miaoli', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '胜兴车站', 0.216, 0.541, [0.082,0.405,0.350,0.677]),
      landmark('bridge', '龙腾断桥', 0.502, 0.437, [0.354,0.316,0.650,0.557]),
      landmark('street', '南庄老街', 0.834, 0.522, [0.711,0.361,0.957,0.684]),
    ],
  },
  'charlotte': {
    id: 'charlotte', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('nascar', '纳斯卡名人堂', 0.218, 0.585, [0.061,0.481,0.375,0.690]),
      landmark('tower', '美国银行企业中心', 0.504, 0.285, [0.454,0.038,0.554,0.532]),
      landmark('museum', '明特博物馆上城区馆', 0.800, 0.544, [0.661,0.418,0.939,0.671]),
    ],
  },
  'luzhou': {
    id: 'luzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '报恩塔', 0.186, 0.335, [0.150,0.196,0.221,0.475]),
      landmark('distillery', '泸州老窖窖池庭院', 0.457, 0.563, [0.271,0.430,0.643,0.696]),
      landmark('bridge', '泸州长江大桥', 0.846, 0.516, [0.718,0.405,0.975,0.627]),
    ],
  },
  'orlando': {
    id: 'orlando', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('fountain', '伊奥拉湖喷泉', 0.188, 0.620, [0.129,0.500,0.246,0.741]),
      landmark('courthouse', '橙县地区历史中心', 0.514, 0.528, [0.400,0.361,0.629,0.696]),
      landmark('theatre', '菲利普斯博士表演艺术中心', 0.829, 0.554, [0.696,0.437,0.961,0.671]),
    ],
  },
  'kansas-city': {
    id: 'kansas-city', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '堪萨斯城联合车站', 0.212, 0.500, [0.057,0.373,0.368,0.627]),
      landmark('liberty', '自由纪念塔', 0.516, 0.370, [0.464,0.177,0.568,0.563]),
      landmark('kauffman', '考夫曼表演艺术中心', 0.827, 0.491, [0.700,0.386,0.954,0.595]),
    ],
  },
  'dongguan': {
    id: 'dongguan', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('keyuan', '可园', 0.189, 0.687, [0.107,0.570,0.271,0.804]),
      landmark('bridge', '虎门大桥', 0.454, 0.538, [0.279,0.437,0.629,0.639]),
      landmark('square', '东莞中心广场', 0.777, 0.674, [0.664,0.563,0.889,0.785]),
    ],
  },
  'zunyi': {
    id: 'zunyi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('house', '遵义会议会址', 0.271, 0.456, [0.139,0.285,0.404,0.627]),
      landmark('street', '遵义老城街巷', 0.532, 0.491, [0.404,0.335,0.661,0.646]),
      landmark('pavilion', '凤凰山亭阁', 0.838, 0.209, [0.754,0.070,0.921,0.348]),
    ],
  },
  'indianapolis': {
    id: 'indianapolis', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('statehouse', '印第安纳州议会大厦', 0.195, 0.481, [0.061,0.272,0.329,0.690]),
      landmark('monument', '士兵与水手纪念碑', 0.500, 0.465, [0.446,0.209,0.554,0.722]),
      landmark('station', '印第安纳波利斯联合车站', 0.845, 0.519, [0.718,0.335,0.971,0.703]),
    ],
  },
  'luoyang': {
    id: 'luoyang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('gate', '丽景门', 0.180, 0.731, [0.086, 0.627, 0.275, 0.835]),
      landmark('quarter', '洛邑古城', 0.495, 0.766, [0.343, 0.671, 0.646, 0.861]),
      landmark('hall', '明堂', 0.821, 0.699, [0.739, 0.576, 0.904, 0.823]),
    ],
  },
  'jingdezhen': {
    id: 'jingdezhen', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('chimney', '陶溪川烟囱', 0.150, 0.405, [0.086, 0.152, 0.214, 0.658]),
      landmark('museum', '御窑博物馆', 0.514, 0.570, [0.336, 0.437, 0.693, 0.703]),
      landmark('kilns', '珠山御窑遗址', 0.846, 0.598, [0.739, 0.462, 0.954, 0.734]),
    ],
  },
  'kashgar': {
    id: 'kashgar', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mosque', '艾提尕尔清真寺', 0.223, 0.725, [0.107, 0.582, 0.339, 0.867]),
      landmark('gate', '喀什古城城门', 0.502, 0.766, [0.425, 0.652, 0.579, 0.880]),
      landmark('houses', '高台民居', 0.811, 0.722, [0.693, 0.557, 0.929, 0.886]),
    ],
  },
  'chengde': {
    id: 'chengde', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('puning', '普宁寺', 0.182, 0.627, [0.096, 0.513, 0.268, 0.741]),
      landmark('pavilion', '避暑山庄湖亭', 0.495, 0.674, [0.429, 0.595, 0.561, 0.753]),
      landmark('putuo', '普陀宗乘之庙', 0.816, 0.611, [0.711, 0.487, 0.921, 0.734]),
    ],
  },
  'keelung': {
    id: 'keelung', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '奠济宫', 0.182, 0.747, [0.086, 0.627, 0.279, 0.867]),
      landmark('harbour', '基隆港', 0.537, 0.816, [0.364, 0.728, 0.711, 0.905]),
      landmark('statue', '中正公园观音像', 0.855, 0.623, [0.821, 0.532, 0.889, 0.715]),
    ],
  },
  'phnom-penh': {
    id: 'phnom-penh', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '塔山寺', 0.179, 0.639, [0.093, 0.462, 0.264, 0.816]),
      landmark('palace', '金边王宫加冕殿', 0.500, 0.630, [0.357, 0.443, 0.643, 0.816]),
      landmark('monument', '金边独立纪念碑', 0.823, 0.649, [0.764, 0.513, 0.882, 0.785]),
    ],
  },
  'yangon': {
    id: 'yangon', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('shwedagon', '仰光大金塔', 0.189, 0.665, [0.089, 0.525, 0.289, 0.804]),
      landmark('hall', '仰光市政厅', 0.502, 0.772, [0.339, 0.665, 0.664, 0.880]),
      landmark('sule', '苏雷塔', 0.811, 0.747, [0.750, 0.646, 0.871, 0.848]),
    ],
  },
  'ulaanbaatar': {
    id: 'ulaanbaatar', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('monastery', '甘丹寺', 0.188, 0.756, [0.104, 0.646, 0.271, 0.867]),
      landmark('square', '苏赫巴托广场', 0.498, 0.813, [0.361, 0.734, 0.636, 0.892]),
      landmark('tower', '蓝天大厦', 0.809, 0.693, [0.746, 0.557, 0.871, 0.829]),
    ],
  },
  'almaty': {
    id: 'almaty', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '升天大教堂', 0.209, 0.655, [0.118, 0.481, 0.300, 0.829]),
      landmark('monument', '共和国广场纪念碑', 0.505, 0.646, [0.471, 0.487, 0.539, 0.804]),
      landmark('tower', '科克托别电视塔', 0.787, 0.608, [0.764, 0.462, 0.811, 0.753]),
    ],
  },
  'abu-dhabi': {
    id: 'abu-dhabi', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mosque', '谢赫扎耶德大清真寺', 0.239, 0.633, [0.096, 0.456, 0.382, 0.810]),
      landmark('louvre', '阿布扎比卢浮宫', 0.534, 0.734, [0.404, 0.658, 0.664, 0.810]),
      landmark('towers', '阿提哈德塔', 0.816, 0.614, [0.729, 0.456, 0.904, 0.772]),
    ],
  },
  'munich': {
    id: 'munich', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '慕尼黑圣母教堂', 0.218, 0.323, [0.093, 0.114, 0.343, 0.532]),
      landmark('hall', '慕尼黑新市政厅', 0.532, 0.421, [0.354, 0.044, 0.711, 0.797]),
      landmark('theatine', '铁阿提纳教堂', 0.834, 0.364, [0.739, 0.196, 0.929, 0.532]),
    ],
  },
  'hamburg': {
    id: 'hamburg', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('warehouses', '仓库城', 0.182, 0.595, [0.043, 0.424, 0.321, 0.766]),
      landmark('concert', '易北爱乐厅', 0.505, 0.478, [0.364, 0.203, 0.646, 0.753]),
      landmark('church', '汉堡圣米迦勒教堂', 0.836, 0.351, [0.782, 0.076, 0.889, 0.627]),
    ],
  },
  'nice': {
    id: 'nice', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('hotel', '内格雷斯科酒店', 0.191, 0.693, [0.096, 0.557, 0.286, 0.829]),
      landmark('promenade', '英国人散步大道', 0.493, 0.832, [0.296, 0.791, 0.689, 0.873]),
      landmark('lookout', '尼斯城堡山观景台', 0.834, 0.674, [0.729, 0.557, 0.939, 0.791]),
    ],
  },
  'naples': {
    id: 'naples', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('ovo', '蛋堡', 0.132, 0.782, [0.054, 0.696, 0.211, 0.867]),
      landmark('nuovo', '那不勒斯新堡', 0.493, 0.753, [0.382, 0.652, 0.604, 0.854]),
      landmark('square', '平民表决广场', 0.812, 0.759, [0.671, 0.658, 0.954, 0.861]),
    ],
  },
  'krakow': {
    id: 'krakow', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '瓦维尔城堡', 0.205, 0.579, [0.061, 0.443, 0.350, 0.715]),
      landmark('cloth', '克拉科夫纺织会馆', 0.562, 0.722, [0.396, 0.614, 0.729, 0.829]),
      landmark('basilica', '克拉科夫圣母圣殿', 0.827, 0.608, [0.768, 0.437, 0.886, 0.778]),
    ],
  },
  'bath': {
    id: 'bath', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('crescent', '皇家新月楼', 0.209, 0.684, [0.050, 0.582, 0.368, 0.785]),
      landmark('bridge', '普尔特尼桥', 0.516, 0.728, [0.389, 0.627, 0.643, 0.829]),
      landmark('abbey', '巴斯修道院', 0.811, 0.614, [0.721, 0.456, 0.900, 0.772]),
    ],
  },
  'belfast': {
    id: 'belfast', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('hall', '贝尔法斯特市政厅', 0.221, 0.623, [0.089, 0.449, 0.354, 0.797]),
      landmark('museum', '泰坦尼克号贝尔法斯特纪念馆', 0.545, 0.668, [0.407, 0.544, 0.682, 0.791]),
      landmark('crane', '哈兰德与沃尔夫起重机', 0.836, 0.611, [0.739, 0.481, 0.932, 0.741]),
    ],
  },
  'san-antonio': {
    id: 'san-antonio', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mission', '阿拉莫传教站', 0.234, 0.576, [0.075, 0.386, 0.393, 0.766]),
      landmark('river', '圣安东尼奥河滨步道', 0.588, 0.687, [0.482, 0.589, 0.693, 0.785]),
      landmark('tower', '美洲塔', 0.809, 0.294, [0.757, 0.057, 0.861, 0.532]),
    ],
  },
  'st-louis': {
    id: 'st-louis', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('courthouse', '圣路易斯老法院', 0.189, 0.690, [0.082, 0.563, 0.296, 0.816]),
      landmark('arch', '圣路易斯大拱门', 0.487, 0.623, [0.364, 0.430, 0.611, 0.816]),
      landmark('bridge', '伊兹桥', 0.854, 0.741, [0.739, 0.646, 0.968, 0.835]),
    ],
  },
  'pittsburgh': {
    id: 'pittsburgh', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('incline', '杜肯缆车', 0.150, 0.646, [0.071, 0.506, 0.229, 0.785]),
      landmark('fountain', '尖角州立公园喷泉', 0.516, 0.750, [0.479, 0.677, 0.554, 0.823]),
      landmark('bridge', '皮特堡大桥', 0.834, 0.690, [0.721, 0.614, 0.946, 0.766]),
    ],
  },
  'brussels': {
    id: 'brussels', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('town-hall', '布鲁塞尔市政厅', 0.220, 0.389, [0.064, 0.032, 0.375, 0.747]),
      landmark('guilds', '大广场行会建筑', 0.559, 0.532, [0.382, 0.329, 0.736, 0.734]),
      landmark('atomium', '原子球塔', 0.834, 0.392, [0.718, 0.171, 0.950, 0.614]),
    ],
  },
  'colombo': {
    id: 'colombo', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('parliament', '科伦坡旧议会大厦', 0.273, 0.601, [0.093, 0.456, 0.454, 0.747]),
      landmark('green', '加勒菲斯绿地', 0.616, 0.744, [0.479, 0.690, 0.754, 0.797]),
      landmark('lotus', '莲花塔', 0.812, 0.528, [0.782, 0.380, 0.843, 0.677]),
    ],
  },
  'lagos': {
    id: 'lagos', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('theatre', '拉各斯国家剧院', 0.246, 0.614, [0.093, 0.506, 0.400, 0.722]),
      landmark('marina', '拉各斯滨水大道', 0.566, 0.706, [0.418, 0.639, 0.714, 0.772]),
      landmark('bridge', '莱基伊科伊大桥', 0.836, 0.595, [0.736, 0.449, 0.936, 0.741]),
    ],
  },
  'seville': {
    id: 'seville', sourceWidth: 1672, sourceHeight: 941, palette: 'violet', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('giralda', '吉拉尔达塔', 0.179, 0.339, [0.129, 0.038, 0.229, 0.639]),
      landmark('plaza', '塞维利亚西班牙广场', 0.529, 0.494, [0.307, 0.316, 0.750, 0.671]),
      landmark('gold', '黄金塔', 0.866, 0.443, [0.800, 0.209, 0.932, 0.677]),
    ],
  },
  'philadelphia': {
    id: 'philadelphia', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('independence', '费城独立厅', 0.195, 0.462, [0.093, 0.184, 0.296, 0.741]),
      landmark('city-hall', '费城市政厅', 0.495, 0.392, [0.354, 0.044, 0.636, 0.741]),
      landmark('museum', '费城艺术博物馆', 0.816, 0.560, [0.686, 0.380, 0.946, 0.741]),
    ],
  },
  'florence': {
    id: 'florence', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('dome', '圣母百花大教堂', .21, .26, [.08, .03, .37, .47]),
      landmark('bridge', '佛罗伦萨老桥', .52, .57, [.36, .47, .69, .66]),
      landmark('palace', '旧宫', .80, .30, [.72, .04, .89, .48]),
    ],
  },
  'vancouver': {
    id: 'vancouver', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('sails', '加拿大广场', .17, .45, [.02, .34, .35, .55]),
      landmark('lookout', '温哥华海港中心', .42, .27, [.38, .08, .46, .44]),
      landmark('light', '布罗克顿角灯塔', .89, .51, [.85, .44, .93, .58]),
    ],
  },
  'nairobi': {
    id: 'nairobi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('centre', '肯雅塔国际会议中心', .14, .26, [.07, .03, .33, .51]),
      landmark('plaza', '蓝花楹广场', .46, .56, [.30, .42, .60, .67]),
      landmark('station', '内罗毕火车站', .82, .48, [.61, .35, .97, .60]),
    ],
  },
  'doha': {
    id: 'doha', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('museum', '多哈伊斯兰艺术博物馆', .21, .49, [.06, .31, .40, .69]),
      landmark('corniche', '多哈滨海大道', .84, .58, [.71, .47, .97, .70]),
      landmark('westbay', '多哈西湾', .80, .32, [.62, .09, .96, .48]),
    ],
  },
  'wellington': {
    id: 'wellington', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('beehive', '蜂巢大厦', .18, .32, [.08, .12, .26, .49]),
      landmark('cable', '惠灵顿缆车', .50, .38, [.44, .27, .56, .48]),
      landmark('museum', '蒂帕帕博物馆', .80, .43, [.61, .26, .96, .56]),
    ],
  },
  'venice': {
    id: 'venice', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '里亚托桥', .23, .49, [.08, .33, .38, .65]),
      landmark('canal', '威尼斯大运河', .50, .68, [.35, .58, .67, .80]),
      landmark('palace', '威尼斯总督宫', .82, .45, [.66, .17, .98, .69]),
    ],
  },
  'rio-de-janeiro': {
    id: 'rio-de-janeiro', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('statue', '里约基督像', .15, .13, [.10, .06, .19, .21]),
      landmark('beach', '科帕卡巴纳海滨', .40, .63, [.20, .53, .64, .73]),
      landmark('peak', '糖面包山', .79, .29, [.71, .15, .89, .42]),
    ],
  },
  'marrakesh': {
    id: 'marrakesh', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('minaret', '库图比亚宣礼塔', .20, .29, [.14, .01, .25, .58]),
      landmark('market', '杰马夫纳广场', .52, .58, [.35, .48, .68, .66]),
      landmark('gate', '阿格瑙门', .82, .49, [.71, .33, .91, .63]),
    ],
  },
  'kathmandu': {
    id: 'kathmandu', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('square', '加德满都杜巴广场', .18, .40, [.04, .09, .32, .70]),
      landmark('court', '纽瓦尔庭院', .50, .53, [.33, .31, .68, .72]),
      landmark('stupa', '博达哈大佛塔', .82, .42, [.71, .11, .97, .69]),
    ],
  },
  'melbourne': {
    id: 'melbourne', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '弗林德斯街车站', .21, .38, [.07, .12, .36, .57]),
      landmark('bridge', '王子桥', .50, .58, [.29, .52, .74, .66]),
      landmark('square', '联邦广场', .83, .48, [.67, .35, .97, .62]),
    ],
  },
  'dali': {
    id: 'dali', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagodas', '崇圣寺三塔', .21, .28, [.08, .01, .32, .52]),
      landmark('court', '白族庭院', .51, .47, [.33, .29, .69, .64]),
      landmark('gate', '大理古城南门', .82, .39, [.69, .18, .96, .60]),
    ],
  },
  'lijiang': {
    id: 'lijiang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('wheels', '古城大水车', .18, .46, [.04, .21, .31, .64]),
      landmark('canal', '纳西水巷', .52, .52, [.40, .31, .65, .68]),
      landmark('tower', '万古楼', .86, .22, [.74, .01, .96, .45]),
    ],
  },
  'wuxi': {
    id: 'wuxi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '清名桥', .23, .40, [.07, .28, .37, .53]),
      landmark('canal', '无锡古运河', .51, .59, [.36, .43, .65, .72]),
      landmark('street', '南长街', .81, .40, [.64, .14, .98, .56]),
    ],
  },
  'nanchang': {
    id: 'nanchang', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pavilion', '滕王阁', .17, .38, [.05, .22, .27, .58]),
      landmark('river', '赣江', .53, .60, [.41, .48, .75, .68]),
      landmark('wheel', '南昌之星', .88, .38, [.81, .23, .95, .51]),
    ],
  },
  'lanzhou': {
    id: 'lanzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '中山铁桥', .23, .43, [.04, .31, .44, .56]),
      landmark('river', '兰州黄河段', .52, .56, [.37, .46, .71, .68]),
      landmark('hill', '白塔山', .82, .24, [.68, .09, .95, .43]),
    ],
  },
  'haikou': {
    id: 'haikou', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('clock', '海口钟楼', .17, .33, [.10, .03, .22, .57]),
      landmark('street', '海口骑楼老街', .41, .42, [.23, .24, .59, .59]),
      landmark('library', '云洞图书馆', .79, .46, [.60, .33, .98, .58]),
    ],
  },
  'kaifeng': {
    id: 'kaifeng', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '开封铁塔', .20, .30, [.14, .01, .25, .55]),
      landmark('bridge', '汴河虹桥', .49, .46, [.34, .39, .63, .57]),
      landmark('hall', '龙亭', .81, .43, [.67, .25, .95, .61]),
    ],
  },
  'datong': {
    id: 'datong', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '华严寺', .23, .39, [.05, .20, .40, .57]),
      landmark('wall', '大同九龙壁', .52, .48, [.36, .36, .69, .62]),
      landmark('gate', '大同古城门', .80, .39, [.68, .16, .96, .55]),
    ],
  },
  'jeju': {
    id: 'jeju', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('rock', '龙头岩', .17, .42, [.04, .27, .29, .55]),
      landmark('market', '东门市场', .51, .43, [.32, .24, .65, .57]),
      landmark('pavilion', '观德亭', .83, .40, [.68, .23, .98, .57]),
    ],
  },
  'new-delhi': {
    id: 'new-delhi', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('gate', '新德里印度门', .17, .37, [.06, .13, .28, .57]),
      landmark('avenue', '新德里中央大道', .51, .57, [.42, .43, .59, .68]),
      landmark('palace', '印度总统府', .67, .36, [.57, .14, .95, .49]),
    ],
  },
  shaoxing: {
    id: 'shaoxing', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '水乡石桥', 0.19, 0.46, [0.03, 0.36, 0.32, 0.57]),
      landmark('canal', '绍兴河埠', 0.51, 0.57, [0.34, 0.48, 0.69, 0.7]),
      landmark('courtyard', '鲁迅故里', 0.83, 0.41, [0.72, 0.22, 0.96, 0.57]),
    ],
  },
  quanzhou: {
    id: 'quanzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('west', '仁寿塔', 0.19, 0.31, [0.11, 0, 0.27, 0.55]),
      landmark('street', '泉州西街', 0.52, 0.67, [0.28, 0.56, 0.73, 0.76]),
      landmark('east', '镇国塔', 0.83, 0.32, [0.77, 0.06, 0.9, 0.52]),
    ],
  },
  taichung: {
    id: 'taichung', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('station', '台中旧车站', 0.23, 0.34, [0.01, 0.05, 0.35, 0.54]),
      landmark('river', '绿川水岸', 0.52, 0.61, [0.42, 0.47, 0.65, 0.75]),
      landmark('theater', '台中歌剧院', 0.8, 0.34, [0.58, 0.12, 0.98, 0.5]),
    ],
  },
  nagoya: {
    id: 'nagoya', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '名古屋城', 0.23, 0.32, [0.06, 0.11, 0.39, 0.52]),
      landmark('street', '四间道', 0.53, 0.57, [0.39, 0.4, 0.68, 0.74]),
      landmark('tower', '名古屋电视塔', 0.82, 0.32, [0.76, 0, 0.89, 0.66]),
    ],
  },
  hiroshima: {
    id: 'hiroshima', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '广岛城', 0.2, 0.26, [0.04, 0.03, 0.34, 0.5]),
      landmark('garden', '缩景园', 0.47, 0.51, [0.35, 0.39, 0.58, 0.63]),
      landmark('tram', '广岛路面电车', 0.87, 0.48, [0.82, 0.41, 0.92, 0.55]),
    ],
  },
  naha: {
    id: 'naha', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('gate', '守礼门', 0.15, 0.47, [0.03, 0.29, 0.28, 0.6]),
      landmark('castle', '首里城正殿', 0.48, 0.35, [0.28, 0.15, 0.7, 0.49]),
      landmark('pottery', '壶屋陶街', 0.85, 0.48, [0.71, 0.22, 0.97, 0.63]),
    ],
  },
  phuket: {
    id: 'phuket', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('clock', '普吉老城钟楼', 0.18, 0.33, [0.07, 0.08, 0.28, 0.61]),
      landmark('street', '他朗路骑楼', 0.49, 0.41, [0.29, 0.22, 0.67, 0.6]),
      landmark('shrine', '老城华人庙宇', 0.83, 0.44, [0.69, 0.19, 0.97, 0.61]),
    ],
  },
  tainan: {
    id: 'tainan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '赤崁楼', 0.2, 0.31, [0.03, 0.1, 0.34, 0.61]),
      landmark('lane', '府城老巷', 0.51, 0.53, [0.34, 0.34, 0.59, 0.66]),
      landmark('temple', '台南孔庙', 0.72, 0.41, [0.6, 0.24, 0.85, 0.61]),
    ],
  },
  yangzhou: {
    id: 'yangzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('bridge', '五亭桥', 0.22, 0.39, [0.04, 0.22, 0.37, 0.5]),
      landmark('lake', '瘦西湖', 0.53, 0.53, [0.39, 0.4, 0.73, 0.65]),
      landmark('stupa', '瘦西湖白塔', 0.84, 0.3, [0.78, 0.13, 0.9, 0.47]),
    ],
  },
  kunming: {
    id: 'kunming', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('arch', '金马坊', 0.19, 0.33, [0.05, 0.14, 0.33, 0.51]),
      landmark('lake', '翠湖水榭', 0.53, 0.4, [0.45, 0.25, 0.61, 0.54]),
      landmark('pagodas', '东西寺塔', 0.84, 0.23, [0.77, 0.02, 0.91, 0.38]),
    ],
  },
  jinan: {
    id: 'jinan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('spring', '趵突泉', .22, .61, [.10,.55,.33,.69]),
      landmark('lake', '大明湖', .60, .63, [.42,.50,.78,.74]),
      landmark('tower', '超然楼', .84, .24, [.72,.00,.98,.48]),
    ],
  },
  ningbo: {
    id: 'ningbo', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('library', '天一阁', .24, .48, [.04,.30,.38,.68]),
      landmark('gate', '宁波鼓楼', .50, .40, [.38,.00,.64,.69]),
      landmark('bund', '宁波老外滩', .80, .51, [.64,.12,.97,.66]),
    ],
  },
  qingdao: {
    id: 'qingdao', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pavilion', '栈桥回澜阁', .10, .54, [.03,.41,.19,.67]),
      landmark('badaguan', '八大关', .47, .44, [.29,.25,.72,.58]),
      landmark('cathedral', '圣弥厄尔教堂', .84, .37, [.77,.10,.95,.59]),
    ],
  },
  guilin: {
    id: 'guilin', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('elephant', '象鼻山', .24, .50, [.04,.22,.36,.62]),
      landmark('sun', '杉湖日塔', .56, .38, [.50,.06,.63,.60]),
      landmark('moon', '杉湖月塔', .70, .42, [.66,.19,.76,.59]),
    ],
  },
  fukuoka: {
    id: 'fukuoka', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '福冈塔', .19, .35, [.15,.01,.23,.62]),
      landmark('machiya', '博多町家', .46, .50, [.26,.35,.64,.65]),
      landmark('yatai', '中洲屋台', .84, .62, [.75,.52,.94,.72]),
    ],
  },
  'ho-chi-minh-city': {
    id: 'ho-chi-minh-city', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('post-office', '西贡中央邮局', .26, .53, [.05,.30,.41,.69]),
      landmark('opera', '西贡歌剧院', .59, .48, [.42,.28,.73,.68]),
      landmark('bitexco', '比特斯科金融塔', .83, .35, [.75,.01,.89,.62]),
    ],
  },
  macau: {
    id: 'macau', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('ruins', '大三巴牌坊', .17, .36, [.03,.05,.30,.61]),
      landmark('square', '议事亭前地', .52, .64, [.30,.34,.73,.78]),
      landmark('lighthouse', '东望洋灯塔', .89, .23, [.84,.02,.94,.40]),
    ],
  },
  'hong-kong': {
    id: 'hong-kong', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('clock', '尖沙咀钟楼', .18, .43, [.13,.13,.23,.67]),
      landmark('harbour', '维多利亚港', .55, .64, [.34,.56,.79,.80]),
      landmark('central', '中环天际线', .74, .35, [.55,.04,.90,.56]),
    ],
  },
  'da-nang': {
    id: 'da-nang', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('cathedral', '岘港大教堂', .12, .46, [.02,.21,.18,.63]),
      landmark('dragon', '韩江龙桥', .57, .45, [.31,.36,.79,.54]),
      landmark('river', '韩江水岸', .68, .63, [.42,.54,.88,.74]),
    ],
  },
  sapporo: {
    id: 'sapporo', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .82 },
    landmarks: [
      landmark('hall', '北海道红砖厅', .28, .52, [.10,.26,.44,.69]),
      landmark('clock', '札幌钟楼', .53, .55, [.44,.40,.62,.70]),
      landmark('tower', '札幌电视塔', .75, .42, [.71,.11,.81,.68]),
      landmark('garden', '大通雪庭', .52, .75, [.29,.69,.74,.80]),
    ],
  },
  'chiang-mai': {
    id: 'chiang-mai', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('temple', '兰纳寺院', .24, .38, [.10,.11,.36,.63]),
      landmark('chedi', '契迪龙古塔', .49, .32, [.34,.04,.66,.59]),
      landmark('gate', '塔佩城门', .83, .52, [.68,.39,.98,.67]),
      landmark('moat', '清迈护城河', .50, .75, [.16,.68,.86,.83]),
    ],
  },
  busan: {
    id: 'busan', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('village', '甘川彩色街区', .19, .40, [.03,.18,.36,.61]),
      landmark('skyline', '釜山海岸天际线', .53, .25, [.41,.04,.65,.45]),
      landmark('bridge', '广安大桥', .81, .37, [.63,.26,.99,.49]),
      landmark('beach', '海湾沙滩步道', .45, .64, [.23,.52,.70,.75]),
    ],
  },
  osaka: {
    id: 'osaka', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '大阪城', .21, .32, [.07,.10,.35,.55]),
      landmark('canal', '道顿堀水巷', .52, .66, [.37,.47,.69,.84]),
      landmark('umeda', '梅田空中庭园', .79, .25, [.68,.05,.91,.44]),
      landmark('cherry', '城下樱庭', .30, .57, [.22,.43,.41,.69]),
    ],
  },
  fuzhou: {
    id: 'fuzhou', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('pagoda', '福州白塔', .195, .32, [.13,.02,.26,.62]),
      landmark('lanes', '三坊七巷', .43, .49, [.28,.31,.60,.63]),
      landmark('banyan', '榕荫庭院', .78, .44, [.60,.17,.95,.68]),
      landmark('bridge', '古桥水巷', .47, .72, [.31,.60,.65,.87]),
    ],
  },
  dalian: {
    id: 'dalian', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('square', '中山广场街区', .19, .36, [.02,.18,.35,.53]),
      landmark('skyline', '大连城市天际线', .48, .22, [.32,.03,.70,.39]),
      landmark('bridge', '星海湾大桥', .82, .34, [.65,.17,.99,.48]),
      landmark('harbor', '海湾漫步道', .58, .62, [.35,.50,.84,.74]),
    ],
  },
  changchun: {
    id: 'changchun', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('studio', '长影老厂区', .20, .36, [.02,.13,.36,.58]),
      landmark('street', '长春冬日街区', .52, .50, [.37,.35,.73,.69]),
      landmark('pines', '净月雪松', .86, .39, [.73,.20,.99,.56]),
      landmark('lake', '冬日冰湖', .84, .63, [.71,.55,.98,.73]),
    ],
  },
  changsha: {
    id: 'changsha', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .77 },
    landmarks: [
      landmark('tower', '天心阁', .19, .24, [.06,.04,.33,.46]),
      landmark('street', '太平街', .47, .42, [.33,.29,.61,.54]),
      landmark('academy', '岳麓书院', .78, .40, [.70,.24,.89,.54]),
      landmark('island', '橘洲江景', .52, .62, [.24,.55,.82,.69]),
    ],
  },
  birmingham: {
    id: 'birmingham', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .76 },
    landmarks: [
      landmark('brick', '布林德利运河街区', .18, .33, [.02,.03,.36,.59]),
      landmark('hall', '伯明翰市政厅', .54, .30, [.35,.08,.74,.52]),
      landmark('selfridges', '塞尔福里奇百货', .86, .32, [.72,.10,.99,.53]),
      landmark('canal', '伯明翰运河', .36, .70, [.18,.61,.56,.77]),
    ],
  },
  'johor-bahru': {
    id: 'johor-bahru', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('mosque', '苏丹阿布巴卡清真寺', .20, .29, [.05,.10,.36,.48]),
      landmark('street', '新山老城街屋', .52, .49, [.36,.39,.70,.59]),
      landmark('crown', '新山王冠拱门', .83, .33, [.72,.15,.96,.51]),
      landmark('straits', '柔佛海峡水岸', .52, .69, [.18,.62,.89,.76]),
    ],
  },
  cambridge: {
    id: 'cambridge', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .75 },
    landmarks: [
      landmark('chapel', '国王学院礼拜堂', .20, .30, [.07,0,.36,.59]),
      landmark('court', '剑桥学院庭院', .49, .50, [.35,.33,.71,.63]),
      landmark('bridge', '剑桥叹息桥', .80, .51, [.69,.39,.91,.63]),
      landmark('river', '康河柳岸', .51, .70, [.23,.65,.86,.77]),
    ],
  },
  glasgow: {
    id: 'glasgow', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .76 },
    landmarks: [
      landmark('university', '格拉斯哥大学', .21, .22, [.04,0,.38,.38]),
      landmark('chambers', '格拉斯哥市政厅', .54, .33, [.42,.10,.67,.54]),
      landmark('armadillo', '克莱德礼堂', .87, .44, [.73,.31,.99,.55]),
      landmark('river', '克莱德河岸', .54, .64, [.22,.58,.89,.71]),
    ],
  },
  penang: {
    id: 'penang', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('hall', '槟城市政厅', .18, .38, [.03,.17,.32,.60]),
      landmark('street', '乔治市街屋', .51, .44, [.32,.20,.71,.60]),
      landmark('clanhouse', '邱公司宗祠', .84, .35, [.70,.17,.99,.52]),
      landmark('jetty', '姓氏桥', .79, .60, [.60,.50,.97,.70]),
    ],
  },
  malacca: {
    id: 'malacca', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('square', '马六甲红屋广场', .22, .37, [.03,.11,.43,.65]),
      landmark('street', '鸡场街', .54, .45, [.40,.30,.72,.59]),
      landmark('gate', '圣地亚哥古城门', .84, .45, [.73,.28,.96,.63]),
      landmark('river', '马六甲河', .53, .71, [.26,.62,.78,.79]),
    ],
  },
  liverpool: {
    id: 'liverpool', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('liver', '皇家利物大厦', .16, .29, [.03,.04,.28,.55]),
      landmark('port', '利物浦港务大厦', .55, .38, [.45,.19,.65,.55]),
      landmark('dock', '皇家阿尔伯特码头', .82, .46, [.65,.32,.99,.59]),
      landmark('water', '默西河滨水区', .50, .66, [.18,.59,.82,.77]),
    ],
  },
  oxford: {
    id: 'oxford', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .75 },
    landmarks: [
      landmark('camera', '拉德克利夫图书馆', .19, .33, [.06,.04,.31,.63]),
      landmark('bridge', '牛津叹息桥', .61, .47, [.54,.37,.70,.61]),
      landmark('tower', '汤姆塔', .81, .28, [.74,0,.87,.56]),
      landmark('garden', '牛津学院花园', .85, .63, [.74,.55,.98,.73]),
    ],
  },
  wuhan: {
    id: 'wuhan', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('tower', '黄鹤楼', .16, .26, [.08,.08,.24,.44]),
      landmark('bridge', '武汉长江大桥', .50, .44, [.27,.31,.73,.54]),
      landmark('customs', '江汉关大楼', .87, .33, [.79,.15,.98,.50]),
      landmark('river', '长江水岸', .53, .65, [.29,.56,.79,.73]),
    ],
  },
  tianjin: {
    id: 'tianjin', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .75 },
    landmarks: [
      landmark('eye', '天津之眼', .20, .28, [.05,.02,.33,.52]),
      landmark('bridge', '北安桥', .46, .54, [.29,.46,.65,.60]),
      landmark('houses', '海河洋楼', .82, .39, [.62,.11,.99,.64]),
      landmark('river', '海河水岸', .50, .69, [.28,.61,.70,.77]),
    ],
  },
  stockholm: {
    id: 'stockholm', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .985, desktopCoverage: .75 },
    landmarks: [
      landmark('hall', '斯德哥尔摩市政厅', .20, .30, [.055,.035,.33,.55]),
      landmark('old-town', '斯德哥尔摩老城', .50, .46, [.34,.33,.66,.56]),
      landmark('palace', '斯德哥尔摩王宫', .82, .36, [.67,.25,.98,.49]),
      landmark('waterfront', '老城水岸', .52, .68, [.26,.59,.78,.78]),
    ],
  },
  oslo: {
    id: 'oslo', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .78 },
    landmarks: [
      landmark('fortress', '阿克什胡斯城堡', .22, .30, [.04,.10,.38,.49]),
      landmark('opera', '奥斯陆歌剧院', .52, .40, [.29,.27,.72,.52]),
      landmark('hall', '奥斯陆市政厅', .78, .27, [.68,.14,.87,.40]),
      landmark('fjord', '奥斯陆峡湾水岸', .54, .61, [.23,.54,.83,.70]),
    ],
  },
  budapest: {
    id: 'budapest', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '布达城堡', .22, .22, [.03,.07,.40,.34]),
      landmark('bastion', '渔人堡', .13, .41, [.05,.30,.20,.53]),
      landmark('bridge', '塞切尼链桥', .48, .49, [.23,.38,.72,.59]),
      landmark('parliament', '匈牙利国会大厦', .80, .31, [.63,.12,.99,.48]),
    ],
  },
  copenhagen: {
    id: 'copenhagen', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .995, desktopCoverage: .73 },
    landmarks: [
      landmark('nyhavn', '新港彩色街屋', .23, .42, [.02,.13,.44,.65]),
      landmark('church', '腓特烈教堂', .57, .27, [.48,0,.65,.55]),
      landmark('palace', '阿马林堡宫', .80, .42, [.61,.20,.99,.62]),
      landmark('canal', '新港水岸', .45, .72, [.37,.61,.60,.84]),
    ],
  },
  prague: {
    id: 'prague', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .97, desktopCoverage: .78 },
    landmarks: [
      landmark('castle', '布拉格城堡与圣维特大教堂', .23, .25, [.07,.08,.42,.39]),
      landmark('bridge', '查理大桥', .51, .56, [.29,.48,.72,.63]),
      landmark('tyn', '泰恩教堂', .83, .33, [.77,.18,.88,.46]),
      landmark('river', '伏尔塔瓦河湾', .51, .70, [.25,.62,.76,.79]),
    ],
  },
  vienna: {
    id: 'vienna', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .97, desktopCoverage: .76 },
    landmarks: [
      landmark('schonbrunn', '美泉宫花园', .20, .49, [.03,.35,.36,.65]),
      landmark('belvedere', '美景宫', .52, .44, [.38,.30,.66,.55]),
      landmark('stephen', '圣斯蒂芬大教堂', .82, .28, [.73,.04,.91,.48]),
      landmark('pool', '美景宫倒影池', .52, .62, [.39,.57,.65,.68]),
    ],
  },
  washington: {
    id: 'washington', sourceWidth: 1672, sourceHeight: 941, palette: 'northern', depthPlates: [],
    layout: { artBottom: .98, desktopCoverage: .78 },
    landmarks: [
      landmark('lincoln', '林肯纪念堂', .155, .54, [.04,.43,.27,.65]),
      landmark('monument', '华盛顿纪念碑', .505, .34, [.48,.10,.535,.57]),
      landmark('capitol', '美国国会大厦', .83, .46, [.67,.28,.985,.62]),
      landmark('pool', '国家广场倒影池', .26, .72, [.15,.65,.36,.79]),
    ],
  },
  miami: {
    id: 'miami', sourceWidth: 1672, sourceHeight: 941, palette: 'tropical', depthPlates: [],
    layout: { artBottom: .978, desktopCoverage: .76 },
    landmarks: [
      landmark('art-deco', '海洋大道装饰艺术街区', .16, .44, [.04,.27,.28,.60]),
      landmark('bay', '比斯坎湾', .63, .59, [.50,.44,.77,.72]),
      landmark('brickell', '布里克尔天际线', .80, .25, [.61,.02,.98,.46]),
    ],
  },
  'las-vegas': {
    id: 'las-vegas', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .76 },
    landmarks: [
      landmark('luxor', '卢克索金字塔', .19, .48, [.07,.35,.32,.63]),
      landmark('bellagio', '贝拉吉奥与喷泉湖', .54, .53, [.35,.26,.74,.77]),
      landmark('strat', '云霄塔', .81, .31, [.775,.05,.85,.59]),
      landmark('sphere', '拉斯维加斯球体', .86, .55, [.815,.475,.91,.61]),
    ],
  },
  chongqing: {
    id: 'chongqing', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .978, desktopCoverage: .82 },
    landmarks: [
      landmark('hongyadong', '洪崖洞', .16, .47, [.025,.28,.29,.69]),
      landmark('raffles', '重庆来福士', .50, .38, [.35,.16,.66,.61]),
      landmark('qiansimen', '千厮门大桥', .74, .51, [.62,.34,.86,.65]),
      landmark('railway', '山城轨道', .91, .52, [.83,.39,.98,.66]),
    ],
  },
  xian: {
    id: 'xian', sourceWidth: 1672, sourceHeight: 941, palette: 'warm', depthPlates: [],
    layout: { artBottom: .99, desktopCoverage: .82 },
    landmarks: [
      landmark('bell-tower', '西安钟楼', .21, .49, [.07,.24,.35,.76]),
      landmark('city-wall', '永宁门城墙', .53, .36, [.30,.17,.78,.56]),
      landmark('pagoda', '大雁塔', .86, .34, [.79,.13,.94,.53]),
    ],
  },
  seattle: {
    id: 'seattle', sourceWidth: 1672, sourceHeight: 941, palette: 'coast', depthPlates: [],
    layout: { artBottom: .985, desktopCoverage: .78 },
    landmarks: [
      landmark('space-needle', '太空针塔', .12, .32, [.075,.10,.165,.54]),
      landmark('market', '派克市场与海湾', .45, .57, [.29,.40,.70,.75]),
      landmark('wheel', '西雅图摩天轮', .625, .52, [.585,.44,.665,.60]),
      landmark('columbia', '哥伦比亚中心', .89, .23, [.85,.065,.935,.39]),
    ],
  },
};
