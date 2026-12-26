import 'server-only';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ServiceReadiness, ServiceReadinessId, ServiceReadinessItem } from '../service-readiness';
import { mode } from './config';
import { moderationEngine } from './moderation';
import { deepseekConfig } from './deepseek-config';

type Environment = Readonly<Record<string, string | undefined>>;
const databaseFields = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY'];

/** No network requests, SQL, Storage writes or credential output. */
export function expectedMigrationFiles(directory?: string): string[] {
  try {
    // Keep production tracing within migrations. The explicit override belongs
    // to isolated checks and must not pull the whole workspace into the bundle.
    const entries = directory
      ? readdirSync(/* turbopackIgnore: true */ directory, { withFileTypes: true })
      : readdirSync(join(process.cwd(), 'supabase', 'migrations'), { withFileTypes: true });
    return entries.filter(entry => entry.isFile() && /^\d{12,14}_[a-z0-9_]+\.sql$/i.test(entry.name)).map(entry => entry.name).sort();
  }
  catch { return []; }
}

function publicHttpsOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash && url.pathname === '/'
      && url.hostname.includes('.') && !['localhost', 'example.com', 'example.org'].includes(url.hostname)
      && !url.hostname.endsWith('.example.com') && !url.hostname.endsWith('.local') && !/^(?:127\.|0\.|10\.|192\.168\.|169\.254\.)/.test(url.hostname);
  } catch { return false; }
}

/** Pure calculation shared by the admin endpoint and explicit local CLI. */
export function evaluateServiceReadiness(env: Environment, migrations: string[], effectiveMode: ServiceReadiness['mode'], now = new Date()): ServiceReadiness {
  const value = (name: string) => env[name]?.trim() ?? '';
  const expectedMigrations = [...new Set(migrations.filter(name => /^\d{12,14}_[a-z0-9_]+\.sql$/i.test(name)))].sort();
  const item = (id: ServiceReadinessId, names: string[], issues: string[] = [], manual = false, delivery = false): ServiceReadinessItem => {
    const missing = names.filter(name => !value(name));
    return { id, status: missing.length || issues.length ? 'missing' : manual ? 'unverified' : 'configured', missing, issues, connectivity: 'unverified', ...(delivery ? { delivery: 'unverified' as const } : {}) };
  };
  const siteIssues: string[] = [];
  if (value('APP_MODE') !== 'live') siteIssues.push('正式模式尚未启用；请先完成服务配置，再切换 APP_MODE。');
  if (value('APP_ORIGIN') && !publicHttpsOrigin(value('APP_ORIGIN'))) siteIssues.push('正式访问地址须是有效的 HTTPS 根地址，不能含账号、路径、查询或本地占位地址。');
  const databaseIssues: string[] = [];
  if (value('SUPABASE_URL') && !publicHttpsOrigin(value('SUPABASE_URL'))) databaseIssues.push('Supabase 项目地址格式无效；托管项目使用 HTTPS 根地址。');
  const notificationIssues: string[] = [];
  if (value('MAIL_WORKER_SECRET') && value('MAIL_WORKER_SECRET').length < 32) notificationIssues.push('MAIL_WORKER_SECRET 至少需要 32 个字符。');
  if (value('MAIL_FROM') && !/^(?:[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+|[^<>\r\n]+<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>)$/.test(value('MAIL_FROM'))) notificationIssues.push('MAIL_FROM 需要有效的发件邮箱格式；域名验证仍须在 Resend 完成。');
  const moderationIssues: string[] = [];
  const provider = value('MODERATION_PROVIDER');
  const moderationFields = ['MODERATION_PROVIDER'];
  if (value('MODERATION_MODE') && !['enforce', 'shadow'].includes(value('MODERATION_MODE'))) moderationIssues.push('MODERATION_MODE 仅支持 enforce 或 shadow。');
  if (provider === 'openai') {
    moderationFields.push('OPENAI_API_KEY');
    if (!/^omni-moderation-(?:latest|\d{4}-\d{2}-\d{2})$/.test(value('OPENAI_MODERATION_MODEL') || 'omni-moderation-latest')) moderationIssues.push('机审模型名称不受当前适配器支持。');
  } else {
    moderationFields.push('DEEPSEEK_API_KEY', 'DEEPSEEK_DAILY_LIMIT', 'DEEPSEEK_MONTHLY_LIMIT', 'MYSKYWISH_QUOTA_DIR');
    if (provider !== 'deepseek') moderationIssues.push('外部机审尚未启用，所有内容仍需人工确认。');
    const config = deepseekConfig(env);
    if (value('DEEPSEEK_API_KEY') && !config.validKey) moderationIssues.push('请检查 DeepSeek 密钥格式，勿使用其他服务的密钥。');
    if (!config.validModel) moderationIssues.push('DeepSeek 机审仅支持 deepseek-flash。');
    if (value('DEEPSEEK_DAILY_LIMIT') && !config.dayLimit) moderationIssues.push('DEEPSEEK_DAILY_LIMIT 需填 1 到 10000 之间的整数。');
    if (value('DEEPSEEK_MONTHLY_LIMIT') && !config.monthLimit) moderationIssues.push('DEEPSEEK_MONTHLY_LIMIT 需填 1 到 100000 之间的整数。');
    if (config.dir && config.dayLimit && config.monthLimit && !config.validQuota) moderationIssues.push('MYSKYWISH_QUOTA_DIR 需填可持久保存调用计数的目录绝对路径。');
  }
  const services = [
    item('site', ['APP_MODE', 'APP_ORIGIN'], siteIssues),
    item('supabase', databaseFields, databaseIssues),
    item('auth-email', [...databaseFields, 'AUTH_EMAIL_ENABLED'], value('AUTH_EMAIL_ENABLED') === 'true' ? [] : ['邮箱验证码尚未启用；需先配置 SMTP、验证码模板并完成真实收信验证。'], false, true),
    item('turnstile', ['NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY']),
    item('notifications', ['RESEND_API_KEY', 'MAIL_FROM', 'MAIL_WORKER_SECRET'], notificationIssues, false, true),
    item('moderation', moderationFields, moderationIssues),
    item('rate-limit', ['RATE_LIMIT_SECRET'], value('RATE_LIMIT_SECRET') && value('RATE_LIMIT_SECRET').length < 32 ? ['RATE_LIMIT_SECRET 至少需要 32 个字符。'] : []),
    item('migrations', databaseFields, expectedMigrations.length ? [] : ['本部署未包含本地迁移目录；请从源代码核对迁移清单。'], true),
    item('storage', databaseFields, [], true),
    item('mail-scheduler', ['MAIL_WORKER_SECRET'], value('MAIL_WORKER_SECRET') && value('MAIL_WORKER_SECRET').length < 32 ? ['MAIL_WORKER_SECRET 至少需要 32 个字符。'] : [], true),
  ];
  return {
    checkedAt: now.toISOString(), mode: effectiveMode,
    configured: services.slice(0, 7).every(service => service.status === 'configured'), services,
    expectedMigrations,
  };
}

/** Call only after the operations endpoint has verified the administrator. */
export function getServiceReadiness(): ServiceReadiness {
  const result = evaluateServiceReadiness(process.env, expectedMigrationFiles(), mode());
  const moderation = moderationEngine();
  const service = result.services.find(item => item.id === 'moderation');
  // A valid configuration alone cannot start reviews when the usage ledger
  // is missing, invalid or at its limit. Keep the offline template check pure.
  if (service?.status === 'configured' && !moderation.configured) {
    result.configured = false;
    service.status = 'missing';
    service.issues.push(moderation.message);
  }
  return { ...result, moderation };
}
