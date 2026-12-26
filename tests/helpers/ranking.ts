import type { DailyRankingResult, Idea } from '../../src/lib/types';

/** Explicit simulated daily interactions for isolated browser fixtures. */
export function rankingFixture(ideas: Idea[]): DailyRankingResult {
  const now = new Date(), beijing = new Date(now.getTime() + 8 * 3600000);
  const date = beijing.toISOString().slice(0, 10), startsAt = new Date(`${date}T00:00:00+08:00`);
  return { date, timeZone: 'Asia/Shanghai', startsAt: startsAt.toISOString(), endsAt: new Date(+startsAt + 86400000).toISOString(), limit: 50, total: ideas.length, hasDemoBaseline: true,
    items: ideas.map((idea, index) => ({ rank: index + 1, idea, score: ideas.length - index, daily: { supports: ideas.length - index, sameNeeds: 0, dislikes: 0 }, simulated: true })) };
}
