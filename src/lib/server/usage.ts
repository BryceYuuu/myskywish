import { AppError, assert } from './common';
import { mode } from './config';
import { demoStore } from './demo';
import { MAX_USAGE_BATCH, validUsage, type UsageEvent, type UsageRegion, type UsageReport, type UsageRow } from '../usage-events';
import { resolvePlacement } from './placement';

const europe = new Set('AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA VA'.split(' '));

/** Cloudflare requires explicit opt-in and an origin that accepts only sanitized edge headers.
 * Never trust a country in the body or derive it from the city being viewed. */
export function usageRegion(req: Request, env: Record<string, string | undefined> = process.env): UsageRegion {
  const cc = env.GEOIP_PROVIDER === 'cloudflare' && env.TRUST_PROXY === 'true'
    ? req.headers.get('cf-ipcountry')?.trim().toUpperCase()
    : resolvePlacement(req, env).location?.country;
  if (!cc || !/^[A-Z]{2}$/.test(cc) || cc === 'XX') return 'unknown';
  if (cc === 'CN' || cc === 'US' || cc === 'JP' || cc === 'SG') return cc.toLowerCase() as UsageRegion;
  return europe.has(cc) ? 'eu' : 'other';
}

const shanghaiDay = (now = new Date()) => new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
const lastDays = (count: number, now = new Date()) => Array.from({ length: count }, (_, i) => shanghaiDay(new Date(now.getTime() - (count - 1 - i) * 86400000)));

/** Keeps only the pairs on our list; anything else in the request is ignored. */
export function usageBatch(input: unknown, request?: Request): [UsageEvent, string][] {
  assert(Array.isArray(input) && input.length <= MAX_USAGE_BATCH, '统计格式不正确');
  let region: UsageRegion | undefined;
  return (input as unknown[]).flatMap(item => {
    const pair = Array.isArray(item) ? validUsage(item[0], item[1] ?? '') : null;
    if (!pair) return [];
    if (pair[0] === 'city3d-timing') {
      region ??= request ? usageRegion(request) : 'unknown';
      pair[1] = region + '-' + pair[1];
    }
    return [pair];
  });
}

// A flood can only inflate counts, so the guard is a plain ceiling per server process rather than a per-visitor limit
// (which would need an address to key on).
let minute = 0, used = 0;
export function usageBudget(now = Date.now(), ceiling = 1200) {
  const current = Math.floor(now / 60000);
  if (current !== minute) { minute = current; used = 0; }
  return ++used <= ceiling;
}

function demoTable() {
  const db = demoStore.db();
  db.exec('CREATE TABLE IF NOT EXISTS usage_daily(day TEXT NOT NULL,event TEXT NOT NULL,key TEXT NOT NULL,count INTEGER NOT NULL,PRIMARY KEY(day,event,key))');
  return db;
}

/** Adds one to today's count for each pair. Never throws: counting must not break the page that reports it. */
export async function recordUsage(events: [UsageEvent, string][]) {
  if (!events.length) return;
  try {
    const current = mode();
    if (current === 'demo') {
      const add = demoTable().prepare('INSERT INTO usage_daily(day,event,key,count) VALUES(?,?,?,1) ON CONFLICT(day,event,key) DO UPDATE SET count=count+1'), day = shanghaiDay();
      for (const [event, key] of events) add.run(day, event, key);
    } else if (current === 'live') await (await import('./live')).serviceClient().rpc('app_usage_record', { p_events: events });
  } catch { /* the migration may not be applied yet */ }
}

export async function readUsage(live: { actor: string | null } | null, days: number): Promise<UsageReport> {
  const span = Math.min(90, Math.max(1, Math.floor(days) || 14)), range = lastDays(span);
  let rows: UsageRow[];
  if (live) {
    const { data, error } = await (await import('./live')).serviceClient().rpc('app_usage_read', { p_actor: live.actor, p_days: span });
    if (error) throw new AppError(error.message.includes('需要管理员身份') ? '需要管理员身份' : '访问统计尚未启用：请先执行数据库迁移 202611100015_usage_counters.sql', error.message.includes('需要管理员身份') ? 403 : 503);
    rows = (data ?? []) as UsageRow[];
  } else rows = (demoTable().prepare('SELECT day,event,key,count FROM usage_daily WHERE day>=? ORDER BY day,event,key').all(range[0]) as UsageRow[]).map(row => ({ ...row }));
  return { asOf: new Date().toISOString(), timeZone: 'Asia/Shanghai', days: range, rows };
}
