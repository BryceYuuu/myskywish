import type { Idea, PublicResult } from './types';

// A point contains the same ideas as the sorted list. Transmit the public list
// once and rebuild the point references in order. Older clients keep both.
export interface CompactMap { mapFormat: 1; ideas: Idea[] }
export function groupMapIdeas(ideas: Idea[]): PublicResult {
  const byLocation = new Map<string, PublicResult['points'][number]>();
  let unlocated = 0;
  for (const idea of ideas) {
    if (!idea.location) { unlocated++; continue; }
    const p = byLocation.get(idea.location.id);
    if (p) { p.count++; p.ideas.push(idea); }
    else byLocation.set(idea.location.id, { id: idea.location.id, lat: idea.location.lat, lng: idea.location.lng, count: 1, name: idea.location.name, ideas: [idea] });
  }
  return { ideas, total: ideas.length, points: [...byLocation.values()], unlocated };
}
