import { groupMapIdeas } from '../map-result';
import { randomUUID } from 'node:crypto';
import { LOCATIONS } from '../locations';
import { inferTag } from '../infer-tag';
import { LANTERN_COLOR_IDS, normalizeLanternColor } from '../lantern-colors';
import { resolvePlacement } from './placement';
import { DEFAULT_FILTERS, INTENTS, PROGRESS, TAGS, TYPES } from '../types';
import type { Filters, Idea, IdeaInput, OwnIdea, PublicResult } from '../types';

export class AppError extends Error { constructor(message: string, public status = 400) { super(message); } }
export function assert(condition: unknown, message: string, status = 400): asserts condition { if (!condition) throw new AppError(message, status); }
export const charCount = (value: string) => Array.from(value).length;
export function textInput(value: unknown, min: number, max: number, label: string): string {
  assert(typeof value === 'string', `${label}格式不正确`);
  const text = value.trim();
  assert(charCount(text) >= min && charCount(text) <= max, `${label}请填写 ${min}–${max} 个字符`);
  assert(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text), `${label}含有无效字符`);
  return text;
}
export const DEFAULT_NICKNAME = '一位点灯的人';
export const MAX_NICKNAME_LENGTH = 24;
export function optionalNickname(value: unknown): string {
  if (value === undefined || value === null) return DEFAULT_NICKNAME;
  assert(typeof value === 'string', '昵称格式不正确');
  const text = value.trim();
  if (!text) return DEFAULT_NICKNAME;
  assert(charCount(text) <= MAX_NICKNAME_LENGTH, `昵称最多填写 ${MAX_NICKNAME_LENGTH} 个字符`);
  assert(!/[\u0000-\u001f\u007f]/u.test(text), '昵称含有无效字符');
  return text;
}
export function validateInput(value: unknown): IdeaInput {
  assert(value && typeof value === 'object', '请填写想法');
  const v = value as Record<string, unknown>;
  assert(typeof v.type === 'string' && Object.hasOwn(TYPES, v.type), '请选择内容类型');
  if (v.lanternColor !== undefined) assert(typeof v.lanternColor === 'string' && (LANTERN_COLOR_IDS as readonly string[]).includes(v.lanternColor), '请选择有效的灯笼颜色');
  const body = textInput(v.body, 5, 1000, '正文');
  const title = Array.from(body).slice(0, 28).join('');
  const nickname = optionalNickname(v.nickname);
  const tags = v.tags === undefined || Array.isArray(v.tags) && v.tags.length === 0 ? [inferTag(body)] : v.tags;
  assert(Array.isArray(tags) && tags.length <= 3 && tags.every(t => typeof t === 'string' && TAGS.includes(t as typeof TAGS[number])), '最多选择 3 个有效领域');
  assert(tags.length === new Set(tags).size, '领域标签不能重复');
  assert(typeof v.intent === 'string' && INTENTS.includes(v.intent as typeof INTENTS[number]), '请选择有效的回应方式');
  if (v.emailNotifications !== undefined) assert(typeof v.emailNotifications === 'boolean', '通知偏好格式不正确');
  assert(v.consent === true, '请先同意社区规则与公开发布授权');
  return { ...(v.lanternColor !== undefined ? { lanternColor: normalizeLanternColor(v.lanternColor) } : {}), type: v.type as IdeaInput['type'], body, title, nickname, tags: tags as string[], locationId: undefined, intent: v.intent, acceptsContact: false, consent: true, ...(typeof v.emailNotifications === 'boolean' ? { emailNotifications: v.emailNotifications } : {}) };
}
/**
 * A wish may name its city from the fixed city list (only the city is recorded, never a finer position).
 * Without a choice the server falls back to network-region placement, as before.
 */
export function chosenCity(value: unknown): string | undefined {
  const v = value && typeof value === 'object' ? (value as Record<string, unknown>).locationId : undefined;
  if (v === undefined || v === null || v === '') return undefined;
  assert(typeof v === 'string' && LOCATIONS.some(place => place.id === v && place.level === 'city'), '请选择有效的城市');
  return v;
}
export function publicationInput(value: unknown, request?: Request): IdeaInput {
  return { ...validateInput(value), locationId: chosenCity(value) ?? resolvePlacement(request).location?.id };
}
export function inputFields(v: IdeaInput) {
  return { lanternColor: normalizeLanternColor(v.lanternColor), type: v.type, body: v.body, title: Array.from(v.body).slice(0, 28).join(''), nickname: optionalNickname(v.nickname), tags: v.tags, location: LOCATIONS.find(p => p.id === v.locationId) ?? null, intent: v.intent, acceptsContact: v.acceptsContact };
}
// This whitelist is the shared public boundary. Never spread a database record into a public response.
export function publicDTO(v: Idea): Idea {
  return { lanternColor: normalizeLanternColor(v.lanternColor), id: v.id, type: v.type, title: v.title, body: v.body, nickname: v.nickname, tags: v.tags, location: v.location, intent: v.intent, progress: v.progress, publishedAt: v.publishedAt, supports: Number(v.supports || 0), sameNeeds: Number(v.sameNeeds || 0), dislikes: Number(v.dislikes || 0), acceptsContact: false, example: !!v.example };
}
export function ownDTO(v: OwnIdea): OwnIdea { return { ...publicDTO(v), status: v.status, revision: v.revision ?? 1, createdAt: v.createdAt, ...(v.rejectionReason ? { rejectionReason: v.rejectionReason } : {}) }; }
export function filteredIdeas(source: Idea[], value: unknown): Idea[] {
  const f: Filters = { ...DEFAULT_FILTERS, ...(value && typeof value === 'object' ? value : {}) };
  const q = String(f.q).trim().toLocaleLowerCase().slice(0, 200);
  const cutoff = Date.now() - 30 * 86400000;
  const ideas = source.filter(v => (f.sort !== 'waiting' || v.progress === 'seeking') && (!q || `${v.title} ${v.body} ${v.nickname}`.toLocaleLowerCase().includes(q)) && (!f.type || v.type === f.type) && (!f.tag || v.tags.includes(f.tag)) && (!f.country || v.location?.country === f.country) && (f.time !== '30' && f.time !== '30d' || v.publishedAt && Date.parse(v.publishedAt) >= cutoff) && (!f.contact || f.contact === 'all' || (f.contact === 'true' || f.contact === 'yes') && v.acceptsContact) && (!f.progress || v.progress === f.progress));
  if (f.sort === 'waiting') ideas.sort((a, b) => Number(b.progress === 'seeking') - Number(a.progress === 'seeking') || a.supports + a.sameNeeds - b.supports - b.sameNeeds);
  else if (f.sort === 'random') ideas.sort((a, b) => stableHash(a.id) - stableHash(b.id));
  else ideas.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  return ideas;
}

export function filteredResult(source: Idea[], value: unknown): PublicResult {
  return groupMapIdeas(filteredIdeas(source, value));
}
function stableHash(s: string) { let h = 0; for (const c of `${new Date().toISOString().slice(0, 10)}${s}`) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; }
export function validProgress(v: unknown) { assert(typeof v === 'string' && Object.hasOwn(PROGRESS, v), '无效的进展状态'); return v; }
export function idempotencyKey(v: unknown) { assert(typeof v === 'string' && /^[a-zA-Z0-9_-]{8,100}$/.test(v), '提交标识无效，请刷新后重试'); return v; }
export const makeId = () => randomUUID();
