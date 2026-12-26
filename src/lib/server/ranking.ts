import type { DailyRankingResult, Idea, ReactionCounts } from '../types';
import { publicDTO } from './common';

/** Contemporary Asia/Shanghai civil dates use UTC+08:00, independent of the server's timezone. */
export function shanghaiDay(now: Date = new Date()) {
  const date = new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const start = Date.parse(`${date}T00:00:00+08:00`);
  return { date, timeZone: 'Asia/Shanghai' as const, startsAt: new Date(start).toISOString(), endsAt: new Date(start + 86400000).toISOString() };
}
const empty = (): ReactionCounts => ({ supports: 0, sameNeeds: 0, dislikes: 0 });
export function dailyRanking(approved: Idea[], current: Record<string, ReactionCounts>, now: Date = new Date(), demoBaseline: Record<string, ReactionCounts> = {}): DailyRankingResult {
  const eligible = approved.map(idea => {
    const actual = current[idea.id] ?? empty();
    // Even a supplied baseline may never attach to an authored (non-example) record.
    const baseline = idea.example ? demoBaseline[idea.id] : undefined;
    const daily = { supports: actual.supports + (baseline?.supports ?? 0), sameNeeds: actual.sameNeeds + (baseline?.sameNeeds ?? 0), dislikes: actual.dislikes + (baseline?.dislikes ?? 0) };
    return { idea: publicDTO(idea), daily, score: daily.supports + daily.sameNeeds - daily.dislikes, simulated: !!baseline };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || b.daily.supports + b.daily.sameNeeds - a.daily.supports - a.daily.sameNeeds || (b.idea.publishedAt ?? '').localeCompare(a.idea.publishedAt ?? '') || a.idea.id.localeCompare(b.idea.id));
  const items = eligible.slice(0, 50).map((item, index) => ({ ...item, rank: index + 1 }));
  return { ...shanghaiDay(now), limit: 50, total: eligible.length, hasDemoBaseline: items.some(item => item.simulated), items };
}
