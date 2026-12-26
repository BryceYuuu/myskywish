'use client';
import { cityIntentHandlers } from '@/lib/city-intent';
import Link from 'next/link';
import { useLocale } from '@/lib/i18n';
import { rememberSceneView, type SceneView } from '@/lib/scene-view';
import { triggerSceneMist, useSceneMistWarmup } from './cloud-mist-veil';
import './scene-view-toggle.css';

/** 2D | 3D switch between the two views of the same place. The current view is not a link. */
export default function SceneViewToggle({ current, twoD, threeD, threeDLabel = '3D', className = '' }: { current: SceneView; twoD: string; threeD: string; threeDLabel?: string; className?: string }) {
  const { t } = useLocale();
  useSceneMistWarmup();
  const option = (view: SceneView, href: string, label: string) => current === view
    ? <span aria-current="page">{label}</span>
    : <Link {...(view === '3d' && cityIntentHandlers(href.split(/[?#]/)[0].split('/').pop() ?? ''))} prefetch={false} href={href} onClick={() => { rememberSceneView(view); triggerSceneMist(view === '2d' ? 'to-2d' : 'to-3d'); }}>{label}</Link>;
  return <nav className={`scene-view-toggle ${className}`} aria-label={t('切换 2D / 3D 视图')} data-testid="scene-view-toggle" onPointerDown={event => event.stopPropagation()}>
    {option('2d', twoD, '2D')}{option('3d', threeD, t(threeDLabel))}
  </nav>;
}
