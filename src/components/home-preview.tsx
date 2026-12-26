'use client';
import { useLocale } from '@/lib/i18n';
import { usePlanet } from './app-shell';
import HomeHero from './home-hero';
import EarthFirstFrame from './globe/first-frame';
import EncounterButton from './journey/encounter';

/**
 * The home page's server-rendered shell, shown until the interactive page takes over. It is the same
 * headline and the same first-frame globe, so the hand-over changes nothing on screen. Publishing works.
 * A ?city= link opens on that city instead, so the home page is not shown before it.
 */
const cityShortcut = `<script>{
  const params = new URLSearchParams(location.search), connection = navigator.connection;
  if (params.has('city')) document.currentScript.parentElement.dataset.cityShortcut = '';
  else if (params.get('webgl') === 'off' || connection?.saveData || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType)) {
    const tile = document.createElement('link');
    tile.rel = 'preload'; tile.as = 'image'; tile.href = '/assets/earth-tiles/0/0/0.webp';
    document.head.appendChild(tile);
  }
}</script>`;
export default function HomePreview() {
  const { t } = useLocale();
  const { openPublish, reducedMotion } = usePlanet();
  return <main className="home-scene home-preview">
    <span hidden dangerouslySetInnerHTML={{ __html: cityShortcut }} suppressHydrationWarning/>
    <div className="space-grain" aria-hidden="true"/><div className="space-stars" aria-hidden="true"/>
    <HomeHero motion={reducedMotion ? 'still' : 'running'} actions={<><button className="button button-primary launch-button" onClick={openPublish}>{t("放飞一个想法")}</button><EncounterButton onSelect={() => {}} disabled/></>}/>
    <div className="globe-stage"><EarthFirstFrame className="earth-first-frame globe-loading" alt={t('深空中的地球预览')}/></div>
  </main>;
}
