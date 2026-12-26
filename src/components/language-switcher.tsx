'use client';
import { Languages } from 'lucide-react';
import { useLocale, type Locale } from '@/lib/i18n';
import './locale.css';
export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useLocale();
  return <label className="language-switcher"><Languages size={16} aria-hidden="true"/><select aria-label={t('语言')} value={locale} onChange={event => setLocale(event.target.value as Locale)}><option value="zh-CN">简体中文</option><option value="zh-TW">繁體中文</option><option value="en">English</option><option value="ja">日本語</option></select></label>;
}
