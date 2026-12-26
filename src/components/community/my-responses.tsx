'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, MessageCircle, RefreshCw } from 'lucide-react';
import { communityApi } from '@/lib/community-api';
import type { Appeal, CommunityNotification, NotificationPage, Reply } from '@/lib/community-types';
import { STATUS_LABELS } from '@/lib/types';
import { useLocale } from '@/lib/i18n';
import ReplyActions, { communityChanged } from './reply-actions';
import './community.css';
import './my-responses.css';

export default function MyResponses() {
  const { t, formatDate } = useLocale();
  const query = useSearchParams();
  const view = query.get('responses') === 'sent' ? 'sent' : 'received';
  const [notifications, setNotifications] = useState<NotificationPage | null>(null), [replies, setReplies] = useState<Reply[]>([]), [appeals, setAppeals] = useState<Appeal[]>([]);
  const [moreReplies, setMoreReplies] = useState(false), [moreAppeals, setMoreAppeals] = useState(false);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const pending = useRef(false), generation = useRef(0);
  const load = useCallback(async () => {
    const token = ++generation.current; setLoading(true); setError('');
    try {
      if (view === 'received') { const value = await communityApi.notifications(); if (token === generation.current) setNotifications(value); }
      else { const [own, reviews] = await Promise.all([communityApi.myReplies(), communityApi.myAppeals()]); if (token === generation.current) { setReplies(own); setAppeals(reviews); setMoreReplies(own.length === 100); setMoreAppeals(reviews.length === 100); } }
    } catch (error) { if (token === generation.current) setError((error as Error).message); }
    finally { if (token === generation.current) setLoading(false); }
  }, [view]);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);
  function setView(value: 'received' | 'sent') { const url = new URL(location.href); url.searchParams.set('responses', value); history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`); }
  async function moreOwn() {
    if (pending.current) return; pending.current = true; setBusy(true); setError('');
    const token = generation.current;
    try {
      const [own, reviews] = await Promise.all([moreReplies ? communityApi.myReplies(String(replies.length)) : Promise.resolve([]), moreAppeals ? communityApi.myAppeals(String(appeals.length)) : Promise.resolve([])]);
      if (token !== generation.current) return;
      setReplies(current => [...new Map([...current, ...own].map(item => [item.id, item])).values()]); setAppeals(current => [...new Map([...current, ...reviews].map(item => [item.id, item])).values()]); setMoreReplies(own.length === 100); setMoreAppeals(reviews.length === 100);
    } catch (error) { if (token === generation.current) setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  async function more() {
    if (!notifications?.nextCursor || pending.current) return; pending.current = true; setBusy(true); setError('');
    try { const value = await communityApi.notifications(notifications.nextCursor); setNotifications(current => ({...value,items:[...new Map([...(current?.items ?? []),...value.items].map(item=>[item.id,item])).values()]})); }
    catch (error) { setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  async function read(ids?: string[]) {
    if (pending.current) return; pending.current = true; setBusy(true); setError('');
    try {
      await communityApi.readNotifications(ids);
      setNotifications(current => current ? {...current, unreadCount:ids ? Math.max(0,current.unreadCount-current.items.filter(item=>!item.read&&ids.includes(item.id)).length) : 0,items:current.items.map(item=>!ids||ids.includes(item.id)?{...item,read:true}:item)} : current);
      communityChanged();
    } catch (error) { setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  function open(item: CommunityNotification) { if (!item.read) void read([item.id]); }
  return <section className="my-responses" aria-label={t('我的回应')}>
    <div className="my-responses-heading"><div className="community-inbox-tabs"><button disabled={busy} aria-pressed={view === 'received'} onClick={() => setView('received')}>{t('收到的回应')}{!!notifications?.unreadCount && <span className="community-count">{notifications.unreadCount}</span>}</button><button disabled={busy} aria-pressed={view === 'sent'} onClick={() => setView('sent')}>{t('我写的回应')}</button></div>
    <button className="icon-button" disabled={loading||busy} onClick={() => void load()} aria-label={t('刷新回应')} title={t('刷新回应')}><RefreshCw size={17}/></button></div>
    {error && <div className="notice flow-error" role="alert">{t(error)}<button className="community-text-button" onClick={() => void load()}>{t('重试')}</button></div>}
    {loading ? <p className="community-empty" role="status">{t('正在读取回应…')}</p> : view === 'received' ? <>
      {!!notifications?.unreadCount && <div className="community-inbox-toolbar"><button className="community-text-button" disabled={busy} onClick={() => void read()}><Check size={14}/>{t('全部标为已读')}</button></div>}
      {!notifications?.items.length && <div className="flow-empty"><MessageCircle size={25}/><h2>{t('有新回应时，会在这里等你。')}</h2></div>}
      <div className="community-notifications">{notifications?.items.map(item => <article className={`community-notification ${item.read ? '' : 'is-unread'}`} key={item.id}>
        <span className="community-notification-dot" aria-hidden="true"/><div><h3>{t(!item.available ? '这条回应已不可用' : item.kind === 'followup' ? '有人跟进了你的回应' : '你的愿望有了新回应')}</h3><time>{formatDate(item.createdAt,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</time>{!item.available && <p>{t('内容可能已撤回或下架，不再展示原文。')}</p>}<div className="community-notification-actions">{item.available && item.ideaId && <Link onClick={() => open(item)} href={`/idea/${item.ideaId}${item.replyId ? `#reply-${item.replyId}` : '#responses'}`}>{t('查看回应')}<ArrowUpRight size={14}/></Link>}{!item.read && <button className="community-text-button" disabled={busy} onClick={() => void read([item.id])}>{t('标为已读')}</button>}</div></div>
      </article>)}</div>
      {notifications?.nextCursor && <button className="community-more" disabled={busy} onClick={() => void more()}>{t('查看更多提醒')}</button>}
    </> : <>
      {!replies.length && <div className="flow-empty"><h2>{t('还没有写过回应。')}</h2><Link className="button button-secondary" href="/explore">{t('去看看')}</Link></div>}
      <div className="community-own-replies">{replies.map(reply => <article className="my-idea" key={reply.id}><div className="my-idea-top"><span className={`status-label status-${reply.status}`}>{t(STATUS_LABELS[reply.status])}</span><time className="flow-small">{formatDate(reply.createdAt)}</time></div><p className="community-reply-body">{reply.body}</p>{reply.reason && <p className="community-review-reason">{t('审核说明：')}{reply.reason}</p>}<ReplyActions reply={reply} onChanged={value => setReplies(current => current.map(item => item.id === value.id ? value : item))}/><Link className="community-parent-link" href={`/idea/${reply.ideaId}#responses`}>{t('查看愿望')}<ArrowUpRight size={13}/></Link>{appeals.filter(item=>item.target==='reply'&&item.targetId===reply.id).map(appeal=><p className="community-appeal-status" key={appeal.id}>{t(appeal.status === 'pending' ? '申诉待复核' : '申诉已处理')}{appeal.resolution ? ` · ${appeal.resolution}` : ''}</p>)}</article>)}</div>
      {(moreReplies || moreAppeals) && <button className="community-more" disabled={busy} onClick={() => void moreOwn()}>{t('查看更多回应与复核记录')}</button>}
    </>}
  </section>;
}
