import { assertDemoActorActive } from './operations-guard';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DEMO_DAILY_BASELINE, SEED_IDEAS } from '../seed';
import { normalizeLanternColor } from '../lantern-colors';
import type { Idea, OwnIdea, ReactionCounts, ReactionState, SessionInfo } from '../types';
import { AppError, assert, chosenCity, filteredIdeas, filteredResult, idempotencyKey, inputFields, makeId, publicationInput, ownDTO, publicDTO, textInput, validateInput, validProgress } from './common';
import { dailyRanking, shanghaiDay } from './ranking';
import { automaticallyApproved } from './community';
import type { MachineReview } from '../community-types';

type RecordIdea = OwnIdea & { owner: string; repliesEnabled?: boolean; machineReview?: MachineReview };
let database: DatabaseSync | undefined;
function db() {
  if (database) return database;
  const file = process.env.DEMO_DB_PATH || join(process.cwd(), '.data', 'demo.sqlite');
  mkdirSync(dirname(file), { recursive: true });
  database = new DatabaseSync(file);
  database.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, admin INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ideas(scope TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(scope,id));
    CREATE TABLE IF NOT EXISTS reactions(scope TEXT NOT NULL, idea TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('support','same_need')), PRIMARY KEY(scope,idea,kind));
    CREATE TABLE IF NOT EXISTS submissions(scope TEXT NOT NULL, action TEXT NOT NULL, key TEXT NOT NULL, target TEXT NOT NULL, PRIMARY KEY(scope,action,key));
    CREATE TABLE IF NOT EXISTS reports(scope TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(scope,id));
    CREATE TABLE IF NOT EXISTS audits(id TEXT PRIMARY KEY, scope TEXT NOT NULL, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rates(key TEXT NOT NULL, bucket INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(key,bucket));
    -- The demo stores each wish as JSON. Enforce the body bound on both new and existing stores
    -- without rewriting saved wishes, sessions or moderation records.
    CREATE TRIGGER IF NOT EXISTS ideas_body_insert BEFORE INSERT ON ideas
    WHEN json_type(NEW.payload,'$.body') IS NOT 'text' OR length(json_extract(NEW.payload,'$.body')) NOT BETWEEN 5 AND 1000
    BEGIN SELECT RAISE(ABORT,'正文请填写 5–1000 个字符'); END;
    CREATE TRIGGER IF NOT EXISTS ideas_body_update BEFORE UPDATE OF payload ON ideas
    WHEN json_type(NEW.payload,'$.body') IS NOT 'text' OR length(json_extract(NEW.payload,'$.body')) NOT BETWEEN 5 AND 1000
    BEGIN SELECT RAISE(ABORT,'正文请填写 5–1000 个字符'); END;
    -- Legacy JSON without a color stays intact and reads as amber. New explicit values are bounded.
    DROP TRIGGER IF EXISTS ideas_color_insert;
    DROP TRIGGER IF EXISTS ideas_color_update;
    CREATE TRIGGER ideas_color_insert BEFORE INSERT ON ideas
    WHEN json_type(NEW.payload,'$.lanternColor') IS NOT NULL AND
      (json_type(NEW.payload,'$.lanternColor') IS NOT 'text' OR json_extract(NEW.payload,'$.lanternColor') NOT IN ('amber','rose','sage','mist','lilac','christmas'))
    BEGIN SELECT RAISE(ABORT,'请选择有效的灯笼颜色'); END;
    CREATE TRIGGER ideas_color_update BEFORE UPDATE OF payload ON ideas
    WHEN json_type(NEW.payload,'$.lanternColor') IS NOT NULL AND
      (json_type(NEW.payload,'$.lanternColor') IS NOT 'text' OR json_extract(NEW.payload,'$.lanternColor') NOT IN ('amber','rose','sage','mist','lilac','christmas'))
    BEGIN SELECT RAISE(ABORT,'请选择有效的灯笼颜色'); END;`);
  // Upgrade the old CHECK constraint without resetting any sessions, content or votes.
  // Legacy votes have no reliable activation date, so NULL preserves their totals but excludes them from today.
  database.exec('BEGIN IMMEDIATE');
  try {
    const columns = database.prepare('PRAGMA table_info(reactions)').all() as { name: string }[];
    if (!columns.some(column => column.name === 'activated_at')) {
      database.exec(`ALTER TABLE reactions RENAME TO reactions_before_daily;
        CREATE TABLE reactions(scope TEXT NOT NULL, idea TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('support','same_need','dislike')), activated_at TEXT, PRIMARY KEY(scope,idea,kind));
        INSERT INTO reactions(scope,idea,kind,activated_at) SELECT scope,idea,kind,NULL FROM reactions_before_daily;
        DROP TABLE reactions_before_daily;`);
    }
    database.exec(`CREATE UNIQUE INDEX IF NOT EXISTS reactions_opinion_unique ON reactions(scope,idea) WHERE kind IN ('support','dislike');
      CREATE INDEX IF NOT EXISTS reactions_daily_scope ON reactions(scope,activated_at,idea) WHERE activated_at IS NOT NULL;
      COMMIT;`);
  } catch (error) { database.exec('ROLLBACK'); database.close(); database = undefined; throw error; }
  return database;
}
function atomic<T>(fn: () => T): T { db().exec('BEGIN IMMEDIATE'); try { const result = fn(); db().exec('COMMIT'); return result; } catch (error) { db().exec('ROLLBACK'); throw error; } }
export function demoRate(key: string, limit: number, seconds = 3600) {
  const bucket = Math.floor(Date.now() / (seconds * 1000));
  const row = db().prepare('INSERT INTO rates(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key,bucket) DO UPDATE SET count=count+1 RETURNING count').get(key, bucket) as { count: number };
  assert(row.count <= limit, '操作太频繁，请稍后再试', 429);
}
function signedIn(scope: string) { return !!db().prepare('SELECT id FROM sessions WHERE id=?').get(scope); }
function admin(scope: string) { return process.env.NODE_ENV !== 'production' && !!(db().prepare('SELECT admin FROM sessions WHERE id=?').get(scope) as { admin?: number } | undefined)?.admin; }
function identify(scope: string) {
  db().prepare('INSERT OR IGNORE INTO sessions(id,created_at) VALUES(?,?)').run(scope, new Date().toISOString());
}
function save(scope: string, idea: RecordIdea) { const previous=all(scope).find(v=>v.id===idea.id); idea.revision=previous ? (previous.revision??1) + Number(previous.body!==idea.body||previous.status!==idea.status) : idea.revision??1; db().prepare('INSERT INTO ideas(scope,id,payload) VALUES(?,?,?) ON CONFLICT(scope,id) DO UPDATE SET payload=excluded.payload').run(scope, idea.id, JSON.stringify(idea)); }
function all(scope: string): RecordIdea[] {
  const overrides = (db().prepare('SELECT payload FROM ideas WHERE scope=?').all(scope) as { payload: string }[]).map(v => JSON.parse(v.payload) as RecordIdea);
  return [...SEED_IDEAS.filter(s => !overrides.some(v => v.id === s.id)).map(v => ({ ...v, status: 'approved' as const, createdAt: v.publishedAt!, owner: 'example' })), ...overrides];
}
function lookup(scope: string, id: unknown) { assert(typeof id === 'string', '无效的内容编号'); const value = all(scope).find(v => v.id === id); assert(value, '内容不存在或已停止公开', 404); return value; }
function counts(scope: string, v: RecordIdea): RecordIdea {
  const reactions = reactionState(scope, v.id);
  return { ...v, supports: v.supports + Number(reactions.support), sameNeeds: v.sameNeeds + Number(reactions.same_need), dislikes: (v.dislikes || 0) + Number(reactions.dislike) };
}
function reactionState(scope: string, id: string): ReactionState {
  const rows = db().prepare('SELECT kind FROM reactions WHERE scope=? AND idea=?').all(scope, id) as { kind: string }[];
  return { support: rows.some(v => v.kind === 'support'), same_need: rows.some(v => v.kind === 'same_need'), dislike: rows.some(v => v.kind === 'dislike') };
}
function ranking(scope: string) {
  const now = new Date(), day = shanghaiDay(now);
  const rows = db().prepare('SELECT idea,kind,count(*) AS count FROM reactions WHERE scope=? AND activated_at>=? AND activated_at<? GROUP BY idea,kind').all(scope, day.startsAt, day.endsAt) as { idea: string; kind: string; count: number }[];
  const current: Record<string, ReactionCounts> = {};
  for (const row of rows) {
    current[row.idea] ??= { supports: 0, sameNeeds: 0, dislikes: 0 };
    const field = row.kind === 'support' ? 'supports' : row.kind === 'same_need' ? 'sameNeeds' : 'dislikes';
    current[row.idea][field] = Number(row.count);
  }
  return dailyRanking(all(scope).filter(idea => idea.status === 'approved').map(idea => publicDTO(counts(scope, idea))), current, now, DEMO_DAILY_BASELINE);
}
export function demoSession(scope: string): SessionInfo { return { mode: 'demo', authenticated: signedIn(scope), emailVerified: false, admin: admin(scope), demoAdminAvailable: process.env.NODE_ENV !== 'production', authEmailAvailable: false, mailAvailable: false }; }
export function demoHandle(scope: string, action: string, d: Record<string, unknown>, request?: Request, machineReview?: MachineReview): unknown {
  if (action === 'contact' || action === 'contactPreference' && d.enabled !== false || action === 'moderate' && d.target === 'contact') throw new AppError('邮箱转交渠道已停用，请使用站内回应', 410);
  if (action === 'session') return demoSession(scope);
  if (action === 'list') {
    const cityId = chosenCity({ locationId: d.cityId });
    assert(d.cityId === undefined || cityId, '请选择有效的城市');
    const source = all(scope).filter(v => v.status === 'approved' &&
      (!cityId || (v.location?.level === 'city' && v.location.id === cityId))).map(v => publicDTO(counts(scope, v)));
    if (cityId && d.mapFormat === 1) return { mapFormat: 1, ideas: filteredIdeas(source, d.filters) };
    return filteredResult(source, d.filters);
  }
  if (action === 'ranking') return ranking(scope);
  if (action === 'detail') { const v = lookup(scope, d.id); assert(v.status === 'approved', '内容不存在或已停止公开', 404); return publicDTO(counts(scope, v)); }
  if (action === 'mine') return all(scope).filter(v => v.owner === scope).map(v => ownDTO(counts(scope, v))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (action === 'contacts') return [];
  if (action === 'reactions') { const v = lookup(scope, d.id); assert(v.status === 'approved', '内容不存在或已停止公开', 404); return reactionState(scope, v.id); }
  if (action === 'admin') { assert(admin(scope), '需要管理员身份', 403); return { ideas: all(scope).map(ownDTO), contacts: [], reports: (db().prepare('SELECT payload FROM reports WHERE scope=?').all(scope) as { payload: string }[]).map(v => JSON.parse(v.payload)) }; }
  if (['email', 'verify'].includes(action)) throw new AppError('演示模式不验证真实邮箱，也不会发送邮件；请配置真实服务后使用', 503);
  if (action === 'demoAdmin') { assertDemoActorActive(scope); assert(process.env.NODE_ENV !== 'production', '生产环境不提供演示管理员入口', 403); identify(scope); db().prepare('UPDATE sessions SET admin=1 WHERE id=?').run(scope); return {}; }
  assertDemoActorActive(scope);
  demoRate(`${scope}:${action}`, action === 'publish' ? 20 : action === 'report' ? 20 : 180);
  identify(scope);
  return atomic(() => {
    if (action === 'publish') {
      const key = idempotencyKey(d.idempotencyKey);
      const previous = db().prepare('SELECT target FROM submissions WHERE scope=? AND action=? AND key=?').get(scope, action, key) as { target: string } | undefined;
      if (previous) return ownDTO(lookup(scope, previous.target));
      const input = publicationInput(d.input, request);
      assert(!(input as { emailNotifications?: boolean }).emailNotifications, '演示模式不发送邮件通知', 503);
      const v: RecordIdea = { ...inputFields(input), id: makeId(), owner: scope, progress: 'seeking', status: 'pending', createdAt: new Date().toISOString(), publishedAt: null, supports: 0, sameNeeds: 0, dislikes: 0, example: false };
      v.machineReview = machineReview;
      if (automaticallyApproved(machineReview)) { v.status = 'approved'; v.publishedAt = new Date().toISOString(); }
      save(scope, v); db().prepare('INSERT INTO submissions VALUES(?,?,?,?)').run(scope, action, key, v.id); return ownDTO(v);
    }
    if (['edit', 'withdraw', 'progress', 'contactPreference'].includes(action)) {
      const v = lookup(scope, d.id); assert(v.owner === scope, '只能管理自己的灯', 403);
      if (action === 'edit') {
        const rawInput = d.input as Record<string, unknown> | undefined;
        const hasNickname = Boolean(rawInput && Object.hasOwn(rawInput, 'nickname') && rawInput.nickname !== undefined);
        const input = validateInput(d.input);
        assert(!(input as { emailNotifications?: boolean }).emailNotifications, '演示模式不发送邮件通知', 503);
        Object.assign(v, inputFields(input), {
          lanternColor: input.lanternColor ?? normalizeLanternColor(v.lanternColor),
          location: v.location, nickname: hasNickname ? input.nickname : v.nickname,
          status: 'pending', rejectionReason: undefined, machineReview,
        });
        if (automaticallyApproved(machineReview)) { v.status = 'approved'; v.publishedAt ||= new Date().toISOString(); }
      }
      if (action === 'withdraw') { v.status = 'withdrawn'; v.acceptsContact = false; }
      if (action === 'progress') v.progress = validProgress(d.progress) as Idea['progress'];
      if (action === 'contactPreference') { assert(typeof d.enabled === 'boolean', '联系偏好格式不正确'); assert(!d.enabled, '演示模式不提供邮件联系', 503); v.acceptsContact = false; }
      save(scope, v); return action === 'edit' ? ownDTO(v) : {};
    }
    if (action === 'react') {
      const v = lookup(scope, d.id); assert(v.status === 'approved', '内容已停止公开', 404);
      assert(d.kind === 'support' || d.kind === 'same_need' || d.kind === 'dislike', '无效的互动类型'); assert(d.kind !== 'same_need' || v.type === 'need', '只有需求内容支持「我也有这个需求」'); assert(typeof d.active === 'boolean', '互动状态格式不正确');
      if (d.active) {
        if (d.kind === 'support' || d.kind === 'dislike') db().prepare('DELETE FROM reactions WHERE scope=? AND idea=? AND kind=?').run(scope, v.id, d.kind === 'support' ? 'dislike' : 'support');
        db().prepare('INSERT OR IGNORE INTO reactions(scope,idea,kind,activated_at) VALUES(?,?,?,?)').run(scope, v.id, d.kind, new Date().toISOString());
      }
      else db().prepare('DELETE FROM reactions WHERE scope=? AND idea=? AND kind=?').run(scope, v.id, d.kind);
      const result = counts(scope, v); return { supports: result.supports, sameNeeds: result.sameNeeds, dislikes: result.dislikes, reactions: reactionState(scope, v.id) };
    }
    if (action === 'report') { const v = lookup(scope, d.id); assert(v.status === 'approved', '内容已停止公开', 404); const report = { id: makeId(), ideaId: v.id, ideaTitle: v.title, reason: textInput(d.reason, 5, 500, '举报原因'), status: 'pending', createdAt: new Date().toISOString() }; db().prepare('INSERT INTO reports VALUES(?,?,?)').run(scope, report.id, JSON.stringify(report)); return {}; }
    if (action === 'moderate') {
      assert(admin(scope), '需要管理员身份', 403); const reason = textInput(d.reason ?? '', 0, 500, '审核原因');
      if (d.target === 'idea') { const v = lookup(scope, d.id); assert(d.expectedRevision === (v.revision??1), '内容已更新，请重新加载审核队列', 409); assert(['approve', 'reject', 'remove'].includes(String(d.decision)), '审核操作无效'); assert(v.status !== 'withdrawn', '已撤回内容不能由管理员重新公开'); v.status = d.decision === 'approve' ? 'approved' : d.decision === 'reject' ? 'rejected' : 'removed'; if (v.status === 'approved') v.publishedAt ||= new Date().toISOString(); v.rejectionReason = reason || undefined; save(scope, v); }
      else if (d.target === 'report') { assert(d.decision === 'resolve', '举报只支持标记已处理'); const row = db().prepare('SELECT payload FROM reports WHERE scope=? AND id=?').get(scope, String(d.id)) as { payload: string } | undefined; assert(row, '举报不存在', 404); const report = { ...JSON.parse(row.payload), status: 'resolved' }; db().prepare('UPDATE reports SET payload=? WHERE scope=? AND id=?').run(JSON.stringify(report), scope, String(d.id)); }
      else throw new AppError('演示模式没有真实联系申请');
      db().prepare('INSERT INTO audits VALUES(?,?,?)').run(makeId(), scope, JSON.stringify({ ...d, actor: scope, createdAt: new Date().toISOString() })); return {};
    }
    throw new AppError('未知操作', 404);
  });
}

// Server-only adapters share the same durable store and transaction, never a second demo database.
export const demoStore = { db, atomic, admin, identify, save, all, lookup, signedIn };
