'use client';
import type { ReactNode } from 'react';
import { useLocale } from '@/lib/i18n';
import HeroSlogan from './hero-slogan';
import './hero-slogan.css';

/** The home page's headline, tagline and actions; shared by the loading shell and the live page so nothing shifts. */
export default function HomeHero({ motion, hidden = false, actions, extra }: { motion: string; hidden?: boolean; actions: ReactNode; extra?: ReactNode }) {
  const { t } = useLocale();
  const [beforeLight, afterLight] = t('在世界上{light}').split('{light}');
  return <div className="hero-copy hero-composition" data-motion={motion} aria-hidden={hidden} inert={hidden}>
    <HeroSlogan label={t('让你的想法 在世界上亮起来')} opening={t('让你的想法')} before={beforeLight} light={t('亮起来')} after={afterLight || undefined}/>
    <p className="hero-tagline"><span className="hero-tagline-kinds">{t('梦想 · 创意 · 需求')}</span><span className="hero-tagline-line">{t('写在纸灯上，放给愿意回应的人')}</span></p>
    <div className="hero-actions">{actions}</div>
    {extra}
  </div>;
}
