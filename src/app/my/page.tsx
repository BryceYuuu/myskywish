'use client';

import { useLocale } from '@/lib/i18n';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { PROGRESS, STATUS_LABELS, type ModerationStatus, type OwnIdea, type Progress, type SessionInfo } from '@/lib/types';
import AccountPanel from '@/components/flows/account-panel';
import FocusDialog from '@/components/flows/focus-dialog';
import PublishDialog from '@/components/flows/publish-dialog';
import BookmarkList from '@/components/flows/bookmark-list';
import { usePlanet } from '@/components/app-shell';
import { Bookmark, ChevronDown, MessageCircle, Send, Sparkles, UserRound } from 'lucide-react';
import MyResponses from '@/components/community/my-responses';
import { AppealButton } from '@/components/community/reply-actions';
import { communityApi } from '@/lib/community-api';
import type { Appeal } from '@/lib/community-types';
import { PersonalIsland, JourneyKeepsakes } from '@/components/sanctuary/sanctuary';
import { useJourney } from '@/lib/use-journey';


export default function MyPage() {
  const { t } = useLocale();
  return <Suspense fallback={<main className="page-shell my-page"><p role="status">{t('正在找回你的灯…')}</p></main>}><MyPageContent/></Suspense>;
}
function MyPageContent() {
  const { t, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  const { revision, communityUnread } = usePlanet();
  const { journey, keepWish } = useJourney();
  const [ideas, setIdeas] = useState<OwnIdea[]>([]);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<ModerationStatus | 'all'>('all');
  const [publishOpen, setPublishOpen] = useState(false);
  const [editing, setEditing] = useState<OwnIdea | undefined>();
  const [withdrawal, setWithdrawal] = useState<OwnIdea | null>(null);
  const [busy, setBusy] = useState('');
  const [appeals, setAppeals] = useState<Appeal[]>([]), [moreAppeals, setMoreAppeals] = useState(false), [examples, setExamples] = useState<string[]>([]);
  const exampleKeys = useRef<Record<string, string>>({});
  const searchParams = useSearchParams();
  const collection = searchParams.get('view') === 'responses' ? 'responses' : searchParams.get('view') === 'saved' ? 'saved' : 'posts';
  const setCollection = (next: 'posts' | 'saved' | 'responses') => {
    const url = new URL(window.location.href);
    if (next !== 'posts') url.searchParams.set('view', next); else url.searchParams.delete('view');
    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };
  const load = useCallback(async () => {
    setError('');
    try { const [mine, identity, reviews] = await Promise.all([api.mine(), api.session(), communityApi.myAppeals()]); setIdeas(mine); setSession(identity); setAppeals(reviews); setMoreAppeals(reviews.length === 100); }
    catch (error) { setError(error instanceof Error ? error.message : '暂时无法读取我的灯'); }
    finally { setLoading(false); }
  }, []);
  async function loadMoreAppeals() {
    if (busy) return; setBusy('appeals'); setError('');
    try { const reviews = await communityApi.myAppeals(String(appeals.length)); setAppeals(current => [...new Map([...current, ...reviews].map(item => [item.id, item])).values()]); setMoreAppeals(reviews.length === 100); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(''); }
  }
  useEffect(() => { void load(); }, [load, revision]);
  async function change(id: string, action: () => Promise<unknown>, message: string) {
    if (busy) return; setBusy(id); setError(''); setNotice('');
    try { await action(); setNotice(message); setWithdrawal(null); await load(); }
    catch (error) { setError(error instanceof Error ? error.message : '操作失败，请稍后重试'); }
    finally { setBusy(''); }
  }
  const visible = ideas.filter(idea => filter === 'all' || idea.status === filter);
  return <main className="page-shell my-page sanctuary-page">
    <PersonalIsland onPublish={() => { setEditing(undefined); setPublishOpen(true); }}/>
    <div className="my-account-row"><details className="my-account-settings"><summary><UserRound size={17}/><span>{t(session?.emailVerified ? '账号设置' : '邮箱注册 / 登录')}</span><ChevronDown size={15}/></summary><AccountPanel key={session?.email ?? 'anonymous'} showHeading={false} onChanged={() => void load()}/></details><Link className="my-rules-link" href="/guidelines">{t('了解社区规则 ↗')}</Link></div>
    <nav className="my-collection-switch" aria-label={t('切换我的内容')}><button aria-pressed={collection === 'posts'} onClick={() => setCollection('posts')}><Send size={16}/>{t('我的发布')}</button><button aria-pressed={collection === 'saved'} onClick={() => setCollection('saved')}><Bookmark size={16}/>{t('我的收藏')}</button><button aria-pressed={collection === 'responses'} onClick={() => setCollection('responses')}><MessageCircle size={16}/>{t('回应')}{communityUnread > 0 && <span className="community-count">{communityUnread}</span>}</button></nav>
    {collection === 'posts' && session?.mode === 'demo' && <div className="flow-demo-note">{t("演示模式 · 以下为此浏览器身份创建的模拟内容，审核操作不会进入正式平台。")}</div>}
    <div className="my-layout"><section className="my-content" aria-label={t("我的内容")}>
      {collection === 'responses' ? <MyResponses key={session?.email ?? 'anonymous'}/> : collection === 'saved' ? <BookmarkList/> : <>
      {ideas.length > 0 && <div className="my-filters" aria-label={t("按审核状态筛选")}><button className={filter === 'all' ? 'active' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>{t("全部")}<span>{ideas.length}</span></button>{(Object.keys(STATUS_LABELS) as ModerationStatus[]).map(status => <button className={filter === status ? 'active' : ''} key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>{t(STATUS_LABELS[status])} <span>{ideas.filter(idea => idea.status === status).length}</span></button>)}</div>}
      {error && <div className="notice flow-error" role="alert">{t(error)}<button className="button button-secondary" onClick={() => { setLoading(true); void load(); }}>{t("重新加载")}</button></div>}
      {notice && <p className="flow-success" role="status">{t(notice)}</p>}
      {loading ? <div className="flow-empty" role="status"><div className="loading-light" /><p>{t("正在找回你的灯…")}</p></div> : visible.length === 0 ? <div className="flow-empty"><div className="empty-lantern" aria-hidden="true"><span /></div><h2>{t('这里暂时还没有灯')}</h2>{ideas.length > 0 && <p>{t('试试切换上方状态，看看其他的灯。')}</p>}</div> : <div className="my-ideas">{visible.map(idea => <article className="my-idea" key={idea.id}>
        <div className="my-idea-top"><span className={`status-label status-${idea.status}`}><span aria-hidden="true">{idea.status === 'approved' ? '●' : '○'}</span> {t(STATUS_LABELS[idea.status])}</span><span className="flow-small">{localizeType(idea.type)} · {formatDate(idea.createdAt)}</span></div>
        <p className="my-idea-body">{idea.status === 'approved' ? <Link href={`/idea/${idea.id}`}>{idea.body}</Link> : idea.body}</p><div className="my-idea-meta"><span>{localizePlace(idea.location)}</span><span>{idea.nickname === '一位点灯的人' ? t(idea.nickname) : idea.nickname}</span>{idea.tags.map(tag => <span key={tag}>{localizeTag(tag)}</span>)}</div>
        {idea.status === 'pending' && <p className="my-private-note">{t("这盏灯目前仅你和审核人员可见，尚未进入公开地球和列表。")}</p>}
        {idea.rejectionReason && <p className="notice">{t("审核说明：")}{idea.rejectionReason}</p>}
        {appeals.filter(item => item.target === 'idea' && item.targetId === idea.id).map(appeal => <p className="community-appeal-status" key={appeal.id}>{t(appeal.status === 'pending' ? '申诉待复核' : '申诉已处理')}{appeal.resolution ? ` · ${appeal.resolution}` : ''}</p>)}
        <details className="my-management"><summary>{t("管理这盏灯")}<ChevronDown size={14}/></summary><div className="my-idea-controls"><div><label className="label" htmlFor={`progress-${idea.id}`}>{t("进展")}<span>{t("作者自述")}</span></label><select className="field" id={`progress-${idea.id}`} value={idea.progress} disabled={!!busy} onChange={event => void change(idea.id, () => api.progress(idea.id, event.target.value as Progress), '进展已更新，这是你的自述状态。')}>{(Object.keys(PROGRESS) as Progress[]).map(key => <option key={key} value={key}>{localizeProgress(key)}</option>)}</select></div></div>
        <div className="my-idea-bottom"><span className="flow-small">{t('{count} 次支持', { count: idea.supports })}{idea.type === 'need' ? ` · ${t('{count} 个相同需求', { count: idea.sameNeeds })}` : ''}</span><div className="flow-actions"><button className="button button-secondary" disabled={!!busy} onClick={() => { setEditing(idea); setPublishOpen(true); }}>{t("编辑")}</button>{['rejected','removed'].includes(idea.status) && <AppealButton target="idea" targetId={idea.id} onSubmitted={() => void load()}/>} {idea.status === 'approved' && <Link className="community-text-button" href={`/idea/${idea.id}#responses`}>{t('管理回应')}</Link>}{!['withdrawn', 'removed'].includes(idea.status) && <button className="button flow-text-button" disabled={!!busy} onClick={() => setWithdrawal(idea)}>{t("撤回")}</button>}</div></div></details>
        {idea.progress === 'realized' && idea.status === 'approved' && <button className="my-wish-keepsake" disabled={!!busy || !!journey?.keepsakes.some(item => item.kind === 'wish' && item.ideaId === idea.id)} onClick={() => void change(idea.id, () => keepWish(idea.id), '愿望成真的这一天，已经收进纪念。')}><Sparkles size={13}/>{t(journey?.keepsakes.some(item => item.kind === 'wish' && item.ideaId === idea.id) ? '已留作纪念' : '留作纪念')}</button>}
        {session?.mode === 'demo' && session.demoAdminAvailable && idea.status === 'approved' && <div className="community-demo-response"><button className="community-text-button" disabled={!!busy || examples.includes(idea.id)} onClick={() => void change(idea.id, async () => { exampleKeys.current[idea.id] ||= crypto.randomUUID(); await communityApi.demoReply(idea.id, exampleKeys.current[idea.id]); setExamples(current => [...current, idea.id]); delete exampleKeys.current[idea.id]; }, '示例回应已送审，通过模拟审核后才会产生站内提醒。')}>{t(examples.includes(idea.id) ? '示例回应已送审' : '添加示例回应')}</button><small>{t('仅用于演示，审核通过后才会提醒。')}</small></div>}
      </article>)}</div>}
      {moreAppeals && <button className="community-more" disabled={!!busy} onClick={() => void loadMoreAppeals()}>{t('查看更多复核记录')}</button>}

      </>}
    </section></div>
    <JourneyKeepsakes/>
    <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} editIdea={editing} onPublished={() => void load()} />
    <FocusDialog open={!!withdrawal} onClose={() => { if (!busy) setWithdrawal(null); }} title={t("撤回这盏灯")} className="confirm-dialog"><span className="eyebrow">{t('请稍作考虑')}</span><h2>{t("让这盏灯，暂时歇一歇？")}</h2><p>{t('撤回「{title}」后，它和相关回应将停止公开展示，也不再接收新回应。', { title: withdrawal?.title ?? '' })}</p><p className="flow-small">{t("本站无法删除他人已经保存的截图或外部缓存。之后你可以编辑内容，重新提交审核。")}</p><div className="flow-actions"><button className="button button-secondary" disabled={!!busy} onClick={() => setWithdrawal(null)}>{t("再想想")}</button><button className="button button-primary" disabled={!!busy} onClick={() => { if (withdrawal) void change(withdrawal.id, () => api.withdraw(withdrawal.id), '已撤回，这盏灯不再公开展示。'); }}>{t(busy ? '正在撤回…' : '确认撤回')}</button></div></FocusDialog>
  </main>;
}
