import { notFound } from 'next/navigation';
import DesignPreview from './design-preview';

export const metadata = { title: '灯夜 · 设计规范预览', robots: { index: false, follow: false } };

/** Style board for the visual upgrade. Development only; never shipped in production builds. */
export default function DesignPreviewPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <DesignPreview />;
}
