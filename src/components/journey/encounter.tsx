'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { journeyApi } from '@/lib/journey-api';
import { useLocale } from '@/lib/i18n';
import type { EncounterResult } from '@/lib/journey-types';
import type { Idea } from '@/lib/types';
import Modal from '../modal';
import BreezeLantern from './breeze-lantern';
import './journey-experiences.css';
import './encounter.css';

export default function EncounterButton({ onSelect, onOpenChange, disabled = false }: { onSelect:(idea:Idea)=>void; onOpenChange?:(open:boolean)=>void; disabled?:boolean }) {
  const { t, locale, localizePlace, localizeType } = useLocale();
  const trigger = useRef<HTMLButtonElement>(null);
  const seen = useRef<string[]>([]), request = useRef(0), mounted = useRef(true);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [result, setResult] = useState<EncounterResult | null>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current++; }; }, []);
  useEffect(() => { onOpenChange?.(open); return () => onOpenChange?.(false); }, [open, onOpenChange]);
  function close() { request.current++; setOpen(false); setBusy(false); }
  async function meet() {
    if (busy) return;
    const ticket = ++request.current; setOpen(true); setBusy(true); setError('');
    try {
      const next = await journeyApi.encounter(locale, seen.current);
      // A first encounter can establish the visitor's private identity. Refresh
      // account-bound views before recording any later city visit.
      window.dispatchEvent(new Event('planet:identity'));
      if (!mounted.current || request.current !== ticket) return;
      setResult(next);
      if (next.idea) seen.current = [...seen.current, next.idea.id].slice(-100);
    } catch (cause) {
      if (mounted.current && request.current === ticket) setError(cause instanceof Error ? cause.message : '暂时没有接住这盏灯，请再试一次。');
    } finally { if (mounted.current && request.current === ticket) setBusy(false); }
  }
  return <>
    <button ref={trigger} type="button" className="encounter-trigger" data-testid="encounter-trigger" disabled={disabled} onClick={()=>void meet()}><span className="encounter-trigger-label">{t('随风遇见一盏灯')}</span></button>
    {open&&<Modal title={t('随风遇见一盏灯')} visibleTitle={<span className="encounter-heading"><BreezeLantern/><span>{t('随风遇见一盏灯')}</span></span>} onClose={close} returnFocusRef={trigger} className="encounter-panel ui-light" backdropClassName="encounter-backdrop" panelTestId="encounter-panel" portal>
      {busy ? <p className="encounter-state" role="status">{t('风正捎来一盏灯…')}</p> : error ? <div className="encounter-state" role="alert"><p>{t(error)}</p><button className="button button-secondary" onClick={()=>void meet()}>{t('重试')}</button></div> : result?.idea ? <div className="encounter-reading" key={result.idea.id}>
        <div className="encounter-context">
          <span className="encounter-category" data-type={result.idea.type}>{localizeType(result.idea.type)}</span>
          {result.idea.example&&<span className="encounter-example">{t('示例')}</span>}
          <span className="encounter-place"><MapPin size={13} aria-hidden="true"/>{localizePlace(result.idea.location)}</span>
        </div>
        <p className="encounter-body">{result.idea.body}</p>
        {!result.languageMatched&&<p className="encounter-language">{t('这次的心愿来自另一种语言 保留原文送给你')}</p>}
        <div className="encounter-actions"><button className="button button-primary" onClick={()=>{const idea=result.idea!;close();onSelect(idea);}}>{t('走近这盏灯')}<ArrowUpRight size={16}/></button><button className="button button-primary" onClick={()=>void meet()}>{t('再遇见一盏')}</button></div>
      </div> : <div className="encounter-state"><p>{t('这一阵风暂时没有捎来新的愿望')}</p></div>}
    </Modal>}
  </>;
}
