import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Level = 0|70|85|95|100;
export type QuotaState = { level: Level; resources: Record<string,number>; updatedAt: string|null };
type Counters = {
  date: string; day: number; month: number;
  sampled?: number; bytes?: number; users?: number;
  warned?: Level;
};
const valid = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) >= 0;
const today = () => new Date().toISOString().slice(0,10);
function location() {
  const dir = process.env.MYSKYWISH_QUOTA_DIR;
  return dir ? join(dir,'usage.json') : null;
}

// One Node server, no awaits between loading, reserving and writing. Atomic
// rename shares counters between route bundles and across service restarts.
function load(file: string): Counters {
  const value: Counters = JSON.parse(readFileSync(file,'utf8'));
  if (!/^\d{4}-\d\d-\d\d$/.test(value.date) || !valid(value.day) || !valid(value.month) || value.date > today()) {
    throw new Error('Invalid counters');
  }
  if (value.date !== today()) {
    value.day = 0;
    if (value.date.slice(0,7) !== today().slice(0,7)) value.month = 0;
    value.date = today();
    value.warned = 0;
  }
  return value;
}
// Leave room for the independent system monitor, even if provider usage
// headers are delayed. Never assume a failed attempt didn't consume quota.
const appDaily = 98;
const appMonthly = 2988;
function snapshot(c: Counters): QuotaState {
  const resources: Record<string,number> = {
    emailDaily: c.day, emailMonthly: c.month / 30,
  };
  // Local operating thresholds, not provider invoice figures.
  if (valid(c.bytes)) resources.database = c.bytes / 80_000_000;
  if (valid(c.users)) resources.activeUsers = c.users / 1000;
  const max = c.day >= appDaily || c.month >= appMonthly ? 100 : Math.max(...Object.values(resources));
  return {resources,level:max>=100?100:max>=95?95:max>=85?85:max>=70?70:0,
    updatedAt:valid(c.sampled) ? new Date(c.sampled).toISOString() : null};
}
function save(file: string, c: Counters) {
  const {level} = snapshot(c);
  const alert = level > (c.warned ?? 0);
  c.warned = level;
  const temp = file + '.' + process.pid;
  writeFileSync(temp,JSON.stringify(c),{mode:0o600});
  renameSync(temp,file);
  if (alert) console.warn('[quota] threshold reached',level);
}
export function getQuotaState(): QuotaState {
  const file = location();
  if (file) {
    try { return snapshot(load(file)); } catch { /* report missing to operators */ }
  }
  return {level:0,resources:{},updatedAt:null};
}

export async function refreshQuota(sample: () => PromiseLike<{data: unknown; error: unknown}>) {
  const file = location();
  if (!file) return;
  try {
    const check = load(file);
    if (check.sampled && Date.now() - check.sampled < 4*60_000) return;
    const {data,error} = await sample();
    const stats = data as {bytes?: number; users?: number}|null;
    if (error || !stats || !valid(stats.bytes) || !valid(stats.users)) throw new Error();
    // OTP calls could complete during the database request.
    save(file,{...load(file),sampled:Date.now(),bytes:stats.bytes,users:stats.users});
  } catch { console.warn('[quota] sample unavailable'); }
}

export function noticeAllowed() {
  const file = location();
  if (!file) return true;
  try {
    const c = load(file);
    return c.day < 85 && c.month < 2550;
  } catch { return false; }
}

// Reserve before calling Auth or Resend. Failed attempts count conservatively.
// Leave the final 15% for recovery. Fail closed on an unreadable ledger.
export function recordEmailAttempt(type:'recover'|'link'|'notice') {
  const file = location();
  if (!file) return true;
  try {
    const c = load(file);
    const recovery = type === 'recover';
    if (c.day >= (recovery ? appDaily : 85) || c.month >= (recovery ? appMonthly : 2550)) return false;
    c.day++; c.month++;
    save(file,c);
    return true;
  } catch { return false; }
}

export function observeResend(headers: Headers) {
  const file = location();
  if (!file) return;
  try {
    const c = load(file);
    for (const [field,name] of [['day','daily'],['month','monthly']] as const) {
      const value = headers.get('x-resend-' + name + '-quota');
      if (value && /^\d{1,9}$/.test(value)) c[field] = Math.max(c[field], Number(value));
    }
    save(file,c);
  } catch { console.warn('[quota] provider counters unavailable'); }
}
