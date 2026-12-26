'use client';

import { useLocale } from '@/lib/i18n';

import { useEffect, useId, useRef, useState } from 'react';
import { api, EmailCooldown } from '@/lib/api';
import type { SessionInfo } from '@/lib/types';
import { UserRound } from 'lucide-react';
import NotificationSettings from '../community/notification-settings';

export default function AccountPanel({ onChanged, onBusyChange, compact = false, allowRecovery = true, showHeading = true }: { onChanged?: (session: SessionInfo) => void; onBusyChange?: (busy: boolean) => void; compact?: boolean; allowRecovery?: boolean; showHeading?: boolean }) {
  const { t, locale } = useLocale();
  const identity = useId();
  const emailInput = useRef<HTMLInputElement>(null);
  const tokenInput = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [purpose, setPurpose] = useState<'link' | 'recover'>('link');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const requestPending = useRef(false);
  const activePurpose = allowRecovery ? purpose : 'link';
  const [cooldown, setCooldown] = useState<{ email: string; verifying: boolean; until: number } | null>(null);
  const blocked = cooldown && cooldown.email === email.trim().toLowerCase() && cooldown.verifying === sent;
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown(null), Math.max(0, cooldown.until - Date.now()));
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  function accountError(reason: unknown, fallback: string) {
    if (reason instanceof EmailCooldown) {
      setCooldown({ email: email.trim().toLowerCase(), verifying: sent, until: reason.until });
      setMessage('');
    } else setError(reason instanceof Error ? reason.message : fallback);
  }
  useEffect(() => {
    let active = true, generation = 0;
    const refresh = () => { const token = ++generation; api.session().then(value => { if (active && token === generation) setSession(value); }).catch(error => { if (active && token === generation) setError(error.message); }); };
    refresh(); window.addEventListener('planet:community', refresh);
    return () => { active = false; window.removeEventListener('planet:community', refresh); };
  }, []);
  async function send() {
    if (requestPending.current || !session?.authEmailAvailable) return;
    requestPending.current = true;
    setBusy(true); onBusyChange?.(true); setError(''); setMessage('');
    try { const response = await api.email(email.trim(), activePurpose); setMessage(response.message); setSent(true); }
    catch (error) { accountError(error, '验证邮件发送失败，请重试'); }
    finally { requestPending.current = false; setBusy(false); onBusyChange?.(false); }
  }
  async function verify() {
    if (requestPending.current || !session?.authEmailAvailable) return;
    requestPending.current = true;
    setBusy(true); onBusyChange?.(true); setError('');
    try { const response = await api.verify(email.trim(), token.trim(), activePurpose); const identity = await api.session(); setSession(identity); setMessage(response.message); setToken(''); setSent(false); window.dispatchEvent(new Event('planet:identity')); window.dispatchEvent(new Event('planet:community')); onChanged?.(identity); }
    catch (error) { accountError(error, '验证失败，请检查验证码'); }
    finally { requestPending.current = false; setBusy(false); onBusyChange?.(false); }
  }
  function submitAccount() {
    if (blocked || busy || !session?.authEmailAvailable || (!sent && !emailInput.current?.reportValidity()) || (sent && !tokenInput.current?.reportValidity())) return;
    void (sent ? verify() : send());
  }
  // Compact verification lives inside the publish form. A separate form owner keeps
  // these optional fields out of its native validation and submission lifecycle.
  const detachedOwner = compact ? `${identity}-account-controls` : undefined;
  const fields = <>
    <label className="label" htmlFor={`${identity}-email`}>{t("邮箱")}</label><input ref={emailInput} className="field" id={`${identity}-email`} form={detachedOwner} type="email" autoComplete="email" required value={email} disabled={busy || sent} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" title={compact && !session?.authEmailAvailable ? t('填写内容不会保存或发送，邮件服务启用后可验证。') : undefined} />
    {sent && <><label className="label" htmlFor={`${identity}-token`}>{t("邮件中的验证码")}</label><input ref={tokenInput} className="field" id={`${identity}-token`} form={detachedOwner} type="text" autoComplete="one-time-code" inputMode="numeric" disabled={busy} required pattern="[0-9]{6,12}" title={t("请输入邮件中的 6–12 位数字验证码")} value={token} onChange={event => setToken(event.target.value)} placeholder={t("输入邮件中的验证码")} /></>}
    <div className="flow-actions"><button className="button button-primary" type={compact ? 'button' : 'submit'} disabled={!!blocked || busy || !session?.authEmailAvailable || !email.trim() || (sent && !token.trim())} onClick={compact ? submitAccount : undefined}>{t(busy ? '正在处理…' : sent ? '验证并继续' : '发送验证邮件')}</button>{sent && <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setSent(false); setToken(''); setMessage(''); }}>{t("修改邮箱")}</button>}</div>
    {blocked && <p className="flow-small" role="status">{t("请求次数已达上限，请在 {time} 后重试。", {
      time: new Date(cooldown.until).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    })}</p>}
  </>;
  return <section className={`account-panel ${compact ? 'account-panel-compact' : ''}`} aria-label={t("身份与恢复")}>
    {showHeading && <div className="account-heading"><span className="account-mark" aria-hidden="true"><UserRound size={19}/></span><h2>{t(session?.emailVerified ? '邮箱与提醒' : compact ? '验证邮箱' : '邮箱注册 / 登录')}</h2></div>}
    {!compact && <p className="flow-small">{t(session?.emailVerified ? '邮箱用于登录和可选的新回应提醒，不会向其他用户展示。' : '可匿名发布。邮箱仅用于登录与提醒，不会公开；未关联邮箱的内容可能在清理浏览器或更换设备后丢失。')}</p>}
    {!session && !error && <p className="flow-muted" role="status">{t("正在读取身份状态…")}</p>}
    {session?.emailVerified && <p className="account-verified">{t("已关联邮箱")}<strong>{session.email ?? t('已验证')}</strong></p>}
    {session && !session.emailVerified && <>
      {allowRecovery && <div className="flow-segment" aria-label={t("邮箱用途")}><button type="button" disabled={busy} aria-pressed={purpose === 'link'} onClick={() => { setPurpose('link'); setSent(false); setMessage(''); setError(''); }}>{t("注册 / 关联邮箱")}</button><button type="button" disabled={busy} aria-pressed={purpose === 'recover'} onClick={() => { setPurpose('recover'); setSent(false); setMessage(''); setError(''); }}>{t("登录 / 恢复身份")}</button></div>}
      {!compact && <p className="flow-small">{t(activePurpose === 'link' ? '保留当前内容归属。若邮箱已属于另一账号，不会自动合并或转移内容。' : '恢复已有账号不会把当前匿名内容自动转移过去。建议先确认当前内容已关联邮箱。')}</p>}
        {compact ? <div className="account-form" onKeyDown={event => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing || !(event.target instanceof HTMLInputElement)) return;
          event.preventDefault(); event.stopPropagation(); submitAccount();
        }}>{fields}</div> : <form className="account-form" onSubmit={event => { event.preventDefault(); event.stopPropagation(); submitAccount(); }}>{fields}</form>}
      {!session.authEmailAvailable && <div className="notice">{t(session.mode === 'demo' ? compact ? '当前预览不发送验证码，可取消邮箱选项继续放飞。' : '演示模式不发送邮件。可以匿名发布和站内回应，邮箱登录及邮件提醒暂不可用。' : '身份验证邮件暂不可用。邮箱绑定和恢复暂时关闭，不影响匿名发布。')}{!compact && <p>{t('填写内容不会保存或发送，邮件服务启用后可验证。')}</p>}</div>}
    </>}
    {!compact && session?.emailVerified && <NotificationSettings key={session.email ?? 'verified'}/>}
    {error && <p className="flow-error" role="alert">{t(error)}</p>}{message && <p className="flow-success" role="status">{t(message)}</p>}
  </section>;
}
