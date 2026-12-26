export const LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export type Messages = Record<string, { 'zh-TW': string; en: string; ja: string }>;
