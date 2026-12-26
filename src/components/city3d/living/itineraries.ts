import {world,waterways} from './world';
/** Front-stage flight, distant migration and a second, locally chosen moving subject.
 * Handedness, height, transit time and opening phase are tuned to each skyline. */
export type Species='parrot'|'egret'|'tern'|'gull'|'crane'|'dove'|'hawk'|'magpie'|'goose'|'beeEater'|'swift'|'ibis';
export type Hull='sail'|'dhow'|'launch'|'raft'|'basket'|'swan'|'gondola'|'ferry'|'junk'|'longtail'|'paddle';
export type Float=Hull|'carp'|'swallow'|'diamond'|'disc'|'glider'|'balloon'|'biplane'
  |'bee'|'airship'|'petal'|'maple'|'plane'|'butterfly'|'rosette'|'firefly'|'dragonfly'|'ribbon'
  |'origami'|'star'|'moon'|'skyLantern'|'bat';
export type Formation='line'|'weave'|'arc'|'thermal';
export type Cruise={x:number;z:number;rx:number;rz:number;scale:number};
export type Passage={
  label:string;species:Species;flock:number;side:number;lift:number;
  seconds:number;phase:number;float:Float;paint:number;trim:number;cruise?:Cruise;formation?:Formation
};
function tour(label:string,species:Species,flock:number,side:number,lift:number,
  seconds:number,phase:number,float:Float,paint:number,trim:number,cruise?:Cruise):Passage {
  return {label,species,flock,side,lift,seconds,phase,float,paint,trim,cruise};
}

export const passages:Record<string,Passage>={
  ...world,
  'cn-yangzhou':tour('东关街白鹭与纸鸢','egret',3,1,.145,26,.15,'swallow',0x1f8792,0xfbd391),
  'cn-wuxi':tour('河湾掠鹭与游鱼风筝','egret',2,-1,.169,23,.78,'carp',0xcc4833,0xffeaa7),
  'cn-shaoxing':tour('桥头掠燕与蓝染纸鸢','swift',5,1,.14,17,.04,'diamond',0x24598a,0xffedd5),
  'cn-dali':tour('苍山飞雁与洱海滑翔伞','goose',5,-1,.225,29,.62,'glider',0xde4c39,0x66d7d5),
  'cn-nanning':tour('白鹭与壮锦热气球','egret',4,1,.176,27,.92,'balloon',0xe85b2e,0x5cdac2),
  'cn-zunyi':tour('檐前白鸽与红燕风筝','dove',4,1,.15,19,.38,'swallow',0xc74429,0xffdf9d),
  'cn-chengde':tour('山谷苍鹰与迎风双尾鸢','hawk',2,-1,.217,27,.33,'diamond',0x1b7d8b,0xffb04f),
  'cn-quanzhou':tour('双塔鸽阵与燕尾纸鸢','dove',6,-1,.219,24,.81,'swallow',0xd74730,0xffce70),
  'cn-turpan':tour('绿洲蜂虎与葡萄色条纹气球','beeEater',5,1,.147,19,.52,'balloon',0x8b4279,0xffc643),
  'cn-jingdezhen':tour('御窑喜鹊与青花团扇风筝','magpie',3,-1,.163,21,.26,'disc',0x224998,0xfff6df),
  'cn-zhenjiang':tour('石塔归雁与金鲤风筝','goose',4,1,.174,26,.14,'carp',0xde7725,0xffdd78),
  'se-stockholm':tour('港湾银鸥与水上飞机','gull',4,-1,.172,25,.21,'biplane',0xc53432,0xffe7be),
  'cn-datong':tour('檐上白鸽与彩绘沙燕','dove',5,-1,.184,22,.49,'swallow',0x174877,0xffc350),
  'cn-shijiazhuang':tour('环塔飞雁与联翅滑翔伞','goose',6,-1,.18,27,.35,'glider',0xd73935,0xffcc48),
  'cn-hefei':tour('湖畔白鹭与湖蓝热气球','egret',3,1,.141,29,.64,'balloon',0x137f9a,0xfadb89),
  'cn-luzhou':tour('江畔水鸟与红鲤风筝','tern',4,-1,.199,22,.74,'carp',0xd14532,0xffba47),
  'tw-taitung':tour('纵谷热气球与彩翼蜂虎','beeEater',3,1,.204,20,.54,'balloon',0xc7483d,0xfbc945),
  'cn-jilin':tour('江畔鹤群与雪晶团鸢','crane',4,-1,.186,25,.79,'disc',0x327095,0xecfdff),
  'gh-accra':tour('海岸蜂虎与金红绿风筝','beeEater',4,1,.15,21,.46,'diamond',0x27835b,0xffca3c),
  'in-mumbai':tour('海风燕鸥与双色切线风筝','tern',3,-1,.192,20,.05,'diamond',0xcb3060,0xffc948),
  'ae-abu-dhabi':tour('白色穹顶与滑翔的游隼','hawk',2,1,.219,32,.24,'glider',0x1c7e75,0xe8c267),
  'uz-samarkand':tour('蓝穹顶盘鸽与星纹团鸢','dove',5,1,.193,26,.52,'disc',0x006c99,0xf4c961),
  'us-anchorage':tour('野雁编队与红色水上飞机','goose',5,1,.154,29,.22,'biplane',0xd23327,0xffcf64),
  'cn-jiayuguan':tour('关隘盘鹰与沙海滑翔伞','hawk',2,1,.186,31,.6,'glider',0xd06323,0xffe3a0),
  'cn-taiyuan':tour('双塔雨燕与并翅风筝','swift',6,-1,.137,18,.76,'swallow',0x9c292b,0xeeba48),
  'in-new-delhi':tour('园陵白鹮与菱形纸鸢','ibis',4,-1,.163,24,.24,'diamond',0xf47b24,0x108a66),
  'kh-siem-reap':tour('池上白鹮与长尾风筝','ibis',4,1,.211,27,.36,'swallow',0xa43535,0xffd578),
  'jp-kyoto':tour('镜湖池白鹭与锦鲤幡','egret',2,1,.163,27,.72,'carp',0xc53428,0xf5db9e),
  'jp-naha':tour('琉球燕鸥与海风滑翔伞','tern',5,-1,.184,23,.29,'glider',0x009eab,0xff8054),
  'kr-seoul':tour('南山喜鹊与观景气球','magpie',3,1,.202,24,.1,'balloon',0xdd5373,0xffd693),
  'gr-athens':tour('卫城雨燕与海蓝滑翔伞','swift',5,1,.176,21,.88,'glider',0x1a76b7,0xfff7ca),
  'au-sydney':tour('歌剧院银鸥与双帆船','gull',5,-1,.202,26,.5,'sail',0x164875,0xfffbdf,
    {x:29.5,z:-10,rx:5,rz:13,scale:1.17}),
  'qa-doha':tour('滨海掠燕与三角帆木船','tern',3,-1,.183,22,.28,'dhow',0x95412c,0xffde97,
    {x:2,z:-17,rx:17,rz:4.8,scale:1.2}),
  'cn-kaifeng':tour('龙亭白鹭与画舫','egret',3,1,.157,25,.81,'launch',0xb0482d,0xfeba54,
    {x:-6.5,z:17,rx:1.6,rz:4.8,scale:.79}),
  'tw-taichung':tour('双亭夜鹭与锦鲤风幡','egret',3,-1,.156,24,.3,'carp',0x276a8a,0xffc75b),
  'gb-edinburgh':tour('王子街银鸥与高地风筝','gull',3,1,.17,27,.45,'diamond',0x204e95,0xfff3d9),
};

// Endpoints straddle each hand-set water corridor in map coordinates.
// The narrow return arm keeps the boats clear of the jetties on both tacks.
export type Coast={path:[number,number,number,number];beam:number;size:number;start?:number;hull:Hull;shade:number;trim:number};
export const crossings: Record<string,Coast>={
  ...waterways,
  'se-stockholm':{path:[-102,37.5,-72,35],beam:1.46,size:.97,hull:'sail',shade:0x1f5370,trim:0xfff6e0},
  'cn-zhenjiang':{path:[-229,-96,-181,-98],beam:1.3,size:1.13,hull:'launch',shade:0x98441d,trim:0xffc14d},
  'in-mumbai':{path:[106,592,117,612],beam:1.12,size:.7,hull:'sail',shade:0xe27543,trim:0xeeeac4},
  'us-anchorage':{path:[-116,-82,-78,-143],beam:1.84,size:1.48,hull:'sail',shade:0x254579,trim:0xfde8ad},
  'cn-jilin':{path:[-38,131,21,131],beam:1.7,size:1.12,hull:'launch',shade:0x284061,trim:0xff994c},
  'cn-luzhou':{path:[-15,-208,17,-239],beam:1.52,size:1.27,hull:'dhow',shade:0x6b3025,trim:0xdec175},
};
