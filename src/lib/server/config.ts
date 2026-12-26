import { AppError } from './common';
export function mode(): 'demo' | 'live' | 'maintenance' {
  if (process.env.APP_MODE === 'live') return process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SECRET_KEY && (process.env.RATE_LIMIT_SECRET?.length ?? 0) >= 32 && process.env.APP_ORIGIN ? 'live' : 'maintenance';
  if (process.env.APP_MODE === 'demo') return 'demo';
  return process.env.NODE_ENV === 'production' ? 'maintenance' : 'demo';
}
export function authEmailAvailable() { return mode() === 'live' && process.env.AUTH_EMAIL_ENABLED === 'true'; }
export function mailAvailable() { return mode() === 'live' && !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM && (process.env.MAIL_WORKER_SECRET?.length ?? 0) >= 32); }
export function requireLive() { if (mode() !== 'live') throw new AppError('真实服务配置尚未完成，目前无法执行此操作', 503); }
