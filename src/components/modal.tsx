'use client';
import { useLocale } from '@/lib/i18n';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

let scrollLocks = 0;
let originalOverflow = '';
const focusable = 'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], summary, [tabindex="0"]';

function topDialog() {
  return document.querySelector<HTMLElement>('.captcha-layer [role="dialog"]') ?? Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')).filter(element => element.getClientRects().length).at(-1);
}

export default function Modal({ children, title, onClose, className = '', returnFocusRef, backdropClassName = '', visibleTitle, panelTestId, portal = false }: { children: React.ReactNode; title: string; onClose: () => void; className?: string; returnFocusRef?: RefObject<HTMLElement | null>; backdropClassName?: string; visibleTitle?: React.ReactNode; panelTestId?: string; portal?: boolean }) {
  const { t, locale, localizeType, localizeTag, localizeProgress, localizePlace, formatDate } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { if (portal) setMounted(true); }, [portal]);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (portal && !mounted) return;
    const prior = document.activeElement as HTMLElement | null;
    if (scrollLocks++ === 0) { originalOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    const frame = requestAnimationFrame(() => {
      if (topDialog() === ref.current) (ref.current?.querySelector<HTMLElement>(focusable) ?? ref.current)?.focus();
    });
    const key = (event: KeyboardEvent) => {
      // Only the topmost modal handles keyboard events, so closing a report or
      // a verification prompt leaves the underlying detail/form open.
      if (topDialog() !== ref.current) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close.current(); return; }
      if (event.key !== 'Tab') return;
      const nodes = Array.from(ref.current?.querySelectorAll<HTMLElement>(focusable) ?? []).filter(element => element.getClientRects().length);
      const first = nodes[0]; const last = nodes.at(-1);
      if (!first) { event.preventDefault(); ref.current?.focus(); return; }
      const outside = !ref.current?.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current || outside)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === ref.current || outside)) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', key);
      if (--scrollLocks === 0) document.body.style.overflow = originalOverflow;
      const target = returnFocusRef?.current ?? prior;
      if (target?.isConnected && target !== document.body) target.focus({preventScroll:true});
      else topDialog()?.querySelector<HTMLElement>(focusable)?.focus({preventScroll:true});
    };
  }, [returnFocusRef, portal, mounted]);
  const content = <div className={`modal-backdrop ${backdropClassName}`} onMouseDown={event => { if (event.target === event.currentTarget && topDialog() === ref.current) onClose(); }}><div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} data-testid={panelTestId} className={`modal-panel ${className}`}><div className="modal-top"><span className="eyebrow">{visibleTitle ?? title}</span><button className="icon-button" aria-label={t("关闭")} onClick={onClose}><X size={20} /></button></div>{children}</div></div>;
  return portal ? mounted ? createPortal(content, document.body) : null : content;
}
