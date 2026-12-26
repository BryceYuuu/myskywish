'use client';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { Check, Download, Link2, Share2, Sparkles } from 'lucide-react';
import Modal from './modal';
import { usePlanet } from './app-shell';
import { useLocale } from '@/lib/i18n';
import { track } from '@/lib/usage';
import {
  SHARE_CARD_SKIN_LIST,
  defaultShareCardSkin,
  type ShareCardSkin,
} from '@/lib/share-card';
import type { Idea } from '@/lib/types';

type CachedCard = { url: string; file: File };

function formatStampDate(iso: string | null | undefined, locale: string): string {
  const date = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const y = safe.getFullYear();
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const d = String(safe.getDate()).padStart(2, '0');
  if (locale === 'en') return `${y}.${m}.${d}`;
  return `${y}.${m}.${d}`;
}

/** Interactive foil-card share studio with 3 curated keepsake editions and pointer parallax sheen. */
export default function ShareDialog({
  idea,
  onClose,
  returnFocusRef,
  pendingNotice = false,
}: {
  idea: Idea;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  pendingNotice?: boolean;
}) {
  const { t, locale, localizeType, localizePlace } = useLocale();
  const { reducedMotion } = usePlanet();
  const [skin, setSkin] = useState<ShareCardSkin>(() => defaultShareCardSkin(idea));
  const [card, setCard] = useState<CachedCard | null>(null);
  const [rendering, setRendering] = useState(true);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [tilting, setTilting] = useState(false);
  const cacheRef = useRef<Partial<Record<ShareCardSkin, CachedCard>>>({});
  const tiltRef = useRef<HTMLDivElement>(null);
  const link = `${location.origin}/idea/${idea.id}`;

  // Track once per share studio open and revoke cached blobs on unmount or wish change.
  useEffect(() => {
    track('share');
    return () => {
      Object.values(cacheRef.current).forEach(entry => {
        if (entry?.url) URL.revokeObjectURL(entry.url);
      });
      cacheRef.current = {};
    };
  }, [idea.id]);

  // Render the selected card skin (or serve immediately from per-session cache).
  useEffect(() => {
    const cached = cacheRef.current[skin];
    if (cached) {
      setCard(cached);
      setRendering(false);
      setFailed(false);
      return;
    }

    let live = true;
    setRendering(true);
    setFailed(false);

    const editionLabel = skin === 'christmas-foil'
      ? t('冬夜流金 · 2026')
      : skin === 'rice-paper'
        ? t('宣纸手札')
        : t('深空星图');
    const sealLabel = skin === 'christmas-foil' ? t('雪夜') : t('点灯');

    void (async () => {
      try {
        const { drawShareCard } = await import('@/lib/share-card');
        const blob = await drawShareCard(
          idea,
          `${location.origin}/idea/${idea.id}`,
          {
            kind: localizeType(idea.type),
            place: idea.location ? localizePlace(idea.location) : '',
            author: idea.nickname === '一位点灯的人' ? t(idea.nickname) : idea.nickname,
            example: t('示例'),
            brand: t('灵感星球'),
            slogan: t('让你的想法 在世界上亮起来'),
            scan: t('扫码回应这盏灯'),
            date: formatStampDate(idea.publishedAt, locale),
            edition: editionLabel,
            seal: sealLabel,
          },
          skin,
        );
        if (!live) return;
        const url = URL.createObjectURL(blob);
        const entry: CachedCard = {
          url,
          file: new File([blob], `lantern-${idea.id.slice(0, 8)}-${skin}.png`, { type: 'image/png' }),
        };
        cacheRef.current[skin] = entry;
        setCard(entry);
        setRendering(false);
      } catch {
        if (live) {
          setFailed(true);
          setRendering(false);
        }
      }
    })();

    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idea.id, skin]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch' || !tiltRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    const el = tiltRef.current;
    el.style.setProperty('--tilt-y', `${(nx * 6.5).toFixed(2)}deg`);
    el.style.setProperty('--tilt-x', `${(-ny * 5.8).toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${((nx + 1) * 50).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${((ny + 1) * 50).toFixed(1)}%`);
    el.style.setProperty('--foil-pos', `${(50 + (nx - ny) * 38).toFixed(1)}%`);
    if (!tilting) setTilting(true);
  };

  const handlePointerLeave = () => {
    const el = tiltRef.current;
    if (el) {
      el.style.setProperty('--tilt-y', '0deg');
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--glare-x', '50%');
      el.style.setProperty('--glare-y', '42%');
      el.style.setProperty('--foil-pos', '50%');
    }
    setTilting(false);
  };

  const canSend = !!card && typeof navigator.share === 'function' && !!navigator.canShare?.({ files: [card.file] });
  async function send() {
    if (!card) return;
    try { await navigator.share({ files: [card.file], title: idea.title }); } catch { /* closed without sending */ }
  }
  async function copy() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(link);
      ok = true;
    } catch {
      try {
        const input = document.createElement('textarea');
        input.value = link;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        ok = document.execCommand('copy');
        document.body.removeChild(input);
      } catch {}
    }
    if (ok) {
      setCopied(true);
      setNotice('链接已复制');
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setNotice(t('分享链接：{url}', { url: link }));
    }
  }

  const activeMeta = SHARE_CARD_SKIN_LIST.find(item => item.id === skin) ?? SHARE_CARD_SKIN_LIST[0];

  return <Modal
    portal
    returnFocusRef={returnFocusRef}
    title={t('分享这盏灯')}
    visibleTitle={<span className="share-studio-eyebrow"><Sparkles size={14} aria-hidden="true" />{t('灯笼贺卡工坊')}</span>}
    onClose={onClose}
    className="small-modal wish-secondary-modal share-dialog share-studio-modal"
    backdropClassName="wish-modal-backdrop wish-nested-backdrop share-dialog-backdrop"
    panelTestId="share-studio-dialog"
  >
    <div
      className="share-card-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      <div
        ref={tiltRef}
        className={`share-card-frame share-card-tilt ${rendering ? 'is-rendering' : ''}`}
        data-testid="share-card"
        data-skin={skin}
        data-tilting={tilting}
      >
        {card
          ? <img src={card.url} alt={t('分享卡片：{title}', { title: idea.title })} />
          : <p role="status">{t(failed ? '卡片没有生成出来，仍然可以复制链接。' : '正在绘制流金贺卡…')}</p>}
        <span className={`share-card-foil foil-${activeMeta.foilTint}`} aria-hidden="true" />
        <span className="share-card-glare" aria-hidden="true" />
      </div>
    </div>

    <div className="share-skin-picker" role="radiogroup" aria-label={t('选择贺卡风格')} data-testid="share-skin-picker">
      {SHARE_CARD_SKIN_LIST.map(option => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={skin === option.id}
          className={`share-skin-pill ${skin === option.id ? 'is-active' : ''}`}
          data-skin-option={option.id}
          onClick={() => setSkin(option.id)}
        >
          <span
            className="share-skin-swatch"
            style={{ '--swatch-a': option.swatch[0], '--swatch-b': option.swatch[1] } as CSSProperties}
            aria-hidden="true"
          />
          <span>{t(option.label)}</span>
        </button>
      ))}
    </div>
    <p className="share-skin-caption">{t(activeMeta.tagline)}</p>

    {pendingNotice && <p className="share-pending-note">{t('贺卡已绘制完成，可先保存收藏；愿望审核通过后扫码即可直达。')}</p>}
    {card && <p className="share-hint">{t('轻晃鼠标可赏箔光，长按或点击下方按钮即可保存高清原图。')}</p>}

    <div className="share-actions">
      {card && <a className="button button-primary" href={card.url} download={card.file.name} data-testid="share-download-btn"><Download size={16} />{t('保存高清贺卡')}</a>}
      {canSend && <button type="button" className="button share-secondary-btn" onClick={() => void send()}><Share2 size={16} />{t('发给朋友')}</button>}
      <button type="button" className="button share-secondary-btn" onClick={() => void copy()}>{copied ? <Check size={16} /> : <Link2 size={16} />}{t(copied ? '已复制链接' : '复制链接')}</button>
    </div>
    {notice && <div className="notice wish-notice share-studio-notice" role="status"><Check size={16} /><span>{t(notice)}</span></div>}
  </Modal>;
}
