import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '我的灯笼',
  robots: { index: false, follow: false },
};

export default function MyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
