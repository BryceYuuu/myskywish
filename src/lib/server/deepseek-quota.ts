import 'server-only';
import { closeSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { deepseekConfig } from './deepseek-config';

type Config = ReturnType<typeof deepseekConfig>;
type Ledger = { date: string; day: number; month: number };
const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;

// One shared directory per installation. Provision the initial ledger explicitly.
// Missing state, corruption, backwards time and concurrent writers all fail closed.
function load(config: Config) {
  const file = join(config.dir, 'deepseek.json');
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.size > 512) throw new Error('Invalid ledger');
  const value: Ledger = JSON.parse(readFileSync(file, 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  if (typeof value.date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value.date) ||
    new Date(value.date).toISOString().slice(0, 10) !== value.date || value.date > today ||
    !valid(value.day) || !valid(value.month) || value.day > value.month) throw new Error('Invalid ledger');
  const day = value.date === today ? value.day : 0;
  const month = value.date.slice(0, 7) === today.slice(0, 7) ? value.month : 0;
  const state = month >= config.monthLimit ? 'month' : day >= config.dayLimit ? 'day' : 'ready';
  return { file, state, day, month, date: today } as const;
}

export function deepseekUsage(config: Config) {
  try {
    const { state, day, month } = load(config);
    return { state, day, month };
  } catch { return { state: 'unavailable' } as const; }
}

// Exclusive create coordinates workers. Commit the reservation before any HTTP
// request, including timeouts and refusals. Never retry or refund an attempt.
export function reserveDeepseek(config: Config) {
  const tmp = join(config.dir, 'deepseek.json.pending');
  let acquired = false;
  try {
    const fd = openSync(tmp, 'wx', 0o600);
    acquired = true;
    try {
      const { state, day, month, date } = load(config);
      if (state !== 'ready') return state;
      writeFileSync(fd, JSON.stringify({ date, day: day + 1, month: month + 1 }));
      fsyncSync(fd);
    } finally { closeSync(fd); }
    renameSync(tmp, join(config.dir, 'deepseek.json'));
    acquired = false;
    const dirFd = openSync(config.dir, 'r');
    try { fsyncSync(dirFd); } finally { closeSync(dirFd); }
    return 'ready';
  } catch { return 'unavailable'; }
  finally { if (acquired) { try { unlinkSync(tmp); } catch { /* Leave closed on failure. */ } } }
}
