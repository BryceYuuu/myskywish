'use client';

import { useCallback, useState } from 'react';
import { ArrowUpRight, Check, ChevronRight, CircleDashed, ClipboardList, Flag, Inbox, MessageCircle, ShieldCheck, Sparkles, TriangleAlert } from 'lucide-react';
import { operationsApi } from '@/lib/operations-api';
import { useLocale } from '@/lib/i18n';
import type { ModerationEngine } from '@/lib/community-types';
import type { ServiceReadinessId, ServiceReadinessItem } from '@/lib/service-readiness';
import { UsagePanel } from './usage-panel';
import { OperationsFeedback, OperationsHeading, OperationsLoading, useOperationsResource } from './operations-shared';
import './overview.css';

const QUEUES = [
  ['ideas', '愿望', 'pendingIdeas', Sparkles],
  ['replies', '回复', 'pendingReplies', MessageCircle],
  ['reports', '举报', 'pendingReports', Flag],
  ['appeals', '申诉', 'pendingAppeals', Inbox],
] as const;
const SERIES = [['ideas', '愿望'], ['replies', '回复'], ['users', '用户']] as const;
type Navigate = (section: string, queue?: typeof QUEUES[number][0], status?: 'approved') => void;

function engineLabel(engine: ModerationEngine) {
  return !engine.configured ? '人工审核模式' : engine.mode === 'shadow' ? '机审建议 · 人工确认' : '低风险自动公开已配置';
}

export function OverviewPanel({ onNavigate }: { onNavigate: Navigate }) {
  const { t, formatDate } = useLocale();
  const resource = useOperationsResource(operationsApi.overview);
  const readiness = useOperationsResource(operationsApi.readiness);
  const data = resource.data;
  const engine = readiness.data?.moderation;
  const [auditOpen, setAuditOpen] = useState(false);
  const cards = data ? [
    ['公开愿望', data.counts.publishedIdeas, 'review', 'ideas', 'approved'],
    ['待审核内容', data.counts.pendingIdeas + data.counts.pendingReplies, 'review', !data.counts.pendingIdeas && data.counts.pendingReplies ? 'replies' : 'ideas'],
    ['待处理举报与申诉', data.counts.pendingReports + data.counts.pendingAppeals, 'review', !data.counts.pendingReports && data.counts.pendingAppeals ? 'appeals' : 'reports'],
    ['用户总数', data.counts.users, 'users', undefined],
  ] as const : [];
  const maximum = Math.max(1, ...(data?.days.flatMap(day => [day.ideas, day.replies, day.users]) ?? []));
  return <>
    <OperationsHeading title="运营概览" description={data?.scopeNote ?? ''} loading={resource.loading || readiness.loading}
      reload={() => { void resource.reload(); void readiness.reload(); }}
      actions={data && <time className="console-update" dateTime={data.asOf}>{t('更新于')} {formatDate(data.asOf, { hour: '2-digit', minute: '2-digit' })}</time>}/>
    <OperationsFeedback error={resource.error}/>
    {!data && resource.loading ? <OperationsLoading/> : data && <>
      <div className="ops-stats console-metrics">
        {cards.map(([label, number, section, queue, status]) => <button key={label} type="button" onClick={() => onNavigate(section, queue, status)}>
          <span>{t(label)}<ArrowUpRight size={16} aria-hidden/></span><strong>{number.toLocaleString()}</strong>
        </button>)}
      </div>
      <div className="console-pulse">
        <section className="ops-card console-inbox">
          <header><h2>{t('待处理')}</h2>
            <button type="button" onClick={() => onNavigate('services')} className="console-mode"
              data-manual={engine && (!engine.configured || engine.mode === 'shadow')} title={t('检查服务接入')}>
              <ShieldCheck size={15} aria-hidden/>{t(engine && !readiness.error ? engineLabel(engine) : '检查服务接入')}<ChevronRight size={14} aria-hidden/>
            </button>
          </header>
          <div className="console-queues">
            {QUEUES.map(([id, label, field, Icon]) =>
              <button key={id} type="button" data-pending={data.counts[field] > 0} onClick={() => onNavigate('review', id)}>
                <Icon size={18} aria-hidden/>{t(label)}
                <strong>{data.counts[field].toLocaleString()}</strong><ChevronRight size={16} aria-hidden/>
              </button>)}
          </div>
        </section>
        <section className="ops-card console-trend">
          <header className="ops-card-heading"><div><h2>{t('近 7 天新增')}</h2><p>{t('按上海时间统计创建记录，不是访问量。')}</p></div></header>
          <div className="ops-trend" role="img" aria-label={t('近 7 天愿望、回复和用户新增趋势')}>
            {data.days.map(day => <div className="ops-trend-day" key={day.date}
              title={[day.date, ...SERIES.map(([key, label]) => t(label) + ' ' + day[key])].join(' · ')}>
              <div className="ops-trend-bars">{SERIES.map(([key]) =>
                <span key={key} data-kind={key} style={{ height: `${Math.max(day[key] ? 3 : 0, day[key] / maximum * 100)}%` }}/>)}</div><span>{day.date.slice(5)}</span>
            </div>)}
          </div>
          <div className="ops-trend-legend">{SERIES.map(([key, label]) =>
            <span key={key} data-kind={key}>{t(label)} <b>{data.days.reduce((n, day) => n + day[key], 0).toLocaleString()}</b></span>)}
          </div>
          <details className="ops-details"><summary>{t('查看每日数据')}</summary>
            <div className="ops-table-scroll"><table className="ops-table">
              <thead><tr><th>{t('日期')}</th>{SERIES.map(([key, label]) => <th key={key}>{t(label)}</th>)}</tr></thead>
              <tbody>{data.days.map(day => <tr key={day.date}><th>{day.date}</th>{SERIES.map(([key]) => <td key={key}>{day[key]}</td>)}</tr>)}</tbody>
            </table></div>
          </details>
        </section>
      </div>
      <p className="ops-scope console-totals">
        {([['愿望', data.counts.ideas], ['回复', data.counts.replies], ['已停用用户', data.counts.suspendedUsers],
          ['素材', data.counts.assets], ['示例愿望', data.counts.sampleIdeas]] as const).map(([label, count]) =>
            <span key={label}>{t(label)} <strong>{count.toLocaleString()}</strong></span>)}
      </p>
      <UsagePanel/>
      <details className="ops-card ops-details" onToggle={event => setAuditOpen(event.currentTarget.open)}><summary>{t('运营操作记录')}</summary>{auditOpen && <AuditLog/>}</details>
    </>}
  </>;
}

const SERVICE_NAMES: Record<ServiceReadinessId, string> = { site: '站点地址', supabase: '身份与数据库', 'auth-email': '邮箱登录', turnstile: '人机验证', notifications: '回应邮件提醒', moderation: '内容机审', 'rate-limit': '共享限流', migrations: '数据库迁移', storage: '素材存储', 'mail-scheduler': '提醒任务调度' };
const CHECKS = [
  ['missing', '待配置', TriangleAlert],
  ['unverified', '待验证', CircleDashed],
  ['configured', '配置齐全', Check],
] as const;

function ServiceRow({ service, engine }: { service: ServiceReadinessItem; engine?: ModerationEngine }) {
  const { t } = useLocale();
  const [, label, Icon] = CHECKS.find(([status]) => status === service.status)!;
  const moderation = service.id === 'moderation';
  const openAI = engine?.provider === 'OpenAI moderation';
  const paused = moderation && engine && !engine.configured && service.issues.includes(engine.message);
  return <section className="console-service" data-testid={`service-${service.id}`} data-status={service.status}>
    <header>
      <h3>{t(SERVICE_NAMES[service.id])}{moderation && engine && engine.provider !== '本地规则' && <> · {engine.provider}</>}</h3>
      <span className="console-check"><Icon size={15} aria-hidden/>{t(paused ? '机审暂停' : label)}</span>
    </header>
    {moderation && engine && <p className="console-engine"><strong>{t(engineLabel(engine))}</strong>{!service.issues.length && t(engine.message)}</p>}
    {!!service.missing.length && <div className="console-fields">
      <span>{t('缺少配置项')}</span>{service.missing.map(name => <code key={name}>{name}</code>)}
    </div>}
    {service.issues.map(issue => <p className="console-issue" key={issue}>{t(issue)}</p>)}
    {moderation && <details className="ops-details">
      <summary>{t('如何启用低风险自动公开')}</summary>
      <p>{t('在服务器上配置并重启应用。先用 shadow 测试机审建议，再设为 enforce 开启低风险自动公开。')}</p>
      <div className="console-fields">
        {openAI ? <><code>MODERATION_PROVIDER=openai</code><code>OPENAI_API_KEY</code></> : <>
          <code>MODERATION_PROVIDER=deepseek</code><code>DEEPSEEK_API_KEY</code>
          <code>DEEPSEEK_DAILY_LIMIT</code><code>DEEPSEEK_MONTHLY_LIMIT</code><code>MYSKYWISH_QUOTA_DIR</code>
        </>}
        <code>MODERATION_MODE=enforce</code>
      </div>
      {!openAI && <p>{t('DeepSeek 使用 deepseek-flash。首次部署需在持久目录初始化 deepseek.json，升级时保留计数。每日或每月调用次数用完、服务异常时转人工复核。')}</p>}
    </details>}
    {service.delivery && <small>{t('邮件送达：未验证')}</small>}
  </section>;
}

export function ServicesPanel() {
  const { t, formatDate } = useLocale(), resource = useOperationsResource(operationsApi.readiness), data = resource.data;
  const [filter, setFilter] = useState<ServiceReadinessItem['status'] | null>(null);
  const groups = CHECKS.map(([status, label, Icon]) => ({
    status, label, Icon, items: data?.services.filter(item => item.status === status) ?? [],
  }));
  const active = groups.find(group => group.status === filter && group.items.length)?.status;
  const shown = groups.filter(group => !active || group.status === active).flatMap(group => group.items);
  const moderation = shown.find(service => service.id === 'moderation');
  return <>
    <OperationsHeading title="服务接入" description="这里只显示配置检查摘要。密钥请在部署环境中设置。"
      loading={resource.loading} reload={() => void resource.reload()}/>
    <OperationsFeedback error={resource.error}/>
    {!data && resource.loading ? <OperationsLoading/> : data && <>
      <section className="ops-card console-checks">
        <header className="ops-card-heading">
          <div><h2>{t(data.configured ? '配置检查已通过，联调仍待完成' : '服务待配置，真实联调尚未完成')}</h2>
            <p>{t('实际连接：未验证')} · {t('检查时间')} {formatDate(data.checkedAt, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </header>
        <div className="console-filters">
          <button type="button" aria-pressed={!active} onClick={() => setFilter(null)}>{t('全部')} {data.services.length}</button>
          {groups.map(({ status, label, Icon, items }) =>
            <button type="button" key={status} aria-pressed={active === status} disabled={!items.length} onClick={() => setFilter(active === status ? null : status)}>
              <Icon size={15} aria-hidden/>{t(label)} {items.length}
            </button>)}
        </div>
        {moderation && <ServiceRow service={moderation} engine={data.moderation}/>}
        {shown.filter(service => service.id !== 'moderation').map(service => <ServiceRow key={service.id} service={service}/>)}
      </section>
      <p className="ops-help">{t('按开通清单依次准备服务，密钥仅填服务端环境变量。')} <code>docs/service-setup.md</code></p>
      <details className="ops-details ops-card">
        <summary><ClipboardList size={16} aria-hidden/>{t('待核对的数据库迁移')}</summary>
        <p>{t('以下是本地迁移清单，不代表远端已经执行。')}</p>
        <ul className="ops-migrations">{data.expectedMigrations.map(name => <li key={name}><code>{name}</code></li>)}</ul>
      </details>
    </>}
  </>;
}

function AuditLog() {
  const { t, formatDate } = useLocale(), resource = useOperationsResource(useCallback(() => operationsApi.audits(), []));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function more() { if (!resource.data?.nextCursor || busy) return; setBusy(true); setError(''); try { const next = await operationsApi.audits(resource.data.nextCursor); resource.setData(current => current && ({ ...next, items: [...current.items, ...next.items] })); } catch (cause) { setError(cause instanceof Error ? cause.message : '暂时无法完成，请重试。'); } finally { setBusy(false); } }
  return <><OperationsFeedback error={resource.error || error}/>{resource.loading ? <OperationsLoading/> : resource.data?.items.length ? <ol className="ops-audit">{resource.data.items.map(item => <li key={item.id}><div><strong>{t(({ userSuspend: '停用用户', userRestore: '恢复用户', sceneDraft: '保存草稿', scenePublish: '发布配置', sceneReset: '恢复默认', assetUpload: '上传素材', assetStatus: '素材状态已更新', assetDelete: '删除素材' } as Record<string, string>)[item.action] ?? item.action)}</strong><time>{formatDate(item.createdAt, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div><code>{item.targetId}</code><p>{t('管理员')} <code>{item.actorId}</code></p>{item.reason && <p>{item.reason}</p>}</li>)}</ol> : <p>{t('尚无运营操作记录。')}</p>}{resource.data?.nextCursor && <button type="button" className="ops-button" disabled={busy} onClick={() => void more()}>{t('加载更多记录')}</button>}</>;
}
