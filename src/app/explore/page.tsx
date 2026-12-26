import { Suspense } from 'react';
import DailyRanking from '@/components/daily-ranking';
export const metadata={title:'今夜最亮'};
export default function ExplorePage(){return <Suspense fallback={<div className="initial-loading">正在寻找世界上的微光…</div>}><DailyRanking/></Suspense>;}
