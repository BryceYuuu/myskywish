import type { Metadata } from 'next';
import City3DCards from './index-cards';
import './city-3d.css';

export const metadata: Metadata = {
  title: '234 座 3D 浮城目录 · 3D City Atlas',
  description:
    '浏览 MySkyWish 灵感星球的 234 座全球 3D 浮城（南京、上海、北京、爱丁堡、东京、纽约、巴黎等），进入任意城市放飞孔明灯。Explore all 234 interactive 3D cities in MySkyWish.',
  alternates: { canonical: '/city-3d' },
};

export default function City3DIndex() {
  return <main className="city3d-index"><City3DCards /></main>;
}
