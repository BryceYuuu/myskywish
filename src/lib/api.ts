'use client';
import { groupMapIdeas, type CompactMap } from './map-result';
import type { AdminResult, ContactRequest, DailyRankingResult, Filters, Idea, IdeaInput, OwnIdea, PlacementResult, Progress, PublicResult, ReactionKind, ReactionResult, ReactionState, SessionInfo } from './types';
const RETRYABLE_STATUS = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [900, 2200];

// Only identical, overlapping browser reads share transport. Never store a resolved
// response or share a pending request with a different window or a server render.
const SHAREABLE_READS = new Set(['session', 'list', 'ranking', 'notifications', 'notificationPreferences']);
type PageReads = { pending: Map<string, Promise<unknown>>; revision: number; channel?: BroadcastChannel };
const pages = new WeakMap<Window, PageReads>();

function invalidate(reads: PageReads) {
  reads.pending.clear();
  reads.revision++;
}

function pageReads(page: typeof window) {
  const existing = pages.get(page);
  if (existing) return existing;
  const reads: PageReads = { pending: new Map(), revision: 0 };
  pages.set(page, reads);
  const reset = () => invalidate(reads);
  // Cookies can change in another tab. Broadcast an invalidation only, never
  // credentials, filters or response data. Don't keep channels open in BFCache.
  const listen = () => {
    if (reads.channel || !page.BroadcastChannel) return;
    try {
      reads.channel = new page.BroadcastChannel('planet:invalidate-reads');
      reads.channel.onmessage = reset;
    } catch { /* Storage-restricted contexts refresh on focus instead. */ }
  };
  listen();
  page.addEventListener('planet:identity', reset, true);
  page.addEventListener('pagehide', () => {
    reset();
    reads.channel?.close();
    reads.channel = undefined;
  });
  page.addEventListener('pageshow', listen);
  page.addEventListener('focus', event => { if (!reads.channel && event.target === page) reset(); }, true);
  page.addEventListener('storage', event => {
    if (!reads.channel && (event.key === 'planet-journey-revision' || event.key === null)) reset();
  }, true);
  return reads;
}

export class EmailCooldown extends Error {
  readonly until: number;
  constructor(seconds: number) {
    super('操作太频繁，请稍后再试');
    this.until = Date.now() + seconds * 1000;
  }
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
    const onAbort = () => { clearTimeout(timer); reject(signal?.reason ?? new DOMException('Aborted', 'AbortError')); };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function request<T>(action: string, data: Record<string, unknown> = {}, method = 'POST', challenged = false, signal?: AbortSignal): Promise<T> {
  const url = method === 'GET' ? `/api/app?action=${action}&data=${encodeURIComponent(JSON.stringify(data))}` : '/api/app';
  const send = () => sendRequest<T>(url, action, data, method, challenged, signal);
  if (typeof window === 'undefined') return send();
  const reads = pageReads(window);
  if (method !== 'GET') {
    reads.pending.clear();
    try { return await send(); }
    finally {
      // Even a failed write may have changed cookies. A read started while
      // the write was pending cannot satisfy the subsequent refresh.
      invalidate(reads);
      try { reads.channel?.postMessage(null); } catch { /* A closed tab cannot undo a completed write. */ }
    }
  }
  if (signal || challenged || !SHAREABLE_READS.has(action)) return send();
  return readOnce(reads, url, send);
}

async function readOnce<T>(reads: PageReads, url: string, send: () => Promise<T>): Promise<T> {
  const existing = reads.pending.get(url);
  if (existing) {
    const result = await existing;
    return (typeof structuredClone === 'function' ? structuredClone(result) : JSON.parse(JSON.stringify(result))) as T;
  }

  const revision = reads.revision;
  const pending: Promise<T> = send().then(result => {
    // A late response from the previous identity must not repopulate the UI.
    if (revision !== reads.revision) return readOnce(reads, url, send);
    return result;
  }).finally(() => {
    if (reads.pending.get(url) === pending) reads.pending.delete(url);
  });
  reads.pending.set(url, pending);
  return pending;
}

async function sendRequest<T>(url: string, action: string, data: Record<string, unknown>, method: string, challenged: boolean, signal?: AbortSignal): Promise<T> {
  const maxAttempts = method === 'GET' ? 1 + RETRY_DELAYS_MS.length : 1;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: method === 'POST' ? { 'Content-Type': 'application/json', 'X-Requested-With': 'inspiration-planet' } : {},
        body: method === 'POST' ? JSON.stringify({ action, ...data }) : undefined,
        cache: 'no-store',
        signal,
      });
    } catch (err) {
      if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) throw err;
      lastError = err instanceof Error ? err : new Error('网络连接暂时中断，请稍后重试');
      if (attempt < maxAttempts - 1) { await sleep(RETRY_DELAYS_MS[attempt], signal); continue; }
      throw lastError;
    }

    if (RETRYABLE_STATUS.has(res.status) && attempt < maxAttempts - 1) {
      await sleep(RETRY_DELAYS_MS[attempt], signal);
      continue;
    }

    const result = await res.json().catch(() => ({}));
    if (!res.ok && result.code === 'CAPTCHA_REQUIRED' && !challenged) {
      const captchaToken = await new Promise<string>((resolve, reject) => {
        const challenge = new CustomEvent('planet:captcha', { cancelable: true, detail: { resolve, reject } });
        // The mounted dialog acknowledges the request synchronously via preventDefault.
        if (window.dispatchEvent(challenge)) reject(new Error('验证服务暂不可用，请稍后重试。'));
      });
      return request<T>(action, { ...data, captchaToken }, method, true, signal);
    }
    if (res.status === 429 && (action === 'email' || action === 'verify')) {
      const seconds = Number(res.headers.get('Retry-After'));
      if (Number.isInteger(seconds) && seconds > 0 && seconds <= 3600) throw new EmailCooldown(seconds);
    }
    if (!res.ok) throw new Error(result.error || '暂时无法完成，请稍后重试');
    return result as T;
  }
  throw lastError ?? new Error('暂时无法完成，请稍后重试');
}
export const api = {
  placement: () => request<PlacementResult>('placement', {}, 'GET'),
  session: () => request<SessionInfo>('session', {}, 'GET'),
  list: async (filters: Filters): Promise<PublicResult> => {
    const data = await request<PublicResult | CompactMap>('list', { filters, mapFormat: 1 }, 'GET');
    return 'mapFormat' in data ? groupMapIdeas(data.ideas) : data;
  },
  cityWishes: async (cityId: string, signal: AbortSignal): Promise<Idea[]> => {
    // A cancellable read has its own transport. Preserve the identity/write
    // invalidation that readOnce supplies to shared list requests.
    const reads = typeof window === 'undefined' ? undefined : pageReads(window);
    for (;;) {
      signal.throwIfAborted();
      const revision = reads?.revision;
      const data = await request<PublicResult | CompactMap>('list', { cityId, mapFormat: 1 }, 'GET', false, signal);
      signal.throwIfAborted();
      if (revision === reads?.revision) return data.ideas;
    }
  },
  ranking: () => request<DailyRankingResult>('ranking', {}, 'GET'),
  detail: (id: string, signal?: AbortSignal) => request<Idea>('detail', { id }, 'GET', false, signal),
  mine: () => request<OwnIdea[]>('mine', {}, 'GET'),
  publish: (input: IdeaInput, idempotencyKey: string) => request<OwnIdea>('publish', { input, idempotencyKey }),
  edit: (id: string, input: IdeaInput) => request<OwnIdea>('edit', { id, input }),
  withdraw: (id: string) => request<void>('withdraw', { id }),
  progress: (id: string, progress: Progress) => request<void>('progress', { id, progress }),
  contactPreference: (id: string, enabled: boolean) => request<void>('contactPreference', { id, enabled }),
  reactions: (id: string) => request<ReactionState>('reactions', { id }, 'GET'),
  react: (id: string, kind: ReactionKind, active: boolean) => request<ReactionResult>('react', { id, kind, active }),
  report: (id: string, reason: string) => request<void>('report', { id, reason }),
  contact: (id: string, message: string, consent: boolean, idempotencyKey: string) => request<ContactRequest>('contact', { id, message, consent, idempotencyKey }),
  contacts: () => request<ContactRequest[]>('contacts', {}, 'GET'),
  email: (email: string, purpose: 'link' | 'recover', captchaToken?: string) => request<{ message: string }>('email', { email, purpose, captchaToken }),
  verify: (email: string, token: string, purpose: 'link' | 'recover') => request<{ message: string }>('verify', { email, token, purpose }),
  adminLogin: (email: string, password: string) => request<{ step: 'totp'; qrCode?: string }>('adminLogin', { email, password }),
  adminMfa: (code: string) => request<{ message: string }>('adminMfa', { code }),
  adminLogout: () => request<{ message: string }>('adminLogout'),
  admin: () => request<AdminResult>('admin', {}, 'GET'),
  demoAdmin: () => request<void>('demoAdmin'),
  moderate: (target: 'idea' | 'contact' | 'report', id: string, decision: 'approve' | 'reject' | 'remove' | 'resolve', reason: string, expectedRevision?: number) => request<void>('moderate', { target, id, decision, reason, expectedRevision }),
};
