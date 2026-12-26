'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Mail, X } from 'lucide-react';
import { api } from '@/lib/api';
import { communityApi } from '@/lib/community-api';
import type { CommunityNotification, Reply } from '@/lib/community-types';
import { useLocale } from '@/lib/i18n';
import Modal from '../modal';
import './journey-experiences.css';

export default function ReplyArrival({ notice, hidden, onOpenChange }: { notice:CommunityNotification|null; hidden:boolean; onOpenChange:(open:boolean)=>void }) {
  const { t, formatDate } = useLocale();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [letter, setLetter] = useState<CommunityNotification|null>(null);
  const [reply, setReply] = useState<Reply|null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const returnFocus = useRef<HTMLElement|null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => { onOpenChange(Boolean(letter)); return () => onOpenChange(false); }, [letter, onOpenChange]);
  useEffect(() => {
    if (!letter?.ideaId || !letter.replyId) return;
    const controller = new AbortController();
    setBusy(true); setReply(null); setError('');
    void Promise.all([api.detail(letter.ideaId, controller.signal), communityApi.replies(letter.ideaId, undefined, controller.signal, letter.replyId)]).then(([, page]) => {
      if (controller.signal.aborted) return;
      const item = page.items.find(item=>item.id===letter.replyId && item.status==='approved');
      if (!item) { setError('这封回应暂时不可见 你可以稍后再来'); return; }
      setReply(item);
      // Only a successfully opened, still-public reply is marked as read.
      void communityApi.readNotifications([letter.id]).then(()=>window.dispatchEvent(new Event('planet:community'))).catch(()=>{});
    }).catch(()=>{if(!controller.signal.aborted)setError('这封回应暂时不可见 你可以稍后再来');}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  }, [letter, retry]);
  const visible = notice && !dismissed.includes(notice.id) && !hidden;
  return <>
    {visible&&<aside className="reply-arrival" data-testid="reply-arrival" aria-label={t('新回应')}>
      <button className="reply-arrival-open" onClick={()=>{
        returnFocus.current=Array.from(document.querySelectorAll<HTMLElement>('[data-reply-return]')).find(element=>element.getClientRects().length)??null;
        setReply(null);setBusy(true);setError('');setLetter(notice);setDismissed(ids=>[...ids,notice.id]);
      }}><span className="reply-envelope"><Mail size={20}/></span><span><strong>{t('有一封回应漂来了')}</strong><small>{t('有人接住了你的心意')}</small></span><ArrowUpRight size={15}/></button>
      <button className="reply-arrival-dismiss" onClick={()=>setDismissed(ids=>[...ids,notice.id])} aria-label={t('稍后再读')}><X size={15}/></button>
    </aside>}
    {letter&&<Modal title={t('一封给你的回应')} onClose={()=>setLetter(null)} returnFocusRef={returnFocus} className="reply-letter ui-light" panelTestId="reply-letter" portal>
      <div className="reply-letter-seal" aria-hidden="true"><Mail size={26}/></div><p className="journey-kicker">{t('你的灯有了回音')}</p>
      {busy?<p className="encounter-state" role="status">{t('正在展开这封回应…')}</p>:error?<div className="encounter-state" role="alert"><p>{t(error)}</p><button className="text-button" onClick={()=>setRetry(value=>value+1)}>{t('重试')}</button></div>:reply&&<>
        <p className="reply-letter-body">{reply.body}</p><p className="reply-letter-signature">{reply.nickname || t('一位点灯的人')}<span>{formatDate(reply.createdAt,{month:'long',day:'numeric'})}</span>{reply.example&&<span>{t('示例')}</span>}</p>
        <Link className="button button-primary" href={`/idea/${letter.ideaId}#reply-${letter.replyId}`} onClick={()=>setLetter(null)}>{t('回到这盏灯')}<ArrowUpRight size={16}/></Link>
      </>}
    </Modal>}
  </>;
}
