'use client';

import { useRef, useState } from 'react';
import { Flag, MessageCircle, ThumbsUp } from 'lucide-react';
import { communityApi } from '@/lib/community-api';
import type { Reply } from '@/lib/community-types';
import { useLocale } from '@/lib/i18n';
import Modal from '../modal';

export function communityChanged() { window.dispatchEvent(new Event('planet:community')); }

export function AppealButton({ target, targetId, onSubmitted }: { target: 'idea' | 'reply'; targetId: string; onSubmitted?: () => void }) {
  return <ReasonAction kind="appeal" target={target} targetId={targetId} onSubmitted={onSubmitted}/>;
}
function ReasonAction({ kind, target = 'reply', targetId, onSubmitted }: { kind: 'report' | 'appeal'; target?: 'idea' | 'reply'; targetId: string; onSubmitted?: () => void }) {
  const { t } = useLocale();
  const trigger = useRef<HTMLButtonElement>(null);
  const key = useRef('');
  const pending = useRef(false);
  const [open, setOpen] = useState(false), [reason, setReason] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (pending.current) return;
    const length = Array.from(reason.trim()).length;
    if (length < 5 || length > 500) { setError('请写下 5–500 个字符的说明。'); return; }
    pending.current = true; setBusy(true); setError(''); key.current ||= crypto.randomUUID();
    try {
      if (kind === 'report') await communityApi.reportReply(targetId, reason.trim(), key.current);
      else await communityApi.appeal(target, targetId, reason.trim(), key.current);
      setDone(true); setOpen(false); communityChanged(); onSubmitted?.();
    } catch (error) { setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  return <><button ref={trigger} type="button" className="community-text-button" aria-disabled={done} onClick={() => { if (!done) { setOpen(true); setError(''); } }}>{kind === 'report' && <Flag size={13}/>} {t(done ? kind === 'report' ? '举报已提交' : '申诉已提交' : kind === 'report' ? '举报回应' : '申请复核')}</button>
    {open && <Modal portal returnFocusRef={trigger} title={t(kind === 'report' ? '举报回应' : '申请复核')} onClose={() => { if (!pending.current) setOpen(false); }} className="small-modal wish-secondary-modal" backdropClassName="wish-modal-backdrop wish-nested-backdrop">
      <form className="community-reason-form" onSubmit={submit}><label className="label" htmlFor={`community-reason-${targetId}`}>{t(kind === 'report' ? '请说明这条回应存在的问题' : '请说明你希望复核的原因')}</label><textarea id={`community-reason-${targetId}`} className="field" value={reason} onChange={event => { setReason(event.target.value); key.current = ''; }} rows={4} required disabled={busy}/><small>{t('5–500 字，请勿填写邮箱或其他隐私。')}</small>{error && <p className="flow-error" role="alert">{t(error)}</p>}<button className="button button-primary" disabled={busy}>{t(busy ? '正在提交…' : kind === 'report' ? '提交举报' : '提交申诉')}</button></form>
    </Modal>}
  </>;
}

export default function ReplyActions({ reply, canManage = false, canReply = false, onReply, onChanged }: { reply: Reply; canManage?: boolean; canReply?: boolean; onReply?: () => void; onChanged: (reply: Reply) => void }) {
  const { t } = useLocale();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function act(kind: 'helpful' | 'withdraw') {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError('');
    try {
      if (kind === 'withdraw') { await communityApi.withdrawReply(reply.id); onChanged({...reply, status:'withdrawn'}); }
      else { await communityApi.helpfulReply(reply.id, !reply.helpful); onChanged({...reply, helpful:!reply.helpful}); }
      communityChanged();
    } catch (error) { setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  return <><div className="community-reply-actions">
    {canReply && reply.status === 'approved' && <button type="button" className="community-text-button" onClick={onReply} disabled={busy}><MessageCircle size={13}/>{t('跟帖')}</button>}
    {canManage && !reply.isMine && reply.status === 'approved' && <button type="button" className="community-text-button" disabled={busy} aria-pressed={reply.helpful} onClick={() => void act('helpful')}><ThumbsUp size={13}/>{t(reply.helpful ? '已感谢 · 有帮助' : '感谢 · 有帮助')}</button>}
    {!canManage && reply.helpful && <span className="community-helpful"><ThumbsUp size={12}/>{t('作者觉得有帮助')}</span>}
    {reply.isMine && !['withdrawn', 'removed'].includes(reply.status) && <button type="button" className="community-text-button" disabled={busy} onClick={() => void act('withdraw')}>{t('撤回回应')}</button>}
    {reply.isMine && ['rejected', 'removed'].includes(reply.status) && <AppealButton target="reply" targetId={reply.id}/>}
    {!reply.isMine && reply.status === 'approved' && <ReasonAction kind="report" targetId={reply.id}/>}
  </div>{error && <p className="flow-error" role="alert">{t(error)}</p>}</>;
}
