import {causewayPotRadius} from '../leifeng';
import { smallFirInk, tau, type DistrictModel, type V } from './district-kit';

type Form = 'spruce' | 'frost' | 'pagoda' | 'silk' | 'terrace' | 'blue';
type Lights = 'arches' | 'rings' | 'wave' | 'spiral' | 'cascade' | 'steps' | 'cables';
type Bauble = 'lantern' | 'pearl' | 'crystal' | 'bell' | 'parcel' | 'sail' | 'petal' | 'icicle';
type Crown = 'star' | 'lotus' | 'sun' | 'snow' | 'spire' | 'compass' | 'blossom' | 'flame';
type Style = {
  name: string; form: Form; lights: Lights; bauble: Bauble; crown: Crown;
  gold: number; accent: number; jewel: number;
};
function fir(name:string, form:Form, lights:Lights, bauble:Bauble, crown:Crown,
  gold:number, accent:number, jewel:number): Style {
  return {name,form,lights,bauble,crown,gold,accent,jewel};
}

// All dimensions are relative to the local tree height. These choices stay the
// same on both lenses, so close-ups and silhouettes tell the same story.
export const firStyles:Record<string,Style>={
  'cn-beijing':fir('宫檐朱灯','pagoda','arches','lantern','star',0xffbc40,0xff3723,0xffdf8e),
  'cn-hangzhou':fir('西湖金莲','silk','wave','pearl','lotus',0xffcb48,0xff871e,0xfff2aa),
  'cn-guangzhou':fir('珠江木棉','silk','spiral','petal','blossom',0xffcb57,0xff4024,0xf19737),
  'cn-shenzhen':fir('湾区流光','blue','cascade','crystal','spire',0xabfaff,0x4d80ff,0x3eebce),
  'cn-chengdu':fir('锦江芙蓉','spruce','wave','petal','blossom',0xffdd91,0xff549f,0xf396c0),
  'cn-chongqing':fir('山城千阶','terrace','steps','lantern','spire',0xffbe48,0xff451e,0xff8818),
  'us-new-york':fir('曼哈顿彩虹礼盒','spruce','spiral','parcel','spire',0xffe77a,0xff244d,0x4d94ff),
  'us-boston':fir('昆西铜钟','spruce','arches','bell','star',0xffb52a,0xd5363c,0xffecb3),
  'us-chicago':fir('风城冰棱','blue','cascade','icicle','snow',0xccf6ff,0x65adff,0xeeeeff),
  'us-los-angeles':fir('日落大道星芒','silk','spiral','crystal','sun',0xffc244,0xff595b,0xef70f4),
  'us-san-francisco':fir('金门桥弦','terrace','cables','sail','compass',0xffda78,0xff5325,0x50c7ee),
  'gb-edinburgh':fir('高地石南花','frost','arches','bell','blossom',0xffdf8d,0x9b60e5,0xe994db),
  'gb-oxford':fir('学院钟声','spruce','rings','bell','spire',0xffcb55,0x508dfe,0xe9413a),
  'sg-singapore':fir('滨海兰亭','silk','cascade','petal','lotus',0xffebcb,0xd254df,0x33f6cd),
  'my-kuala-lumpur':fir('双峰银辉','blue','cables','crystal','star',0xffdc76,0x7bc7ff,0xeeeefa),
  'cn-tianjin':fir('海河摩天轮','blue','rings','parcel','sun',0xffdd81,0x55a9ff,0xff488d),
  'ae-dubai':fir('沙海金塔','terrace','cascade','crystal','spire',0xffbf3c,0xffefb5,0x20c4b4),
  'au-melbourne':fir('弗林德斯金钟','terrace','arches','bell','sun',0xffc53f,0x4cd9c9,0xfc6552),
  'au-sydney':fir('贝壳白帆','silk','wave','sail','star',0xffefca,0x4ecaff,0xb4eaff),
  'ca-vancouver':fir('雪港五帆','frost','cascade','sail','snow',0xe8fffa,0x4a9cfd,0x5af0cc),
  'es-barcelona':fir('彩釉马赛克','terrace','steps','crystal','sun',0xffc84c,0x26cdd2,0xff564b),
  'id-jakarta':fir('独立广场火种','spruce','spiral','pearl','flame',0xffcb40,0xfd3729,0xfff3df),
  'in-mumbai':fir('海门琥珀','terrace','arches','crystal','compass',0xffb02e,0x44ded8,0xfe5924),
  'in-new-delhi':fir('花园灯盏','pagoda','rings','petal','lotus',0xffc744,0xff6c1f,0xfe63b4),
  'it-rome':fir('古城金廊','terrace','arches','pearl','star',0xffcb46,0xcc1c32,0xffeca2),
  'jp-kyoto':fir('金阁枫铃','pagoda','wave','bell','blossom',0xffb129,0xf64117,0xff7e27),
  'mx-mexico-city':fir('彩纸花轮','terrace','wave','petal','sun',0xffcb49,0xeb3173,0x24d9ad),
  'nz-wellington':fir('海风银蕨','blue','wave','sail','compass',0xddfdfc,0x77e9c1,0x4997e9),
  'se-stockholm':fir('三冠冰晶','frost','rings','crystal','spire',0xffdd70,0x3d83f8,0xbbeaff),
  'th-bangkok':fir('湄南河金焰','pagoda','steps','bell','flame',0xffbc33,0x37c9aa,0xff9d37),
  'tr-istanbul':fir('海峡蓝瓷','blue','arches','lantern','compass',0xffd768,0x3e84ff,0x8efcf4),
  'za-cape-town':fir('桌山夕照','terrace','wave','sail','sun',0xffc752,0xff5c2b,0x2dd4ba),
  'jp-osaka':fir('浮庭冰环','blue','rings','icicle','compass',0xadebff,0x7e72ff,0xf1fbff),
  'th-chiang-mai':fir('兰纳天灯','pagoda','cascade','lantern','flame',0xffbe37,0xf46727,0xfff1ac),
  'vn-ho-chi-minh-city':fir('西贡莲华','silk','arches','pearl','lotus',0xffdf8f,0xff548d,0x6fedd8),
  'np-kathmandu':fir('山谷彩幡','pagoda','cables','bell','spire',0xffc93b,0xe33b37,0x5193ef),
  'us-houston':fir('星河轨道','blue','spiral','crystal','star',0xf2f9ff,0x36a2ff,0xff7445),
  'us-honolulu':fir('海岛花环','silk','wave','petal','sun',0xffd979,0xff407d,0x4bdecb),
  'cn-lijiang':fir('玉龙雪铃','frost','steps','bell','snow',0xffe4a7,0xf64934,0x78d4fe),
  'it-florence':fir('百花金穹','spruce','cascade','petal','blossom',0xffd460,0xec4636,0xffc78f),
  'it-milan':fir('白石尖塔','frost','cascade','icicle','spire',0xfff7db,0xd5a957,0x97cdff),
  'hu-budapest':fir('多瑙红廊','spruce','cables','pearl','spire',0xffbe3c,0xee2d43,0xf9ddbb),
  'dk-copenhagen':fir('新港彩屋','spruce','steps','parcel','compass',0xffd36c,0xf84b34,0x1eaccf),
  'no-oslo':fir('峡湾极光','frost','wave','icicle','snow',0xb5fdf0,0x48e891,0x9664fb),
  'tw-tainan':fir('赤崁红灯','pagoda','rings','lantern','blossom',0xffd064,0xef251a,0xf48f25),
  'tw-hualien':fir('松园碧海','spruce','spiral','pearl','sun',0xffeb9d,0x26d4c8,0x56a6fd),
  'ru-saint-petersburg':fir('运河彩穹','frost','spiral','crystal','flame',0xffcf53,0xdc3359,0x51aef4),
  'ma-marrakesh':fir('红城花窗','terrace','rings','lantern','compass',0xffb537,0xed4d30,0x49d4bb),
  'br-rio-de-janeiro':fir('拉帕彩拱','silk','arches','parcel','sun',0xffdc38,0x53eb63,0x2d95ff),
  'cu-havana':fir('海滨彩灯街','silk','steps','parcel','star',0xffbf68,0x4ed5dd,0xff6379),
  'cn-yueyang':fir('洞庭归帆','pagoda','wave','sail','lotus',0xffd658,0x68d3b8,0xff8039),
  'jp-hiroshima':fir('护城河纸灯','pagoda','spiral','lantern','blossom',0xffedb6,0xf66d86,0xf6b345),
  'kh-phnom-penh':fir('金边花塔','pagoda','arches','petal','flame',0xffbe37,0xef6f53,0x61bfd1),
  'ae-abu-dhabi':fir('白穹珍珠','silk','rings','pearl','compass',0xffecc5,0xffbf54,0x54d3cb),
  'de-hamburg':fir('易北浪尖','blue','wave','icicle','star',0xffe6ae,0x65befa,0x4af0f7),
  'es-seville':fir('橙花木浪','silk','wave','bell','blossom',0xffc45c,0xff7c14,0xf6ead9),
  'us-baltimore':fir('内港棱镜','blue','steps','crystal','compass',0xffd764,0x31d8de,0xf97653),
  'gb-cardiff':fir('红龙焰火','spruce','spiral','bell','flame',0xffcb4e,0xe7382f,0x34d178),
};

type Light = (p:V,color:number,size:number,rotating?:boolean)=>void;

// A full-size tree's wind displacement would pull the needles away from
// the lights on market and footbridge trees. Reuse the district ink byte.
export const firNeedles = (height:number) => height<3 ? smallFirInk : 4;

// Both the mesh and the twinkling lights are appended to the district's
// existing buffers. A city switch creates no per-tree materials or textures.
export function cityFir(m:DistrictModel,light:Light,id:string,x:number,z:number,height:number,base:number) {
  const style=firStyles[id];
  if(!style)return;
  const {form,lights,bauble,crown,gold,accent,jewel}=style;
  const at=(a:number,y:number,r:number):V=>[x+height*r*Math.cos(a),base+height*y,z+height*r*Math.sin(a)];
  const lamp=(p:V,color:number,size:number)=>light(p,color,size*height*(id==='cn-hangzhou'?1.075:.93));
  // A separate collar keeps the trunk on the paved strip, even with a broad canopy.
  const potScale=id==='cn-hangzhou'?Math.min(height,causewayPotRadius/.149):height*(id==='us-new-york'?.46:.54);
  const pot=(rings:[number,number][],color:number,k:number)=>
    m.lathe(x,z,rings.map(([y,r])=>[base+y*height,r*potScale]),color,k,12);
  pot([[0,.128],[.013,.149],[.041,.134],[.046,.024],[.18,.021]],0x6c3422,0);
  pot([[.018,.148],[.027,.144]],gold,17);
  pot([[.034,.141],[.042,.136]],accent,17);

  const terrace=form==='terrace',eaves=form==='pagoda',snow=form==='frost';
  // The clock and palace have dense relief. Keep their lights, finials
  // and tier count intact while simplifying the folds between them.
  const compact=id==='cn-beijing'||id==='gb-edinburgh';
  const tiers=terrace?8:eaves?7:9;
  const step=.76/tiers;
  const needles=({
    spruce:[0x104637,0x236b46,0x2c8551],frost:[0x204658,0x4a797f,0xaadad7],
    pagoda:[0x153e32,0x17604a,0x27876d],silk:[0x124444,0x1c7161,0x36a27f],
    terrace:[0x123936,0x23695b,0x37905d],blue:[0x0a3049,0x13546a,0x248ca1],
  })[form];
  const spread=id==='us-new-york'?.645:id==='cn-hangzhou'?1:.835;
  const radius=(t:number)=>.02+spread*(eaves?.218:form==='silk'?.204:.223)*(1-t)**(terrace?.84:eaves?.92:1.05);
  const skirt=(i:number)=>.121+i*step;
  // Each bough has a dark return and a separate lit shoulder. Staggering the
  // ridges produces a feathered silhouette, including in a low-angle view.
  const branch=firNeedles(height);
  for(let i=0;i<tiers;i++){
    const n=compact?(i<3?18:12):(i<3?24:i<6?18:12);
    const r=radius(i/tiers),y=skirt(i);
    const rim=(level:number,wide:number,droop:number)=>Array.from({length:n},(_,j)=>{
      const a=j*tau/n+i*(terrace?0:eaves?.12:2.4);
      const edge=j%2===0;
      const ridge=eaves?.5+.5*Math.cos(6*a):form==='silk'?Math.sin(3*a+i*1.31):0;
      const s=edge?.89+.034*Math.cos(j*2.4+i):1;
      return at(a,level+droop*((edge?.33:-.46)+(eaves?1.34:.58)*ridge),r*wide*s);
    });
    const tips=rim(y,1,terrace?.012:.036);
    const shoulder=rim(y+step*.54,terrace?.94:eaves?.67:.755,.014);
    const top=rim(i===tiers-1?.901:y+step*1.48,i===tiers-1?.08:.32,.003);
    m.surface([rim(y+.008,.23,0),tips],needles[0],branch);
    if(compact&&needles[i%2+1]===needles[snow?2:1]){
      m.surface([tips,shoulder,top],needles[i%2+1],branch);
    }else{
      m.surface([tips,shoulder],needles[i%2+1],branch);
      m.surface([shoulder,top],needles[snow?2:1],branch);
    }
    if(snow||eaves||terrace){
      m.surface([tips,rim(y+.009,.965,terrace?.012:.036)],snow?0xe6f8ff:gold,snow?17:21);
    }
  }

  // Strands sit just outside the branch envelope. A thin emissive ribbon
  // connects the point lights, so the design survives low-resolution views.
  const strand=(count:number,place:(t:number)=>[number,number,number],color:number,k:number)=>{
    const ribbon:V[][]=[];
    for(let j=0;j<=count;j++){
      const [a,y,r]=place(j/count);
      ribbon.push([at(a,y-.0026,r-.003),at(a,y+.0026,r-.003)]);
      const hue=id==='us-new-york'?[gold,accent,jewel,0x2cffa1,0xff71bf][j%5]:
        j%7===0?jewel:j%5===0?accent:color;
      if(j<count)lamp(at(a,y,r),hue,j%5===0?.071:.055);
    }
    m.surface(ribbon,k%2?color:gold,17,false);
  };
  if(lights==='cascade'||lights==='spiral'){
    const count=lights==='cascade'?7:2;
    for(let q=0;q<count;q++)strand(Math.floor(126/count),t=>[
      q*tau/count+t*(lights==='cascade'?1.02:tau*3.25),
      .113+.75*t,radius(t)+.017,
    ],q%2?accent:gold,q);
  }else{
    const levels=lights==='rings'?6:5;
    for(let k=0;k<levels;k++){
      const t=k/levels;
      strand(34-k*4,u=>{
        const a=u*tau+k*.32;
        let lift=0;
        if(lights==='arches')lift=.051*(1-Math.abs(Math.sin(u*tau*2)));
        if(lights==='wave')lift=.035*Math.sin(3*a+k*2.4);
        if(lights==='steps')lift=.022*(Math.floor(u*4)%4-1.5);
        if(lights==='cables')lift=.074*(2*((u*3)%1)-1)**2-.01;
        return [a,.146+t*.77+lift,radius(t)+.015-.22*lift];
      },k%2?accent:gold,k);
    }
  }

  // Small hanging ornaments are real solids. Their facets remain visible
  // from the reverse side of an orbit without extra facing-camera sprites.
  for(let i=0;i<16;i++){
    const tier=[0,0,0,0,0,0,1,1,1,1,1,2,2,2,3,3][i];
    const t=.058+tier*.196;
    const a=i*2.4+tier*.47,s=height*(.0195-.007*t);
    const [px,py,pz]=at(a,.134+.75*t,radius(t)+.013);
    const color=i%3===0?jewel:i%3===1?accent:gold;
    const pendant=(rows:[number,number][],tint:number,kind=17)=>
      m.lathe(px,pz,rows.map(([v,r])=>[py+s*v,s*r]),tint,kind,compact?4:6);
    switch(bauble){
      case 'lantern':
        pendant([[-.95,.48],[-.44,.96],[.44,.96],[.95,.48]],i%3?accent:gold,21);
        pendant([[-1.68,.08],[-.98,.2],[-.92,.53]],gold);
        break;
      case 'bell':
        pendant([[-.88,1.03],[-.55,.7],[.58,.57],[.86,.23]],color);
        break;
      case 'crystal':
      case 'icicle':
        pendant([[bauble==='icicle'?-2.1:-1.18,.04],[.3,.81],[1.22,.05]],color,21);
        break;
      case 'sail':
        m.surface([[[px-s,py-s,pz],[px+s,py-s,pz],[px,py-s,pz+s]],
          [[px+.36*s,py+s,pz],[px+.5*s,py+s,pz],[px+.42*s,py+s,pz+.07*s]]],color,21);
        m.beam([px-s,py-s,pz],[px+s,py-s,pz],s*.18,gold,17);
        break;
      case 'parcel':
        m.box(px,py-.84*s,pz,1.64*s,1.68*s,1.64*s,color,17);
        m.box(px,py-.89*s,pz,.35*s,1.78*s,1.73*s,i%3?gold:accent,21);
        m.box(px,py-.16*s,pz,1.73*s,.32*s,1.73*s,i%3?gold:accent,21);
        break;
      case 'petal':
        for(let j=0;j<5;j++){
          const angle=tau*j/5;
          const v=(u:number,r:number):V=>[px+s*r*Math.sin(u)*Math.sin(a),py+s*r*Math.cos(u),pz-s*r*Math.sin(u)*Math.cos(a)];
          m.surface([[[px,py,pz],v(angle-.53,.83)],[v(angle+.53,.83),v(angle,1.29)]],i%2?accent:jewel,21,false);
        }
        break;
      case 'pearl':
        pendant([[-1,.14],[-.49,.85],[.49,.85],[1,.14]],color);
    }
    lamp([px,py,pz],color,.048);
  }

  // The finial has a raised centre on both sides. Lotus petals and flames
  // are radial; stars get a second, smaller transverse face for side views.
  pot([[.842,.011],[.947,.007]],gold,17);
  if(crown==='lotus'||crown==='blossom'||crown==='flame'){
    const flower=crown!=='flame',n=crown==='lotus'?9:5;
    for(let j=0;j<n;j++){
      const a=j*tau/n;
      m.surface([
        [at(a-.2,.875,.008),at(a,.868,.011),at(a+.2,.875,.008)],
        [at(a-.39,.918,.045),at(a,.911,.064),at(a+.39,.918,.045)],
        [at(a-.04,.966,.052),at(a,.97,.055),at(a+.04,.966,.052)],
      ],flower?(j%2?gold:accent):accent,21,false);
    }
    pot([[.899,.009],[.938,.028],[1,.001]],gold,21);
  }else{
    const points=crown==='snow'?6:crown==='sun'?10:crown==='compass'?8:5;
    const r=crown==='spire'?.049:.068;
    for(const angle of [.28,.28+Math.PI/2]){
      const rim=Array.from({length:points*2},(_,i):V=>{
        const a=i*tau/(points*2);
        const scale=i%2?(crown==='sun'?.64:.38):crown==='compass'&&i%4?.59:1;
        const dx=Math.sin(a)*scale*r;
        return [x+height*dx*Math.cos(angle),base+height*(1-r+Math.cos(a)*scale*r),z+height*dx*Math.sin(angle)];
      });
      for(const sign of [-1,1]){
        const tip=m.point(at(angle+Math.PI/2,1-r,sign*r*.3),gold,21);
        const ring=rim.map(p=>m.point(p,sign===1?gold:0xffedd2,21));
        for(let i=0;i<ring.length;i++)m.ids.push(tip,ring[i],ring[(i+1)%ring.length]);
      }
    }
    if(crown==='spire')pot([[.822,.033],[.881,.026],[.921,.012]],jewel,21);
  }
  lamp(at(0,.935,0),gold,.27);
}
