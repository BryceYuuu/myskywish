'use client';
import { useLocale } from '@/lib/i18n';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_FILTERS, PROGRESS, TAGS, TYPE_SHORT, type Filters as FilterValues } from '@/lib/types';
import { LOCATIONS } from '@/lib/locations';
export default function Filters({ value, onChange, compact = false }: {value: FilterValues; onChange:(v:FilterValues)=>void;compact?:boolean}) {
  const { t, locale, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  const [expanded,setExpanded]=useState(false);
  const changed=(key:keyof FilterValues,newValue:string)=>onChange({...value,[key]:newValue});
  const count=[...(compact?['type','q']:[]),'tag','country','time','contact','progress'].filter(k=>value[k as keyof FilterValues]!==DEFAULT_FILTERS[k as keyof FilterValues]).length;
  const countries=Array.from(new Map(LOCATIONS.map(l=>[l.country,l.countryName])).entries()).sort((a,b)=>a[1].localeCompare(b[1],'zh-CN'));
  return <div className={`filters ${compact?'filters-compact':''}`}>
    <div className="filters-main">{!compact&&<div className="type-tabs" role="group" aria-label={t("内容类型")}>{[['',t("全部想法")],...Object.entries(TYPE_SHORT)].map(([key,label])=><button key={key} onClick={()=>changed('type',key)} className={value.type===key?'selected':''} aria-pressed={value.type===key}>{t(label)}</button>)}</div>}
      {!compact&&<label className="search-box"><Search size={18}/><input type="search" aria-label={t("搜索想法")} placeholder={t("寻找与你共鸣的想法")} value={value.q} onChange={e=>changed('q',e.target.value)}/>{value.q&&<button className="icon-button" aria-label={t("清空搜索")} onClick={()=>changed('q','')}><X size={15}/></button>}</label>}
      <button className={`filter-toggle ${expanded?'selected':''}`} onClick={()=>setExpanded(!expanded)} aria-label={t("筛选")} aria-expanded={expanded}><SlidersHorizontal size={17}/><span>{t("筛选")}{count>0?` · ${count}`:''}</span></button>
    </div>
    {expanded&&<div className="filter-details">{compact&&<label>{t("内容类型")}<select aria-label={t("内容类型")} value={value.type} onChange={e=>changed('type',e.target.value)}><option value="">{t("全部想法")}</option>{Object.entries(TYPE_SHORT).map(([key,label])=><option value={key} key={key}>{t(label)}</option>)}</select></label>}{compact&&<label className="search-box"><Search size={16}/><input aria-label={t("搜索想法")} placeholder={t("搜索关键词")} value={value.q} onChange={e=>changed('q',e.target.value)}/></label>}<label>{t("领域")}<select aria-label={t("领域")} value={value.tag} onChange={e=>changed('tag',e.target.value)}><option value="">{t("所有领域")}</option>{TAGS.map(tag=><option key={tag} value={tag}>{localizeTag(tag)}</option>)}</select></label><label>{t("国家或地区")}<select aria-label={t("国家或地区")} value={value.country} onChange={e=>changed('country',e.target.value)}><option value="">{t("全球")}</option>{countries.map(([code,name])=><option key={code} value={code}>{localizePlace({name, country:code, countryName:name, id:code, level:'country',lat:0,lng:0})}</option>)}</select></label><label>{t("公开时间")}<select aria-label={t("公开时间")} value={value.time} onChange={e=>changed('time',e.target.value)}><option value="all">{t("全部时间")}</option><option value="30d">{t("最近30天")}</option></select></label><label>{t("联系意愿")}<select aria-label={t("联系意愿")} value={value.contact} onChange={e=>changed('contact',e.target.value)}><option value="">{t("不限")}</option><option value="yes">{t("接受联系申请")}</option></select></label><label>{t("进展 · 作者自述")}<select aria-label={t("进展 · 作者自述")} value={value.progress} onChange={e=>changed('progress',e.target.value)}><option value="">{t("全部进展")}</option>{Object.entries(PROGRESS).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></label><button className="text-button" onClick={()=>onChange({...DEFAULT_FILTERS})}>{t("重置筛选")}</button></div>}
  </div>;
}
