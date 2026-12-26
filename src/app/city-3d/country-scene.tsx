'use client';
import { track } from '@/lib/usage';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CountryFile, CountryWish } from '@/components/city3d/country-3d';
import DetailDrawer from '@/components/detail-drawer';
import type { Country3D as CountryEntry } from '@/lib/city3d';
import { loadCityFiles } from '@/lib/city3d-assets';
import { ClockControls, useSceneClock, useSceneWishes } from './scene-state';
import SceneChrome from './scene-chrome';
import './city-3d.css';

const Country3D = dynamic(() => import('@/components/city3d/country-3d'), { ssr: false });

/** A whole country as one floating island: real outline and terrain, cities glowing, its wishes rising. */
export default function CountryScene({ country }: { country: CountryEntry }) {
  const [data, setData] = useState<{ file: CountryFile; dem: ArrayBuffer } | null>(null);
  const [error, setError] = useState('');
  const clock = useSceneClock(country.timeZone);
  const [labels, setLabels] = useState(true), [rotate, setRotate] = useState(true), [illustrative, setIllustrative] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const { wishes: ideas, rereadHidden } = useSceneWishes(location => location?.country === country.id);
  // A wish's city (or region) places its lantern; a country-level wish rises from a city picked from its id.
  const wishes = useMemo<CountryWish[]>(() => ideas.map(idea => ({ id: idea.id, title: idea.title, body: idea.body, lanternColor: idea.lanternColor, supports: idea.supports + idea.sameNeeds, own: idea.own,
    ...(idea.location && idea.location.level !== 'country' ? { lat: idea.location.lat, lng: idea.location.lng } : {}) })), [ideas]);

  useEffect(() => {
    const request = new AbortController();
    setData(null); setError(''); const place = `country-${country.id.toLowerCase()}`; track('city3d-open', place);
    loadCityFiles<CountryFile>(`country-${country.id}`, request.signal).then(({ file, dem }) => {
      if (!dem) throw new Error('Missing country elevation data');
      if (!request.signal.aborted) { setData({ file, dem }); track('city3d-ready', place); }
    }).catch(() => {
      if (request.signal.aborted) return;
      request.abort();
      setError('国家数据没能加载，请刷新重试');
    });
    return () => request.abort();
  }, [country.id]);

  return <main className="city3d-page">
    <div className="city3d-stage">{data && clock.hour !== null ? <Country3D file={data.file} dem={data.dem} hour={clock.hour} autoRotate={rotate && !selected} showLabels={labels}
      wishes={wishes} showIllustrative={illustrative} selectedId={selected} onPick={setSelected} tip={tip} /> : <div className="city3d-loading">{error || `正在升起${country.name}…`}</div>}</div>
    <div className="city3d-tip" ref={tip} aria-hidden />
    <SceneChrome name={country.name} wishCount={wishes.length} twoD="/" threeD={`/city-3d/country/${country.id.toLowerCase()}`} threeDLabel="3D 浮岛" clock={clock}>
      <p className="city3d-about"><span className="city3d-badge">3D 原型 · 国家</span>{country.tagline} · 由真实国界与地形生成 · 拖动旋转，滚轮缩放</p>
      <ClockControls place={country.name} clock={clock} />
      <div className="city3d-row is-toggles">
        <label><input type="checkbox" checked={labels} onChange={event => setLabels(event.target.checked)} />地名</label>
        <label><input type="checkbox" checked={rotate} onChange={event => setRotate(event.target.checked)} />自动环绕</label>
        <label><input type="checkbox" checked={illustrative} onChange={event => setIllustrative(event.target.checked)} />示意灯笼</label>
      </div>
      <p className="city3d-wishes">{wishes.length ? <><strong>{wishes.length}</strong> 个{country.name}的真实愿望正在轮流升起 · 点击灯笼打开愿望</> : <>{country.name}还没有灯 · 成为第一个点灯的人</>}</p>
      <p className="city3d-note">地形高度放大展示 · 夜晚灯光按城市人口示意，不是卫星影像 · 灯笼从愿望所在城市升起{illustrative ? ' · 其余为示意灯笼' : ''}</p>
      <p className="city3d-credit-inline">国界与城市 Natural Earth（公有领域）· 地形 Mapzen Terrain Tiles（SRTM 等）</p>
    </SceneChrome>
    {selected && <DetailDrawer id={selected} onClose={() => setSelected(null)} onHide={() => { rereadHidden(); setSelected(null); }} />}
    <p className="city3d-credit">国界与城市 Natural Earth（公有领域）· 地形 Mapzen Terrain Tiles（SRTM 等）</p>
  </main>;
}
