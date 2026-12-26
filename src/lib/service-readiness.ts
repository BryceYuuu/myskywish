/** Safe administrator DTOs. Configuration never proves remote connectivity or delivery. */
export type ServiceReadinessStatus = 'missing' | 'configured' | 'unverified';
export type ServiceReadinessId = 'site' | 'supabase' | 'auth-email' | 'turnstile' | 'notifications' | 'moderation' | 'rate-limit' | 'migrations' | 'storage' | 'mail-scheduler';
export interface ServiceReadinessItem {
  id: ServiceReadinessId;
  status: ServiceReadinessStatus;
  /** Variable names only; never values, credential fragments or addresses. */
  missing: string[];
  /** Fixed explanations; never provider error payloads. */
  issues: string[];
  connectivity: 'unverified';
  delivery?: 'unverified';
}
export interface ServiceReadiness {
  /** Routing configuration, never a guarantee that the provider is reachable. */
  moderation?: import('./community-types').ModerationEngine;
  checkedAt: string;
  mode: 'demo' | 'live' | 'maintenance';
  /** All local required configuration checks passed; remote checks remain separate. */
  configured: boolean;
  services: ServiceReadinessItem[];
  /** Local filenames, not an assertion that migrations were applied remotely. */
  expectedMigrations: string[];
}
