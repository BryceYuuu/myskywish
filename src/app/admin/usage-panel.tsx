'use client';

import { useLocale } from '@/lib/i18n';
import { findLocation } from '@/lib/locations';
import { operationsApi } from '@/lib/operations-api';
import { cityTimingTotals, type UsageEvent, type UsageRegion, type UsageReport } from '@/lib/usage-events';
import { OperationsFeedback, OperationsLoading, useOperationsResource } from './operations-shared';

const PAGE_NAMES: Record<string, string> = { home: '首页（地球）', explore: '热榜', 'city3d-index': '3D 浮城目录', city3d: '3D 城市', country3d: '3D 国家浮岛', idea: '愿望页', my: '我的灯', guidelines: '社区规则', privacy: '隐私说明' };
const percent = (part: number, whole: number) => whole ? `${Math.round(part / whole * 100)}%` : '—';
const REGIONS: Record<UsageRegion, string> = {
  cn: '中国大陆', us: '美国', eu: '欧洲', jp: '日本', sg: '新加坡', other: '其他地区', unknown: '未知地区',
};

/** Totals an event over the given days, optionally split by key. */
export function usageTotals(report: UsageReport, days: string[]) {
  const wanted = new Set(days), totals = new Map<string, number>(), byKey = new Map<string, Map<string, number>>();
  for (const row of report.rows) {
    if (!wanted.has(row.day)) continue;
    totals.set(row.event, (totals.get(row.event) ?? 0) + row.count);
    const keys = byKey.get(row.event) ?? new Map<string, number>(); keys.set(row.key, (keys.get(row.key) ?? 0) + row.count); byKey.set(row.event, keys);
  }
  return { total: (event: UsageEvent) => totals.get(event) ?? 0, keys: (event: UsageEvent) => byKey.get(event) ?? new Map<string, number>() };
}

export function UsagePanel() {
  const { t } = useLocale(), resource = useOperationsResource(operationsApi.usage), data = resource.data;
  if (!data) return <section className="ops-card"><header className="ops-card-heading"><div><h2>{t('访问统计')}</h2></div></header><OperationsFeedback error={resource.error}/>{resource.loading && <OperationsLoading/>}</section>;
  const all = usageTotals(data, data.days), week = usageTotals(data, data.days.slice(-7)), today = usageTotals(data, data.days.slice(-1));
  const maximum = Math.max(1, ...data.days.map(day => usageTotals(data, [day]).total('visit')));
  const places = [...new Set([...all.keys('scene').keys(), ...all.keys('city3d-open').keys()])]
    .map(id => ({ id, scene: all.keys('scene').get(id) ?? 0, open: all.keys('city3d-open').get(id) ?? 0, ready: all.keys('city3d-ready').get(id) ?? 0 }))
    .sort((a, b) => b.scene + b.open - a.scene - a.open).slice(0, 20);
  const pages = [...all.keys('view')].sort((a, b) => b[1] - a[1]);
  const timings = cityTimingTotals(all.keys('city3d-timing'));
  const steps = [['访客', all.total('visit')], ['打开放飞', all.total('publish-open')], ['放飞成功', all.total('publish-done')]] as const;
  const empty = !data.rows.length;
  return <section className="ops-card" data-testid="usage-panel"><header className="ops-card-heading"><div><h2>{t('访问统计')}</h2><p>{t('匿名计数：只累加次数，不记录访客身份、IP 或浏览顺序。「访客」指每个浏览器每天第一次打开，换浏览器或清除数据会重复计。')}</p></div><span className="ops-badge">{t('近 14 天')}</span></header>
    {empty ? <p className="ops-scope">{t('还没有访问记录。新版本上线并有人打开页面后，这里会出现数据。')}</p> : <>
      <div className="ops-stats ops-usage-stats">{([['今日访客', today.total('visit')], ['近 7 天访客', week.total('visit')], ['近 7 天页面浏览', week.total('view')], ['近 7 天放飞', week.total('publish-done')]] as const).map(([label, number]) => <div key={label}><span>{t(label)}</span><strong>{number.toLocaleString()}</strong></div>)}</div>
      <div className="ops-trend ops-usage-trend" role="img" aria-label={t('每日访客趋势')}>{data.days.map(day => { const count = usageTotals(data, [day]).total('visit'); return <div className="ops-trend-day" key={day} title={`${day} · ${count}`}><div className="ops-trend-bars"><span data-kind="users" style={{ height: `${Math.max(count ? 3 : 0, count / maximum * 100)}%` }}/></div><span>{day.slice(5)}</span></div>; })}</div>
      <h3 className="ops-usage-title">{t('从访问到放飞')}</h3>
      <ol className="ops-usage-funnel">{steps.map(([label, count], index) => <li key={label}><span>{t(label)}</span><strong>{count.toLocaleString()}</strong>{index > 0 && <small>{t('占访客')} {percent(count, steps[0][1])}</small>}</li>)}</ol>
      <p className="ops-scope">{t('打开愿望')} {all.total('wish-open').toLocaleString()} · {t('支持与同需求')} {all.total('support').toLocaleString()} · {t('打开分享')} {all.total('share').toLocaleString()} · {t('3D 城市打开')} {all.total('city3d-open').toLocaleString()}，{t('加载完成')} {all.total('city3d-ready').toLocaleString()}（{percent(all.total('city3d-ready'), all.total('city3d-open'))}）</p>
      {timings.length > 0 && <details className="ops-details">
        <summary>{t('3D 城市首帧速度')}</summary>
        <p className="ops-scope">{t('按访问网络分组。仅计入前台已出结果的访问，切换城市从场景启动计时。超时计入失败，每次访问最多计一次重试。')}</p>
        <div className="ops-table-scroll"><table className="ops-table">
          <thead><tr>
            <th>{t('网络地区')}</th><th>{t('样本')}</th><th>≤ 3 s</th><th>≤ 5 s</th><th>&gt; 10 s</th>
            <th>{t('加载失败率')}</th><th>{t('超时次数')}</th><th>{t('发生重试')}</th>
          </tr></thead>
          <tbody>{timings.map(row => <tr key={row.region + row.kind}>
            <th>{t(REGIONS[row.region])} · {row.kind === 'entry' ? t('进入页面') : t('切换城市')}</th>
            <td>{row.visits}</td><td>{percent(row.within3, row.visits)}</td><td>{percent(row.within5, row.visits)}</td>
            <td>{percent(row.over10, row.visits)}</td><td>{percent(row.failed, row.visits)}</td>
            <td>{row.timeout}</td><td>{row.retried}</td>
          </tr>)}</tbody>
        </table></div>
      </details>}
      <h3 className="ops-usage-title">{t('城市排行')}</h3>
      {places.length ? <div className="ops-table-scroll"><table className="ops-table"><thead><tr><th>{t('城市')}</th><th>{t('2D 场景进入')}</th><th>{t('3D 打开')}</th><th>{t('3D 加载完成')}</th></tr></thead><tbody>{places.map(place => <tr key={place.id}><th>{t(findLocation(place.id)?.name ?? place.id)}</th><td>{place.scene}</td><td>{place.open}</td><td>{place.ready}{place.open > 0 && <small> · {percent(place.ready, place.open)}</small>}</td></tr>)}</tbody></table></div> : <p className="ops-scope">{t('还没有人进入城市。')}</p>}
      <details className="ops-details"><summary>{t('查看各页面浏览次数')}</summary><div className="ops-table-scroll"><table className="ops-table"><thead><tr><th>{t('页面')}</th><th>{t('浏览次数')}</th></tr></thead><tbody>{pages.map(([page, count]) => <tr key={page}><th>{t(PAGE_NAMES[page] ?? page)}</th><td>{count}</td></tr>)}</tbody></table></div></details>
    </>}
    <OperationsFeedback error={resource.error}/>
  </section>;
}
