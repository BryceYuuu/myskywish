'use client';

import { track } from '@/lib/usage';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, ChevronDown, EyeOff, Flag, Heart, Lightbulb, MapPin, MessageCircle, MoreHorizontal, Send, Share2, Sparkles, ThumbsDown, Users } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { useBookmarks } from '@/lib/bookmarks';
import { api } from '@/lib/api';
import { threeDFor, twoDHref } from '@/lib/scene-view';
import type { Idea, ReactionKind, ReactionState } from '@/lib/types';
import Modal from './modal';
import ShareDialog from './share-dialog';
import WishReplies from './community/wish-replies';

const kindIcons = { dream: Sparkles, idea: Lightbulb, need: MessageCircle };

export function WishIdentity({ idea }: { idea: Idea }) {
  const { t, localizeType } = useLocale();
  const KindIcon = kindIcons[idea.type];
  return <><span className={`wish-type type-${idea.type}`}><KindIcon size={16} />{localizeType(idea.type)}</span>{idea.example && <span className="wish-example">{t('示例')}</span>}</>;
}

export default function IdeaDetail({ idea: initial, onHide, showIdentity = true }: { idea: Idea; onHide?: () => void; showIdentity?: boolean }) {
  const { t, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  const { ids, ready: bookmarksReady, setBookmarked, error: bookmarkReadError } = useBookmarks();
  const moreTrigger = useRef<HTMLButtonElement>(null);
  const moreMenu = useRef<HTMLDivElement>(null);
  const shareTrigger = useRef<HTMLButtonElement>(null);
  const [sharing, setSharing] = useState(false);
  const reactionOrigin = useRef(Symbol('wish-reader'));
  const [idea, setIdea] = useState(initial);
  const [reactions, setReactions] = useState<ReactionState>({ support: false, same_need: false, dislike: false });
  const [reactionReady, setReactionReady] = useState(false);
  const [reactionReadError, setReactionReadError] = useState('');
  const [reactionRevision, setReactionRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<'report' | null>(null);
  const [message, setMessage] = useState('');
  const bookmarked = ids.includes(idea.id);
  const placeTarget = idea.location
    ? (threeDFor(idea.location.id)?.href ?? (idea.location.level === 'city' ? twoDHref(idea.location.id) : null))
    : null;

  useEffect(() => {
    let active = true, readVersion = 0;
    setIdea(initial); setNotice(''); setError(''); setReactions({ support: false, same_need: false, dislike: false }); setReactionReady(false); setReactionReadError('');
    const read = async (refreshIdea: boolean) => {
      const version = ++readVersion;
      setReactionReady(false); setReactionReadError('');
      try {
        const [value, fresh] = await Promise.all([api.reactions(initial.id), refreshIdea ? api.detail(initial.id) : Promise.resolve(null)]);
        if (active && version === readVersion) { if (fresh) setIdea(fresh); setReactions(value); setReactionReady(true); }
      } catch (error) { if (active && version === readVersion) setReactionReadError((error as Error).message); }
    };
    const changed = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; origin: symbol }>).detail;
      if (detail?.id === initial.id && detail.origin !== reactionOrigin.current) void read(true);
    };
    window.addEventListener('planet:reaction', changed);
    void read(reactionRevision > 0);
    return () => { active = false; window.removeEventListener('planet:reaction', changed); };
  }, [initial, reactionRevision]);
  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => { if (!moreMenu.current?.contains(event.target as Node)) setMenu(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [menu]);

  // Play the reaction motion only for the click that caused it, not when reopening a reacted wish.
  const [burst, setBurst] = useState<string | null>(null);
  const flash = (name: string) => { setBurst(name); window.setTimeout(() => setBurst(current => current === name ? null : current), 1000); };
  async function react(kind: ReactionKind) {
    flash(kind);
    if (pending || !reactionReady) return;
    setPending(true); setError('');
    try {
      const active = !reactions[kind];
      const result = await api.react(idea.id, kind, active); if (active && kind !== 'dislike') track('support');
      setIdea(current => ({ ...current, supports: result.supports, sameNeeds: result.sameNeeds, dislikes: result.dislikes }));
      setReactions(result.reactions);
      // The submitting reader may already be closed. Notify its replacement
      // and the rankings after the server has committed the interaction.
      window.dispatchEvent(new CustomEvent('planet:reaction', { detail: { id: idea.id, origin: reactionOrigin.current } }));
    } catch (error) { setError((error as Error).message); }
    finally { setPending(false); }
  }
  async function save() {
    flash('bookmark');
    if (bookmarkBusy) return;
    setBookmarkBusy(true); setError('');
    try { await setBookmarked(idea.id, !bookmarked); setNotice(bookmarked ? '已取消收藏' : '已收藏'); }
    catch (error) { setError((error as Error).message); }
    finally { setBookmarkBusy(false); }
  }
  function hide() {
    try {
      const hidden: string[] = JSON.parse(localStorage.getItem('planet-hidden') || '[]');
      localStorage.setItem('planet-hidden', JSON.stringify([...new Set([...hidden, idea.id])]));
    } catch {}
    setNotice('已在这个浏览器中隐藏。可以在探索页恢复。'); setMenu(false); onHide?.();
  }
  async function submit() {
    if (pending) return;
    setPending(true); setError('');
    try {
      await api.report(idea.id, message); setNotice('举报已提交，我们会认真查看。');
      setDialog(null); setMessage('');
    } catch (error) { setError((error as Error).message); }
    finally { setPending(false); }
  }

  return <article className={`idea-detail wish-detail wish-kind-${idea.type}`}>
    <div className="wish-topline">
      {showIdentity && <WishIdentity idea={idea} />}
      <div className="detail-more-wrap" ref={moreMenu}>
        <button ref={moreTrigger} className="icon-button" aria-label={t('更多操作')} aria-expanded={menu} onClick={() => setMenu(!menu)}><MoreHorizontal size={20} /></button>
        {menu && <div className="detail-menu">
          <Link href={`/idea/${idea.id}`}><ArrowUpRight size={16} />{t('在独立页面阅读')}</Link>
          <button onClick={hide}><EyeOff size={16} />{t('不感兴趣 · 仅自己隐藏')}</button>
          <button onClick={() => { setDialog('report'); setMenu(false); setMessage(''); setError(''); }}><Flag size={16} />{t('举报内容')}</button>
        </div>}
      </div>
    </div>

    <h1 className="sr-only">{t('一个等待回应的愿望')}</h1>
    <div className="detail-body wish-full">{idea.body}</div>
    <div className="wish-tags">{idea.tags.map(tag => <span key={tag}>#{localizeTag(tag)}</span>)}</div>

    <div className="wish-author">
      <span className="wish-avatar" aria-hidden="true"><Sparkles size={19} /></span>
      <div className="wish-author-name"><span>{idea.nickname === '一位点灯的人' ? t(idea.nickname) : idea.nickname}</span><small>{idea.publishedAt ? formatDate(idea.publishedAt, { year: 'numeric', month: 'short', day: 'numeric' }) : t('尚未公开')}</small></div>
      {idea.location && (placeTarget ? (
        <Link className="wish-location is-link" href={placeTarget} title={t('前往这座城市的浮城场景 · 位置仅为区域示意，不表示作者的实时或精确位置。')}>
          <MapPin size={14} /><span>{localizePlace(idea.location)}</span><ArrowUpRight size={13} />
        </Link>
      ) : (
        <span className="wish-location" title={t('位置仅为区域示意，不表示作者的实时或精确位置。')}><MapPin size={14} />{localizePlace(idea.location)}</span>
      ))}
    </div>

    <div className="wish-context">
      <span className={`wish-progress progress-${idea.progress}`} title={t('作者自述')}><i aria-hidden="true" />{localizeProgress(idea.progress)}</span>
      <span className="wish-intent"><span>{t('期待')}</span>{t(idea.intent)}</span>
    </div>

    <div className="detail-actions wish-actions">
      <button className={`wish-action wish-support ${reactions.support ? 'reacted' : ''}`} data-burst={burst === 'support'} disabled={pending || !reactionReady} onClick={() => void react('support')} aria-pressed={reactions.support} aria-label={`${reactions.support ? t('已支持') : t('支持这个想法')} ${idea.supports}`}><Heart size={19} fill={reactions.support ? 'currentColor' : 'none'} /><span>{reactions.support ? t('已支持') : t('支持')}</span><b>{idea.supports}</b></button>
      <button className={`wish-action wish-dislike ${reactions.dislike ? 'reacted' : ''}`} disabled={pending || !reactionReady} onClick={() => void react('dislike')} aria-pressed={!!reactions.dislike} aria-label={`${t(reactions.dislike ? '取消踩' : '踩这个愿望')} ${idea.dislikes ?? 0}`} title={t('支持和踩只能选择一个，都可以取消')}><ThumbsDown size={18} fill={reactions.dislike ? 'currentColor' : 'none'} /><span>{t(reactions.dislike ? '已踩' : '踩')}</span><b>{idea.dislikes ?? 0}</b></button>
      {idea.type === 'need' && <button className={`wish-action wish-same ${reactions.same_need ? 'reacted' : ''}`} data-burst={burst === 'same_need'} disabled={pending || !reactionReady} onClick={() => void react('same_need')} aria-pressed={reactions.same_need} aria-label={`${reactions.same_need ? t('我也需要 · 已回应') : t('我也有这个需求')} ${idea.sameNeeds}`}><Users size={19} /><span>{t('我也需要')}</span><b>{idea.sameNeeds}</b></button>}
      <button className={`wish-action wish-bookmark ${bookmarked ? 'is-saved' : ''}`} data-burst={burst === 'bookmark'} disabled={!bookmarksReady || bookmarkBusy} onClick={() => void save()} aria-label={t(bookmarked ? '取消收藏' : '收藏愿望')} aria-pressed={bookmarked}><Bookmark size={19} fill={bookmarked ? 'currentColor' : 'none'} /><span>{t(bookmarked ? '已收藏' : '收藏')}</span></button>
      <button ref={shareTrigger} className="wish-action wish-share" onClick={() => setSharing(true)} aria-label={t('分享这盏灯')} title={t('分享这盏灯')}><Share2 size={19} /></button>
    </div>

    {reactionReadError && <div className="notice error" role="alert"><span>{t(reactionReadError)}</span><button onClick={() => setReactionRevision(value => value + 1)}>{t('重试')}</button></div>}
    {(error || bookmarkReadError) && !dialog && <div className="notice error" role="alert">{t(error || bookmarkReadError)}</div>}
    {notice && <div className="notice wish-notice" role="status"><Check size={16} /><span>{t(notice)}{notice === '已收藏' && <Link href="/my?view=saved">{t('查看收藏')}<ArrowUpRight size={13} /></Link>}</span></div>}
    <WishReplies key={idea.id} ideaId={idea.id}/>
    {idea.location && <details className="wish-location-note"><summary>{t('关于这个地点')}<ChevronDown size={13} /></summary><p>{t('位置仅为区域示意，不表示作者的实时或精确位置。')}</p></details>}

    {sharing && <ShareDialog idea={idea} returnFocusRef={shareTrigger} onClose={() => setSharing(false)} />}
    {dialog && <Modal portal returnFocusRef={moreTrigger} title={t('举报内容')} onClose={() => { if (!pending) { setDialog(null); setError(''); } }} className="small-modal wish-secondary-modal" backdropClassName="wish-modal-backdrop wish-nested-backdrop">
      <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <label className="label" htmlFor="dialog-message">{t('举报原因')}</label>
        <textarea className="field" id="dialog-message" rows={5} minLength={10} maxLength={500} value={message} disabled={pending} onChange={event => setMessage(event.target.value)} placeholder={t('请描述垃圾广告、骚扰、诈骗或隐私泄露等问题（10–500字）')} required />
        {error && <div className="notice error" role="alert">{t(error)}</div>}
        <button className="button button-primary" type="submit" disabled={pending || Array.from(message.trim()).length < 10}>{t(pending ? '正在提交…' : '提交举报')}<Send size={16} /></button>
      </form>
    </Modal>}
  </article>;
}
