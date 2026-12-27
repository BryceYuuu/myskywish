import type { Metadata } from 'next';
import DetailPage from './detail-page';

export const dynamic = 'force-dynamic';

const SHARE_DESCRIPTION = '在 MySkyWish 灵感星球点亮一盏孔明灯，回应远方的愿望。';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  // User-submitted wishes stay unindexed and share previews never auto-extract wish body text.
  return {
    title: '一盏灯，一个可能',
    description: SHARE_DESCRIPTION,
    robots: { index: false, follow: false, nosnippet: true, noimageindex: true },
    openGraph: {
      title: '一盏灯，一个可能 · MySkyWish 灵感星球',
      description: SHARE_DESCRIPTION,
      type: 'website',
      locale: 'zh_CN',
      siteName: 'MySkyWish 灵感星球',
      url: `/idea/${id}`,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'MySkyWish 灵感星球' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: '一盏灯，一个可能 · MySkyWish 灵感星球',
      description: SHARE_DESCRIPTION,
      images: ['/og.png'],
    },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetailPage id={id} />;
}
