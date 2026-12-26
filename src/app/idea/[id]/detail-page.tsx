'use client';
import { useLocale } from '@/lib/i18n';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import IdeaDetail from '@/components/idea-detail';
import { api } from '@/lib/api';
import type { Idea } from '@/lib/types';
export default function DetailPage({id}:{id:string}) {const {t}=useLocale();const [idea,setIdea]=useState<Idea|null>(null);const [error,setError]=useState('');useEffect(()=>{let active=true;api.detail(id).then(v=>{if(active)setIdea(v);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[id]);return <main className="page-shell standalone-detail"><Link href="/explore" className="text-button back-link"><ArrowLeft size={16}/>{t("回到今日热榜")}</Link>{idea?<IdeaDetail idea={idea}/>:error?<div className="empty-state"><h1>{t("这盏灯暂不可见")}</h1><p>{t("它可能正在审核、已撤回或已下架。")}</p><Link href="/explore" className="button button-primary">{t("探索其他想法")}</Link></div>:<div className="loading-state" role="status"><span className="loading-orb"/>{t("正在寻找这盏灯…")}</div>}</main>;}
