import type { Metadata } from 'next';
import { Suspense } from 'react';
import DailyRanking from '@/components/daily-ranking';
export const metadata: Metadata = {
  title: '今夜最亮 · Explore Wishes',
  description: '浏览 MySkyWish 灵感星球今夜被点亮与回应的愿望与想法。Explore trending wishes and sky lanterns across 234 cities on MySkyWish.',
  alternates: { canonical: '/explore' },
};
export default function ExplorePage(){return <Suspense fallback={<div className="initial-loading">正在寻找世界上的微光…</div>}><DailyRanking/></Suspense>;}
