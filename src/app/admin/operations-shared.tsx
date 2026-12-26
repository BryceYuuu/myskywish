'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react';
import { useLocale } from '@/lib/i18n';

export const failureMessage = (error: unknown) => error instanceof Error ? error.message : '暂时无法完成，请重试。';
export function useOperationsResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const sequence = useRef(0);
  const reload = useCallback(async () => {
    const ticket = ++sequence.current; setLoading(true); setError('');
    try { const result = await loader(); if (ticket === sequence.current) setData(result); }
    catch (cause) { if (ticket === sequence.current) setError(failureMessage(cause)); }
    finally { if (ticket === sequence.current) setLoading(false); }
  }, [loader]);
  useEffect(() => { void reload(); return () => { sequence.current++; }; }, [reload]);
  return { data, setData, loading, error, reload };
}

export function useOperationsAction(onBusyChange: (busy: boolean) => void) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const pending = useRef(false), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; onBusyChange(false); }; }, [onBusyChange]);
  async function run(action: () => Promise<void>, success: string) {
    if (pending.current) return;
    pending.current = true; setBusy(true); onBusyChange(true); setError(''); setNotice('');
    try { await action(); if (mounted.current) setNotice(success); }
    catch (cause) { if (mounted.current) setError(failureMessage(cause)); }
    finally { pending.current = false; if (mounted.current) { setBusy(false); onBusyChange(false); } }
  }
  return { busy, error, notice, setError, setNotice, run };
}

export function OperationsFeedback({ error, notice, retry }: { error?: string; notice?: string; retry?: () => void }) {
  const { t } = useLocale();
  return <>{error && <div className="ops-feedback is-error" role="alert"><CircleAlert size={18}/><span>{t(error)}</span>{retry && <button type="button" onClick={retry}>{t('重新载入')}</button>}</div>}{notice && <p className="ops-feedback" role="status"><Check size={18}/>{t(notice)}</p>}</>;
}

export function OperationsHeading({ title, description, loading, reload, actions }: { title: string; description: string; loading?: boolean; reload?: () => void; actions?: ReactNode }) {
  const { t } = useLocale();
  return <header className="ops-heading"><div><h1>{t(title)}</h1><p>{t(description)}</p></div><div className="ops-heading-actions">{actions}{reload && <button type="button" className="ops-icon" onClick={reload} disabled={loading} aria-label={t('刷新当前页面')}><RefreshCw size={18}/></button>}</div></header>;
}

export function OperationsLoading() { const { t } = useLocale(); return <div className="ops-empty" role="status"><LoaderCircle size={24}/><p>{t('正在读取运营数据…')}</p></div>; }
export function OperationsEmpty({ children }: { children: ReactNode }) { return <div className="ops-empty">{children}</div>; }

export function toLocalInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value); if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value); if (Number.isNaN(date.getTime())) throw new Error('请输入有效的日期与时间。');
  return date.toISOString();
}
