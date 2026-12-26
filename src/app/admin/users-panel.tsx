'use client';

import { useCallback, useState } from 'react';
import { Search, ShieldCheck, UserRound } from 'lucide-react';
import Modal from '@/components/modal';
import { operationsApi } from '@/lib/operations-api';
import type { OperationsUser } from '@/lib/operations-types';
import { useLocale } from '@/lib/i18n';
import { fromLocalInput, OperationsEmpty, OperationsFeedback, OperationsHeading, OperationsLoading, useOperationsAction, useOperationsResource } from './operations-shared';

export default function UsersPanel({ onBusyChange }: { onBusyChange: (value: boolean) => void }) {
  const { t, formatDate } = useLocale(), resource = useOperationsResource(useCallback(() => operationsApi.users(), []));
  const action = useOperationsAction(onBusyChange);
  const [query, setQuery] = useState(''), [selected, setSelected] = useState<OperationsUser | null>(null), [duration, setDuration] = useState('24'), [until, setUntil] = useState(''), [reason, setReason] = useState('');
  const data = resource.data, users = data?.items.filter(user => user.id.toLowerCase().includes(query.toLowerCase().trim())) ?? [];
  function open(user: OperationsUser) { setSelected(user); setReason(''); setDuration('24'); setUntil(''); action.setError(''); action.setNotice(''); }
  async function confirm() {
    if (!selected || action.busy || selected.isSelf || selected.admin) return;
    await action.run(async () => {
      let end: string | null = null;
      if (!selected.suspended && duration !== 'forever') { end = duration === 'custom' ? fromLocalInput(until) : new Date(Date.now() + Number(duration) * 3600000).toISOString(); if (!end || Date.parse(end) <= Date.now()) throw new Error('停用结束时间必须晚于现在。'); }
      const user = await operationsApi.setUserStatus(selected.id, !selected.suspended, end, reason.trim(), selected.revision);
      resource.setData(current => current && ({ ...current, items: current.items.map(item => item.id === user.id ? user : item) })); setSelected(null);
    }, selected.suspended ? '用户已恢复。' : '停用设置已保存。');
  }
  async function more() { if (!data?.nextCursor) return; await action.run(async () => { const next = await operationsApi.users(data.nextCursor!); resource.setData(current => current && ({ ...next, items: [...current.items, ...next.items.filter(item => !current.items.some(old => old.id === item.id))] })); }, ''); }
  return <><OperationsHeading title="用户管理" description="按匿名标识管理使用权限，不展示邮箱或网络地址。" loading={resource.loading || action.busy} reload={() => void resource.reload()}/><OperationsFeedback error={resource.error || (!selected ? action.error : '')} notice={action.notice}/>
    <label className="ops-search"><Search size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t('搜索已加载的匿名用户')} aria-label={t('搜索已加载的匿名用户')}/></label>
    {!data && resource.loading ? <OperationsLoading/> : users.length ? <div className="ops-user-list">{users.map(user => <article className="ops-user ops-card" key={user.id}><div className="ops-user-avatar"><UserRound size={22}/></div><div className="ops-user-main"><code>{user.id}</code><div className="ops-user-tags"><span className={`ops-badge ${user.suspended ? 'is-warning' : ''}`}>{t(user.suspended ? '已停用' : '正常')}</span><span>{t(user.emailVerified ? '邮箱已验证' : '匿名身份')}</span>{user.isSelf && <span>{t('当前账号')}</span>}{user.admin && <span><ShieldCheck size={13}/>{t('管理员')}</span>}{user.example && <span>{t('示例')}</span>}</div><p>{t('愿望')} {user.ideas} · {t('回复')} {user.replies}{user.createdAt && <> · {t('加入于')} {formatDate(user.createdAt, { year: 'numeric', month: 'short', day: 'numeric' })}</>}</p>{user.suspended && <p>{t('停用至')} {user.suspendedUntil ? formatDate(user.suspendedUntil, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : t('无限期')}{user.reason && <> · {user.reason}</>}</p>}</div><button type="button" className="ops-button" disabled={action.busy || user.admin || user.isSelf} title={user.admin || user.isSelf ? t('不能停用当前账号或管理员。') : undefined} onClick={() => open(user)}>{t(user.suspended ? '恢复使用' : '停用')}</button></article>)}</div> : <OperationsEmpty>{t('没有匹配的用户。')}</OperationsEmpty>}
    {data?.nextCursor && <button type="button" className="ops-button ops-load-more" disabled={action.busy} onClick={() => void more()}>{t('加载更多用户')}</button>}
    {selected && <Modal title={t(selected.suspended ? '恢复用户' : '停用用户')} className="ops-modal" onClose={() => { if (!action.busy) setSelected(null); }}><form onSubmit={event => { event.preventDefault(); void confirm(); }}><p className="ops-mono">{selected.id}</p><p>{t(selected.suspended ? '恢复后，这个身份可以继续发布和回应。' : '停用会限制这个身份继续发布与回应，已有内容保留。')}</p>
      {!selected.suspended && <><label className="ops-field">{t('停用时长')}<select value={duration} disabled={action.busy} onChange={event => setDuration(event.target.value)}><option value="24">{t('24 小时')}</option><option value="168">{t('7 天')}</option><option value="forever">{t('无限期')}</option><option value="custom">{t('指定时间')}</option></select></label>{duration === 'custom' && <label className="ops-field">{t('结束时间（当地时间）')}<input type="datetime-local" required value={until} disabled={action.busy} onChange={event => setUntil(event.target.value)}/></label>}</>}
      <label className="ops-field">{t('说明（可选）')}<textarea maxLength={500} rows={3} value={reason} disabled={action.busy} onChange={event => setReason(event.target.value)}/></label><OperationsFeedback error={action.error}/><div className="ops-form-actions"><button type="button" className="ops-button" disabled={action.busy} onClick={() => setSelected(null)}>{t('取消')}</button><button type="submit" className="ops-button is-primary" disabled={action.busy}>{t(action.busy ? '正在保存…' : selected.suspended ? '确认恢复' : '确认停用')}</button></div></form></Modal>}
  </>;
}
