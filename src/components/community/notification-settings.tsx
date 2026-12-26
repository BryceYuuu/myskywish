'use client';
import { useEffect, useRef, useState } from 'react';
import { communityApi } from '@/lib/community-api';
import type { NotificationPreferences } from '@/lib/community-types';
import { useLocale } from '@/lib/i18n';
import { communityChanged } from './reply-actions';
import './community.css';

export default function NotificationSettings() {
  const { t } = useLocale();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pending = useRef(false), generation = useRef(0);
  useEffect(() => {
    const refresh = () => {
      const token = ++generation.current;
      communityApi.notificationPreferences().then(value => { if (token === generation.current) { setPreferences(value); setError(''); } }).catch(error => { if (token === generation.current) setError(error.message); });
    };
    refresh(); window.addEventListener('planet:community', refresh);
    return () => { generation.current++; window.removeEventListener('planet:community', refresh); };
  }, []);
  async function change(enabled: boolean) {
    if (pending.current) return; pending.current = true; generation.current++; setBusy(true); setError('');
    try { setPreferences(await communityApi.notificationPreferencesSet(enabled)); communityChanged(); }
    catch (error) { setError((error as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  return <div className="community-email-settings">
    <label className="flow-check"><input type="checkbox" checked={preferences?.emailNotifications ?? false} disabled={busy || !preferences || (!preferences.emailNotifications && (!preferences.emailAvailable || !preferences.emailVerified))} onChange={event => void change(event.target.checked)}/><span>{t('新回应邮件提醒')}</span></label>
    <p>{t(preferences && !preferences.emailAvailable ? '邮件提醒暂不可用，站内提醒正常保留。' : '邮件只提醒你回到站内，不会把邮箱交给其他用户。')}</p>{error && <p className="flow-error" role="alert">{t(error)}</p>}
  </div>;
}
