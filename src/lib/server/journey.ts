import { AMBIENT_SOUNDS } from '../ambient-sounds';
import { CITY_SCENES } from '../city-scenes';
import { DEFAULT_ISLAND_PROFILE, type Journey } from '../journey-types';
import { assert } from './common';

export const JOURNEY_READS = ['journey'];
export const JOURNEY_WRITES = ['bookmarkSet', 'bookmarkImport', 'profileSet', 'visitCity', 'keepWish', 'encounter'];
export const journeyAction = (action: string) => JOURNEY_READS.includes(action) || JOURNEY_WRITES.includes(action);
export const emptyJourney = (): Journey => ({ identityKey: null, revision: 0, bookmarkIds: [], profile: { ...DEFAULT_ISLAND_PROFILE }, visits: [], keepsakes: [] });
export const journeyCities = Object.entries(CITY_SCENES).map(([cityId, scene]) => ({ cityId, sceneId: scene.id }));
const validId = (v: unknown) => typeof v === 'string' && /^[a-zA-Z0-9-]{1,128}$/.test(v);
export function validateJourney(action: string, input: Record<string, unknown>): Record<string, unknown> {
  // Copy only explicit parameters. In particular actor, ownership, timestamps and revision are never client-controlled.
  if (action === 'journey') return {};
  if (action === 'bookmarkSet' || action === 'keepWish') {
    assert(validId(input.id), '内容编号无效');
    if (action === 'bookmarkSet') assert(typeof input.active === 'boolean', '收藏状态格式不正确');
    return { id: input.id, ...(action === 'bookmarkSet' ? { active: input.active } : {}) };
  }
  if (action === 'bookmarkImport' || action === 'encounter') {
    const name = action === 'bookmarkImport' ? 'ids' : 'excludeIds';
    const ids = input[name] ?? [];
    assert(Array.isArray(ids) && ids.length <= 200 && ids.every(validId), '内容列表无效或过长');
    if (action === 'encounter') assert(typeof input.locale === 'string' && ['zh-CN', 'zh-TW', 'en', 'ja'].includes(input.locale), '语言选项无效');
    return { [name]: [...new Set(ids)], ...(action === 'encounter' ? { locale: input.locale } : {}) };
  }
  if (action === 'visitCity') {
    assert(typeof input.cityId === 'string' && journeyCities.some(c => c.cityId === input.cityId), '城市暂未开放', 404);
    return { cityId: input.cityId };
  }
  assert(action === 'profileSet', '未知操作');
  assert(input.patch && typeof input.patch === 'object' && !Array.isArray(input.patch), '云岛设置无效');
  const patch = input.patch as Record<string, unknown>;
  assert(Object.keys(patch).length > 0 && Object.keys(patch).every(k => ['sceneId', 'soundId', 'ornament'].includes(k)), '云岛设置无效');
  if ('sceneId' in patch) assert(journeyCities.some(c => c.sceneId === patch.sceneId), '城市暂未开放');
  if ('soundId' in patch) assert(patch.soundId === 'silent' || AMBIENT_SOUNDS.some(s => s.id === patch.soundId), '声音选项无效');
  if ('ornament' in patch) assert(typeof patch.ornament === 'string' && ['none', 'stars', 'moon', 'snow'].includes(patch.ornament), '装饰选项无效');
  return { patch: { ...patch } };
}
/** Coarse script matching only; do not label an unmatched recommendation as a translated text. */
export function languageMatches(body: string, locale: string): boolean {
  if (locale === 'ja') return /[\u3040-\u30ff]/u.test(body);
  if (locale.startsWith('zh')) return /[\u3400-\u9fff]/u.test(body) && !/[\u3040-\u30ff]/u.test(body);
  return /[A-Za-z]/u.test(body) && !/[\u3400-\u9fff\u3040-\u30ff]/u.test(body);
}
