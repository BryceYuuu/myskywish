import type { Metadata } from 'next';
import { Suspense } from 'react';
import DailyRanking from '@/components/daily-ranking';

export const metadata: Metadata = {
  title: '今夜最亮',
  description: '浏览 MySkyWish 灵感星球今夜被点亮与回应的愿望。',
  robots: { index: false, follow: false, nosnippet: true, noimageindex: true },
};

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="initial-loading">正在寻找世界上的微光…</div>}>
      <DailyRanking />
    </Suspense>
  );
}
