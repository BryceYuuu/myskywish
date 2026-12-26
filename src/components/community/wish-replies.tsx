'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MessageCircle, Send, X } from 'lucide-react';
import { communityApi } from '@/lib/community-api';
import type { Reply, ReplyPage } from '@/lib/community-types';
import { STATUS_LABELS } from '@/lib/types';
import { useLocale } from '@/lib/i18n';
import { MAX_NICKNAME_LENGTH, readSavedNickname, writeSavedNickname } from '@/lib/nickname-storage';
import ReplyActions, { communityChanged } from './reply-actions';
import './community.css';

export default function WishReplies({ ideaId }: { ideaId: string }) {
  const { t, formatDate } = useLocale();
  const [page, setPage] = useState<ReplyPage | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [body, setBody] = useState(''), [nickname, setNickname] = useState(''), [writing, setWriting] = useState(false), [parent, setParent] = useState<Reply | null>(null), [busy, setBusy] = useState(false);
  const [focusedId, setFocusedId] = useState<string | undefined>(), [readRevision, setReadRevision] = useState(0);
  const pending = useRef(false), textarea = useRef<HTMLTextAreaElement>(null), attempt = useRef<{body:string; nickname:string; parent:string|null; key:string} | null>(null);
  const mounted = useRef(true), generation = useRef(0), scrolled = useRef<string | undefined>(undefined);
  useEffect(() => { const changed = () => setReadRevision(value => value + 1); window.addEventListener('hashchange', changed); return () => window.removeEventListener('hashchange', changed); }, []);
  useEffect(() => {
    mounted.current = true; const abort = new AbortController(); ++generation.current; pending.current = false; setBusy(false);
    const focus = window.location.hash.startsWith('#reply-') ? window.location.hash.slice(7) : undefined;
    setFocusedId(focus); scrolled.current = undefined;
    setLoading(true); setPage(null); setError(''); setNotice(''); setWriting(false); setParent(null); setBody('');
    communityApi.replies(ideaId, undefined, abort.signal, focus).then(value => { if (!abort.signal.aborted) setPage(value); }).catch(error => { if (!abort.signal.aborted) setError(error.message); }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => { mounted.current = false; generation.current++; abort.abort(); };
  }, [ideaId, readRevision]);
  useEffect(() => {
    if (!page || !focusedId || scrolled.current === focusedId) return;
    const frame = requestAnimationFrame(() => { (document.getElementById(`reply-${focusedId}`) ?? document.getElementById('responses'))?.scrollIntoView({block:'center'}); scrolled.current = focusedId; });
    return () => cancelAnimationFrame(frame);
  }, [page, focusedId]);
  function showAll() { history.replaceState(null, '', `${location.pathname}${location.search}#responses`); setReadRevision(value => value + 1); }
  async function loadMore() {
    if (pending.current) return; pending.current = true; setLoading(true); setError('');
    const token = generation.current;
    try {
      const value = await communityApi.replies(ideaId, page?.nextCursor ?? undefined, undefined, focusedId);
      if (mounted.current && token === generation.current) setPage(current => ({...value, items:current?.nextCursor ? [...new Map([...current.items, ...value.items].map(item => [item.id,item])).values()] : value.items}));
    } catch (error) { if (mounted.current && token === generation.current) setError((error as Error).message); }
    finally { if (mounted.current && token === generation.current) { pending.current = false; setLoading(false); } }
  }
  function startReply(reply?: Reply) {
    setParent(reply ?? null); setNickname(readSavedNickname()); setWriting(true); setNotice('');
    requestAnimationFrame(() => {
      textarea.current?.closest('form')?.scrollIntoView({ block: 'nearest' });
      textarea.current?.focus({ preventScroll: true });
    });
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (pending.current || !page?.repliesEnabled) return;
    const text = body.trim(), length = Array.from(text).length;
    if (length < 2 || length > 1000) { setError('回应请写 2–1000 个字符。'); return; }
    const nick = nickname.trim();
    if (Array.from(nick).length > MAX_NICKNAME_LENGTH) { setError('昵称最多填写 24 个字符'); return; }
    pending.current = true; setBusy(true); setError('');
    const token = generation.current;
    if (!attempt.current || attempt.current.body !== text || attempt.current.nickname !== nick || attempt.current.parent !== (parent?.id ?? null)) attempt.current = {body:text, nickname:nick, parent:parent?.id ?? null, key:crypto.randomUUID()};
    try {
      const reply = await communityApi.reply(ideaId, text, parent?.id ?? null, attempt.current.key, nick || undefined);
      writeSavedNickname(nick);
      if (!mounted.current || token !== generation.current) return;
      if (reply.status === 'approved') setPage(current => current ? {...current, items:[reply, ...current.items.filter(item => item.id !== reply.id)]} : current);
      setBody(''); setParent(null); setWriting(false); attempt.current = null;
      setNotice(reply.status === 'approved' ? '回应已公开。' : reply.status === 'rejected' ? '回应未通过审核，可申请复核。' : '回应已送审，通过后才会公开。'); communityChanged();
    } catch (error) { if (mounted.current && token === generation.current) setError((error as Error).message); }
    finally { if (mounted.current && token === generation.current) { pending.current = false; setBusy(false); } }
  }
  async function toggleReplies() {
    if (!page || pending.current) return; pending.current = true; setBusy(true); setError('');
    const token = generation.current;
    try { await communityApi.replySettings(ideaId, !page.repliesEnabled); if (!mounted.current || token !== generation.current) return; setPage(current => current ? {...current, repliesEnabled:!current.repliesEnabled} : current); setWriting(false); setNotice(page.repliesEnabled ? '已关闭新回应，已有回应仍保留。' : '已重新开放回应。'); }
    catch (error) { if (mounted.current && token === generation.current) setError((error as Error).message); }
    finally { if (mounted.current && token === generation.current) { pending.current = false; setBusy(false); } }
  }
  return <section className="wish-replies" id="responses" aria-label={t('站内回应')}>
    <header className="community-heading"><h2><MessageCircle size={18}/>{t('回应')}</h2>{page?.canManage && <button type="button" className="community-text-button" disabled={busy} onClick={() => void toggleReplies()}>{t(page.repliesEnabled ? '关闭新回应' : '开放新回应')}</button>}</header>
    {focusedId && <button className="community-text-button" disabled={busy} onClick={showAll}>{t('查看全部回应')}</button>}
    {page && <>{page.repliesEnabled ? !writing ? <button className="community-write-prompt" onClick={() => startReply()}><span>{t(page.canManage ? '写一条跟进' : !page.items.length && !focusedId ? '留下第一条回应' : '写回应')}</span><Send size={16}/></button> : <form className="community-composer" onSubmit={submit}>
      <div className="community-composer-title"><label htmlFor={`reply-body-${ideaId}`}>{parent ? t('回应 {name}', {name:parent.nickname === '一位点灯的人' ? t(parent.nickname) : parent.nickname}) : t('写回应')}</label><button type="button" className="icon-button" aria-label={t('收起回应输入框')} disabled={busy} onClick={() => setWriting(false)}><X size={16}/></button></div>
      <div className="community-composer-nick"><label htmlFor={`reply-nick-${ideaId}`}>{t('署名昵称（选填）')}</label><input id={`reply-nick-${ideaId}`} type="text" maxLength={MAX_NICKNAME_LENGTH} value={nickname} disabled={busy} onChange={event => { setNickname(event.target.value); writeSavedNickname(event.target.value); }} placeholder={t('留空则显示“一位点灯的人”')} /></div>
      <textarea ref={textarea} id={`reply-body-${ideaId}`} className="field" rows={3} value={body} disabled={busy} required onChange={event => setBody(event.target.value)} aria-describedby={`reply-privacy-${ideaId}`}/>
      <p id={`reply-privacy-${ideaId}`}>{t('回应在站内交流，请勿写下邮箱或其他隐私。')}</p><div className="community-composer-bottom"><small>{Array.from(body.trim()).length} / 1000</small><button type="submit" className="button button-primary" disabled={busy}>{t(busy ? '正在提交…' : '发送回应')}<Send size={14}/></button></div>
    </form> : <p className="community-empty">{t('作者暂时关闭了新回应。')}</p>}</>}
    {error && <div className="notice flow-error" role="alert">{t(error)}{!page && <button className="community-text-button" onClick={() => void loadMore()} disabled={loading}>{t('重试')}</button>}</div>}
    {notice && <p className="community-notice" role="status">{t(notice)} <Link href="/my?view=responses&responses=sent">{t('查看我的回应')}</Link></p>}
    {loading && !page && <p className="community-empty" role="status">{t('正在读取回应…')}</p>}
    {page && !page.items.length && focusedId && <p className="community-empty">{t('这条回应已不可用')}</p>}
    <div className="community-replies-list">{page?.items.map(reply => <article className={`community-reply reply-${reply.status}`} key={reply.id} id={`reply-${reply.id}`}>
      <div className="community-reply-meta"><strong>{reply.nickname === '一位点灯的人' ? t(reply.nickname) : reply.nickname}</strong>{reply.isAuthor && <span className="community-author">{t('愿望作者')}</span>}{reply.isMine && <span>{t('我')}</span>}{reply.example && <span>{t('示例')}</span>}<time>{formatDate(reply.createdAt, {month:'short',day:'numeric'})}</time></div>
      {reply.parentId && <small className="community-thread-label">{t('跟帖')}</small>}
      <p className="community-reply-body">{reply.status === 'withdrawn' ? t('这条回应已撤回。') : reply.body}</p>
      {reply.status !== 'approved' && <span className={`status-label status-${reply.status}`}>{t(STATUS_LABELS[reply.status])}</span>}{reply.reason && reply.isMine && <p className="community-review-reason">{t('审核说明：')}{reply.reason}</p>}
      <ReplyActions reply={reply} canManage={page.canManage} canReply={page.repliesEnabled} onReply={() => startReply(reply)} onChanged={value => setPage(current => current ? {...current, items:value.status === 'approved' ? current.items.map(item => item.id === value.id ? value : item) : current.items.filter(item => item.id !== value.id)} : current)}/>
    </article>)}</div>
    {page?.nextCursor && <button className="community-more" disabled={loading} onClick={() => void loadMore()}>{t(loading ? '正在读取回应…' : '查看更多回应')}<ChevronDown size={15}/></button>}
  </section>;
}
