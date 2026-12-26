'use client';

import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useLocale } from '@/lib/i18n';
import { useOperationsResource } from './operations-shared';
import type { quotaView } from './quota-view';

const messages = {
  0: '用量估算', 70: '用量预警', 85: '收紧写入', 95: '优先保障浏览', 100: '已达保护上限',
};

async function readQuota(): Promise<ReturnType<typeof quotaView>> {
  const response = await fetch('/api/operations/quota', {
    cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(10_000),
  });
  if (response.status !== 200) throw new Error('用量暂不可用');
  return response.json();
}

export default function QuotaPanel({ overview }: { overview: boolean }) {
  const { t, formatDate } = useLocale();
  const { data, loading, error, reload } = useOperationsResource(readQuota);
  useEffect(() => {
    let last = Date.now();
    function poll() {
      if (document.hidden || Date.now() - last < 60_000) return;
      last = Date.now();
      void reload();
    }
    const id = window.setInterval(poll, 120_000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [reload]);

  if (!data && loading) return null;
  const level = !error && data?.status === 'fresh' ? data.level : null;
  const warning = level !== null && level >= 70;
  if (!overview && !warning) return null;
  const title = level !== null ? messages[level] : !error && data?.status === 'stale' ? '用量数据已过期' : '用量暂不可用';
  const peak = level !== null ? data?.items[0] : undefined;
  return <details className="ops-card ops-details ops-quota" data-level={level ?? 'unknown'} data-testid="ops-quota">
    <summary>
      {warning && <TriangleAlert size={16} aria-hidden="true"/>}
      <strong role="status">{t(title)}{warning && ` · ${level}%`}</strong>
      {peak && <span>{t(peak.label)} · {Math.floor(peak.percent * 10) / 10}%</span>}
    </summary>
    {peak && <ul>{data?.items.map(({ label, percent }) => <li key={label}>
      <span>{t(label)}</span><meter aria-label={t(label)} min={0} max={100} low={70} high={85} optimum={0} value={Math.min(100, percent)}/>
      <strong>{Math.floor(percent * 10) / 10}%</strong>
    </li>)}</ul>}
    {!error && data?.updatedAt && <p>{t('更新于')} {formatDate(data.updatedAt, { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}</p>}
    {peak && !!data?.missing.length && <p>{t('未接入')} · {data.missing.map(label => t(label)).join(' · ')}</p>}
    <p>{t('仅显示站内估算，未覆盖的用量和费用请查看服务商账单。')}</p>
    <p>{t('70% 预警 · 85% 收紧写入 · 95% 优先保障浏览 · 100% 限制相关操作')}</p>
  </details>;
}
