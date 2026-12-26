import type { QuotaState } from '@/lib/server/quota-state';

const labels = {
  traffic: '服务器出站流量', database: '数据库空间', emailDaily: '每日发信',
  emailMonthly: '每月发信', activeUsers: '月活跃用户', egress: 'Supabase 出站流量',
};

/** Restrict the response to known counters and evaluate freshness on the server clock. */
export function quotaView(snapshot: QuotaState, now = Date.now()) {
  const stamp = Date.parse(snapshot.updatedAt ?? '');
  const updatedAt = Number.isFinite(stamp) && stamp <= now + 60_000 ? new Date(stamp).toISOString() : null;
  const items = Object.entries(labels)
    .map(([key, label]) => ({ label, percent: snapshot.resources[key] }))
    .filter(({ percent }) => Number.isFinite(percent) && percent >= 0)
    .sort((a, b) => b.percent - a.percent);
  const status = !updatedAt || !items.length ? 'missing' : now - stamp > 15 * 60_000 ? 'stale' : 'fresh';
  return {
    status, updatedAt,
    missing: Object.values(labels).filter(label => !items.some(item => item.label === label)),
    items: status === 'fresh' ? items : [],
    level: status === 'fresh' ? snapshot.level : null,
  };
}
