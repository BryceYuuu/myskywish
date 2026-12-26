import { findLocation } from './locations';

/**
 * Anonymous daily counters. No cookie, identity, address or browsing history is stored.
 * Timings are bounded categories, never a city combined with a visitor's location.
 */
export const USAGE_PAGES = ['home', 'explore', 'city3d-index', 'city3d', 'country3d', 'idea', 'my', 'guidelines', 'privacy'] as const;
export type UsagePage = (typeof USAGE_PAGES)[number];

/** Events whose key is a city (or `country-xx` for a country island). */
const PLACE_EVENTS = ['scene', 'city3d-open', 'city3d-ready'] as const;
/** Events counted without a key. */
const PLAIN_EVENTS = ['visit', 'publish-open', 'publish-done', 'wish-open', 'support', 'share'] as const;
export const USAGE_EVENTS = ['view', 'city3d-timing', ...PLACE_EVENTS, ...PLAIN_EVENTS] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];
export type UsageRow = { day: string; event: UsageEvent; key: string; count: number };
export type UsageReport = { asOf: string; timeZone: 'Asia/Shanghai'; days: string[]; rows: UsageRow[] };

export const MAX_USAGE_BATCH = 20;

// 2 visit types × 8 outcomes × 2 retry flags. Only the server adds a region.
const timingKey = /^(entry|switch)-(3s|5s|10s|over|load|render|timeout|context-lost)(-retry)?$/;
export const USAGE_REGIONS = ['cn', 'us', 'eu', 'jp', 'sg', 'other', 'unknown'] as const;
export type UsageRegion = typeof USAGE_REGIONS[number];

export function cityTimingTotals(keys: Map<string, number>) {
  const totals = new Map<string, { region: UsageRegion; kind: string; visits: number; within3: number; within5: number; over10: number; failed: number; timeout: number; retried: number }>();
  for (const [key, count] of keys) {
    const dash = key.indexOf('-'), region = key.slice(0, dash) as UsageRegion;
    const match = timingKey.exec(key.slice(dash + 1));
    if (!USAGE_REGIONS.includes(region) || !match) continue;
    const [, kind, result, retry] = match;
    const id = region + '-' + kind;
    const row = totals.get(id) ?? { region, kind, visits: 0, within3: 0, within5: 0, over10: 0, failed: 0, timeout: 0, retried: 0 };
    row.visits += count;
    if (retry) row.retried += count;
    if (result === '3s') row.within3 += count;
    if (result === '3s' || result === '5s') row.within5 += count;
    else if (result === 'over') row.over10 += count;
    else if (result !== '10s') row.failed += count;
    if (result === 'timeout') row.timeout += count;
    totals.set(id, row);
  }
  return [...totals.values()].sort((a, b) => b.visits - a.visits);
}

export function usagePage(pathname: string): UsagePage | null {
  if (pathname === '/') return 'home';
  if (pathname === '/city-3d') return 'city3d-index';
  if (pathname.startsWith('/city-3d/country/')) return 'country3d';
  if (pathname.startsWith('/city-3d/')) return 'city3d';
  if (pathname.startsWith('/idea/')) return 'idea';
  const page = pathname.slice(1);
  return (['explore', 'my', 'guidelines', 'privacy'] as const).find(name => name === page) ?? null;
}

/** The pair as it will be stored, or null when it is not one of ours (unknown event, page or place). */
export function validUsage(event: unknown, key: unknown): [UsageEvent, string] | null {
  if (typeof event !== 'string' || typeof key !== 'string') return null;
  if (event === 'city3d-timing') return timingKey.test(key) ? [event, key] : null;
  if (event === 'view') return (USAGE_PAGES as readonly string[]).includes(key) ? ['view', key] : null;
  if ((PLAIN_EVENTS as readonly string[]).includes(event)) return key === '' ? [event as UsageEvent, ''] : null;
  if (!(PLACE_EVENTS as readonly string[]).includes(event)) return null;
  // Stored keys are lower-case ids: a city from the list, or `country-xx` for a country island.
  return /^[a-z0-9-]{1,48}$/.test(key) && (/^country-[a-z]{2}$/.test(key) || findLocation(key)) ? [event as UsageEvent, key] : null;
}
