'use client';

import { track } from '@/lib/usage';
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { api } from '@/lib/api';
import type { Idea } from '@/lib/types';
import Modal from './modal';
import IdeaDetail, { WishIdentity } from './idea-detail';

export default function DetailDrawer({ id, onClose, onHide }: { id: string; onClose: () => void; onHide: () => void }) {
  const { t } = useLocale();
  const [idea, setIdea] = useState<Idea | null>(null);
  const [error, setError] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let active = true;
    // Pausing the panorama removes its temporary preview button. Its lantern
    // remains in the scene and is the stable keyboard return target.
    returnFocus.current = document.querySelector<HTMLElement>(`.sky-lantern[data-idea-id="${CSS.escape(id)}"]`);
    setIdea(null); setError(''); track('wish-open');
    api.detail(id).then(value => { if (active) setIdea(value); }).catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [id]);
  return <Modal portal returnFocusRef={returnFocus} title={t('一盏灯，一个可能')} visibleTitle={idea ? <WishIdentity idea={idea} /> : <><Sparkles size={15} />{t('愿望详情')}</>} onClose={onClose} className="wish-modal" backdropClassName="wish-modal-backdrop" panelTestId="wish-detail-dialog">
    {error ? <div className="empty-state"><h2>{t('这盏灯暂不可见')}</h2><p>{t(error)}</p><button className="button button-secondary" onClick={onClose}>{t('返回探索')}</button></div>
      : idea ? <IdeaDetail key={idea.id} idea={idea} onHide={onHide} showIdentity={false} />
        : <div className="loading-state" role="status"><span className="loading-orb" />{t('正在寻找这盏灯…')}</div>}
  </Modal>;
}
