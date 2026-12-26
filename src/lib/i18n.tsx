'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { TYPES, TYPE_SHORT, PROGRESS, type IdeaType, type Place, type Progress } from './types';
import { LOCALES, type Locale } from './i18n-types';
import { loadDictionary, type Dictionary } from './i18n-loader';
export type { Locale, Messages } from './i18n-types';
export { LOCALES } from './i18n-types';
const KEY = 'planet-locale';
const validLocale = (value: unknown): value is Locale => typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
function translate(dictionary: Dictionary | null, key: string, values?: Record<string, string | number>) {
  const text = dictionary && Object.hasOwn(dictionary, key) ? dictionary[key] : key;
  return text.replace(/\{(\w+)\}/g, (token, name: string) => values?.[name] === undefined ? token : String(values[name]));
}
type Language = { locale: Locale; dictionary: Dictionary | null };
const source: Language = { locale: 'zh-CN', dictionary: null };
const LocaleContext = createContext<Language & { setLocale: (locale: Locale) => void }>({ ...source, setLocale: () => {} });
export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Keep server and first client render identical. Commit text and locale together,
  // even if a slower request from an earlier selection finishes afterwards.
  const [language, updateLanguage] = useState(source);
  const latest = useRef(0);
  const select = useCallback(async (next: Locale, persist: boolean) => {
    if (!validLocale(next)) return;
    const id = ++latest.current;
    let nextLanguage = source;
    if (next !== 'zh-CN') {
      try {
        nextLanguage = { locale: next, dictionary: await loadDictionary(next) };
      } catch {
        // The current language remains usable on a slow or disconnected network.
        return;
      }
    }
    if (id !== latest.current) return;
    updateLanguage(nextLanguage);
    if (persist) try { localStorage.setItem(KEY, next); } catch {}
  }, []);
  useEffect(() => {
    try { const saved = localStorage.getItem(KEY); if (validLocale(saved)) void select(saved, false); } catch {}
    const sync = (event: StorageEvent) => { if (event.key === KEY && validLocale(event.newValue)) void select(event.newValue, false); };
    window.addEventListener('storage', sync);
    return () => {
      latest.current++;
      window.removeEventListener('storage', sync);
    };
  }, [select]);
  useEffect(() => { document.documentElement.lang = language.locale; }, [language.locale]);
  const setLocale = useCallback((next: Locale) => { void select(next, true); }, [select]);
  const value = useMemo(() => ({ ...language, setLocale }), [language, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useLocale() {
  const { locale, setLocale, dictionary } = useContext(LocaleContext);
  const t = useCallback((key: string, values?: Record<string, string | number>) => translate(dictionary, key, values), [dictionary]);
  const localizePlace = useCallback((place: Place | string | null | undefined) => {
    if (!place) return t('未标注地点');
    if (typeof place === 'string') return t(place);
    if (place.level === 'country' && locale !== 'zh-CN') {
      try { return new Intl.DisplayNames([locale], { type: 'region' }).of(place.country) ?? t(place.name); } catch {}
    }
    return t(place.name);
  }, [locale, t]);
  const formatDate = useCallback((value: string | Date, options?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options).format(new Date(value)), [locale]);
  return { locale, setLocale, t, localizePlace, formatDate, localizeType: (type: IdeaType, full = false) => t(full ? TYPES[type] : TYPE_SHORT[type]), localizeTag: (tag: string) => t(tag), localizeProgress: (progress: Progress) => t(PROGRESS[progress]) };
}
