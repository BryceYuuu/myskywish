import { createHash } from 'node:crypto';
import { demoRate, demoStore as store } from './demo';
import { assertDemoActorActive } from './operations-guard';
import { assert, publicDTO } from './common';
import { emptyJourney, languageMatches, validateJourney } from './journey';
import type { EncounterResult, IslandProfile, Journey, JourneyKeepsake } from '../journey-types';

type StoredJourney = Pick<Journey, 'revision' | 'bookmarkIds' | 'profile' | 'visits'> & { savedWishes: { id: string; createdAt: string }[] };
const hasTable = (name: string) => !!store.db().prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name);
function stored(scope: string): StoredJourney {
  const row = hasTable('journeys') ? store.db().prepare('SELECT payload FROM journeys WHERE scope=?').get(scope) as { payload: string } | undefined : undefined;
  if (row) return JSON.parse(row.payload);
  const { revision, bookmarkIds, profile, visits } = emptyJourney();
  return { revision, bookmarkIds, profile, visits, savedWishes: [] };
}
function view(scope: string, current = stored(scope)): Journey {
  const all = store.all(scope);
  const allowed = new Set(all.filter(i => i.status === 'approved').map(i => i.id));
  const keepsakes: JourneyKeepsake[] = current.visits.map(v => ({ kind: 'city', id: `city:${v.cityId}`, cityId: v.cityId, createdAt: v.visitedAt }));
  for (const saved of current.savedWishes) {
    const idea = all.find(i => i.id === saved.id && i.owner === scope && i.status === 'approved' && i.progress === 'realized');
    if (idea) keepsakes.push({ kind: 'wish', id: `wish:${idea.id}`, ideaId: idea.id, body: idea.body, cityId: idea.location?.id ?? null, createdAt: saved.createdAt });
  }
  return { identityKey: store.signedIn(scope) ? `demo:${createHash('sha256').update(`journey:${scope}`).digest('hex').slice(0,32)}` : null,
    revision: current.revision, bookmarkIds: current.bookmarkIds.filter(id => allowed.has(id)), profile: current.profile, visits: current.visits,
    keepsakes: keepsakes.sort((a,b) => b.createdAt.localeCompare(a.createdAt)) };
}
function encounter(scope: string, d: Record<string, unknown>): EncounterResult {
  const excluded = new Set(d.excludeIds as string[]);
  const exposure = store.db().prepare('SELECT idea, seen FROM journey_exposures WHERE scope=?').all(scope) as { idea: string; seen: number }[];
  const seen = new Map(exposure.map(v => [v.idea, v.seen]));
  const replies = hasTable('community_objects') ? (store.db().prepare("SELECT payload FROM community_objects WHERE scope=? AND kind='reply'").all(scope) as { payload: string }[]).map(v => JSON.parse(v.payload) as { id: string; ideaId: string; parentId: string | null; status: string }) : [];
  const replyCount = (id: string) => replies.filter(r => r.ideaId === id && r.status === 'approved' && (!r.parentId || replies.some(p => p.id === r.parentId && p.status === 'approved'))).length;
  const candidates = store.all(scope).filter(i => i.status === 'approved' && i.owner !== scope && i.repliesEnabled !== false && i.progress !== 'paused' && i.progress !== 'realized' && !excluded.has(i.id));
  candidates.sort((a,b) => Number(languageMatches(b.body,String(d.locale))) - Number(languageMatches(a.body,String(d.locale))) || Number(seen.has(a.id)) - Number(seen.has(b.id)) || replyCount(a.id) - replyCount(b.id) || (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0) || (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') || a.id.localeCompare(b.id));
  const idea = candidates[0];
  if (!idea) return { idea: null, languageMatched: false };
  store.db().prepare('INSERT INTO journey_exposures(scope,idea,seen) VALUES(?,?,1) ON CONFLICT(scope,idea) DO UPDATE SET seen=MIN(seen+1,1000000)').run(scope,idea.id);
  return { idea: publicDTO(idea), languageMatched: languageMatches(idea.body,String(d.locale)) };
}
export function demoJourney(scope: string, action: string, input: Record<string, unknown>): Journey | EncounterResult {
  const d = validateJourney(action,input);
  if (action === 'journey') return view(scope);
  assertDemoActorActive(scope);
  demoRate(`${scope}:${action}`, action === 'encounter' ? 120 : 180);
  store.db().exec(`CREATE TABLE IF NOT EXISTS journeys(scope TEXT PRIMARY KEY,payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS journey_exposures(scope TEXT NOT NULL,idea TEXT NOT NULL,seen INTEGER NOT NULL,PRIMARY KEY(scope,idea));`);
  return store.atomic(() => {
    store.identify(scope);
    if (action === 'encounter') return encounter(scope,d);
    const current = stored(scope), previous = JSON.stringify(current), now = new Date().toISOString();
    const all = store.all(scope), allowed = new Set(all.filter(i => i.status === 'approved').map(i => i.id));
    current.bookmarkIds = current.bookmarkIds.filter(id => allowed.has(id));
    if (action === 'bookmarkSet') {
      if (d.active) { assert(allowed.has(String(d.id)), '内容不存在或已停止公开', 404); if (!current.bookmarkIds.includes(String(d.id))) { assert(current.bookmarkIds.length < 500, '收藏已达到 500 盏，请先整理'); current.bookmarkIds.push(String(d.id)); } }
      else current.bookmarkIds = current.bookmarkIds.filter(id => id !== d.id);
    }
    if (action === 'bookmarkImport') current.bookmarkIds = [...new Set([...current.bookmarkIds,...(d.ids as string[]).filter(id => allowed.has(id))])].slice(0,500);
    if (action === 'profileSet') current.profile = { ...current.profile, ...d.patch as Partial<IslandProfile> };
    if (action === 'visitCity' && !current.visits.some(v => v.cityId === d.cityId)) current.visits.push({ cityId: String(d.cityId), visitedAt: now });
    if (action === 'keepWish') {
      const idea = all.find(i => i.id === d.id);
      assert(idea?.owner === scope && idea.status === 'approved' && idea.progress === 'realized', '只能纪念自己已公开且已实现的愿望', 403);
      if (!current.savedWishes.some(v => v.id === d.id)) current.savedWishes.push({ id: String(d.id), createdAt: now });
    }
    if (previous !== JSON.stringify(current)) {
      current.revision += 1;
      store.db().prepare('INSERT INTO journeys(scope,payload) VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET payload=excluded.payload').run(scope,JSON.stringify(current));
    }
    return view(scope,current);
  });
}
