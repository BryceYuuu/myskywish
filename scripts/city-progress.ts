/** Run npm run report:city3d after a batch. Identical runs preserve the last comparison. */
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import type {BufferGeometry} from 'three';
import {CITIES_3D} from '../src/lib/city3d';
import {buildingGeometryBuffers, decodeCity, makeTerrain, readDem, type CityFile} from '../src/components/city3d/city-data';
import {buildQuarter} from '../src/components/city3d/landmarks/quarter';
import {districts,quarters} from '../src/components/city3d/districts';
import {makeUniforms} from '../src/components/city3d/city-shaders';
import {analyzeCityScene} from '../src/components/city3d/city-theme';
import {COMPACT_ROOF_LIMIT,roofFocus,ROOF_STRIDE} from '../src/components/city3d/roof-sites';
import {getSculptExclude,SCULPTED_CITY_IDS} from '../src/components/city3d/landmarks/excludes';
import {detailElevations} from '../src/components/city3d/landmarks/elevation';
import {carveArchitecture} from '../src/components/city3d/carving/architecture';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {extendDistrict} from '../src/components/city3d/landmarks/extension';
import {waterTraffic} from '../src/components/city3d/landmarks/waterside';
import {detailLabel} from '../src/components/city3d/landmarks/world-detail/labels';
import {livingMetrics} from '../src/components/city3d/living/meshes';
import {plans} from '../src/components/city3d/neighborhood/plans';
import {laneModels} from '../src/components/city3d/neighborhood/blocks';
import {treeGeometry} from '../src/components/city3d/foliage';
import {loadMoment} from '../src/components/city3d/moments/loader';
import {streetModel} from '../src/components/city3d/moments/street';
import {airborne} from '../src/components/city3d/moments/air';
import {buildQinhuai} from '../src/components/city3d/nanjing/waterfront';
import {levelQuays} from '../src/components/city3d/nanjing/river';
import {princesStreet} from '../src/components/city3d/landmarks/princes-street';
import {secondaryStudies,studies} from '../src/components/city3d/landmarks/studies';
import {bund} from '../src/components/city3d/landmarks/bund';
import {palace} from '../src/components/city3d/landmarks/palace';
import {hongya} from '../src/components/city3d/landmarks/hongya';
import {canal} from '../src/components/city3d/landmarks/pingjiang';
import {huaian} from '../src/components/city3d/landmarks/huaian';
import {causewayModel, buildHangzhouSite} from '../src/components/city3d/landmarks/hangzhou-model';
import {hangzhouShots} from '../src/components/city3d/hangzhou-views';
import {christmasDisplay,hasThemedDisplay,holidayLights} from '../src/components/city3d/landmarks/christmas';
import {firStyles} from '../src/components/city3d/landmarks/city-firs';

const builders:typeof studies={...studies,'cn-shanghai':bund,'cn-beijing':palace,'cn-chongqing':hongya,'cn-suzhou':canal,'cn-huaian':huaian};
const base='public/assets/city3d/', out='docs/city-atlas/progress';
function bytes(g:BufferGeometry){
  return (g.index?.array.byteLength??0)+Object.values(g.attributes).reduce((a,b)=>a+b.array.byteLength,0);
}
async function measure(id:string){
  const file:CityFile=decodeCity(JSON.parse(readFileSync(base+id+'.json','utf8')));
  if(!file.dem || !existsSync(base+file.dem.src))throw new Error(id+' missing terrain');
  let buildings=0,center=0;
  // The catalogue origin and the landmark are not always the same point.
  for(const {p,f} of file.buildings){
    if(f || !p.length)continue;
    buildings++;
    let x=0,z=0;
    for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1];}
    if(x*x+z*z<=(10000*p.length/2)**2)center++;
  }
  const dem=file.dem;
  const terrain=makeTerrain(await readDem(Uint8Array.from(readFileSync(base+dem.src)).buffer,dem.grid),
    dem.grid,file.radius/10,2.2*(dem.relief??1),!!dem.sea);
  if(id==='cn-nanjing')levelQuays(terrain.elevation);
  const exclude=getSculptExclude(id);
  const {tiers,skylineCenter}=analyzeCityScene(file,terrain,exclude);
  const {roofs}=buildingGeometryBuffers(file,false,terrain,exclude,tiers,roofFocus(id,skylineCenter));
  let offices=0,crowns=0,compactCrowns=0;
  for(let i=0;i<roofs.length/ROOF_STRIDE;i++){
    const profile=Math.floor(roofs[roofs.length/2+i*4+3]);
    if(profile<4)continue;
    if(profile===4)offices++;
    crowns++;
    if(i<COMPACT_ROOF_LIMIT)compactCrowns++;
  }
  const lake=id==='cn-hangzhou',district=districts[id];
  const model=lake?causewayModel():new DistrictModel();
  const parcels=quarters[id]?.parcels.length??0;
  if(parcels)buildQuarter(model,id,file,terrain);
  else if(district)builders[id](model);
  if(id==='gb-edinburgh')princesStreet(model);
  if(district)detailElevations(model,district.opening[1],district.site[4]);
  if(district)carveArchitecture(model,id);
  const park=district?extendDistrict(model,id,terrain):undefined;
  const live=livingMetrics(id);
  function measureScenery(){
    if(!live.instances)return undefined;
    let houses=0,treeCrowns=0,lotBytes=0;
    let sceneryBytes=live.meshBytes,sceneryTriangles=live.triangles;
    function use(g:BufferGeometry,copies:number){
      sceneryBytes+=bytes(g);
      sceneryTriangles+=g.index!.count*copies/3;
      g.dispose();
    }
    function grove(points?:Float32Array){
      if(!points?.length)return;
      const trees=treeGeometry(points,'park');
      treeCrowns+=trees.instanceCount;
      use(trees,trees.instanceCount);
    }
    grove(park);
    if(plans[id]){
      const lots=readFileSync(base+'lanes/'+id+'.bin');
      const lane=laneModels(id,terrain,lots);
      lotBytes=lots.byteLength;
      houses=lane.geometry.instanceCount;
      use(lane.geometry,houses);
      grove(lane.trees);
    }
    const river=waterTraffic(id);
    if(river)use(river.craft(),river.count);
    const label=live.label+(river?'、'+river.count+' 艘游船':'');
    return {label,houses,treeCrowns,sceneryTriangles,sceneryBytes,lotBytes,
      surroundings:plans[id]?.name, foreground:detailLabel(id)||undefined,
      movingInstances:live.instances,movingBytes:live.meshBytes,movingBatches:live.drawCalls};

  }
  const scenery=measureScenery();
  const site=lake||!!district;
  const geometry=site?[model.finish()]:[];
  if(id==='cn-nanjing'){
    const river=new DistrictModel();
    buildQinhuai(river);
    geometry.push(river.finish());
  }
  const models=[model];
  if(district?.secondary){
    const second=new DistrictModel();
    secondaryStudies[id]!(second);
    detailElevations(second,district.secondary.opening[1],district.secondary.site[4]);
    geometry.push(second.finish());
    models.push(second);
  }
  if(lake)geometry.push(...hangzhouShots.map((_,i)=>buildHangzhouSite(i)));
  const moment=await loadMoment(id);
  if(!moment&&id!=='cn-nanjing')throw Error(id+' missing street');
  const street=moment?streetModel(moment):undefined;
  const detail=street&&moment?[street.finish(),airborne(moment.mood)]:[];
  // Both flight paths reuse the same geometry. Count the point positions
  // separately since they have neither ink nor a triangle index.
  const streetStats=street&&moment?{
    moment:moment.title[0],people:moment.people.length,mood:moment.mood,
    streetTriangles:detail.reduce((n,g)=>n+g.index!.count/3,0),
    streetBytes:detail.reduce((n,g)=>n+bytes(g),street.bulbs.length*4),
    streetVertices:detail.reduce((n,g)=>n+g.attributes.position.count,0),
    lamps:street.bulbs.length/3,
  }:undefined;
  geometry.push(...detail);
  const triangles=geometry.reduce((n,g)=>n+g.index!.count/3,0);
  const vertices=geometry.reduce((n,g)=>n+g.attributes.position.count,0);
  const meshBytes=geometry.reduce((n,g)=>n+bytes(g),(street?.bulbs.length??0)*4);
  const display=christmasDisplay(id,0,'christmas');
  let points=0,extraBytes=0,snowPoints=0;
  for(const [i,part] of models.entries()){
    const event=i===0?display:display?.secondary;
    if(!event)continue;
    if(!site)throw new Error(id+' missing scene');
    const before=part.bulbs.length;
    const lights=holidayLights(part,makeUniforms(),event),decorated=part.finish();
    points+=lights.geometry.attributes.position.count;
    // The same point buffer carries static lamps and negative-size snowflakes.
    const sparkle=lights.geometry.attributes.sparkle;
    for(let k=0;k<sparkle.count;k++)if(sparkle.getW(k)<0)snowPoints++;
    extraBytes+=bytes(decorated)-bytes(geometry[i])+4*(part.bulbs.length-before)+bytes(lights.geometry);
    lights.geometry.dispose();lights.material.dispose();decorated.dispose();
  }
  const firs=models.flatMap(part=>part.firs);
  const firCount=firs.length, firName=firCount?firStyles[id]?.name:undefined;
  const firTriangles=firs.reduce((sum,tree)=>sum+tree.triangles,0);
  const firLights=firs.reduce((sum,tree)=>sum+tree.lights,0);
  if(firs.some(tree=>!(tree.triangles>0&&tree.lights>0))||firLights+snowPoints>points)
    throw new Error(id+' inconsistent Christmas tree geometry or lighting');
  for(const g of geometry)g.dispose();
  const surface=district?statSync(base+'surfaces/'+id+'.bin').size:0;
  const pack=site ? triangles>0 : SCULPTED_CITY_IDS.includes(id);
  if(!pack || !site || !compactCrowns || !points)throw new Error(id+' incomplete city scene');
  return {id,themed:hasThemedDisplay(id),parcels,offices,buildings,center,pack,site,vertices,triangles,meshBytes,points,extraBytes,surface,crowns,compactCrowns,...streetStats,scenery,
    firCount,firName,firTriangles,firLights,snowPoints};
}
type Row=Awaited<ReturnType<typeof measure>>;
// The pre-tree inventory was audited before this batch. The 58 new designs
// were absent, Madrid had two firs and the other 175 cities had one each.
// Do not synthesize historical triangle counts or mutate the earlier rows.
function treeCount(r:Row){
  return r.firCount ?? (!r.points||firStyles[r.id]?0:r.id==='es-madrid'?2:1);
}
async function main(){
const current:Row[]=[];
for(const c of CITIES_3D)current.push(await measure(c.id));
const last:{current:Row[],previous:Row[]}|undefined=existsSync(out+'.json')?JSON.parse(readFileSync(out+'.json','utf8')):undefined;
const previous=(last?(JSON.stringify(last.current)===JSON.stringify(current)?last.previous:last.current):[])
  // The previous schema recorded light counts but did not distinguish the original
  // eighteen themed displays from automatically placed strands.
  .map(r=>({...r,themed:r.themed??(r.points>0&&!r.parcels&&hasThemedDisplay(r.id)),crowns:r.crowns??0,compactCrowns:r.compactCrowns??0}));
const old=new Map(previous.map(r=>[r.id,r]));
const names=new Map(CITIES_3D.map(c=>[c.id,c.name]));
const count=(rows:Row[],test:(r:Row)=>boolean)=>rows.filter(test).length;
const percent=(n:number)=> (100*n/current.length).toFixed(1)+'%';
const checks:[string,(r:Row)=>boolean][]=[
  ['3D 地图和地形',()=>true],['专属地标或街区',r=>r.pack],['仅单体地标',r=>r.pack&&!r.site],['专属精细街区',r=>r.site],['手工街区',r=>r.site&&!r.parcels],['按地图生成街区',r=>r.parcels>0],
  ['自动精细屋顶',r=>r.crowns>0],['流畅画质精细屋顶',r=>r.compactCrowns>0],['圣诞雪夜场景',r=>r.points>0],
  ['手工圣诞主题',r=>r.themed&&r.points>0],['沿建筑自动布灯',r=>!r.themed&&r.points>0],
  ['独立圣诞树模型',r=>treeCount(r)>0],
  ['街区外围与动态景观',r=>!!r.scenery],
  ['城市生活近景',r=>r.id==='cn-nanjing'||!!r.moment],
  ['四项齐全',r=>r.pack&&r.site&&r.triangles>0&&r.crowns>0&&r.points>0],
];
const summary=checks.map(([title,test])=>{
  const n=count(current,test);
  const subtotal=['仅单体地标','按地图生成街区','沿建筑自动布灯'].includes(title);
  return '| '+[title,count(previous,test),n,current.length,percent(n),subtotal?n:current.length-n].join(' | ')+' |';
});
const ordered=[...current].sort((a,b)=>b.center-a.center||a.id.localeCompare(b.id));
const treeOrder=[...ordered].sort((a,b)=>Number(!!b.firName)-Number(!!a.firName));
const firTotal=(rows:Row[])=>rows.reduce((sum,r)=>sum+treeCount(r),0);
const firTheme=(r:Row)=>r.firName??(r.firCount?'传统灯树':'—');
const previousTrees=(r:Row)=>old.has(r.id)?treeCount(old.get(r.id)!):'—';
const holidayDelta=(r:Row)=>old.has(r.id)?r.extraBytes-old.get(r.id)!.extraBytes:'—';
const label=(r:Row)=>r.parcels?'地图生成街区':r.site?'手工街区':r.pack?'单体地标':'通用地图';
const changes=current.flatMap(r=>{
  const p=old.get(r.id);
  if(!p||p.scenery?.label===r.scenery?.label&&p.scenery?.sceneryBytes===r.scenery?.sceneryBytes&&p.themed===r.themed&&p.crowns===r.crowns&&p.site===r.site&&p.pack===r.pack&&p.meshBytes===r.meshBytes&&p.points===r.points&&p.extraBytes===r.extraBytes&&p.surface===r.surface)return [];
  return ['| '+[names.get(r.id),label(p)+' → '+label(r),p.site?p.triangles:'—',r.triangles,(r.meshBytes/1024).toFixed(1),r.points,(r.extraBytes/1024).toFixed(1)].join(' | ')+' |'];
});
const csv=[['城市','城市ID','当前层级','圣诞场景','地图中心1公里建筑记录','地图建筑记录','专属街区顶点','专属街区三角形','上批街区三角形','常驻网格字节','节日灯光与雪点数','节日新增缓冲字节','街区地表压缩字节','精细屋顶','精细屋顶（流畅画质）','其中高楼屋顶','精修建筑轮廓数','专属地标或街区','专属精细街区','上批精细屋顶','上批节日光点与雪点','圣诞设计','上批圣诞设计','本地预览路径','生活近景','近景新增顶点','近景新增三角形','近景新增网格字节','新增人物','新增灯晕点','环境动效','街区外围','前景细节','本次动态','补建外围房屋','树冠实例','附加场景面数','附加缓冲字节','单城布局文件字节','动态实例','动态网格与实例字节','动态绘制批次'],
  ...ordered.map(r=>[names.get(r.id),r.id,label(r),r.points?'有':'无',r.center,r.buildings,r.vertices||'',r.triangles||'',old.get(r.id)?.triangles||'',r.meshBytes||'',r.points,r.extraBytes,r.surface||'',r.crowns,r.compactCrowns,r.offices,r.parcels||'',r.pack?'有':'无',r.site?'有':'无',old.get(r.id)?.crowns??0,old.get(r.id)?.points??0,r.themed?'手工主题':'沿建筑布灯',old.get(r.id)?.themed?'手工主题':'沿建筑布灯','/city-3d/'+r.id+(r.moment?'?view=street&season=classic':'?season=classic'),r.moment??'秦淮水街',r.streetVertices??0,r.streetTriangles??0,r.streetBytes??0,r.people??0,r.lamps??0,r.mood??'egrets',r.scenery?.surroundings??'',r.scenery?.foreground??'',r.scenery?.label??'',r.scenery?.houses??0,r.scenery?.treeCrowns??0,r.scenery?.sceneryTriangles??0,r.scenery?.sceneryBytes??0,r.scenery?.lotBytes??0,r.scenery?.movingInstances??0,r.scenery?.movingBytes??0,r.scenery?.movingBatches??0])];
csv[0].push('上批圣诞树棵数','圣诞树棵数','圣诞树设计','树体三角形','树上灯点','其余节日灯点','场景雪点','较上批节日缓冲变化字节','圣诞预览路径');
ordered.forEach((r,i)=>csv[i+1].push(previousTrees(r),r.firCount,firTheme(r),r.firTriangles,r.firLights,
  r.points-r.snowPoints-r.firLights,r.snowPoints,holidayDelta(r),'/?stop='+r.id+'&season=christmas'));
const report=[
  '# 3D 城市优化进度','',
  '目录共 '+current.length+' 城。[下载逐城明细](./progress.csv) · [本批与上批数据](./progress.json)','',
  '| 覆盖项 | 上批 | 本批累计 | 总数 | 占比 | 剩余待升级 |','| --- | ---: | ---: | ---: | ---: | ---: |',...summary,'',
  '仅单体地标、按地图生成街区、沿建筑自动布灯三项统计仍需替换的城市数。其他行统计已覆盖的城市数。各项分别计算。','',
  '## 圣诞树与节日灯点','',
  '上批 '+count(previous,r=>treeCount(r)>0)+' 城共 '+firTotal(previous)+' 棵，本批 '+count(current,r=>r.firCount>0)+' 城共 '+firTotal(current)+' 棵。另有 '+count(current,r=>r.snowPoints>0)+' 城在三维场景内绘制雪花。雪点不含界面飘雪。','',
  '树体面数和树上灯点按每城实际生成的模型合计。节日缓冲变化包括树、其他布景和雪点，以字节计，与设备实测内存分开。覆盖数只反映模型是否生成，首屏可见性另行检查。','',
  '| 城市 | 圣诞树设计 | 上批棵数 | 本批棵数 | 树体三角形 | 树上灯点 | 其余节日灯点 | 场景雪点 | 节日缓冲变化 B |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...treeOrder.map(r=>'| '+[names.get(r.id),firTheme(r),previousTrees(r),r.firCount,r.firTriangles,r.firLights,r.points-r.snowPoints-r.firLights,r.snowPoints,holidayDelta(r)].join(' | ')+' |'),'',
  '## 街区外围与动态景观','',
  '累计完成街区和动态复查 '+count(current,r=>!!r.scenery)+' 城。主街区三角形与缓冲沿用原统计口径。附加景观分开列出，包含新建外围房屋、独立园林与街巷树冠、飞鸟和城市动态道具、专属河道游船。手工庭院中的树木和常规景观灯点沿用原有统计范围，不计入附加景观。外围房屋为场景创作，未计入地图原始建筑。','',
  '附加面数按所有实例展开，复用的几何缓冲只计一次。布局文件是单城传输量，1 KiB 为 1024 字节。网格数据不代表手机实测内存或帧率。','',
  '| 城市 | 动态景观 | 上批街区面 | 本批街区面 | 街区 KiB | 补建房屋 | 树冠 | 附加面 | 附加 KiB | 布局字节 |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...current.flatMap(r=>r.scenery?['| '+[names.get(r.id),r.scenery.label,old.get(r.id)?.triangles??'—',r.triangles,(r.meshBytes/1024).toFixed(1),r.scenery.houses,r.scenery.treeCrowns,r.scenery.sceneryTriangles,(r.scenery.sceneryBytes/1024).toFixed(1),r.scenery.lotBytes].join(' | ')+' |']:[]),'',
  '## 城市生活近景','',
  '南京保留原有秦淮水街。本批其余城市采用独立的街景组合，复用基础构件和人物动作。街头近景为艺术化创作，机位和商铺不用于实地导航。','',
  '| 城市 | 近景 | 新增人物 | 新增顶点 | 新增三角形 | 新增网格字节 | 街区总顶点 | 街区总三角形 | 街区总网格字节 |','| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...current.map(r=>'| '+[names.get(r.id),r.moment??'秦淮水街',r.people??0,r.streetVertices??0,r.streetTriangles??0,r.streetBytes??0,r.vertices,r.triangles,r.meshBytes].join(' | ')+' |'),'',
  '## 自动精细屋顶','',
  '高楼塔冠、坡屋顶和天窗露台共用实例池。全城目录合计 '+current.reduce((a,b)=>a+b.crowns,0)+' 栋，流畅画质合计 '+current.reduce((a,b)=>a+b.compactCrowns,0)+' 栋。按每座城市单独加载。其中高楼塔冠共 '+current.reduce((a,b)=>a+b.offices,0)+' 座。','',
  '## 建筑与圣诞灯饰','',
  '圣诞场景中有 '+count(current,r=>r.themed&&r.points>0)+' 城采用手工主题，'+count(current,r=>!r.themed&&r.points>0)+' 城仅沿建筑自动布灯。含动态落雪的城市有 '+current.filter(r=>christmasDisplay(r.id,0,'christmas')?.frosted).map(r=>names.get(r.id)).join('、')+'。','',
  '## 本批专属街区与节日变化','',
  '| 城市 | 层级变化 | 原街区三角形 | 新街区三角形 | 网格 KiB | 节日光点与雪点 | 节日增量 KiB |','| --- | --- | ---: | ---: | ---: | ---: | ---: |',...changes,'',
  '## 统计口径','',
  '- 近景网格按顶点属性、索引及灯晕点位置的缓冲字节实测。两处飞行动效共用一份几何。上批南京近景已计入原模型。新增的 160 × 88 RGBA 光照纹理每城基础层 55 KiB，另有 mipmap 层。网格缓冲与纹理均不能代表设备实测内存。','',
  '- 以主景、高楼区中心和已登记的原商业街区为圆心，分别计算密度。每处 1.5 公里内至少有 12 栋达到 40 米的四边形候选楼时启用。范围从 400 米开始，每多一栋扩大 5.5 米，最远 1.5 公里。64 米以上符合条件的办公楼优先使用塔冠，其余四边形建筑的精细屋顶预算按密度从 96 栋增加至 320 栋，非矩形街区建筑的坡顶计入街区网格。区域重叠的建筑只计一次。排除补全楼和专属塔冠，流畅画质只绘制优先级最高的 '+COMPACT_ROOF_LIMIT+' 个真实屋顶。','- 建筑数来自项目内的地图文件，排除补全建筑。按建筑轮廓顶点的平均坐标统计目录中心一公里范围，作为排期参考。地图取样范围和建筑截取上限会影响数值。','- 街区网格只计常规版专属模型的属性与索引。杭州合计六处景点及苏堤。爱丁堡合计王子街、酒店钟楼和城堡。旧版独立地标、周边地图建筑、树木实例、船只及独立天际线不计入。没有可比街区的城市用横线表示。','- 每个使用街区材质的场地另有一张 192 × 192 双通道光照图，占 72 KiB。爱丁堡两处场地合计 144 KiB，杭州使用独立的西湖材质。纹理与街区网格缓冲分开统计。','- 节日增量只计新增几何、灯光和粒子缓冲，未计纹理、渲染目标、驱动及整页内存。三角形数量用于检查开销。覆盖率按城市功能计数。','- 运行 `npm run report:city3d` 刷新清单。数据变化时保留上批结果，重复运行沿用同一对比。','',
  '## 城市清单','',
  '| 城市 | 当前层级 | 圣诞 | 中心一公里建筑 | 街区三角形 | 精细屋顶 |','| --- | --- | --- | ---: | ---: | ---: |',
  ...ordered.map(r=>'| '+[names.get(r.id),label(r),r.points?'有':'—',r.center,r.triangles||'—',r.crowns].join(' | ')+' |'),'',
];
mkdirSync('docs/city-atlas', {recursive:true});
writeFileSync(out+'.csv','\ufeff'+csv.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
writeFileSync(out+'.md',report.join('\n'));
writeFileSync(out+'.json',JSON.stringify({current,previous},null,2)+'\n');
console.log(summary.join('\n'),changes.join('\n'));
}
void main();
