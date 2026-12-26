import { cityLanguage } from './languages';
import { LOCALES, type Locale } from '../i18n-types';

export type Greeting = {
  id: string;
  language: string;
  body: string;
  translations: Record<Locale, string>;
  lanternColor: 'christmas';
};

// The namespace is disjoint from user UUIDs. These never go through the community APIs.
export const greetingId = (city: string, index: number) => `noel/${city}/${index}`;
export const isGreetingId = (id?: string) => id?.startsWith('noel/') === true;

export function isSetForCity(value: unknown, city: string): value is Greeting[] {
  return Array.isArray(value) && value.length === 3 && value.every((card: Greeting, index) =>
    card?.id === greetingId(city, index) && card.lanternColor === 'christmas' &&
    typeof card.language === 'string' && card.language === cityLanguage(city) &&
    typeof card.body === 'string' && !!card.body.trim() &&
    LOCALES.every(key => typeof card.translations?.[key] === 'string' && !!card.translations[key].trim() &&
      (key !== card.language || card.body === card.translations[key])));
}
