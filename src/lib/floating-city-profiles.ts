import { FLOATING_CITY_47_PROFILES } from './floating-city-47-profiles';
import { HUAIAN_FLOATING_PROFILE } from './floating-city-huaian-profile';
import type { FloatingCityProfile, FloatingLandmark, FloatingDepthPlate, FloatingPalette } from './floating-city-types';
import { BEIJING_FLOATING_PROFILE } from './floating-city-default';
import { FLOATING_CITY_EXPANSION_PROFILES } from './floating-city-expansion-profiles';
import { FLOATING_CITY_SEA_PROFILES } from './floating-city-sea-profiles';
import { FLOATING_CITY_NOVEMBER_PROFILES } from './floating-city-november-profiles';

/** Coordinates are hand-calibrated to the inspected artwork, never geographic claims. */
const box = (left:number,top:number,right:number,bottom:number) => ({left,top,right,bottom});
const landmark = (id:string,label:string,u:number,v:number,bounds:readonly [number,number,number,number],zoom=2):FloatingLandmark => ({id,label,u,v,bounds:box(...bounds),zoom});
const plate = (bounds:readonly [number,number,number,number],depth:number,featherX=.06,featherY=.10):FloatingDepthPlate => ({bounds:box(...bounds),depth,featherX,featherY});
const profile = (id:string,palette:FloatingPalette,landmarks:FloatingLandmark[],depthPlates:FloatingDepthPlate[],artBottom=.97):FloatingCityProfile => ({id,sourceWidth:1672,sourceHeight:941,baseDepth:.015,palette,landmarks,depthPlates,layout:{artBottom}});

export const FLOATING_CITY_PROFILES:Record<string,FloatingCityProfile> = {
  ...FLOATING_CITY_NOVEMBER_PROFILES,
  huaian: HUAIAN_FLOATING_PROFILE,
  ...FLOATING_CITY_EXPANSION_PROFILES,
  ...FLOATING_CITY_SEA_PROFILES,
  ...FLOATING_CITY_47_PROFILES,
  beijing:BEIJING_FLOATING_PROFILE,
  shanghai:profile('shanghai','coast',[
    landmark('pearl','东方明珠',.246,.345,[.202,.014,.29,.657],1.7),
    landmark('bund','外滩',.536,.457,[.386,.294,.693,.536]),
    landmark('lujiazui','陆家嘴天际线',.851,.278,[.751,.035,.94,.435],1.65),
  ],[plate([.741,.015,.972,.527],-.19),plate([.397,.28,.684,.56],-.02),plate([.68,.54,.974,.951],.20),plate([.174,.008,.326,.927],.24)]),
  hangzhou:profile('hangzhou','coast',[
    landmark('pagoda','雷峰塔',.233,.414,[.186,.209,.278,.537]),
    landmark('lake','西湖桥畔',.533,.615,[.454,.563,.641,.665]),
    landmark('qianjiang','钱江新城',.836,.242,[.716,.092,.955,.376],1.8),
  ],[plate([.684,.04,.98,.44],-.19),plate([.02,.19,.193,.442],-.14),plate([.365,.308,.652,.472],-.04),plate([.693,.545,.947,.945],.19),plate([.191,.189,.29,.912],.23)]),
  tokyo:profile('tokyo','violet',[
    landmark('sensoji','浅草寺',.226,.541,[.115,.319,.327,.696]),
    landmark('tower','东京塔',.51,.327,[.476,.13,.548,.474],1.8),
    landmark('skytree','晴空塔',.865,.213,[.843,.018,.892,.414],1.6),
    landmark('shibuya','涩谷街区',.803,.624,[.688,.49,.92,.743]),
  ],[plate([.77,.008,.97,.465],-.21),plate([.436,.105,.6,.587],-.035),plate([.675,.48,.972,.963],.20),plate([.071,.307,.374,.961],.24)]),
  guangzhou:profile('guangzhou','tropical',[
    landmark('canton','广州塔',.281,.34,[.258,.022,.32,.628],1.7),
    landmark('chen','陈家祠',.767,.67,[.615,.588,.894,.76]),
    landmark('zhujiang','珠江新城',.826,.265,[.745,.036,.933,.452],1.8),
  ],[plate([.696,.016,.976,.49],-.19),plate([.033,.24,.241,.602],-.06),plate([.594,.58,.947,.969],.22),plate([.252,.008,.331,.92],.24)]),
  shenzhen:profile('shenzhen','coast',[
    landmark('civic','市民中心',.455,.435,[.246,.365,.65,.534]),
    landmark('pingan','平安金融中心',.853,.282,[.824,.036,.891,.505],1.7),
    landmark('loft','创意街区',.239,.612,[.067,.493,.398,.721]),
  ],[plate([.73,.015,.974,.54],-.20),plate([.443,.15,.642,.363],-.12),plate([.259,.367,.655,.632],.025),plate([.651,.573,.974,.949],.20),plate([.053,.49,.443,.951],.23)]),
  chengdu:profile('chengdu','warm',[
    landmark('anshun','安顺廊桥',.477,.585,[.326,.49,.623,.666]),
    landmark('alleys','宽窄巷子',.164,.44,[.06,.323,.294,.55]),
    landmark('taikoo','太古里街区',.61,.42,[.463,.309,.701,.49]),
  ],[plate([.704,.065,.974,.45],-.20),plate([.45,.28,.706,.493],-.04),plate([.066,.31,.293,.747],.14),plate([.329,.495,.684,.942],.23)]),
  paris:profile('paris','warm',[
    landmark('eiffel','埃菲尔铁塔',.247,.37,[.169,.009,.35,.609],1.7),
    landmark('louvre','卢浮宫',.551,.395,[.371,.274,.733,.512]),
    landmark('notre-dame','巴黎圣母院',.884,.342,[.815,.18,.967,.498]),
  ],[plate([.025,.147,.183,.452],-.19),plate([.784,.146,.974,.548],-.14),plate([.378,.265,.726,.542],-.025),plate([.63,.567,.965,.973],.20),plate([.184,.007,.346,.923],.24)]),
  'new-york':profile('new-york','northern',[
    landmark('liberty','自由女神像',.228,.406,[.191,.157,.28,.625]),
    landmark('empire','帝国大厦',.525,.246,[.492,.02,.555,.447],1.7),
    landmark('brooklyn','布鲁克林大桥',.79,.576,[.545,.427,.99,.74],1.65),
    landmark('world-trade','世贸中心一号楼',.806,.28,[.775,.125,.839,.449],1.7),
  ],[plate([.358,.012,.687,.495],-.14),plate([.733,.11,.965,.451],-.20),plate([.564,.463,.99,.946],.17,.075,.075),plate([.175,.14,.29,.929],.24)]),
  london:profile('london','northern',[
    landmark('big-ben','大本钟',.283,.44,[.247,.24,.314,.628]),
    landmark('st-pauls','圣保罗大教堂',.494,.285,[.395,.14,.577,.42]),
    landmark('tower-bridge','伦敦塔桥',.782,.576,[.603,.405,.947,.727],1.8),
    landmark('shard','碎片大厦',.786,.22,[.755,.04,.809,.36],1.8),
  ],[plate([.66,.037,.949,.402],-.2),plate([.392,.133,.591,.508],-.035),plate([.612,.414,.969,.967],.21),plate([.035,.223,.374,.919],.24)]),
  kyoto:profile('kyoto','warm',[
    landmark('kiyomizu','清水寺',.244,.526,[.081,.365,.391,.723]),
    landmark('kinkaku','金阁寺',.453,.295,[.402,.209,.512,.36]),
    landmark('gion','祇园街巷',.811,.517,[.661,.323,.966,.658]),
  ],[plate([.691,.06,.962,.354],-.19),plate([.345,.194,.637,.441],-.12),plate([.617,.34,.98,.94],.17),plate([.042,.34,.434,.96],.24)]),
  'dream-city':profile('dream-city','violet',[
    landmark('garden','城市花园',.298,.557,[.133,.404,.481,.69]),
    landmark('towers','云端塔楼',.524,.226,[.411,.015,.639,.371],1.7),
    landmark('canal','桥畔街区',.827,.53,[.736,.385,.965,.679]),
  ],[plate([.751,.156,.974,.441],-.18),plate([.047,.206,.259,.451],-.15),plate([.38,.008,.681,.441],-.065),plate([.721,.39,.975,.933],.18),plate([.112,.407,.475,.974],.24)]),
  singapore:profile('singapore','tropical',[
    landmark('marina-bay','滨海湾金沙',.456,.376,[.315,.208,.601,.547]),
    landmark('merlion','鱼尾狮',.855,.636,[.805,.54,.896,.72]),
    landmark('supertrees','超级树',.13,.449,[.04,.34,.235,.54]),
    landmark('artscience','艺术科学博物馆',.42,.565,[.353,.486,.497,.663]),
  ],[plate([.615,.12,.972,.467],-.20),plate([.026,.313,.279,.636],-.09),plate([.311,.204,.594,.537],-.01),plate([.345,.489,.536,.913],.18),plate([.784,.531,.966,.939],.24)]),
  sydney:profile('sydney','coast',[
    landmark('opera-house','悉尼歌剧院',.291,.519,[.143,.374,.447,.659]),
    landmark('harbour-bridge','悉尼海港大桥',.802,.353,[.64,.221,.963,.469],1.8),
    landmark('sydney-tower','悉尼塔',.431,.188,[.415,.037,.445,.346],1.8),
    landmark('circular-quay','环形码头',.505,.437,[.395,.357,.668,.5]),
  ],[plate([.297,.024,.636,.365],-.19),plate([.646,.218,.965,.454],-.13),plate([.394,.371,.66,.515],-.025),plate([.137,.377,.443,.963],.24),plate([.711,.543,.965,.965],.19)]),
  'san-francisco':profile('san-francisco','coast',[
    landmark('golden-gate','金门大桥',.234,.285,[.084,.165,.365,.417],1.8),
    landmark('painted-ladies','彩绘仕女屋',.495,.585,[.292,.5,.661,.683]),
    landmark('transamerica','泛美金字塔',.806,.245,[.778,.09,.83,.408],1.8),
    landmark('salesforce','赛富时大厦',.863,.225,[.839,.076,.883,.376],1.8),
  ],[plate([.09,.154,.372,.421],-.13),plate([.709,.065,.974,.447],-.20),plate([.414,.225,.649,.514],-.035),plate([.272,.483,.675,.958],.24),plate([.704,.566,.941,.906],.17)]),
  'urban-historic':profile('urban-historic','warm',[
    landmark('clocktower','古城钟楼',.205,.427,[.147,.184,.252,.642]),
    landmark('historic-district','历史街区',.46,.479,[.277,.315,.666,.645]),
    landmark('stone-bridge','石拱桥',.646,.694,[.543,.616,.774,.813]),
    landmark('civic-terrace','古城台地',.568,.228,[.429,.081,.661,.309]),
  ],[plate([.407,.065,.716,.33],-.20),plate([.069,.255,.281,.446],-.10),plate([.282,.362,.634,.63],-.01),plate([.549,.656,.942,.936],.19),plate([.149,.18,.249,.922],.24)]),
  'urban-modern':profile('urban-modern','coast',[
    landmark('modern-skyline','现代天际线',.52,.228,[.356,.065,.667,.379],1.8),
    landmark('cultural-library','城市文化馆',.241,.546,[.108,.469,.37,.635]),
    landmark('city-plaza','城市广场',.479,.566,[.378,.478,.596,.647]),
    landmark('waterfront-district','滨水街区',.866,.528,[.735,.398,.976,.647]),
  ],[plate([.343,.047,.685,.397],-.20),plate([.067,.255,.292,.446],-.10),plate([.377,.413,.631,.637],.015),plate([.731,.394,.982,.929],.19),plate([.103,.458,.36,.903],.24)]),
};
