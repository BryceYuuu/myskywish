// Used only by the local inspection sheet. The scene imports no translated labels.
import {motifs} from './motifs';
const terms:Record<string,string>={
  arch:'悬灯门架',bollard:'系船柱和垂链',books:'旧书摊',cafe:'遮阳伞咖啡座',
  cloth:'织毯摊',court:'城门盾徽与挑灯',dial:'铜圈座钟',flower:'鲜花摊',
  fruit:'鲜果摊',gallery:'露天画架',gong:'铜锣架',ice:'冰晶柱群',
  lens:'交叠光环',lotus:'莲花灯',lyre:'琴键与音管雕塑',market:'彩棚市集',
  orchard:'果树花池',palm:'棕榈花池',pastry:'点心摊',pine:'松林花池',
  plum:'粉花树丛',pylon:'桥塔承台灯带',quay:'码头系缆链与灯桩',record:'唱片雕塑',
  sail:'群帆雕塑',screen:'街头灯屏',scroll:'挂轴画架',star:'星芒雕塑',
  swan:'湖面天鹅脚踏船',tea:'双伞茶席',tide:'潮汐灯墙',tram:'电车造型小亭',
  truss:'桥墩铆钉与金属支板',urn:'铜器陈设',vase:'花器陈列',wheel:'桥上轮形栏灯',
};
export function detailLabel(id:string){
  return [...new Set(motifs[id]?.[0].split(' ').map(k=>terms[k]))].join('、');
}
