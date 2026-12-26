'use client';
import { useLocale } from '@/lib/i18n';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function FocusDialog({ open, onClose, title, children, className = '', closeDisabled = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string; closeDisabled?: boolean }) {
  const { t } = useLocale();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => panel.current?.focus());
    const handleKey = (event: KeyboardEvent) => {
      // A verification dialog can open above this form; its Escape must not close the draft.
      if (document.querySelector('.captcha-layer')) return;
      const focusedDialog = document.activeElement?.closest('[role="dialog"]');
      if (focusedDialog && focusedDialog !== panel.current) return;
      if (event.key === 'Escape') { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]') ?? []).filter(el => el.getClientRects().length > 0);
      const first = items[0]; const last = items[items.length - 1];
      if (!first) { event.preventDefault(); panel.current?.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => { cancelAnimationFrame(frame); document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', handleKey); previous?.focus(); };
  }, [open]);
  if (!open || typeof document === 'undefined') return null;
  return createPortal(<div className="flow-overlay" onClick={event => { if (event.target === event.currentTarget && !closeDisabled) onClose(); }}><div ref={panel} className={`flow-dialog ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}><div className="flow-toolbar"><button className="icon-button flow-close" disabled={closeDisabled} onClick={onClose} aria-label={t("关闭窗口")}><X size={19}/></button></div>{children}</div></div>, document.body);
}
