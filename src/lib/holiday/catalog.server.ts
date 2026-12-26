import { LOCALES, type Locale } from '../i18n-types';
import { CITIES_3D } from '../city3d';
import { east } from './east';
import { english } from './english';
import { world } from './world';
import { cityLanguage } from './languages';
import { greetingId, type Greeting } from './greetings';

const cards = new Map<string, Greeting[]>();
const cities = new Set(CITIES_3D.map(city => city.id));
for (const group of [east, english, world]) {
  for (const [city, [language, ...rows]] of Object.entries(group)) {
    if (!cities.has(city) || cards.has(city) || rows.length !== 3 || cityLanguage(city) !== language) {
      throw new Error(`Invalid Christmas lantern set for ${city}`);
    }
    const script = new Intl.Locale(language).maximize().script!;
    const native = new RegExp('\\p{Script=' + ({Hans:'Han', Hant:'Han', Jpan:'Hiragana', Kore:'Hangul'}[script] ?? script) + '}', 'u');
    const original = LOCALES.indexOf(language as Locale);
    cards.set(city, rows.map((row, index) => {
      if (row.length !== (original < 0 ? 5 : 4) || row.some(text => !text?.trim())) {
        throw new Error(`Incomplete Christmas lantern for ${city} #${index + 1}`);
      }
      const [cn, tw, en, ja] = row;
      const body = row[original < 0 ? 4 : original];
      if (!native.test(body) || ![cn,tw].every(text => /\p{Script=Han}/u.test(text) &&
        !/[\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) ||
        !/\p{Script=Latin}/u.test(en) || !/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ja)) {
        throw new Error(`Unexpected script in ${city} greeting #${index + 1}`);
      }
      return {
        id: greetingId(city, index), language, body,
        translations: { 'zh-CN': cn, 'zh-TW': tw, en, ja }, lanternColor: 'christmas',
      };
    }));
  }
}
if (cards.size !== cities.size) throw new Error('Missing Christmas lanterns for ' + [...cities].filter(id => !cards.has(id)).join(', '));
export const greetingsFor = (city: string) => cards.get(city);
