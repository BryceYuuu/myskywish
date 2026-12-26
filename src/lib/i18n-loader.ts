import type { Locale } from './i18n-types';
import { fetchStaticAsset } from './static-asset';

export type Dictionary = Readonly<Record<string, string>>;
type TranslatedLocale = Exclude<Locale, 'zh-CN'>;

const dictionaries = new Map<TranslatedLocale, Promise<Dictionary>>();

// Share in-flight requests across mounts and rapid switches, but never cache a failure.
export function loadDictionary(locale: TranslatedLocale): Promise<Dictionary> {
  const cached = dictionaries.get(locale);
  if (cached) return cached;
  const version = process.env.NEXT_PUBLIC_I18N_VERSION || '1';
  const request = fetchStaticAsset<Dictionary>(`/i18n/${locale}?v=${version}`, async response => {
    const data = await response.json();
    const dictionary = data?.dictionary;
    if (data?.locale !== locale || !dictionary || typeof dictionary !== 'object' || Array.isArray(dictionary)
      || !Object.keys(dictionary).length || Object.values(dictionary).some(value => typeof value !== 'string')) {
      throw new Error('Invalid translation dictionary');
    }
    return dictionary;
  }).catch(error => {
    dictionaries.delete(locale);
    throw error;
  });
  dictionaries.set(locale, request);
  return request;
}
