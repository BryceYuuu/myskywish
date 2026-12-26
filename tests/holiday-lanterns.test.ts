import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITIES_3D } from '../src/lib/city3d';
import { LOCALES } from '../src/lib/i18n-types';
import { greetingsFor } from '../src/lib/holiday/catalog.server';
import { isGreetingId, isSetForCity } from '../src/lib/holiday/greetings';
import { GET, generateStaticParams } from '../src/app/holiday/[city]/route';

test('each city has three distinct, local Christmas lanterns with every supported translation', () => {
  const ids = new Set<string>(), messages = new Set<string>();
  assert.deepEqual(generateStaticParams().map(x => x.city), CITIES_3D.map(x => x.id));
  for (const {id} of CITIES_3D) {
    const cards = greetingsFor(id);
    assert.ok(isSetForCity(cards, id), id);
    assert.equal(isSetForCity(cards.slice(), 'different-city'), false);
    for (const card of cards) {
      assert.ok(isGreetingId(card.id));
      assert.ok(!ids.has(card.id) && !messages.has(card.body), card.id);
      ids.add(card.id); messages.add(card.body);
      for (const lang of LOCALES) {
        const text = card.translations[lang];
        assert.ok(text.trim() && !/[@{}�]/.test(text), card.id + ' ' + lang);
        if (lang === card.language) assert.equal(text, card.body);
      }
    }
  }
  assert.equal(ids.size, 3 * CITIES_3D.length);
  assert.equal(isGreetingId('e992fc9b-c497-49b7-be20-fad45180b148'), false);
});

test('public static greeting response cannot mix cities or expose a user record', async () => {
  const read = (city:string) => GET(new Request('https://example.test/holiday/' + city), {params:Promise.resolve({city})});
  for (const [id, lang] of Object.entries({'fr-paris':'fr','ca-montreal':'fr','jp-tokyo':'ja','tw-taipei':'zh-TW','cn-beijing':'zh-CN','ae-dubai':'ar','gb-edinburgh':'en'})) {
    const response = await read(id);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control')!, /public/);
    const data:unknown = await response.json();
    assert.ok(isSetForCity(data,id));
    for (const card of data) {
      assert.equal(card.language, lang);
      assert.deepEqual(Object.keys(card).sort(), ['body','id','language','lanternColor','translations']);
    }
  }
  for (const bad of ['unknown','constructor','__proto__','country-US']) {
    assert.equal((await read(bad)).status,404);
  }
});

test('Jinan never borrows Korean lanterns, and Chinese previews cover all originals', () => {
  const jinan = greetingsFor('cn-jinan')!;
  assert.ok(jinan.every(card => card.language === 'zh-CN' && card.body === card.translations['zh-CN']));
  assert.match(jinan.map(card => card.body).join(' '), /大明湖|趵突泉/);
  const seoul = greetingsFor('kr-seoul')!;
  assert.ok(seoul.every(card => card.language === 'ko' && /\p{Script=Hangul}/u.test(card.body)));
  assert.equal(isSetForCity(seoul, 'cn-jinan'), false);
  assert.equal(isSetForCity(seoul.map((c, i) => ({...c, id:jinan[i].id})), 'cn-jinan'), false);
  for (const city of CITIES_3D) for (const card of greetingsFor(city.id)!) {
    for (const lang of ['zh-CN', 'zh-TW'] as const) {
      assert.match(card.translations[lang], /\p{Script=Han}/u);
      assert.doesNotMatch(card.translations[lang], /[\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    }
  }
});
