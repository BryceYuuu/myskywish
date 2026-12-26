const NICKNAME_KEY = 'inspiration-planet:nickname:v1';
export const DEFAULT_NICKNAME = '一位点灯的人';
export const MAX_NICKNAME_LENGTH = 24;

export function readSavedNickname(): string {
  try {
    const raw = localStorage.getItem(NICKNAME_KEY);
    return typeof raw === 'string' ? raw.trim().slice(0, MAX_NICKNAME_LENGTH) : '';
  } catch {
    return '';
  }
}

export function writeSavedNickname(value: string) {
  try {
    const clean = value.trim().slice(0, MAX_NICKNAME_LENGTH);
    if (clean) localStorage.setItem(NICKNAME_KEY, clean);
    else localStorage.removeItem(NICKNAME_KEY);
  } catch { /* Storage may be disabled; submitting still works. */ }
}
