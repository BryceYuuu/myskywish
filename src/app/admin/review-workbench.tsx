'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleAlert, Clock3, Flag, History, Inbox, MessageCircle, RefreshCw, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { communityApi } from '@/lib/community-api';
import type { AdminReview, MachineReview, ReviewAudit, ReviewContext } from '@/lib/community-types';
import { useLocale } from '@/lib/i18n';
import { STATUS_LABELS, type ModerationStatus, type SessionInfo } from '@/lib/types';
import './admin.css';

type Queue = 'idea' | 'reply' | 'report' | 'appeal' | 'history';
type Target = Exclude<Queue, 'history'>;
type Decision = 'approve' | 'reject' | 'remove' | 'resolve';
type Row = { id: string; key: string; kind: Queue; body: string; status: string; createdAt: string; revision?: number; machine?: MachineReview; context?: ReviewContext; reason?: string; target?: 'idea' | 'reply'; targetId?: string; decision?: string };
const QUEUES = { idea: { label: '愿望', icon: Sparkles }, reply: { label: '回复', icon: MessageCircle }, report: { label: '举报', icon: Flag }, appeal: { label: '申诉', icon: Inbox }, history: { label: '操作记录', icon: History } };
const ACTIONS: Record<string, string> = { approve: '人工通过', reject: '未通过', remove: '隐藏', resolve: '结案', auto_approve: '低风险自动公开', review: '转人工复核' };
const RISK_LABELS: Record<string, string> = {
  harassment: '骚扰', 'harassment/threatening': '威胁', hate: '仇恨', 'hate/threatening': '仇恨威胁',
  illicit: '违法行为', 'illicit/violent': '暴力违法行为', 'self-harm': '自伤相关内容', 'self-harm/intent': '自伤意图',
  'self-harm/instructions': '自伤指导', sexual: '性内容', 'sexual/minors': '未成年人性安全', violence: '暴力',
  'violence/graphic': '血腥暴力', 'personal-data': '可能包含个人信息', 'promotion-risk': '推广或交易风险',
  repetition: '重复内容', 'child-safety': '未成年人安全', 'invalid-input': '正文格式待核实', spam: '垃圾信息',
  fraud: '诈骗风险', 'prompt-injection': '疑似干扰机审', uncertain: '需要核实语境', 'safety-filter': '服务安全拦截',
};
const REVIEW_PROVIDER = { openai: 'OpenAI', deepseek: 'DeepSeek', rules: '', unavailable: '' };
const statusLabel = (value: string, kind: Queue) => kind === 'history' ? ACTIONS[value] ?? value : ['report', 'appeal'].includes(kind) ? value === 'resolved' ? '已处理' : '待处理' : STATUS_LABELS[value as ModerationStatus] ?? value;

function joinPages(first: AdminReview, second: AdminReview): AdminReview {
  const merge = <T extends { id: string }>(a: T[], b: T[]) => [...new Map([...a, ...b].map(row => [row.id, row])).values()];
  return { ...second, ideas: merge(first.ideas, second.ideas), replies: merge(first.replies, second.replies),
    reports: merge(first.reports, second.reports), appeals: merge(first.appeals, second.appeals), audits: merge(first.audits, second.audits) };
}

const hasSignal = (row: Row) => !!row.machine && row.machine.engine !== 'unavailable' && row.machine.decision !== 'approve';

type Props = {
  initialQueue: Target; initialStatus: 'pending' | 'approved'; onIdentity: (session: SessionInfo) => void;
  onBusyChange: (saving: boolean) => void; onServices: () => void;
};
export default function ReviewWorkbench({ initialQueue, initialStatus, onIdentity, onBusyChange, onServices }: Props) {
  const { t, localizePlace, localizeType, formatDate } = useLocale();
  const [data, setData] = useState<AdminReview | null>(null);
  const [queue, setQueue] = useState<Queue>(initialQueue);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>(initialStatus);
  const [order, setOrder] = useState('oldest');
  const pageCount = useRef(1);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sequence = useRef(0), pending = useRef(false), detail = useRef<HTMLElement>(null);
  const load = useCallback(async () => {
    const ticket = ++sequence.current;
    setLoading(true); setError('');
    try {
      // The parent has already verified the session. Every queue read is
      // independently authorized on the server. Re-read older pages after
      // mutations because the pending-first cursor can move.
      let result = await communityApi.adminReview();
      let count = 1;
      while (ticket === sequence.current && result.nextCursor && count < pageCount.current) {
        result = joinPages(result, await communityApi.adminReview(result.nextCursor));
        count++;
      }
      if (ticket === sequence.current) { pageCount.current = count; setData(result); }
    } catch (cause) {
      if (ticket !== sequence.current) return;
      setData(null); setError(cause instanceof Error ? cause.message : '无法读取审核队列');
      try {
        const identity = await api.session();
        if (ticket === sequence.current && !identity.admin) onIdentity(identity);
      } catch { /* Keep the queue error and its retry action visible. */ }
    } finally { if (ticket === sequence.current) setLoading(false); }
  }, [onIdentity]);
  useEffect(() => { void load(); return () => { sequence.current++; }; }, [load]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    if (queue === 'idea') return data.ideas.map(value => ({ ...value, key: `idea:${value.id}`, kind: 'idea', machine: value.machineReview, reason: value.rejectionReason }));
    if (queue === 'reply') return data.replies.map(value => ({ ...value, key: `reply:${value.id}`, kind: 'reply', machine: value.machineReview }));
    if (queue === 'history') return data.audits.map(value => ({ ...value, key: `history:${value.id}`, kind: 'history', status: value.decision, body: value.reason, target: value.target === 'idea' || value.target === 'reply' ? value.target : undefined }));
    return data[queue === 'report' ? 'reports' : 'appeals'].map(value => ({ ...value, key: `${queue}:${value.id}`, kind: queue, body: value.reason, reason: 'resolution' in value ? value.resolution : undefined }));
  }, [queue, data]);
  const term = query.trim().toLocaleLowerCase();
  const filtered = rows.filter(row => (status === 'all' || row.status === status)
    && (!term || [row.body, row.context?.body, row.context?.parentBody, row.context?.ideaBody, row.id, row.targetId,
      row.reason, row.machine && REVIEW_PROVIDER[row.machine.engine], row.machine?.reason, ...(row.machine?.categories ?? []).map(category => t(RISK_LABELS[category] ?? category))]
      .join(' ').toLocaleLowerCase().includes(term)));
  if (queue !== 'history') filtered.sort((a, b) => {
    const difference = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (order === 'risk') return Number(hasSignal(b)) - Number(hasSignal(a)) || difference;
    return order === 'oldest' ? difference : -difference;
  });
  const index = Math.max(0, filtered.findIndex(row => row.key === selectedKey));
  const selected = filtered[index];
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = scroller.current;
    const item = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !item) return;
    // Keep the active row in view without jerking the entire document.
    const bounds = list.getBoundingClientRect(), rect = item.getBoundingClientRect();
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) list.scrollTop += rect.top - bounds.top - 6;
    if (rect.left < bounds.left || rect.right > bounds.right) list.scrollLeft += rect.left - bounds.left;
  }, [selected?.key]);
  const currentIdea = selected?.kind === 'idea' ? data?.ideas.find(value => value.id === selected.id) : undefined;
  const currentReply = selected?.kind === 'reply' ? data?.replies.find(value => value.id === selected.id) : undefined;
  const relatedHistory = selected && data ? data.audits.filter(value => value.target === selected.kind && value.targetId === selected.id || selected.target && value.target === selected.target && value.targetId === selected.targetId) : [];
  const pendingCount = (kind: Queue) => !data ? 0 : kind === 'history' ? data.audits.length : kind === 'idea' ? data.ideas.filter(row => row.status === 'pending').length : kind === 'reply' ? data.replies.filter(row => row.status === 'pending').length : data[kind === 'report' ? 'reports' : 'appeals'].filter(row => row.status === 'pending').length;
  const date = (value: string) => formatDate(value, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const switchQueue = (next: Queue) => { setQueue(next); setOrder('oldest'); setStatus(next === 'history' ? 'all' : 'pending'); setQuery(''); setSelectedKey(null); setNotice(''); setError(''); };
  const select = (row: Row) => { setSelectedKey(row.key); setError(''); requestAnimationFrame(() => detail.current?.focus({ preventScroll: false })); };

  async function loadMore() {
    if (!data?.nextCursor || pending.current || loading) return;
    pending.current = true; setBusy('more'); setError('');
    const ticket = sequence.current;
    try {
      const next = await communityApi.adminReview(data.nextCursor);
      if (ticket !== sequence.current) return;
      pageCount.current++;
      setData(prior => prior ? joinPages(prior, next) : next);
    } catch (cause) { setError(cause instanceof Error ? cause.message : '无法加载更早的记录，请重试。'); }
    finally { pending.current = false; setBusy(''); }
  }
  async function review(target: Target, id: string, decision: Decision, row: Row) {
    if (pending.current) return;
    const reason = (reasons[row.key] ?? '').trim();
    if (Array.from(reason).length > 500) { setError('审核说明最多 500 字，可留空。'); document.getElementById('review-reason')?.focus(); return; }
    const revision = target === row.kind ? row.revision : row.context?.revision;
    if ((target === 'idea' || target === 'reply') && (!Number.isSafeInteger(revision) || (revision ?? 0) < 1)) { setError('记录版本暂不可用，请刷新后再处理。'); return; }
    pending.current = true; onBusyChange(true); setBusy(row.key); setError(''); setNotice('');
    try {
      await communityApi.review(target, id, decision, reason, revision);
      if (target === row.kind) {
        setReasons(prior => { const copy = { ...prior }; delete copy[row.key]; return copy; });
        if (status !== 'all') {
          setSelectedKey(filtered[index + 1]?.key ?? filtered[index - 1]?.key ?? null);
          if (detail.current && detail.current.getBoundingClientRect().top < 0) {
            detail.current.scrollIntoView({ block: 'start' });
          }
        }
      }
      setNotice(target !== row.kind && row.kind === 'report' ? '内容状态已更新，举报仍待结案。' : target !== row.kind && row.kind === 'appeal' ? '内容状态已更新，申诉仍待结案。' : '审核结果已保存，并写入操作记录。');
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : '审核操作失败，请重试'); }
    finally { pending.current = false; setBusy(''); onBusyChange(false); }
  }
  const action = (row: Row, decision: Decision, label: string, primary = false, target: Target = row.kind as Target, id = row.id) => {
    const revision = target === row.kind ? row.revision : row.context?.revision;
    const missingVersion = (target === 'idea' || target === 'reply') && (!Number.isSafeInteger(revision) || (revision ?? 0) < 1);
    return <button type="button" className={`review-action ${primary ? 'is-primary' : 'is-negative'}`} disabled={!!busy || loading || missingVersion} title={missingVersion ? t('记录版本暂不可用，请刷新后再处理。') : undefined} onClick={() => void review(target, id, decision, row)}>{busy === row.key ? t('正在保存…') : <>{primary && <Check size={16}/>}<span>{t(label)}</span></>}</button>;
  };
  const auditList = (audits: ReviewAudit[]) => <ol className="review-audit-list">{audits.map(audit => <li key={audit.id}><div><strong>{t(ACTIONS[audit.decision] ?? audit.decision)}</strong><time dateTime={audit.createdAt}>{date(audit.createdAt)}</time></div><p>{audit.reason || t('未填写补充说明')}</p></li>)}</ol>;
  const machine = (value?: MachineReview) => <section className={`review-machine ${value?.decision === 'approve' ? 'is-low-risk' : ''}`} aria-label={t('机审参考')}>
    <div className="review-machine-heading"><ShieldCheck size={17}/><strong>{t(!value ? '暂无机审记录' : value.engine === 'rules' ? '规则提示' : value.engine === 'unavailable' ? '人工确认' : value.decision === 'approve' ? 'AI 检查未见明显风险' : '机审建议复核')}</strong>{value && REVIEW_PROVIDER[value.engine] && <span>{REVIEW_PROVIDER[value.engine]}</span>}</div>
    {value && <p>{t(value.reason === '机审未配置或配置不完整，内容交由人工审核。' ? '提交时未启用 AI，需人工通过后才会公开。' : value.reason)}</p>}
    {!!value?.categories.length && <div className="review-risk-tags">{value.categories.map(category => <span key={category}>{t(RISK_LABELS[category] ?? category)}</span>)}</div>}
    {value && <small><time dateTime={value.checkedAt}>{date(value.checkedAt)}</time></small>}
  </section>;

  return <section className="review-workbench" data-testid="review-workbench">
    <header className="review-heading">
      <h1>{t('审核工作台')}</h1>
      {data && <button className="review-service" type="button" onClick={onServices} disabled={!!busy}
        title={data.engine.provider + ' · ' + t(data.engine.message)} aria-label={t('审核服务状态') + ' · ' + t('服务接入')}>
        <span className={data.engine.configured && data.engine.mode === 'enforce' ? 'is-configured' : ''}/>
        <strong>{data.engine.configured && data.engine.provider.startsWith('DeepSeek') && 'DeepSeek · '}{t(data.engine.configured ? data.engine.mode === 'enforce' ? '低风险自动公开已配置' : '机审建议 · 人工确认' : '人工审核模式')}</strong>
        <ArrowUpRight size={15}/>
      </button>}
    </header>
    {error && <div className="review-feedback is-error" role="alert"><CircleAlert size={18}/><span>{t(error)}</span><button type="button" onClick={() => void load()} disabled={!!busy}>{t('重试加载')}</button></div>}
    {notice && <p className="review-feedback" role="status"><Check size={18}/>{t(notice)}</p>}
    {loading && !data ? <div className="review-empty" role="status"><Clock3 size={26}/><p>{t('正在验证审核权限…')}</p></div> : data ? <>
      <div className="review-tools">
      <nav className="review-queues" aria-label={t('审核队列')}>{(Object.keys(QUEUES) as Queue[]).map(kind => { const Icon = QUEUES[kind].icon; return <button key={kind} type="button" disabled={!!busy} aria-pressed={queue === kind} onClick={() => switchQueue(kind)}><Icon size={17}/><span>{t(QUEUES[kind].label)}</span><b>{pendingCount(kind)}</b></button>; })}</nav>
      <div className="review-toolbar"><label className="review-search"><Search size={17}/><input disabled={!!busy} aria-label={t('搜索审核队列')} type="search" placeholder={t('搜索正文、原因或编号')} value={query} onChange={event => { setQuery(event.target.value); setSelectedKey(null); }}/></label><select disabled={!!busy} aria-label={t('审核状态')} value={status} onChange={event => { setStatus(event.target.value); setSelectedKey(null); }}><option value="all">{t('全部状态')}</option>{queue === 'history' ? Object.entries(ACTIONS).map(([key, label]) => <option value={key} key={key}>{t(label)}</option>) : queue === 'report' || queue === 'appeal' ? <><option value="pending">{t('待处理')}</option><option value="resolved">{t('已处理')}</option></> : Object.entries(STATUS_LABELS).map(([key, label]) => <option value={key} key={key}>{t(label)}</option>)}</select>
        {queue !== 'history' && <select aria-label={t('排序方式')} value={order} disabled={!!busy} onChange={e => { setOrder(e.target.value); setSelectedKey(null); }}>
          <option value="oldest">{t('等待最久')}</option>
          <option value="newest">{t('最新提交')}</option>
          {(queue === 'idea' || queue === 'reply') && <option value="risk">{t('风险优先')}</option>}
        </select>}
        <button className="review-refresh"  aria-label={t('刷新审核队列')} disabled={loading || !!busy} onClick={() => void load()}><RefreshCw size={17}/></button></div>
      </div>
      {data.nextCursor && <div className="review-caption">{t('搜索范围为已加载的记录，可继续加载更早内容。')}</div>}
      {!selected ? <div className="review-empty"><Check size={28}/><h2>{t(data.nextCursor || term || status !== 'pending' ? '没有匹配记录' : '暂时都处理好了')}</h2><p>{t('当前筛选下没有需要处理的记录。')}</p></div> : <div className="review-layout">
        <section className="review-list" aria-label={t('审核记录')} aria-busy={loading}>
          <div className="review-list-meta"><span>{t('{count} 条匹配记录', { count: filtered.length })}</span>
            <div><button aria-label={t('上一条')} disabled={!index || !!busy || loading} onClick={() => select(filtered[index - 1])}><ChevronLeft size={17}/></button>
            <span>{index + 1} / {filtered.length}</span>
            <button aria-label={t('下一条')} disabled={index + 1 >= filtered.length || !!busy || loading} onClick={() => select(filtered[index + 1])}><ChevronRight size={17}/></button></div>
          </div>
          <div ref={scroller} className="review-scroll">{filtered.map(row => <button type="button" className="review-row" disabled={!!busy} data-risk={hasSignal(row)} data-testid="review-row" aria-controls="review-detail" data-record-id={row.id} key={row.key} aria-pressed={selected.key === row.key} onClick={() => select(row)}><span className="review-row-meta"><span className={`review-status status-${row.status}`}>{t(statusLabel(row.status, row.kind))}</span><time dateTime={row.createdAt}>{date(row.createdAt)}</time></span><span className="review-row-body">{row.body || t('未填写补充说明')}</span><span className="review-row-footer"><span>{row.machine ? t(row.machine.engine === 'rules' ? '规则待复核' : row.machine.engine === 'unavailable' ? '人工确认' : row.machine.decision === 'approve' ? '机审低风险' : '机审待复核') : t(QUEUES[row.kind].label)}</span><ChevronRight size={16}/></span></button>)}</div></section>
        <section ref={detail} className="review-detail" id="review-detail" data-testid="review-detail" tabIndex={-1} aria-label={t('审核详情')}>
          <header className="review-detail-heading">
            <div><h2>{t(QUEUES[selected.kind].label)}</h2><time dateTime={selected.createdAt}>{date(selected.createdAt)}</time></div>
            <span className={`review-status status-${selected.status}`}>{t(statusLabel(selected.status, selected.kind))}</span>
          </header>
          {(selected.kind === 'reply' || selected.kind === 'report' || selected.kind === 'appeal') && <div className="review-context"><strong>{t('相关愿望')}</strong><p>{selected.context?.ideaBody || (selected.kind !== 'reply' && selected.target === 'idea' ? selected.context?.body : '') || t('上下文暂不可用，请刷新后核实。')}</p>{selected.context?.parentBody && <><strong>{t('被回复的内容')}</strong><p>{selected.context.parentBody}</p></>}{selected.kind !== 'reply' && selected.target === 'reply' && selected.context?.body && <><strong>{t('相关回复')}</strong><p>{selected.context.body}</p></>}</div>}
          {!currentIdea && !currentReply && <p className="review-content-label">{t(selected.kind === 'report' ? '举报说明' : selected.kind === 'appeal' ? '申诉说明' : selected.kind === 'history' ? '处理说明' : '正文')}</p>}<p className="review-body">{selected.body || t('未填写补充说明')}</p>
          {currentIdea && <p className="review-content-meta">{localizeType(currentIdea.type)} · {localizePlace(currentIdea.location)}{currentIdea.example && <> · {t('示例内容')}</>}</p>}
          {currentReply && <p className="review-content-meta">{t(currentReply.isAuthor ? '愿望作者的回复' : '社区回复')}{currentReply.example && <> · {t('示例内容')}</>}</p>}
          {selected.reason && selected.kind !== 'history' && <p className="review-prior"><strong>{t('此前处理说明')}</strong>{selected.reason}</p>}
          {(selected.kind === 'idea' || selected.kind === 'reply') && machine(selected.machine)}
          {selected.kind !== 'history' && selected.status !== 'withdrawn' && selected.status !== 'resolved' && <div className="review-decision"><label htmlFor="review-reason">{t('审核说明')}<span>{t('选填 · 0–500 字')}</span></label><textarea id="review-reason" value={reasons[selected.key] ?? ''} onChange={event => { const value = event.target.value; setReasons(previous => ({ ...previous, [selected.key]: value })); }} placeholder={t('需要时补充说明，也可以直接处理')} disabled={!!busy} maxLength={500} rows={2}/><div className="review-reason-presets">{[selected.status === 'removed' || selected.status === 'rejected' ? '已复核，可以恢复公开' : '内容符合社区规则', '需要补充说明', '含有隐私或骚扰风险'].map(reason => <button disabled={!!busy} key={reason} type="button" onClick={() => setReasons(previous => ({ ...previous, [selected.key]: t(reason) }))}>{t(reason)}</button>)}</div><div className="review-actions">
            {(selected.kind === 'idea' || selected.kind === 'reply') && <>{selected.status === 'pending' && <>{action(selected, 'approve', '通过并公开', true)}{action(selected, 'reject', '暂不通过')}</>}{selected.status === 'approved' && action(selected, 'remove', '隐藏内容')}{(selected.status === 'removed' || selected.status === 'rejected') && action(selected, 'approve', '恢复公开', true)}</>}
            {(selected.kind === 'report' || selected.kind === 'appeal') && <>{action(selected, 'resolve', '完成处理并结案', true)}{selected.context?.status === 'approved' && selected.target && selected.targetId && action(selected, 'remove', '隐藏相关内容', false, selected.target, selected.targetId)}{['removed', 'rejected'].includes(selected.context?.status ?? '') && selected.target && selected.targetId && action(selected, 'approve', '恢复相关内容', false, selected.target, selected.targetId)}</>}
          </div>{(selected.kind === 'report' || selected.kind === 'appeal') && <p className="review-action-note">{t('修改内容状态与结案是独立操作，请核实后分别确认。')}</p>}</div>}
          {(selected.kind === 'idea' || selected.kind === 'reply') && (!Number.isSafeInteger(selected.revision) || (selected.revision ?? 0) < 1) && <p className="review-prior">{t('记录版本暂不可用，请刷新后再处理。')}</p>}
          {selected.status === 'withdrawn' && <p className="review-prior">{t('作者已撤回，此处不能重新公开。')}</p>}
          {selected.kind !== 'history' && <details className="review-related-history" key={selected.key}><summary><History size={15}/>{t('相关操作记录')} <span>{relatedHistory.length}</span></summary>{relatedHistory.length ? auditList(relatedHistory) : <p>{t('最近的记录中没有相关操作。')}</p>}</details>}
          <footer className="review-detail-footer"><code>{selected.id}</code>{selected.context?.ideaId && <Link href={`/idea/${encodeURIComponent(selected.context.ideaId)}`}>{t('查看公开页面 ↗')}</Link>}</footer>
        </section>
      </div>}
      {data.nextCursor && <div className="review-pagination"><button type="button" className="review-action" disabled={loading || !!busy} onClick={() => void loadMore()}>{t(busy === 'more' ? '正在加载…' : '加载更早的记录')}</button></div>}
    </> : !loading && !error && <div className="review-empty"><CircleAlert size={28}/><p>{t('审核队列暂不可用，请重试。')}</p></div>}
  </section>;
}
