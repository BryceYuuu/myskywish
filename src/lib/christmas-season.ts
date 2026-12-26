import {festivalTours} from './festival-tours';
import {cityContinent, continents} from './city-continents';
import {CITIES_3D} from './city3d';

/** Curated metadata and shared preferences for the Christmas winter edition. */

export type ChristmasTourCity = {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  title: string;
  subtitle: string;
  snowy: boolean;
};

/** Ordered winter itinerary covering all cities that carry dedicated Christmas 3D displays. */
const highlights: readonly ChristmasTourCity[] = [
  { id: 'cn-harbin', name: '哈尔滨', nameEn: 'Harbin', country: 'CN', title: '索菲亚雪教堂', subtitle: '大雪漫落洋葱穹顶，圣诞树与广场灯串点亮北国冬夜', snowy: true },
  { id: 'cn-beijing', name: '北京', nameEn: 'Beijing', country: 'CN', title: '故宫雪落中轴', subtitle: '红墙琉璃瓦覆初雪，中轴暖灯映入冬夜深蓝', snowy: true },
  { id: 'cn-tianjin', name: '天津', nameEn: 'Tianjin', country: 'CN', title: '海河星环之夜', subtitle: '永乐桥摩天轮星光缓转，倒映海河冬夜波光', snowy: false },
  { id: 'cn-qingdao', name: '青岛', nameEn: 'Qingdao', country: 'CN', title: '浮山湾冬夜集市', subtitle: '五四广场海风轻拂，圣诞暖灯沿海岸渐次亮起', snowy: false },
  { id: 'cn-shanghai', name: '上海', nameEn: 'Shanghai', country: 'CN', title: '浦江外滩星灯', subtitle: '外滩钟楼缀满冬日星光，陆家嘴霓虹倒映黄浦江', snowy: false },
  { id: 'cn-hangzhou', name: '杭州', nameEn: 'Hangzhou', country: 'CN', title: '西湖冬夜灯影', subtitle: '苏堤暖灯连水雾，断桥与雷峰塔静立暮色湖心', snowy: false },
  { id: 'cn-chongqing', name: '重庆', nameEn: 'Chongqing', country: 'CN', title: '洪崖洞暖灯江雾', subtitle: '吊脚楼层叠流光与千厮门大桥，点燃山城嘉陵江岸', snowy: false },
  { id: 'cn-chengdu', name: '成都', nameEn: 'Chengdu', country: 'CN', title: '锦江天府星塔', subtitle: '锦江畔暖意微醺，天府塔身旋起冬日星轨', snowy: false },
  { id: 'cn-guangzhou', name: '广州', nameEn: 'Guangzhou', country: 'CN', title: '珠江塔影星旋', subtitle: '广州塔缠绕鎏金圣诞光环，映亮花城冬夜珠江', snowy: false },
  { id: 'cn-shenzhen', name: '深圳', nameEn: 'Shenzhen', country: 'CN', title: '鹏城云顶冬灯', subtitle: '福田天际线流光溢彩，平安塔顶星芒闪耀南国冬夜', snowy: false },
  { id: 'jp-tokyo', name: '东京', nameEn: 'Tokyo', country: 'JP', title: '芝公园圣诞塔影', subtitle: '暖橘东京塔矗立冬夜苍穹，芝公园亮起圣诞灯树', snowy: false },
  { id: 'gb-london', name: '伦敦', nameEn: 'London', country: 'GB', title: '威斯敏斯特冬夜', subtitle: '泰晤士河畔大本钟报时，威斯敏斯特缀满暖金灯串', snowy: false },
  { id: 'sg-singapore', name: '新加坡', nameEn: 'Singapore', country: 'SG', title: '滨海湾空中花园', subtitle: '金沙屋顶亮起金色灯带，蓝色垂灯沿玻璃幕墙落下', snowy: false },
  { id: 'ae-dubai', name: '迪拜', nameEn: 'Dubai', country: 'AE', title: '哈利法塔光阶', subtitle: '暖白灯光沿塔身逐层攀升，勾勒螺旋退台', snowy: false },
  { id: 'fr-paris', name: '巴黎', nameEn: 'Paris', country: 'FR', title: '塞纳河畔金塔', subtitle: '金色灯串沿铁塔桁架交织，塔脚的圣诞树映着塞纳河暮色', snowy: false },
  { id: 'ca-toronto', name: '多伦多', nameEn: 'Toronto', country: 'CA', title: '湖畔红白光环', subtitle: '红白灯环点亮加拿大国家电视塔，球场穹顶下亮起暖灯', snowy: false },
  { id: 'us-chicago', name: '芝加哥', nameEn: 'Chicago', country: 'US', title: '威利斯双星', subtitle: '红绿灯带勾勒威利斯大厦的退台，双天线在暮色中闪烁', snowy: false },
  { id: 'us-new-york', name: '纽约', nameEn: 'New York', country: 'US', title: '曼哈顿中城灯海', subtitle: '帝国大厦点亮节日鎏金冠顶，曼哈顿中城星火通明', snowy: false },
  { id: 'my-kuala-lumpur', name: '吉隆坡', nameEn: 'Kuala Lumpur', country: 'MY', title: '双塔星桥', subtitle: '金绿灯带沿双塔层层收拢，一颗星悬在天桥上', snowy: false },
  { id: 'us-seattle', name: '西雅图', nameEn: 'Seattle', country: 'US', title: '太空针塔金星', subtitle: '红绿灯环点亮飞碟观景台，塔下圣诞树与塔尖星光相映', snowy: false },
  { id: 'us-san-francisco', name: '旧金山', nameEn: 'San Francisco', country: 'US', title: '湾区冰晶塔冠', subtitle: '蓝白冰晶灯沿弧形塔冠垂下，点亮旧金山金融区', snowy: false },
  { id: 'us-los-angeles', name: '洛杉矶', nameEn: 'Los Angeles', country: 'US', title: '天使之城星冠', subtitle: '金红灯串勾勒银行塔退台，暖星映亮圆形塔冠', snowy: false },
  { id: 'de-berlin', name: '柏林', nameEn: 'Berlin', country: 'DE', title: '柏林圣诞灯球', subtitle: '电视塔化作红金圣诞球，广场灯串围出一圈暖光', snowy: false },
  { id: 'kr-seoul', name: '首尔', nameEn: 'Seoul', country: 'KR', title: '南山双色光带', subtitle: '红白灯带绕塔而上，山顶围栏亮起点点星光', snowy: false },
  { id: 'kr-busan', name: '釜山', nameEn: 'Busan', country: 'KR', title: '港湾八角星灯', subtitle: '冰蓝垂灯挂上八角飞檐，圣诞树照亮龙头山公园', snowy: false },
  { id: 'au-sydney', name: '悉尼', nameEn: 'Sydney', country: 'AU', title: '海港银帆', subtitle: '蓝白灯带沿歌剧院帆壳起伏，金色灯串映在海港上', snowy: false },
  { id: 'th-bangkok', name: '曼谷', nameEn: 'Bangkok', country: 'TH', title: '湄南河瓷光', subtitle: '郑王庙五座尖塔上，金绿灯饰勾勒出层层瓷片', snowy: false },
  { id: 'it-rome', name: '罗马', nameEn: 'Rome', country: 'IT', title: '斗兽场金色环廊', subtitle: '红金灯带沿残存的拱廊延伸，围住椭圆形看台', snowy: false },
  { id: 'it-venice', name: '威尼斯', nameEn: 'Venice', country: 'IT', title: '潟湖上的圣诞星', subtitle: '钟楼顶端亮起金星，广场圣诞树与沿岸灯串遥相呼应', snowy: false },
  { id: 'es-barcelona', name: '巴塞罗那', nameEn: 'Barcelona', country: 'ES', title: '圣家堂星旋', subtitle: '多彩灯串沿圣家堂尖塔盘旋，最高处点亮一颗星', snowy: false },
  { id: 'nl-amsterdam', name: '阿姆斯特丹', nameEn: 'Amsterdam', country: 'NL', title: '博物馆冬夜星窗', subtitle: '蓝白星灯点亮博物馆的尖顶，树下暖光映衬红砖', snowy: false },
  { id: 'us-boston', name: '波士顿', nameEn: 'Boston', country: 'US', title: '昆西市场灯街', subtitle: '红金灯环绕过铜穹顶，拱廊和店铺之间挂起暖灯', snowy: false },
  { id: 'jp-osaka', name: '大阪', nameEn: 'Osaka', country: 'JP', title: '空中庭园冰环', subtitle: '蓝白光环围住圆形天井，冰蓝灯线沿空中扶梯上升', snowy: false },
  { id: 'jp-kyoto', name: '京都', nameEn: 'Kyoto', country: 'JP', title: '镜湖池金灯', subtitle: '暖金灯串描出三层檐廊，红色小灯点缀栏杆', snowy: false },
  { id: 'vn-hanoi', name: '河内', nameEn: 'Hanoi', country: 'VN', title: '剧院前的圣诞树', subtitle: '红金灯串缠绕剧院门柱，台阶旁亮起一棵圣诞树', snowy: false },
  { id: 'it-florence', name: '佛罗伦萨', nameEn: 'Florence', country: 'IT', title: '百花穹顶星光', subtitle: '八道白色光带沿红瓦穹顶汇向金星，钟楼四角点亮绿灯', snowy: false },
  { id: 'es-seville', name: '塞维利亚', nameEn: 'Seville', country: 'ES', title: '木浪灯海', subtitle: '红白金三色灯串顺着都市阳伞的木格曲面起伏', snowy: false },
  { id: 'mx-mexico-city', name: '墨西哥城', nameEn: 'Mexico City', country: 'MX', title: '艺术宫琥珀星', subtitle: '金绿灯线勾勒中央穹顶，两翼小穹顶亮起红白灯环', snowy: false },
  { id: 'es-madrid', name: '马德里', nameEn: 'Madrid', country: 'ES', title: '王宫钟声', subtitle: '钟面环绕金色小灯，庭院里两棵圣诞树对称亮起', snowy: false },
  { id: 'cu-havana', name: '哈瓦那', nameEn: 'Havana', country: 'CU', title: '加勒比金色星夜', subtitle: '蓝金灯环层层围住圆顶，红金灯串垂挂在两侧柱廊', snowy: false },
  { id: 'at-vienna', name: '维也纳', nameEn: 'Vienna', country: 'AT', title: '市政厅雪夜集市', subtitle: '雪花落在小木屋顶，金色灯串从钟楼延伸到市集', snowy: true },
  { id: 'cz-prague', name: '布拉格', nameEn: 'Prague', country: 'CZ', title: '天文钟与星树', subtitle: '天文钟的两重灯环与广场圣诞树交相辉映', snowy: false },
  { id: 'hu-budapest', name: '布达佩斯', nameEn: 'Budapest', country: 'HU', title: '多瑙河红穹', subtitle: '红金灯线攀上穹顶，水波摇曳着河岸灯影', snowy: false },
  { id: 'de-munich', name: '慕尼黑', nameEn: 'Munich', country: 'DE', title: '木偶钟下的雪', subtitle: '雪花飘过铜色钟廊，圣诞树照亮玛利亚广场', snowy: true },
  { id: 'dk-copenhagen', name: '哥本哈根', nameEn: 'Copenhagen', country: 'DK', title: '新港彩灯', subtitle: '彩灯沿排屋屋脊起伏，帆船的缆绳也亮了起来', snowy: false },
  { id: 'se-stockholm', name: '斯德哥尔摩', nameEn: 'Stockholm', country: 'SE', title: '三皇冠之星', subtitle: '冰蓝灯点缀红砖塔楼，三顶金冠上方升起一颗星', snowy: false },
  { id: 'gb-edinburgh', name: '爱丁堡', nameEn: 'Edinburgh', country: 'GB', title: '城堡山冬灯', subtitle: '暖灯沿岩壁上的城墙延伸，两颗金星守在城门前', snowy: false },
  { id: 'it-milan', name: '米兰', nameEn: 'Milan', country: 'IT', title: '白石尖塔群星', subtitle: '蓝金灯光勾勒石柱，星星点亮教堂尖塔', snowy: false },
  { id: 'ca-montreal', name: '蒙特利尔', nameEn: 'Montreal', country: 'CA', title: '双塔初雪', subtitle: '雪花从双塔间飘落，蓝白灯光映着门前的圣诞树', snowy: true },
  { id: 'ca-vancouver', name: '温哥华', nameEn: 'Vancouver', country: 'CA', title: '五帆极光', subtitle: '五片帆顶交错亮起蓝白弧光，金灯沿码头排开', snowy: false },
  { id: 'ru-moscow', name: '莫斯科', nameEn: 'Moscow', country: 'RU', title: '大剧院初雪', subtitle: '金色灯串缠上八根石柱，台阶旁的圣诞树落满了雪', snowy: true },
  { id: 'ru-saint-petersburg', name: '圣彼得堡', nameEn: 'Saint Petersburg', country: 'RU', title: '运河边的彩色穹顶', subtitle: '雪花掠过教堂，蓝金灯环映亮彩色穹顶', snowy: true },
  { id: 'tr-istanbul', name: '伊斯坦布尔', nameEn: 'Istanbul', country: 'TR', title: '海峡金穹', subtitle: '金光沿穹顶的弧线收拢，四座尖塔亮起灯环', snowy: false },
  { id: 'id-jakarta', name: '雅加达', nameEn: 'Jakarta', country: 'ID', title: '独立广场的火焰', subtitle: '四道灯线从广场升向金色火焰', snowy: false },
  { id: 'in-mumbai', name: '孟买', nameEn: 'Mumbai', country: 'IN', title: '海港迎宾灯', subtitle: '大拱门亮起暖白灯带，两侧小拱廊泛起金光', snowy: false },
  { id: 'in-new-delhi', name: '新德里', nameEn: 'New Delhi', country: 'IN', title: '水渠与月白穹顶', subtitle: '沿着水渠的蓝灯，望向花园中央的白色穹顶', snowy: false },
  { id: 'ph-manila', name: '马尼拉', nameEn: 'Manila', country: 'PH', title: '王城平安夜', subtitle: '钟楼逐层点亮，教堂前的圣诞树挂满星光', snowy: false },
  { id: 'vn-ho-chi-minh-city', name: '胡志明市', nameEn: 'Ho Chi Minh City', country: 'VN', title: '夜空中的莲花', subtitle: '蓝白灯带盘绕玻璃外墙，半空悬着一圈金光', snowy: false },
  { id: 'br-sao-paulo', name: '圣保罗', nameEn: 'São Paulo', country: 'BR', title: '红梁下的圣诞树', subtitle: '红色横梁垂下金色灯串，玻璃展厅旁亮起圣诞树', snowy: false },
  { id: 'ar-buenos-aires', name: '布宜诺斯艾利斯', nameEn: 'Buenos Aires', country: 'AR', title: '玫瑰宫的夏夜', subtitle: '白色灯串勾勒粉墙的拱廊，圣诞树守在门旁', snowy: false },
  { id: 'br-rio-de-janeiro', name: '里约热内卢', nameEn: 'Rio de Janeiro', country: 'BR', title: '拉帕夜车', subtitle: '双层拱桥亮起金白灯带，黄电车停在灯火之上', snowy: false },
  { id: 'au-melbourne', name: '墨尔本', nameEn: 'Melbourne', country: 'AU', title: '星光站台', subtitle: '车站圆顶升起一颗星，沿着檐下灯串望见大钟', snowy: false },
  { id: 'us-philadelphia', name: '费城', nameEn: 'Philadelphia', country: 'US', title: '钟楼的雪夜', subtitle: '金灯围住钟面，雪落在市政厅北门的圣诞树上', snowy: true },
  { id: 'de-hamburg', name: '汉堡', nameEn: 'Hamburg', country: 'DE', title: '易北河上的音符', subtitle: '屋顶的灯光随波峰起伏，蓝色冰柱垂向河面', snowy: true },
  { id: 'ie-dublin', name: '都柏林', nameEn: 'Dublin', country: 'IE', title: '酒馆街的花灯', subtitle: '五间彩色店铺前，红金灯串越过条纹遮篷', snowy: false },
  { id: 'be-brussels', name: '布鲁塞尔', nameEn: 'Brussels', country: 'BE', title: '大广场的圣诞树', subtitle: '金色拱廊环绕广场，树顶星光与尖塔相望', snowy: false },
  { id: 'pl-krakow', name: '克拉科夫', nameEn: 'Kraków', country: 'PL', title: '织物会馆冬市', subtitle: '雪落在尖顶摊位上，长廊的拱门亮起暖白灯带', snowy: true },
  { id: 'pt-lisbon', name: '里斯本', nameEn: 'Lisbon', country: 'PT', title: '塔霍河畔的星', subtitle: '沿金黄色长廊望去，凯旋门上方亮起一颗星', snowy: false },
  { id: 'no-oslo', name: '奥斯陆', nameEn: 'Oslo', country: 'NO', title: '峡湾冰蓝夜', subtitle: '蓝白灯沿歌剧院的斜坡铺向水面，玻璃门厅映着暖光', snowy: true },
  { id: 'nz-wellington', name: '惠灵顿', nameEn: 'Wellington', country: 'NZ', title: '蜂巢光环', subtitle: '红金灯环逐层收拢，铜色屋顶缀着白色灯线', snowy: false },
  { id: 'th-chiang-mai', name: '清迈', nameEn: 'Chiang Mai', country: 'TH', title: '兰纳金灯', subtitle: '红灯笼排在石阶两侧，金灯照亮三重屋檐', snowy: false },
  { id: 'cn-lijiang', name: '丽江', nameEn: 'Lijiang', country: 'CN', title: '木府灯廊', subtitle: '红灯笼沿两侧回廊上山，串起三进院落', snowy: false },
  { id: 'tw-tainan', name: '台南', nameEn: 'Tainan', country: 'TW', title: '赤崁楼的飞檐', subtitle: '双阁的灯线向檐角翘起，石碑前亮起一排小灯', snowy: false },
  { id: 'kh-phnom-penh', name: '金边', nameEn: 'Phnom Penh', country: 'KH', title: '中央市场的金顶', subtitle: '金色圆顶下，红金灯带沿四条市场长廊展开', snowy: false },
  { id: 'us-st-louis', name: '圣路易斯', nameEn: 'St. Louis', country: 'US', title: '河岸银弧', subtitle: '两道银光沿着拱门升起，在河畔的树梢上方相映', snowy: false },
  { id: 'us-denver', name: '丹佛', nameEn: 'Denver', country: 'US', title: '金穹初雪', subtitle: '雪花掠过金顶，门廊下亮起一串串白灯', snowy: true },
  { id: 'cl-santiago', name: '圣地亚哥', nameEn: 'Santiago', country: 'CL', title: '夏夜的宫灯', subtitle: '红金灯串绕过阳台，蓝光映在两侧的长池边', snowy: false },
  { id: 'it-naples', name: '那不勒斯', nameEn: 'Naples', country: 'IT', title: '广场双弧', subtitle: '从铜绿穹顶向两旁望去，暖灯沿柱廊画出两道弧线', snowy: false },
  { id: 'ch-zurich', name: '苏黎世', nameEn: 'Zurich', country: 'CH', title: '利马特河的雪', subtitle: '双塔戴上两圈白灯，雪花落向石阶旁的树', snowy: true },
  { id: 'gb-oxford', name: '牛津', nameEn: 'Oxford', country: 'GB', title: '穹顶读书灯', subtitle: '蓝白灯线沿着图书馆穹顶的棱线汇向塔尖', snowy: false },
  { id: 'gb-bath', name: '巴斯', nameEn: 'Bath', country: 'GB', title: '新月楼的灯带', subtitle: '灯串沿三十段弧形立面展开，草坪上亮起一颗星', snowy: false },
  { id: 'is-reykjavik', name: '雷克雅未克', nameEn: 'Reykjavík', country: 'IS', title: '风琴雪夜', subtitle: '钟面围着一圈白光，蓝金灯沿两翼逐级落下', snowy: true },
  { id: 'jp-naha', name: '那霸', nameEn: 'Naha', country: 'JP', title: '朱殿迎星', subtitle: '红白小灯沿庭院延伸，照亮朱殿前的石阶', snowy: false },
  { id: 'jp-hiroshima', name: '广岛', nameEn: 'Hiroshima', country: 'JP', title: '五重檐灯', subtitle: '暖白灯与金灯交替亮在天守的五层飞檐上', snowy: false },
  { id: 'cn-yueyang', name: '岳阳', nameEn: 'Yueyang', country: 'CN', title: '洞庭金檐', subtitle: '三层金檐挂起红灯，石阶两侧垂下暖白灯串', snowy: false },
  { id: 'fr-nice', name: '尼斯', nameEn: 'Nice', country: 'FR', title: '蔚蓝海岸的星', subtitle: '赭红拱廊上挂满金星，蓝灯环绕广场喷泉', snowy: false },
  { id: 'cn-changchun', name: '长春', nameEn: 'Changchun', country: 'CN', title: '春城雪幕', subtitle: '冰蓝灯线沿主楼升起，雪落在两翼之间的树上', snowy: true },
  { id: 'cn-wenzhou', name: '温州', nameEn: 'Wenzhou', country: 'CN', title: '瓯城金冠', subtitle: '三圈金灯逐层收拢，蓝光沿塔冠聚向尖顶', snowy: false },
  { id: 'gb-belfast', name: '贝尔法斯特', nameEn: 'Belfast', country: 'GB', title: '铜绿穹顶之星', subtitle: '四角小穹顶亮起白灯，正门两侧垂着暖色灯串', snowy: false },
  { id: 'fi-helsinki', name: '赫尔辛基', nameEn: 'Helsinki', country: 'FI', title: '白教堂的雪阶', subtitle: '蓝灯沿石阶向上延伸，雪花飘过五座穹顶', snowy: true },
  { id: 'gb-bristol', name: '布里斯托', nameEn: 'Bristol', country: 'GB', title: '月台报时', subtitle: '钟面镶着一圈白灯，蓝光勾勒车棚两端的弧线', snowy: false },
  { id: 'gb-liverpool', name: '利物浦', nameEn: 'Liverpool', country: 'GB', title: '长廊金灯', subtitle: '灯串在石柱间垂下，红灯点缀长廊檐口', snowy: false },
  { id: 'gb-cambridge', name: '剑桥', nameEn: 'Cambridge', country: 'GB', title: '学院尖塔的星', subtitle: '金星点亮礼拜堂的尖塔，窗间石柱映着烛光', snowy: false },
  { id: 'us-honolulu', name: '檀香山', nameEn: 'Honolulu', country: 'US', title: '棕榈树的灯环', subtitle: '红白灯串盘上棕榈树干，金灯沿王宫拱廊展开', snowy: false },
  { id: 'za-cape-town', name: '开普敦', nameEn: 'Cape Town', country: 'ZA', title: '彩屋夏夜', subtitle: '七道灯串跨过石板路，连接两侧的彩色小屋', snowy: false },
  { id: 'jp-sapporo', name: '札幌', nameEn: 'Sapporo', country: 'JP', title: '红顶钟楼飘雪', subtitle: '雪花掠过红屋顶，金色灯点围住钟面', snowy: true },
  { id: 'kr-jeju', name: '济州', nameEn: 'Jeju', country: 'KR', title: '石墙上的檐灯', subtitle: '从门楼到正殿，两道金灯沿青瓦向上翘起', snowy: false },
  { id: 'tw-hualien', name: '花莲', nameEn: 'Hualien', country: 'TW', title: '松间廊灯', subtitle: '松干绕上暖灯，二楼拱廊挂着九串金光', snowy: false },
  { id: 'gb-manchester', name: '曼彻斯特', nameEn: 'Manchester', country: 'GB', title: '市政厅的金钟', subtitle: '金色光点围住钟面，白灯串从拱廊一路垂向树梢', snowy: false },
  { id: 'gb-birmingham', name: '伯明翰', nameEn: 'Birmingham', country: 'GB', title: '书页上的光环', subtitle: '冰蓝与暖金灯线沿着图书馆的三层露台交替亮起', snowy: false },
  { id: 'gb-glasgow', name: '格拉斯哥', nameEn: 'Glasgow', country: 'GB', title: '乔治广场初雪', subtitle: '雪花飘过纪念柱，蓝白小灯沿草坪伸向市政厅', snowy: true },
  { id: 'gb-york', name: '约克', nameEn: 'York', country: 'GB', title: '双塔的雪星', subtitle: '四颗金星照亮西侧双塔，雪落在尖拱窗前', snowy: true },
  { id: 'ae-abu-dhabi', name: '阿布扎比', nameEn: 'Abu Dhabi', country: 'AE', title: '白石庭院的蓝光', subtitle: '蓝白灯沿水池展开，金色光点围住庭院花纹', snowy: false },
  { id: 'ma-marrakesh', name: '马拉喀什', nameEn: 'Marrakesh', country: 'MA', title: '棕红城墙的水光', subtitle: '蓝灯围住圆池，两排暖灯照亮赭红塔楼边的小径', snowy: false },
  { id: 'np-kathmandu', name: '加德满都', nameEn: 'Kathmandu', country: 'NP', title: '山谷灯径', subtitle: '两圈小灯沿白塔外侧的步道铺开，映亮彩旗下的石阶', snowy: false },
  { id: 'co-bogota', name: '波哥大', nameEn: 'Bogotá', country: 'CO', title: '安第斯山下的树', subtitle: '广场两旁挂起白色灯串，双塔下亮起一颗星', snowy: false },
  { id: 'us-baltimore', name: '巴尔的摩', nameEn: 'Baltimore', country: 'US', title: '内港冰晶', subtitle: '蓝白灯沿玻璃金字塔汇向顶点，水面倒映码头的灯光', snowy: false },
  { id: 'us-houston', name: '休斯敦', nameEn: 'Houston', country: 'US', title: '球场星弧', subtitle: '红白光点横跨三道屋顶桁架，金灯勾勒球场两翼', snowy: false },
  { id: 'ng-lagos', name: '拉各斯', nameEn: 'Lagos', country: 'NG', title: '剧院的金色波浪', subtitle: '金蓝灯带随屋顶起伏，白色短灯串沿柱头垂落', snowy: false },
  { id: 'gb-cardiff', name: '卡迪夫', nameEn: 'Cardiff', country: 'GB', title: '护城河上的双星', subtitle: '暖光绕过多边形城墙，门楼两侧各亮起一颗星', snowy: false },
  { id: 'gr-athens', name: '雅典', nameEn: 'Athens', country: 'GR', title: '卫城的灯船', subtitle: '古老的石柱旁，船桅点亮一颗金星', snowy: false },
  { id: 'jp-nagoya', name: '名古屋', nameEn: 'Nagoya', country: 'JP', title: '久屋光廊', subtitle: '冰蓝灯带沿水池铺开，金色塔影落进涟漪', snowy: false },
  { id: 'us-new-orleans', name: '新奥尔良', nameEn: 'New Orleans', country: 'US', title: '法区平安夜', subtitle: '双塔挂上花环，烛光映亮铁艺阳台', snowy: false },
  { id: 'gb-leeds', name: '利兹', nameEn: 'Leeds', country: 'GB', title: '钟楼下的雪市', subtitle: '雪落在木屋的尖顶，钟面围起一圈暖光', snowy: true },
  { id: 'hk-hong-kong', name: '香港', nameEn: 'Hong Kong', country: 'HK', title: '维港风铃', subtitle: '四盏金铃悬在塔冠，蓝光沿金属翼片流动', snowy: false },
  { id: 'tw-taipei', name: '台北', nameEn: 'Taipei', country: 'TW', title: '竹节摘星', subtitle: '八层弧光依次托起天线上的星星', snowy: false },
  { id: 'cn-nanjing', name: '南京', nameEn: 'Nanjing', country: 'CN', title: '紫峰双梅', subtitle: '两朵五瓣梅绕着塔尖，雪落在弧形街廊', snowy: true },
  { id: 'cn-xian', name: '西安', nameEn: 'Xi’an', country: 'CN', title: '长安檐灯', subtitle: '三重金灯勾出飞檐，雪花飘过四座拱门', snowy: true },
  ...festivalTours,
] as const;

export const highlightIds = new Set(highlights.map(city => city.id));
const tourCities: readonly ChristmasTourCity[] = [
  ...highlights,
  ...CITIES_3D.filter(city => !highlightIds.has(city.id)).map(({id,name,nameEn}) => ({
    id,name,nameEn,country:id.split('-')[0].toUpperCase(),snowy:false,
    title:'屋檐上的圣诞星',subtitle:'星灯沿街区轮廓亮起，暖金灯串在暮色里轻轻闪烁',
  })),
];

// The directory, drawer and previous/next controls share one itinerary.
export const CITY_TOUR_GROUPS = continents.map(({ id, name }) => ({
  id, name, cities: tourCities.filter(city => cityContinent(city.id) === id),
}));
export const CHRISTMAS_CITY_TOURS: readonly ChristmasTourCity[] = CITY_TOUR_GROUPS.flatMap(group => group.cities);

export const CHRISTMAS_CITY_IDS = new Set(CHRISTMAS_CITY_TOURS.map(city => city.id));

export function isChristmasCity(id: string | undefined | null): boolean {
  return !!id && CHRISTMAS_CITY_IDS.has(id);
}

export function getChristmasTour(id: string | undefined | null): ChristmasTourCity | undefined {
  return id ? CHRISTMAS_CITY_TOURS.find(city => city.id === id) : undefined;
}

export function adjacentChristmasTours(id: string): {
  index: number;
  total: number;
  current: ChristmasTourCity;
  prev: ChristmasTourCity;
  next: ChristmasTourCity;
} | null {
  const index = CHRISTMAS_CITY_TOURS.findIndex(city => city.id === id);
  if (index < 0) return null;
  const total = CHRISTMAS_CITY_TOURS.length;
  return {
    index,
    total,
    current: CHRISTMAS_CITY_TOURS[index],
    prev: CHRISTMAS_CITY_TOURS[(index - 1 + total) % total],
    next: CHRISTMAS_CITY_TOURS[(index + 1) % total],
  };
}

/** Matches the Beijing-time December window used by 3D Christmas displays. */
export function isChristmasSeason(now = Date.now()): boolean {
  return new Date(now + 8 * 3600_000).getUTCMonth() === 11;
}

export const SNOW_STORAGE_KEY = 'planet-snowfall';
export const SNOW_EVENT = 'planet:snow';
