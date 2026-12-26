import City3DCards from './index-cards';
import './city-3d.css';

export const metadata = { title: '雪夜浮城', robots: { index: false, follow: false } };

export default function City3DIndex() {
  return <main className="city3d-index"><City3DCards /></main>;
}
