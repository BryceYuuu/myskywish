import 'server-only';
import { isAbsolute } from 'node:path';

function limit(value: string | undefined, maximum: number) {
  const raw = value?.trim() ?? '';
  return /^[1-9]\d{0,5}$/.test(raw) && Number(raw) <= maximum ? Number(raw) : 0;
}

// Only use on the server. Never return this object from a route.
export function deepseekConfig(env: Readonly<Record<string, string | undefined>> = process.env) {
  const key = env.DEEPSEEK_API_KEY?.trim() || '';
  const model = env.DEEPSEEK_MODERATION_MODEL?.trim() || 'deepseek-flash';
  const validKey = /^sk-(?!proj-|svcacct-)[a-zA-Z0-9_-]{20,500}$/.test(key);
  const validModel = model === 'deepseek-flash';
  const dayLimit = limit(env.DEEPSEEK_DAILY_LIMIT, 10_000);
  const monthLimit = limit(env.DEEPSEEK_MONTHLY_LIMIT, 100_000);
  const dir = env.MYSKYWISH_QUOTA_DIR?.trim() || '';
  const validQuota = !!dayLimit && !!monthLimit && isAbsolute(dir);
  return { key, model, validKey, validModel, dayLimit, monthLimit, dir, validQuota,
    configured: validKey && validModel && validQuota };
}
