'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound } from 'lucide-react';
import { api } from '@/lib/api';
import { useLocale } from '@/lib/i18n';

export default function AdminLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challenge, setChallenge] = useState<{ qrCode?: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!challenge) return;
    const timeout = window.setTimeout(() => {
      setChallenge(null); setCode(''); setError('验证已失效，请重新登录');
    }, 300_000);
    return () => window.clearTimeout(timeout);
  }, [challenge]);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError('');
    try {
      if (!challenge) {
        const result = await api.adminLogin(email, password);
        setPassword('');
        if (result.step !== 'totp') throw new Error('验证已失效，请重新登录');
        setChallenge(result);
      } else {
        setCode('');
        await api.adminMfa(code);
        setChallenge(null);
        onSignedIn();
      }
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : '账号或密码不正确'); }
    finally { setBusy(false); }
  }
  return <form className="admin-login" onSubmit={submit}>
    <div className="admin-login-title"><KeyRound size={18} aria-hidden="true"/><strong>{t('管理员登录')}</strong></div>
    {challenge ? <>
      {challenge.qrCode && <>
        <p className="admin-login-note">{t('请用验证器扫码绑定，勿分享二维码。')}</p>
        {/* The image contains a secret. Keep it in memory and never send it through an image optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="admin-mfa-qr" alt={t('绑定验证器')} width={200} height={200} src={challenge.qrCode} />
      </>}
      <label className="label" htmlFor="admin-login-code">{t('验证器中的 6 位动态码')}</label>
      <input id="admin-login-code" className="field" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={event => setCode(event.target.value)} />
    </> : <>
    <label className="label" htmlFor="admin-login-email">{t('账号')}</label>
    <input id="admin-login-email" className="field" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} placeholder={t('管理员邮箱')}/>
    <label className="label" htmlFor="admin-login-password">{t('密码')}</label>
    <input id="admin-login-password" className="field" type="password" autoComplete="current-password" required minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)}/>
    </>}
    {error && <p className="flow-error" role="alert">{t(error)}</p>}
    <button className="button button-primary" type="submit" disabled={busy}>{t(busy ? '正在登录…' : '登录审核后台')}</button>
    {challenge ? <>
      <p className="admin-login-note">{t('请在 5 分钟内验证。设备丢失请联系项目所有者。')}</p>
      <button className="button" disabled={busy} type="button" onClick={() => { setChallenge(null); setError(''); setCode(''); }}>{t('返回密码登录')}</button>
    </> : <p className="admin-login-note">{t('仅限已授权的管理员。登录时会进行一次人机验证。')}</p>}
  </form>;
}
